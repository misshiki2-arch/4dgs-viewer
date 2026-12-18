import {compile} from './pipelines.js';
import {radix} from './radix.js';
import {windowRows,rowBytes} from './input.js';

export function sizes(N){
  const k=Math.max(1,Math.ceil(N/8));
  return {coeff:k*96,rawKeys:k*4,projected:k*48,radix_compactBlockOffsets:4*Math.ceil(k/2048),
    radix_compactCount:4,admitted:4,keys:120000,values:120000,radix_sortKeysB:120000,radix_sortValuesB:120000,
    radix_sortBlockHistograms:15360,radix_sortDigitTotals:1024,radix_sortIndirectArgs:12,args:20,
    frame:256,index:12288};
}
export function frameWords(state){
  const {width,height,K,stride,maxVisible}=state.render;
  const words=new Uint32Array(64),floats=new Float32Array(words.buffer);
  floats.set(state.projection);
  words.set([width,height,K,maxVisible,stride/8,Math.ceil(state.source.rows/8),Math.ceil(width/16),Math.ceil(height/16)],44);
  floats.set([state.effective,1,1,0],52);
  return words;
}
export function indexData(){
  const indices=new Uint16Array(6144);
  for(let i=0;i<1024;i++)indices.set([0,1,2,2,1,3].map(k=>4*i+k),6*i);
  return indices;
}

// Error scopes are popped before any other job can submit work.
function scoped(device,submit){
  const kinds=['internal','out-of-memory','validation'];
  for(const k of kinds)device.pushErrorScope(k);
  let value,failure;
  try{value=submit();}catch(e){failure=e;}
  const checks=kinds.map(()=>device.popErrorScope());
  return Promise.all([value,...checks]).then(([result,...errors])=>{
    if(failure)throw failure;
    const fault=errors.find(Boolean);
    if(fault)throw Error(fault.message);
    return result;
  });
}

function limits(seen,stage,N=0){
  const minimum={maxComputeInvocationsPerWorkgroup:256,maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:8,
    maxComputeWorkgroupStorageSize:11264,maxComputeWorkgroupsPerDimension:Math.max(256,Math.ceil(N/2048)),
    maxStorageBuffersPerShaderStage:7,maxTextureDimension2D:1280,
    maxStorageBufferBindingSize:Math.max(sizes(N).coeff,windowRows*rowBytes),
    maxBufferSize:Math.max(sizes(N).coeff,windowRows*rowBytes)};
  for(const [key,min] of Object.entries(minimum)){
    if(seen?.[key]<min)throw Error(stage+' '+key+' required '+min+', available '+seen[key]);
  }
}
export async function openDevice(gpu,observer){
  const adapter=await gpu.requestAdapter({powerPreference:'high-performance'});
  if(!adapter)throw Error('WebGPU adapter unavailable');
  limits(adapter.limits,'adapter');
  const timing=observer?.timing && adapter.features.has('timestamp-query');
  const device=await adapter.requestDevice({requiredFeatures:timing?['timestamp-query']:[]});
  observer?.device(adapter,device);
  return device;
}

export function backend({device:d,canvases,format,scene,observer:obs,onError,load}){
  const q=d.queue,U=GPUBufferUsage,T=GPUTextureUsage,M=GPUMapMode.READ;
  const buffers={},textures={},views={},owned=new Set(),groups=new Map(),pending=new Set();
  const ctx=canvases.map(c=>c.getContext('webgpu'));
  const record=obs?.record;
  let closed=false,lost=null,closing=null,front=-1,generation=0,uploaded=0,focusStarted=false;
  let readyError=null,focusError=null;
  const preparing=[];
  const check=()=>{if(closed||lost)throw lost||Error('retired scene');};
  const track=p=>{
    pending.add(p);p.then(()=>pending.delete(p),()=>pending.delete(p));return p;
  };
  const fail=error=>{
    if(closed||lost)return;
    lost=error;front=-1;onError(error);
  };
  d.lost.then(info=>{
    record?.('device-lost',{reason:info.reason,message:info.message,retiring:closed});
    fail(Error('GPU device lost '+info.message));
  });
  d.addEventListener('uncapturederror',e=>{
    record?.('uncaptured',{message:e.error.message});fail(Error(e.error.message));
  });
  const pipeline=compile(d,format,obs?.detail,load);
  const ready=pipeline.ready.then(()=>record?.('pipelines-ready',{}),e=>{readyError=e;});
  const focusReady=pipeline.focus.catch(e=>{focusError=e;});
  function own(x,bytes){
    owned.add(x);record?.('allocate',{label:x.label,bytes});return x;
  }
  function release(x){
    if(x&&owned.delete(x)){x.destroy();record?.('release',{label:x.label});}
  }
  function buffer(label,size,usage){
    return own(d.createBuffer({label,size,usage}),size);
  }
  function bind(pass,key,slot=0){
    const {pipe,bindings}=pipeline.pipes[key];
    const label=key+'-'+slot;
    if(!groups.has(label)){
      const entries=bindings.map(([binding,name])=>{
        const view=views[name==='native'?'native'+slot:name];
        return {binding,resource:view||{buffer:buffers[name]}};
      });
      groups.set(label,d.createBindGroup({label,layout:pipe.getBindGroupLayout(0),entries}));
      record?.('bindings',{label,bindings,resources:entries.map(e=>e.resource.buffer?.label??e.resource.label),
        sizes:entries.map(e=>e.resource.buffer?.size??null)});
    }
    pass.setPipeline(pipe);pass.setBindGroup(0,groups.get(label));
  }
  function compute(e,label,dispatch=[1],slot=0,timestampWrites){
    const pass=e.beginComputePass({label,timestampWrites});
    bind(pass,label,slot);
    if(dispatch==='indirect')pass.dispatchWorkgroupsIndirect(buffers.radix_sortIndirectArgs,0);
    else pass.dispatchWorkgroups(...dispatch);
    pass.end();
    record?.('dispatch',{label,dispatch,slot,indirect:dispatch==='indirect'?'radix_sortIndirectArgs@0':null});
  }
  async function initialize(header){
    check();
    const plan=sizes(header.N);
    limits(d.limits,'device',header.N);
    await scoped(d,()=>{
      for(const c of ctx)c.configure({device:d,format,alphaMode:'opaque',
        usage:T.RENDER_ATTACHMENT|(obs?.detail?T.COPY_SRC:0)});
      for(const [name,size] of Object.entries(plan)){
        const usage=name==='index'?U.INDEX:name==='frame'?U.UNIFORM:U.STORAGE;
        const indirect=name==='args'||name==='radix_sortIndirectArgs'?U.INDIRECT:0;
        buffers[name]=buffer(name,size,usage|U.COPY_DST|indirect|(obs?U.COPY_SRC:0));
      }
      buffers.window=buffer('window',16,U.UNIFORM|U.COPY_DST);
      buffers.bank=buffer('bank',windowRows*rowBytes,U.STORAGE|U.COPY_DST);
      const indices=indexData();
      q.writeBuffer(buffers.index,0,indices);
      if(obs?.detail)obs.file('s'+scene+'-indices.bin',new Uint8Array(indices.buffer));
      for(const label of ['mid','native0','native1']){
        const mid=label==='mid';
        const usage=T.TEXTURE_BINDING|(mid?T.RENDER_ATTACHMENT:T.STORAGE_BINDING)|(!mid||obs?.detail?T.COPY_SRC:0);
        const tex=own(d.createTexture({label,size:[640,360],format:mid?'rgba16float':'rgba8unorm',usage}),640*360*(mid?8:4));
        textures[label]=tex;views[label]=tex.createView({label});
      }
      obs?.init({d,buffers,plan,buffer,release,track});
    });
    await pipeline.prepare;check();
  }
  function upload({first,count,buffer}){
    check();
    if(first!==uploaded||count<1||count>windowRows)throw Error('window order');
    uploaded+=count;
    const done=track(scoped(d,()=>{
      q.writeBuffer(buffers.bank,0,buffer,0,count*rowBytes);
      q.writeBuffer(buffers.window,0,new Uint32Array([first,count,0,0]));
      const e=d.createCommandEncoder();
      compute(e,'prepare',[Math.ceil(count/256)]);q.submit([e.finish()]);
      record?.('upload',{first,count,bytes:count*rowBytes});
      const terminal=q.onSubmittedWorkDone();
      if(record)terminal.then(()=>record('prepared',{first,count}),e=>record('prepare-error',{first,error:String(e)}));
      return terminal;
    }));
    preparing.push(done);
    return done;
  }
  async function finish(source){
    if(uploaded!==Math.ceil(source.rows/8))throw Error('unprepared rows');
    await ready;check();if(readyError)throw readyError;
    const retire=()=>{release(buffers.window);release(buffers.bank);groups.delete('prepare-0');};
    track(Promise.all(preparing).then(retire,fail));
  }
  function render(e,label,view,slot,state,stamp){
    const pass=e.beginRenderPass({label,timestampWrites:stamp,colorAttachments:[{view,
      loadOp:'clear',clearValue:[0,0,0,0],storeOp:'store'}]});
    bind(pass,label,slot);
    if(label==='blend'){
      const {width,height}=state.render;
      pass.setViewport(0,0,width,height,0,1);pass.setScissorRect(0,0,width,height);
      pass.setIndexBuffer(buffers.index,'uint16');pass.drawIndexedIndirect(buffers.args,0);
    }else pass.draw(3);
    pass.end();
    record?.('render',{label,slot,target:view.label,indirect:label==='blend'?'args@0':null});
  }
  async function focus(output,K){
    await focusReady;
    if(closed||lost||generation!==output.write)return null;
    if(focusError)throw focusError;
    let read;
    try{
      await scoped(d,()=>{
        buffers.bins=buffer('bins',1024,U.STORAGE|U.COPY_DST);
        buffers.cursor=buffer('cursor',16,U.STORAGE|U.COPY_SRC);
        read=buffer('focus',16,U.COPY_DST|U.MAP_READ);
        const e=d.createCommandEncoder();compute(e,'init');
        for(let n=0;n<4;n++){
          e.clearBuffer(buffers.bins);
          if(K)compute(e,'countDepth',[Math.ceil(K/256)]);
          compute(e,'chooseDepth');
        }
        e.copyBufferToBuffer(buffers.cursor,0,read,0,16);
        q.submit([e.finish()]);return read.mapAsync(M);
      });
      const bytes=read.getMappedRange(),depth=new Float32Array(bytes)[0];
      return new Uint32Array(bytes)[3]===1&&Number.isFinite(depth)&&depth>1e-6?depth:null;
    }finally{
      if(read?.mapState==='mapped')read.unmap();
      release(read);release(buffers.bins);release(buffers.cursor);
      for(const label of ['init','countDepth','chooseDepth'])groups.delete(label+'-0');
    }
  }
  function draw(request,onFocus){
    check();
    const {state,id}=request,{width,height,K}=state.render;
    const slot=front===0?1:0,write=++generation,texture=textures['native'+slot];
    const output={scene,slot,write,texture,id};
    const words=frameWords(state);
    const run=track(scoped(d,()=>{
      obs?.begin(id,words,slot,write);
      q.writeBuffer(buffers.frame,0,words);
      const e=d.createCommandEncoder();
      if(obs?.detail)e.clearBuffer(buffers.trace);
      if(K){
        compute(e,'project',[Math.ceil(K/256)],0,obs?.stamp(0));
      }else e.clearBuffer(buffers.radix_compactCount);
      for(let n=0;n<radix.length;n++){
        const {key,dispatch}=radix[n];
        if(!K&&n<3)continue;
        if(n===3){
          compute(e,'admit');obs?.prefix(e);
        }
        compute(e,key,dispatch==='blocks'?[Math.ceil(K/2048)]:dispatch,0,obs?.stampRadix(n));
      }
      render(e,'blend',views.mid,0,state,obs?.stamp(3));
      compute(e,'convert',[Math.ceil(width/8),Math.ceil(height/8)],slot,obs?.stamp(4));
      const canvas=ctx[slot].getCurrentTexture();
      render(e,'present',canvas.createView({label:'canvas'+slot}),slot,state,obs?.stamp(5));
      obs?.end(e,texture,textures.mid,canvas,width,height);
      q.submit([e.finish()]);
      const terminal=q.onSubmittedWorkDone().then(()=>{
        const at=performance.now();record?.('terminal',{id,slot,write,at});return at;
      });
      record?.('submitted',{id,slot,write,texture:texture.label,canvasFormat:format});
      obs?.submitted();
      return terminal;
    }).then(async completed=>{
      if(preparing.length){await Promise.all(preparing);preparing.length=0;}
      check();return {...output,completed};
    }));
    if(!focusStarted){
      focusStarted=true;
      if(onFocus)track(focus(output,K).then(onFocus,e=>record?.('focus-unavailable',{error:String(e)})));
    }
    return run;
  }
  function publish(out){
    check();
    if(out.scene!==scene||out.write!==generation||out.texture!==textures['native'+out.slot])throw Error('foreign output');
    for(let i=0;i<2;i++)canvases[i].style.zIndex=i===out.slot?'2':'1';
    front=out.slot;
  }
  function copy(out,{width,height},save){
    check();
    if(out.scene!==scene||out.slot!==front||out.texture!==textures['native'+front]||out.write!==displayWrite)
      throw Error('missing displayed texture');
    const pitch=Math.ceil(width/64)*256;
    let target;
    // Submit synchronously. Once enqueued, later draws can safely reuse this texture.
    return track(scoped(d,()=>{
      target=buffer('save',pitch*height,U.COPY_DST|U.MAP_READ);
      const e=d.createCommandEncoder();
      e.copyTextureToBuffer({texture:out.texture,origin:[0,0,0]},{buffer:target,bytesPerRow:pitch},[width,height,1]);
      q.submit([e.finish()]);
      record?.('copy',{save,id:out.id,slot:front,write:out.write,source:out.texture.label,pitch,width,height});
      return target.mapAsync(M);
    }).then(()=>{
      const data=new Uint8Array(target.getMappedRange()),pixels=new Uint8Array(width*height*4);
      for(let y=0;y<height;y++)pixels.set(data.subarray(y*pitch,y*pitch+width*4),y*width*4);
      record?.('mapped',{save,id:out.id});
      if(obs?.detail)obs.file('s'+scene+'-save'+save+'-raw.bin',pixels.slice());
      return pixels;
    }).finally(()=>{
      if(target?.mapState==='mapped')target.unmap();release(target);
    }));
  }
  let displayWrite=0;
  function close(){
    if(closing)return closing;
    closed=true;front=-1;
    closing=(async()=>{
      await Promise.allSettled([...pending,q.onSubmittedWorkDone()]);
      obs?.close();
      for(const c of ctx)c.unconfigure();
      for(const resource of owned)release(resource);
      groups.clear();record?.('destroy',{scene});d.destroy();
    })();
    return closing;
  }
  return {initialize,upload,finish,draw,publish(out){publish(out);displayWrite=out.write;},copy,close};
}

import {compile} from './pipelines.js';
import {radix} from './radix.js';
import {windowRows,rowBytes} from './input.js';

// P bounds projected candidates, C bounds the admitted prefix. Neither is
// a count of visible rows. Zero work still needs valid storage bindings.
export function sizes(N,P=N,C=N){
  if(!Number.isSafeInteger(N)||N<0||N>0xffffffff-2047)throw Error('unsupported population '+N);
  const k=Math.max(1,P),c=Math.max(1,C);
  return {mother:rowBytes*Math.max(1,N),derived:48*Math.max(1,N),window:16,rawKeys:k*4,projected:k*48,radix_compactBlockOffsets:4*Math.ceil(k/2048),
    radix_compactCount:4,admitted:8,keys:4*c,values:4*c,radix_sortKeysB:4*c,radix_sortValuesB:4*c,
    radix_sortBlockHistograms:1024*Math.ceil(c/2048),radix_sortDigitTotals:1024,radix_sortIndirectArgs:16,args:20,
    frame:256,index:12288};
}
export function frameWords(state){
  const {width,height,K,stride,maxVisible}=state.render;
  const words=new Uint32Array(64),floats=new Float32Array(words.buffer);
  floats.set(state.projection);
  if(state.projectionWords)words.set(state.projectionWords);
  words.set([width,height,K,maxVisible,stride,state.source.rows,Math.ceil(width/16),Math.ceil(height/16)],44);
  floats.set([state.effective,1,1,0],52);
  words.set([1280,720,0,1],56);
  floats.set(state.pose.position,60);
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
  try{value=submit();}catch(e){
    failure=e;
    // A synchronous exception may follow writes or a successful submit.
    value=device.queue.onSubmittedWorkDone();
  }
  const checks=kinds.map(()=>device.popErrorScope());
  return Promise.allSettled([value,...checks]).then(results=>{
    const rejected=results.find(x=>x.status==='rejected');
    if(rejected)throw rejected.reason;
    const [result,...errors]=results.map(x=>x.value);
    if(failure)throw failure;
    const fault=errors.find(Boolean);
    if(fault)throw Error(fault.message);
    return result;
  });
}

function limits(seen,stage,N){
  const plan=sizes(N);
  const storage=Math.max(...Object.entries(plan).filter(([k])=>!['index','frame','window'].includes(k)).map(([,n])=>n));
  const minimum={maxComputeInvocationsPerWorkgroup:256,maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:8,
    maxComputeWorkgroupStorageSize:11264,maxComputeWorkgroupsPerDimension:Math.max(256,Math.ceil(N/256)),
    maxBindingsPerBindGroup:8,maxStorageBuffersPerShaderStage:7,maxUniformBufferBindingSize:256,
    maxStorageTexturesPerShaderStage:1,maxSampledTexturesPerShaderStage:1,maxTextureDimension2D:1280,
    maxStorageBufferBindingSize:storage,maxBufferSize:Math.max(...Object.values(plan),5120*720)};
  const defaults={maxStorageBufferBindingSize:134217728,maxBufferSize:268435456,maxComputeWorkgroupsPerDimension:65535};
  const required={};
  for(const [key,min] of Object.entries(minimum)){
    if(!(seen?.[key]>=min))throw Error(stage+' '+key+' required '+min+', available '+seen?.[key]);
    if(min>defaults[key])required[key]=min;
  }
  return required;
}
export async function openDevice(adapter,N){
  if(!adapter)throw Error('WebGPU adapter unavailable');
  const requiredLimits=limits(adapter.limits,'adapter',N);
  const d=await adapter.requestDevice({requiredFeatures:[],requiredLimits});
  try{limits(d.limits,'device',N);return d;}
  catch(e){d.destroy();throw e;}
}

export function backend({device:d,canvases,format,scene,onError,load}){
  const q=d.queue,U=GPUBufferUsage,T=GPUTextureUsage,M=GPUMapMode.READ;
  let serial=0,display=null;
  const ctx=canvases.map(c=>c.getContext('webgpu'));
  let closed=false,lost=null,closing=null,front=-1,generation=0,focusStarted=false;
  let readyError=null,focusError=null;
  const check=()=>{if(closed||lost)throw lost||Error('retired scene');};
  const fail=error=>{
    if(closed||lost)return;
    lost=error;front=-1;onError(error);
  };
  d.lost.then(info=>{
    fail(Error('GPU device lost '+info.message));
  });
  d.addEventListener('uncapturederror',e=>fail(Error(e.error.message)));
  const pipeline=compile(d,format,load);
  const ready=pipeline.ready.catch(e=>{readyError=e;});
  const focusReady=pipeline.focus.catch(e=>{focusError=e;});
  const buffers={},textures={},views={},owned=new Set(),groups=new Map(),pending=new Set();
  const preparing=new Set(),copies=new Map(),allocations={};
  let lastCapacity=0,N,uploaded=0,origin,terminal,prepareError,capacity=0,focusFence,revision=0,prepared;
  function track(p){
    pending.add(p);p.then(()=>pending.delete(p),()=>pending.delete(p));return p;
  }
  function own(x){
    owned.add(x);return x;
  }
  function release(x){
    if(x&&owned.delete(x))x.destroy();
  }
  function buffer(label,size,usage){
    return own(d.createBuffer({label,size,usage}));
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
    }
    pass.setPipeline(pipe);pass.setBindGroup(0,groups.get(label));
  }
  function compute(e,label,dispatch=[1],slot=0){
    const pass=e.beginComputePass({label});
    bind(pass,label,slot);
    if(dispatch==='indirect')pass.dispatchWorkgroupsIndirect(buffers.radix_sortIndirectArgs,0);
    else pass.dispatchWorkgroups(...dispatch);
    pass.end();
  }
  function allocate(name,size){
    const usage=name==='index'?U.INDEX:['window','frame'].includes(name)?U.UNIFORM:U.STORAGE;
    const indirect=name==='args'||name==='radix_sortIndirectArgs'?U.INDIRECT:0;
    buffers[name]=buffer(name,size,usage|U.COPY_DST|indirect|(name==='radix_sortIndirectArgs'?U.UNIFORM:0));
  }
  async function initialize(spec){
    check();N=spec.N;
    const plan=sizes(N);
    await scoped(d,()=>{
      for(const c of ctx)c.configure({device:d,format,alphaMode:'opaque',usage:T.RENDER_ATTACHMENT});
      for(const name of ['mother','derived','window','frame','index'])allocate(name,plan[name]);
      q.writeBuffer(buffers.index,0,indexData());
    });
    await pipeline.prepare;check();
  }
  function upload({first,count,buffer}){
    check();
    if(prepareError)throw prepareError;
    if(first!==uploaded||!Number.isInteger(count)||count<1||count>windowRows||first+count>N)throw Error('window order');
    uploaded+=count;
    const done=track(scoped(d,()=>{
      q.writeBuffer(buffers.mother,first*rowBytes,buffer,0,count*rowBytes);
      q.writeBuffer(buffers.window,0,new Uint32Array([first,count,0x3f800000,0x3f800000]));
      const e=d.createCommandEncoder();
      compute(e,'prepare',[Math.ceil(count/256)]);q.submit([e.finish()]);
      return q.onSubmittedWorkDone();
    }));
    preparing.add(done);
    done.then(()=>preparing.delete(done),e=>{prepareError??=e;preparing.delete(done);});
    return done;
  }
  async function finish(source){
    if(uploaded!==source.rows)throw Error('unprepared rows');
    await ready;check();if(readyError)throw readyError;
    origin=source.readId;
    // One owner even when the first draw is superseded. B's geometry
    // parameters are immutable throughout this read.
    terminal=track(Promise.allSettled([...preparing]).then(()=>{
      check();if(prepareError)throw prepareError;
      prepared={scene,readId:origin,formula:source.geometry.formula,g:1,h:1};
    }));
    return {terminal};
  }

  async function ensure({K,maxVisible,width,height}){
    check();
    const slot=front===0?1:0;
    const P=Math.max(K,1,buffers.rawKeys?.size/4||0),C=Math.max(maxVisible,1,capacity);
    const need=Object.entries(sizes(N,P,C)).filter(([name,size])=>!(buffers[name]?.size>=size));
    const faces=['mid','native'+slot];
    if(front<0)faces.push('native1');
    const grow=faces.filter(k=>!(textures[k]?.width>=width&&textures[k]?.height>=height));
    if(!need.length&&!grow.length)return;
    revision++; // invalidate an optional focus job that has not submitted
    const refs=[focusFence,...grow.map(k=>copies.get(textures[k]))].filter(Boolean);
    if(refs.length)await Promise.allSettled(refs);
    check();
    const extents={};
    groups.clear();
    for(const [name] of need){release(buffers[name]);delete buffers[name];}
    for(const name of grow){
      const old=textures[name];
      extents[name]=[Math.max(width,old?.width||0),Math.max(height,old?.height||0)];
      delete views[name];delete textures[name];release(old);
    }
    try{
      await scoped(d,()=>{
        for(const [name,size] of need)allocate(name,size);
        for(const label of grow){
          const mid=label==='mid';
          const usage=T.TEXTURE_BINDING|(mid?T.RENDER_ATTACHMENT:T.STORAGE_BINDING|T.COPY_SRC);
          const tex=own(d.createTexture({label,size:extents[label],format:mid?'rgba16float':'rgba8unorm',usage}));
          textures[label]=tex;views[label]=tex.createView({label});allocations[label]=++serial;
        }
      });
      check();capacity=C;
    }catch(e){
      for(const [name] of need){release(buffers[name]);delete buffers[name];}
      for(const name of grow){release(textures[name]);delete textures[name];delete views[name];}
      if(!buffers.keys)capacity=0;
      throw e;
    }
  }
  function render(e,label,view,slot,state){
    const pass=e.beginRenderPass({label,colorAttachments:[{view,
      loadOp:'clear',clearValue:[0,0,0,0],storeOp:'store'}]});
    bind(pass,label,slot);
    if(label==='blend'){
      const {width,height}=state.render;
      pass.setViewport(0,0,width,height,0,1);pass.setScissorRect(0,0,width,height);
      pass.setIndexBuffer(buffers.index,'uint16');pass.drawIndexedIndirect(buffers.args,0);
    }else pass.draw(3);
    pass.end();
  }
  async function focus(output,K){
    await focusReady;
    if(closed||lost||revision!==output.revision||generation!==output.write)return null;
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
        q.submit([e.finish()]);
        focusFence=q.onSubmittedWorkDone();
        return Promise.allSettled([focusFence,read.mapAsync(M)]).then(results=>{
          for(const r of results)if(r.status==='rejected')throw r.reason;
        });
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
    if(prepareError)throw prepareError;
    const {state,id}=request,{width,height,K,stride,maxVisible}=state.render;
    const {readId,rows}=state.source;
    const slot=front===0?1:0,texture=textures['native'+slot];
    if(state.source.scene!==scene||readId!==origin||rows!==uploaded||K!==Math.ceil(rows/stride)||K*4>buffers.rawKeys.size||
       maxVisible>capacity||maxVisible>K||width>texture.width||height>texture.height)
      throw Error('request outside prepared population');
    const write=++generation;
    const output={scene,slot,write,texture,id,revision,allocation:allocations['native'+slot],readId,width,height};
    const words=frameWords(state);
    const run=track(scoped(d,()=>{
      q.writeBuffer(buffers.frame,0,words);
      if(lastCapacity!==capacity)q.writeBuffer(buffers.admitted,4,new Uint32Array([capacity]));
      const e=d.createCommandEncoder();

      if(K){
        compute(e,'project',[Math.ceil(K/256)],0);
      }else e.clearBuffer(buffers.radix_compactCount);
      for(let n=0;n<radix.length;n++){
        const {key,dispatch}=radix[n];
        if(!K&&n<3)continue;
        if(n===3)compute(e,'admit');
        compute(e,key,dispatch==='blocks'?[Math.ceil(K/2048)]:dispatch,0);
      }
      render(e,'blend',views.mid,0,state);
      compute(e,'convert',[Math.ceil(width/8),Math.ceil(height/8)],slot);
      const canvas=ctx[slot].getCurrentTexture();
      render(e,'present',canvas.createView({label:'canvas'+slot}),slot,state);
      q.submit([e.finish()]);
      return q.onSubmittedWorkDone();
    }).then(async()=>{
      await terminal;check();
      lastCapacity=capacity;
      output.derived=prepared;
      return output;
    }));
    if(!focusStarted){
      focusStarted=true;
      if(onFocus)track(focus(output,K).then(depth=>{
        if(!closed&&!lost&&generation===write)onFocus(depth);
      },()=>onFocus(null)));
    }
    return run;
  }
  function copy(out,{width,height}){
    check();
    if(out!==display||out.slot!==front||out.texture!==textures['native'+front]||width!==out.width||height!==out.height)
      throw Error('missing displayed texture');
    const pitch=Math.ceil(width/64)*256;
    let target;
    // Submit synchronously. Once enqueued, later draws can safely reuse this texture.
    return track(scoped(d,()=>{
      target=buffer('save',pitch*height,U.COPY_DST|U.MAP_READ);
      const e=d.createCommandEncoder();
      e.copyTextureToBuffer({texture:out.texture,origin:[0,0,0]},{buffer:target,bytesPerRow:pitch},[width,height,1]);
      q.submit([e.finish()]);
      const fence=q.onSubmittedWorkDone();
      copies.set(out.texture,fence);
      const done=()=>{if(copies.get(out.texture)===fence)copies.delete(out.texture);};
      fence.then(done,done);
      return Promise.allSettled([fence,target.mapAsync(M)]).then(results=>{
        for(const r of results)if(r.status==='rejected')throw r.reason;
      });
    }).then(()=>{
      const data=new Uint8Array(target.getMappedRange()),pixels=new Uint8Array(width*height*4);
      for(let y=0;y<height;y++)pixels.set(data.subarray(y*pitch,y*pitch+width*4),y*width*4);
      return pixels;
    }).finally(()=>{
      if(target?.mapState==='mapped')target.unmap();release(target);
    }));
  }
  function publish(out){
    check();
    if(out.scene!==scene||out.revision!==revision||out.readId!==origin||!prepared||out.derived!==prepared||
       out.slot===front||out.write!==generation||out.texture!==textures['native'+out.slot])
      throw Error('foreign output');
    for(let i=0;i<2;i++)canvases[i].style.zIndex=i===out.slot?'2':'1';
    front=out.slot;display=out;
  }
  function close(force=false){
    if(closing)return closing;
    closed=true;front=-1;display=null;
    const terminalWork=q.onSubmittedWorkDone();
    // Only a user-aborted read or page exit can cut off outstanding GPU work.
    // Regular replacement must preserve a pending save map.
    if(force)d.destroy();
    closing=Promise.allSettled([...pending,ready,focusReady,terminalWork]).then(()=>{
      groups.clear();
      for(const resource of owned)release(resource);
      for(const c of ctx)c.unconfigure();
      if(!force)d.destroy();
    });
    return closing;
  }
  return {initialize:spec=>track(initialize(spec)),upload,finish:meta=>track(finish(meta)),
    ensure:render=>track(ensure(render)),draw,publish,copy,close};
}

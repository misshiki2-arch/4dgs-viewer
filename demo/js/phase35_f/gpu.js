import {sciencePool} from './science_pool.js';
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
  const {scalingModifier=1,sigmaScale=1,prefilter=0,sh=[0,0],off,period=33,gray=0,presentation=[1280,720]}=state.render;
  floats.set([state.effective,scalingModifier,sigmaScale,prefilter],52);
  words.set([...presentation,sh[0]|(sh[1]<<2)|(off?16:0)|(state.source.shape==='static'?0:32),gray],56);
  floats[63]=sh[1]?period:1;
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

export function placement(seen,input){
  const {N,L=1}=typeof input==='number'?{N:input}:input;
  sizes(N);
  const b=Math.min(seen.maxBufferSize,seen.maxStorageBufferBindingSize);
  const groups=seen.maxComputeWorkgroupsPerDimension,extra=12*(L-1);
  const rows=Math.min(Math.max(1,N),Math.floor(b/Math.max(rowBytes,extra)),256*groups);
  if(!(rows>0))throw Error('maxStorageBufferBindingSize / workgroup limit');
  const split=N*48>b;
  const maxP=Math.min(Math.floor(b/(split?32:48)),2048*groups);
  return {N,L,extra,rows,multi:N>rows,split,maxP,b};
}
function limits(seen,stage,input){
  const {N,rows,maxP,extra,split}=placement(seen,input);
  const storage=Math.max(rows*Math.max(rowBytes,extra),Math.min(maxP,N)*(split?32:48),1024);
  const side=seen.maxTextureDimension2D;
  const minimum={maxComputeInvocationsPerWorkgroup:256,maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:8,
    maxComputeWorkgroupStorageSize:11264,maxComputeWorkgroupsPerDimension:Math.max(256,Math.ceil(rows/256),Math.ceil(Math.min(maxP,N)/2048)),
    maxBindingsPerBindGroup:8,maxStorageBuffersPerShaderStage:7,maxUniformBufferBindingSize:256,
    maxStorageTexturesPerShaderStage:1,maxSampledTexturesPerShaderStage:1,maxTextureDimension2D:side,
    maxStorageBufferBindingSize:storage,maxBufferSize:Math.max(storage,12288,Math.min(seen.maxBufferSize,Math.ceil(side/64)*256*side))};
  const defaults={maxStorageBufferBindingSize:134217728,maxTextureDimension2D:8192,maxBufferSize:268435456,maxComputeWorkgroupsPerDimension:65535};
  if(seen.maxUniformBuffersPerShaderStage<(input.science&&N>rows?3:2)||side<1)throw Error(stage+' uniform or texture limits');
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
  let serial=0,display=null,update=0;
  const enlarged=new Set();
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
  let pipeline,ready,focusReady,plan,projectCapacity=0;
  let parts=[],picking=false;
  const pool=sciencePool(list=>{
    for(const part of list)for(const b of Object.values(part))if(typeof b==='object')release(b);
  });
  const edge=Math.min(d.limits.maxTextureDimension2D,16*65535);
  const nativeLimit=Math.min(edge,8*d.limits.maxComputeWorkgroupsPerDimension);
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
  function bind(pass,key,slot=0,inputs=parts){
    const {pipe,bindings}=pipeline.pipes[key];
    const label=key+'-'+slot;
    const temporary=plan.science&&(key==='prepare'||key==='project');
    if(!groups.has(label)){
      const entries=bindings.map(([binding,name])=>{
        const view=views[name==='native'?'native'+slot:name];
        const resource={buffer:inputs[slot]?.[name]??buffers[name]};
        if(name==='rawKeys'&&key!=='project'&&!key.startsWith('blend'))resource.size=4*projectCapacity;
        return {binding,resource:view||resource};
      });
      groups.set(label,d.createBindGroup({label,layout:pipe.getBindGroupLayout(0),entries}));
    }
    pass.setPipeline(pipe);pass.setBindGroup(0,groups.get(label));
    if(temporary)groups.delete(label);
  }
  function compute(e,label,dispatch=[1],slot=0,inputs=parts){
    const pass=e.beginComputePass({label});
    bind(pass,label,slot,inputs);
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
    plan=placement(d.limits,spec);
    if(spec.science){
      plan.science=true;
      plan.pick=d.limits.maxColorAttachments>=2&&d.limits.maxColorAttachmentBytesPerSample>=12;
      if(!plan.pick)plan.pickReason='番号面の同時出力上限';
    }
    pipeline=compile(d,format,load,{...spec,...plan});
    ready=pipeline.ready.catch(e=>{readyError=e;});
    focusReady=pipeline.focus.catch(e=>{focusError=e;});
    const fixed=sizes(N);
    await scoped(d,()=>{
      for(const c of ctx)c.configure({device:d,format,alphaMode:'opaque',usage:T.RENDER_ATTACHMENT});
      for(const name of ['window','frame','index'])allocate(name,fixed[name]);
      if(plan.science)buffers.tf=buffer('tf',128,U.UNIFORM|U.COPY_DST);
      else for(let lo=0;lo<Math.max(1,N);lo+=plan.rows){
        const hi=Math.min(lo+plan.rows,N),len=Math.max(1,hi-lo);
        const store=(key,bytes)=>buffer(key,len*bytes,U.STORAGE|U.COPY_DST);
        const part={lo,hi,mother:store('mother',96),derived:store('derived',48)};
        if(plan.extra)part.coefficients=store('coefficients',plan.extra);
        if(plan.multi){
          part.interval=buffer('interval',16,U.UNIFORM|U.COPY_DST);
          q.writeBuffer(part.interval,0,new Uint32Array([lo,hi,plan.L,0]));
        }
        parts.push(part);
      }
      q.writeBuffer(buffers.index,0,indexData());
    });
    await pipeline.prepare;check();
    if(plan.science){
      await ready;const fault=await pipeline.picking;
      check();if(readyError)throw readyError;
      if(fault){plan.pick=false;plan.pickReason=fault;}
      uploaded=N;
    }
  }
  function prepare(slot,start,n,g,h,inputs=parts){
    const words=new Uint32Array([start,n,0,0]);
    new Float32Array(words.buffer).set([g,h],2);
    q.writeBuffer(buffers.window,0,words);
    const e=d.createCommandEncoder();
    compute(e,'prepare',[Math.ceil(n/256)],slot,inputs);q.submit([e.finish()]);
  }
  function upload({first,count,buffer}){
    check();
    if(prepareError)throw prepareError;
    if(first!==uploaded||!Number.isInteger(count)||count<1||count>windowRows||first+count>N)throw Error('window order');
    uploaded+=count;
    const done=track(scoped(d,()=>{
      const E=plan.extra;
      for(let i=Math.floor(first/plan.rows);i*plan.rows<first+count;i++){
        const part=parts[i],start=Math.max(part.lo,first);
        const n=Math.min(first+count,part.hi)-start;
        q.writeBuffer(part.mother,(start-part.lo)*rowBytes,buffer,(start-first)*rowBytes,n*rowBytes);
        if(E)q.writeBuffer(part.coefficients,(start-part.lo)*E,buffer,windowRows*rowBytes+(start-first)*E,n*E);
        prepare(i,start-part.lo,n,1,1);
      }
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
    const formula=source.geometry.formula;
    prepared={scene,readId:origin,formula,g:1,h:1};
    update++;
    terminal=track(Promise.allSettled([...preparing]).then(()=>{
      check();if(prepareError)throw prepareError;

    }));
    return {terminal};
  }

  function selectParts([bases,derived,values]){
    return bases.map((m,i)=>({...m,derived:derived[i].derived,attribute:values[i].attribute}));
  }
  function acquireScience(frame,attribute,g,read,signal){
    check();
    return pool.acquire([frame.frameRef,g,attribute],async(arrays,needed)=>{
      const [base,derived,values]=arrays;
      const [xyz,geometry,column]=needed;
      if(!needed.some(Boolean))return;
      await track(scoped(d,()=>{
        for(let lo=0;lo<N;lo+=plan.rows){
          const hi=Math.min(lo+plan.rows,N);
          const store=(key,size)=>buffer(key,(hi-lo)*size,U.STORAGE|U.COPY_DST);
          if(xyz){
            const p={lo,hi,mother:store('mother',96)};
            base.push(p);
            if(plan.multi){
              p.interval=buffer('interval',16,U.UNIFORM|U.COPY_DST);
              q.writeBuffer(p.interval,0,new Uint32Array([lo,hi,1,0]));
            }
          }
          if(geometry)derived.push({derived:store('derived',48)});
          if(column)values.push({attribute:store('attribute',8)});
        }
        return q.onSubmittedWorkDone();
      }));
      const selected=selectParts(arrays);
      for(let first=0;first<N;first+=32768){
        check();signal.throwIfAborted();
        const count=Math.min(32768,N-first);
        const win=xyz||column?await read(first,xyz,column,signal):{};
        check();signal.throwIfAborted();
        if((xyz&&win.mother?.byteLength!==count*96)||(column&&win.attribute?.byteLength!==count*8))
          throw Error('science window size');
        await track(scoped(d,()=>{
          for(let i=Math.floor(first/plan.rows);i*plan.rows<first+count;i++){
            const p=selected[i],start=Math.max(first,p.lo),n=Math.min(p.hi,first+count)-start;
            if(xyz)q.writeBuffer(p.mother,96*(start-p.lo),win.mother,96*(start-first),96*n);
            if(column)q.writeBuffer(p.attribute,8*(start-p.lo),win.attribute,8*(start-first),8*n);
            if(geometry)prepare(i,start-p.lo,n,g,1,selected);
          }
          return q.onSubmittedWorkDone();
        }));
      }
    },signal);
  }
  // Number targets are optional and independent of the displayed color.
  async function numberTarget(slot,width,height){
    if(!plan.pick)return;
    const name='pick'+slot,old=textures[name];
    if(old?.width===width&&old.height===height)return;
    const copy=copies.get(old);
    if(copy)await Promise.allSettled([copy]);
    check();
    release(old);delete textures[name];delete views[name];
    try{
      await scoped(d,()=>{
        const t=own(d.createTexture({label:name,size:[width,height],format:'r32uint',usage:T.RENDER_ATTACHMENT|T.COPY_SRC}));
        textures[name]=t;views[name]=t.createView({label:name});allocations[name]=++serial;
      });
    }catch(e){
      release(textures[name]);delete textures[name];delete views[name];
      plan.pick=false;plan.pickReason=String(e);
    }
  }
  function pick(out,x,y){
    check();
    if(picking)throw Error('番号転送中');
    if(out!==display||!out.number||out.number!==textures['pick'+front]||
       !Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=out.width||y>=out.height)
      throw Error(out?.pickReason||'番号面なし');
    let target;
    picking=true;
    return track(scoped(d,()=>{
      target=buffer('pixel',256,U.COPY_DST|U.MAP_READ);
      const e=d.createCommandEncoder();
      e.copyTextureToBuffer({texture:out.number,origin:[x,y,0]},{buffer:target,bytesPerRow:256},[1,1,1]);
      q.submit([e.finish()]);
      const fence=q.onSubmittedWorkDone(),clear=()=>{if(copies.get(out.number)===fence)copies.delete(out.number);};
      copies.set(out.number,fence);fence.then(clear,clear);
      return Promise.allSettled([fence,target.mapAsync(M)]).then(results=>{
        for(const r of results)if(r.status==='rejected')throw r.reason;
      });
    }).then(()=>{
      check();
      const number=new Uint32Array(target.getMappedRange())[0];
      if(number>N)throw Error('番号範囲外');
      return number?number-1:null;
    }).finally(()=>{discard(target);picking=false;}));
  }
  function checkCopy(width,height){
    const size=Math.ceil(width/64)*256*height;
    if(size>d.limits.maxBufferSize||height*(4*width+1)*1.001>=2**31)throw Error('原寸取出し容量不足 '+size+' B');
  }
  async function ensure({K,maxVisible,width,height,presentation=[],scalingModifier:g=1,sigmaScale:h=1},output=false,obsolete=()=>false){
    check();
    const slot=front===0?1:0;
    if(K>plan.maxP)throw Error('投影容量不足 '+(plan.split?32:48)*K+' B / 間隔 '+Math.ceil(uploaded/plan.maxP)+' 以上');
    if(Math.max(width,height)>nativeLimit||(!output&&presentation.some(v=>v>edge)))throw Error('描画辺上限 '+nativeLimit);
    if(output)checkCopy(width,height);
    if(plan.science&&!output){
      if(presentation.some((w,i)=>(2*w-1)*(i?height:width)>0xffffffff))throw Error('表示座標範囲外');
      await numberTarget(slot,width,height);
      check();
    }
    if(!plan.science&&(g!==prepared?.g||h!==prepared?.h)){
      await terminal;check();
      const key={scene,readId:origin,formula:prepared.formula,g,h};
      const ticket=++update;
      prepared={...key,g:null,h:null};
      for(const [i,{lo,hi}] of parts.entries()){
        const n=Math.min(hi,uploaded)-lo;
        for(let start=0;start<n;start+=windowRows){
          check();
          if(obsolete()||ticket!==update)return;
          await scoped(d,()=>{
            prepare(i,start,Math.min(n-start,windowRows),g,h);
            return q.onSubmittedWorkDone();
          });
        }
      }
      check();if(ticket!==update||obsolete())return;
      prepared=key;
    }
    if(obsolete())return;
    const P=Math.max(K,1,projectCapacity),C=Math.max(maxVisible,1,capacity);
    const {mother,derived,...work}=sizes(N,P,C);
    if(plan.split){work.rawKeys=20*P;work.projected=32*P;}
    const need=Object.entries(work).filter(([name,size])=>!(buffers[name]?.size>=size));
    const faces=['mid','native'+slot];
    if(front<0)faces.push('native1');
    const grow=faces.filter(k=>plan.pick&&k==='mid'&&!output?(textures[k]?.width!==width||textures[k]?.height!==height):!(textures[k]?.width>=width&&textures[k]?.height>=height));
    if(!need.length&&!grow.length)return;
    revision++; // invalidate an optional focus job that has not submitted
    const refs=[focusFence,...grow.map(k=>copies.get(textures[k]))].filter(Boolean);
    if(refs.length)await Promise.allSettled(refs);
    check();
    if(obsolete())return;
    const extents={};
    groups.clear();
    for(const [name] of need){release(buffers[name]);delete buffers[name];}
    for(const name of grow){
      const old=textures[name];
      extents[name]=[width,height];
      delete views[name];delete textures[name];release(old);
    }
    try{
      await scoped(d,()=>{
        for(const [name,size] of need)allocate(name,size);
        for(const label of grow){
          const mid=label==='mid';
          const usage=T.TEXTURE_BINDING|(mid?T.RENDER_ATTACHMENT:T.STORAGE_BINDING|T.COPY_SRC);
          const tex=own(d.createTexture({label,size:extents[label],format:mid?'rgba16float':'rgba8unorm',usage}));
          if(output)enlarged.add(label);
          textures[label]=tex;views[label]=tex.createView({label});allocations[label]=++serial;
        }
      });
      check();capacity=C;projectCapacity=P;
    }catch(e){
      for(const [name] of need){release(buffers[name]);delete buffers[name];}
      for(const name of grow){release(textures[name]);delete textures[name];delete views[name];}
      if(!buffers.keys)capacity=0;
      if(!buffers.rawKeys||!buffers.projected)projectCapacity=0;
      throw e;
    }
  }
  function releaseOutput(){
    if(enlarged.size)groups.clear();
    for(const label of enlarged){
      release(textures[label]);delete textures[label];delete views[label];
    }
    enlarged.clear();
  }
  function render(e,label,view,slot,state,number=null){
    const colorAttachments=[view,number].filter(Boolean).map(view=>({view,loadOp:'clear',clearValue:[0,0,0,0],storeOp:'store'}));
    const pass=e.beginRenderPass({label,colorAttachments});
    bind(pass,label,slot);
    if(label.startsWith('blend')){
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
  function draw(request,onFocus,input){
    if(!plan.science)return submit(request,onFocus);
    check();
    const {source,render}=request.state;
    const unpin=input.pin();
    try{
      if(input.keys[0]!==source.frameRef||input.keys[1]!==source.frameRef+'@'+render.scalingModifier||
         input.keys[2]!==source.frameRef+'#'+source.attribute||source.generations.some((v,i)=>v!==input.ids[i]))
        throw Error('入力世代不一致');
      parts=selectParts(input.arrays);
      origin=source.readId;
      prepared={scene,readId:origin,g:render.scalingModifier,h:1,generations:input.ids};
      return submit(request).finally(unpin);
    }catch(e){unpin();throw e;}
  }
  function submit(request,onFocus){
    check();
    if(prepareError)throw prepareError;
    const {state,id}=request,{width,height,K,stride,maxVisible}=state.render;
    const {readId,rows}=state.source;
    const slot=front===0?1:0,texture=textures['native'+slot];
    if(state.source.scene!==scene||readId!==origin||rows!==uploaded||K!==Math.ceil(rows/stride)||K>projectCapacity||
       buffers.rawKeys.size<(plan.split?20:4)*projectCapacity||buffers.projected.size<(plan.split?32:48)*projectCapacity||
       prepared.g!==(state.render.scalingModifier??1)||prepared.h!==(state.render.sigmaScale??1)||
       maxVisible>capacity||maxVisible>K||width>texture.width||height>texture.height)
      throw Error('request outside prepared population');
    const write=++generation;
    const output={scene,slot,write,texture,id,revision,derived:prepared,allocation:allocations['native'+slot],readId,width,height};
    if(plan.science&&!request.output){
      output.number=plan.pick?textures['pick'+slot]:null;
      output.pickReason=plan.pickReason;
      output.numberAllocation=plan.pick?allocations['pick'+slot]:null;
    }
    const words=frameWords(state);
    let target;
    const pitch=Math.ceil(width/64)*256;
    const run=track(scoped(d,()=>{
      request.progress?.('encoded',output);
      q.writeBuffer(buffers.frame,0,words);
      if(plan.science)q.writeBuffer(buffers.tf,0,new Float32Array(state.tf.words));
      if(lastCapacity!==capacity)q.writeBuffer(buffers.admitted,4,new Uint32Array([capacity]));
      const e=d.createCommandEncoder();

      if(K){
        parts.forEach(({lo,hi},i)=>{
          const n=Math.ceil(Math.min(hi,rows)/stride)-Math.ceil(lo/stride);
          if(n>0)compute(e,'project',[Math.ceil(n/256)],i);
        });
      }else e.clearBuffer(buffers.radix_compactCount);
      for(let n=0;n<radix.length;n++){
        const {key,dispatch}=radix[n];
        if(!K&&n<3)continue;
        if(n===3)compute(e,'admit');
        compute(e,key,dispatch==='blocks'?[Math.ceil(K/2048)]:dispatch,0);
      }
      render(e,output.number?'blendPick':'blend',views.mid,0,state,output.number?views['pick'+slot]:null);
      compute(e,'convert',[Math.ceil(width/8),Math.ceil(height/8)],slot);
      if(request.output){
        target=buffer('save',pitch*height,U.COPY_DST|U.MAP_READ);
        e.copyTextureToBuffer({texture,origin:[0,0,0]},{buffer:target,bytesPerRow:pitch},[width,height,1]);
      }else{
        const [w,h]=state.render.presentation??[1280,720],back=canvases[slot];
        if(back.width!==w)back.width=w;
        if(back.height!==h)back.height=h;
        const canvas=ctx[slot].getCurrentTexture();
        if(canvas.width!==w||canvas.height!==h)throw Error('提示面の寸法不一致');
        render(e,'present',canvas.createView({label:'canvas'+slot}),slot,state);
      }
      q.submit([e.finish()]);
      request.progress?.('submitted',output);
      return q.onSubmittedWorkDone();
    }).then(async()=>{
      await terminal;if(!request.output)check();
      lastCapacity=capacity;
      if(output.derived!==prepared||write!==generation||lost)throw lost??Error('書込み失効');
      request.progress?.('copied',output);
      return output;
    }));
    if(request.output){
      return run.then(result=>{
        result.pixels=track(Promise.resolve().then(()=>target.mapAsync(M)).then(()=>packed(target,width,height,pitch))
          .finally(()=>discard(target)));
        result.pixels.catch(()=>{});
        return result;
      },e=>{discard(target);throw e;});
    }
    if(!focusStarted&&Math.ceil(K/256)<=d.limits.maxComputeWorkgroupsPerDimension){
      focusStarted=true;
      if(onFocus)track(focus(output,K).then(depth=>{
        if(!closed&&!lost&&generation===write)onFocus(depth);
      },()=>onFocus(null)));
    }
    return run;
  }
  function packed(target,width,height,pitch){
    const data=new Uint8Array(target.getMappedRange()),pixels=new Uint8Array(width*height*4);
    for(let y=0;y<height;y++)pixels.set(data.subarray(y*pitch,y*pitch+width*4),y*width*4);
    return pixels;
  }
  function discard(target){
    if(target?.mapState==='mapped')target.unmap();
    release(target);
  }
  function copy(out,{width,height}){
    check();
    if(out!==display||out.slot!==front||out.texture!==textures['native'+front]||width!==out.width||height!==out.height)
      throw Error('missing displayed texture');
    const pitch=Math.ceil(width/64)*256;
    let target;
    checkCopy(width,height);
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
    }).then(()=>packed(target,width,height,pitch)).finally(()=>discard(target)));
  }
  function publish(out){
    check();
    if(out.scene!==scene||out.revision!==revision||out.readId!==origin||!prepared||out.derived!==prepared||
       out.slot===front||out.write!==generation||out.texture!==textures['native'+out.slot])
      throw Error('foreign output');
    for(let i=0;i<2;i++){
      canvases[i].style.zIndex=i===out.slot?'2':'1';
      canvases[i].style.visibility=i===out.slot?'visible':'hidden';
    }
    front=out.slot;display=out;
  }
  function close(force=false){
    if(closing)return closing;
    closed=true;front=-1;display=null;pool.close();
    const terminalWork=q.onSubmittedWorkDone();
    // Only a user-aborted read or page exit can cut off outstanding GPU work.
    // Regular replacement must preserve a pending save map.
    if(force)d.destroy();
    closing=Promise.allSettled([...pending,ready,focusReady,terminalWork]).then(async()=>{
      while(pending.size)await Promise.allSettled([...pending]);
      groups.clear();
      for(const resource of owned)release(resource);
      for(const c of ctx)c.unconfigure();
      if(!force)d.destroy();
    });
    return closing;
  }
  return {edge,nativeLimit,get maxP(){return plan?.maxP;},checkCopy,initialize:spec=>track(initialize(spec)),upload,finish:meta=>track(finish(meta)),
    ensure:(render,output,obsolete)=>track(ensure(render,output,obsolete)),releaseOutput,draw,publish,copy,pick,acquireScience,close};
}

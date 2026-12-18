import {allocation,packBank,UPLOAD_WINDOW} from './phase35_scene.js';
import {createFrameGraph} from './phase35_frame.js';
import {createPresentation} from './phase35_present.js';
import {continuousSaveNames} from './common_4dgs_continuous_capture.js';
import {buildOpaqueWebGpuPngAlphaNormalizationEvidence,downloadCanvasPng} from './debug_download_utils.js';
import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';

// Only a measured selection can authorize a native-layer snapshot.
function confirmedLayer(word,references,sequence){
  const kept=word&3,work=(word>>>2)&3,pick=(word>>>4)&3,clear=(word>>>6)&3,mask=(word>>>8)&3;
  if(word>>>10 || (sequence===1 && kept!==0) || kept>2 || work!==(kept===1?2:1) || pick!==work ||
    clear!==work || mask!==(references?work:0))throw Error('phase35:layer-rejected');
  return pick;
}
let deviceSequence=0;
export async function openPhase35({raw,scene,canvas,statusCanvas,isCurrent,onLost,evaluation=null,executionKind='webgpu'}) {
  const initAt=evaluation?performance.now():null;
  if(raw.activeShDegree!==0 || raw.activeShDegreeT!==0 || raw.rotationRDim!==4 || raw.tDim!==1)throw Error('phase35:adopted-SH0-required');
  const adapter=await navigator.gpu?.requestAdapter();
  if(!adapter)throw Error('phase35:adapter-unavailable');
  const plan=allocation(raw.N,adapter.limits.minUniformBufferOffsetAlignment);
  const limits={maxStorageBufferBindingSize:Math.max(plan.sizes.bank,plan.sizes.pairs0,plan.sizes.tiles),
    maxBufferSize:Math.max(...Object.values(plan.sizes),plan.saveOverlap-plan.normal),maxComputeInvocationsPerWorkgroup:256,
    maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:8,maxComputeWorkgroupsPerDimension:Math.max(80,Math.ceil(plan.pairs/256)),
    maxComputeWorkgroupStorageSize:4112,maxStorageBuffersPerShaderStage:8,maxTextureDimension2D:1280,maxTextureArrayLayers:2,
    maxStorageTexturesPerShaderStage:1,maxSampledTexturesPerShaderStage:1,maxUniformBuffersPerShaderStage:2};
  for(const [key,min] of Object.entries(limits))if(!(adapter.limits[key]>=min))throw Error('phase35:unsupported-'+key);
  const device=await adapter.requestDevice({requiredLimits:limits,...(evaluation?.timestampRequested&&adapter.features?.has('timestamp-query')?
    {requiredFeatures:['timestamp-query']}:{})});
  const deviceId=++deviceSequence,owned=[],buffers={},active=new Set();
  let failed=null,closed=false,closing=null,confirmed=null,saving=false,initializing=true,layers,encode,present;
  function assertLive() {
    if(failed)throw failed;
    if(closed || !isCurrent())throw new InteractiveSuperseded('phase35-scene');
  }
  function fault(error){
    if(closed||failed)return;failed=error;confirmed=null;evaluation?.failure(error);onLost(error);
    if(!initializing)retire().catch(()=>{});
  }
  device.lost.then(info=>fault(Error('phase35:device-lost '+info.message)));
  device.addEventListener('uncapturederror',event=>fault(event.error));
  async function drain() {
    try{await device.queue.onSubmittedWorkDone();}
    catch(error){fault(error);device.destroy();await device.lost;throw error;}
  }
  async function scoped(action) {
    device.pushErrorScope('out-of-memory');device.pushErrorScope('validation');
    let primary;
    try{action();}catch(error){primary=error;}
    const scopes=[device.popErrorScope(),device.popErrorScope()];
    const errors=await Promise.all(scopes);
    if(primary || errors.some(Boolean))throw primary??Error(errors.find(Boolean).message);
  }
  const own=r=>{owned.push(r);return r;};
  function track(task){
    active.add(task);task.then(()=>active.delete(task),()=>active.delete(task));return task;
  }
  function retire(){
    if(!closing){
      closed=true;confirmed=null;evaluation?.retire('scene-retired');
      closing=(async()=>{await Promise.allSettled([...active]);try{await drain();}finally{
        for(const r of owned)r.destroy();device.destroy();
      }})();
    }
    return closing;
  }
  try{
    assertLive();
    for(const [key,min] of Object.entries(limits))if(!(device.limits[key]>=min))throw Error('phase35:device-limit-'+key);
    const U=GPUBufferUsage,T=GPUTextureUsage;
    await scoped(()=>{
      for(const [name,size] of Object.entries(plan.sizes)){
        const usage=name==='terminal'?U.MAP_READ|U.COPY_DST:
          ['frame','parameters'].includes(name)?U.UNIFORM|U.COPY_DST:
          U.STORAGE|U.COPY_DST|(name==='state'||(evaluation&&name==='frontInfo')?U.COPY_SRC:0)|(name==='indirect'?U.INDIRECT:0);
        buffers[name]=own(device.createBuffer({label:'phase35-'+name,usage,size}));
      }
      layers=own(device.createTexture({label:'phase35-layers',size:[640,360,2],format:'rgba8unorm',
        usage:T.STORAGE_BINDING|T.TEXTURE_BINDING|T.COPY_SRC}));
      encode=createFrameGraph(device,buffers,layers,Math.max(device.limits.minUniformBufferOffsetAlignment,256));
      present=createPresentation(device,canvas,statusCanvas,buffers,layers,navigator.gpu.getPreferredCanvasFormat());
    });
    const chunk=Math.max(1,Math.min(plan.bankRows,Math.floor(UPLOAD_WINDOW/96)));
    const window=new ArrayBuffer(chunk*96);
    for(let i=0;i<plan.bankRows;i+=chunk){
      assertLive();const n=Math.min(chunk,plan.bankRows-i);
      packBank(raw,i,n,window);
      await scoped(()=>device.queue.writeBuffer(buffers.bank,i*96,window,0,n*96));await drain();
    }
    assertLive();
    if(evaluation)await scoped(()=>evaluation.bind({device,own,track,adapter,kind:executionKind,plan,scene,deviceId,
      uploadBytes:plan.bankRows*96,initAt}));
    initializing=false;
  }catch(error){try{await retire();}catch{}throw error;}

  function check(token){assertLive();if(!token.owner.matches(token))throw new InteractiveSuperseded('phase35-epoch');}
  async function render(token,operations,observation){
    confirmed=null;check(token);
    const b=token.binding,ids=[scene,deviceId,token.operation.sequence,b.epoch];
    if(!ids[2] || ids.some(x=>!Number.isSafeInteger(x)||x<0||x>0xffffffff))throw Error('phase35:generation-range');
    await scoped(()=>{
      observation?.mark('encodeStart');
      const cmd=device.createCommandEncoder();encode(cmd,b,ids,observation);device.queue.submit([cmd.finish()]);observation?.mark('computeSubmit');
    });
    await drain();observation?.mark('computeDone');check(token);
    await scoped(()=>{
      const cmd=device.createCommandEncoder();present(cmd);
      observation?.copy(cmd,buffers,Math.ceil(b.output.width/80));
      if(!b.preview)cmd.copyBufferToBuffer(buffers.state,0,buffers.terminal,0,64);
      device.queue.submit([cmd.finish()]);observation?.mark('publishSubmitted');
    });
    await drain();observation?.mark('presentComplete');check(token);
    if(b.preview)return {phase35PreviewSubmitted:true};
    let mapped=false,data;
    try{
      await buffers.terminal.mapAsync(GPUMapMode.READ);mapped=true;
      data=new Uint32Array(buffers.terminal.getMappedRange().slice(0));
    }finally{if(mapped)buffers.terminal.unmap();}
    evaluation?.terminal?.(token,ids,data);
    check(token);
    if(data[0]!==1 || ids.some((id,i)=>data[i+1]!==id) || data[5]!==b.selection.candidateCount ||
        data[7]!==Math.min(data[6],b.selection.visibleLimit) || data[6]>data[5] || data[9]!==Math.ceil(b.output.width/80) ||
        data[10]!==data[5] || data[8]!==data[11] || data[8]!==data[12] || data[13] ||
        new Float32Array(data.buffer)[15]!==Math.fround(b.time.effective))throw Error('phase35:terminal-rejected');
    const layer=confirmedLayer(data[14],data[8],ids[2]);
    if(!operations.presented(token.operation))throw new InteractiveSuperseded('phase35-confirmation');
    const receipt={schema:'phase35-banded-frame-v1',status:'confirmed',scene,deviceId,generation:ids[2],epoch:ids[3],
      textureIdentity:'phase35-front/'+scene+'/'+deviceId+'/'+ids[2],request:token.request,
      K:data[5],V:data[6],A:data[7],R:data[8],completedBands:data[9],coveredCandidates:data[10],
      emittedReferences:data[11],coveredReferences:data[12],sourceRowMapping:{first:0,stride:b.selection.stride,physicalIdentity:'not-provided'},
      native:b.output,presentation:b.presentation,presentedTime:new Float32Array(data.buffer)[15]};
    evaluation?.confirmed(receipt);observation?.mark('confirmed');confirmed={token,operations,receipt,texture:layers,layer};return {phase35Receipt:receipt};
  }
  function valid(saved){
    return !!saved && saved===confirmed && saved.texture===layers && !failed && !closed && isCurrent() && saved.token.owner.matches(saved.token) &&
      saved.operations.confirmed(saved.token.operation) && saved.operations.state().phase==='idle';
  }
  async function capture({naming,download}) {
    continuousSaveNames(naming);
    const stem=naming.work+'-run'+naming.run+'-phase35';
    const names={png:stem+'-native.png',record:stem+'-record.json'},saved=confirmed;
    if(saving || !valid(saved))throw Error('phase35:save-unavailable');
    const current=()=>{if(!valid(saved))throw new InteractiveSuperseded('phase35-save');};
    saving=true;let buffer,mapped=false;evaluation?.capture('start',saved.receipt,naming);
    try{
      const {width,height}=saved.receipt.native,pitch=Math.ceil(width*4/256)*256;
      await scoped(()=>{
        buffer=device.createBuffer({label:'phase35-save',usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ,size:pitch*height});
        const cmd=device.createCommandEncoder();
        const source={texture:saved.texture,origin:{x:0,y:0,z:saved.layer-1}};
        const extent=[width,height,1];
        cmd.copyTextureToBuffer(source,{buffer,bytesPerRow:pitch},extent);
        device.queue.submit([cmd.finish()]);
        evaluation?.capture('copy',saved.receipt,{sameTexture:source.texture===layers,origin:source.origin,extent,pitch});
      });
      await buffer.mapAsync(GPUMapMode.READ);mapped=true;current();
      const bytes=new Uint8Array(buffer.getMappedRange());
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const ctx=c.getContext('2d'),pixels=ctx.createImageData(width,height);
      for(let y=0;y<height;y++)pixels.data.set(bytes.subarray(y*pitch,y*pitch+width*4),y*width*4);
      let hash=2166136261,rgbNonzeroPixelCount=0,rgbMax=0;
      for(let i=0;i<pixels.data.length;i+=4){
        const high=Math.max(pixels.data[i],pixels.data[i+1],pixels.data[i+2]);
        rgbNonzeroPixelCount+=Number(high>0);rgbMax=Math.max(rgbMax,high);
        for(let c=0;c<3;c++)hash=Math.imul(hash^pixels.data[i+c],16777619)>>>0;
        pixels.data[i+3]=255;
      }
      buffer.unmap();mapped=false;ctx.putImageData(pixels,0,0);
      const png=await downloadCanvasPng(c,names.png,{download:false});
      current();const evidence=png.encodedPngPixelEvidence;
      const normalization=buildOpaqueWebGpuPngAlphaNormalizationEvidence({width,height,
        preNormalizationPixelEvidence:{rgbHash:hash.toString(16).padStart(8,'0'),rgbNonzeroPixelCount,rgbMax},
        preNormalizationSourceIdentity:saved.receipt.textureIdentity,postNormalizationBlobIdentity:png.captureBlobIdentity,
        postNormalizationPixelEvidence:evidence});
      if(!evidence.decodeCompleted || evidence.width!==width || evidence.height!==height ||
          !normalization.alphaOnlyChanged || evidence.alphaOpaquePixelCount!==width*height)throw Error('phase35:encoded-pixels');
      const record={schema:'phase35-banded-save-v1',executionKind,naming,accepted:false,frame:saved.receipt,
        capturedTextureIdentity:saved.receipt.textureIdentity,capturedGeneration:saved.receipt.generation,
        png:png.captureBlobIdentity,pixels:evidence,normalization:{normalizedChannel:'alpha-only',
          rgbInvariant:normalization.rgbInvariant,alphaOnlyChanged:normalization.alphaOnlyChanged,
          sourceRgb:normalization.preNormalizationPixelEvidence}};
      const json=new Blob([JSON.stringify(record,null,2)],{type:'application/json'});
      current();download?.(png.blob,names.png);download?.(json,names.record);
      evaluation?.capture('complete',saved.receipt);return {record,png,json,names};
    }catch(error){evaluation?.capture('failure',saved.receipt,error);throw error;}finally{if(mapped)buffer.unmap();if(buffer){try{await drain();}finally{buffer.destroy();}}saving=false;}
  }
  return {render:(token,ops,observation)=>track(render(token,ops,observation)),save:options=>track(capture(options)),retire,
    confirmed:()=>valid(confirmed),display:()=>valid(confirmed)?confirmed.receipt:null};
}

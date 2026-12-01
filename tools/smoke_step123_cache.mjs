import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {context,linker} from './step123_interactive_fixture.mjs';
const path=resolve('demo/js/webgpu_tile_list_compositor.js');
const source=await readFile(path,'utf8');
const m=new vm.SourceTextModule(source+'\nexport {retainOutputCache,currentOutputCache,viewerCanvasTileCompositorOutputState};',
  {context,identifier:path});await m.link(linker);await m.evaluate();
const api=m.namespace,canvas={};let lose,touches=0;
const device={lost:new Promise(r=>lose=r),createBuffer(){touches++;throw Error('GPU must not be reached after loss');}};
const cached={device,outputTexture:{},canonicalOutputCompletionReady:true,lastValidProductionOutput:true};
api.retainOutputCache(canvas,cached);assert.equal(api.currentOutputCache(canvas,cached),true);
lose();await device.lost;await Promise.resolve();assert.equal(api.currentOutputCache(canvas,cached),false);
const heartbeat=await api.presentCachedWebGpuTileCompositorOutputHeartbeat({viewerCanvasState:{canvas}});
assert.equal(heartbeat.presentationHeartbeatReady,false);
const capture=await api.captureCachedWebGpuTileCompositorOutputPng({canvas,download:false});
assert.equal(capture.status,'unavailable');assert.equal(touches,0);
api.retainOutputCache(canvas,cached);assert.equal(api.currentOutputCache(canvas,cached),false);
// Late old-device loss cannot invalidate a replacement device's output.
let late;const old={device:{lost:new Promise(r=>late=r)},outputTexture:{}};
const replacement={device:{},outputTexture:{}};
api.retainOutputCache(canvas,old);api.retainOutputCache(canvas,replacement);late();await old.device.lost;await Promise.resolve();
assert.equal(api.currentOutputCache(canvas,replacement),true);
console.log(JSON.stringify({status:'pass',lostDeviceCaptureAndHeartbeatRejected:true,lateOldLossPreservesNewDevice:true,gpuExecuted:false}));
// Actual capture implementation across async encoding; only PNG/DOM and GPU I/O
// are fixtures. Refuse loss/replacement before exposing a blob or downloading.
const debug=await import('../demo/js/debug_download_utils.js');let duringEncode=null,downloads=0;
const debugBoundary=new vm.SyntheticModule(Object.keys(debug),function(){
  for(const [key,value] of Object.entries(debug))this.setExport(key,key==='downloadCanvasPng'?async(_canvas,name,options)=>{
    assert.equal(options.download,false);if(duringEncode)await duringEncode();return {blob:{},fileName:name};
  }:key==='downloadBlob'?()=>downloads++:value);
},{context});
context.GPUBufferUsage={COPY_DST:1,MAP_READ:2};context.GPUMapMode={READ:1};
context.document.createElement=()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),putImageData(){}})});
const captureModule=new vm.SourceTextModule(source+'\nexport {retainOutputCache};',{context,identifier:path});
await captureModule.link((name,ref)=>name==='./debug_download_utils.js'?debugBoundary:linker(name,ref));await captureModule.evaluate();
const low=captureModule.namespace;
function output(){let lose;const device={lost:new Promise(r=>lose=r),
  createBuffer({size}){const data=new ArrayBuffer(size);return {async mapAsync(){},getMappedRange:()=>data,unmap(){},destroy(){}};},
  createCommandEncoder:()=>({copyTextureToBuffer(){},finish:()=>({})}),queue:{submit(){},async onSubmittedWorkDone(){}}};
  const identity={generation:7,datasetCameraLabel:'fixture',datasetFrameNumber:4,datasetTime:.5,referenceCameraLabel:'fixture',outputWidth:2,outputHeight:2};
  const cached={device,outputTexture:{},outputWidth:2,outputHeight:2,generation:7,frameIdentity:identity,presentedFrameIdentity:identity,requestedStateIdentity:identity};
  return {cached,lose};
}
const valid=output();low.retainOutputCache(canvas,valid.cached);
const zero=await low.captureCachedWebGpuTileCompositorOutputPng({canvas,download:false});
assert.equal(zero.status,'success');assert.equal(zero.captureFreshnessKnown,true);
for(const kind of ['loss','replacement']){
  const current=output();low.retainOutputCache(canvas,current.cached);
  duringEncode=async()=>{if(kind==='loss'){current.lose();await current.cached.device.lost;}
    else low.retainOutputCache(canvas,output().cached);};
  // Loss keeps its primary reason; replacement is a distinct cache rejection.
  const expectedReason=kind==='loss'?'capture:device-lost':'capture:output-cache-changed';
  await assert.rejects(low.captureCachedWebGpuTileCompositorOutputPng({canvas,download:true}),
    {name:'Error',message:expectedReason});
  assert.equal(downloads,0,kind+' must not download');
}
assert.equal(downloads,0);
console.log(JSON.stringify({status:'pass',captureEncodingAwaitLossAndReplacementRejected:true,freshZeroCapture:true,pngIO:'fixture',gpuExecuted:false}));

const probe=output();probe.cached.canonicalOutputCompletionReady=true;probe.cached.lastValidProductionOutput=true;
Object.assign(probe.cached.frameIdentity,{cameraIdentity:'cpu',cameraRevision:1,controlsGeneration:1,compositingRequestIdentity:'request'});
low.retainOutputCache(canvas,probe.cached);
const snapshot={productionIdentity:{productionGeneration:7,presentedGeneration:7,
 productionFrameIdentity:probe.cached.frameIdentity,presentedFrameIdentity:probe.cached.presentedFrameIdentity}};
assert.equal(low.cachedWebGpuOutputMatchesSnapshot(canvas,snapshot),true);
assert.equal(low.cachedWebGpuOutputMatchesSnapshot(canvas,{productionIdentity:{...snapshot.productionIdentity,productionGeneration:8}}),false);
probe.lose();await probe.cached.device.lost;await Promise.resolve();
assert.equal(low.cachedWebGpuOutputMatchesSnapshot(canvas,snapshot),false);
console.log(JSON.stringify({status:'pass',snapshotMatches:true,otherGenerationRejected:true,
  lostSnapshotRejected:true,suiteComplete:true,gpuExecuted:false}));

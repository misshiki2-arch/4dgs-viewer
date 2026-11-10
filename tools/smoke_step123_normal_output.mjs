// Actual app observe/save, native graph, session, cache and PNG consumer.
// Only GPU transport and DOM/PNG codec adapters are simulated (see fixture).
import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {setup,load,root,context as c,adopted,profile,policy} from './step123_interactive_fixture.mjs';
import {normalOutputTransport} from './step123_normal_output_fixture.mjs';
const comp=await load(root+'/webgpu_tile_list_compositor.js'),runtime=await load(root+'/webgpu_production_frame_data_path.js');
const ops=await load(root+'/common_4dgs_interactive_operations.js'),download=await load(root+'/debug_download_utils.js');
const app=await readFile(root+'/viewer_app_gpu.js','utf8');
const cut=(a,b)=>{assert(app.includes(a)&&app.includes(b));return app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));};
vm.runInContext(cut('function observeInteractiveCamera()', 'function coverInteractiveInput(')+
 cut('function assertCurrentInteractiveFrame(', 'function resetInteractiveCamera(')+
 cut('async function observeInteractiveCurrent()', 'let raw = null;')+
 cut('function admitInteractiveCapture(', 'async function renderCurrentFrame('),c);
async function start(){const x=await setup(),t=normalOutputTransport();
 Object.assign(c,{...comp,...ops,raw:x.raw,interactiveSession:x.s,interactiveNormal:null,interactiveDiagnosis:null,
  interactiveObserverResult:null,latestRenderResult:null,latestViewerConnectedSchedulerRuntimeState:null,
  camera:x.camera,controls:x.controls,fileIO:x.io,canvas:t.canvas,scheduler:{state:{}},
  adoptedFrameArguments:adopted.adoptedFrameArguments,isInteractiveAdoptedScene:profile.isInteractiveAdoptedScene,
  isNormalAdoptedScene:()=>false,currentNormalScope:()=>null,getVisibleBuildConfig:()=>x.input.buildConfig,
  buildRenderOverrides:()=>({}),ui:{bgGraySlider:{value:'0'}},getNowMs:()=>performance.now(),
  buildDeterministicStateSummary:()=>adopted.adoptedDeterministicState(x.raw),
  COMPOSITING_MATH_VERSION:policy.COMPOSITING_MATH_VERSION,sanitizeSnapshotFileName:x=>x,downloadBlob:download.downloadBlob,
  buildRenderResultInspectionSummary:()=>({}),buildCanvasSizeSummary:()=>({width:1280,height:720}),
  renderCurrentFrame(){throw Error('zero route must not fabricate legacy nonblank persistence');},
  sampleCurrentFramebufferStats(){throw Error('unexpected fallback');},captureBlobFromCanvas(){throw Error('unexpected fallback');},
  requestAnimationFrame:fn=>setTimeout(()=>fn(performance.now()),0)});
 c.interactiveOperations=ops.createInteractiveOperations({invalidate:()=>x.s.invalidateInput(),snapshot:()=>x.s.observe(x.camera,x.controls),isBusy:()=>false,schedule(){}});
 async function frame(name,n){t.control.references=n;const token=await x.s.latch(name,x.input),schedulerFrameState={requestIdentity:name,requestSource:'cpu-public-save',schedulerFrameIndex:1};
  const result=await runtime.runNativeWebGpuProductionFrameDataPath({...x.input,camera:x.camera,interactiveScope:token,
   screenSpaceCamera:token.binding.camera.screenSpaceCamera,normalObservation:true,
   viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
    webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>x.s.matches(token),schedulerFrameState},metadata:{deterministicState:x.s.deterministicState(token)}});
x.s.normalCompleted(token,result.normalReceipt);c.interactiveNormal={session:x.s,token,result,schedulerFrameState};
  c.latestRenderResult={status:'normal-presented'};c.latestViewerConnectedSchedulerRuntimeState={schedulerFrameState};return result;}
 return {...x,t,frame};}
const out=process.argv[2];
test('public save: nonblack A -> independent zero B -> actual observe/persistence/admit/encode/recheck/download',async()=>{
 const x=await start();await x.frame('CPU-A',1);const A=x.t.textures.find(t=>t.d.label?.includes('compositor-output'));
 const B=await x.frame('CPU-B',0);assert.equal(A.destroyCount,1);assert.equal(x.t.counts().copies,0);
 const before=x.t.counts(),result=await c.saveCurrentCanvasPng({name:'cpu-zero.png'});
 assert.equal(x.t.counts().dispatches,before.dispatches);assert.equal(x.t.downloads.length,1);
 assert.equal(result.capturedOutputGeneration,B.normalReceipt.productionIdentity.productionGeneration);
 assert.equal(c.latestRenderResult.interactiveZeroReferencePersistence.samples.length,8);
 assert.equal(c.latestRenderResult.interactiveZeroReferencePersistence.presentationAllSampledFramesNonBlank,false);
 const png=Buffer.from(await x.t.downloads[0].blob.arrayBuffer());assert.equal(png.subarray(1,4).toString(),'PNG');
 if(out){await mkdir(out,{recursive:true});await writeFile(out+'/cpu-zero.png',png,{flag:'wx'});}
});
test('observed B rejection never resurrects released A or publishes PNG',async()=>{
 const x=await start();await x.frame('CPU-A',1);const A=x.t.textures.find(t=>t.d.label?.includes('compositor-output'));
 await x.frame('CPU-B',0);assert.equal(A.destroyCount,1);x.t.control.corruptOutput=true;
 await assert.rejects(c.saveCurrentCanvasPng(),/zero-observation/);assert.equal(x.t.downloads.length,0);
 const capture=await comp.captureCachedWebGpuTileCompositorOutputPng({canvas:x.t.canvas,download:false});
 assert.notEqual(capture.status,'success');assert.equal(A.destroyCount,1);
 const heartbeat=await comp.presentCachedWebGpuTileCompositorOutputHeartbeat({viewerCanvasState:{canvas:x.t.canvas}});
 assert.equal(heartbeat.presentationHeartbeatRan,false);
});
test('clear-only black (alpha 255) cannot stand in for zero output (alpha 0)',async()=>{
 const x=await start();await x.frame('CPU-A',1);await x.frame('CPU-B',0);x.t.control.clearOnly=true;
 await assert.rejects(c.saveCurrentCanvasPng(),/zero-persistence-pixels/);assert.equal(x.t.downloads.length,0);
});
for(const failure of ['stale-request','encode-stale','encode-loss','terminal','presentation'])test(failure+' rejects public save',async()=>{
 const x=await start();await x.frame('CPU-A',1);const A=x.t.textures.find(t=>t.d.label?.includes('compositor-output'));
 if(failure==='terminal')x.t.control.overflow=true;
 if(failure==='presentation')x.t.hooks.draw=()=>{throw Error('CPU presentation transport failure');};
 if(['terminal','presentation'].includes(failure)) {
  await assert.rejects(x.frame('CPU-B',0));assert.equal(A.destroyCount,0);
  // Same app failure owner as scheduler's fatal boundary; no success session.
  x.s.fail();await assert.rejects(c.saveCurrentCanvasPng());
 }else{await x.frame('CPU-B',0);
  if(failure==='stale-request')x.s.invalidateInput();
  if(failure==='encode-stale')x.t.hooks.encode=()=>x.s.invalidateInput();
  if(failure==='encode-loss')x.t.hooks.encode=async()=>{x.t.loss.resolve({reason:'destroyed'});await Promise.resolve();};
  await assert.rejects(c.saveCurrentCanvasPng());}
 assert.equal(x.t.downloads.length,0);
});

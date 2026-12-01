// Execute the app's actual native/save/heartbeat/preparation/error-observer code.
// Browser presentation, PNG I/O and metrics are the external CPU boundaries.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {root,copy,context as c,raf,load,setup,snapshot,profile,adopted,policy,consumer} from './step123_interactive_fixture.mjs';
Object.assign(c,await load(root+'/common_4dgs_full_manual_contract.js'));
c.fullManualUi=null;
const app=await readFile(root+'/viewer_app_gpu.js','utf8');
const schedulerModule=await load(root+'/viewer_render_scheduler.js');
const admission=await load(root+'/viewer_capture_admission.js');
const operations=await load(root+'/common_4dgs_interactive_operations.js');
const latency=await load(root+'/common_4dgs_interactive_latency.js');
const extract=(start,end,text=app)=>text.slice(text.indexOf(start),text.indexOf(end,text.indexOf(start)));
vm.runInContext(extract('function observeInteractiveCamera()', 'let raw = null;')+
  extract('async function runNativeWebGpuProductionFrameFromViewerState(', 'async function captureWebGpuVisibleRecordDryRunDebug(')+
  extract('function admitInteractiveCapture(', 'async function renderCurrentFrame('),c);
const prepareHeartbeat=text=>extract('    const normalToken = currentNormalScope();','    const backendFrameExecutorResult =',
  text.slice(text.indexOf('async function renderCurrentFrame(')));
const framePrefix=`const schedulerFrameState=options.schedulerFrameState,calledFromSchedulerFrameLoop=true,
  frameIndex=1,backendImplementationKind=WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION,
  viewerTimeState={dirtyTimeState:false},viewerCanvasState={canvas},enableViewerLoopHook=true,
  webgpuBackendViewerLifecycleIntegrationBoundary={integrationBoundaryReady:true};`;
function installRender(text=app){
  vm.runInContext(`async function renderCurrentFrame(options={}){${framePrefix}${prepareHeartbeat(text)}
    const result=await runNativeWebGpuProductionFrameFromViewerState();
    latestRenderResult=result;return result;}`,c);
}
installRender();
vm.runInContext(`function makeAppScheduler(){${extract('const scheduler = createRenderScheduler({','\nplayback = createViewerPlayback({')}
 return scheduler;}`,c);
let publicationGeneration=6;const events=[];let cacheAvailable=true;let duringNative=null,duringHeartbeat=null,duringCapture=null,captureMutation=null,heartbeatReady=true;
async function start(){
  const x=await setup();publicationGeneration=6;cacheAvailable=true;raf.length=0;events.length=0;duringNative=duringHeartbeat=duringCapture=captureMutation=null;heartbeatReady=true;
  Object.assign(c,{raw:x.raw,interactiveSession:x.s,interactiveFrame:null,interactiveInputDelivery:null,interactiveRequest:null,interactiveOperations:null,interactiveNormal:null,interactiveDiagnosis:null,interactiveObserverResult:null,unbindInteractiveOperations:null,
    ...operations,...latency,interactiveLatency:null,interactiveLastObservation:null,camera:x.camera,controls:x.controls,fileIO:x.io,
    latestViewerConnectedSchedulerRuntimeState:null,latestViewerConnectedSchedulerTimeControlEvidence:null,
    adoptedFrameArguments:adopted.adoptedFrameArguments,buildDeterministicStateSummary:()=>adopted.adoptedDeterministicState(c.raw),
    isFixedReferenceCameraActivationRequested:()=>false,buildFixedReferenceCameraDeterministicStateSummary:x=>x,
    getVisibleBuildConfig:()=>x.input.buildConfig,buildRenderOverrides:()=>({}),ui:{bgGraySlider:{value:'0'}},
    getGpu:()=>null,buildViewerConnectedSchedulerViewerTimeStateForDryRun:()=>({}),
    buildViewerConnectedSchedulerViewerCameraStateForDryRun:()=>({}),buildFixedReferenceCameraStateForDryRun:x=>x,
    canvas:{width:1280,height:720},finalCanvasPresentationTraceRecorder:null,buildSlimDeterministicStateSummary:x=>x,
    WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION:'webgpu-tile-compositor-frame-implementation',latestRenderResult:null,
    NORMAL_POLICY_VERSION:'adopted-normal-compositing-policy-v2',
    currentNormalScope:()=>null,normalCacheMatches:()=>false,currentNormalPublication:()=>false,
    resolveCompositingPolicy:policy.resolveCompositingPolicy,getAdoptedBundleContext:adopted.getAdoptedBundleContext,
    captureAdmission:admission.createCaptureAdmission(),createRenderScheduler:schedulerModule.createRenderScheduler,
    initialProductionPresentationRecorder:{recordScheduleRequest(){},recordFrameStarted(f){c.latestViewerConnectedSchedulerRuntimeState={schedulerFrameState:f};},
      recordFrameCompleted(f){events.push({kind:'ok',request:f.schedulerFrameState.requestIdentity});},
      recordFrameError(f){events.push({kind:'error',request:f.schedulerFrameState.requestIdentity,error:f.error});}},
    tokenRef:{value:0},playback:null,deterministicQueryState:{},buildSchedulerFramePresentationBoundaryContract:()=>null,getNowMs:()=>0,
    shouldKeepWebGpuTileCompositorViewerLoopAlive:()=>true,
    appendTileCompositorFinalPresentTraceRecord(){},snapshotTileCompositorFinalPresentTraceRecords:()=>[],
    buildTileCompositorViewerLoopPersistenceContract:()=>({}),WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT:1,
    latestGpuCandidateShadowCompare:null,isNormalAdoptedScene:()=>false,isInteractiveAdoptedScene:profile.isInteractiveAdoptedScene,
    COMPOSITING_MATH_VERSION:policy.COMPOSITING_MATH_VERSION,sanitizeSnapshotFileName:x=>x,
    buildRenderResultInspectionSummary:()=>({}),buildCanvasSizeSummary:()=>({}),downloadBlob(){events.push({kind:'download'});},
    sampleCurrentFramebufferStats(){throw Error('unexpected framebuffer fallback');},captureBlobFromCanvas(){throw Error('unexpected canvas fallback');},
    runNativeWebGpuProductionFrameDataPath:async options=>{
      const t=c.interactiveFrame,snap=c.structuredClone(snapshot(c.raw,t));publicationGeneration++;
      const p=snap.productionIdentity;p.productionGeneration=p.presentedGeneration=publicationGeneration;
      p.productionFrameIdentity.generation=p.presentedFrameIdentity.generation=publicationGeneration;
      events.push({kind:'native',token:t});if(duringNative)await duringNative();
      const strict={status:'ok',webgpuProductionFrameDataPathContract:{productionEvaluationInputContract:snap}};
      if(options.normalObservation) return {status:'normal-presented',normalReceipt:{schema:'interactive-normal-display-v1',status:'presented',
        requestIdentity:t.requestIdentity,cameraIdentity:t.cameraIdentity,input:t.binding,terminalVerified:true,
        presentation:{queueCompleted:true,validationError:false},productionIdentity:p,pixelObservation:'unobserved',persistenceObservation:'unobserved'},
        observe:async()=>{events.push({kind:'diagnostic'});return strict;}};
      return strict;},
    runTileCompositorHeartbeatPresentationFrame:async()=>{events.push({kind:'heartbeat'});if(duringHeartbeat)await duringHeartbeat();
      return {heartbeat:{presentationHeartbeatReady:heartbeatReady},finalPresentRecord:{finalPresentSource:'tile-compositor-heartbeat-present'}};},
    cachedWebGpuOutputMatchesSnapshot:()=>cacheAvailable,
    captureCachedWebGpuTileCompositorOutputPng:async options=>{
      events.push({kind:'capture'});assert.equal(options.download,false);
      const p=copy(c.latestRenderResult.webgpuProductionFrameDataPathContract.productionEvaluationInputContract.productionIdentity);
      const result={status:'success',blob:new Blob(['CPU synthetic PNG I/O bytes']),fileName:options.name,captureFreshnessKnown:true,
        capturedOutputGeneration:p.productionGeneration,presentedOutputGeneration:p.presentedGeneration,
        requestedStateIdentity:copy(options.requestedStateIdentity),capturedFrameIdentity:p.productionFrameIdentity,presentedFrameIdentity:p.presentedFrameIdentity};
      if(duringCapture)await duringCapture();if(captureMutation)captureMutation(result);return result;}
  });c.scheduler=c.makeAppScheduler();
  const orbit=await load(root+'/interactive_orbit_controls.js'),helper=await load(root+'/common_4dgs_interactive_camera.js');
  const dom={style:{},addEventListener(){},removeEventListener(){}};
  c.controls=helper.replaceInteractiveControls({camera:c.camera,canvas:dom,Controls:orbit.InteractiveOrbitControls,initial:x.s.initial,onChange:c.submitInteractiveInput});
  c.installInteractiveOperations();return x;
}
const schedule=(force=true,source='cpu-request')=>c.scheduler.scheduleRender({source,forceProductionUpdate:force});
async function frame(){assert.equal(raf.length,1);await raf.shift()();}
async function fresh(){c.interactiveOperations.commit('initialization');await frame();assert.equal(c.scheduler.state.lastRenderFailed,false);}
function pan(){c.camera.position.x+=1;c.controls.target.x+=1;c.camera.lookAt(c.controls.target);}
function move(kind){
  if(kind==='orbit'){c.camera.position.x+=.5;c.camera.lookAt(c.controls.target);}
  else if(kind==='dolly'){c.camera.position.lerp(c.controls.target,.1);c.camera.lookAt(c.controls.target);}
  else if(kind==='reset')c.interactiveSession.observe(c.camera,c.controls,true);
  else if(kind==='scene'){c.raw={};c.interactiveSession=null;c.interactiveFrame=null;}
  else pan();
}
function gate(){let release,entered;const waiting=new Promise(r=>entered=r),hold=new Promise(r=>release=r);return {waiting,release:()=>release(),wait:async()=>{entered();await hold;}};}


test('actual app normal entry: one initial commit, drag update no scheduling, one end commit',async()=>{
  await start();await fresh();assert.equal(events.filter(e=>e.kind==='native').length,1);
  assert.equal(c.latestRenderResult.status,'normal-presented');
  assert.equal(c.latestRenderResult.webgpuProductionFrameDataPathContract,undefined);
  assert.equal(c.latestRenderResult.interactiveNormalReceipt.pixelObservation,'unobserved');
  const initial=c.getInteractiveCaptureRequest();
  c.interactiveOperations.begin('pointer');pan();c.submitInteractiveInput();c.submitInteractiveInput();
  assert.equal(raf.length,0);assert.throws(()=>c.getInteractiveCaptureRequest());
  c.interactiveOperations.end('pointer');await frame();
  assert.equal(events.filter(e=>e.kind==='native').length,2);assert.equal(events.filter(e=>e.kind==='heartbeat').length,0);
  assert.notEqual(c.getInteractiveCaptureRequest().cameraIdentity,initial.cameraIdentity);
  assert.equal(c.scheduler.state.completedFrameCount,2);
});
test('actual app schedule-to-input race cancels before native; latest commit is not relabelled',async()=>{
  await start();c.interactiveOperations.commit('initialization');c.interactiveOperations.begin('pointer');await frame();
  assert.equal(events.filter(e=>e.kind==='native').length,0);assert.equal(c.scheduler.state.cancelledFrameCount,1);
  pan();c.submitInteractiveInput();c.interactiveOperations.end('pointer');await frame();
  assert.equal(events.filter(e=>e.kind==='native').length,1);assert.equal(c.scheduler.state.completedFrameCount,1);
});
test('actual app native await supersession continues latest once; primary persists across reset',async()=>{
  await start();const g=gate();duringNative=g.wait;c.interactiveOperations.commit('initialization');
  const active=raf.shift()();await g.waiting;
  for(let i=0;i<3;i++){c.interactiveOperations.begin('pointer');pan();c.submitInteractiveInput();c.interactiveOperations.end('pointer');}
  duringNative=null;g.release();await active;assert.equal(c.scheduler.state.completedFrameCount,0);assert.equal(c.scheduler.state.cancelledFrameCount,1);
  await frame();assert.equal(c.scheduler.state.completedFrameCount,1);assert.equal(raf.length,0);
  duringNative=async()=>{c.interactiveOperations.begin('pointer');pan();throw Error('synthetic native primary');};
  c.interactiveOperations.commit('failure');await frame();assert.equal(c.interactiveOperations.state().phase,'failed');
  assert.match(c.interactiveOperations.state().primary.message,/synthetic native primary/);
  c.interactiveOperations.reset();assert.equal(raf.length,0);assert.throws(()=>c.getInteractiveCaptureRequest());
});

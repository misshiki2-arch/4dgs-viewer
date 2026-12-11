import {Surface} from './step126_controls_fixture.mjs';
// Actual app functions, UI config, controls, operations and native full host.
// Only DOM/GPU transport is modeled; this does not open a browser.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {root,load,context as c,three,raf,copy} from './step123_interactive_fixture.mjs';
import {transport,deferred} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const evidence={status:'running',gpuExecuted:false,checks:[]};
const model=process.argv[3];assert.ok(model);await mkdir(model);
const app=await readFile(root+'/viewer_app_gpu.js','utf8');
const extract=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
try {
 for(const name of ['common_4dgs_continuous_contract','common_4dgs_full_manual','common_4dgs_full_manual_contract','common_4dgs_full_manual_capture',
  'common_4dgs_adopted_bundle','common_4dgs_interactive_profile','common_4dgs_interactive_operations',
  'common_4dgs_interactive_latency','common_4dgs_full_manual_latency','common_4dgs_normal_on',
  'viewer_render_scheduler','viewer_capture_admission','gpu_visible_builder','gpu_quality_override_utils',
  'webgpu_production_frame_data_path','webgpu_tile_list_compositor','viewer_full_manual_ui'])Object.assign(c,await load(root+'/'+name+'.js'));
 const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(c.FULL_MANUAL_PROFILE);const s=await c.createFullManualSession(raw,io.getLoadGeneration()),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);camera.position.fromArray(i.position);camera.up.fromArray(i.up);
 const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
 const cameraApi=await load(root+'/common_4dgs_interactive_camera.js');
 const controls=cameraApi.replaceInteractiveControls({camera,canvas:new Surface(),Controls,initial:i});
 const ui={};
 for(const [key,value]of Object.entries({timeSlider:.5,timeDurationSlider:1,splatScaleSlider:1,sigmaScaleSlider:1,prefilterVarSlider:0,
  renderScaleSlider:1,strideSlider:1,maxVisibleSlider:200000,bgGraySlider:0,fixedWindowRadiusInput:0,
  temporalWindowModeSelect:'max',temporalBucketWidthInput:.05,temporalBucketRadiusInput:1}))ui[key]={value:String(value)};
 for(const [key,checked]of Object.entries({useSHCheck:true,useRot4dCheck:true,useNativeRot4dCheck:true,useNativeMarginalCheck:true,
  forceSh3dCheck:false,useTemporalIndexCheck:false,useTemporalIndexCacheCheck:true,useTemporalBucketCheck:false,
  useTemporalBucketCacheCheck:true,usePackedVisiblePathCheck:true}))ui[key]={checked};
 c.applyAdoptedUiDefaults(raw,ui);
 const t=transport({references:1});instrumentFullTransport(t);installPngDom(t.hooks);
 const downloads=[],requests=[];
 const saveOwner=c.saveFullManualPresented;
 // Label external GPU transport honestly; the product save owner is still used.
 c.saveFullManualPresented=options=>saveOwner({...options,executionKind:'cpu-transport'});
 const sourceDelivery={};
 for(const rel of ['4dgs_gpu_viewer.html',...(await readdir(root)).filter(n=>n.endsWith('.js')).map(n=>'js/'+n)]){
  const bytes=await readFile(root+'/../'+rel);sourceDelivery['/'+rel]={size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 const latch=s.latch;s.latch=async(...args)=>{const token=await latch(...args);requests.push(copy(token.request));
  // Written before returning to the actual app's native dispatch.
  if(requests.length===4)await writeFile(model+'/expected.json',JSON.stringify({schema:'full-manual-independent-expected-v1',
   executionKind:'cpu-transport',request:copy(token.request),expectedGeneration:4,sourceDelivery,deliveryDirectory:null,
   naming:{work:'step126-app',run:1,purpose:'initialcamera-time16_6'}},null,2)+'\n',{flag:'wx'});
  return token;};
 Object.assign(c,{raw,ui,camera,controls,fileIO:io,canvas:t.canvas,interactiveSession:s,interactiveFrame:null,interactiveInputDelivery:null,
  interactiveRequest:null,interactiveOperations:null,interactiveNormal:null,interactiveDiagnosis:null,interactiveObserverResult:null,
  interactiveLatency:null,interactiveLastObservation:null,fullManualUi:null,unbindInteractiveOperations:null,
  interactionState:{dragActive:false},playback:null,tokenRef:{value:0},deterministicQueryState:{},
  latestRenderResult:null,latestViewerConnectedSchedulerRuntimeState:null,latestViewerConnectedSchedulerTimeControlEvidence:null,
  getGpu:()=>null,isFixedReferenceCameraActivationRequested:()=>false,buildFixedReferenceCameraStateForDryRun:x=>x,
  buildViewerConnectedSchedulerViewerTimeStateForDryRun:()=>({}),buildViewerConnectedSchedulerViewerCameraStateForDryRun:()=>({}),
  buildSlimDeterministicStateSummary:x=>x,finalCanvasPresentationTraceRecorder:null,
  WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION:'webgpu-tile-compositor-frame-implementation',
  captureAdmission:c.createCaptureAdmission(),getNowMs:()=>performance.now(),downloadBlob:(blob,name)=>downloads.push({blob,name}),
  buildSchedulerFramePresentationBoundaryContract:()=>null,
  initialProductionPresentationRecorder:{recordScheduleRequest(){},recordFrameStarted(){},recordFrameCompleted(){},recordFrameError(){}},
  renderCurrentFrame:()=>{throw Error('unexpected legacy');}});
 vm.runInContext(extract('function observeInteractiveCamera()','let raw = null;')+
  extract('function buildRenderOverrides()','function buildDeterministicStateSummary()')+
  extract('async function runNativeWebGpuProductionFrameFromViewerState(','async function captureWebGpuVisibleRecordDryRunDebug(')+
  extract('async function saveCurrentCanvasPng(','async function renderCurrentFrame(')+
  `function makeScheduler(){${extract('const scheduler = createRenderScheduler({','\nplayback = createViewerPlayback({')}return scheduler;}`,c);
 c.scheduler=c.makeScheduler();c.installInteractiveOperations();
 const element=()=>({value:'',textContent:'',disabled:false,handlers:{},addEventListener(k,f){this.handlers[k]=f;},removeEventListener(k){delete this.handlers[k];}});
 const ids=Object.fromEntries(['fullManualPanel','fullManualStatus','fullManualSave','fullManualWork','fullManualRun','fullManualPurpose'].map(k=>[k,element()]));
 Object.assign(ui.timeSlider,element());ui.timeSlider.value=String(s.getTime());
 ids.fullManualWork.value='step126-app';ids.fullManualRun.value='1';ids.fullManualPurpose.value='initialcamera-time16_6';
 c.fullManualUi=c.bindFullManualUi({document:{getElementById:k=>ids[k]},ui,session:s,operations:c.interactiveOperations,
  save:c.saveCurrentCanvasPng,onFailure:error=>{throw error;}});
 const processing=[];
 t.hooks.queue=()=>{assert.equal(s.displayState().processingTime,requests.at(-1).binding.time.selected);
  assert.ok(ids.fullManualStatus.textContent.includes('処理 '+requests.at(-1).binding.time.selected));
  processing.push(s.displayState());};
 c.interactiveOperations.commit('initialization');assert.equal(raf.length,1);await raf.shift()();
 assert.equal(c.scheduler.state.lastRenderFailed,false,JSON.stringify(c.scheduler.state.lastRenderError));
 assert.equal(c.interactiveNormal.token.binding.time.selected,.5);assert.equal(t.counts().draws,1);
 evidence.checks.push('real app/config/scheduler/native initial commit');
 for(const time of [0,33,16.6]){
  c.interactiveOperations.begin('time');s.setTime(time);ui.timeSlider.value=String(time);ui.timeSlider.handlers.change();
  assert.equal(raf.length,1);await raf.shift()();assert.equal(c.scheduler.state.lastRenderFailed,false,JSON.stringify(c.scheduler.state.lastRenderError));
  assert.equal(c.interactiveNormal.token.binding.time.selected,time);
 }
 const before=t.counts().draws;
 assert.equal(s.displayState().processingTime,null);assert.equal(s.displayState().presentedTime,16.6);
 t.hooks.queue=null;
 await ids.fullManualSave.handlers.click();
 for(const {blob,name} of downloads)await writeFile(model+'/'+name,Buffer.from(await blob.arrayBuffer()),{flag:'wx'});
 const record=JSON.parse(await downloads.find(x=>x.name.endsWith('-record.json')).blob.text());
 assert.equal(record.observation.render.status,'complete');assert.equal(record.record.request.inputIdentity,requests.at(-1).inputIdentity);
 assert.ok(processing.length>=4);evidence.checks.push('actual UI processing time after async latch, cleared after settlement; UI save carries same request timing');
 assert.equal(t.counts().draws,before);assert.equal(downloads.length,2);assert.equal(s.captureBusy(),false);
 evidence.checks.push('real app time0/33/16.6 and ordinary save, no extra render');
 // Actual file IO advances load generation while old app capture is awaiting encode.
 const entered=deferred(),release=deferred();downloads.length=0;
 t.hooks.encode=async()=>{entered.resolve();await release.promise;};
 const pending=c.saveCurrentCanvasPng({naming:{work:'step126-load-switch',run:1,purpose:'freepose'}});
 await entered.promise;assert.equal(s.captureBusy(),true);await io.loadStartup(c.FULL_MANUAL_PROFILE);
 release.resolve();await assert.rejects(pending,error=>error instanceof c.InteractiveSuperseded);
 assert.equal(s.captureBusy(),false);assert.equal(downloads.length,1);assert.match(downloads[0].name,/-failure.json$/);
 assert.equal(t.counts().draws,before);evidence.checks.push('load generation changes during ordinary capture: old pair rejected, lease released, no redraw');
 // Bind the newly loaded scene with real session/operations/native APIs.
 c.raw=raw;const next=await c.createFullManualSession(raw,io.getLoadGeneration());c.interactiveSession=next;
 c.fullManualUi.dispose();c.fullManualUi=null;c.installInteractiveOperations();
 ui.timeSlider.value=String(next.getTime());c.interactiveOperations.commit('initialization');await raf.shift()();
 assert.equal(c.scheduler.state.lastRenderFailed,false);t.hooks.encode=null;
 await c.saveCurrentCanvasPng({download:false,naming:{work:'step126-new-load',run:1,purpose:'freepose'}});
 evidence.checks.push('next load admits and saves its own request');
 // Device loss while the same app save is awaiting encode: no old output success.
 const enteredLoss=deferred(),releaseLoss=deferred();downloads.length=0;
 t.hooks.encode=async()=>{enteredLoss.resolve();await releaseLoss.promise;};
 const lostSave=c.saveCurrentCanvasPng({naming:{work:'step126-device-loss',run:1,purpose:'freepose'}});
 await enteredLoss.promise;t.lost.resolve({reason:'CPU-test'});await Promise.resolve();await Promise.resolve();releaseLoss.resolve();
 await assert.rejects(lostSave);assert.equal(next.captureBusy(),false);assert.equal(downloads.length,1);
 assert.match(downloads[0].name,/-failure.json$/);assert.ok(t.buffers.every(b=>b.destroyCount<=1));
 assert.ok(t.textures.every(b=>b.destroyCount<=1));assert.equal(t.counts().draws,before+1);
 evidence.checks.push('device loss during ordinary save rejects pair and releases lease once');
 evidence.status='pass';
}catch(error){evidence.status='failed';evidence.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(evidence));

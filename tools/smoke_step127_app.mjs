// Actual app/UI/clock/operations/native/save connection; only DOM, RAF and GPU
// external transport are CPU fixtures. Not browser or GPU acceptance.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {root,load,context as c,three,raf,copy} from './step123_interactive_fixture.mjs';
import {Surface} from './step126_controls_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const out=process.argv[2],e={status:'running',gpuExecuted:false,shaderExecuted:false,checks:[]};
try {
 for(const name of ['common_4dgs_continuous','common_4dgs_continuous_contract','common_4dgs_continuous_operations',
  'common_4dgs_continuous_capture','common_4dgs_continuous_latency','viewer_continuous_ui','viewer_playback',
  'common_4dgs_full_manual_contract','common_4dgs_adopted_bundle','common_4dgs_interactive_profile',
  'common_4dgs_interactive_operations','common_4dgs_interactive_camera','common_4dgs_normal_on',
  'viewer_render_scheduler','viewer_capture_admission','gpu_visible_builder','gpu_quality_override_utils',
  'webgpu_production_frame_data_path','webgpu_tile_list_compositor'])Object.assign(c,await load(root+'/'+name+'.js'));
 const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(c.CONTINUOUS_PROFILE);const s=await c.createContinuousSession(raw,io.getLoadGeneration()),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000),surface=new Surface();
 const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
 const controls=c.replaceInteractiveControls({camera,canvas:surface,Controls,initial:i});
 const ui={},element=()=>Object.assign(new Surface(),{value:'',textContent:'',disabled:false});
 for(const [key,value]of Object.entries({timeSlider:.5,timeDurationSlider:1,splatScaleSlider:1,sigmaScaleSlider:1,prefilterVarSlider:0,
  renderScaleSlider:.5,strideSlider:2,maxVisibleSlider:3,bgGraySlider:0,fixedWindowRadiusInput:0,
  temporalWindowModeSelect:'max',temporalBucketWidthInput:.05,temporalBucketRadiusInput:1,
  playbackStrideInput:2,playbackMaxVisibleInput:3,playbackRenderScaleInput:.5,
  interactionStrideInput:3,interactionMaxVisibleInput:3,interactionRenderScaleInput:.25}))ui[key]=Object.assign(element(),{value:String(value)});
 for(const [key,checked]of Object.entries({useSHCheck:true,useRot4dCheck:true,useNativeRot4dCheck:true,useNativeMarginalCheck:true,
  forceSh3dCheck:false,useTemporalIndexCheck:false,useTemporalIndexCacheCheck:true,useTemporalBucketCheck:false,
  useTemporalBucketCacheCheck:true,usePackedVisiblePathCheck:true,usePlaybackOverrideCheck:true,useInteractionOverrideCheck:true}))ui[key]={checked};
 for(const k of ['playBtn','timeVal','timeDurationVal','splatScaleVal','sigmaScaleVal','prefilterVarVal','renderScaleVal','strideVal','maxVisibleVal','bgGrayVal'])ui[k]=element();
 const t=transport({references:1});instrumentFullTransport(t);installPngDom(t.hooks);
 const downloads=[],requests=[],latch=s.latch;
 s.latch=async(...args)=>{const token=await latch(...args);requests.push(copy(token.request));return token;};
 const save=c.saveContinuousPresented;c.saveContinuousPresented=opts=>save({...opts,executionKind:'cpu-transport'});
 let animation;const makePlayback=c.createViewerPlayback;c.createViewerPlayback=opts=>makePlayback({...opts,requestNextFrame:fn=>animation=fn});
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
  renderCurrentFrame:()=>{throw Error('unexpected legacy');},
  scene:{resetInteractiveControls:initial=>c.replaceInteractiveControls({camera,canvas:surface,Controls,initial})}});
 const app=await readFile(root+'/viewer_app_gpu.js','utf8'),extract=(a,b)=>{const start=app.indexOf(a),end=app.indexOf(b,start);assert.ok(start>=0&&end>start);return app.slice(start,end);};
 vm.runInContext(extract('function observeInteractiveCamera()','let raw = null;')+
  extract('function buildRenderOverrides()','function buildDeterministicStateSummary()')+
  extract('async function runNativeWebGpuProductionFrameFromViewerState(','async function captureWebGpuVisibleRecordDryRunDebug(')+
  extract('async function saveCurrentCanvasPng(','async function renderCurrentFrame(')+
  extract('function bindSliderTextUpdates()','const scheduler = createRenderScheduler({')+
  `function makeScheduler(){${extract('const scheduler = createRenderScheduler({','\nplayback = createViewerPlayback({')}return scheduler;}`,c);
 c.scheduler=c.makeScheduler();c.installInteractiveOperations();
 vm.runInContext(extract('playback = createViewerPlayback({','\nconst fileIO = createViewerFileIO({'),c);
 const ids=Object.fromEntries(['continuousPanel','continuousStatus','continuousSave','continuousWork','continuousRun','continuousExact'].map(k=>[k,element()]));
 ids.continuousWork.value='step127-app';ids.continuousRun.value='1';
 c.fullManualUi=c.bindContinuousUi({document:{location:{href:'http://cpu.invalid/?adoptedProfile=adopted-b-continuous'},getElementById:k=>ids[k]},ui,
  session:s,operations:c.interactiveOperations,save:c.saveCurrentCanvasPng,onFailure:error=>{throw error;}});
 assert.equal(new URL(ids.continuousExact.href).searchParams.get('adoptedProfile'),c.FULL_MANUAL_PROFILE);
 c.bindSliderTextUpdates();c.playback.startLoop();c.playback.resetTimeClock(0);
 let clock=0;
 async function frame(){animation(clock+=20);assert.equal(raf.length,1);await raf.shift()();
  assert.equal(c.scheduler.state.lastRenderFailed,false,JSON.stringify(c.scheduler.state.lastRenderError));}
 c.interactiveOperations.commit('initialization');await frame();assert.equal(s.displayState().confirmed,true);
 const initialCamera=copy(requests.at(-1).binding.sourceCamera);
 ui.timeSlider.emit('blur');assert.equal(s.displayState().confirmed,true);assert.equal(raf.length,0);
 c.playback.setPlaying(true);await frame();assert.equal(s.displayState().confirmed,false);assert.equal(ids.continuousSave.disabled,true);
 await assert.rejects(c.saveCurrentCanvasPng({download:false,naming:{work:'preview',run:1}}));
 surface.emit('pointerdown');surface.emit('pointermove',{clientX:8,clientY:4});await frame();
 assert.equal(c.playback.isPlaying(),true);assert.equal(requests.at(-1).binding.config.renderScale,.25);
 surface.emit('pointerup');await frame();assert.equal(requests.at(-1).binding.config.renderScale,.5);
 c.playback.setPlaying(false);await frame();assert.equal(s.displayState().confirmed,true);
 e.checks.push('actual app clock/normal UI, play+drag quality overlap, settled stop; preview save rejected; idle blur inert');
 ui.timeSlider.value='16.6';ui.timeSlider.emit('input');ui.timeSlider.emit('change');await frame();
 assert.equal(s.getTime(),16.6);assert.equal(requests.at(-1).binding.time.selected,16.6);
 c.interactiveOperations.reset(c.resetInteractiveCamera);await frame();
 assert.equal(s.getTime(),16.6);assert.deepEqual(copy(requests.at(-1).binding.sourceCamera),initialCamera);
 c.playback.setPlaying(true);ui.timeSlider.value='33';ui.timeSlider.emit('input');ui.timeSlider.emit('blur');await frame();
 assert.equal(s.getTime(),16.6);assert.equal(c.playback.isPlaying(),false);assert.equal(ui.timeSlider.value,'16.6');
 e.checks.push('time-only ordinary slider, reset retains selected time, cancel restores edit-start time/camera and stops real playback');
 const latency=copy(c.interactiveLastObservation),m=latency.host.marks;
 assert.equal(latency.host.status,'complete');assert.equal(latency.inputSampleToPresentedMs,m.presentedAtMs-m.committedAtMs);
 assert.equal(latency.admissionToPresentedMs,m.presentedAtMs-m.frameStartedAtMs);assert.ok(latency.stopToConfirmedMs>=0);
 const before=t.counts();await [...ids.continuousSave.events.get('click')][0]();assert.equal(downloads.length,2);
 assert.equal(t.counts().draws,before.draws);assert.equal(s.captureBusy(),false);
 await mkdir(out);for(const {blob,name}of downloads)await writeFile(out+'/'+name,Buffer.from(await blob.arrayBuffer()),{flag:'wx'});
 const record=JSON.parse(await downloads.find(x=>x.name.endsWith('.json')).blob.text());
 assert.equal(record.record.request.inputIdentity,requests.at(-1).inputIdentity);
 e.latency=latency;e.checks.push('ordinary UI save actual native JSON/PNG with no additional render; real latency brackets complete');
 e.status='pass';
}catch(error){e.status='failed';e.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out+'-result.json',JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {root,load,three,copy} from './step123_interactive_fixture.mjs';
import {Surface} from './step126_controls_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const out=process.argv[2],scale=Number(process.argv[3]??.5),e={status:'running',gpuExecuted:false,shaderExecuted:false,cases:[]};
try {
 const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
 const api=await load(root+'/common_4dgs_continuous.js'),contract=await load(root+'/common_4dgs_continuous_contract.js');
 const quality=await load(root+'/gpu_quality_override_utils.js'),operationApi=await load(root+'/common_4dgs_continuous_operations.js');
 const {InteractiveSuperseded,bindInteractiveOperations}=await load(root+'/common_4dgs_interactive_operations.js');
 const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
 const cameraApi=await load(root+'/common_4dgs_interactive_camera.js');
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(contract.CONTINUOUS_PROFILE);
 const session=await api.createContinuousSession(raw,io.getLoadGeneration(),{yieldControl:async()=>{}}),i=session.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000),surface=new Surface();
 let controls=cameraApi.replaceInteractiveControls({camera,canvas:surface,Controls,initial:i});
 const ui={strideSlider:{value:'1'},maxVisibleSlider:{value:'3'},renderScaleSlider:{value:'1'},
  usePlaybackOverrideCheck:{checked:true},playbackStrideInput:{value:'2'},playbackMaxVisibleInput:{value:'2'},playbackRenderScaleInput:{value:'.5'},
  useInteractionOverrideCheck:{checked:true},interactionStrideInput:{value:'3'},interactionMaxVisibleInput:{value:'1'},interactionRenderScaleInput:{value:'.25'}};
 const queue=[];let clock=10,busy=false,timer=null;
 const ops=operationApi.createContinuousOperations({snapshot:s=>session.observe(camera,controls,false,
  quality.buildEffectiveGpuQualityConfig({ui,interactionState:s,isPlaying:s.isPlaying})),
  remember:()=>session.remember(camera,controls),restore:()=>session.restore(camera,controls),
  schedule:r=>queue.push(r),isBusy:()=>busy,now:()=>++clock,setTimer:f=>{timer=f;return 1;},clearTimer:()=>{timer=null;}});
 session.attachOperations(ops);let unbind=bindInteractiveOperations(controls,ops);
 if(!process.argv.includes('--save-only')) {
 ops.commit('initialization');ops.tick();const initial=queue.at(-1);
 assert.equal(ops.cancelInput(),false);assert.equal(ops.admit(initial),initial.snapshot);
 const t0=await session.latch('initial',initial),initialCamera=copy(t0.binding.sourceCamera);
 assert.deepEqual(copy(t0.binding.camera.projectionValues),initialCamera.projectionValues);
 assert.equal(ops.presented(initial),true);ops.settled(initial);
 e.cases.push('real startup, camera, immutable snapshot; idle blur preserves initial; scale1 unchanged');
 ops.setPlaying(true);ops.tick();const play=queue.at(-1);session.setTime(16.6);ops.tick();
 assert.equal(queue.at(-1),play);assert.equal(ops.state().pending.sequence>play.sequence,true);
 ops.begin('pointer');camera.position.y+=.1;controls.target.y+=.1;controls.update();ops.tick();
 const overlap=ops.state();assert.equal(overlap.playing,true);assert.equal(overlap.dragActive,true);
 assert.equal(ops.presented(play),false,'soft changes still allow a preview to finish');ops.settled(play);ops.tick();
 const drag=queue.at(-1),q=drag.snapshot.quality.effectiveConfig;
 assert.deepEqual([q.stride,q.maxVisible,q.renderScale],[3,1,.25]);
 assert.deepEqual(copy(drag.snapshot.output),{width:320,height:180});
 ui.strideSlider.value='4';ops.tick();ops.end('pointer');ops.settled(drag);ops.tick();
 const playOnly=queue.at(-1);assert.equal(playOnly.snapshot.quality.effectiveConfig.stride,4);
 assert.equal(playOnly.snapshot.quality.effectiveConfig.renderScale,.5);
 ops.setPlaying(false);assert.equal(ops.current(playOnly),false);
 assert.throws(()=>ops.presented(playOnly),/superseded/);ops.settled(playOnly,new InteractiveSuperseded('stop'));
 ops.tick();const stopped=queue.at(-1);assert.equal(stopped.preview,false);
 assert.deepEqual([stopped.snapshot.config.stride,stopped.snapshot.config.maxVisible,stopped.snapshot.config.renderScale],[4,3,1]);
 ops.presented(stopped);ops.settled(stopped);assert.equal(ops.cancelInput(),false);
 e.cases.push('one active/latest pending, preview progress, overlap/base change, stop barrier and normal quality');
 const remembered=copy(stopped.snapshot.sourceCamera),time=session.getTime();
 ops.setPlaying(true);ops.begin('wheel');session.setTime(33);camera.position.y+=.2;controls.target.y+=.2;controls.update();
 ops.end('wheel');assert.equal(ops.state().editing,true);assert.equal(ops.cancelInput(),true);
 assert.equal(timer,null);assert.equal(session.getTime(),time);ops.tick();const restored=queue.at(-1);
 assert.deepEqual(copy(restored.snapshot.sourceCamera),remembered);assert.equal(ops.state().playing,false);
 ops.presented(restored);ops.settled(restored);
 ops.begin('wheel');ops.end('wheel');timer();ops.tick();const quiet=queue.at(-1);
 assert.equal(ops.cancelInput(),false);ops.presented(quiet);ops.settled(quiet);
 ops.reset(()=>{unbind();controls=cameraApi.replaceInteractiveControls({camera,canvas:surface,Controls,initial:i});
  unbind=bindInteractiveOperations(controls,ops);session.observe(camera,controls,true);});
 ops.tick();const reset=queue.at(-1);assert.equal(reset.snapshot.time.selected,time);
 assert.deepEqual(copy(reset.snapshot.sourceCamera),initialCamera);ops.presented(reset);ops.settled(reset);
 e.cases.push('editing wheel cancellation restores camera/time/origin; quiet-end blur inert; reset preserves time');
 // Real playback consumer with a controlled RAF/clock; no browser or GPU.
 const playbackApi=await load(root+'/viewer_playback.js');let raf,updates=0,observed=[];
 const playbackUi={timeSlider:{value:'32.95'},timeVal:{},playBtn:{}};
 const playback=playbackApi.createViewerPlayback({ui:playbackUi,getControls:()=>({update(){updates++;}}),
  scheduleRender:()=>{},getTimeRange:()=>({min:0,max:33}),requestNextFrame:f=>{raf=f;},
  afterControlsUpdate:()=>observed.push({updates,time:playbackUi.timeSlider.value}),playbackSpeed:2});
 playback.resetTimeClock(0);playback.setPlaying(true);playback.startLoop();raf(1000);
 assert.deepEqual(observed,[{updates:1,time:'0.00'}]);raf(1050);assert.equal(playbackUi.timeSlider.value,'0.10');
 playback.setPlaying(false);raf(1100);assert.equal(playbackUi.timeSlider.value,'0.10');
 e.cases.push('existing clock dt clamp, speed, loop, precision; sample after controls; stop does not advance');
 }
 // Actual native/full-frame/save consumers; GPU transport uses a deterministic
 // external one-reference model. No shader execution is claimed.
 const adopted=await load(root+'/common_4dgs_adopted_bundle.js'),native=await load(root+'/webgpu_production_frame_data_path.js');
 const capture=await load(root+'/common_4dgs_continuous_capture.js'),compositor=await load(root+'/webgpu_tile_list_compositor.js');
 ui.strideSlider.value='2';ui.maxVisibleSlider.value='3';ui.renderScaleSlider.value=String(scale);
 ops.commit('save-fixture');ops.tick();const operation=queue.at(-1),token=await session.latch('cpu-continuous',operation);
 assert.deepEqual(copy(token.binding.selection),{schema:'continuous-stride-selection-v1',sourceRecords:3,stride:2,
  candidateCount:2,maxVisible:3,visibleLimit:2,order:'source-row-ascending',sourceRowStart:0});
 const t=transport({references:1});instrumentFullTransport(t);installPngDom(t.hooks);
 const expected={schema:'continuous-independent-expected-v1',executionKind:'cpu-transport',request:copy(token.request),
  generation:1,naming:{work:'step127-fix1-cpu',run:1},width:Math.round(1280*scale),height:Math.round(720*scale),sourceRows:[0,2]};
 await mkdir(out,{recursive:false});await writeFile(out+'/expected.json',JSON.stringify(expected,null,2)+'\n',{flag:'wx'});
 const result=await native.runNativeWebGpuProductionFrameDataPath({...adopted.adoptedFrameArguments(raw),raw,camera,
  backgroundGray:0,buildConfig:token.binding.config,canvasWidth:expected.width,canvasHeight:expected.height,normalObservation:true,interactiveScope:token,
  screenSpaceCamera:token.binding.camera.screenSpaceCamera,
  viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
   webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>session.matches(token),schedulerFrameState:{requestIdentity:token.requestIdentity}},
  metadata:{deterministicState:session.deterministicState(token)}});
 assert.equal(result.status,'ok',JSON.stringify(result));
 const snapshot=result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract;
 await writeFile(out+'/native-snapshot.json',JSON.stringify(copy(snapshot),null,2)+'\n',{flag:'wx'});
 for(const edit of [
  s=>s.productionIdentity.productionFrameIdentity.outputWidth++,
  s=>s.productionIdentity.presentedFrameIdentity.outputWidth++,
  s=>s.productionIdentity.presentedFrameIdentity.compositingRequestIdentity='wrong-request',
  s=>s.productionIdentity.presentedFrameIdentity.generation++,
  s=>s.receipt.presentationBinding.outputTextureIdentity='wrong-source',
  s=>s.receipt.presentationBinding.presentation.filter='linear',
  s=>s.receipt.capAllocation.activeFrameAdditionalPeakBytes++
 ]){const bad=copy(snapshot);edit(bad);assert.throws(()=>capture.verifyContinuousSnapshot(bad,token.request));}
 e.cases.push('native/presentation extents, request/generation/source/filter and resource-accounting mutations rejected');
 session.normalCompleted(token,snapshot);ops.settled(operation);const before=t.counts();
 let sameScene=true;
 const save=()=>capture.saveContinuousPresented({session,naming:expected.naming,executionKind:'cpu-transport',
  assertOwnerCurrent:()=>{if(!sameScene)throw new InteractiveSuperseded('scene-replaced');},
  capture:(fields,assertCurrent)=>compositor.captureCachedWebGpuTileCompositorOutputPng({canvas:t.canvas,download:false,
    requestedStateIdentity:fields,assertCurrent})});
 const saved=await save();assert.equal(t.counts().draws,before.draws);assert.equal(session.captureBusy(),false);
 await writeFile(out+'/'+saved.names.record,await saved.recordBlob.text(),{flag:'wx'});
 await writeFile(out+'/'+saved.names.png,Buffer.from(await saved.png.blob.arrayBuffer()),{flag:'wx'});
 t.hooks.encode=()=>{sameScene=false;};await assert.rejects(save(),/superseded/);sameScene=true;
 assert.equal(session.captureBusy(),false);
 if(process.argv.includes('--loss')) {
  t.hooks.encode=()=>{t.lost.resolve({reason:'cpu-loss'});};await assert.rejects(save(),/device-lost/);
  assert.equal(session.displayState().failed,true);
 } else {
  t.hooks.encode=()=>{ops.begin('time');session.setTime(33);ops.end('time');};
  await assert.rejects(save(),/superseded/);
 }
 assert.equal(session.captureBusy(),false);
 assert.ok(t.buffers.every(b=>b.destroyCount<=1));assert.ok(t.textures.every(b=>b.destroyCount<=1));
 e.cases.push('real native consumer, stride-tail rows, reduced projection, confirmed JSON/PNG, stale encoding rejection, no save redraw');
 e.status='pass';
} catch(error){e.status='failed';e.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out+'-result.json',JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

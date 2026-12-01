// The real manual session, full host and retained capture; only GPU/DOM boundary
// is modeled. Clock injection must not alter input, dispatch or output bytes.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {root,load,three,copy} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
const manual=await load(root+'/common_4dgs_full_manual.js'),contract=await load(root+'/common_4dgs_full_manual_contract.js');
const adopted=await load(root+'/common_4dgs_adopted_bundle.js'),native=await load(root+'/webgpu_production_frame_data_path.js');
const cap=await load(root+'/common_4dgs_full_manual_capture.js'),comp=await load(root+'/webgpu_tile_list_compositor.js');
const latencyApi=await load(root+'/common_4dgs_full_manual_latency.js');
const report={status:'running',gpuExecuted:false,checks:[]};
async function run(mode,primary=false,capturePrimary=false) {
 const now=mode==='fault'?()=>{throw Error('observation-clock');}:()=>performance.now();
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(contract.FULL_MANUAL_PROFILE);const s=await manual.createFullManualSession(raw,io.getLoadGeneration(),{now}),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);camera.position.fromArray(i.position);camera.up.fromArray(i.up);
 const controls={target:new three.Vector3(...i.target)};camera.lookAt(controls.target);s.setTime(16.6);
 const b=s.observe(camera,controls),input={...adopted.adoptedFrameArguments(raw),raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,16.6)};
 const token=await s.latch('isolation-request',input,b),expected=copy(token.request);
 const t=transport({references:1});instrumentFullTransport(t);installPngDom(t.hooks);
 if(primary)t.hooks.pop=()=>({message:'original GPU primary'});
 const frame={requestIdentity:token.requestIdentity,requestIssuedAtMs:performance.now(),frameStartedAtMs:performance.now()};
 const operation={sequence:1,committedAtMs:frame.requestIssuedAtMs,inputEndAtMs:null};
 const latency=mode==='off'?null:latencyApi.createFullManualLatency(operation,frame,now);
 latency?.bind(token);latency?.mark('nativeEnteredAtMs');
 let result,error=null;
 try {result=await native.runNativeWebGpuProductionFrameDataPath({...input,camera,normalObservation:true,latency,
  interactiveScope:token,screenSpaceCamera:b.camera.screenSpaceCamera,metadata:{deterministicState:s.deterministicState(token)},
  viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',
   allowViewerCanvasPresentation:true,webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>s.matches(token),schedulerFrameState:frame}});
  s.normalCompleted(token,result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract);latency?.presented(result.normalReceipt);
 } catch(e){error=e;}
 const observation=latency?.finish({sequence:1,status:error?'error':'completed',settledAtMs:performance.now()},error)??null;
 if(primary){assert.ok(error);assert.match(error.message,/original GPU primary/);if(observation)assert.match(observation.renderFailure,/original GPU primary/);
  await assert.rejects(cap.saveFullManualPresented({session:s,naming:{work:'isolation',run:1,purpose:'freepose'},capture:()=>{throw Error('must not capture');},now}));return {primary:error.message};}
 assert.equal(error,null);assert.deepEqual(copy(result.normalReceipt.request),expected);
 s.recordObservation(token.requestIdentity,observation);
 const before=t.counts();
 if(capturePrimary)t.hooks.encode=()=>{throw Error('original encode primary');};
 const saving=cap.saveFullManualPresented({session:s,naming:{work:'isolation',run:1,purpose:'freepose'},executionKind:'cpu-transport',now,
  capture:(fields,assertCurrent)=>comp.captureCachedWebGpuTileCompositorOutputPng({canvas:t.canvas,download:false,requestedStateIdentity:fields,assertCurrent})});
 if(capturePrimary){
  // toBlob exposes callback(null), not the fixture hook's internal exception.
  let reason;await assert.rejects(saving,error=>{reason=error.message;return reason==='PNG capture failed: canvas toBlob returned null';});
  assert.equal(s.captureBusy(),false);return {capturePrimary:reason};
 }
 const saved=await saving;
 assert.equal(t.counts().draws,before.draws);assert.equal(s.captureBusy(),false);
 if(mode==='fault'){
  assert.equal(observation.status,'invalid');assert.match(observation.observationFailure,/clock/);
  assert.equal(saved.envelope.observation.capture.durationMs,null);assert.ok(s.measurement.observationFailure);
 } else if(mode==='on')assert.equal(observation.status,'complete');else assert.equal(saved.envelope.observation.render,null);
 return {request:expected,counts:t.counts(),png:copy(saved.envelope.record.capture.captureBlobIdentity),
  coverage:copy(result.normalReceipt.fullCoverage),ordering:copy(result.normalReceipt.ordering),
  generation:result.normalReceipt.productionIdentity.productionGeneration};
}
try {
 const on=await run('on'),off=await run('off'),fault=await run('fault');
 assert.deepEqual(off,on);assert.deepEqual(fault,on);
 report.checks.push('observation on/off/clock exception: identical pre-dispatch request, counts, coverage, ordering, generation and PNG identity');
 const a=await run('off',true),b=await run('fault',true);assert.equal(a.primary,b.primary);
 report.checks.push('true GPU failure unchanged with simultaneous observation failure; no successful capture');
 assert.deepEqual(await run('off',false,true),await run('fault',false,true));report.checks.push('encode primary failure survives initialization/render/capture clock errors and releases lease');
 report.status='pass';
}catch(error){report.status='failed';report.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(report));

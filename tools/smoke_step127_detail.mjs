// CPU transport of real continuous frame, compositor, presentation and save.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {root,load,three,copy,context} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const out=process.argv[2],e={status:'running',executionKind:'cpu-transport',gpuExecuted:false,checks:[]};
let failSnapshot=false;const clone=context.structuredClone;
context.structuredClone=value=>{if(failSnapshot&&value?.schema==='continuous-host-detail-v1'&&value.status==='complete')throw Error('cpu-snapshot');return clone(value);};
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
const detail=await load(root+'/common_4dgs_continuous_detail.js'),lat=await load(root+'/common_4dgs_continuous_latency.js');
const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
const api=await load(root+'/common_4dgs_continuous.js'),contract=await load(root+'/common_4dgs_continuous_contract.js');
const opsApi=await load(root+'/common_4dgs_continuous_operations.js'),quality=await load(root+'/gpu_quality_override_utils.js');
const cameraApi=await load(root+'/common_4dgs_interactive_camera.js');
const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
const {Surface}=await import('./step126_controls_fixture.mjs');
const native=await load(root+'/webgpu_production_frame_data_path.js'),adopted=await load(root+'/common_4dgs_adopted_bundle.js');
const capture=await load(root+'/common_4dgs_continuous_capture.js'),compositor=await load(root+'/webgpu_tile_list_compositor.js');
async function run({enabled=true,refs=1,max=2,scale=.333,fault=null,badClock=false,preview=false,snapshotFault=false,saveExpected=false}={}){
 detail.resetContinuousDetail();let raw;
 const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>assert.fail('fallback')});
 await io.loadStartup(contract.CONTINUOUS_PROFILE);
 const s=await api.createContinuousSession(raw,io.getLoadGeneration(),{yieldControl:async()=>{}}),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);
 const controls=cameraApi.replaceInteractiveControls({camera,canvas:new Surface(),Controls,initial:i});
 const ui={strideSlider:{value:'1'},maxVisibleSlider:{value:String(max)},renderScaleSlider:{value:String(scale)},
  usePlaybackOverrideCheck:{checked:false},useInteractionOverrideCheck:{checked:false}};
 const queue=[];const ops=opsApi.createContinuousOperations({snapshot:state=>s.observe(camera,controls,false,quality.buildEffectiveGpuQualityConfig({ui,interactionState:state,isPlaying:state.isPlaying})),
  schedule:op=>queue.push(op),isBusy:()=>false,remember:()=>s.remember(camera,controls),restore:()=>s.restore(camera,controls)});s.attachOperations(ops);
 if(preview)ops.setPlaying(true);else ops.commit('initialization');ops.tick();const op=queue.at(-1);
 const frame={requestIdentity:'cpu-detail-request',requestIssuedAtMs:performance.now(),frameStartedAtMs:performance.now()};
 const captured={requestIdentity:frame.requestIdentity,binding:copy({...op.snapshot,epoch:op.epoch,preview:op.preview}),
  expectedGeneration:1,admittedSequence:op.sequence,sampledAtMs:op.sampledAtMs,stopAtMs:op.stopAtMs,
  boundary:{renderPending:true,requestAnimationFrameCallbackEntered:false,renderFrameInvoked:false}};
 const metadata={acquisition:'cpu-detail',executionKind:'cpu-transport',sourceAuthority:'cpu-fixture',deliveryIdentity:'not-deployed'};
 const expectedRequest={schema:'adopted-continuous-request-v1',requestIdentity:captured.requestIdentity,
  cameraIdentity:digest(captured.binding.camera),inputIdentity:digest(captured.binding),binding:copy(captured.binding)};
 if(saveExpected)await writeFile(out+'/expected.json',JSON.stringify({captured,metadata,request:expectedRequest,naming:{work:'step127-detail-cpu',run:1}},null,2)+'\n',{flag:'wx'});
 if(enabled)detail.armContinuousDetail(captured,metadata);
 const latency=lat.createContinuousLatency(op,frame,undefined,enabled?detail:null);if(badClock)latency.detail=detail.createContinuousDetail(captured,metadata,()=>NaN);
 const token=await s.latch(frame.requestIdentity,op);assert.deepEqual(copy(token.request),expectedRequest);latency.bind(token);if(badClock)latency.detail.bind(token);
 const t=transport({references:refs}),ob=instrumentFullTransport(t);installPngDom(t.hooks);
 // External transport trace, not a product queue/device proxy.
 const commandTrace=[],make=t.gpu.createCommandEncoder;
 t.gpu.createCommandEncoder=(...a)=>{const encoder=make(...a),begin=encoder.beginComputePass;
  encoder.beginComputePass=(...args)=>{const pass=begin(...args),direct=pass.dispatchWorkgroups,indirect=pass.dispatchWorkgroupsIndirect;
   pass.dispatchWorkgroups=(...values)=>{commandTrace.push(['direct',...values]);return direct(...values);};
   pass.dispatchWorkgroupsIndirect=(buffer,offset)=>{commandTrace.push(['indirect',offset]);return indirect(buffer,offset);};return pass;};return encoder;};
 let current=true,failed=null,result=null,saved=null;
 if(fault==='stale')t.hooks.queue=()=>{current=false;};
 if(fault==='queue')t.hooks.queue=()=>{throw Error('cpu-primary-queue');};
 if(fault==='loss')t.hooks.queue=()=>{t.lost.resolve({reason:'cpu-loss'});};
 try{
  latency.mark('nativeEnteredAtMs');
  result=await native.runNativeWebGpuProductionFrameDataPath({...adopted.adoptedFrameArguments(raw),raw,camera,
   backgroundGray:0,buildConfig:token.binding.config,canvasWidth:token.binding.output.width,canvasHeight:token.binding.output.height,
   normalObservation:true,interactiveScope:token,latency,screenSpaceCamera:token.binding.camera.screenSpaceCamera,
   viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
    webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>current&&s.matches(token),schedulerFrameState:frame},
   metadata:{deterministicState:s.deterministicState(token)}});
  assert.equal(result.status,'ok');s.normalCompleted(token,result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract);
  latency.presented(result.normalReceipt);if(badClock)latency.detail.presented(result.normalReceipt);
 }catch(error){failed=error;}finally{ops.settled(op,failed);}
 failSnapshot=snapshotFault;
 const host=latency.finish(ops.state().last,failed);
 const value=badClock?latency.detail.finish(host,failed):detail.readContinuousDetail();
 failSnapshot=false;
 const save=()=>capture.saveContinuousPresented({session:s,naming:{work:'step127-detail-cpu',run:1},executionKind:'cpu-transport',
  capture:(fields,assertCurrent)=>compositor.captureCachedWebGpuTileCompositorOutputPng({canvas:t.canvas,download:false,requestedStateIdentity:fields,assertCurrent})});
 if(!failed){const before=t.counts().draws;
  if(preview)await assert.rejects(save(),/save-unavailable/);else saved=await save();
  assert.equal(t.counts().draws,before);
 }
 const transcript={commands:commandTrace,events:copy(t.events),maps:copy(ob.maps),counts:t.counts(),
  destroyed:t.buffers.map(b=>b.destroyCount).concat(t.textures.map(v=>v.destroyCount))};
 return {captured,metadata,request:copy(token.request),host,value,receipt:result?.normalReceipt,saved,failed,transcript};
}
try{
 await mkdir(out);
 const off=await run({enabled:false}),on=await run({saveExpected:true});
 assert.equal(off.failed,null);assert.equal(on.failed,null);assert.equal(off.value,null);
 assert.equal(on.value?.status,'complete',JSON.stringify(on.value));
 const args=x=>({captured:x.captured,metadata:x.metadata,request:x.request,receipt:x.receipt,host:x.host});
 detail.verifyContinuousDetail(on.value,args(on));
 assert.deepEqual(on.transcript,off.transcript);
 assert.deepEqual(copy(on.request),copy(off.request));
 assert.deepEqual(copy(on.saved.envelope.record.capture),copy(off.saved.envelope.record.capture));
 // Receipt render/input/terminal contents remain equal; only elapsed host marks
 // and runtime allocation IDs vary between two independent device instances.
 const semantic=r=>{const x=copy(r);delete x.terminalAtMs;delete x.presentedAtMs;
  delete x.executionPlan.planIdentity;delete x.executionPlan.executionCompletionContract.planIdentity;
  return x;};
 assert.deepEqual(semantic(on.receipt),semantic(off.receipt));
 e.checks.push('ON/OFF actual native/sort/presentation/save: identical commands, submits, waits, maps, release, input and encoded PNG; receipt clock values separately validated');
 for(const options of [{refs:0},{max:3},{max:1},{scale:.25},{preview:true}]){
  const x=await run(options);assert.equal(x.failed,null);assert.equal(x.value?.status,'complete',JSON.stringify(x.value));detail.verifyContinuousDetail(x.value,args(x));
 }
 e.checks.push('zero references, cap absent/present, M-only, partial and scaled tile domains; preview observable but save refused');
 const badSnapshot=await run({snapshotFault:true});assert.equal(badSnapshot.failed,null);assert.equal(badSnapshot.value.status,'invalid');assert.ok(badSnapshot.saved);
 const invalid=await run({badClock:true});assert.equal(invalid.failed,null);assert.equal(invalid.value.status,'invalid');assert.ok(invalid.saved);
 for(const fault of ['stale','queue','loss']){
  const a=await run({enabled:false,fault}),b=await run({fault,badClock:true});
  assert.ok(a.failed&&b.failed);assert.equal(b.failed.message,a.failed.message);assert.deepEqual(b.transcript,a.transcript);
  assert.equal(b.saved,null);assert.equal(b.value.renderFailure.message,b.failed.message);
 }
 e.checks.push('NaN clock and snapshot exception isolated; stale, queue unknown and device loss preserve primary errors/release with invalid observer');
 const mutate=[s=>s.schema='other',s=>s.extra=1,s=>s.captured.requestIdentity='other',s=>s.captured.binding.provenance.loadGeneration++,
  s=>s.metadata.acquisition='other',s=>s.terminal.generation++,s=>s.terminal.plan.requiredReferenceCount++,s=>s.work.recordCount++,
  s=>s.work.indirectDispatchCount++,s=>s.layoutWork.countSubmissionCount++,s=>s.spans.sortIssue.endMs=null,
  s=>s.spans.sortIssue.startMs=NaN,s=>s.spans.sortIssue.startMs=s.spans.sortIssue.endMs+1,
  s=>s.sums.sortSubmit.totalMs=1e12,s=>s.request.binding.config.maxVisible++];
 for(const edit of mutate){const bad=copy(on.value);edit(bad);assert.throws(()=>detail.verifyContinuousDetail(bad,args(on)));}
 const other=await run({max:1});assert.throws(()=>detail.verifyContinuousDetail(on.value,{...args(on),receipt:other.receipt}));
 // Guard behavior uses a controlled clock without exercising a fake renderer.
 for(const action of [s=>{s.start('sortHost');s.start('sortHost');},s=>s.end('sortHost'),
  s=>{s.work({});s.work({});},s=>{s.start('sortHost');s.end('sortHost');s.end('sortHost');}]){
  let clock=0;const sink=detail.createContinuousDetail(on.captured,on.metadata,()=>++clock);action(sink);assert.equal(sink.snapshot().status,'invalid');
 }
 let tick=0;const sink=detail.createContinuousDetail(on.captured,on.metadata,()=>++tick);
 sink.start('sortHost');sink.start('sortIssue');sink.beginSum('sortSubmit');sink.endSum('sortSubmit');sink.end('sortIssue');sink.end('sortHost');
 assert.deepEqual(copy(sink.snapshot().sums.sortSubmit),{count:1,totalMs:1});
 sink.finish(on.host,new Error('primary'));sink.start('sortHost');assert.equal(sink.snapshot().observationFailure,'continuous-detail:closed');
 const missing=detail.createContinuousDetail(on.captured,on.metadata);missing.bind({requestIdentity:on.request.requestIdentity,binding:on.request.binding,request:on.request,operation:{sequence:on.captured.admittedSequence}});
 missing.presented(on.receipt);assert.equal(missing.finish(on.host,null).status,'invalid');
 e.checks.push('negative binding/schema/work/timing matrix; controlled clock aggregation, duplicate/closed/missing evidence rejected');
 await writeFile(out+'/sidecar.json',JSON.stringify(copy(on.value),null,2)+'\n',{flag:'wx'});
 await writeFile(out+'/'+on.saved.names.record,await on.saved.recordBlob.text(),{flag:'wx'});
 await writeFile(out+'/'+on.saved.names.png,Buffer.from(await on.saved.png.blob.arrayBuffer()),{flag:'wx'});
 e.status='pass';e.negativeCases=mutate.length+1;
}catch(error){e.status='failed';e.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out+'-result.json',JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

// Real production JS and app hooks; only GPU/DOM/time transport is synthetic.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {webcrypto} from 'node:crypto';
import {root,context as c,raf,load,setup,profile,adopted} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
const O=process.argv[2];assert.ok(O,'explicit fresh output directory required');await mkdir(O,{recursive:false});
// Read the preserved helper in place; CPU output need not live in old evidence.
const parent=resolve(process.argv[3]??resolve(O,'..')),support=await import(parent+'/normal-operations.mjs');
const {identity,begin}=await import(parent+'/entry.mjs');globalThis.crypto??=webcrypto;
const latency=await load(root+'/common_4dgs_interactive_latency.js'),normal=await load(root+'/common_4dgs_interactive_receipt.js');
const runtime=await load(root+'/webgpu_production_frame_data_path.js');
const manualContract=await load(root+'/common_4dgs_full_manual_contract.js');
Object.assign(c,await load(root+'/common_4dgs_normal_on.js'));
let clock=100;c.performance={now:()=>clock};
function tracedTransport(references){const t=transport({references}),trace=[];
 const buffer=t.gpu.createBuffer;t.gpu.createBuffer=d=>{const b=buffer(d);for(const k of ['mapAsync','unmap','destroy']){
  const fn=b[k];b[k]=(...args)=>{trace.push([k,d.size]);return fn.apply(b,args);};}return b;};
 const enc=t.gpu.createCommandEncoder;t.gpu.createCommandEncoder=(...a)=>{const e=enc(...a),pass=e.beginComputePass;
  e.beginComputePass=(...args)=>{const p=pass(...args);let name;const set=p.setPipeline;p.setPipeline=v=>{name=v.compute.entryPoint;set(v);};
   for(const k of ['dispatchWorkgroups','dispatchWorkgroupsIndirect']){const fn=p[k];p[k]=(...v)=>{
    trace.push([k,name,...(k==='dispatchWorkgroups'?v:[v[1]])]);return fn(...v);};}return p;};return e;};
 return {...t,trace};}
async function native(observe,references,{badClock=false,primary=false}={}){
 const x=await setup(),t=tracedTransport(references),token=await x.s.latch('cpu-request',x.input),
  operation={sequence:1,reason:'initialization',inputEndAtMs:null,committedAtMs:clock},
  frame={requestIdentity:token.requestIdentity,requestIssuedAtMs:clock,frameStartedAtMs:clock};
 const m=observe?latency.createInteractiveLatency(operation,frame,()=>badClock?NaN:clock):null;
 m?.bind(token);m?.mark('nativeEnteredAtMs');if(primary)t.hooks.pop=()=>Error('original GPU primary');
 let result,error=null;try{result=await runtime.runNativeWebGpuProductionFrameDataPath({...x.input,camera:x.camera,
  screenSpaceCamera:token.binding.camera.screenSpaceCamera,interactiveScope:token,normalObservation:true,latency:m,
  viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',
   allowViewerCanvasPresentation:true,webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>x.s.matches(token),schedulerFrameState:frame},
  metadata:{deterministicState:x.s.deterministicState(token)}});
  x.s.normalCompleted(token,result.normalReceipt);m?.presented(result.normalReceipt);
 }catch(e){error=e;}
 const last={...operation,status:error?'error':'completed',settledAtMs:clock};
 const measurement=m?.finish(last,error);
 return {x,t,token,operation,last,result,error,measurement,m};
}
const evidence={status:'running',shaderExecuted:false,gpuExecuted:false,cases:[]};
for(const refs of [0,1]){
 const off=await native(false,refs),on=await native(true,refs);assert.equal(off.error,null);assert.equal(on.error,null);
 assert.deepEqual(on.t.trace,off.t.trace);assert.deepEqual(on.t.events,off.t.events);assert.deepEqual(on.t.counts(),off.t.counts());
 assert.deepEqual(on.result.normalReceipt,off.result.normalReceipt);
 assert.equal(on.measurement.status,'complete',JSON.stringify(on.measurement));
 const w=on.measurement.work,C=3*3600,bits=14,issued=1,q=Math.floor(65535/(160*90));
 assert.equal(w.referenceCapacity,C);assert.equal(w.requiredReferenceCount,refs);assert.equal(w.requiredPaddedReferenceCapacity,refs);
 assert.equal(w.sortCompareSubmissionCount,bits*(bits+1)/2);assert.equal(w.indirectDispatchCount,issued);
 assert.equal(w.chunkQueueSubmitCount,1);assert.equal(w.chunkQueueSubmitCount,Math.ceil(issued/q));
 assert.equal(w.recordCount,on.token.request.binding.provenance.selection.count);
 assert.equal(on.t.trace.filter(v=>v[0]==='dispatchWorkgroupsIndirect').length,issued);
 assert.equal(on.t.events.filter(v=>v[0]==='submit'&&v[1]==='phase3-bounded-production-compositeReferenceChunk-encoder').length,w.chunkQueueSubmitCount);
 assert.equal(on.t.trace.filter(v=>v[0]==='mapAsync').length,3);assert.equal(on.t.counts().copies,0);assert.equal(on.t.counts().draws,1);
 assert.ok(Object.values(on.measurement.spans).every(s=>s.startMs===s.endMs),'zero duration valid');
 evidence.cases.push({name:'transport-on-off',references:refs,commandsEqual:true,eventsEqual:true,normalReceiptEqual:true,
  maps:3,pixelCopies:0,draws:1,work:w});
 // Saved consumer rejects omissions, swaps, NaN/null, extra fields and counters.
 const args={operation:on.last,expected:on.token.request,receipt:on.result.normalReceipt};
 for(const change of [m=>m.requestIdentity='other',m=>m.productionGeneration++,m=>delete m.spans.sortHost,
  m=>m.spans.stateHost.endMs=null,m=>m.spans.stateHost.startMs=-1,m=>m.marks.settledAtMs--,
  m=>m.work.chunkQueueSubmitCount++,m=>m.work.extra=0,m=>m.clockDomain='date-now',
  m=>m.schema='interactive-operation-latency-v1',m=>m.work.recordCount--]){
  const bad=structuredClone(on.measurement);change(bad);assert.throws(()=>latency.verifyInteractiveLatency(bad,args));}
 assert.equal(on.m.finish(on.last).status,'invalid','duplicate finalization distinct from zero duration');
}
const invalid=await native(true,0,{badClock:true});assert.equal(invalid.error,null);assert.equal(invalid.result.status,'normal-presented');assert.equal(invalid.measurement.status,'invalid');
const failed=await native(true,0,{badClock:true,primary:true});assert.match(failed.error.message,/original GPU primary/);assert.equal(failed.measurement.renderStatus,'error');
evidence.cases.push({name:'measurement-independent',validDisplayWithInvalidClock:true,primaryPreserved:true});
// Use actual app orchestration and hooks with actual native production below.
const app=await readFile(root+'/viewer_app_gpu.js','utf8');
const extract=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
vm.runInContext(extract('function observeInteractiveCamera()','let raw = null;')+
 extract('function buildFixedReferenceCameraStateForDryRun(', 'async function runWebGpuVisibleRecordDryRunFromViewerState(')+
 extract('async function runNativeWebGpuProductionFrameFromViewerState(','async function captureWebGpuVisibleRecordDryRunDebug(')+
 `function makeAppScheduler(){${extract('const scheduler = createRenderScheduler({','\nplayback = createViewerPlayback({')}return scheduler;}`,c);
class Surface{
 constructor(){this.events=new Map();this.style={};this.clientWidth=640;this.clientHeight=360;this.width=1280;this.height=720;}
 addEventListener(k,f){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(f);}
 removeEventListener(k,f){this.events.get(k)?.delete(f);}setPointerCapture(){}releasePointerCapture(){}
 getBoundingClientRect(){return {left:0,top:0,width:640,height:360};}
 emit(type,v={}){for(const f of [...this.events.get(type)??[]])f({type,pointerId:1,pointerType:'mouse',button:0,clientX:0,clientY:0,
 ctrlKey:false,metaKey:false,shiftKey:false,preventDefault(){},stopPropagation(){},...v});}
}
const x=await setup(),t=tracedTransport(1),surface=new Surface();c.window=new Surface();c.window.devicePixelRatio=1;
Object.assign(t.canvas,surface);t.canvas.addEventListener=surface.addEventListener;t.canvas.removeEventListener=surface.removeEventListener;
t.canvas.setPointerCapture=surface.setPointerCapture;t.canvas.releasePointerCapture=surface.releasePointerCapture;
t.canvas.getBoundingClientRect=surface.getBoundingClientRect;t.canvas.emit=surface.emit;
const operations=await load(root+'/common_4dgs_interactive_operations.js'),scheduler=await load(root+'/viewer_render_scheduler.js');
const cameraHelper=await load(root+'/common_4dgs_interactive_camera.js'),orbit=await load(root+'/interactive_orbit_controls.js');
Object.assign(c,{raw:x.raw,interactiveSession:x.s,interactiveFrame:null,interactiveInputDelivery:null,interactiveRequest:null,
 interactiveOperations:null,interactiveNormal:null,interactiveDiagnosis:null,interactiveObserverResult:null,unbindInteractiveOperations:null,
 interactiveLatency:null,interactiveLastObservation:null,fullManualUi:null,FULL_MANUAL_PROFILE:manualContract.FULL_MANUAL_PROFILE,...operations,...latency,camera:x.camera,controls:x.controls,fileIO:x.io,
 latestViewerConnectedSchedulerRuntimeState:null,latestViewerConnectedSchedulerTimeControlEvidence:null,
 adoptedFrameArguments:adopted.adoptedFrameArguments,isFixedReferenceCameraActivationRequested:()=>false,
 getVisibleBuildConfig:()=>x.input.buildConfig,buildRenderOverrides:()=>({}),ui:{bgGraySlider:{value:'0'}},
 getGpu:()=>null,buildViewerConnectedSchedulerViewerTimeStateForDryRun:()=>({}),buildViewerConnectedSchedulerViewerCameraStateForDryRun:()=>({viewport:{width:1280,height:720}}),
 canvas:t.canvas,finalCanvasPresentationTraceRecorder:null,buildSlimDeterministicStateSummary:v=>v,
 WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION:'webgpu-tile-compositor-frame-implementation',latestRenderResult:null,
 NORMAL_POLICY_VERSION:'adopted-normal-compositing-policy-v2',createRenderScheduler:scheduler.createRenderScheduler,
 captureAdmission:{scheduled(){},completed(){},failed(){}},initialProductionPresentationRecorder:{recordScheduleRequest(){},recordFrameStarted(){},recordFrameCompleted(){},recordFrameError(){}},
 tokenRef:{value:0},playback:null,deterministicQueryState:{},buildSchedulerFramePresentationBoundaryContract:()=>null,
 getNowMs:()=>clock,runNativeWebGpuProductionFrameDataPath:runtime.runNativeWebGpuProductionFrameDataPath});
c.controls=null; // setup() supplies only a target fixture, not a disposable Controls instance.
c.scene={resetInteractiveControls:(initial,onChange)=>cameraHelper.replaceInteractiveControls({camera:c.camera,previous:c.controls,
 canvas:t.canvas,Controls:orbit.InteractiveOrbitControls,initial,onChange})};
c.controls=c.scene.resetInteractiveControls(x.s.initial,c.submitInteractiveInput);c.interactiveSession.observe(c.camera,c.controls,true);
// Inject only existing time/DOM boundaries, not controller/consumer behavior.
let timer=null;c.setTimeout=(fn,ms)=>{timer={fn,at:clock+ms};return 1;};c.clearTimeout=()=>{timer=null;};
c.scheduler=c.makeAppScheduler();c.installInteractiveOperations();
const debug={getInteractiveOperationState:()=>c.getInteractiveOperationState(),getInteractiveRequestedInput:()=>c.structuredClone(c.interactiveFrame?.request)};
const pbytes=await readFile(process.argv[4]??(parent+'/../step123-prepare-validation6/public/candidate.json'));
const candidate={schema:'step123-normal-preparation-v1',profile:'adopted-b-interactive-range',status:'prepared-not-executed',
 kind:'cpu-model',parentCandidate:await identity(pbytes),browserExecutionAuthorized:false,initial:structuredClone(x.s.initial),
 input:{authority:structuredClone(x.s.provenance.asset),selection:structuredClone(x.s.provenance.selection)},dependencies:{},publicMembers:{}};
const candidateBytes=new TextEncoder().encode(JSON.stringify(candidate,null,2)+'\n'),cid=await identity(candidateBytes);
const api={normal,latency,digest:profile.interactiveDigest,initial:x.s.initial,identity};
const downloads=[];
const guide=await begin({schema:'step123-normal-grant-v1',execution_authorized:true,purpose:'initial-pan-dolly-reset-observer',candidate:cid},
 {read:async()=>candidateBytes,debug,search:'?adoptedProfile=adopted-b-interactive-range',api,
  sink:(name,bytes)=>downloads.push({name,bytes}),interval:()=>1,clearIntervalFn:()=>{},now:()=>clock});
async function frame(){assert.equal(raf.length,1);await raf.shift()();assert.equal(c.scheduler.state.lastRenderFailed,false,JSON.stringify(c.scheduler.state.lastRenderError));
 assert.equal(debug.getInteractiveOperationState().observation.status,'complete',JSON.stringify(debug.getInteractiveOperationState().observation));}
c.interactiveOperations.commit('initialization');await frame();await guide.recordNormal('initial');
const a=c.camera.position.toArray(),target=c.controls.target.toArray(),d=c.camera.position.distanceTo(c.controls.target);
t.canvas.emit('pointerdown',{button:2});t.canvas.emit('pointermove',{button:2,clientX:6,clientY:0});assert.equal(raf.length,0);
// Independent expected shift for fixture camera looking +X, screen-right -Y.
const shift=2*6*d*Math.tan(c.camera.fov*Math.PI/360)/360;
assert.ok(Math.abs(c.camera.position.y-a[1]-shift)<1e-9);assert.ok(Math.abs(c.controls.target.y-target[1]-shift)<1e-9);
t.canvas.emit('pointerup',{button:2});await frame();await guide.recordNormal('pan');
t.canvas.emit('wheel',{deltaY:-100});const end=clock;assert.ok(timer);assert.equal(raf.length,0);clock+=150;const fn=timer.fn;timer=null;fn();
await frame();assert.equal(debug.getInteractiveOperationState().observation.marks.inputEndAtMs,end);
assert.equal(debug.getInteractiveOperationState().observation.marks.committedAtMs-end,150);assert.ok(Math.abs(c.camera.position.distanceTo(c.controls.target)-d*.95)<1e-9);
await guide.recordNormal('dolly');c.resetInteractiveCamera();c.interactiveOperations.commit('reset');await frame();await guide.recordNormal('reset');
assert.equal(downloads.length,1);assert.equal(t.counts().draws,4);assert.equal(t.counts().copies,0);
assert.equal(c.scheduler.state.completedFrameCount,4);assert.equal((await support.verifySet(candidateBytes,downloads[0].bytes,api)).status,'normal-bindings-verified');
await writeFile(O+'/candidate.json',candidateBytes,{flag:'wx'});await writeFile(O+'/'+downloads[0].name,downloads[0].bytes,{flag:'wx'});
const summary=JSON.parse(new TextDecoder().decode(downloads[0].bytes));
for(const [name,mutate]of Object.entries({mixed:s=>s.states[2].observation.requestIdentity=s.states[1].expected.requestIdentity,
 double:s=>s.states[2]=s.states[1],superseded:s=>s.states[1].operation.last.status='superseded',primary:s=>s.states[2].operation.primary={message:'primary'},
 absent:s=>delete s.states[3].observation.work,extra:s=>s.states.push(s.states[3])})){
 const bad=structuredClone(summary);mutate(bad);await assert.rejects(support.verifySet(candidateBytes,new TextEncoder().encode(JSON.stringify(bad)),api));
 await writeFile(O+'/'+name+'.json',JSON.stringify(bad),{flag:'wx'});
}
const incomplete={...summary,status:'incomplete',states:summary.states.slice(0,2),stop:{reason:'aborted',state:{primary:{message:'original primary'},observation:{status:'invalid'}}}};
assert.equal((await support.verifySet(candidateBytes,new TextEncoder().encode(JSON.stringify(incomplete)),api)).status,'incomplete-preserved');
await writeFile(O+'/incomplete.json',JSON.stringify(incomplete),{flag:'wx'});
const legacy={schema:'step123-minimal-summary-v1'};assert.equal((await support.verifySet(candidateBytes,new TextEncoder().encode(JSON.stringify(legacy)),api)).measurement,'not-recorded');
await writeFile(O+'/legacy.json',JSON.stringify(legacy),{flag:'wx'});
evidence.cases.push({name:'actual-app-controls-guide',states:4,draws:4,pixelCopies:0,wheelQuietMs:150,normalJSON:1,
 panAnalytic:true,dollyAnalytic:true,resetIndependentInitial:true,generationFresh:true});
evidence.status='pass';await writeFile(O+'/cpu-evidence.json',JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(evidence));

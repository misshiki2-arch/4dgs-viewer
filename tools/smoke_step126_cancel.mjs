// Product Three/controls/session and exact app wiring; only DOM/scheduling boundary modeled.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile} from 'node:fs/promises';
import {root,load,context,three,copy,setup,evidence} from './step126_reference_fixture.mjs';
import {Surface} from './step126_controls_fixture.mjs';
const api=await load(root+'/common_4dgs_interactive_camera.js');
const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
const op=await load(root+'/common_4dgs_interactive_operations.js');
const manual=await load(root+'/common_4dgs_full_manual.js'),adopted=await load(root+'/common_4dgs_adopted_bundle.js');
const {CONTINUOUS_PROFILE}=await load(root+'/common_4dgs_continuous_contract.js');
const windowSurface=new Surface();context.window.addEventListener=windowSurface.addEventListener.bind(windowSurface);
context.window.removeEventListener=windowSurface.removeEventListener.bind(windowSurface);
const source=await readFile(root+'/viewer_app_gpu.js','utf8');
const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const appSource=slice('function observeInteractiveCamera()','function interactiveSchedulerFatalError(')+
 slice('function installInteractiveOperations()','async function renderCommittedInteractive(');
const result={status:'running',gpuExecuted:false,cases:[],inputs:evidence};
async function prepare(){
 const {session:s,raw,io}=await setup(),camera=new three.PerspectiveCamera(s.initial.fov,s.initial.aspect,.01,5000),surface=new Surface();
 let app,notifications=0;
 const controls=api.replaceInteractiveControls({camera,canvas:surface,Controls,initial:s.initial,onChange:e=>{notifications++;app?.submit(e);}});
 s.observe(camera,controls,true);
 return {s,raw,io,camera,controls,surface,notifications:()=>notifications,bind(){
  const scheduled=[],ctx={interactiveSession:s,raw,fileIO:io,camera,controls,interactiveOperations:null,unbindInteractiveOperations:null,
   continuousDiagnostics:null,interactiveInputDelivery:null,interactiveDiagnosis:null,ui:{timeSlider:{value:String(s.getTime())}},
   scheduler:{state:{rendering:false,renderPending:false},scheduleRender:q=>scheduled.push(q.metadata.interactiveOperation)},
   FULL_MANUAL_PROFILE:s.profile,CONTINUOUS_PROFILE,...op};
  app=vm.runInNewContext(appSource+'\ninstallInteractiveOperations();({operations:interactiveOperations,submit:submitInteractiveInput,ui,delivery:()=>interactiveInputDelivery,dispose:()=>{unbindInteractiveOperations();interactiveOperations.dispose();}})',ctx);
  return {...app,ctx,scheduled};
 }};
}
try {
 for(const [origin,route,timeOnly] of [['reference','pointercancel',false],['free','blur',false],['reference','blur',true]]){
  const f=await prepare(),{s,camera,controls,surface,raw}=f;
  s.setTime(0);if(origin==='free')surface.drag(0,5,3);
  const app=f.bind(),ops=app.operations,scheduled=app.scheduled;
  ops.commit('initialization');ops.admit(scheduled[0]);ops.settled(scheduled[0]);
  const committed=s.observe(camera,controls),q=camera.quaternion.toArray();
  const old=await s.latch('old',{...adopted.adoptedFrameArguments(raw),raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,0)},committed);
  assert.equal(committed.camera.gpuInputSource,origin==='free'?'interactive-threejs-canonical-basis':'verified-adopted-runtime');
  windowSurface.emit('blur');assert.equal(s.observe(camera,controls),committed);assert.equal(scheduled.length,1);
  if(timeOnly)ops.begin('time');else{surface.emit('pointerdown');surface.emit('pointermove',{clientX:8,clientY:2});}
  s.setTime(33);const before=s.observe(camera,controls),notices=f.notifications();
  const observed=[],observe=s.observe;s.observe=(...args)=>{const b=observe(...args);observed.push(b);return b;};
  if(route==='pointercancel')surface.emit('pointercancel');else windowSurface.emit('blur');
  s.observe=observe;
  assert.equal(scheduled.length,2);assert.equal(scheduled[1].reason,'cancel-restore');
  assert.equal(observed.length,1);const b=observed[0]; // commit is the only public observe during restore
  assert.equal(b.revision,before.revision+1);assert.ok(b.inputGeneration>before.inputGeneration);
  assert.equal(f.notifications(),notices);assert.equal(surface.captured.size,0);
  assert.deepEqual(copy(b.camera),copy(committed.camera));assert.deepEqual(camera.quaternion.toArray(),q);
  assert.equal(s.getTime(),0);assert.equal(app.ui.timeSlider.value,'0');assert.equal(app.delivery().revision,b.revision);
  assert.equal(s.matches(old),false);assert.equal(s.canReuse(old),false);assert.throws(()=>s.acquireCapture(),/manual-save-unavailable/);
  assert.equal(ops.admit(scheduled[1]),b);ops.settled(scheduled[1]);
  controls.update();windowSurface.emit('blur');assert.equal(s.observe(camera,controls),b);assert.equal(scheduled.length,2);
  surface.drag(0,1e-7,0);const changed=s.observe(camera,controls);
  assert.notDeepEqual(copy(changed.camera.position),copy(b.camera.position));assert.equal(scheduled.length,3);
  ops.settled(scheduled[2]);app.dispose();controls.dispose();
  result.cases.push({origin,route,timeOnly,restoredExactly:true,intermediateNotifications:0,newRequests:1,idleUnchanged:true,microInputPreserved:true});
 }
 // Ownership and malformed state must not turn cancellation into a validation bypass.
 for(const [name,mutate,pattern] of [
  ['direction',f=>{f.camera.quaternion.x+=.1;},/direction|basis|quaternion|controls-commit-state/],
  ['lens',f=>{f.camera.fov+=1;f.camera.updateProjectionMatrix();},/interactive:perspective/],
  ['axis',f=>f.camera.up.set(1,0,0),/manual-up/],
  ['projection',f=>{f.camera.projectionMatrix.elements[0]+=1;},/projection/],
  ['disposed',f=>f.controls.dispose(),/controls-commit-state/],
  ['failed-session',f=>f.s.fail(),/manual-failed/],
  ['foreign-controls',f=>{f.controls={object:f.camera,target:f.controls.target};},/manual-restore-owner/],
  ['foreign-camera',f=>{f.camera=f.camera.clone();},/manual-restore-owner/]
 ]){
  const f=await prepare(),original=f.controls,b=f.s.observe(f.camera,f.controls);f.s.rememberCommit(b,f.camera,f.controls);
  mutate(f);assert.throws(()=>f.s.restoreCommitted(f.camera,f.controls),pattern);original.dispose();result.cases.push({rejected:name});
 }
 {const f=await prepare(),b=f.s.observe(f.camera,f.controls);f.s.rememberCommit(b,f.camera,f.controls);
  assert.throws(()=>f.controls.restoreConfirmedState({}),/controls-restore-owner/);f.controls.dispose();result.cases.push({rejected:'forged-controls-token'});}
 {const f=await prepare(),app=f.bind();app.operations.commit('initialization');app.operations.settled(app.scheduled[0]);
  app.operations.begin('time');f.s.setTime(33);app.ctx.raw={};
  assert.throws(()=>app.operations.cancelInput('blur'),/scene-changed/);assert.equal(app.scheduled.length,1);
  assert.match(app.operations.state().primary.message,/scene-changed/);app.dispose();f.controls.dispose();result.cases.push({rejected:'foreign-app-scene'});}
 {const f=await prepare(),app=f.bind();app.operations.commit('initialization');app.operations.settled(app.scheduled[0]);
  app.operations.begin('time');f.s.setTime(33);await f.io.loadStartup(f.s.profile);
  assert.throws(()=>app.operations.cancelInput('blur'),/scene-changed/);assert.equal(app.scheduled.length,1);
  app.dispose();f.controls.dispose();result.cases.push({rejected:'advanced-load'});}
 result.status='pass';
}catch(error){result.status='failed';result.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));

import {Surface} from './step126_controls_fixture.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {root,load,three,copy} from './step123_interactive_fixture.mjs';
const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
const manual=await load(root+'/common_4dgs_full_manual.js'),contracts=await load(root+'/common_4dgs_full_manual_contract.js');
const adopted=await load(root+'/common_4dgs_adopted_bundle.js'),policy=await load(root+'/common_4dgs_compositing_policy.js');
const operations=await load(root+'/common_4dgs_interactive_operations.js');
const out=process.argv[2],e={gpuExecuted:false,cases:[],status:'running'};
try{
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(contracts.FULL_MANUAL_PROFILE);
 const s=await manual.createFullManualSession(raw,io.getLoadGeneration(),{yieldControl:async()=>{}}),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);camera.position.fromArray(i.position);camera.up.fromArray(i.up);
 const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
 const cameraApi=await load(root+'/common_4dgs_interactive_camera.js');
 const controls=cameraApi.replaceInteractiveControls({camera,canvas:new Surface(),Controls,initial:i});
 const input=()=>({...adopted.adoptedFrameArguments(raw),raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,s.getTime())});
 const first=s.observe(camera,controls,true);s.rememberCommit(first,camera,controls);
 const t0=await s.latch('initial',input(),first);
 assert.equal(t0.binding.provenance.selection.start,0);assert.equal(t0.binding.provenance.selection.count,3);
 const pol=policy.resolveCompositingPolicy({interactiveScope:t0,requestIdentity:'initial'});
 assert.equal(pol.profile,contracts.FULL_MANUAL_PROFILE);assert.equal(pol.purpose,'manual-full');
 const fields=policy.compositingFrameFields(pol);assert.equal(fields.manualInputIdentity,t0.inputIdentity);
 e.cases.push('real loader -> full manual session -> validated policy');
 const initialGeometry=copy(t0.binding.camera);
 for(const time of [0,16.6,33,0]){
  s.invalidateInput();s.setTime(time);const b=s.observe(camera,controls),t=await s.latch('time-'+b.revision,input(),b);
  assert.deepEqual(copy(t.binding.camera),initialGeometry);assert.equal(t.cameraIdentity,t0.cameraIdentity);
  assert.notEqual(t.inputIdentity,t0.inputIdentity);assert.equal(t.binding.time.effective,Math.fround(time));
  assert.equal(t.binding.config.timestamp,time);assert.equal(s.matches(t0),false);
 }
 e.cases.push('time0/16.6/33/back: geometry invariant, fresh input identity, f32 unchanged');
 const scheduled=[];let busy=false;
 const ops=operations.createInteractiveOperations({invalidate:()=>s.invalidateInput(),snapshot:()=>s.observe(camera,controls),
  committed:b=>s.rememberCommit(b,camera,controls),isBusy:()=>busy,schedule:r=>scheduled.push(r),
  restore:()=>s.restoreCommitted(camera,controls)});
 ops.commit('initial');const a=scheduled[0];assert.equal(ops.admit(a),a.snapshot);
 ops.cancelInput('blur');assert.equal(ops.admit(a),a.snapshot);
 ops.begin('pointer');ops.begin('time');s.setTime(33);ops.end('time');assert.equal(scheduled.length,1);
 camera.position.y+=1;controls.target.y+=1;controls.update();ops.end('pointer');assert.ok(ops.state().pending);
 ops.begin('time');s.setTime(16.6);ops.end('time');ops.settled(a,new operations.InteractiveSuperseded('test'));
 const b=scheduled[1];assert.equal(b.snapshot.time.selected,16.6);assert.equal(ops.admit(b),b.snapshot);
 ops.settled(b);const committed=copy(b.snapshot);
 ops.begin('time');s.setTime(33);ops.cancelInput('blur');const restored=scheduled[2];
 assert.equal(restored.snapshot.time.selected,16.6);assert.deepEqual(copy(restored.snapshot.camera),committed.camera);
 assert.ok(restored.snapshot.revision>committed.revision);ops.settled(restored);
 e.cases.push('atomic camera+time, latest pending, idle blur, cancel restores committed');
 assert.throws(()=>s.setTime(NaN),/manual-time/);assert.throws(()=>s.setTime(34),/manual-time/);
 const captured=s.observe(camera,controls),bad=input();bad.buildConfig={...bad.buildConfig,stride:2};
 await assert.rejects(s.latch('wrong-config',bad,captured),/config/);
 const pending=s.latch('hash-race',input(),captured);s.invalidateInput();await assert.rejects(pending,/superseded/);
 e.cases.push('bad config/time/hash supersession rejected');
 e.status='pass';
}catch(error){e.status='failed';e.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out,JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

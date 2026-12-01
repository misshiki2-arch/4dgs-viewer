// Independent real-reference packing and geometry. No GPU, full-population scan,
// or product-generated expected camera. External surface only is modeled.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {root,load,three,copy,setup,runtimes,savedFocus,evidence} from './step126_reference_fixture.mjs';
const result={status:'running',gpuExecuted:false,cases:[],inputs:evidence};
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const vector=(a,b,t)=>a.forEach((x,i)=>near(x,b[i],t));
const norm=a=>Math.hypot(...a),unit=a=>a.map(x=>x/norm(a));
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
function packed(c){return Array.from(new Float32Array([1,1280,720,0,1,1,1,0,c.fx,c.fy,c.cx-.5,c.cy-.5,
  ...[0,1,2,3].flatMap(i=>c.world_view_transform.map(row=>row[i])),...Array.from({length:16},(_,i)=>Number(i%5===0))])).map(x=>x===0?0:x);}
class Canvas {
  constructor(){this.events=new Map();this.style={};this.clientWidth=640;this.clientHeight=360;this.width=1280;this.height=720;}
  addEventListener(k,f){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(f);}
  removeEventListener(k,f){this.events.get(k)?.delete(f);}
  setPointerCapture(){}releasePointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:640,height:360};}
  emit(type,values={}){for(const f of [...(this.events.get(type)||[])])f({type,pointerId:1,pointerType:'mouse',button:0,
    clientX:0,clientY:0,ctrlKey:false,metaKey:false,shiftKey:false,preventDefault(){},stopPropagation(){},...values});}
  drag(button,dx,dy){this.emit('pointerdown',{button});this.emit('pointermove',{button,clientX:dx,clientY:dy});this.emit('pointerup',{button});}
}
try {
 const {session:s,raw}=await setup(),api=await load(root+'/common_4dgs_interactive_camera.js');
 const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
 const manual=await load(root+'/common_4dgs_full_manual.js'),adopted=await load(root+'/common_4dgs_adopted_bundle.js');
 const c=runtimes['04'].camera.values,P=c.camera_center,F=unit(c.world_view_transform.map(r=>r[2]).slice(0,3));
 const T=P.map((x,i)=>x+savedFocus.initial.focus.median*F[i]);
 vector(copy(s.initial.position),P);vector(copy(s.initial.target),T);assert.deepEqual(copy(s.initial.up),[0,0,1]);
 assert.notDeepEqual(c.world_view_transform.map(r=>-r[1]).slice(0,3),[0,0,1]);
 const camera=new three.PerspectiveCamera(s.initial.fov,s.initial.aspect,.01,5000),canvas=new Canvas();
 let controls;
 const reset=()=>{controls=api.replaceInteractiveControls({camera,previous:controls,canvas,Controls,initial:s.initial});return s.observe(camera,controls,true);};
 const observe=()=>s.observe(camera,controls);
 const input=()=>({...adopted.adoptedFrameArguments(raw),raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,s.getTime())});
 let b=reset();const initial=copy(b.camera),token=await s.latch('initial',input(),b);
 assert.deepEqual(copy(b.camera.projectionValues),packed(c));assert.equal(b.schema,'adopted-full-manual-input-v2');
 assert.equal(b.camera.gpuInputSource,'verified-adopted-runtime');
 // Fix3's four-component observation used lookAt without constructing controls.
 // Keep that historical condition separate from real controls initialization.
 const direct=new three.PerspectiveCamera(s.initial.fov,s.initial.aspect,.01,5000);
 direct.position.fromArray(s.initial.position);direct.up.fromArray(s.initial.up);
 const directTarget=new three.Vector3(...s.initial.target);direct.lookAt(directTarget);
 const old=api.canonicalInteractiveCamera(direct,directTarget,s.initial);
 assert.equal(old.projectionValues.filter((x,i)=>x!==packed(c)[i]).length,4);
 for(let i=0;i<10;i++){controls.update();assert.equal(observe(),b);}
 canvas.drag(0,0,0);assert.equal(observe(),b);
 result.cases.push('real tilted initial: independent 44 exact; orbit up differs from screen up; idle/no-op exact; old four differences preserved as provenance change');
 for(const [time,id] of [[33,'07'],[16.6,'04'],[0,'01']]) {
  s.invalidateInput();s.setTime(time);b=observe();const t=await s.latch('time-'+time,input(),b);
  assert.equal(t.cameraIdentity,token.cameraIdentity);assert.notEqual(t.inputIdentity,token.inputIdentity);
  assert.deepEqual(copy(b.camera.projectionValues),packed(runtimes[id].camera.values));assert.deepEqual(copy(b.camera),initial);
  assert.equal(b.time.effective,Math.fround(time));assert.equal(b.config.timestamp,time);
 }
 result.cases.push('33 -> 16.6 -> 0 maintains camera/origin and changes request/config/time binding');
 s.rememberCommit(b,camera,controls);canvas.drag(0,5,3);observe();s.setTime(33);
 const restored=s.restoreCommitted(camera,controls);assert.deepEqual(copy(restored.camera),initial);assert.equal(s.getTime(),0);
 result.cases.push('cancel restores committed reference input and time, not initialization time');
 canvas.drag(0,1e-7,0);b=observe();assert.equal(b.camera.gpuInputSource,'interactive-threejs-canonical-basis');
 assert.notDeepEqual(copy(b.camera.projectionValues),initial.projectionValues);
 const p0=copy(b.camera.position);controls.update();assert.deepEqual(copy(observe().camera.position),p0);
 reset();canvas.drag(0,0,7);const vertical=observe(),q=minus(copy(vertical.camera.position),T);
 const a=Math.atan2(q[1],q[0]),e=Math.atan2(q[2],Math.hypot(q[0],q[1])),d=norm(q);
 canvas.drag(0,9,0);b=observe();const k=2*Math.PI*controls.rotateSpeed/360;
 vector(copy(b.camera.position),T.map((x,i)=>x+[d*Math.cos(e)*Math.cos(a-k*9),d*Math.cos(e)*Math.sin(a-k*9),d*Math.sin(e)][i]));
 const panBefore=copy(b.camera);canvas.drag(2,8,4);b=observe();
 vector(minus(copy(b.camera.position),panBefore.position),minus(copy(b.camera.target),panBefore.target));
 const beforeDolly=copy(b.camera);canvas.emit('wheel',{deltaY:100});b=observe();
 vector(copy(b.camera.target),beforeDolly.target);near(b.camera.distance,beforeDolly.distance/.95);
 assert.equal(b.camera.fov,initial.fov);assert.equal(b.camera.zoom,1);
 s.rememberCommit(b,camera,controls);const committed=copy(b.camera);canvas.drag(0,8,2);observe();s.setTime(33);
 b=s.restoreCommitted(camera,controls);assert.deepEqual(copy(b.camera),committed);assert.equal(s.getTime(),0);
 result.cases.push('representable micro input, +Z vertical then horizontal, pan parallel translation, dolly distance, free commit cancel');
 b=reset();assert.equal(b.time.selected,0);assert.deepEqual(copy(b.camera),initial);
 camera.position.x+=1;camera.lookAt(controls.target);assert.throws(()=>s.observe(camera,controls,true),/manual-initial-operation/);
 reset();camera.up.set(1,0,0);camera.lookAt(controls.target);assert.throws(observe,/manual-up/);
 reset();camera.projectionMatrix.elements[0]+=1;assert.throws(observe,/projection-matrix/);camera.updateProjectionMatrix();
 reset();const captured=observe(),pending=s.latch('stale',input(),captured);s.invalidateInput();await assert.rejects(pending,/superseded/);
 const active=await s.latch('fail',input(),observe());s.fail();assert.equal(s.matches(active),false);assert.throws(observe,/manual-failed/);
 result.cases.push('reset exact/time preserved; wrong reset camera/axis/custom projection/stale input/failed session rejected');
 controls.dispose();result.status='pass';
}catch(error){result.status='failed';result.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));

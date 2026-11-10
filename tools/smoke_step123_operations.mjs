// Actual controls, camera geometry, operation admission, scheduler and session.
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {InteractiveOrbitControls} from '../demo/js/interactive_orbit_controls.js';
import {replaceInteractiveControls,interactiveIntrinsics,FOCUS_RULE,INTERACTIVE_ORIENTATION_RULE,canonicalInteractiveCamera} from '../demo/js/common_4dgs_interactive_camera.js';
import {createInteractiveOperations,bindInteractiveOperations,InteractiveSuperseded} from '../demo/js/common_4dgs_interactive_operations.js';
import {createRenderScheduler} from '../demo/js/viewer_render_scheduler.js';
class Surface {
  constructor(){this.events=new Map();this.style={};this.clientWidth=640;this.clientHeight=360;this.width=1280;this.height=720;this.captured=new Set();}
  addEventListener(k,f){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(f);}
  removeEventListener(k,f){this.events.get(k)?.delete(f);}
  setPointerCapture(id){this.captured.add(id);}hasPointerCapture(id){return this.captured.has(id);}
  releasePointerCapture(id){this.captured.delete(id);this.emit('lostpointercapture',{pointerId:id});}
  getBoundingClientRect(){return {left:0,top:0,width:640,height:360};}
  emit(type,extra={}){for(const f of [...this.events.get(type)??[]])f({type,pointerId:1,pointerType:'mouse',button:0,clientX:0,clientY:0,
    ctrlKey:false,metaKey:false,shiftKey:false,preventDefault(){},stopPropagation(){},...extra});}
}
globalThis.window=new Surface();window.devicePixelRatio=1;
let clock=0,timerId=0,generation=0,pose=null,busy=false,hold=null,primary=null,started=0;
const timers=new Map(),raf=[],productions=[];
globalThis.requestAnimationFrame=f=>raf.push(f);
const initial={...interactiveIntrinsics({width:1280,height:720,fx:800,fy:800,cx:640,cy:360}),
 position:[20,0,0],target:[0,0,0],up:[0,0,1],forward:[-1,0,0],orientationRule:INTERACTIVE_ORIENTATION_RULE,focus:{rule:FOCUS_RULE,median:20}};
const camera=new PerspectiveCamera(),canvas=new Surface();
const controls=replaceInteractiveControls({camera,canvas,Controls:InteractiveOrbitControls,initial});
function snapshot(){const next={generation,camera:canonicalInteractiveCamera(camera,controls.target,initial)};
 if(JSON.stringify(next)!==JSON.stringify(pose))pose=Object.freeze(next);return pose;}
let ops;
const scheduler=createRenderScheduler({isPlaying:()=>false,renderFrame:async({schedulerFrameState:f})=>{
 const op=f.requestMetadata.operation;const committed=ops.admit(op);started++;
 if(hold)await hold;if(primary)throw primary;
 if(snapshot()!==committed)throw new InteractiveSuperseded('after-transport');
 productions.push(committed);return {receipt:'CPU transport boundary'};
},onFrameSettled:({schedulerFrameState:f,error})=>ops.settled(f.requestMetadata.operation,error)});
ops=createInteractiveOperations({invalidate:()=>generation++,snapshot,isBusy:()=>scheduler.state.renderPending||scheduler.state.rendering||busy,
 schedule:operation=>scheduler.scheduleRender({source:'operation-end',metadata:{operation}}),now:()=>clock,
 setTimer:(f,ms)=>{const id=++timerId;timers.set(id,{f,at:clock+ms});return id;},clearTimer:id=>timers.delete(id)});
bindInteractiveOperations(controls,ops);
async function tick(ms){clock+=ms;for(const [id,t] of [...timers])if(t.at<=clock){timers.delete(id);t.f();}}
async function frame(){assert.equal(raf.length,1);await raf.shift()();}
const initialGeneration=generation;
window.emit('blur');assert.equal(generation,initialGeneration);
ops.commit('initialization');window.emit('blur');controls.update();
assert.equal(generation,initialGeneration);await frame();assert.equal(started,1);
window.emit('blur');assert.equal(generation,initialGeneration);assert.equal(raf.length,0);
canvas.emit('pointerdown');canvas.emit('pointermove',{clientX:36});
for(let i=0;i<10;i++)controls.update();assert.equal(raf.length,0);assert.equal(started,1);
const angle=2*Math.PI*36/360;assert.ok(Math.abs(camera.position.y+20*Math.sin(angle))<1e-9);
canvas.emit('pointerup');const committedGeneration=generation;window.emit('blur');
assert.equal(generation,committedGeneration);assert.equal(raf.length,1);await frame();assert.equal(started,2);assert.equal(ops.state().phase,'idle');
window.emit('blur');assert.equal(generation,committedGeneration);assert.equal(raf.length,0);
const stopped=camera.position.toArray();for(let i=0;i<32;i++)controls.update();assert.deepEqual(camera.position.toArray(),stopped);
// Release-induced lost capture is not cancellation; unexpected loss/cancel/blur never commits.
for(const ending of ['pointercancel','lostpointercapture','blur']){
 const commits=ops.state().commits;canvas.emit('pointerdown');canvas.emit('pointermove',{clientX:4});
 (ending==='blur'?window:canvas).emit(ending);assert.equal(ops.state().commits,commits);assert.equal(raf.length,0);
}
// Pointer-free wheel quiet time is still unfinished input. Blur cancels it,
// including overlap, without leaving the timer to manufacture a later commit.
for(const overlap of [false,true]){
 const commits=ops.state().commits;
 canvas.emit('wheel',{deltaY:1});if(overlap)canvas.emit('pointerdown');
 const before=generation;window.emit('blur');assert.equal(generation,before+1);
 await tick(1000);assert.equal(ops.state().commits,commits);assert.equal(raf.length,0);
 assert.equal(ops.state().phase,'idle');assert.equal(timers.size,0);
}
canvas.emit('wheel',{deltaY:1});await tick(100);canvas.emit('wheel',{deltaY:1});await tick(149);assert.equal(raf.length,0);
canvas.emit('pointerdown');await tick(1);assert.equal(raf.length,0);canvas.emit('pointerup');await frame();
// Scheduled snapshot must be cancelled before GPU if another operation begins.
ops.commit('test');canvas.emit('pointerdown');await frame();assert.equal(scheduler.state.cancelledFrameCount,1);
canvas.emit('pointerup');await frame();
// At most one running and one latest committed snapshot, no scheduler-side queue.
let release;hold=new Promise(r=>release=r);ops.commit('held');const pending=raf.shift()();await Promise.resolve();
for(let i=0;i<3;i++){canvas.emit('pointerdown');canvas.emit('pointermove',{clientX:i+1});canvas.emit('pointerup');}
assert.equal(scheduler.state.queuedRequest,null);assert.ok(ops.state().pending);hold=null;release();await pending;
assert.equal(scheduler.state.cancelledFrameCount,2);await frame();assert.equal(ops.state().pending,null);
// Genuine primary remains even when newer input also supersedes the request.
let release2;hold=new Promise(r=>release2=r);ops.commit('primary');const failing=raf.shift()();await Promise.resolve();
canvas.emit('pointerdown');canvas.emit('pointerup');primary=Error('CPU injected GPU primary');hold=null;release2();await failing;
assert.equal(ops.state().phase,'failed');assert.equal(ops.state().primary.message,primary.message);assert.equal(raf.length,0);
ops.reset();assert.equal(raf.length,0);assert.equal(scheduler.state.lastRenderFailed,true);
controls.dispose();
console.log(JSON.stringify({status:'pass',realControls:true,dragProduction:0,normalEndOne:true,wheelOverlap:true,
 cancelled:scheduler.state.cancelledFrameCount,completed:scheduler.state.completedFrameCount,primarySticky:true,gpuExecuted:false}));

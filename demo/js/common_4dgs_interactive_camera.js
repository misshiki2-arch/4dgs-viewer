// Camera input only. No renderer, GPU readback, or per-frame population evaluation.
import { PerspectiveCamera, Vector3 } from 'three';
import { InteractiveSuperseded } from './common_4dgs_interactive_operations.js';
import { manualHostSpan } from './common_4dgs_manual_observation.js';
import { computeCudaConditionalGaussianState4D } from './cuda_4d_state.js';
import { buildWebGpuProjectionContract, matrixToRows4 } from './common_4dgs_projection_contracts.js';

export const INTERACTIVE_CAMERA_SCHEMA = 'adopted-interactive-camera-v1';
export const FOCUS_RULE = 'initial-temporal-screen-center-lower-median-v1';
export const INTERACTIVE_ORIENTATION_RULE = 'adopted-capture-world-z-v1';
export const checkInteractive = (ok, reason) => { if (!ok) throw new Error('interactive:' + reason); };
export const canonicalInteractive = x => Array.isArray(x) ? x.map(canonicalInteractive) : x && typeof x === 'object'
  ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canonicalInteractive(x[k])])) : x;
export const equalInteractive = (a,b) => JSON.stringify(canonicalInteractive(a)) === JSON.stringify(canonicalInteractive(b));
export function freezeInteractive(x) {
  if (x && typeof x === 'object') { Object.values(x).forEach(freezeInteractive); Object.freeze(x); }
  return x;
}
const check = checkInteractive;
const vec = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
const unit = a => { check(vec(a) && Math.hypot(...a)>1e-8,'direction'); const n=Math.hypot(...a);return a.map(x=>x/n); };
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);

// Live interactive state only. A missing rule is not a legacy runtime fallback.
export function requireInteractiveOrientation(initial) {
  check(initial?.orientationRule===INTERACTIVE_ORIENTATION_RULE,'orientation-rule');
  check(equalInteractive(initial.up,[0,0,1]),'orientation-axis');
  check(vec(initial.position)&&vec(initial.target),'orientation-pose');
  const q=initial.position.map((v,i)=>v-initial.target[i]);
  check(Math.hypot(...q)>1e-8,'orientation-distance');
  const phi=Math.atan2(Math.hypot(q[0],q[1]),q[2]);
  // Same safety interval as the existing Spherical.makeSafe; do not silently
  // move the initial camera to a pole boundary during controls construction.
  check(phi>=1e-6&&phi<=Math.PI-1e-6,'orientation-pole');
}

function screenUp(forward,up) {
  const f=unit(forward),u=unit(up),d=dot(f,u);
  return unit(u.map((x,i)=>x-f[i]*d));
}

// Preserve the old provisional composition/focus input, not the live orbit axis.
export function interactiveReferencePose(reference) {
  check(vec(reference?.position),'position');
  const forward=unit(reference.forward),screenUp=unit(reference.up);
  let best=null;
  for (const axis of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]) {
    const d=dot(axis,forward),p=axis.map((x,i)=>x-forward[i]*d);
    if (Math.hypot(...p)<=1e-8) continue;
    const projected=unit(p),alignment=dot(projected,screenUp);
    if (!best || alignment>best.alignment) best={axis,alignment};
  }
  check(best,'up');
  return {position:[...reference.position],forward,up:[...best.axis]};
}

export function interactiveIntrinsics(c) {
  check(c?.width===1280 && c.height===720 && [c.fx,c.fy,c.cx,c.cy].every(Number.isFinite) &&
    c.fx>0 && c.fx===c.fy && c.cx===640 && c.cy===360,'intrinsics');
  return {fov:2*Math.atan(c.height/(2*c.fy))*180/Math.PI,aspect:1280/720,zoom:1};
}

export function canonicalInteractiveCamera(camera,target,intrinsics) {
  const position=camera.position.toArray(),up=camera.up.toArray(),t=target.toArray();
  check(vec(position)&&vec(up)&&vec(t)&&Math.hypot(...position.map((x,i)=>x-t[i]))>1e-8,'pose');
  check(camera.isPerspectiveCamera && camera.fov===intrinsics.fov && camera.aspect===intrinsics.aspect &&
    camera.zoom===1 && camera.view==null && camera.filmOffset===0,'perspective');
  check(Math.abs(Math.hypot(...up)-1)<1e-10,'up');
  camera.updateMatrixWorld(true);
  const forward=camera.getWorldDirection(new Vector3()).toArray();
  check(dot(unit(t.map((x,i)=>x-position[i])),forward)>1-1e-10,'target-direction');
  const rows=matrixToRows4(camera.matrixWorldInverse),pr=matrixToRows4(camera.projectionMatrix);
  check(rows?.flat().every(Number.isFinite)&&pr?.flat().every(Number.isFinite),'matrix');
  // Reject stale/custom projection matrices instead of silently regenerating them.
  const expected=new PerspectiveCamera(camera.fov,camera.aspect,camera.near,camera.far);
  check(equalInteractive(pr,matrixToRows4(expected.projectionMatrix)),'projection-matrix');
  const canonical=rows.map((row,i)=>row.map(x=>(i===1||i===2)?-x:x));
  const fy=720/(2*Math.tan(camera.fov*Math.PI/360));
  const screenSpaceCamera={screenSpaceTransformOverride:{mode:'cuda-aligned',viewMatrix:canonical,
    intrinsics:{fx:fy,fy,cx:640,cy:360},pixelXSign:1,viewMatrixSource:'interactive-threejs-canonical-basis'}};
  const p=buildWebGpuProjectionContract({camera:{},screenSpaceCamera,renderW:1280,renderH:720,sx:1,sy:1});
  return freezeInteractive({position,target:t,up,forward,fov:camera.fov,aspect:camera.aspect,zoom:1,
    distance:Math.hypot(...position.map((x,i)=>x-t[i])),viewMatrix:rows,projectionMatrix:pr,
    screenSpaceCamera,projectionValues:Array.from(p.data)});
}

function createFocusScan(raw,selection,time,projectionValues) {
  check(Number.isSafeInteger(selection?.start)&&selection.start>=0&&Number.isSafeInteger(selection.count)&&
    selection.count>0&&selection.start+selection.count<=raw?.N&&Number.isFinite(time),'focus-scope');
  const layout={xyz:3,rotation:4,rotation_r:4,scale_xyz:3,scale_t:1,t:1,opacity:1};
  for (const [k,n] of Object.entries(layout)) check(raw[k]?.length===raw.N*n,'focus-layout:'+k);
  const p=projectionValues;
  check(p?.length===44&&p.every(Number.isFinite)&&p[0]===1&&p[1]===1280&&p[2]===720,'focus-projection');
  const depths=new Float64Array(selection.count);
  let count=0;
  const row=Object.fromEntries(Object.entries(layout).map(([k,n])=>[k,new Array(n)]));
  function visit(i) {
    for (const [k,n] of Object.entries(layout)) {
      for(let c=0;c<n;c++)row[k][c]=raw[k][i*n+c];
      check(row[k].every(Number.isFinite),'focus-nonfinite:'+k);
    }
    check(Math.hypot(...row.rotation)>1e-8&&Math.hypot(...row.rotation_r)>1e-8,'focus-rotation');
    const state=computeCudaConditionalGaussianState4D({position:row.xyz,
      opacity:1/(1+Math.exp(-row.opacity[0])),scaleXYZ:row.scale_xyz.map(x=>Math.max(x,1e-6)),
      scaleT:Math.max(row.scale_t[0],1e-6),rotation:row.rotation,rotationR:row.rotation_r,
      timestamp:time,tCenter:row.t[0],prefilterVar:-1});
    check(state.pos.every(Number.isFinite)&&Number.isFinite(state.debug.marginal_t)&&
      Number.isFinite(state.opacity)&&state.cov3.flat().every(Number.isFinite),'focus-state');
    const v=[0,1,2].map(r=>p[12+r*4+3]+state.pos.reduce((s,x,c)=>s+x*p[12+r*4+c],0));
    check(v.every(Number.isFinite),'focus-view');
    if(state.debug.marginal_t<=.05||state.opacity<=0||v[2]<=1e-6)return;
    const x=p[8]*v[0]/v[2]+p[10],y=p[9]*v[1]/v[2]+p[11];
    check(Number.isFinite(x)&&Number.isFinite(y),'focus-pixel');
    if(x>=0&&x<1280&&y>=0&&y<720)depths[count++]=v[2];
  }
  return {visit,finish() {
    check(count>0,'focus-empty');depths.subarray(0,count).sort();
    return {rule:FOCUS_RULE,count,min:depths[0],median:depths[Math.floor((count-1)/2)],max:depths[count-1]};
  }};
}

export function selectInteractiveFocus(raw,selection,time,projectionValues) {
  const scan=createFocusScan(raw,selection,time,projectionValues);
  for(let i=selection.start;i<selection.start+selection.count;i++)scan.visit(i);
  return scan.finish();
}

// Same exact rule as the finite profile. At most N float64 depths and one input
// row are retained; no raw copy or per-row result registry. Yield bounds count
// source rows, including rows excluded by temporal/geometry tests.
export async function selectFullInteractiveFocus(raw,selection,time,projectionValues,{
  isCurrent=()=>true,yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0)),
  batchSize=8192,now=()=>performance.now()
}={}) {
  check(Number.isSafeInteger(batchSize)&&batchSize>0&&batchSize<=65536,'focus-batch');
  const observation=manualHostSpan(now),current=()=>{if(!isCurrent())throw new InteractiveSuperseded('focus-load');};
  current();
  const scan=createFocusScan(raw,selection,time,projectionValues);
  let visited=0,yields=0;
  while(visited<selection.count) {
    current();const end=Math.min(selection.count,visited+batchSize);
    for(;visited<end;visited++)scan.visit(selection.start+visited);
    if(visited<selection.count){yields++;await yieldControl();current();}
  }
  current();const focus=scan.finish();current();
  const timing=observation.finish();
  return {focus,measurement:{schema:'full-focus-host-v2',...timing,evaluatedRows:visited,
    depthCapacityBytes:selection.count*Float64Array.BYTES_PER_ELEMENT,
    retainedRowCount:1,yields,elapsedMs:timing.durationMs}};
}

function prepareInteractiveCamera(reference,intrinsics) {
  const pose=interactiveReferencePose(reference),lens=interactiveIntrinsics(intrinsics);
  const c=new PerspectiveCamera(lens.fov,lens.aspect,.01,5000);
  c.position.fromArray(pose.position);c.up.fromArray(pose.up);
  c.lookAt(new Vector3().fromArray(pose.position.map((x,i)=>x+pose.forward[i])));
  const provisional=canonicalInteractiveCamera(c,new Vector3().fromArray(pose.position.map((x,i)=>x+pose.forward[i])),lens);
  return {pose,lens,provisional};
}
function finishInteractiveCamera({pose,lens,provisional},reference,focus) {
  const target=pose.position.map((x,i)=>x+focus.median*pose.forward[i]);
  const initial={...pose,...lens,target,focus,up:[0,0,1],orientationRule:INTERACTIVE_ORIENTATION_RULE};
  requireInteractiveOrientation(initial);
  const expectedUp=screenUp(pose.forward,initial.up);
  check(dot(expectedUp,unit(provisional.viewMatrix[1].slice(0,3)))>1-1e-10&&
    dot(expectedUp,screenUp(pose.forward,reference.up))>1-1e-10,'initial-screen-basis');
  return freezeInteractive(initial);
}

export function initializeInteractiveCamera(raw,selection,time,reference,intrinsics) {
  const prepared=prepareInteractiveCamera(reference,intrinsics);
  return finishInteractiveCamera(prepared,reference,
    selectInteractiveFocus(raw,selection,time,prepared.provisional.projectionValues));
}
export async function initializeFullInteractiveCamera(raw,selection,time,reference,intrinsics,options={}) {
  const prepared=prepareInteractiveCamera(reference,intrinsics);
  const {focus,measurement}=await selectFullInteractiveFocus(raw,selection,time,prepared.provisional.projectionValues,options);
  return {initial:finishInteractiveCamera(prepared,reference,focus),measurement};
}

// Reuse the identical finishing boundary when a CPU connection test supplies a
// separately verified saved focus. Normal initialization still performs its scan.
export function interactiveCameraFromFocus(reference,intrinsics,focus) {
  check(focus?.rule===FOCUS_RULE&&Number.isFinite(focus.median)&&focus.median>0,'initial-focus');
  return finishInteractiveCamera(prepareInteractiveCamera(reference,intrinsics),reference,focus);
}

// The scene supplies the same interactive product controls to browser and CPU.
export function replaceInteractiveControls({camera,previous,canvas,Controls,initial,onChange}) {
  check(initial?.focus?.rule===FOCUS_RULE&&initial.focus.median>0,'initial-state');
  requireInteractiveOrientation(initial);
  previous?.dispose();
  camera.position.fromArray(initial.position);camera.up.fromArray(initial.up);
  camera.fov=initial.fov;camera.aspect=initial.aspect;camera.zoom=initial.zoom;camera.updateProjectionMatrix();
  camera.lookAt(new Vector3().fromArray(initial.target));
  const controls=new Controls(camera,canvas);
  controls.target.fromArray(initial.target);controls.screenSpacePanning=true;
  controls.enableDamping=false;controls.dampingFactor=.08;controls.zoomToCursor=false;controls.update();
  const actual=canonicalInteractiveCamera(camera,controls.target,initial);
  check(actual.position.every((x,i)=>Math.abs(x-initial.position[i])<=1e-10*Math.max(1,Math.abs(x))), 'applied-position');
  check(dot(actual.forward,initial.forward)>1-1e-10,'applied-forward');
  check(dot(unit(actual.viewMatrix[1].slice(0,3)),screenUp(initial.forward,initial.up))>1-1e-10,'applied-screen-basis');
  const update=controls.update;
  controls.update=function(...args) {
    let result;
    try { result=update.apply(this,args); }
    catch(error) { if(!onChange)throw error;onChange(error);return false; }
    onChange?.(); // Includes representable movement below upstream change-event EPS.
    return result;
  };
  return controls;
}

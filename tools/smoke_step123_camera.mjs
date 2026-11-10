// Independent CPU expectations; real installed Three.js and OrbitControls.
// Analytic tolerances chosen before execution: doubles 1e-9, f32 adapter 2e-5.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { InteractiveOrbitControls as OrbitControls } from '../demo/js/interactive_orbit_controls.js';
import { canonicalInteractiveCamera,initializeInteractiveCamera,selectInteractiveFocus,
  replaceInteractiveControls,FOCUS_RULE,interactiveIntrinsics,INTERACTIVE_ORIENTATION_RULE,interactiveReferencePose } from '../demo/js/common_4dgs_interactive_camera.js';
import { buildPopulationAlignedSemanticExpectedRecord } from '../demo/js/webgpu_population_aligned_semantic_comparison.js';
const near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b} (tolerance ${t})`);
const vector=(a,b,t)=>{assert.equal(a.length,b.length);a.forEach((x,i)=>near(x,b[i],t));};
const lens=interactiveIntrinsics({width:1280,height:720,fx:800,fy:800,cx:640,cy:360});
globalThis.window={devicePixelRatio:1}; // CPU host surface read by the real wheel handler.
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function cameraAt(p=[0,0,0],t=[0,0,2],up=[0,-1,0]) {
  const c=new PerspectiveCamera(lens.fov,lens.aspect,.01,5000);c.position.fromArray(p);c.up.fromArray(up);
  c.lookAt(new Vector3(...t));c.updateMatrixWorld(true);return c;
}
function population(points) {
  const N=points.length,r={N,xyz:new Float64Array(points.flat()),rotation:new Float64Array(N*4),rotation_r:new Float64Array(N*4),
    scale_xyz:new Float64Array(N*3).fill(1),scale_t:new Float64Array(N).fill(1),t:new Float64Array(N),opacity:new Float64Array(N),
    xyzDim:3,rotationDim:4,rotationRDim:4,scaleXYZDim:3,scaleTDim:1,tDim:1,opacityDim:1};
  for(let i=0;i<N;i++){r.rotation[i*4]=1;r.rotation_r[i*4]=1;}return r;
}
test('canonical positive-Z/down basis, independent covariance/Jacobian and half pixel',()=>{
  const P=[1,2,3],F=unit([1,2,3]),R=unit(cross(F,[0,1,0])),D=cross(F,R),T=P.map((x,i)=>x+F[i]*4);
  const c=cameraAt(P,T,[0,1,0]),actual=canonicalInteractiveCamera(c,new Vector3(...T),lens),p=actual.projectionValues;
  const rows=[R,D,F];
  vector(p.slice(12,24),rows.flatMap(r=>[...r,-dot(r,P)]),2e-5);
  vector(p.slice(8,12),[800,800,639.5,359.5]);
  for(const q of [[0,0,4],[1,0,4],[-1,0,4],[0,-1,4],[0,1,4],[0,0,-4]]){
    const world=P.map((x,i)=>x+R[i]*q[0]+D[i]*q[1]+F[i]*q[2]);
    const got=[0,1,2].map(r=>dot(p.slice(12+r*4,15+r*4),world)+p[15+r*4]);vector(got,q,2e-5);
  }
  const world=P.map((x,i)=>x+R[i]*.5+D[i]*.25+F[i]*4),raw=population([world]);raw.scale_xyz.set([1,2,3]);
  const out=buildPopulationAlignedSemanticExpectedRecord({raw,srcIndex:0,buildConfig:{timestamp:0,scalingModifier:1,sigmaScale:1},projectionParams:new Float32Array(p)});
  assert.equal(out.valid,true);
  const C=rows.map(a=>rows.map(b=>a.reduce((s,x,i)=>s+x*b[i]*[1,4,9][i],0)));
  assert.ok(Math.abs(C[0][2])>.01&&Math.abs(C[1][2])>.01);
  vector(out.stages.cameraSpaceCovariance.values,[C[0][0],C[0][1],C[0][2],C[1][1],C[1][2],C[2][2]],2e-5);
  const J=[[200,0,-25],[0,200,-12.5]],bilinear=(a,b)=>a.reduce((s,x,i)=>s+b.reduce((v,y,j)=>v+x*C[i][j]*y,0),0);
  vector(out.stages.projectionJacobian.values,J.flat(),2e-5);
  vector(out.stages.screenCovariance.values,[bilinear(J[0],J[0])+.3,bilinear(J[0],J[1]),bilinear(J[1],J[1])+.3],.05);
  vector(out.stages.projectedCenter.values,[739.5,409.5],2e-5);
  c.zoom=2;assert.throws(()=>canonicalInteractiveCamera(c,new Vector3(...T),lens),/perspective/);
});
test('focus lower median, temporal coupling, exclusion, corrupt and empty fail closed',()=>{
  const c=cameraAt(),p=canonicalInteractiveCamera(c,new Vector3(0,0,2),lens).projectionValues;
  for(const depths of [[8,2,4,100],[100,4,2,8]]){
    const r=population(depths.map(z=>[0,0,z]));assert.equal(selectInteractiveFocus(r,{start:0,count:4},0,p).median,4);
  }
  const r=population([[0,0,8],[0,0,2],[0,0,4],[0,0,100],[0,0,-1],[1e5,0,2],[0,0,1],[0,0,1]]);
  r.t[6]=100;r.opacity[7]=-1000;const focus=selectInteractiveFocus(r,{start:0,count:8},0,p);
  assert.deepEqual(focus,{rule:FOCUS_RULE,count:4,min:2,median:4,max:100});
  const coupling=population([[0,0,5]]);coupling.rotation.set([Math.SQRT1_2,Math.SQRT1_2,0,0]);
  coupling.scale_xyz.set([1,1,2]);coupling.scale_t[0]=4;
  // Analytic z/t rotation: Sigma_tt=(4+16)/2=10, Sigma_zt=(16-4)/2=6.
  near(selectInteractiveFocus(coupling,{start:0,count:1},1,p).median,5.6);
  r.xyz[0]=NaN;assert.throws(()=>selectInteractiveFocus(r,{start:0,count:8},0,p),/nonfinite/);
  assert.throws(()=>selectInteractiveFocus(population([[0,0,-1]]),{start:0,count:1},0,p),/focus-empty/);
  const initial=initializeInteractiveCamera(population([[8,0,0],[2,0,0],[4,0,0],[100,0,0]]),{start:0,count:4},0,
    {position:[0,0,0],forward:[1,0,0],up:[0,0,1]}, {width:1280,height:720,fx:800,fy:800,cx:640,cy:360});
  vector(initial.target,[4,0,0]);assert.ok(Object.isFrozen(initial.focus));
});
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
test('real OrbitControls CSS orbit/pan/dolly, distance dependence and reset preserves exact initial/listeners',()=>{
  let previousOrbit=null,previousPan=null;
  for(const d of [2,20]){
    const initial={...lens,position:[d,0,0],target:[0,0,0],up:[0,0,1],forward:[-1,0,0],orientationRule:INTERACTIVE_ORIENTATION_RULE,focus:{rule:FOCUS_RULE,median:d}};
    const c=cameraAt([0,0,0],initial.target),canvas=new Canvas();let changes=0;
    let controls=replaceInteractiveControls({camera:c,canvas,Controls:OrbitControls,initial,onChange:()=>changes++});
    const reset=()=>{controls=replaceInteractiveControls({camera:c,previous:controls,canvas,Controls:OrbitControls,initial,onChange:()=>changes++});};
    assert.equal(controls.enableDamping,false);canvas.drag(0,36,0);
    const angle=2*Math.PI*36/360;
    vector(c.position.toArray(),[d*Math.cos(angle),-d*Math.sin(angle),0]);
    if(previousOrbit)vector(c.position.toArray(),previousOrbit.map(x=>x*10));previousOrbit=c.position.toArray();
    reset();assert.equal(controls.enableDamping,false);canvas.drag(2,36,18);
    const shift=[0,-2*36*d*Math.tan(lens.fov*Math.PI/360)/360,2*18*d*Math.tan(lens.fov*Math.PI/360)/360];
    vector(c.position.toArray(),shift.map((x,i)=>x+initial.position[i]));vector(controls.target.toArray(),shift);
    if(previousPan)vector(c.position.toArray(),previousPan.map(x=>x*10));previousPan=c.position.toArray();
    canvas.emit('wheel',{deltaY:100});near(c.position.distanceTo(controls.target),d/Math.pow(.95,1));
    near(c.fov,lens.fov);near(c.zoom,1);
    reset();canvas.drag(0,36,10);const before=c.position.clone();controls.update();assert.equal(before.distanceTo(c.position),0);
    reset();for(let i=0;i<20;i++)controls.update();vector(c.position.toArray(),initial.position);vector(controls.target.toArray(),initial.target);
    assert.equal(canvas.events.get('wheel').size,1);assert.equal(canvas.events.get('pointerdown').size,1);
    assert.equal(canvas.events.get('pointermove').size,0);assert.ok(changes>0);
    controls.dispose();assert.equal(canvas.events.get('wheel').size,0);
  }
});

test('rectangle center clip: all four edges/corners, half-open upper bounds and existing near threshold',()=>{
  const p=canonicalInteractiveCamera(cameraAt(),new Vector3(0,0,2),lens).projectionValues;
  // Exact binary fixtures avoid manufacturing a tolerance at half-open boundaries.
  const points=[];const accepted=[];
  for(const px of [-.125,0,.125,1279.875,1280,1280.125])
    for(const py of [-.125,0,.125,719.875,720,720.125]){
      points.push([(px-639.5)*2/800,(py-359.5)*2/800,2]);
      accepted.push(px>=0&&px<1280&&py>=0&&py<720);
    }
  for(let i=0;i<points.length;i++){
    const raw=population([points[i]]);
    if(accepted[i])assert.equal(selectInteractiveFocus(raw,{start:0,count:1},0,p).count,1);
    else assert.throws(()=>selectInteractiveFocus(raw,{start:0,count:1},0,p),/focus-empty/);
  }
  for(const [z,valid] of [[-1,false],[0,false],[1e-6,false],[2e-6,true]]){
    const raw=population([[0,0,z]]);
    if(valid)assert.equal(selectInteractiveFocus(raw,{start:0,count:1},0,p).count,1);
    else assert.throws(()=>selectInteractiveFocus(raw,{start:0,count:1},0,p),/focus-empty/);
  }
});

test('product controls: exact idle, sub-EPS input, no inertia and invalid input are distinct',()=>{
  const initial={...lens,position:[20,0,0],target:[0,0,0],up:[0,0,1],forward:[-1,0,0],orientationRule:INTERACTIVE_ORIENTATION_RULE,focus:{rule:FOCUS_RULE,median:20}};
  const c=cameraAt(initial.position,initial.target),canvas=new Canvas(),errors=[];
  const controls=replaceInteractiveControls({camera:c,canvas,Controls:OrbitControls,initial,onChange:e=>{if(e)errors.push(e.message);}});
  const pose=()=>[...c.position.toArray(),...c.quaternion.toArray(),...controls.target.toArray()];
  const initialPose=pose();for(let i=0;i<32;i++)controls.update();assert.deepEqual(pose(),initialPose);
  let notifications=0;controls.addEventListener('change',()=>notifications++);
  canvas.drag(0,1e-7,0);
  const step=2*Math.PI*1e-7/360;
  near(c.position.y,-20*Math.sin(step),1e-13);
  assert.notDeepEqual(pose(),initialPose);assert.equal(notifications,0,'upstream EPS is not an input authority');
  controls.update();near(c.position.y,-20*Math.sin(step),1e-13);
  let changed=0,previous=pose();
  for(let i=0;i<1200;i++){controls.update();const next=pose();if(JSON.stringify(next)!==JSON.stringify(previous))changed++;previous=next;}
  assert.equal(changed,0,'operation-end policy has no residual inertia');
  const settled=pose();for(let i=0;i<32;i++)controls.update();assert.deepEqual(pose(),settled,'tail no-op is exact');
  c.position.x+=1;controls.target.x+=1;c.lookAt(controls.target);controls.update();const external=pose();
  assert.notDeepEqual(external,settled);controls.update();assert.deepEqual(pose(),external);
  c.quaternion.x+=.1;const invalid=pose();controls.update();assert.deepEqual(pose(),invalid);assert.equal(errors.at(-1),'interactive:controls-direction');
  c.quaternion.fromArray(external.slice(3,7));c.zoom=2;controls.update();assert.equal(errors.at(-1),'interactive:controls-input');
  c.zoom=1;c.up.x=1;controls.update();assert.equal(errors.at(-1),'interactive:controls-input');
  c.up.fromArray(initial.up);c.position.x=NaN;controls.update();assert.equal(errors.at(-1),'interactive:controls-input');
  controls.dispose();
});

// Numerical camera datum from orbit-axis-investigation1/cpu-inputs.json.
// This is a retained view04 pose, not a pose/axis returned by the implementation.
const retained={position:[114.93616485595703,19.800800323486328,-11.190728187561035],
  target:[43.84270595182389,19.800800323486328,1.3449674483349146],
  forward:[-.9848077514032421,0,.17364818679182892],
  screenUp:[.1736481867918287,0,.9848077514032423],
  distance:72.19019022020575,fov:22.895192527371208,aspect:1280/720,zoom:1};
const orbitInitial=()=>({...retained,up:[0,0,1],orientationRule:INTERACTIVE_ORIENTATION_RULE,
  focus:{rule:FOCUS_RULE,median:retained.distance}});
// Capture rig equation: independent of Three.js spherical/quaternion helpers.
function rig(target,d,a,e){
  const q=[d*Math.cos(e)*Math.cos(a),d*Math.cos(e)*Math.sin(a),d*Math.sin(e)];
  return {position:target.map((v,i)=>v+q[i]),forward:q.map(v=>-v/d),
    right:[-Math.sin(a),Math.cos(a),0],up:[-Math.sin(e)*Math.cos(a),-Math.sin(e)*Math.sin(a),Math.cos(e)]};
}
const e0=Math.atan2(-retained.forward[2],Math.hypot(...retained.forward.slice(0,2)));
function rigCheck(c,controls,T,d,a,e){
  const expected=rig(T,d,a,e),actual=canonicalInteractiveCamera(c,controls.target,retained);
  vector(actual.position,expected.position);vector(actual.target,T);near(actual.distance,d);
  vector(actual.forward,expected.forward);vector(actual.viewMatrix[0].slice(0,3),expected.right);
  vector(actual.viewMatrix[1].slice(0,3),expected.up);
  near((c.position.z-T[2])/d,Math.sin(e));near(c.fov,retained.fov);near(c.zoom,1);
}
test('capture rig oracle: nonzero elevation, both horizontal signs, vertical then horizontal, pan/dolly/reset',()=>{
  const details=[];
  for(const dx of [10,30,-30]){
    const initial=orbitInitial(),c=new PerspectiveCamera(),canvas=new Canvas();
    let controls=replaceInteractiveControls({camera:c,canvas,Controls:OrbitControls,initial});
    rigCheck(c,controls,retained.target,retained.distance,0,e0);
    const first=canonicalInteractiveCamera(c,controls.target,initial);
    vector(first.viewMatrix[1].slice(0,3),retained.screenUp);
    canvas.drag(0,dx,0);let a=-2*Math.PI*dx/360,e=e0;
    rigCheck(c,controls,retained.target,retained.distance,a,e);
    for(const dy of [18,-36]){
      canvas.drag(0,0,dy);e+=2*Math.PI*dy/360;
      rigCheck(c,controls,retained.target,retained.distance,a,e);
      canvas.drag(0,dx,0);a-=2*Math.PI*dx/360;
      rigCheck(c,controls,retained.target,retained.distance,a,e);
    }
    const basis=rig(retained.target,retained.distance,a,e),scale=2*retained.distance*Math.tan(retained.fov*Math.PI/360)/360;
    const T=retained.target.map((v,i)=>v+scale*(-12*basis.right[i]+7*basis.up[i]));
    canvas.drag(2,12,7);rigCheck(c,controls,T,retained.distance,a,e);
    canvas.emit('wheel',{deltaY:100});const distance=retained.distance/.95;
    rigCheck(c,controls,T,distance,a,e);
    canvas.drag(0,dx,0);a-=2*Math.PI*dx/360;rigCheck(c,controls,T,distance,a,e);
    controls=replaceInteractiveControls({camera:c,previous:controls,canvas,Controls:OrbitControls,initial});
    rigCheck(c,controls,retained.target,retained.distance,0,e0);
    assert.deepEqual(canonicalInteractiveCamera(c,controls.target,initial).projectionValues,first.projectionValues);
    details.push({dx,dyCases:[18,-36],expectedInitialElevation:e0,resetProjectionExact:true});controls.dispose();
  }
  console.log(JSON.stringify({captureRigCases:details,gpuExecuted:false}));
});
test('same nonzero-elevation oracle rejects old X and initial-screen-up fixed axes',()=>{
  const results=[];
  for(const [name,axis] of [['old-X',[1,0,0]],['initial-screen-up',retained.screenUp]]){
    const c=new PerspectiveCamera(retained.fov,retained.aspect,.01,5000),canvas=new Canvas();
    c.position.fromArray(retained.position);c.up.fromArray(axis);c.lookAt(new Vector3(...retained.target));
    // Negative control bypasses the new profile only to exercise old geometry.
    const controls=new OrbitControls(c,canvas);controls.target.fromArray(retained.target);controls.enableDamping=false;controls.update();
    canvas.drag(0,30,0);
    const expected=rig(retained.target,retained.distance,-2*Math.PI*30/360,e0);
    const error=c.position.distanceTo(new Vector3(...expected.position));
    const heightError=(c.position.z-retained.target[2])/retained.distance-Math.sin(e0);
    assert.ok(error>1e-3&&Math.abs(heightError)>1e-3);
    assert.throws(()=>rigCheck(c,controls,retained.target,retained.distance,-2*Math.PI*30/360,e0));
    results.push({axis:name,positionError:error,normalizedHeightError:heightError,oracleRejected:true});controls.dispose();
  }
  console.log(JSON.stringify({negativeAxisControls:results,gpuExecuted:false}));
});
test('old provisional focus input retained; new initialization checks rule, basis and pole without fallback',()=>{
  const ref={position:retained.position,forward:retained.forward,up:retained.screenUp};
  const raw=population([20,40,60,80].map(d=>ref.position.map((v,i)=>v+d*ref.forward[i])));
  const intrinsics={width:1280,height:720,fx:16000/9,fy:16000/9,cx:640,cy:360};
  const l=interactiveIntrinsics(intrinsics),p=interactiveReferencePose(ref),old=new PerspectiveCamera(l.fov,l.aspect,.01,5000);
  old.position.fromArray(p.position);old.up.fromArray(p.up);const oldTarget=new Vector3(...p.position.map((v,i)=>v+p.forward[i]));old.lookAt(oldTarget);
  const oldCamera=canonicalInteractiveCamera(old,oldTarget,l),expectedFocus=selectInteractiveFocus(raw,{start:0,count:4},0,oldCamera.projectionValues);
  const initial=initializeInteractiveCamera(raw,{start:0,count:4},0,ref,intrinsics);
  assert.deepEqual(initial.focus,expectedFocus);vector(initial.target,ref.position.map((v,i)=>v+expectedFocus.median*ref.forward[i]));
  assert.deepEqual(initial.up,[0,0,1]);assert.equal(initial.orientationRule,INTERACTIVE_ORIENTATION_RULE);assert.ok(Object.isFrozen(initial));
  const c=new PerspectiveCamera(),canvas=new Canvas();
  const controls=replaceInteractiveControls({camera:c,canvas,Controls:OrbitControls,initial});
  const actual=canonicalInteractiveCamera(c,controls.target,initial);
  vector(actual.viewMatrix.flat(),oldCamera.viewMatrix.flat());vector(actual.projectionValues,oldCamera.projectionValues,2e-5);
  vector(actual.viewMatrix[1].slice(0,3),retained.screenUp);controls.dispose();
  for(const mutate of [x=>delete x.orientationRule,x=>x.orientationRule='unknown',x=>x.up=[1,0,0],
    x=>x.position[0]=NaN,x=>x.target=[...x.position],x=>{x.position=[0,0,1];x.target=[0,0,0];}]){
    const bad=structuredClone(initial);mutate(bad);
    assert.throws(()=>replaceInteractiveControls({camera:new PerspectiveCamera(),canvas:new Canvas(),Controls:OrbitControls,initial:bad}));
  }
  assert.throws(()=>initializeInteractiveCamera(raw,{start:0,count:4},0,{...ref,up:[0,1,0]},intrinsics),/initial-screen-basis/);
  // Existing Spherical.makeSafe remains in force after extreme vertical input.
  for(const sign of [-1,1]){
    const init=orbitInitial(),cam=new PerspectiveCamera(),surface=new Canvas();
    const ctrl=replaceInteractiveControls({camera:cam,canvas:surface,Controls:OrbitControls,initial:init});
    surface.drag(0,0,sign*360);
    const e=sign*(Math.PI/2-1e-6);
    for(const dx of [0,10]){
      if(dx)surface.drag(0,dx,0);
      const expected=rig(retained.target,retained.distance,-2*Math.PI*dx/360,e);
      // At a polar clamp compare world offset/distance, not ill-conditioned angles.
      vector(cam.position.toArray().map((v,i)=>(v-retained.target[i])/retained.distance),
        expected.position.map((v,i)=>(v-retained.target[i])/retained.distance));
      near(cam.position.distanceTo(ctrl.target),retained.distance);vector(ctrl.target.toArray(),retained.target);
    }
    ctrl.dispose();
  }
});

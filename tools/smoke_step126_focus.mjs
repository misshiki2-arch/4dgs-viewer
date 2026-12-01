import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PerspectiveCamera,Vector3} from 'three';
import {selectFullInteractiveFocus,canonicalInteractiveCamera,interactiveIntrinsics,FOCUS_RULE} from '../demo/js/common_4dgs_interactive_camera.js';
import {InteractiveSuperseded} from '../demo/js/common_4dgs_interactive_operations.js';
const lens=interactiveIntrinsics({width:1280,height:720,fx:800,fy:800,cx:640,cy:360});
const camera=new PerspectiveCamera(lens.fov,lens.aspect,.01,5000);
camera.up.set(0,-1,0);camera.lookAt(new Vector3(0,0,1));
const projection=canonicalInteractiveCamera(camera,new Vector3(0,0,1),lens).projectionValues;
function population(depths){
 const N=depths.length,r={N,xyz:new Float64Array(depths.flatMap(z=>[0,0,z])),
  rotation:new Float64Array(N*4),rotation_r:new Float64Array(N*4),
  scale_xyz:new Float64Array(N*3).fill(1),scale_t:new Float64Array(N).fill(1),
  t:new Float64Array(N),opacity:new Float64Array(N)};
 for(let i=0;i<N;i++)r.rotation[4*i]=r.rotation_r[4*i]=1;
 return r;
}
test('full focus: all rows, tail, independent lower median, bounded storage and yields',async()=>{
 const raw=population([8,2,4,100,-1,1,1]);raw.t[5]=100;raw.opacity[6]=-1000;
 let yields=0;
 const out=await selectFullInteractiveFocus(raw,{start:0,count:7},0,projection,
  {batchSize:3,yieldControl:async()=>{yields++;}});
 assert.deepEqual(out.focus,{rule:FOCUS_RULE,count:4,min:2,median:4,max:100});
 assert.equal(yields,2);assert.equal(out.measurement.evaluatedRows,7);
 assert.equal(out.measurement.depthCapacityBytes,56);assert.equal(out.measurement.retainedRowCount,1);
});
test('full focus: independently known z/t coupled conditional mean',async()=>{
 const raw=population([5]);raw.rotation.set([Math.SQRT1_2,Math.SQRT1_2,0,0]);
 raw.scale_xyz.set([1,1,2]);raw.scale_t[0]=4;
 const out=await selectFullInteractiveFocus(raw,{start:0,count:1},1,projection);
 // Sigma_zt=6, Sigma_tt=10, delta=1 -> mean_z=5.6.
 assert.ok(Math.abs(out.focus.median-5.6)<1e-12);
});
test('full focus: cancelled load cannot return a pivot; invalid/empty inputs fail closed',async()=>{
 const raw=population([1,2,3,4]);let current=true;
 await assert.rejects(selectFullInteractiveFocus(raw,{start:0,count:4},0,projection,
  {batchSize:2,isCurrent:()=>current,yieldControl:async()=>{current=false;}}),InteractiveSuperseded);
 raw.xyz[0]=NaN;
 await assert.rejects(selectFullInteractiveFocus(raw,{start:0,count:4},0,projection),/focus-nonfinite/);
 await assert.rejects(selectFullInteractiveFocus(population([-1]),{start:0,count:1},0,projection),/focus-empty/);
});
test('focus clock exception/nonfinite/reversed/absent observations do not change pivot or primary failures',async()=>{
 const raw=population([8,2,4,100]);const expected={rule:FOCUS_RULE,count:4,min:2,median:4,max:100};
 for(const mode of ['throw-start','throw-end','nan','infinity','negative','reverse']){
  let calls=0;const now=()=>{calls++;if(mode==='throw-start'||mode==='throw-end'&&calls===2)throw Error('focus-clock');
   return mode==='nan'?NaN:mode==='infinity'?Infinity:mode==='negative'?-1:mode==='reverse'?10-calls:calls;};
  const result=await selectFullInteractiveFocus(raw,{start:0,count:4},0,projection,{now});
  assert.deepEqual(result.focus,expected);assert.equal(result.measurement.elapsedMs,null);assert.ok(result.measurement.observationFailure);
  await assert.rejects(selectFullInteractiveFocus(population([-1]),{start:0,count:1},0,projection,{now}),/focus-empty/);
 }
 let calls=0;const valid=await selectFullInteractiveFocus(raw,{start:0,count:4},0,projection,{now:()=>10+calls++});
 assert.equal(valid.measurement.durationMs,1);assert.equal(valid.measurement.observationFailure,null);
});

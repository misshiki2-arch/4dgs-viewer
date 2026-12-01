// Analytic 4D covariance oracle and actual packed-uniform chunk observation.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {root,load,adopted,copy} from './step123_interactive_fixture.mjs';
import {bundleFixture} from './step21_adopted_bundle_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
const state=await load(root+'/webgpu_4d_state_evaluator.js'),work=await load(root+'/webgpu_production_workset_owner.js');
const full=await load(root+'/common_4dgs_full_scene.js'),parser=await load(root+'/splat4d_parser_v2.js');
const math=await load(root+'/cuda_4d_state.js'),latency=await load(root+'/common_4dgs_full_manual_latency.js');
const e={status:'running',gpuExecuted:false,checks:[]},out=process.argv[2];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} differs from ${b}`);
try {
 // R in the yz/time plane gives independent Sigma_zt=6, Sigma_tt=10,
 // Sigma_zz=10; the Schur complement is 10-36/10=6.4.
 for(const time of [0,16.6,33]){
  const effective=Math.fround(time),dt=effective-.25;
  const r=math.computeCudaConditionalGaussianState4D({position:[1,2,5],opacity:.6,scaleXYZ:[1,1,2],scaleT:4,
   rotation:[Math.SQRT1_2,Math.SQRT1_2,0,0],rotationR:[1,0,0,0],timestamp:effective,tCenter:.25,prefilterVar:0});
  [1,2,5+.6*dt].forEach((x,i)=>near(r.pos[i],x));
  [[1,0,0],[0,1,0],[0,0,6.4]].forEach((row,i)=>row.forEach((x,j)=>near(r.cov3[i][j],x)));
  near(r.opacity,.6*Math.exp(-dt*dt/20));
 }
 e.checks.push('independent SPD conditional mean/covariance/time opacity at 0/16.6/33');
 const f=bundleFixture(()=>{},129),raw=await adopted.loadVerifiedAdoptedBundle({...f,parseArrayBuffer:parser.parseSplat4DV2});
 const t=transport();instrumentFullTransport(t);t.gpu.limits.maxStorageBufferBindingSize=16384;
 const plan=full.fullScenePlan(129,t.gpu.limits),projection=new Float32Array(44);projection[0]=1;projection[1]=1280;projection[2]=720;
 for(const time of [0,16.6,33]){
  const counts=[];
  for(let ordinal=0;ordinal<plan.chunkCount;ordinal++){
   const range=full.fullChunkRange(plan,ordinal),w=work.selectActiveProductionResidentWorkset({raw,device:t.gpu,
    productionResidentSelectionRequest:{mode:'range',rangeStart:range.start,rangeCount:range.count},cache:false});
   const before=t.buffers.length;
   await state.buildWebGpu4DStatePositionsForCandidates({device:t.gpu,raw,candidateIndices:w.candidateIndices,rawXyzOpacity:w.rawXyzOpacity,
    buildConfig:{timestamp:time,useSH:false},projectionParams:projection,readbackPolicy:'none',keepGpuResources:true,
    sourceWorksetResourceIdentity:w.contract.resourceIdentity,sourceWorkset:w});
   const u=t.buffers.slice(before).filter(b=>b.d.size===16&&b.d.usage===2);assert.equal(u.length,1);
   const view=new DataView(u[0].data);assert.equal(view.getUint32(0,true),range.count);
   assert.equal(view.getFloat32(4,true),Math.fround(time));counts.push(range.count);
   assert.deepEqual(Array.from(w.candidateIndices),Array.from({length:range.count},(_,i)=>range.start+i));
  }
  assert.deepEqual(counts,[64,64,1]);
 }
 e.checks.push('actual uniform f32 time identical across 64/64/1 chunks and every source row');
 const sample=JSON.parse(await readFile(process.argv[3],'utf8'));latency.verifyFullManualLatency(sample);
 for(const mutate of [x=>x.schema='interactive-latency-v2',x=>x.marks.presentedAtMs=-1,
  x=>x.spans.allChunksHost=null,x=>x.spans.globalLayoutHost.startMs=x.spans.allChunksHost.startMs-1,
  x=>x.inputIdentity=null,x=>x.productionGeneration=0]){
  const bad=copy(sample);mutate(bad);assert.throws(()=>latency.verifyFullManualLatency(bad));
 }
 e.checks.push('new multi-chunk timing schema rejects missing/overlap/negative/old-schema/missing binding');
 // A measurement exception must remain observation-only, never abort production.
 const l=latency.createFullManualLatency({sequence:1,committedAtMs:0},{requestIdentity:'clock-fault'},()=>{throw Error('injected-clock-failure');});
 assert.doesNotThrow(()=>l.mark('nativeEnteredAtMs'));
 assert.match(l.snapshot().observationFailure,/clock/);assert.equal(l.snapshot().marks.nativeEnteredAtMs,null);
 for(const thrown of [null,undefined,'clock-string']){
  const observer=latency.createFullManualLatency({sequence:1,committedAtMs:0},{requestIdentity:'x',requestIssuedAtMs:0,frameStartedAtMs:0},()=>{throw thrown;});
  assert.doesNotThrow(()=>observer.mark('nativeEnteredAtMs'));assert.ok(observer.snapshot().observationFailure);
 }
 for(const invalid of [NaN,Infinity,-1,undefined]){
  const observer=latency.createFullManualLatency({sequence:1,committedAtMs:0},{requestIdentity:'x',requestIssuedAtMs:0,frameStartedAtMs:0},()=>invalid);
  assert.doesNotThrow(()=>{observer.mark('nativeEnteredAtMs');observer.start('allChunksHost');observer.end('allChunksHost');});
  const done=observer.finish({sequence:1,status:'completed',settledAtMs:2});assert.equal(done.status,'invalid');
  assert.equal(done.marks.nativeEnteredAtMs,null);assert.ok(done.observationFailure);
 }
 const explicit=latency.createFullManualLatency({sequence:1,committedAtMs:0},{requestIdentity:'x',requestIssuedAtMs:0,frameStartedAtMs:0},()=>{throw Error('unused');});
 const explicitBad=latency.createFullManualLatency({sequence:1,committedAtMs:0},{requestIdentity:'x',requestIssuedAtMs:0,frameStartedAtMs:0});
 explicitBad.mark('nativeEnteredAtMs',NaN);assert.equal(explicitBad.snapshot().marks.nativeEnteredAtMs,null);assert.ok(explicitBad.snapshot().observationFailure);
 explicit.mark('nativeEnteredAtMs',1);assert.equal(explicit.snapshot().marks.nativeEnteredAtMs,1);assert.equal(explicit.snapshot().observationFailure,null);
 const primary=l.finish(null,Error('real-render-failure'));assert.equal(primary.renderFailure,'real-render-failure');
 e.checks.push('clock exception/nonfinite/explicit timestamps and primary failure are observation-only');e.status='pass';
}catch(error){e.status='failed';e.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out,JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

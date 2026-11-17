// Real intake, evaluator/host pipeline, terminal and save admission. WebGPU
// transport is CPU modeled; this is not a shader or physical display test.
import assert from 'node:assert/strict';
import {writeFile,mkdir,readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {root,load,context,adopted} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport as instrument} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
import {bundleFixture} from './step21_adopted_bundle_fixture.mjs';
const out=process.argv[2];assert.ok(out);
const evidence={status:'running',gpuExecuted:false,shaderExecuted:false,checks:[]};
const full=await load(root+'/common_4dgs_full_scene.js'), owner=await load(root+'/webgpu_full_tile_input.js');
const state=await load(root+'/webgpu_4d_state_evaluator.js'),work=await load(root+'/webgpu_production_workset_owner.js');
const tile=await load(root+'/webgpu_production_tile_input.js'),normal=await load(root+'/common_4dgs_normal_on.js');
const capture=await load(root+'/common_4dgs_full_capture.js'),native=await load(root+'/webgpu_production_frame_data_path.js');
const parser=await load(root+'/splat4d_parser_v2.js'),file=await load(root+'/viewer_file_io.js');
const pol=await load(root+'/common_4dgs_compositing_policy.js'),admissionApi=await load(root+'/viewer_capture_admission.js');
const comp=await load(root+'/webgpu_tile_list_compositor.js');
const projectionApi=await load(root+'/common_4dgs_projection_contracts.js');

try {
 const t=transport();instrument(t);
 for(const n of [1,32,33,64,65,129,3248901]){
  const plan=full.fullScenePlan(n,t.gpu.limits),ranges=Array.from({length:plan.chunkCount},(_,i)=>full.fullChunkRange(plan,i));
  assert.equal(ranges.reduce((s,r)=>s+r.count,0),n);assert.equal(ranges[0].start,0);assert.equal(ranges.at(-1).end,n);
  for(let i=1;i<ranges.length;i++)assert.equal(ranges[i-1].end,ranges[i].start);
  for(const row of [0,Math.min(n-1,Math.floor(plan.width/3)),n-1])for(let k=0;k<3;k++){
   const linear=3*row+k;assert.equal(Math.floor(linear/plan.width)*plan.width+linear%plan.width,linear);
   assert.ok(Math.floor(linear/plan.width)<plan.height);
  }
 }
 assert.throws(()=>full.fullScenePlan(3,{}),/missing-limit/);
 assert.throws(()=>full.fullScenePlan(3248901,{...t.gpu.limits,maxTextureDimension2D:8}),/capacity/);
 for(const words of [[128,0,1,0],[129,1,0,0],[129,0,0,1]])assert.throws(()=>full.requireFullCoverage(words,{recordCount:129}),/coverage/);
 evidence.checks.push('N/Q/tail/texture-row/limits/coverage-negative');
 // Actual evaluator owns the same-size interval proof, not a test-issued tag.
 const f=bundleFixture(()=>{},129);
 const raw=await adopted.loadVerifiedAdoptedBundle({...f,parseArrayBuffer:parser.parseSplat4DV2});t.gpu.limits.maxStorageBufferBindingSize=16384;
 const destination=owner.createFullTileInput(t.gpu,raw),scopes=[];
 const projection=new Float32Array(44);projection[0]=1;projection[1]=1280;projection[2]=720;
 for(let i=0;i<2;i++){
  const range=full.fullChunkRange(destination.plan,i),w=work.selectActiveProductionResidentWorkset({raw,device:t.gpu,
   productionResidentSelectionRequest:{mode:'range',rangeStart:range.start,rangeCount:range.count},cache:false});
  assert.deepEqual(Array.from(w.candidateIndices),Array.from({length:range.count},(_,k)=>range.start+k));
  const packed=[];for(let row=range.start;row<range.end;row++)packed.push(...raw.xyz.slice(3*row,3*row+3),raw.opacity[row]);
  assert.deepEqual(Array.from(w.rawXyzOpacity),packed,'independent raw slice packing');
  const s=await state.buildWebGpu4DStatePositionsForCandidates({device:t.gpu,raw,candidateIndices:w.candidateIndices,
   rawXyzOpacity:w.rawXyzOpacity,buildConfig:{timestamp:.5,useSH:false},projectionParams:projection,
   readbackPolicy:'none',keepGpuResources:true,sourceWorksetResourceIdentity:w.contract.resourceIdentity,sourceWorkset:w});
  assert.ok(s.gpuResources,JSON.stringify(s.candidateAttributeInputLayout?.blockedReasons));scopes.push({w,s});
 }
 const before=t.counts().dispatches;
 await assert.rejects(()=>tile.buildNativeWebGpuProductionTileInput({device:t.gpu,raw,workset:scopes[0].w,
  stateGpuResources:scopes[1].s.gpuResources,projectionParams:projection,fullDestination:destination}),/state-workset-binding/);
 assert.equal(t.counts().dispatches,before);
 assert.throws(()=>owner.sealFullTileInput(destination),/incomplete/);
 for(const x of scopes)await tile.buildNativeWebGpuProductionTileInput({device:t.gpu,raw,workset:x.w,
  stateGpuResources:x.s.gpuResources,projectionParams:projection,fullDestination:destination});
 assert.throws(()=>owner.sealFullTileInput(destination),/incomplete/); // final one-row tail still absent
 evidence.checks.push('actual-evaluator-equal-length-swap-rejected-before-write','unfinished-tail-rejected');
 const tail=full.fullChunkRange(destination.plan,2),tw=work.selectActiveProductionResidentWorkset({raw,device:t.gpu,
  productionResidentSelectionRequest:{mode:'range',rangeStart:tail.start,rangeCount:tail.count},cache:false});
 const ts=await state.buildWebGpu4DStatePositionsForCandidates({device:t.gpu,raw,candidateIndices:tw.candidateIndices,
  rawXyzOpacity:tw.rawXyzOpacity,buildConfig:{timestamp:.5,useSH:false},projectionParams:projection,
  readbackPolicy:'none',keepGpuResources:true,sourceWorksetResourceIdentity:tw.contract.resourceIdentity,sourceWorkset:tw});
 await tile.buildNativeWebGpuProductionTileInput({device:t.gpu,raw,workset:tw,stateGpuResources:ts.gpuResources,
  projectionParams:projection,fullDestination:destination});owner.sealFullTileInput(destination);
 const coverage=new Uint32Array(destination.coverageBuffer.data);
 assert.equal(coverage[destination.plan.coverageWords],129);
 for(let row=0;row<129;row++)assert.ok(coverage[row>>>5]&(1<<(row%32)));
 assert.equal(coverage[4],1,'tail padding stays unset');evidence.checks.push('independent-raw-packing-and-129-row-tail-completion');
 for(const r of [...t.buffers,...t.textures])if(!r.destroyCount)r.destroy();
 // Verified loader -> full profile -> real native host -> terminal -> capture
 // admission -> retained texture. Zero-reference output is explicitly modeled.
 let modelRaw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,
  onSceneLoaded:r=>{modelRaw=r;},scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(full.FULL_PROFILE);
 assert.equal(normal.isFullAdoptedScene(modelRaw),true);
 const a=adopted.adoptedFrameArguments(modelRaw),d=adopted.adoptedDeterministicState(modelRaw);
 const input={...a,raw:modelRaw,backgroundGray:0,buildConfig:{...a.buildConfig,useRot4d:true,useNativeRot4d:true,useNativeMarginal:true}};
 const sourceDelivery={};
 for(const name of (await readdir(root)).filter(n=>n.endsWith('.js')).sort()){
  const bytes=await readFile(root+'/'+name);sourceDelivery['/js/'+name]={size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 const c=adopted.getAdoptedBundleContext(modelRaw);
 const expected={schema:'full-frame-expected-v1',executionKind:'cpu-transport',sourceDelivery,
  fixed:{asset:c.external,selection:c.selection,frame:c.frame,rows:modelRaw.N,config:input.buildConfig,
    projection:Array.from(projectionApi.buildWebGpuProjectionContract({camera:{},screenSpaceCamera:a.screenSpaceCamera,
      renderW:1280,renderH:720,sx:1,sy:1}).data)},comparison:full.FULL_COMPARISON};
 for(const failure of ['none','missing','duplicate','stale','overflow','device-loss','mid-chunk']){
  const tt=transport({references:1}),instrumented=instrument(tt,{omitCoverage:failure==='missing',duplicate:failure==='duplicate',overflow:failure==='overflow'});
  installPngDom(tt.hooks);
  if(failure==='device-loss')tt.lost.resolve({reason:'CPU injected loss'});
  if(failure==='mid-chunk')tt.hooks.queue=()=>{throw Error('CPU injected queue failure');};
  let current=failure!=='stale';const id='cpu-full-'+failure,frame={requestIdentity:id};
  const admission=admissionApi.createCaptureAdmission();admission.scheduled(frame,modelRaw,io.getLoadGeneration());
  const token=normal.normalViewerScope(modelRaw,input.buildConfig,tt.canvas,0);
  const policy=pol.resolveCompositingPolicy({normalScope:token,adoptedBundle:adopted.getAdoptedBundleContext(modelRaw),requestIdentity:id});
  admission.prepared(frame,policy,modelRaw,io.getLoadGeneration());
  const go=()=>native.runNativeWebGpuProductionFrameDataPath({...input,camera:{},viewerCanvasState:{provided:true,
   canvas:tt.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
   webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>current,schedulerFrameState:frame},metadata:{deterministicState:d}});
  if(failure!=='none'){
   await assert.rejects(go);assert.equal(tt.counts().draws,0);admission.failed(frame);
   evidence.checks.push('no-promotion-'+failure);continue;
  }
  const result=await go(),snapshot=result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract;
  capture.verifyFullSnapshot(snapshot,adopted.getAdoptedBundleContext(modelRaw));
  assert.equal(tt.counts().copies,0,'no pixel observation during normal production');assert.equal(tt.counts().draws,1);
  const firstMapEvent=instrumented.maps[0];assert.ok(firstMapEvent);
  const entries=instrumented.trace.map(v=>v.entry);
  assert.ok(entries.indexOf('validateCoverage')>entries.indexOf('finalizePlan'));
  assert.ok(entries.indexOf('validateCoverage')<entries.indexOf('buildCompositorDispatches'));
  admission.completed(frame,result,modelRaw,io.getLoadGeneration());
  const allowed=admission.admit({raw:modelRaw,loadGeneration:io.getLoadGeneration(),token,snapshot});
  const downloads=[];
  Object.assign(context,{raw:modelRaw,fullCaptureRecord:capture.fullCaptureRecord,isFullAdoptedScene:normal.isFullAdoptedScene,
   isNormalAdoptedScene:normal.isNormalAdoptedScene,isInteractiveAdoptedScene:()=>false,
   observeInteractiveCamera:()=>{},interactiveSession:null,currentNormalScope:()=>token,captureAdmission:admission,fileIO:io,
   getAdoptedBundleContext:adopted.getAdoptedBundleContext,latestRenderResult:result,
   latestViewerConnectedSchedulerRuntimeState:{schedulerFrameState:frame},canvas:tt.canvas,
   COMPOSITING_MATH_VERSION:'cuda-aligned-composite-v1',sanitizeSnapshotFileName:x=>x,
   buildDeterministicStateSummary:()=>d,buildRenderResultInspectionSummary:()=>({}),buildCanvasSizeSummary:()=>({}),
   captureCachedWebGpuTileCompositorOutputPng:comp.captureCachedWebGpuTileCompositorOutputPng,
   downloadBlob:(blob,name)=>downloads.push({blob,name})});
  const app=await readFile(root+'/viewer_app_gpu.js','utf8');
  vm.runInContext(app.slice(app.indexOf('async function saveCurrentCanvasPng('),app.indexOf('async function renderCurrentFrame(')),context);
  await assert.rejects(context.saveCurrentCanvasPng({renderBeforeCapture:true}),/observer-only/);
  const pre=tt.counts(),png=await context.saveCurrentCanvasPng({download:false});
  allowed.assertCurrent(modelRaw,io.getLoadGeneration());
  const record=png.fullRecord;assert.ok(record);
  const saved=out+'.saved';await mkdir(saved);
  await writeFile(saved+'/capture.png',Buffer.from(await png.blob.arrayBuffer()),{flag:'wx'});
  const envelope=capture.bindFullCaptureRecord(record,expected,sourceDelivery);
  assert.throws(()=>capture.bindFullCaptureRecord(record,expected,{}),/saved-authority/);
  await writeFile(saved+'/record.json',JSON.stringify(envelope,null,2)+'\n',{flag:'wx'});
  await writeFile(saved+'/expected.json',JSON.stringify(expected,null,2)+'\n',{flag:'wx'});
  assert.equal(tt.counts().dispatches,pre.dispatches);assert.equal(tt.counts().draws,pre.draws);
  assert.equal(tt.counts().copies,pre.copies+1);
  tt.hooks.encode=()=>admission.scheduled({requestIdentity:id+'-during-encode'},modelRaw,io.getLoadGeneration());
  await assert.rejects(context.saveCurrentCanvasPng(),/changed-during-capture/);
  assert.equal(downloads.length,0,'encode-time invalidation must precede download');tt.hooks.encode=null;
  const newer={requestIdentity:id+'-new'};admission.scheduled(newer,modelRaw,io.getLoadGeneration());
  assert.throws(()=>allowed.assertCurrent(modelRaw,io.getLoadGeneration()),/changed-during/);
  assert.throws(()=>admission.admit({raw:modelRaw,loadGeneration:io.getLoadGeneration(),token,snapshot}),/not-presented/);
  evidence.checks.push('verified-normal-intake-to-terminal-to-actual-app-save','render-before-capture-rejected',
    'encode-invalidation-prevents-download','new-request-rejects-old-capture');
  evidence.transportRecord=record;evidence.trace=entries;
 }
 evidence.status='pass';
} catch(error){evidence.status='failed';evidence.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:evidence.status,checks:evidence.checks,failure:evidence.failure}));

// Actual full-profile host/owner/presentation/app-save graph. Only GPU transport
// and DOM are CPU models; allocation, queue and scopes are independently observed.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile} from 'node:fs/promises';
import {root,load,context,adopted} from './step123_interactive_fixture.mjs';
import {transport,deferred} from './step123_gpu_transport_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
const out=process.argv[2];assert.ok(out);
const evidence={status:'running',gpuExecuted:false,shaderExecuted:false,cases:[]};
const full=await load(root+'/common_4dgs_full_scene.js');
const normal=await load(root+'/common_4dgs_normal_on.js');
const parser=await load(root+'/splat4d_parser_v2.js');
const file=await load(root+'/viewer_file_io.js');
const native=await load(root+'/webgpu_production_frame_data_path.js');
const admissionApi=await load(root+'/viewer_capture_admission.js');
const pol=await load(root+'/common_4dgs_compositing_policy.js');
const capture=await load(root+'/common_4dgs_full_capture.js');
const comp=await load(root+'/webgpu_tile_list_compositor.js');
const layout=await load(root+'/webgpu_gpu_owned_tile_list_layout.js');
const app=await readFile(root+'/viewer_app_gpu.js','utf8');
vm.runInContext(app.slice(app.indexOf('async function saveCurrentCanvasPng('),app.indexOf('async function renderCurrentFrame(')),context);

function observe(t) {
 const records=[],violations=[],stack=[],commandResources=new WeakMap(),commandCoverage=new WeakMap();
 const coverageResources=new Set(),coverageUses=[];let coverageHook=null,serial=0,completed=0,lost=false;
 let fault=null,triggered=false,allocation=0,active=false,primaryError=null;
 const primary=()=>{primaryError=Error('primary:'+fault.name);return primaryError;};
 const signal=deferred();
 const matches=d=>fault&&(fault.label?d.label===fault.label:allocation===fault.allocation);
 const inject=d=>{
  if(!active)return false;allocation++;
  if(triggered||!matches(d))return false;
  triggered=true;signal.resolve();fault.onTrigger?.();return true;
 };
 const register=r=>{const record={resource:r,used:0,created:records.length,active,retirements:[]};records.push(record);
  const destroy=r.destroy.bind(r);r.destroy=()=>{
   if(r.destroyCount)violations.push('double destroy');
   if(record.used>completed&&!lost)violations.push('early destroy');
   record.retirements.push({lastSubmission:record.used,completed,lost});
   destroy();
  };return r;};
 for(const method of ['createBuffer','createTexture']){
  const create=t.gpu[method].bind(t.gpu);t.gpu[method]=d=>{
   const hit=inject(d);
   if(hit&&fault.kind==='sync')throw primary();
   const r=register(create(d));
   if(hit&&fault.kind==='map')r.getMappedRange=()=>{throw primary();};
   if(hit)for(const type of fault.gpuTypes??(['validation','out-of-memory'].includes(fault.kind)?[fault.kind]:[])){
    const scope=[...stack].reverse().find(s=>s.filter===type);assert.ok(scope,'allocation is inside error scope');
    // GPUError need not have Error.name. Identical text deliberately carries no
    // type/cause clue: classification must come from the real scope contract.
    scope.error=Object.freeze({message:'same GPU failure'});
    assert.equal('name' in scope.error,false);
   }
   return r;
  };
 }
 t.gpu.pushErrorScope=filter=>{stack.push({filter,error:null});};
 t.gpu.popErrorScope=async()=>{
  assert.ok(stack.length,'balanced scope stack');const scope=stack.pop();
  if(triggered&&fault?.secondaryPop){fault.secondaryPop=false;throw Error('secondary-pop');}
  return scope.error;
 };
 const encoder=t.gpu.createCommandEncoder.bind(t.gpu);
 t.gpu.createCommandEncoder=(...args)=>{
  const e=encoder(...args),used=new Set(),coverage=[],add=r=>{if(r)used.add(r);};
  for(const method of ['beginComputePass','beginRenderPass']){
   const begin=e[method].bind(e);e[method]=(...a)=>{
    const p=begin(...a),set=p.setBindGroup.bind(p),setPipeline=p.setPipeline.bind(p);let pipeline,group;
    p.setPipeline=v=>{pipeline=v;return setPipeline(v);};
    p.setBindGroup=(index,g,...rest)=>{group=g;for(const x of g.entries??[]){add(x.resource?.buffer);add(x.resource?.texture);}return set(index,g,...rest);};
    if(p.dispatchWorkgroups){const dispatch=p.dispatchWorkgroups.bind(p);p.dispatchWorkgroups=(...a)=>{
     if(pipeline.compute.entryPoint==='validateCoverage'){
      const resource=group.entries.find(e=>e.binding===0).resource.buffer;
      coverageResources.add(resource);coverage.push({kind:'gate',resource});
     }
     return dispatch(...a);
    };}
    if(p.dispatchWorkgroupsIndirect){const dispatch=p.dispatchWorkgroupsIndirect.bind(p);p.dispatchWorkgroupsIndirect=(b,...a)=>{add(b);return dispatch(b,...a);};}
    return p;
   };
  }
  for(const method of ['copyBufferToBuffer','clearBuffer','copyTextureToBuffer']){
   const f=e[method].bind(e);e[method]=(...a)=>{
    if(method==='copyBufferToBuffer'){
     add(a[0]);add(a[2]);
     if(coverageResources.has(a[0]))coverage.push({kind:'terminal-copy',resource:a[0],offset:a[1],bytes:a[4]});
    }
    if(method==='clearBuffer')add(a[0]);
    if(method==='copyTextureToBuffer'){add(a[0].texture);add(a[1].buffer);}
    return f(...a);
   };
  }
  const finish=e.finish.bind(e);e.finish=()=>{const c=finish();commandResources.set(c,used);commandCoverage.set(c,coverage);return c;};return e;
 };
 const submit=t.gpu.queue.submit.bind(t.gpu.queue);
 t.gpu.queue.submit=commands=>{
  serial++;
  for(const command of commands)for(const r of commandResources.get(command)??[]){
   if(r.destroyCount)violations.push('submitted destroyed resource');
   const record=records.find(x=>x.resource===r);if(record)record.used=serial;
  }
  for(const command of commands)for(const use of commandCoverage.get(command)??[]){
   const r=records.find(x=>x.resource===use.resource);
   assert.ok(r);assert.equal(use.resource.destroyCount,0,'coverage valid at actual submission');
   const item={kind:use.kind,id:r.created,submission:serial,completedAtSubmit:completed,active,
    ...(use.bytes===undefined?{}:{bytes:use.bytes,offset:use.offset})};
   coverageUses.push(item);coverageHook?.(item);
   if(active&&!triggered&&fault?.coverageStage===use.kind){triggered=true;signal.resolve();fault.onTrigger?.();}
  }
  submit(commands);
 };
 const write=t.gpu.queue.writeBuffer.bind(t.gpu.queue);
 t.gpu.queue.writeBuffer=(r,...a)=>{serial++;records.find(x=>x.resource===r).used=serial;return write(r,...a);};
 const wait=t.gpu.queue.onSubmittedWorkDone.bind(t.gpu.queue);
 t.gpu.queue.onSubmittedWorkDone=async()=>{const target=serial;await wait();completed=Math.max(completed,target);};
 t.gpu.lost.then(()=>{lost=true;});
 return {records,violations,signal,stack,coverageUses,
  onCoverageSubmitted(hook){coverageHook=hook;},
  arm(f){fault=f;active=true;allocation=0;triggered=false;},
  primary:()=>primaryError,
  snapshot(point){return {point,completed,lost,resources:records.filter(r=>r.active).map(r=>({
   id:r.created,label:r.resource.d.label??null,lastSubmission:r.used,destroyCount:r.resource.destroyCount,
   retirements:r.retirements.map(x=>({...x}))}))};},
  summary(){return {created:records.filter(r=>r.active).length,submitted:records.filter(r=>r.active&&r.used).length,
   destroyed:records.filter(r=>r.active&&r.resource.destroyCount===1).length,
   live:records.filter(r=>r.active&&!r.resource.destroyCount).length,triggered,violations:[...violations]};},
  pending(){return records.filter(r=>r.active&&r.used>completed&&!r.resource.destroyCount);},
  assertRetired(){assert.deepEqual(violations,[]);assert.ok(records.filter(r=>r.active).every(r=>r.resource.destroyCount===1),'all failed-request resources retired');assert.equal(stack.length,0);}};
}

try {
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(full.FULL_PROFILE);
 const a=adopted.adoptedFrameArguments(raw),d=adopted.adoptedDeterministicState(raw);
 const input={...a,raw,backgroundGray:0,buildConfig:{...a.buildConfig,useRot4d:true,useNativeRot4d:true,useNativeMarginal:true}};
 const cases=[
  {name:'texture-sync',allocation:1,kind:'sync',stage:'initial-allocation'},
  {name:'coverage-sync',allocation:2,kind:'sync',stage:'initial-allocation'},
  {name:'initial-async-oom',label:'full-scene-tile-input',kind:'out-of-memory',stage:'initial-allocation'},
  {name:'initial-async-validation',label:'full-scene-tile-input',kind:'validation',stage:'initial-allocation'},
  {name:'initial-async-both',label:'full-scene-tile-input',kind:'none',gpuTypes:['out-of-memory','validation'],stage:'initial-allocation'},
  {name:'state-partial-map',allocation:5,kind:'map',stage:'state-chunks'},
  {name:'state-async-validation',allocation:6,kind:'validation',stage:'state-chunks'},
  {name:'tile-partial',label:'phase3-native-production-tile-input-params',kind:'sync',stage:'state-chunks'},
  {name:'layout-partial',label:'phase3-production-compact-splat-reference-list-buffer',kind:'sync',stage:'global-layout'},
  {name:'layout-after-count',label:'phase3-production-tile-plan-scan-b-buffer',kind:'sync',stage:'global-layout'},
  {name:'layout-async-oom',label:'phase3-production-gpu-plan-tile-table-buffer',kind:'out-of-memory',stage:'global-layout'},
  {name:'sort-partial-map',label:'phase3-bounded-production-ordering-params-buffer',kind:'map',stage:'global-composite-presentation'},
  {name:'compositor-after-sort',label:'phase3-bounded-production-pixel-done-buffer',kind:'sync',stage:'global-composite-presentation'},
  {name:'compositor-async-validation',label:'phase3-bounded-production-pixel-accumulation-buffer',kind:'validation',stage:'global-composite-presentation'},
  {name:'primary-before-stale-and-pop',allocation:5,kind:'map',secondaryPop:true,stale:true,stage:'state-chunks'},
  {name:'primary-with-both-and-stale',allocation:5,kind:'map',gpuTypes:['out-of-memory','validation'],stale:true,stage:'state-chunks'},
  {name:'primary-with-oom-and-pop',allocation:5,kind:'map',gpuTypes:['out-of-memory'],secondaryPop:true,stale:true,stage:'state-chunks'},
  {name:'pending-count-failure',label:'phase3-production-tile-plan-scan-b-buffer',kind:'sync',pending:true,stage:'global-layout'},
  {name:'queue-rejected-then-loss',label:'phase3-production-tile-plan-scan-b-buffer',kind:'none',rejected:true,stage:'global-layout'},
  {name:'queue-rejected-partial-then-loss',label:'phase3-production-tile-plan-scan-b-buffer',kind:'sync',rejected:true,stage:'global-layout'},
  {name:'coverage-gate-rejected-then-loss',coverageStage:'gate',kind:'none',rejected:true,stage:'global-layout'},
  {name:'coverage-copy-rejected-then-loss',coverageStage:'terminal-copy',kind:'none',rejected:true,stage:'global-composite-presentation'},
 ];
 for(const spec of cases){
  const t=transport({references:1});instrumentFullTransport(t);installPngDom(t.hooks);const observer=observe(t);
  const admission=admissionApi.createCaptureAdmission();const token=normal.normalViewerScope(raw,input.buildConfig,t.canvas,0);
  let frame,current=true,latest;const downloads=[];
  const prepare=id=>{frame={requestIdentity:id};admission.scheduled(frame,raw,io.getLoadGeneration());
   const policy=pol.resolveCompositingPolicy({normalScope:token,adoptedBundle:adopted.getAdoptedBundleContext(raw),requestIdentity:id});
   admission.prepared(frame,policy,raw,io.getLoadGeneration());return frame;};
  const go=()=>native.runNativeWebGpuProductionFrameDataPath({...input,camera:{},viewerCanvasState:{provided:true,canvas:t.canvas,
   backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,webgl2FrameLifecycleSuppressed:true,
   isCurrentScene:()=>current,schedulerFrameState:frame},metadata:{deterministicState:d}});
  const wireSave=()=>Object.assign(context,{raw,fullCaptureRecord:capture.fullCaptureRecord,isFullAdoptedScene:normal.isFullAdoptedScene,
   isNormalAdoptedScene:normal.isNormalAdoptedScene,isInteractiveAdoptedScene:()=>false,observeInteractiveCamera:()=>{},interactiveSession:null,
   currentNormalScope:()=>token,captureAdmission:admission,fileIO:io,getAdoptedBundleContext:adopted.getAdoptedBundleContext,
   latestRenderResult:latest,latestViewerConnectedSchedulerRuntimeState:{schedulerFrameState:frame},canvas:t.canvas,
   COMPOSITING_MATH_VERSION:'cuda-aligned-composite-v1',sanitizeSnapshotFileName:x=>x,buildDeterministicStateSummary:()=>d,
   buildRenderResultInspectionSummary:()=>({}),buildCanvasSizeSummary:()=>({}),
   captureCachedWebGpuTileCompositorOutputPng:comp.captureCachedWebGpuTileCompositorOutputPng,
   downloadBlob:(blob,name)=>downloads.push({blob,name})});
  prepare('successful-before-'+spec.name);
  // Delay both actual uses in the first normal request. Reuse the real host
  // graph and observe command bindings/copies, not a resource-name exception.
  const holds=spec===cases[0]?['gate','terminal-copy'].map(kind=>({kind,seen:deferred(),fence:deferred()})):[];
  observer.onCoverageSubmitted(use=>{
   const hold=holds.find(h=>h.kind===use.kind);
   if(hold){t.hooks.queue=()=>hold.fence.promise;hold.seen.resolve(use);}
  });
  let normalSettled=false;
  const normalOutcome=go().then(value=>{normalSettled=true;return {value};},error=>{normalSettled=true;return {error};});
  evidence.normalCoverageHolds??=[];
  for(const hold of holds){
   const use=await hold.seen.promise;await new Promise(resolve=>setImmediate(resolve));
   const r=observer.records[use.id];
   assert.equal(normalSettled,false);assert.equal(r.resource.destroyCount,0);
   assert.ok(r.used>use.completedAtSubmit,'actual coverage use is in flight');
   assert.deepEqual(observer.violations,[]);
   evidence.normalCoverageHolds.push({...use,destroyCountBeforeCompletion:r.resource.destroyCount,requestPending:true});
   t.hooks.queue=null;hold.fence.resolve();
  }
  const normalResult=await normalOutcome;if(normalResult.error)throw normalResult.error;latest=normalResult.value;
  observer.onCoverageSubmitted(null);
  const normalUses=observer.coverageUses.filter(u=>!u.active);
  assert.deepEqual(normalUses.map(u=>u.kind),['gate','terminal-copy']);
  assert.equal(normalUses[0].id,normalUses[1].id,'same request coverage used at both sites');
  assert.equal(normalUses[1].bytes,16);
  const coverage=observer.records[normalUses[0].id];
  assert.equal(normalUses[1].offset,coverage.resource.d.size-16);
  assert.equal(coverage.resource.destroyCount,1);
  assert.ok(coverage.retirements[0].completed>=normalUses[1].submission);
  assert.equal(coverage.retirements[0].lost,false);
  admission.completed(frame,latest,raw,io.getLoadGeneration());wireSave();
  const saved=await context.saveCurrentCanvasPng({download:false});assert.ok(saved.fullRecord);assert.equal(t.counts().draws,1);
  const retained=t.textures.find(r=>r.d.label==='phase3-bounded-production-tile-compositor-output-texture');assert.equal(retained.destroyCount,0);
  // All success scratch is already retired; the only live resource is retained output.
  assert.ok(observer.records.every(r=>r.resource===retained||r.resource.destroyCount===1));
  const target=prepare('failed-'+spec.name);wireSave();const before=t.counts();
  const fence=deferred();const config={...spec,onTrigger:()=>{
   if(spec.stale)current=false;
   if(spec.pending)t.hooks.queue=()=>fence.promise;
   if(spec.rejected)t.hooks.queue=()=>{throw Error('primary:'+spec.name);};
  }};
  observer.arm(config);const observations=[];let settled=false;
  const outcome=go().then(value=>{settled=true;return {value};},error=>{settled=true;return {error};});
  if(spec.pending){
   await observer.signal.promise;await new Promise(resolve=>setImmediate(resolve));
   assert.equal(settled,false,'request still waits for safe retirement');
   assert.ok(observer.pending().length>0,'submitted allocations retained before fence');
   assert.ok(observer.records.some(r=>r.active&&!r.used&&r.resource.destroyCount===1),'unsubmitted partial allocation retired independently');
   observations.push(observer.snapshot('before-queue-completion'));
   assert.deepEqual(observer.violations,[]);fence.resolve();
  }
  const {error,value}=await outcome;assert.ok(error&&!value,'failed request must reject');
  assert.ok(observer.summary().triggered);
  const expectedTypes=[...(spec.gpuTypes??(['validation','out-of-memory'].includes(spec.kind)?[spec.kind]:[]))].sort();
  assert.deepEqual(Array.from(error.gpuErrors??[],e=>e.type).sort(),expectedTypes);
  assert.ok((error.gpuErrors??[]).every(e=>e.message==='same GPU failure'));
  if(observer.primary())assert.equal(error,observer.primary(),'known primary object survives every cleanup');
  if(expectedTypes.length){
   assert.equal(error.gpuPrimaryCause,spec.kind==='map'?'existing-exception':'undetermined');
   if(spec.kind!=='map')assert.ok(error.message.startsWith('frame-gpu-error:'));
  }
  if(!expectedTypes.length||spec.kind==='map')assert.equal(error.message,'primary:'+spec.name);
  assert.equal(error.fullSceneStage,spec.stage);assert.equal(error.fullSceneRequestIdentity,target.requestIdentity);
  if(spec.secondaryPop)assert.ok(error.cleanupErrors.includes('secondary-pop'));
  assert.equal(t.counts().draws,before.draws,'failed request never presents');admission.failed(target);wireSave();
  await assert.rejects(context.saveCurrentCanvasPng(),/not-presented|not-ready|stale/);
  assert.equal(downloads.length,0);assert.equal(t.counts().copies,before.copies,'old successful image not read for failed save');
  const beforeLoss=observer.snapshot(spec.pending?'after-queue-completion-before-loss':'before-loss');observations.push(beforeLoss);
  assert.equal(beforeLoss.lost,false);
  assert.equal(retained.destroyCount,0,'previous successful display stays owned before loss');
  let pendingUntilLoss=false;
  if(spec.rejected){
   assert.ok(observer.pending().length>0);assert.deepEqual(observer.violations,[]);pendingUntilLoss=true;
   for(const r of beforeLoss.resources)assert.equal(r.destroyCount,r.lastSubmission>beforeLoss.completed?0:1);
   if(spec.kind==='sync')assert.ok(beforeLoss.resources.some(r=>r.lastSubmission===0&&r.destroyCount===1));
   if(spec.name==='queue-rejected-partial-then-loss'){
    const byLabel=label=>beforeLoss.resources.find(r=>r.label===label);
    const c=byLabel('full-scene-coverage'),scan=byLabel('phase3-production-tile-plan-scan-a-buffer');
    assert.ok(c.lastSubmission>0&&c.lastSubmission<=beforeLoss.completed);assert.equal(c.destroyCount,1);
    assert.equal(scan.lastSubmission,0);assert.equal(scan.destroyCount,1);
    const tile=byLabel('full-scene-tile-input');assert.ok(tile.lastSubmission>beforeLoss.completed);assert.equal(tile.destroyCount,0);
   }
   if(spec.coverageStage){
    const use=observer.coverageUses.find(u=>u.active&&u.kind===spec.coverageStage);assert.ok(use);
    assert.ok(use.submission>beforeLoss.completed);
    assert.equal(beforeLoss.resources.find(r=>r.id===use.id).destroyCount,0,'used coverage waits for same-device loss');
   }
  }else{
   observer.assertRetired();
   assert.ok(beforeLoss.resources.every(r=>r.destroyCount===1),'normal failures retire before loss, not because of it');
  }
  t.lost.resolve();await t.gpu.lost;await new Promise(resolve=>setImmediate(resolve));observer.assertRetired();
  observations.push(observer.snapshot('after-same-device-loss'));
  assert.equal(retained.destroyCount,1,'retained preceding output released on loss exactly once');
  evidence.cases.push({name:spec.name,requestIdentity:error.fullSceneRequestIdentity,stage:error.fullSceneStage,
   primary:error.message,gpuPrimaryCause:error.gpuPrimaryCause??null,gpuErrors:error.gpuErrors??[],cleanupErrors:error.cleanupErrors??[],
   observations,normalCoverage:{uses:normalUses,retirements:coverage.retirements},
   failedCoverageUses:observer.coverageUses.filter(u=>u.active),previousSuccessRetainedUntilLoss:true,
   ...observer.summary(),pendingUntilLoss,presentationRejected:true,appSaveRejected:true,previousSuccessSaved:true});
 }
 // Three actual count submissions consume one table; all layout scratch is
 // retired before ownership transfer. No all-point fake image is used as proof.
 const t=transport();instrumentFullTransport(t);const o=observe(t);o.arm(null);
 const buffer=t.gpu.createBuffer({size:2500*48,usage:context.GPUBufferUsage.STORAGE});
 const r=await layout.buildWebGpuGpuOwnedTileListLayout({device:t.gpu,tileInputResource:{buffer,recordCount:2500,resourceIdentity:'cpu-count-input'},canvasWidth:1280,canvasHeight:720,keepGpuResources:true});
 const tables=t.buffers.filter(b=>b.d.label==='phase3-production-count-tile-table-placeholder-buffer');
 assert.equal(tables.length,1);assert.equal(tables[0].d.size,57600);assert.equal(tables[0].destroyCount,1);
 assert.equal(t.events.filter(e=>e[0]==='submit'&&e[1]==='phase3-production-bounded-tile-list-countReferences-encoder').length,3);
 assert.equal(r.gpuResources.transientBuffers.length,0);assert.deepEqual(o.violations,[]);
 for(const b of t.buffers)if(!b.destroyCount)b.destroy();
 evidence.countReuse={recordCount:2500,batches:3,tables:1,bytes:57600,retiredBeforeReturn:true};
 evidence.status='pass';
} catch(error){evidence.status='failed';evidence.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:evidence.status,cases:evidence.cases.length,countReuse:evidence.countReuse,failure:evidence.failure}));

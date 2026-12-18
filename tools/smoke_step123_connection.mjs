// Real application contracts; only publication/DOM/GPU boundaries are fixtures.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root,copy,context,raf,load,linker,setup,snapshot,profile,adopted,policy,query,consumer,reads} from './step123_interactive_fixture.mjs';
Object.assign(context,await load(root+'/common_4dgs_full_manual_contract.js'));
Object.assign(context,await load(root+'/common_4dgs_continuous_contract.js'));
test('query/verified loader and distinct strict policy; finite field failures',async()=>{
  const q=query.parseViewerQueryState('?adoptedProfile='+profile.INTERACTIVE_PROFILE);assert.equal(q.fixedCanvasWidth,1280);
  for(const tail of ['&time=1','&adoptedProfile=synthetic-fixed','&forceSh3d=true','&fixedCanvasWidth=640'])
    assert.throws(()=>query.parseViewerQueryState('?adoptedProfile='+profile.INTERACTIVE_PROFILE+tail));
  const {raw,s,input}=await setup();assert.ok(reads>0);assert.ok(profile.isInteractiveAdoptedScene(raw));
  const t=await s.latch('request-1',input),args={...input,projectionData:t.binding.camera.projectionValues};
  assert.ok(profile.validateInteractiveFrame(args,t));
  assert.throws(()=>policy.resolveCompositingPolicy({interactiveScope:{...t},requestIdentity:t.requestIdentity}));
  assert.throws(()=>policy.resolveCompositingPolicy({interactiveScope:t,requestIdentity:t.requestIdentity,request:{}}));
  assert.throws(()=>policy.resolveCompositingPolicy({interactiveScope:t,requestIdentity:'wrong'}));
  for(const mutate of [x=>x.buildConfig.timestamp++,x=>x.canvasWidth--,x=>x.buildConfig.scalingModifier=2,
    x=>x.productionResidentSelectionRequest.rangeStart++,x=>x.backgroundGray=1]){
    const bad={...args,buildConfig:{...args.buildConfig},productionResidentSelectionRequest:{...args.productionResidentSelectionRequest}};
    mutate(bad);assert.throws(()=>profile.validateInteractiveFrame(bad,t));
  }
  const sh=raw.activeShDegree;raw.activeShDegree=2;assert.throws(()=>profile.validateInteractiveFrame(args,t));raw.activeShDegree=sh;
  assert.throws(()=>profile.validateInteractiveFrame({...args,raw:{}},t));
});
test('requested -> snapshot -> saved consumer; old receipt, field loss and mixed frames rejected',async()=>{
  const {raw,s,input}=await setup(),t=await s.latch('capture-1',input),snap=snapshot(raw,t);
  assert.equal(snap.status,'ready',JSON.stringify(snap.blockedReasons));assert.ok(s.completed(t,snap));
  assert.equal(s.canReuse(await s.latch('heartbeat',input)),true);
  const a=s.capture(snap,{},input),frame=snap.productionIdentity.productionFrameIdentity;
  const saved={schema:consumer.INTERACTIVE_CAPTURE_SCHEMA,request:a.expected,snapshot:snap,capture:{status:'success',captureFreshnessKnown:true,
    capturedOutputGeneration:7,presentedOutputGeneration:7,requestedStateIdentity:copy(frame),capturedFrameIdentity:copy(frame),presentedFrameIdentity:copy(frame)}};
  assert.equal((await consumer.verifyInteractiveCapture(raw,JSON.parse(JSON.stringify(saved)),t.request)).status,'verified');
  assert.throws(()=>adopted.verifyAdoptedSnapshot(raw,snap));
  for(const mutate of [x=>x.schema='fixed-receipt',x=>delete x.request.binding.revision,
    x=>x.capture.capturedFrameIdentity.cameraRevision++,x=>x.capture.presentedOutputGeneration--,
    x=>delete x.snapshot.interactiveCamera,x=>x.snapshot.adoptedBundle.rows++,x=>x.snapshot.projection.values[8]++]){
    const bad=copy(saved);mutate(bad);await assert.rejects(consumer.verifyInteractiveCapture(raw,bad,t.request));
  }
  await assert.rejects(consumer.verifyInteractiveCapture(raw,saved,snap.interactiveCamera));
  await assert.rejects(consumer.verifyInteractiveCapture({},saved,t.request));
  s.fail();assert.throws(()=>s.capture(snap,{},input));assert.equal(s.canReuse(t),false);
  await assert.rejects(s.latch('failed-heartbeat',input));
});
test('target distance identity, reset, asynchronous input change and actual scheduler coalescing',async()=>{
  const {raw,s,input,camera,controls}=await setup();const t=await s.latch('first',input);
  const old=s.observe(camera,controls);controls.target.sub(camera.position).multiplyScalar(10).add(camera.position);camera.lookAt(controls.target);
  const changed=s.observe(camera,controls);assert.ok(changed.revision>old.revision);
  assert.deepEqual(Array.from(changed.camera.projectionValues),Array.from(old.camera.projectionValues));assert.equal(s.matches(t),false);
  const pending=s.latch('during-await',input);s.observe(camera,controls,true);await assert.rejects(pending,/superseded:digest/);
  const sched=await load(root+'/viewer_render_scheduler.js');let release,started;
  const startedPromise=new Promise(r=>started=r),gate=new Promise(r=>release=r),events=[];
  const scheduler=sched.createRenderScheduler({tokenRef:{value:0},isPlaying:()=>false,
    renderFrame:async({schedulerFrameState:f})=>{const token=await s.latch(f.requestIdentity,input);events.push(token);started();
      if(events.length===1)await gate;return {accepted:s.completed(token,snapshot(raw,token))};}});
  await scheduler.scheduleRender({source:'scene-ready',forceProductionUpdate:true});
  const active=raf.shift()();await startedPromise;
  controls.target.sub(camera.position).multiplyScalar(2).add(camera.position);camera.lookAt(controls.target);s.observe(camera,controls);
  const forced=await scheduler.scheduleRender({source:'forced-reset',forceProductionUpdate:true});
  await scheduler.scheduleRender({source:'later-motion'});assert.equal(scheduler.state.queuedRequest.requestIdentity,forced.requestIdentity);
  release();await active;assert.equal(s.matches(events[0]),false);assert.equal(raf.length,1);
  await raf.shift()();assert.equal(events[1].requestIdentity,forced.requestIdentity);assert.ok(s.matches(events[1]));
  assert.equal(scheduler.state.lastRenderFailed,false);
});
test('real native CPU graph receives interactive projection; zero-reference GPU boundary only',async()=>{
  const {raw,s,input,camera}=await setup(),t=await s.latch('native-1',input);
  let source=await readFile('tools/smoke_step122_runtime_connection.mjs','utf8');
  source=source.slice(0,source.indexOf('const camera=new PerspectiveCamera'))+'\nexport {gpu,requests,buffers};';
  const gpuModule=new vm.SourceTextModule(source,{context,identifier:resolve('tools/smoke_step122_runtime_connection.mjs')});
  await gpuModule.link((name,ref)=>linker(name==='../build/demo/lib/three.module.js'?'three':name,ref));
  await gpuModule.evaluate();
  gpuModule.namespace.gpu.limits.maxStorageBufferBindingSize=128*1024**2;gpuModule.namespace.gpu.limits.maxBufferSize=128*1024**2;
  const runtime=await load(root+'/webgpu_production_frame_data_path.js');
  const result=await runtime.runNativeWebGpuProductionFrameDataPath({...input,camera,
    screenSpaceCamera:t.binding.camera.screenSpaceCamera,interactiveScope:t,
    viewerCanvasState:{backgroundGray:0,isCurrentScene:()=>s.matches(t),schedulerFrameState:{requestIdentity:t.requestIdentity}},
    metadata:{deterministicState:s.deterministicState(t)}});
  assert.equal(result.status,'ok',result.reason);
  const snap=result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract;
  assert.equal(snap.compositingPolicy.purpose,'interactive');assert.equal(snap.compositingPolicy.executed,true);
  assert.deepEqual(Array.from(snap.projection.values),Array.from(t.binding.camera.projectionValues));
  assert.equal(result.webgpuTileListCompositorContract.productionWorkClassification,'zero-reference');
  // Presentation is deliberately absent: this observer cannot admit a capture.
  assert.throws(()=>s.completed(t,snap));assert.throws(()=>s.capture(snap,{},input));
  console.log(JSON.stringify({nativeGraph:true,zeroReference:true,shaderExecuted:false,presentationTested:false}));
});
test('app native await must reject superseded interactive completion',async()=>{
  const {raw,s,input,camera,controls,io}=await setup(),t=await s.latch('app-native',input),snap=snapshot(raw,t);
  let release,entered;const entry=new Promise(r=>entered=r),gate=new Promise(r=>release=r);
  const frame={requestIdentity:t.requestIdentity};
  Object.assign(context,{raw,interactiveFrame:t,interactiveSession:s,camera,controls,fileIO:io,
    latestViewerConnectedSchedulerRuntimeState:{schedulerFrameState:frame},latestViewerConnectedSchedulerTimeControlEvidence:null,
    adoptedFrameArguments:adopted.adoptedFrameArguments,buildDeterministicStateSummary:()=>adopted.adoptedDeterministicState(raw),
    isFixedReferenceCameraActivationRequested:()=>false,buildFixedReferenceCameraDeterministicStateSummary:x=>x,
    getVisibleBuildConfig:()=>input.buildConfig,buildRenderOverrides:()=>({}),ui:{bgGraySlider:{value:'0'}},
    getGpu:()=>null,buildViewerConnectedSchedulerViewerTimeStateForDryRun:()=>({}),
    buildViewerConnectedSchedulerViewerCameraStateForDryRun:()=>({}),buildFixedReferenceCameraStateForDryRun:x=>x,
    canvas:{width:1280,height:720},finalCanvasPresentationTraceRecorder:null,buildSlimDeterministicStateSummary:x=>x,
    WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION:'webgpu-tile-compositor-frame-implementation',latestRenderResult:null,
    InteractiveSuperseded:(await load(root+'/common_4dgs_interactive_operations.js')).InteractiveSuperseded,
    scheduler:{state:{lastRenderFailed:false}},NORMAL_POLICY_VERSION:'adopted-normal-compositing-policy-v2',
    runNativeWebGpuProductionFrameDataPath:async()=>{entered();await gate;return {status:'ok',
      webgpuProductionFrameDataPathContract:{productionEvaluationInputContract:snap}};}});
  const app=await readFile(root+'/viewer_app_gpu.js','utf8');
  vm.runInContext(app.slice(app.indexOf('function observeInteractiveCamera()'),app.indexOf('function resetInteractiveCamera()')),context);
  vm.runInContext(app.slice(app.indexOf('async function runNativeWebGpuProductionFrameFromViewerState('),
    app.indexOf('async function captureWebGpuVisibleRecordDryRunDebug(')),context);
  const pending=context.runNativeWebGpuProductionFrameFromViewerState({normalObservation:true});await entry;
  camera.position.x+=1;controls.target.x+=1;camera.lookAt(controls.target);s.observe(camera,controls);release();
  const outcome=await pending.then(value=>({resolved:true,value}),error=>({resolved:false,error:String(error)}));
  console.log(JSON.stringify({appNativeAwait:{resolved:outcome.resolved,status:outcome.value?.status,
    currentTokenMatches:s.matches(t),captureEligible:false,actualGpuExecuted:false}}));
  assert.equal(outcome.resolved,false,'superseded native completion must not become scheduler success');
});

function savedCapture(t,snap){
  const p=snap.productionIdentity,f=p.productionFrameIdentity;
  return {schema:consumer.INTERACTIVE_CAPTURE_SCHEMA,request:t.request,snapshot:snap,
    capture:{status:'success',captureFreshnessKnown:true,capturedOutputGeneration:p.productionGeneration,
      presentedOutputGeneration:p.presentedGeneration,requestedStateIdentity:copy(f),
      capturedFrameIdentity:copy(f),presentedFrameIdentity:copy(p.presentedFrameIdentity)}};
}
test('orientation rule is digest-bound; unknown, wrong axis and old/new mixing reject; legacy remains read-only evidence',async()=>{
  const {raw,s,input,camera,controls}=await setup(),t=await s.latch('orientation-binding',input),snap=snapshot(raw,t);
  const saved=savedCapture(t,snap),expected=copy(t.request);
  const checked=await consumer.verifyInteractiveCapture(raw,JSON.parse(JSON.stringify(saved)),expected);
  assert.equal(checked.orientationRule,'adopted-capture-world-z-v1');assert.equal(checked.orientationRuleVerified,true);
  assert.equal(s.deterministicState(t).cameraOrientationPolicy,checked.orientationRule);
  for(const change of [b=>delete b.provenance.initial.orientationRule,b=>b.provenance.initial.orientationRule='unknown',
    b=>b.provenance.initial.up=[1,0,0],b=>b.camera.up=[1,0,0]]){
    const modified=copy(t.binding);change(modified);
    assert.notEqual(await profile.interactiveDigest(modified),t.cameraIdentity);
    assert.throws(()=>consumer.verifyInteractiveSnapshot(raw,snap,modified,t.cameraIdentity));
    const altered=copy(saved);altered.request.binding=modified;
    await assert.rejects(consumer.verifyInteractiveCapture(raw,altered,expected));
  }
  const rebound=async change=>{
    const r=copy(t.request);change(r.binding);r.cameraIdentity=await profile.interactiveDigest(r.binding);
    const state=copy(snap);state.interactiveCamera=copy(r.binding);state.compositingPolicy.cameraIdentity=r.cameraIdentity;
    for(const f of [state.productionIdentity.productionFrameIdentity,state.productionIdentity.presentedFrameIdentity])f.cameraIdentity=r.cameraIdentity;
    return {r,saved:savedCapture({request:r},state)};
  };
  const legacy=await rebound(b=>delete b.provenance.initial.orientationRule);
  const old=await consumer.verifyInteractiveCapture(raw,JSON.parse(JSON.stringify(legacy.saved)),legacy.r);
  assert.equal(old.status,'verified');assert.equal(old.orientationRule,null);assert.equal(old.orientationRuleVerified,false);
  assert.throws(()=>consumer.verifyInteractiveSnapshot(raw,legacy.saved.snapshot,legacy.r.binding,legacy.r.cameraIdentity),/orientation-rule/);
  await assert.rejects(consumer.verifyInteractiveCapture(raw,legacy.saved,expected));
  await assert.rejects(consumer.verifyInteractiveResetPair(raw,legacy.saved,saved,legacy.r,expected));
  for(const change of [b=>b.provenance.initial.orientationRule='unknown',b=>b.provenance.initial.orientationRule=null,
    b=>b.provenance.initial.up=[1,0,0],b=>b.camera.up=[1,0,0]]){
    const bad=await rebound(change);await assert.rejects(consumer.verifyInteractiveCapture(raw,bad.saved,bad.r),/orientation/);
  }
  camera.up.set(0,1,0);camera.lookAt(controls.target);assert.throws(()=>s.observe(camera,controls),/up-changed/);
});
test('real controls -> one end commit -> normal receipt -> saved consumer; reset uses fresh generation and same initial projection',async()=>{
  const x=await setup(),helper=await load(root+'/common_4dgs_interactive_camera.js');
  const orbit=await load(root+'/interactive_orbit_controls.js'),op=await load(root+'/common_4dgs_interactive_operations.js');
  const sched=await load(root+'/viewer_render_scheduler.js');
  class Surface{
    constructor(){this.events=new Map();this.style={};this.clientWidth=640;this.clientHeight=360;}
    addEventListener(k,f){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(f);}
    removeEventListener(k,f){this.events.get(k)?.delete(f);}setPointerCapture(){}releasePointerCapture(){}
    getBoundingClientRect(){return {left:0,top:0,width:640,height:360};}
    emit(type,extra={}){for(const f of [...this.events.get(type)??[]])f({type,pointerId:1,pointerType:'mouse',button:0,clientX:0,clientY:0,
      ctrlKey:false,metaKey:false,shiftKey:false,preventDefault(){},stopPropagation(){},...extra});}
  }
  const surface=new Surface();let controls=helper.replaceInteractiveControls({camera:x.camera,canvas:surface,Controls:orbit.InteractiveOrbitControls,initial:x.s.initial});
  x.s.observe(x.camera,controls,true);let ops,renderCount=0,latest;
  const scheduler=sched.createRenderScheduler({isPlaying:()=>false,
    renderFrame:async({schedulerFrameState:f})=>{
      const state=ops.admit(f.requestMetadata.operation),t=await x.s.latch(f.requestIdentity,x.input,state);
      const snap=copy(snapshot(x.raw,t)),p=snap.productionIdentity,gen=7+renderCount++;
      p.productionGeneration=p.presentedGeneration=gen;p.productionFrameIdentity.generation=p.presentedFrameIdentity.generation=gen;
      const receipt={schema:'interactive-normal-display-v1',status:'presented',requestIdentity:t.requestIdentity,
        cameraIdentity:t.cameraIdentity,input:t.binding,terminalVerified:true,presentation:{queueCompleted:true,validationError:false},
        productionIdentity:p,pixelObservation:'unobserved',persistenceObservation:'unobserved'};
      assert.equal(x.s.normalCompleted(t,receipt),true);latest={t,snap,receipt};return {status:'normal-presented'};
    },onFrameSettled:({schedulerFrameState:f,error})=>ops.settled(f.requestMetadata.operation,error)});
  ops=op.createInteractiveOperations({invalidate:()=>x.s.invalidateInput(),snapshot:()=>x.s.observe(x.camera,controls),
    isBusy:()=>scheduler.state.renderPending||scheduler.state.rendering,
    schedule:operation=>scheduler.scheduleRender({source:'operation-end',metadata:{operation}})});
  let unbind=op.bindInteractiveOperations(controls,ops);
  const flush=async()=>{assert.equal(raf.length,1);await raf.shift()();assert.equal(scheduler.state.lastRenderFailed,false);};
  const save=async()=>{
    const {t,snap,receipt}=latest,n=renderCount;
    const request=x.s.capture(snap,{},x.input).expected;
    assert.deepEqual(copy(request.binding),copy(receipt.input));
    const saved=JSON.parse(JSON.stringify(savedCapture(t,snap)));
    const result=await consumer.verifyInteractiveCapture(x.raw,saved,copy(request));
    assert.equal(result.orientationRuleVerified,true);assert.equal(renderCount,n,'explicit save does not produce a frame');
    return {saved,request};
  };
  ops.commit('initialization');await flush();const first=await save(),firstToken=latest.t;
  surface.emit('pointerdown');surface.emit('pointermove',{clientX:30,clientY:18});
  surface.emit('pointermove',{clientX:40,clientY:18});
  assert.equal(renderCount,1);assert.equal(raf.length,0);assert.throws(()=>x.s.capture(latest.snap,{},x.input));
  surface.emit('pointerup');await flush();assert.equal(renderCount,2);assert.equal(raf.length,0);
  const moved=await save();assert.notEqual(moved.request.cameraIdentity,first.request.cameraIdentity);
  assert.equal(moved.saved.capture.capturedOutputGeneration,latest.receipt.productionIdentity.productionGeneration);
  assert.deepEqual(copy(moved.request.binding.camera.position),Array.from(x.camera.position.toArray()));
  unbind();controls=helper.replaceInteractiveControls({camera:x.camera,previous:controls,canvas:surface,Controls:orbit.InteractiveOrbitControls,initial:x.s.initial});
  x.s.observe(x.camera,controls,true);unbind=op.bindInteractiveOperations(controls,ops);ops.reset();
  assert.throws(()=>x.s.normalCompleted(firstToken,latest.receipt),/superseded/);
  await flush();assert.equal(renderCount,3);const reset=await save();
  assert.equal((await consumer.verifyInteractiveResetPair(x.raw,first.saved,reset.saved,first.request,reset.request)).status,'reset-bindings-verified');
  await assert.rejects(consumer.verifyInteractiveCapture(x.raw,reset.saved,moved.request));
  assert.equal(ops.state().commits,3);assert.equal(ops.state().phase,'idle');
  unbind();ops.dispose();controls.dispose();
  console.log(JSON.stringify({realControls:true,normalReceiptSaved:true,dragProduction:0,endCommit:1,saveExtraProduction:0,resetFresh:true,gpuExecuted:false}));
});

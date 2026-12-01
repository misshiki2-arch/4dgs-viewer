import {Surface} from './step126_controls_fixture.mjs';
// Real profile/native/full frame/presentation/capture graph. Only GPU and DOM
// transport are modeled. Independent consumer must use cpu-transport explicitly.
import assert from 'node:assert/strict';
import {writeFile,mkdir,readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const referenceMode=process.argv[3]==='--real-reference';
const fixture=await import(referenceMode?'./step126_reference_fixture.mjs':'./step123_interactive_fixture.mjs');
const {root,load,three,copy}=fixture;
import {transport} from './step123_gpu_transport_fixture.mjs';
import {context as transportContext} from './step123_interactive_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const output=process.argv[2],e={status:'running',gpuExecuted:false,shaderExecuted:false,cases:[]};
const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
const manual=await load(root+'/common_4dgs_full_manual.js'),contract=await load(root+'/common_4dgs_full_manual_contract.js');
const adopted=await load(root+'/common_4dgs_adopted_bundle.js'),native=await load(root+'/webgpu_production_frame_data_path.js');
const capture=await load(root+'/common_4dgs_full_manual_capture.js'),compositor=await load(root+'/webgpu_tile_list_compositor.js');
const lifetime=await load(root+'/webgpu_device_lifetime.js');
const latencyApi=await load(root+'/common_4dgs_full_manual_latency.js');
try {
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(contract.FULL_MANUAL_PROFILE);
 const s=await manual.createFullManualSession(raw,io.getLoadGeneration()),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);camera.position.fromArray(i.position);camera.up.fromArray(i.up);
 const {InteractiveOrbitControls:Controls}=await load(root+'/interactive_orbit_controls.js');
 const cameraApi=await load(root+'/common_4dgs_interactive_camera.js');
 const controls=cameraApi.replaceInteractiveControls({camera,canvas:new Surface(),Controls,initial:i});
 await mkdir(output,{recursive:false});
 const comparison=referenceMode?await fixture.saveComparisonFixture(output+'-reference-fixture'):null;
 if(referenceMode)await writeFile(output+'-reference-inputs.json',JSON.stringify(fixture.evidence,null,2)+'\n',{flag:'wx'});
 const sourceDelivery={};
 for(const rel of ['4dgs_gpu_viewer.html',...(await readdir(root)).filter(n=>n.endsWith('.js')).map(n=>'js/'+n)]){
  const bytes=await readFile(root+'/../'+rel);sourceDelivery['/'+rel]={size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 }
 let previousLease=null;
 for(const [ordinal,time] of [0,16.6,33,0].entries()){
  if(ordinal===3){camera.position.y+=.5;controls.target.y+=.5;controls.update();}
  s.invalidateInput();s.setTime(time);const committed=s.observe(camera,controls);
  s.rememberCommit(committed,camera,controls);
  // Each of the four saves must follow a restored NEW request, not a stale cache.
  const args=()=>({...adopted.adoptedFrameArguments(raw),raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,s.getTime())});
  const old=await s.latch('before-cancel-'+ordinal,args(),committed);
  controls.domElement.drag(0,5,3);s.observe(camera,controls);s.setTime(time===33?0:33);
  const b=s.restoreCommitted(camera,controls),a=adopted.adoptedFrameArguments(raw);
  assert.deepEqual(copy(b.camera),copy(committed.camera));assert.equal(s.getTime(),time);
  assert.equal(s.matches(old),false);assert.equal(s.canReuse(old),false);
  assert.throws(()=>s.acquireCapture(),/manual-save-unavailable/);
  if(previousLease){assert.throws(()=>previousLease.assertCurrent(),/superseded/);previousLease.release();}
  const input={...a,raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,time)};
  const id='cpu-full-manual-'+ordinal,token=await s.latch(id,input,b);
  // Independent pre-dispatch expectation, written before any renderer output.
  const expected={schema:'full-manual-independent-expected-v1',executionKind:'cpu-transport',request:copy(token.request),
    expectedGeneration:1,sourceDelivery,deliveryDirectory:null,naming:{work:'step126-cpu',run:ordinal+1,purpose:['initialcamera-time0','initialcamera-time16_6','initialcamera-time33','freepose'][ordinal]}};
  if(referenceMode){expected.schema='full-manual-independent-expected-v2';
    expected.comparisonReference={...comparison,runtime:`references/${['01','04','07','01'][ordinal]}/runtime.json`};}
  await writeFile(output+'/'+ordinal+'-expected.json',JSON.stringify(expected,null,2)+'\n',{flag:'wx'});
  const t=transport({references:ordinal===2?0:1});instrumentFullTransport(t);installPngDom(t.hooks);
  // The reference fixture has its own VM. Reuse the existing external CPU
  // transport in that VM as well; never request a real adapter.
  if(referenceMode)for(const key of ['GPUBufferUsage','GPUTextureUsage','GPUShaderStage','GPUMapMode',
    'navigator','document','Blob','URL','createImageBitmap'])fixture.context[key]=transportContext[key];
  const frame={requestIdentity:id,requestIssuedAtMs:performance.now(),frameStartedAtMs:performance.now()};
  const operation={sequence:ordinal+1,reason:'time-end',inputEndAtMs:frame.requestIssuedAtMs,
    committedAtMs:frame.requestIssuedAtMs};
  const latency=latencyApi.createFullManualLatency(operation,frame);latency.bind(token);latency.mark('nativeEnteredAtMs');
  const result=await native.runNativeWebGpuProductionFrameDataPath({...input,camera,normalObservation:true,latency,
    interactiveScope:token,screenSpaceCamera:b.camera.screenSpaceCamera,
    viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',
      allowViewerCanvasPresentation:true,webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>s.matches(token),schedulerFrameState:frame},
    metadata:{deterministicState:s.deterministicState(token)}});
  assert.equal(result.status,'ok',JSON.stringify(result));
  const snapshot=result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract;
  assert.deepEqual(copy(snapshot.fullReceipt.projection),copy(b.camera.projectionValues));
  assert.throws(()=>capture.verifyFullManualSnapshot({...snapshot,fullReceipt:{...snapshot.fullReceipt,
    projection:snapshot.fullReceipt.projection.map((x,i)=>i===16?x+1:x)}},token.request),/manual-input/);
  assert.throws(()=>s.normalCompleted(old,snapshot),/superseded/);
  s.normalCompleted(token,snapshot);latency.presented(result.normalReceipt);
  const observation=latency.finish({...operation,status:'completed',settledAtMs:performance.now()});
  assert.equal(observation.status,'complete',JSON.stringify(observation));
  latencyApi.verifyFullManualLatency(observation,token.request,result.normalReceipt);
  s.recordObservation(id,observation);
  const fields=contract.fullManualFrameFields(token),p=snapshot.productionIdentity;
  assert.equal(p.productionGeneration,1);assert.equal(p.presentedGeneration,1);
  assert.equal(p.productionFrameIdentity.selectedTime,time);assert.equal(p.productionFrameIdentity.effectiveTime,Math.fround(time));
  assert.equal('datasetCameraLabel' in p.productionFrameIdentity,false);
  const before=t.counts();
  const saved=await capture.saveFullManualPresented({session:s,naming:expected.naming,executionKind:'cpu-transport',
    capture:(requested,assertCurrent)=>compositor.captureCachedWebGpuTileCompositorOutputPng({canvas:t.canvas,download:false,
      requestedStateIdentity:requested,assertCurrent})});
  assert.equal(t.counts().draws,before.draws,'save starts no new production');
  assert.equal(s.captureBusy(),false);assert.equal(lifetime.deviceLifetime(t.gpu).pendingSubscribers(),0);
  await writeFile(output+'/'+saved.names.record,await saved.recordBlob.text(),{flag:'wx'});
  await writeFile(output+'/'+saved.names.png,Buffer.from(await saved.png.blob.arrayBuffer()),{flag:'wx'});
  await writeFile(output+'/'+ordinal+'-latency.json',JSON.stringify(observation,null,2)+'\n',{flag:'wx'});
  previousLease=s.acquireCapture();
  e.cases.push({time,classification:result.normalReceipt.classification,draws:t.counts().draws,
    requested:fields,presented:p.productionFrameIdentity,leaseReleased:true,resourceListeners:0});
 }
 s.fail();assert.throws(()=>previousLease.assertCurrent(),/manual-save-primary/);previousLease.release();
 assert.throws(()=>s.acquireCapture(),/manual-save-unavailable/);
 e.status='pass';
}catch(error){e.status='failed';e.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(output+'-result.json',JSON.stringify(e,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:e.status,cases:e.cases.length,failure:e.failure}));

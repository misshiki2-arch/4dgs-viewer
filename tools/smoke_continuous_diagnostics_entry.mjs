// Runs the module named by the standard HTML. DOM, clocks, input bytes and GPU
// transport are modeled; the app, public controls, scheduler and save are real.
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';
import {context, load, root, raf, wasModuleRequested} from './step123_interactive_fixture.mjs';
import {htmlFixture} from './phase35_html_fixture.mjs';
import {deferred} from './step123_gpu_transport_fixture.mjs';

const [mode, fix13] = process.argv.slice(2);
assert.ok(['standard','reference'].includes(mode));
const reference = mode === 'reference';
const {source,nodes,t,downloads}=await htmlFixture(reference?'continuous-diagnostics':'',{
  gpuViewerUiStateStep29:JSON.stringify({useInteractionOverride:true,usePlaybackOverride:true,interactionStride:3,playbackStride:2})
});

// The saved timestamp transport imports its original fixture context. Bind its
// one external import to THIS new checkout's VM without evaluating the old app.
const transportPath = resolve(fix13,'../step127-implement3/step127-implement3-gpu-fixture.mjs');
const timestampModule = new vm.SourceTextModule(await readFile(transportPath,'utf8'),{context,identifier:transportPath});
await timestampModule.link(specifier=>{
  assert.ok(specifier.endsWith('/tools/step123_interactive_fixture.mjs'));
  return new vm.SyntheticModule(['context'],function(){this.setExport('context',context);},{context});
});
await timestampModule.evaluate();
const timestamps = timestampModule.namespace.addTimestampTransport(t);
const controls = ['armContinuousDetail','readContinuousDetail','configureContinuousGpuObservation',
  'prepareContinuousGpuObservation','cancelContinuousGpuObservation','armContinuousGpuObservation',
  'readContinuousGpuObservation','waitContinuousGpuObservation'];
await load(source);
assert.equal(wasModuleRequested(resolve(root,'viewer_continuous_diagnostics.js')),reference);
const api = context.window.gpuViewerDebug;
for (const key of controls) assert.equal(Object.hasOwn(api,key),reference,key);
assert.equal(typeof api.saveCurrentCanvasPng,'function');
assert.equal(typeof api.getRenderSchedulerSynchronousSnapshot,'function');
if (reference) {
  const capability=api.configureContinuousGpuObservation();
  assert.equal(capability.status,'not-created');
  assert.equal(capability.requested,false);
  assert.equal(capability.deviceEnabled,false);
  assert.throws(()=>api.configureContinuousGpuObservation(),/already-configured/);
}
const result = ()=>api.getLastRenderResult()?.normalReceipt;
let clock=0;
async function tick() {
  const pending=raf.splice(0);
  for(const callback of pending) await callback(clock+=16);
  await new Promise(done=>setImmediate(done));
}
async function until(predicate, description) {
  const deadline=performance.now()+15000;
  while(!predicate()) {
    if(performance.now()>deadline) throw Error('CPU fixture did not reach '+description+' '+JSON.stringify(api.getInteractiveOperationState()));
    await tick();
  }
}
await until(()=>result()?.status==='presented','initial presentation');
const first = result();
assert.equal(first.request.binding.time.selected,.5);
assert.equal(first.request.binding.quality.interactionOverride.enabled,true);
assert.equal(first.request.binding.quality.playbackOverride.enabled,true);
assert.equal(Number(nodes.get('interactionStride').value),3);
assert.equal(Number(nodes.get('playbackStride').value),2);
for (const override of [first.request.binding.quality.interactionOverride,first.request.binding.quality.playbackOverride]) {
  assert.equal(override.active,false);
  assert.equal(override.stride,1);
}
assert.deepEqual(Array.from(timestamps.requests, args=>Array.from(args[0]?.requiredFeatures??[])),
  [reference?['timestamp-query']:[]]);
assert.equal(timestamps.queries.length,0);

const meta={acquisition:'cleanup-cpu',executionKind:'cpu-transport',sourceAuthority:'fixture',deliveryIdentity:'source'};
const {captureStoppedAdmission,createStoppedGpuSeries} = await import(pathToFileURL(resolve(fix13,'step127-implement3/step127-implement3-stopped-capture.mjs')));
const cancelToken={};
if(reference) await api.prepareContinuousGpuObservation('on',meta,cancelToken);
nodes.get('renderBtn').emit('click');
await until(()=>api.getRenderSchedulerSynchronousSnapshot().renderPending,'pending redraw before RAF');
const captured=captureStoppedAdmission(api);
if(reference) {
  api.armContinuousDetail(captured,meta);
  api.armContinuousGpuObservation(captured);
}
await until(()=>result()?.requestIdentity===captured.requestIdentity,'redrawn generation');
const generation=result().productionIdentity.presentedGeneration;
assert.equal(generation,captured.expectedGeneration);
const draws=t.counts().draws;
await [...nodes.get('continuousSave').events.get('click')][0]();
assert.equal(downloads.length,2);
assert.equal(t.counts().draws,draws);
const pair=JSON.parse(await downloads.find(x=>x.name.endsWith('.json')).blob.text());
assert.equal(pair.record.capture.capturedOutputGeneration,generation);
assert.equal(pair.record.capture.presentedOutputGeneration,generation);
assert.equal(pair.record.request.requestIdentity,captured.requestIdentity);
if(reference) {
  const gpu=await api.waitContinuousGpuObservation();
  assert.equal(gpu.status,'complete',gpu.observationFailure);
  assert.equal(gpu.request.requestIdentity,captured.requestIdentity);
  assert.equal(api.readContinuousDetail().status,'complete');
  assert.equal(api.readContinuousGpuObservation().lifecycle.retirement,'released');
  assert.ok(timestamps.queries.every(q=>q.destroyCount===1));

  await api.prepareContinuousGpuObservation('on',meta,cancelToken);
  const query=timestamps.queries.at(-1);
  const other={};
  await assert.rejects(api.prepareContinuousGpuObservation('on',meta,other),/busy/);
  api.cancelContinuousGpuObservation(other);
  assert.equal(query.destroyCount,0);
  api.cancelContinuousGpuObservation(cancelToken);
  api.cancelContinuousGpuObservation(cancelToken);
  const cancelled=await api.waitContinuousGpuObservation();
  assert.match(cancelled.observationFailure,/cancelled/);
  assert.equal(query.destroyCount,1);
  // Cancel while map is pending. The submitted query and buffer stay owned
  // until the original map settles, even after duplicate cancellation.
  const gate=deferred();
  timestamps.faults.mapGate=gate;
  await api.prepareContinuousGpuObservation('on',meta,cancelToken);
  nodes.get('renderBtn').emit('click');
  await until(()=>api.getRenderSchedulerSynchronousSnapshot().renderPending,'pending cancellable redraw');
  const next=captureStoppedAdmission(api);
  api.armContinuousDetail(next,meta);
  api.armContinuousGpuObservation(next);
  await until(()=>timestamps.trace.filter(e=>e[0]==='query-map').length===2,'pending map');
  const mapped=t.buffers.filter(b=>b.d.label==='continuous-gpu-map').at(-1);
  api.cancelContinuousGpuObservation(cancelToken);
  api.cancelContinuousGpuObservation(cancelToken);
  assert.equal(mapped.destroyCount,0);
  gate.resolve();
  const invalid=await api.waitContinuousGpuObservation();
  assert.equal(invalid.status,'invalid');
  assert.equal(invalid.lifecycle.retirement,'released');
  assert.ok(timestamps.queries.every(q=>q.destroyCount===1));
  assert.ok(t.buffers.filter(b=>b.d.label?.startsWith('continuous-gpu-')).every(b=>b.destroyCount===1));
  // Exercise the saved consumer itself end to end for its initial OFF sample.
  let expected;
  const series=createStoppedGpuSeries({api,metadata:meta,crypto:webcrypto,persistExpected:record=>{expected=record;}});
  await series.prepare();
  nodes.get('renderBtn').emit('click');
  await until(()=>api.getRenderSchedulerSynchronousSnapshot().renderPending,'saved consumer admission');
  const off=series.admit(request=>assert.equal(request.priorRequestIdentity,next.requestIdentity));
  await until(()=>result()?.requestIdentity===off.requestIdentity,'saved consumer generation');
  const sidecar=await series.finish();
  assert.equal(sidecar.status,'off');
  assert.equal(expected.request.inputIdentity,result().request.inputIdentity);
  assert.equal(series.state().completed,1);
} else {
  assert.equal(timestamps.queries.length,0);
  assert.ok(!timestamps.trace.some(e=>['stamp','query-map','resolve'].includes(e[0])));
}
console.log(JSON.stringify({status:'pass',mode,entry:source,gpuExecuted:false,shaderExecuted:false,
  initialGeneration:first.productionIdentity.presentedGeneration,generation,selection:captured.binding.selection,
  time:captured.binding.time,quality:captured.binding.quality,requestIdentity:captured.requestIdentity,
  inputIdentity:pair.record.request.inputIdentity,rgba:pair.record.capture.encodedPngPixelEvidence,
  drawsBeforeSave:draws,diagnosticControls:controls.filter(k=>Object.hasOwn(api,k)),
  timestampQueries:timestamps.queries.length,queryDestroyCounts:timestamps.queries.map(q=>q.destroyCount)}));

// Real layout/plan/compositor JS; existing CPU WebGPU transport, no shaders/GPU.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile, writeFile} from 'node:fs/promises';
import {root, load, context} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';

const [out, oldVerifierPath, savedSummaryPath] = process.argv.slice(2);
assert.ok(out && oldVerifierPath && savedSummaryPath, 'explicit fresh output and preserved v1 inputs required');
const layout = await load(root + '/webgpu_gpu_owned_tile_list_layout.js');
const compositor = await load(root + '/webgpu_bounded_tile_sort_and_compositor.js');
const policy = await load(root + '/common_4dgs_compositing_policy.js');
const planApi = await load(root + '/common_4dgs_production_tile_execution_plan_contracts.js');
const latency = await load(root + '/common_4dgs_interactive_latency.js');
const W = planApi.PRODUCTION_TILE_EXECUTION_PLAN_WORD;
const evidence = {status:'running', gpuExecuted:false, shaderExecuted:false, cases:[], rejected:[]};

async function prepare(n, capacity) {
  const t = transport({references:0});
  t.gpu.limits.maxStorageBufferBindingSize = capacity * 16;
  t.gpu.limits.maxBufferSize = Math.max(capacity * 16, 128 * 1024 ** 2);
  // Small synthetic capacity cases need a correspondingly small output. The
  // accepted 65,536-record profile retains its actual 1280x720 / 16px geometry.
  const fullProfile=n===65536 && capacity===8388608;
  const width=fullProfile?1280:Math.max(1,Math.ceil(capacity/n));
  const height=fullProfile?720:1, tileSize=fullProfile?16:1;
  // Real allocator/plan/lineage. Content is not used as numerical GPU evidence.
  const input = t.gpu.createBuffer({size:n * 48});
  const {gpuResources:resources} = await layout.buildWebGpuGpuOwnedTileListLayout({
    device:t.gpu, tileInputResource:{buffer:input, recordCount:n, resourceIdentity:'CPU-input'},
    canvasWidth:width, canvasHeight:height, tileSize, keepGpuResources:true
  });
  assert.equal(resources.referenceCapacity, capacity);
  return {t, resources, width, height};
}

function recordCompositor(t) {
  const trace = [], maps = [], enc = t.gpu.createCommandEncoder;
  const create = t.gpu.createBuffer;
  t.gpu.createBuffer = d => {
    const b = create(d), map = b.mapAsync;
    b.mapAsync = async (...args) => { maps.push(d.size); return map.apply(b,args); };
    return b;
  };
  t.gpu.createCommandEncoder = (...args) => {
    const e = enc(...args), begin = e.beginComputePass;
    e.beginComputePass = (...a) => {
      const p = begin(...a), set = p.setBindGroup, setPipeline = p.setPipeline;
      let group, offsets, name;
      p.setPipeline = v => { name = v.compute.entryPoint; setPipeline(v); };
      p.setBindGroup = (index,g,o=[]) => { group=g; offsets=o; set(index,g,o); };
      const indirect = p.dispatchWorkgroupsIndirect;
      p.dispatchWorkgroupsIndirect = (buffer,offset) => {
        assert.equal(name,'compositeReferenceChunk');
        const uniform=group.entries.find(v=>v.binding===7).resource.buffer;
        const values=Array.from(new Uint32Array(uniform.data,offsets[0],4));
        trace.push({offset,uniformOffset:offsets[0],uniformBytes:uniform.data.byteLength,values});
        indirect(buffer,offset);
      };
      return p;
    };
    return e;
  };
  return {trace,maps};
}

// Independently enumerate references covered by the actually encoded intervals.
// Expected = original ordered IDs, not the compositor's completion counters.
function covered(trace,count) {
  const result=[];
  for (const {values:[start,size]} of trace)
    for (let i=start;i<start+size && i<count;i++) result.push(i);
  return result;
}
async function run(n,capacity) {
  const {t,resources,width,height}=await prepare(n,capacity), {trace,maps}=recordCompositor(t);
  const eventStart=t.events.length;
  const result=await compositor.executeBoundedProductionTileSortAndCompositor({
    device:t.gpu,resources,outputWidth:width,outputHeight:height,
    compositingPolicy:policy.resolveCompositingPolicy()
  });
  const events=t.events.slice(eventStart), submits=events.filter(v=>v[0]==='submit'),
    chunkSubmits=submits.filter(v=>v[1]==='phase3-bounded-production-compositeReferenceChunk-encoder');
  const maxRefs=Math.min(n,capacity), expectedStarts=[];
  for(let start=0;start<maxRefs;start+=64) expectedStarts.push(start);
  assert.deepEqual(trace.map(v=>v.values[0]),expectedStarts);
  const dispatchX=resources.tileCols*Math.ceil(width/resources.tileCols/8);
  const dispatchY=resources.tileRows*Math.ceil(height/resources.tileRows/8);
  const chunks=expectedStarts.length, perSubmit=Math.max(1,Math.floor(65535/(dispatchX*dispatchY)));
  assert.equal(chunkSubmits.length,Math.ceil(chunks/perSubmit));
  trace.forEach((v,i)=>{
    assert.deepEqual(v.values,[expectedStarts[i],64,capacity,118]);
    assert.equal(v.offset,i*12); assert.equal(v.uniformOffset,i*256);
    assert.equal(v.uniformBytes,chunks*256);
  });
  // Three-point and boundary fixtures plus all intervals concentrated in one tile.
  for(const count of new Set([0,1,Math.min(63,maxRefs),Math.min(64,maxRefs),
    Math.min(65,maxRefs),maxRefs]))
    assert.deepEqual(covered(trace,count),Array.from({length:count},(_,i)=>i));
  if(chunks>1) {
    assert.notDeepEqual(covered(trace.slice(0,-1),maxRefs),Array.from({length:maxRefs},(_,i)=>i));
    assert.notDeepEqual(covered([trace[0],...trace],maxRefs),Array.from({length:maxRefs},(_,i)=>i));
    assert.notDeepEqual(covered([...trace].reverse(),maxRefs),Array.from({length:maxRefs},(_,i)=>i));
  }
  // Preserve clear/chunks/output/finalize ordering; sort stays capacity-derived.
  const labels=submits.map(v=>v[1]);
  const clearIndex=labels.indexOf('phase3-bounded-production-clearProductionAccumulation-encoder');
  assert.ok(clearIndex>0);
  assert.ok(labels.slice(0,clearIndex).every(v=>/-(seedOrderedReferences|compareSwapBitonicStage|validateOrderedReferences)-encoder$/.test(v)));
  const comp=labels.slice(clearIndex);
  assert.deepEqual(comp,[
    'phase3-bounded-production-clearProductionAccumulation-encoder',
    ...Array(chunkSubmits.length).fill('phase3-bounded-production-compositeReferenceChunk-encoder'),
    'phase3-bounded-production-writeProductionOutput-encoder',
    'phase3-bounded-production-finalize-and-readback-encoder'
  ]);
  assert.equal(maps.length,4,'fixed diagnostic profile retains its pixel MAP');
  assert.equal(result.executionPlanObserver.executionCompletionContract.executionCompletionReady,true,
    'modeled zero references still complete; not GPU numerical validation');
  assert.equal(resources.executionPlanTopology.maximumReferenceChunkCount,Math.ceil(capacity/64));
  evidence.cases.push({n,capacity,indirectDispatches:trace.length,chunkQueueSubmits:chunkSubmits.length,
    uniformBytes:trace[0].uniformBytes,fullConcentrationCovered:true,
    droppedDuplicatedReversedIntervalsDetected:chunks>1,planCapacityUnchanged:true});
  for(const b of t.buffers) if(!b.destroyCount)b.destroy();
  for(const x of t.textures) if(!x.destroyCount)x.destroy();
}
for(const [n,c] of [[1,1],[3,10800],[63,128],[64,128],[65,128],[129,64],[65,65],[1537,2048],[65536,8388608]])
  await run(n,c);
assert.deepEqual(evidence.cases.at(-1),{n:65536,capacity:8388608,indirectDispatches:1024,
  chunkQueueSubmits:256,uniformBytes:262144,fullConcentrationCovered:true,
  droppedDuplicatedReversedIntervalsDetected:true,planCapacityUnchanged:true});

const badChanges={
  missingN:r=>delete r.recordCount, zeroN:r=>r.recordCount=0, negativeN:r=>r.recordCount=-1,
  fractionN:r=>r.recordCount=1.5, stringN:r=>r.recordCount='65', hugeN:r=>r.recordCount=2**32,
  mismatchN:r=>r.recordCount=64, mismatchC:r=>r.referenceCapacity=127,
  missingPlan:r=>delete r.executionPlanContract,
  wrongPlan:r=>r.executionPlanContract.resourceIdentity='other',
  wrongInput:r=>r.inputResourceIdentity='other',
  wrongVersion:r=>r.executionPlanContract.contractVersion='other',
  shortTopology:r=>r.executionPlanTopology.maximumReferenceChunkCount=1,
  missingTopology:r=>delete r.executionPlanTopology,
  wrongChunk:r=>r.executionPlanTopology.chunkSize=32,
  wrongTile:r=>r.executionPlanContract.tileCount--,
  blockedPlan:r=>r.executionPlanContract.gpuExecutionPlanReady=false
};
for(const [name,change] of Object.entries(badChanges)) {
  const {t,resources,width,height}=await prepare(65,128);change(resources);
  const buffers=t.buffers.length, events=t.events.length;
  await assert.rejects(compositor.executeBoundedProductionTileSortAndCompositor({
    device:t.gpu,resources,outputWidth:width,outputHeight:height
  }),/host-plan-binding/);
  assert.equal(t.buffers.length,buffers);assert.equal(t.events.length,events);
  evidence.rejected.push(name);
}
// GPU terminal words remain authoritative for overflow/identity/count failures.
for(const [name,change] of [
  ['capacity-overflow',p=>{p[W.status]=planApi.PRODUCTION_TILE_EXECUTION_PLAN_STATUS.capacityOverflow;
    p[W.requiredPaddedReferenceCapacity]=129;}],
  ['terminal-identity',p=>p[W.planIdentity]++],
  ['terminal-count',p=>p[W.compositedReferenceCount]=1]
]) {
  const {t,resources,width,height}=await prepare(65,128);
  change(new Uint32Array(resources.executionPlanBuffer.data));
  const result=await compositor.executeBoundedProductionTileSortAndCompositor({device:t.gpu,resources,
    outputWidth:width,outputHeight:height});
  assert.equal(result.boundedExecutionContract.boundedExecutionReady,false);
  assert.equal(result.outputTextureWriteCompleted,false);
  evidence.rejected.push(name);
}

// Use the preserved real 65,536-record input binding for an explicitly synthetic
// v2 fixture. Never save it over the actual old measurement or claim GPU timing.
const oldModule=new vm.SourceTextModule(await readFile(oldVerifierPath,'utf8'),{context});
await oldModule.link(()=>{throw Error('unexpected old verifier dependency');});await oldModule.evaluate();
const old=JSON.parse(await readFile(savedSummaryPath,'utf8')).states.at(-1);
const args={operation:old.operation.last,expected:old.expected,receipt:old.receipt};
assert.equal(old.expected.binding.provenance.selection.count,65536);
oldModule.namespace.verifyInteractiveLatency(old.observation,args);
assert.throws(()=>latency.verifyInteractiveLatency(old.observation,args),/schema/);
const proposed=structuredClone(old.observation);proposed.schema='interactive-operation-latency-v2';
proposed.work.indirectDispatchCount=1024;proposed.work.chunkQueueSubmitCount=256;
latency.verifyInteractiveLatency(proposed,args);
assert.throws(()=>oldModule.namespace.verifyInteractiveLatency(proposed,args),/schema/);
for(const [name,mutate] of [
  ['same-rounded-bound-wrong-N',v=>v.work.recordCount=65535],
  ['old-issued-counts',v=>{v.work.indirectDispatchCount=131072;v.work.chunkQueueSubmitCount=32768;}],
  ['missing-N',v=>delete v.work.recordCount],
  ['unknown-version',v=>v.schema='interactive-operation-latency-v3']
]) {
  const bad=structuredClone(proposed);mutate(bad);
  assert.throws(()=>latency.verifyInteractiveLatency(bad,args));evidence.rejected.push(name);
}
const absent=structuredClone(args);delete absent.expected.binding.provenance.selection;
assert.throws(()=>latency.verifyInteractiveLatency(proposed,absent),/input-record-count/);
evidence.rejected.push('missing-expected-input');
evidence.oldV1ReaderStillAcceptsOldRecord=true;
evidence.newV2ReaderRejectsOldRecord=true;
evidence.oldV1ReaderRejectsNewRecord=true;
evidence.newV2CountsFixture='synthetic; not a new timing measurement';
evidence.status='pass';
await writeFile(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(evidence));

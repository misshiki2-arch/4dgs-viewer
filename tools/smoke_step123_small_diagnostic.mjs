// No adapter/device access except the explicitly injected CPU API boundary.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root,context,linker,load,setup,copy} from './step123_interactive_fixture.mjs';
const api=await load(root+'/webgpu_interactive_small_diagnostic.js');
const {s,input}=await setup(),token=await s.latch('small-diagnostic-request',input),indices=[0,1,2];
const prepared=api.prepareInteractiveSmallDiagnostic(token,indices);
assert.equal(prepared.expectedRows.length,3);assert.ok(Object.isFrozen(prepared.request));
// Fixture input: identity world covariance and identity reference view. The
// independent expected projection is fx*x/z + cx-.5, fy*y/z + cy-.5.
for(const row of prepared.expectedRows){
  const i=row.srcIndex,r=token.raw,p=token.binding.camera.projectionValues;
  const xyz=Array.from(r.xyz.slice(i*3,i*3+3));
  const v=[0,1,2].map(axis=>xyz.reduce((sum,x,j)=>sum+p[12+axis*4+j]*x,p[15+axis*4]));
  if(v[2]<=1e-6){assert.equal(row.expected.stages.projectedCenter.valid,false);continue;}
  const expected=[p[8]*v[0]/v[2]+p[10],p[9]*v[1]/v[2]+p[11]];
  row.expected.stages.projectedCenter.values.forEach((x,j)=>assert.ok(Math.abs(x-expected[j])<2e-5));
}
for(const rows of [[],[0,0],[-1],[3],Array.from({length:17},(_,i)=>i)])assert.throws(()=>api.prepareInteractiveSmallDiagnostic(token,rows));
let touched=false;
await assert.rejects(api.runInteractiveSmallDiagnostic({token,indices,executionAuthorized:false,requestAdapter:()=>{touched=true;}}));
await assert.rejects(api.runInteractiveSmallDiagnostic({token,indices,executionAuthorized:true,device:{}}));
assert.equal(touched,false);
// Test the actual native diagnostic graph with the existing zero-reference API
// double. It does not emulate shader math and cannot establish numeric success.
let source=await readFile('tools/smoke_step122_runtime_connection.mjs','utf8');
source=source.slice(0,source.indexOf('const camera=new PerspectiveCamera'))+'\nexport {gpu,requests,buffers};';
const m=new vm.SourceTextModule(source,{context,identifier:resolve('tools/smoke_step122_runtime_connection.mjs')});
await m.link(linker);await m.evaluate();let destroyed=false;
const gpu=m.namespace.gpu;gpu.limits.maxStorageBufferBindingSize=128*1024**2;gpu.limits.maxBufferSize=128*1024**2;
gpu.destroy=()=>{destroyed=true;};
const result=await api.runInteractiveSmallDiagnostic({token,indices,executionAuthorized:true,
  requestAdapter:async()=>({requestDevice:async()=>gpu})});
assert.equal(destroyed,true);assert.equal(result.cleanupCompleted,true);assert.equal(result.accepted,false);
assert.equal(result.status,'observed-requires-independent-comparison',JSON.stringify(result.failure));
for(const label of ['accumulation','done']) {
  const buffer=m.namespace.buffers.find(b=>b.d.label==='phase3-bounded-production-pixel-'+label+'-buffer');
  assert.ok(buffer.d.usage&context.GPUBufferUsage.COPY_SRC,'isolated state observation must have COPY_SRC');
}
const saved=JSON.parse(JSON.stringify(result));
assert.equal(api.verifyInteractiveSmallDiagnosticRecord(saved,prepared).status,'structurally-verified');
for(const mutate of [r=>r.request.binding.revision++,r=>r.expectedRows[0].expected.stages.projectedCenter.values[0]++,
  r=>r.observed.compositingPolicy.appliedMode='NEW-OFF',r=>r.observed.compositingPolicy.alphaCap=1,
  r=>r.indices.reverse(),r=>r.inputContract.sourceIndices.reverse(),r=>r.observed.raster.pop(),r=>r.observed.rgbaPadded.pop(),r=>r.cleanupCompleted=false]){
  const bad=copy(saved);mutate(bad);assert.throws(()=>api.verifyInteractiveSmallDiagnosticRecord(bad,prepared));
}
console.log(JSON.stringify({status:'pass',actualNativeDiagnosticGraph:true,independentProjection:true,
  jsonReadback:true,productionDeviceUsed:false,shaderExecuted:false,numericalAcceptance:false}));

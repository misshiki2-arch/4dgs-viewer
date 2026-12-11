import { fullCheck, fullScenePlan, fullChunkRange } from './common_4dgs_full_scene.js';
import { assertProductionStateWorkset } from './webgpu_4d_state_evaluator.js';
import {assertContinuousWorkset} from './webgpu_production_workset_owner.js';
import {continuousSelection,continuousCapAllocation} from './common_4dgs_continuous_contract.js';
import {requireContinuousCap,submitContinuousCapGate,markContinuousCapCompleted} from './webgpu_continuous_cap.js';
import { PRODUCTION_TILE_EXECUTION_PLAN_STATUS as STATUS,
  PRODUCTION_TILE_EXECUTION_PLAN_WORD as WORD } from './common_4dgs_production_tile_execution_plan_contracts.js';

const owners=new WeakMap();
let serial=0;
export function createFullTileInput(device,raw,resourceOwner=null,selection=null) {
  if(selection)fullCheck(JSON.stringify(selection)===JSON.stringify(continuousSelection(raw.N,selection.stride,selection.maxVisible)),'candidate-selection');
  const plan=fullScenePlan(selection?.candidateCount??raw.count??raw.N,device.limits);
  const capAllocation=selection?continuousCapAllocation(plan,selection):null;
  const owned=[];
  const allocator=resourceOwner??device;
  try {
    const texture=allocator.createTexture({label:'full-scene-tile-input',format:'rgba32float',
      size:{width:plan.width,height:plan.height},usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING});
    owned.push(texture);
    const writeTexture=selection&&selection.visibleLimit<plan.recordCount?allocator.createTexture({label:'continuous-uncapped-tile-input',
      format:'rgba32float',size:{width:plan.width,height:plan.height},usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING}):null;
    if(writeTexture)owned.push(writeTexture);
    // Last four words: evaluated, duplicate, missing, out-of-range.
    const coverageBuffer=allocator.createBuffer({label:'full-scene-coverage',size:(plan.coverageWords+4)*4,
      usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
    owned.push(coverageBuffer);
    const owner=Object.freeze({texture,coverageBuffer,plan,recordCount:plan.recordCount,...(selection?{selection,writeTexture,capAllocation}:{}),
      resourceIdentity:`full-tile-input-${++serial}`,sourceWorksetResourceIdentity:`full-workset-${serial}`,
      contractVersion:'full-tile-input-v1'});
    owners.set(owner,{device,raw,resourceOwner,next:0,pending:null,sealed:false,failed:false});return owner;
  } catch(error) {if(!resourceOwner)for(const resource of owned)resource.destroy();throw error;}
}
export function beginFullTileWrite(owner,device,raw,workset,state) {
  const o=owners.get(owner);
  fullCheck(o&&o.device===device&&o.raw===raw&&!o.failed&&!o.sealed&&!o.pending,'destination-owner');
  const range=fullChunkRange(owner.plan,o.next);
  assertProductionStateWorkset(state,workset,device,raw);
  if(owner.selection) {
    const a=assertContinuousWorkset(workset,raw,device);
    fullCheck(a.start===range.start&&a.count===range.count&&a.selection===owner.selection,'candidate-destination-range');
  } else fullCheck(workset.candidateIndices.length===range.count&&workset.candidateIndices[0]===range.start&&
    workset.contract.sceneRecordCount===owner.recordCount,'destination-range');
  o.pending=range;return range;
}
export function finishFullTileWrite(owner,range,success) {
  const o=owners.get(owner);
  fullCheck(o?.pending===range,'write-completion-owner');
  o.failed=!success;o.pending=null;if(success)o.next++;
}
export function sealFullTileInput(owner) {
  const o=owners.get(owner);
  fullCheck(o&&!o.failed&&!o.pending&&!o.sealed&&o.next===owner.plan.chunkCount,'incomplete-chunks');
  requireContinuousCap(owner,o.device);
  o.sealed=true;return owner;
}
export function assertFullTileInput(owner,device) {
  const o=owners.get(owner);
  fullCheck(o&&o.device===device&&o.sealed&&!o.failed,'unverified-tile-input');return owner;
}

// Ownership lasts through the terminal copy; in-flight use starts only at an
// actual coverage submission. Count/sort alone must not re-mark this buffer.
export function markFullCoverageSubmitted(owner,device) {
  assertFullTileInput(owner,device);
  owners.get(owner).resourceOwner?.submitted([owner.coverageBuffer]);
}
export function markFullCoverageCompleted(owner,device) {
  assertFullTileInput(owner,device);
  owners.get(owner).resourceOwner?.completed([owner.coverageBuffer]);
  markContinuousCapCompleted(owner);
}

// After finalizePlan, before indirect generation/scatter: no later ready write
// may erase a coverage failure. Queue order, not a mapped CPU decision, gates it.
export function submitFullCoverageGate(device,owner,planBuffer) {
  assertFullTileInput(owner,device);
  const n=owner.recordCount,w=owner.plan.coverageWords;
  const shader=device.createShaderModule({label:'full-scene-coverage-gate',code:`
@group(0) @binding(0) var<storage,read_write> coverage: array<atomic<u32>>;
@group(0) @binding(1) var<storage,read_write> plan: array<atomic<u32>>;
@compute @workgroup_size(64) fn validateCoverage(@builtin(global_invocation_id) id:vec3u) {
 if(id.x>=${w}u){return;}
 var expected=0xffffffffu;
 if(id.x==${w-1}u){expected=${n%32===0?'0xffffffff':(2**(n%32)-1)}u;}
 let bits=atomicLoad(&coverage[id.x]);
 let missing=countOneBits(expected & ~bits);
 let extra=countOneBits(bits & ~expected);
 atomicAdd(&coverage[${w+2}u],missing);
 atomicAdd(&coverage[${w+3}u],extra);
 if(missing!=0u||extra!=0u||atomicLoad(&coverage[${w}u])!=${n}u||
    atomicLoad(&coverage[${w+1}u])!=0u||atomicLoad(&coverage[${w+3}u])!=0u){
   atomicStore(&plan[${WORD.status}u],${STATUS.executionFailure}u);
 }
}`});
  const pipeline=device.createComputePipeline({layout:'auto',compute:{module:shader,entryPoint:'validateCoverage'}});
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
    {binding:0,resource:{buffer:owner.coverageBuffer}},{binding:1,resource:{buffer:planBuffer}}]});
  const encoder=device.createCommandEncoder({label:'full-scene-coverage-before-indirect'}),pass=encoder.beginComputePass();
  pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(w/64));pass.end();
  const commands=[encoder.finish()];
  markFullCoverageSubmitted(owner,device);
  device.queue.submit(commands);
  submitContinuousCapGate(device,owner,planBuffer);
}

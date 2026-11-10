import {buildPopulationSemanticComparisonInputContract,buildPopulationSemanticDiagnosticWorksetResourceIdentity} from './common_4dgs_population_semantic_comparison_contracts.js';
// Explicit, bounded diagnostic entry only. Never wired into the Viewer loop.
// The verified scene supplies <=16 rows; its range/time/camera remain bound to
// the independent pre-render request. A new device owns all diagnostic work.
import {assertInteractiveFrameScope,validateInteractiveFrame} from './common_4dgs_interactive_profile.js';
import {resolveCompositingPolicy} from './common_4dgs_compositing_policy.js';
import {equalInteractive as equal,freezeInteractive as freeze} from './common_4dgs_interactive_camera.js';
import {buildPopulationAlignedSemanticExpectedRecord} from './webgpu_population_aligned_semantic_comparison.js';
import {buildWebGpu4DStatePositionsForCandidates} from './webgpu_4d_state_evaluator.js';
import {buildNativeWebGpuProductionTileInput} from './webgpu_production_tile_input.js';
import {observePopulationRasterSemanticCompanion} from './webgpu_population_raster_semantic_observer.js';
import {buildWebGpuGpuOwnedTileListLayout} from './webgpu_gpu_owned_tile_list_layout.js';
import {executeBoundedProductionTileSortAndCompositor} from './webgpu_bounded_tile_sort_and_compositor.js';
import {POPULATION_SEMANTIC_EVIDENCE_FLOAT_STRIDE,POPULATION_RASTER_SEMANTIC_COMPANION_FLOAT_STRIDE}
  from './common_4dgs_population_semantic_comparison_contracts.js';
const SCHEMA='interactive-small-diagnostic-v2';
const check=(ok,reason)=>{if(!ok)throw Error('interactive-small:'+reason);};
async function readDiagnosticBuffer(device,source,bytes,Type=Float32Array){
  check(Number.isSafeInteger(bytes)&&bytes>0&&bytes<=16*1024*1024,'readback-bound');
  const readback=device.createBuffer({size:bytes,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  const encoder=device.createCommandEncoder();encoder.copyBufferToBuffer(source,0,readback,0,bytes);
  device.queue.submit([encoder.finish()]);await readback.mapAsync(GPUMapMode.READ);
  const values=Array.from(new Type(readback.getMappedRange().slice(0)));
  readback.unmap();readback.destroy();return values;
}
export function prepareInteractiveSmallDiagnostic(token,indices){
  assertInteractiveFrameScope(token);
  check(token.owner.matches(token),'stale-request');
  const binding=token.binding,selection=binding.provenance.selection;
  check(Array.isArray(indices)&&indices.length>0&&indices.length<=16&&new Set(indices).size===indices.length&&
    indices.every((i,j)=>(j===0||indices[j-1]<i)&&Number.isSafeInteger(i)&&i>=selection.start&&i<selection.start+selection.count),'row-range');
  const projectionParams=new Float32Array(binding.camera.projectionValues);
  validateInteractiveFrame({raw:token.raw,buildConfig:binding.config,projectionData:projectionParams,
    canvasWidth:1280,canvasHeight:720,backgroundGray:0,
    productionResidentSelectionRequest:{mode:'range',rangeStart:selection.start,rangeCount:selection.count}},token);
  const expectedRows=indices.map(srcIndex=>{
    const expected=buildPopulationAlignedSemanticExpectedRecord({raw:token.raw,srcIndex,buildConfig:binding.config,projectionParams,rasterConvention:'native-center-depth'});
    // Invalid projected stages (e.g. depth zero) remain explicitly invalid;
    // represent unavailable scalars as null, not JSON's implicit NaN conversion.
    for(const stage of Object.values(expected.stages??{}))if(Array.isArray(stage.values)){
      check(!stage.valid||stage.values.every(Number.isFinite),'nonfinite-valid-stage');
      if(!stage.valid)stage.values=stage.values.map(x=>Number.isFinite(x)?x:null);
    }
    return {srcIndex,expected};
  });
  check(expectedRows.every(r=>r.expected.valid),'expected-input');
  const inputContract=buildPopulationSemanticComparisonInputContract({rangeStart:selection.start,rangeCount:indices.length,
    sourceIndices:indices,selection,sceneInputIdentity:binding.provenance.asset,spl4InputIdentity:binding.provenance.asset.spl4,
    populationContractIdentity:selection,buildConfig:binding.config,cameraIdentity:token.cameraIdentity,
    projectionIdentity:binding.camera.projectionValues,timeIdentity:binding.provenance.time});
  check(inputContract.status==='ready','mapping-contract');
  return freeze({schema:SCHEMA,inputContract,sourceWorksetResourceIdentity:buildPopulationSemanticDiagnosticWorksetResourceIdentity(inputContract),request:structuredClone(token.request),indices:[...indices],
    viewport:[1280,720],expectedRows,productionDeviceUsed:false,accepted:false});
}
export async function runInteractiveSmallDiagnostic(options={}){
  check(Object.keys(options).every(k=>['token','indices','executionAuthorized','requestAdapter'].includes(k)),'options');
  check(options.executionAuthorized===true,'authorization');
  const {token,indices,requestAdapter=()=>navigator.gpu.requestAdapter()}=options;
  const prepared=prepareInteractiveSmallDiagnostic(token,indices); // before any GPU/await
  const raw=token.raw,candidateIndices=new Uint32Array(prepared.indices),rawXyzOpacity=new Float32Array(indices.length*4);
  candidateIndices.forEach((src,i)=>rawXyzOpacity.set([
    ...Array.from(raw.xyz.slice(src*raw.xyzDim,src*raw.xyzDim+3)),raw.opacity[src*raw.opacityDim]],i*4));
  const projectionParams=new Float32Array(token.binding.camera.projectionValues),buildConfig=token.binding.config;
  const sourceIdentity=prepared.sourceWorksetResourceIdentity;
  let device=null;
  const result={...prepared,status:'blocked',observed:null,cleanupCompleted:false};
  try {
    const adapter=await requestAdapter();check(adapter,'adapter');
    device=await adapter.requestDevice({label:'step123-isolated-small-diagnostic',requiredLimits:{maxStorageBuffersPerShaderStage:8}});
    check(device&&token.owner.matches(token),'device-or-stale-request');
    const args={device,raw,candidateIndices,rawXyzOpacity,buildConfig,projectionParams};
    const observed=await buildWebGpu4DStatePositionsForCandidates({...args,readbackPolicy:'diagnostic',populationSemanticDiagnostic:true});
    check(observed.populationSemanticIntermediateReadback?.length>0,'evaluator-observation');
    const state=await buildWebGpu4DStatePositionsForCandidates({...args,readbackPolicy:'none',keepGpuResources:true,
      sourceWorksetResourceIdentity:sourceIdentity});
    check(state.gpuResources,'state-resource');
    const tile=await buildNativeWebGpuProductionTileInput({device,workset:{candidateIndices,contract:{resourceIdentity:sourceIdentity}},
      stateGpuResources:state.gpuResources,projectionParams});
    check(tile.contract.tileAwareRenderInputReady,'tile-input');
    const raster=await observePopulationRasterSemanticCompanion({device,tileInputResource:tile.gpuResource,
      expectedSourceWorksetResourceIdentity:sourceIdentity,canvasWidth:1280,canvasHeight:720});
    const layout=await buildWebGpuGpuOwnedTileListLayout({device,tileInputResource:tile.gpuResource,
      canvasWidth:1280,canvasHeight:720,tileSize:16,sourceTileAwareRenderInputContract:tile.contract,keepGpuResources:true});
    check(layout.contract.gpuOwnedTileListLayoutReady,'layout');
    const output=await executeBoundedProductionTileSortAndCompositor({device,resources:layout.gpuResources,
      outputWidth:1280,outputHeight:720,diagnosticStateObservation:true,
      compositingPolicy:resolveCompositingPolicy({interactiveScope:token,requestIdentity:token.requestIdentity})});
    check(output.compositingPolicy.executed&&token.owner.matches(token),'completion');
    const orderedReferences=await readDiagnosticBuffer(device,output.orderedReferenceBuffer,output.orderedReferenceBufferBytes);
    const tileTable=await readDiagnosticBuffer(device,layout.gpuResources.tileTableBuffer,layout.gpuResources.tileCount*16);
    check(token.owner.matches(token),'changed-during-readback');
    // GPU arrays are observations; never used as expected or production control.
    result.observed={semantic:Array.from(observed.populationSemanticIntermediateReadback),
      raster:Array.from(raster.evidence),rasterContract:raster.contract,
      rgbaPadded:Array.from(output.textureReadback),bytesPerRow:output.bytesPerRow,
      orderingSummary:Array.from(output.orderingSummaryRaw),executionPlan:Array.from(output.executionPlanRaw),
      orderedReferences,tileTable,
      accumulation:await readDiagnosticBuffer(device,output.accumulationBuffer,1280*720*16),
      done:await readDiagnosticBuffer(device,output.doneBuffer,1280*720*4,Uint32Array),
      compositorSummary:Array.from(output.compositorSummary),
      compositingPolicy:output.compositingPolicy};
    check(token.owner.matches(token),'changed-during-state-readback');
    result.status='observed-requires-independent-comparison';
  } catch(error){result.failure={name:error.name,message:String(error.message).slice(0,256)};}
  finally {if(device){device.destroy();result.cleanupCompleted=true;}}
  return result;
}
export function verifyInteractiveSmallDiagnosticRecord(saved,expectedPrepared){
  check(saved?.schema===SCHEMA&&expectedPrepared?.schema===SCHEMA,'schema');
  for(const key of ['request','indices','viewport','expectedRows','inputContract','sourceWorksetResourceIdentity'])check(equal(saved[key],expectedPrepared[key]),'binding:'+key);
  check(saved.productionDeviceUsed===false&&saved.accepted===false&&saved.cleanupCompleted===true&&
    saved.status==='observed-requires-independent-comparison','completion');
  const o=saved.observed,n=expectedPrepared.indices.length;
  check(o&&Array.isArray(o.semantic)&&o.semantic.length===n*POPULATION_SEMANTIC_EVIDENCE_FLOAT_STRIDE&&o.semantic.every(Number.isFinite),'semantic-layout');
  check(Array.isArray(o.raster)&&o.raster.length===n*POPULATION_RASTER_SEMANTIC_COMPANION_FLOAT_STRIDE&&o.raster.every(Number.isFinite),'raster-layout');
  check(o.bytesPerRow===1280*4&&Array.isArray(o.rgbaPadded)&&o.rgbaPadded.length===1280*720*4&&
    o.rgbaPadded.every(x=>Number.isInteger(x)&&x>=0&&x<=255),'image-layout');
  check(o.compositingPolicy?.executed===true&&o.compositingPolicy.requestIdentity===saved.request.requestIdentity&&
    o.compositingPolicy.schema==='adopted-interactive-compositing-policy-v1'&&o.compositingPolicy.purpose==='interactive'&&
    o.compositingPolicy.requestedMode==='NEW-ON'&&o.compositingPolicy.appliedMode==='NEW-ON'&&
    o.compositingPolicy.cameraIdentity===saved.request.cameraIdentity&&
    o.compositingPolicy.scopeIdentity===saved.request.binding.provenance.scopeIdentity&&
    o.compositingPolicy.mathVersion==='cuda-aligned-composite-v1'&&o.compositingPolicy.onPathExecuted===true&&
    o.compositingPolicy.alphaCap===Math.fround(.99)&&o.compositingPolicy.alphaSkipBelow===Math.fround(1/255)&&
    o.compositingPolicy.terminationBelow===Math.fround(1e-4),'policy');
  check(Array.isArray(o.orderedReferences)&&o.orderedReferences.length>0&&o.orderedReferences.length<=4194304&&
    o.orderedReferences.length%4===0&&o.orderedReferences.every(Number.isFinite)&&
    Array.isArray(o.tileTable)&&o.tileTable.length===80*45*4&&o.tileTable.every(Number.isFinite),'order-layout');
  check(o.accumulation?.length===1280*720*4&&o.accumulation.every(Number.isFinite)&&
    o.done?.length===1280*720&&o.done.every(v=>v===0||v===1),'accumulation-layout');
  return {status:'structurally-verified',numericalAcceptance:false,productionDeviceUsed:false};
}

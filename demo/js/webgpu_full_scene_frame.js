import {continuousDetailSink} from './common_4dgs_continuous_detail.js';
import {timestampHandle} from './webgpu_continuous_timestamp.js';
import {FULL_MANUAL_PROFILE,FULL_MANUAL_RECEIPT} from './common_4dgs_full_manual_contract.js';
import {CONTINUOUS_PROFILE,CONTINUOUS_RECEIPT} from './common_4dgs_continuous_contract.js';
import {assertContinuousToken} from './common_4dgs_continuous.js';
import {selectContinuousWorkset} from './webgpu_production_workset_owner.js';
import {applyContinuousCap} from './webgpu_continuous_cap.js';
import {assertFullManualToken} from './common_4dgs_full_manual.js';
import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';
import { deviceLifetime } from './webgpu_device_lifetime.js';
import { FULL_PROFILE, FULL_RECEIPT, fullCheck, fullChunkRange } from './common_4dgs_full_scene.js';
import { selectActiveProductionResidentWorkset } from './webgpu_production_workset_owner.js';
import { buildWebGpu4DStatePositionsForCandidates } from './webgpu_4d_state_evaluator.js';
import { createFullTileInput, sealFullTileInput } from './webgpu_full_tile_input.js';
import { buildNativeWebGpuProductionTileInput } from './webgpu_production_tile_input.js';
import { buildWebGpuGpuOwnedTileListLayout } from './webgpu_gpu_owned_tile_list_layout.js';
import { buildWebGpuTileListCompositor } from './webgpu_tile_list_compositor.js';
import { createFrameResourceOwner } from './webgpu_submission_cleanup.js';

export async function runFullSceneFrame({device,raw,buildConfig,projectionContract,canvasWidth,canvasHeight,
  viewerCanvasState,metadata,adoptedBundle,compositingPolicy,interactiveScope=null,latency=null}) {
  const manual=compositingPolicy.profile===FULL_MANUAL_PROFILE;
  const continuous=compositingPolicy.profile===CONTINUOUS_PROFILE;
  fullCheck(manual||continuous||compositingPolicy.profile===FULL_PROFILE,'profile');
  if(manual)assertFullManualToken(interactiveScope);
  if(continuous)assertContinuousToken(interactiveScope);
  const detail=continuous?continuousDetailSink(latency?.detail):null;
  const gpuObservation=continuous?timestampHandle(latency?.gpuObservation,device):null;
  const lifetime=deviceLifetime(device);
  const current=()=>{fullCheck(!lifetime.queueUnknown,'queue-completion-unknown');fullCheck(!lifetime.lost,'device-lost');if(viewerCanvasState?.isCurrentScene?.()!==true){if(manual||continuous)throw new InteractiveSuperseded('full-frame');fullCheck(false,'stale-request');}};
  const owner=createFrameResourceOwner(device);
  let stage='initial-allocation',failure=null;
  try {
    current();owner.openScopes();
    const selection=continuous?interactiveScope.binding.selection:null;
    const destination=createFullTileInput(device,raw,owner,selection);
    await owner.checkErrors();
    stage='state-chunks';latency?.start('allChunksHost');
    for(let ordinal=0;ordinal<destination.plan.chunkCount;ordinal++) {
      current();
      const range=fullChunkRange(destination.plan,ordinal);
      const workset=continuous?selectContinuousWorkset({raw,device,selection,start:range.start,count:range.count}):selectActiveProductionResidentWorkset({raw,device,canvasWidth,canvasHeight,
        productionResidentSelectionRequest:{mode:'range',rangeStart:range.start,rangeCount:range.count},cache:false});
      fullCheck(workset.contract.residentWorksetReady===true,'chunk-workset');
      let state=null,chunkFailure=null;
      const chunkOwner=createFrameResourceOwner(device);
      try {
        state=await buildWebGpu4DStatePositionsForCandidates({device,raw,candidateIndices:workset.candidateIndices,
          rawXyzOpacity:workset.rawXyzOpacity,buildConfig,projectionParams:projectionContract.data,
          readbackPolicy:'none',keepGpuResources:true,sourceWorksetResourceIdentity:workset.contract.resourceIdentity,
          sourceWorkset:workset});
        fullCheck(!!state.gpuResources,'state-resource');
        chunkOwner.adopt([state.gpuResources.statePositionBuffer,state.gpuResources.renderAttributeBuffer,
          state.gpuResources.footprintPayloadBuffer]);
        current();
        owner.submitted();chunkOwner.submitted();
        await buildNativeWebGpuProductionTileInput({device,raw,workset,stateGpuResources:state.gpuResources,
          projectionParams:projectionContract.data,fullDestination:destination});
        owner.completed();chunkOwner.completed();current();
      } catch(error){chunkFailure=error;throw error;} finally {
        await chunkOwner.release(chunkFailure);
      }
    }
    latency?.end('allChunksHost');
    stage='candidate-cap';current();
    if(detail){if(destination.selection?.visibleLimit<destination.plan.recordCount)detail.start('capHost');else detail.skip('capHost');}
    await applyContinuousCap(device,destination,owner);
    if(detail&&destination.selection?.visibleLimit<destination.plan.recordCount)detail.end('capHost');current();
    stage='global-layout';sealFullTileInput(destination);latency?.start('globalLayoutHost');
    // Count uses the texture. Coverage is borrowed later at its own submit.
    owner.submitted([destination.texture]);
    const tileList=await buildWebGpuGpuOwnedTileListLayout({device,tileInputResource:destination,
      canvasWidth,canvasHeight,tileSize:16,keepGpuResources:true,detail});
    const r=tileList.gpuResources;
    const layoutResources=r?[r.tileTableBuffer,r.referenceListBuffer,r.tileChunkTableBuffer,r.executionPlanBuffer,
      r.compositorIndirectBuffer,...r.transientBuffers]:[];
    owner.adopt(layoutResources);
    owner.completed();
    fullCheck(tileList.contract.gpuOwnedTileListLayoutReady===true,'layout');
    current();
    latency?.end('globalLayoutHost');
    stage='global-composite-presentation';latency?.start('globalCompositeAndPresentationHost');
    // Retain ownership of every layout output, but mark only the inputs borrowed
    // by sort/composite bindings, indirect dispatch and the terminal plan copy.
    // Coverage records its own submissions; the chunk table's use ended in layout.
    owner.submitted([destination.texture,r.tileTableBuffer,r.referenceListBuffer,
      r.executionPlanBuffer,r.compositorIndirectBuffer]);
    const compositor=await buildWebGpuTileListCompositor({device,gpuOwnedTileListLayout:tileList,
      canvasWidth,canvasHeight,viewerCanvasState,metadata,compositingPolicy,normalObservation:true,latency:detail,gpuObservation});
    owner.completed();current();latency?.end('globalCompositeAndPresentationHost');
    fullCheck(compositor.normalReceipt?.schema===(continuous?CONTINUOUS_RECEIPT:manual?FULL_MANUAL_RECEIPT:FULL_RECEIPT),'normal-completion');
    const receipt={...compositor.normalReceipt,profile:compositingPolicy.profile,scopeIdentity:compositingPolicy.scopeIdentity,
      requestIdentity:compositingPolicy.requestIdentity,asset:adoptedBundle.external,assetCoverage:adoptedBundle.coverage,
      selection:selection??adoptedBundle.selection,...(manual||continuous?{request:interactiveScope.request}: {frame:adoptedBundle.frame}),config:{...buildConfig},
      projection:Array.from(projectionContract.data),allocation:destination.plan,
      fullPopulationEvaluated:!continuous||selection.stride===1,sceneFullyResident:false,peakResidentRecords:destination.plan.peakResidentRecords,
      ...(continuous?{exactFullOutput:selection.stride===1&&selection.maxVisible>=selection.sourceRecords&&buildConfig.renderScale===1,
        presentationExtent:interactiveScope.binding.presentation,capAllocation:destination.capAllocation}:{}),
      compositingPolicy:compositor.compositingPolicy};
    const snapshot={schema:continuous?'adopted-continuous-snapshot-v1':manual?'adopted-full-manual-snapshot-v1':'adopted-full-capture-snapshot-v1',status:'ready',
      ...(continuous?{receipt}:{fullReceipt:receipt}),
      compositingPolicy:receipt.compositingPolicy,productionIdentity:receipt.productionIdentity};
    return {status:'ok',fullNormalReceipt:receipt,...(manual||continuous?{normalReceipt:receipt}:{}),
      webgpuProductionFrameDataPathContract:{contractVersion:'adopted-full-frame-v1',productionEvaluationInputContract:snapshot},
      webgpuProductionPresentationEvidence:{schemaVersion:'phase3-production-presentation-frame-evidence-v1',
        productionFrameCompleted:true,viewerCanvasPresented:true,knownNonblank:null,completedAtMs:performance.now()}};
  } catch(error) {
    failure=error;error.fullSceneStage=stage;error.fullSceneRequestIdentity=compositingPolicy.requestIdentity;throw error;
  } finally {
    detail?.start('frameRelease');
    await owner.release(failure);
    detail?.end('frameRelease');
  }
}

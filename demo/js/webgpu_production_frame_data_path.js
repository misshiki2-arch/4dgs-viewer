import {isFullManualScene,validateFullManualFrame} from './common_4dgs_full_manual.js';
import {isContinuousScene,validateContinuousFrame} from './common_4dgs_continuous.js';
import { runFullSceneFrame } from './webgpu_full_scene_frame.js';
import { isFullAdoptedScene } from './common_4dgs_normal_on.js';
import { releaseSubmittedFrameResources } from './webgpu_submission_cleanup.js';
import { prepareInteractiveSmallDiagnostic } from './webgpu_interactive_small_diagnostic.js';
import { createNormalOutputDiagnosticOwner } from './webgpu_normal_output_diagnostic.js';
import { InteractiveSuperseded } from './common_4dgs_interactive_operations.js';
import {
  buildNativeWebGpuProductionFrameDataPathContract,
  buildProductionEvaluationInputContract
} from './common_4dgs_production_frame_data_contracts.js';
import { validateAdoptedFrame } from './common_4dgs_adopted_bundle.js';
import { resolveCompositingPolicy, validateCompositingResources } from './common_4dgs_compositing_policy.js';
import { normalFrameScope } from './common_4dgs_normal_on.js';
import { isInteractiveAdoptedScene, validateInteractiveFrame } from './common_4dgs_interactive_profile.js';
import {
  buildWebGpuPhase3BackendBoundaryContract
} from './common_4dgs_record_contracts.js';
import {
  buildWebGpuProjectionContract
} from './common_4dgs_projection_contracts.js';
import {
  buildWebGpu4DStatePositionsForCandidates
} from './webgpu_4d_state_evaluator.js';
import {
  buildWebGpuGpuOwnedTileListLayout
} from './webgpu_gpu_owned_tile_list_layout.js';
import {
  buildWebGpuTileListCompositor
} from './webgpu_tile_list_compositor.js';
import {
  buildWebGpuTileCompositorFrameImplementation,
  WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION_MODE
} from './webgpu_tile_compositor_frame_implementation.js';
import {
  selectActiveProductionResidentWorkset
} from './webgpu_production_workset_owner.js';
import {
  buildNativeWebGpuProductionTileInput
} from './webgpu_production_tile_input.js';

export const NATIVE_WEBGPU_PRODUCTION_FRAME_DATA_PATH_MODE =
  'native-webgpu-production-frame-data-path';

const deviceCache = new WeakMap();
const probeCanvases = new WeakSet();
const productionCanvases = new WeakSet();
const timestampSessions = new WeakMap();

// Explicitly called before the first production acquisition, never by probes.
export function optInProductionTimestamps(canvas,session) {
  if(!canvas||!session||typeof session!=='object'||probeCanvases.has(canvas)||timestampSessions.has(canvas))
    throw Error('production-timestamp:session');
  const cached=deviceCache.get(canvas);
  const entry={session,started:productionCanvases.has(canvas),resource:cached??null,failure:null,
    capability:{requested:false,adapterSupported:cached?.adapter?.features?.has('timestamp-query')===true,
      deviceEnabled:cached?.device?.features?.has('timestamp-query')===true,
      deviceIdentity:crypto.randomUUID(),sessionIdentity:crypto.randomUUID(),status:cached?'cached-device-unavailable':'not-created'}};
  timestampSessions.set(canvas,entry);
  return structuredClone(entry.capability);
}
export function productionTimestampResource(canvas,session) {
  const entry=timestampSessions.get(canvas);
  if(!entry||entry.session!==session)return null;
  return {device:entry.resource?.device??null,session:entry.session,capability:structuredClone(entry.capability)};
}

// Explicit future probe entry only; never a Viewer render-loop branch. A probe
// claims a fresh canvas and uses the same private production device/loss owner.
export async function createNormalOutputDiagnostic({token,prepared,canvas,executionAuthorized=false}={}) {
  if(executionAuthorized!==true||!canvas||productionCanvases.has(canvas)||deviceCache.has(canvas)||probeCanvases.has(canvas)||
    JSON.stringify(prepareInteractiveSmallDiagnostic(token,prepared?.indices))!==JSON.stringify(prepared))
    throw Error('normal-probe:admission');
  probeCanvases.add(canvas);
  const resource=await acquireProductionDevice({canvas});
  if(!resource)throw Error('normal-probe:device-unavailable');
  try{return createNormalOutputDiagnosticOwner({token,prepared,canvas,resource});}
  catch(error){resource.device.destroy();throw error;}
}

async function acquireProductionDevice(viewerCanvasState) {
  const canvas = viewerCanvasState?.canvas ?? null;
  if(canvas)productionCanvases.add(canvas);
  const observation=canvas&&!probeCanvases.has(canvas)?timestampSessions.get(canvas):null;
  if(observation?.failure)throw observation.failure;
  if(observation?.resource)return observation.resource; // Never replace a measured device after loss.
  const cached = canvas ? deviceCache.get(canvas) : null;
  if (cached && cached.lost !== true) return cached;
  if (typeof navigator === 'undefined' || !navigator.gpu) return null;
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return null;
  let device;
  if(observation&&!observation.started){
    observation.started=true;
    observation.capability.adapterSupported=adapter.features?.has('timestamp-query')===true;
    observation.capability.requested=observation.capability.adapterSupported;
    try {device=observation.capability.requested?await adapter.requestDevice({requiredFeatures:['timestamp-query']}):await adapter.requestDevice();}
    catch(error){observation.failure=error;observation.capability.status='device-request-failed';throw error;}
    observation.capability.deviceEnabled=device.features?.has('timestamp-query')===true;
    observation.capability.status=observation.capability.deviceEnabled&&observation.capability.requested?'enabled':'feature-unavailable';
  }else device=await adapter.requestDevice();
  const resource = { adapter, device, lost: false };
  if(observation)observation.resource=resource;
  if (canvas) {
    deviceCache.set(canvas, resource);
    if (device.lost && typeof device.lost.then === 'function') {
      device.lost.then(() => {
        resource.lost = true;
        if (deviceCache.get(canvas) === resource) deviceCache.delete(canvas);
      });
    }
  }
  return resource;
}

function unavailableResult(reason, worksetContract = null) {
  return {
    status: 'blocked',
    reason,
    computeMode: NATIVE_WEBGPU_PRODUCTION_FRAME_DATA_PATH_MODE,
    productionResidentWorksetContract: worksetContract,
    webgpuProductionFrameDataPathContract:
      buildNativeWebGpuProductionFrameDataPathContract({
        status: 'blocked',
        worksetContract,
        reason
      })
  };
}

export async function runNativeWebGpuProductionFrameDataPath({
  raw,
  camera,
  screenSpaceCamera = null,
  canvasWidth = 0,
  canvasHeight = 0,
  buildConfig = {},
  viewerCanvasState = null,
  productionResidentSelectionRequest = null,
  metadata = null,
  interactiveScope = null,
  normalObservation = false,
  latency = null
} = {}) {
  latency = normalObservation ? latency : null;
  buildConfig = Object.freeze({...buildConfig});
  viewerCanvasState = {...viewerCanvasState,
    schedulerFrameState: viewerCanvasState?.schedulerFrameState == null ? null :
      structuredClone(viewerCanvasState.schedulerFrameState)};
  if (!raw || !camera || canvasWidth <= 0 || canvasHeight <= 0) {
    return unavailableResult('native-production-frame-input-unavailable');
  }
  const renderScale = Number.isFinite(buildConfig?.renderScale)
    ? Number(buildConfig.renderScale)
    : 1;
  const renderW = Math.max(1, Math.round(canvasWidth * (isContinuousScene(raw)?1:renderScale)));
  const renderH = Math.max(1, Math.round(canvasHeight * (isContinuousScene(raw)?1:renderScale)));
  const sx = canvasWidth / renderW;
  const sy = canvasHeight / renderH;
  const projectionContract = buildWebGpuProjectionContract({
    camera,
    screenSpaceCamera,
    renderW,
    renderH,
    sx,
    sy
  });
  // Reject mismatched adopted inputs before adapter acquisition or dispatch.
  let adoptedBundle, compositingPolicy;
  try {
    const input={raw,buildConfig,projectionData:projectionContract.data,canvasWidth,canvasHeight,
      productionResidentSelectionRequest,backgroundGray:viewerCanvasState?.backgroundGray};
    if(isContinuousScene(raw)) {
      adoptedBundle=validateContinuousFrame(input,interactiveScope);
    } else if(isFullManualScene(raw)) {
      adoptedBundle=validateFullManualFrame(input,interactiveScope);
    } else if(isInteractiveAdoptedScene(raw)) {
      adoptedBundle=validateInteractiveFrame(input,interactiveScope);
    } else {
      if(interactiveScope!==null)throw new Error('interactive:wrong-scene');
      adoptedBundle=validateAdoptedFrame(input);
    }
    const frame = viewerCanvasState?.schedulerFrameState;
    const normalScope = normalFrameScope({raw,buildConfig,projectionData:projectionContract.data,
      canvasWidth,canvasHeight,productionResidentSelectionRequest,
      backgroundGray:viewerCanvasState?.backgroundGray});
    compositingPolicy = resolveCompositingPolicy({
      request: frame?.requestMetadata?.compositingPolicyRequest ?? null,
      adoptedBundle, normalScope, interactiveScope, requestIdentity: frame?.requestIdentity ?? null
    });
  } catch (error) { return unavailableResult(error.message); }
  const deviceResource = await acquireProductionDevice(viewerCanvasState);
  if (!deviceResource?.device) return unavailableResult('native-production-webgpu-device-unavailable');
  const { device } = deviceResource;
  if(normalObservation && (!interactiveScope || viewerCanvasState?.isCurrentScene?.()!==true))
    throw new InteractiveSuperseded('before-native-dispatch');
  // Check added storage resources before any evaluation/layout dispatch.
  validateCompositingResources(device, canvasWidth, canvasHeight);
  if(isFullAdoptedScene(raw)||isFullManualScene(raw))return runFullSceneFrame({device,raw,buildConfig,projectionContract,canvasWidth,canvasHeight,
    viewerCanvasState,metadata,adoptedBundle,compositingPolicy,interactiveScope,latency});
  const workset = selectActiveProductionResidentWorkset({
    raw,
    device,
    canvasWidth,
    canvasHeight,
    productionResidentSelectionRequest
  });
  if (workset.contract?.residentWorksetReady !== true) {
    return unavailableResult(
      workset.contract?.reason ?? 'production-resident-workset-not-ready',
      workset.contract
    );
  }

  const stateResult = await buildWebGpu4DStatePositionsForCandidates({
    latency,
    device,
    raw,
    candidateIndices: workset.candidateIndices,
    rawXyzOpacity: workset.rawXyzOpacity,
    buildConfig,
    projectionParams: projectionContract.data,
    readbackPolicy: 'none',
    keepGpuResources: true,
    sourceWorksetResourceIdentity: workset.contract.resourceIdentity
  });
  if (!stateResult.gpuResources) {
    return unavailableResult(
      'native-production-state-resource-not-ready',
      workset.contract
    );
  }
  let tileInput = null, tileList = null, capacityOverflowDetected = false;
  try {
  tileInput = await buildNativeWebGpuProductionTileInput({
    latency,
    device,
    workset,
    stateGpuResources: stateResult.gpuResources,
    projectionParams: projectionContract.data
  });
  if (tileInput.contract?.tileAwareRenderInputReady !== true) {
    return unavailableResult(
      tileInput.contract?.reason ?? 'native-production-tile-input-not-ready',
      workset.contract
    );
  }

  latency?.start('layoutHost');
  tileList = await buildWebGpuGpuOwnedTileListLayout({
    device,
    tileInputResource: tileInput.gpuResource,
    canvasWidth,
    canvasHeight,
    tileSize: 16,
    sourceTileAwareRenderInputContract: tileInput.contract,
    keepGpuResources: true
  });
  latency?.end('layoutHost');
  capacityOverflowDetected =
    tileList.contract?.tileReferenceCapacityContract
      ?.capacityOverflowDetected === true;
  if (
    capacityOverflowDetected ||
    tileList.contract?.gpuOwnedTileListLayoutReady !== true
  ) {
    const reason = capacityOverflowDetected
      ? 'native-production-tile-list-capacity-overflow-fail-closed'
      : tileList.contract?.reason ?? 'native-production-tile-list-not-ready';
    return {
      ...unavailableResult(reason, workset.contract),
      webgpu4DStateSourceContract: stateResult.contract,
      webgpuGaussianAttributeEvaluationContract:
        stateResult.gaussianAttributeEvaluationContract,
      webgpuGaussianFootprintEvaluationContract:
        stateResult.gaussianFootprintEvaluationContract,
      webgpuTileAwareRenderInputContract: tileInput.contract,
      webgpuGpuOwnedTileListLayoutContract: tileList.contract,
      webgpuProductionFrameDataPathContract:
        buildNativeWebGpuProductionFrameDataPathContract({
          status: 'blocked',
          worksetContract: workset.contract,
          stateResourceIdentity: stateResult.gpuResources.resourceIdentity,
          attributeResourceIdentity:
            `${stateResult.gpuResources.resourceIdentity}:attributes`,
          footprintResourceIdentity:
            `${stateResult.gpuResources.resourceIdentity}:footprint`,
          tileInputResourceIdentity: tileInput.gpuResource.resourceIdentity,
          tileListInputResourceIdentity:
            tileList.gpuResources?.layoutResourceIdentity ?? null,
          compositorInputResourceIdentity:
            tileList.gpuResources?.layoutResourceIdentity ?? null,
          stateRecordCount: stateResult.gpuResources.recordCount,
          tileInputRecordCount: tileInput.gpuResource.recordCount,
          tileReferenceCapacityContract:
            tileList.contract?.tileReferenceCapacityContract ?? null,
          boundedExecutionContract:
            tileList.contract?.boundedExecutionContract ?? null,
          gpuExecutionPlanContract:
            tileList.gpuResources?.executionPlanContract ?? null,
          gpuResourceLineagePreserved: true,
          capacityOverflowDetected,
          capacityOverflowFailClosed: true,
          silentDropAllowed: false,
          compositorSubmitted: false,
          reason
        })
    };
  }

  const compositor = await buildWebGpuTileListCompositor({
    latency,
    normalObservation,
    compositingPolicy,
    device,
    gpuOwnedTileListLayout: tileList,
    canvasWidth,
    canvasHeight,
    viewerCanvasState,
    metadata: {
      ...(metadata ?? {}),
      projectionContract: projectionContract.summary
    }
  });
  if(normalObservation) {
    if(!compositor.normalReceipt)throw Error('interactive:normal-compositor-unavailable');
    const normalReceipt={...compositor.normalReceipt,requestIdentity:interactiveScope.requestIdentity,
      cameraIdentity:interactiveScope.cameraIdentity,input:interactiveScope.binding,
      asset:adoptedBundle.external,coverage:adoptedBundle.coverage};
    return {status:'normal-presented',normalReceipt,observe:async()=>finishStrict(await compositor.observe())};
  }
  return finishStrict(compositor);
  } finally {
    await releaseSubmittedFrameResources(device, [
      stateResult.gpuResources.statePositionBuffer,stateResult.gpuResources.renderAttributeBuffer,
      stateResult.gpuResources.footprintPayloadBuffer,tileInput?.gpuResource?.buffer,
      tileList?.gpuResources?.tileTableBuffer,tileList?.gpuResources?.referenceListBuffer,
      tileList?.gpuResources?.tileChunkTableBuffer,tileList?.gpuResources?.executionPlanBuffer,
      tileList?.gpuResources?.compositorIndirectBuffer,...(tileList?.gpuResources?.transientBuffers??[])
    ]);
  }
  function finishStrict(compositor) {
  capacityOverflowDetected =
    capacityOverflowDetected ||
    compositor.executionPlanObserver?.capacityOverflowDetected === true;
  const compositorSubmitted =
    compositor.contract?.compositorPassSubmitted === true;
  const deterministicState = metadata?.deterministicState ?? {};
  const schedulerFrameState = viewerCanvasState?.schedulerFrameState ?? {};
  const captureFreshnessEvidence =
    compositor.contract?.captureFreshnessEvidence ?? {};
  const productionEvaluationInputContract =
    buildProductionEvaluationInputContract({
      compositingPolicy: compositor.contract?.compositingPolicy ?? null,
      interactiveCamera: interactiveScope?.binding ?? null,
      adoptedBundle,
      assetIdentity: {
        sceneResourceIdentity: workset.contract.sceneResourceIdentity,
        assetSha256:
          raw.assetSha256 ?? raw.sha256 ?? raw.hash ?? null,
        assetSizeBytes: raw.assetSizeBytes ?? raw.sizeBytes ?? null,
        assetSourceKind: raw.assetSourceKind ?? null,
        assetFormat: raw.version === 2 ? 'SPL4-v2' : raw.assetFormat ?? null,
        formatVersion: raw.version ?? null,
        recordCount: raw.count ?? raw.N ?? null,
        dimensions: {
          xyz: raw.xyzDim ?? null,
          rotation: raw.rotationDim ?? null,
          rotationR: raw.rotationRDim ?? null,
          scaleXyz: raw.scaleXYZDim ?? null,
          fDc: raw.fdcDim ?? null,
          fRest: raw.frestDim ?? null,
          opacity: raw.opacityDim ?? null,
          time: raw.tDim ?? null,
          scaleTime: raw.scaleTDim ?? null
        }
      },
      worksetContract: workset.contract,
      buildConfig,
      effectiveRenderScale: renderScale,
      renderWidth: renderW,
      renderHeight: renderH,
      canvasWidth,
      canvasHeight,
      projectionData: projectionContract.data,
      projectionSummary: projectionContract.summary,
      cameraIdentity: {
        cameraLabel:
          deterministicState.datasetCameraLabel ??
          deterministicState.imageName ??
          deterministicState.cudaReferenceLabel ??
          deterministicState.appliedCameraPresetName ??
          null,
        referenceCameraLabel:
          deterministicState.cudaReferenceLabel ??
          deterministicState.datasetCameraLabel ??
          deterministicState.imageName ??
          null,
        datasetFrameNumber:
          deterministicState.datasetFrameNumber ??
          deterministicState.frameNumber ??
          null,
        datasetViewId:
          deterministicState.datasetViewId ??
          deterministicState.viewId ??
          null,
        cameraSource: deterministicState.cameraSource ?? null,
        datasetViewMatrixMode:
          deterministicState.datasetViewMatrixMode ?? null,
        fixedReferenceCameraActivationMode:
          deterministicState.fixedReferenceCameraActivationMode ?? null,
        cameraControlContract:
          deterministicState.cameraControlContract ?? null,
        cameraOrientationPolicy:
          deterministicState.cameraOrientationPolicy ?? null
      },
      timeIdentity: {
        requestedDatasetTime:
          deterministicState.datasetTime ?? deterministicState.time ?? null,
        requestedViewerTime:
          viewerCanvasState?.viewerTimeState?.timeSeconds ?? null,
        actualAppliedTimestamp: buildConfig?.timestamp ?? null
      },
      requestIdentity: {
        schedulerRequestIdentity:
          schedulerFrameState.requestIdentity ?? null,
        schedulerRequestSource: schedulerFrameState.requestSource ?? null,
        sourceRequestIdentity:
          captureFreshnessEvidence.productionSourceRequestIdentity ?? null,
        schedulerFrameIndex:
          schedulerFrameState.schedulerFrameIndex ?? null
      },
      productionIdentity: {
        productionGeneration:
          captureFreshnessEvidence.productionOutputGeneration ?? null,
        presentedGeneration:
          captureFreshnessEvidence.presentedOutputGeneration ?? null,
        productionFrameIdentity:
          captureFreshnessEvidence.productionFrameIdentity ?? null,
        presentedFrameIdentity:
          captureFreshnessEvidence.presentedFrameIdentity ?? null
      },
      orientationIdentity:
        compositor.contract?.presentationCaptureOrientationEvidence ?? null
    });
  const productionFrameDataPathContract =
    buildNativeWebGpuProductionFrameDataPathContract({
      worksetContract: workset.contract,
      stateResourceIdentity: stateResult.gpuResources.resourceIdentity,
      attributeResourceIdentity:
        `${stateResult.gpuResources.resourceIdentity}:attributes`,
      footprintResourceIdentity:
        `${stateResult.gpuResources.resourceIdentity}:footprint`,
      tileInputResourceIdentity: tileInput.gpuResource.resourceIdentity,
      tileListInputResourceIdentity:
        tileList.gpuResources.layoutResourceIdentity,
      compositorInputResourceIdentity:
        tileList.gpuResources.layoutResourceIdentity,
      stateRecordCount: stateResult.gpuResources.recordCount,
      tileInputRecordCount: tileInput.gpuResource.recordCount,
      tileReferenceCapacityContract:
        compositor.tileReferenceCapacityContract ??
        tileList.contract.tileReferenceCapacityContract,
      boundedExecutionContract:
        compositor.contract?.boundedExecutionContract ?? null,
      gpuExecutionPlanContract:
        tileList.gpuResources.executionPlanContract,
      terminalExecutionPlanObserver: compositor.executionPlanObserver ?? null,
      productionEvaluationInputContract,
      cpuReferenceUsedAsProductionInput: false,
      diagnosticReadbackUsedAsProductionInput: false,
      javascriptVisibleSamplesUsedAsProductionInput: false,
      diagnosticMaxRecordsUsedAsProductionLimit: false,
      gpuResourceLineagePreserved:
        tileList.gpuResources.inputResourceIdentity ===
          tileInput.gpuResource.resourceIdentity &&
        tileList.gpuResources.sourceWorksetResourceIdentity ===
          workset.contract.resourceIdentity,
      capacityOverflowDetected,
      capacityOverflowFailClosed: true,
      silentDropAllowed: false,
      compositorSubmitted
    });
  const boundaryContract = buildWebGpuPhase3BackendBoundaryContract({
    dirtyContractReady: true,
    viewerAppGpuNewWebGpuPassResponsibilitiesAdded: false,
    step85RuntimePathPreserved:
      compositor.contract?.tileCompositorReady === true,
    step85TileCompositorPathPreserved:
      compositor.contract?.tileCompositorReady === true,
    step85CurrentTexturePathMaintained:
      compositor.contract?.currentTexturePathMaintained === true,
    step85CurrentTextureConnectionReady:
      compositor.contract?.currentTexturePathMaintained === true,
    step85CurrentTextureReadbackMatchesAdapterOutput:
      compositor.contract?.outputTextureReadbackMatchesSummary === true,
    step85CurrentTexturePreservationSource:
      'native-production-frame-data-path-tile-compositor-contract',
    nextDepthSortBoundaryReady:
      tileList.contract?.nextDepthSortInputReady === true,
    nextFinalCompositorBoundaryReady:
      compositor.contract?.tileCompositorReady === true,
    nextChunkLodStreamingBoundaryReady: false,
    reason: productionFrameDataPathContract.nativeProductionFrameDataPathReady
      ? null
      : productionFrameDataPathContract.reason
  });
  const viewerLifecycle = metadata?.viewerLifecycleIntegrationRequest ?? {};
  const frameImplementation = buildWebGpuTileCompositorFrameImplementation({
    backendImplementationKind:
      viewerLifecycle.backendImplementationKind ??
      WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION_MODE,
    webgpu4DStateSourceContract: stateResult.contract,
    webgpuGaussianAttributeEvaluationContract:
      stateResult.gaussianAttributeEvaluationContract,
    webgpuGaussianFootprintEvaluationContract:
      stateResult.gaussianFootprintEvaluationContract,
    webgpuTileAwareRenderInputContract: tileInput.contract,
    webgpuGpuOwnedTileListLayoutContract: tileList.contract,
    webgpuTileListCompositorContract: compositor.contract,
    webgpuPhase3BackendBoundaryContract: boundaryContract,
    viewerLoopPersistenceContract:
      viewerLifecycle.lastRenderTileCompositorViewerLoopPersistence ?? null,
    viewerLoopRuntimeFatalError:
      viewerLifecycle.lastRenderSchedulerFatalError ?? null
  });


  return {
    status: productionFrameDataPathContract.nativeProductionFrameDataPathReady
      ? 'ok'
      : 'blocked',
    reason: productionFrameDataPathContract.reason ?? 'ok',
    computeMode: NATIVE_WEBGPU_PRODUCTION_FRAME_DATA_PATH_MODE,
    productionResidentWorksetContract: workset.contract,
    webgpuProductionFrameDataPathContract: productionFrameDataPathContract,
    webgpu4DStateSourceContract: stateResult.contract,
    webgpuGaussianAttributeEvaluationContract:
      stateResult.gaussianAttributeEvaluationContract,
    webgpuGaussianFootprintEvaluationContract:
      stateResult.gaussianFootprintEvaluationContract,
    webgpuTileAwareRenderInputContract: tileInput.contract,
    webgpuGpuOwnedTileListLayoutContract: tileList.contract,
    webgpuTileListCompositorContract: compositor.contract,
    webgpuTileListCompositorSummary: {
      compositorSummary: compositor.compositorSummary
    },
    webgpuPhase3BackendBoundaryContract: boundaryContract,
    webgpuTileCompositorFrameImplementation: frameImplementation,
    projectionContract: projectionContract.summary,
    metadata
  };
}
}

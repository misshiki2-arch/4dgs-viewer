import {CONTINUOUS_PROFILE} from './common_4dgs_continuous_contract.js';
import {isContinuousScene,createContinuousSession} from './common_4dgs_continuous.js';
import {createContinuousOperations} from './common_4dgs_continuous_operations.js';
import {createContinuousLatency} from './common_4dgs_continuous_latency.js';
import {saveContinuousPresented} from './common_4dgs_continuous_capture.js';
import {bindContinuousUi} from './viewer_continuous_ui.js';
import {FULL_MANUAL_PROFILE} from './common_4dgs_full_manual_contract.js';
import {isFullManualScene,createFullManualSession} from './common_4dgs_full_manual.js';
import {saveFullManualPresented} from './common_4dgs_full_manual_capture.js';
import {createFullManualLatency} from './common_4dgs_full_manual_latency.js';
import {bindFullManualUi} from './viewer_full_manual_ui.js';
import { isFullAdoptedScene } from './common_4dgs_normal_on.js';
import { fullCaptureRecord } from './common_4dgs_full_capture.js';
import { parseSplat4DV2 } from './splat4d_parser_v2.js';
import { adoptedFrameArguments, adoptedDeterministicState, applyAdoptedUiDefaults, getAdoptedBundleContext } from './common_4dgs_adopted_bundle.js';
import { COMPOSITING_MATH_VERSION } from './common_4dgs_compositing_policy.js';
import {
  fitCameraToRaw,
  computeGaussianDebugState,
  computeGaussianState,
  computeScreenSplat,
  DEFAULT_SINGLE_SPLAT_COMPARE_INPUT
} from './rot4d_math.js';
import { evalSHColor } from './sh_eval.js';
import {
  buildScreenSpaceCameraProxy,
  renderGpuFrame
} from './gpu_renderer.js';
import { getVisibleBuildConfig } from './gpu_visible_builder.js';
import { computeTileGrid } from './gpu_tile_utils.js';
import { buildCandidateInfo } from './gpu_candidate_path_selector.js';
import {
  buildCandidateSubsetInfo,
  buildGpuStubCandidateInfo,
  buildGpuSubsetCandidateInfo
} from './gpu_candidate_builder_gpu_stub.js';
import {
  buildCpuFilteredCandidateInfo,
  buildGpuFirstNCandidateInfo
} from './gpu_candidate_builder_gpu_firstn.js';
import {
  inspectGpuPackedPayloadItem,
  inspectPackedInterleavedTileCompositeItem
} from './gpu_packed_payload_draw_shared.js';
import {
  createGpuInteractionState,
  bindGpuDragInteraction
} from './gpu_interaction_utils.js';
import { buildEffectiveGpuQualityConfig } from './gpu_quality_override_utils.js';
import {
  applyInfoWrapStyle,
  applyPanelResizeStyle,
  ensureTileDebugControls,
  ensureTemporalIndexControls,
  ensureTemporalBucketControls,
  ensureQualityOverrideControls,
  ensurePackedPathControls,
  ensureDebugLogControls,
  ensureDeterministicStateNote,
  setDebugLogText,
  copyDebugLogText
} from './viewer_ui_controls.js';
import {
  loadAndApplyUiState,
  readAndSaveUiState,
  bindUiStatePersistence,
  summarizeUiState
} from './viewer_ui_state.js';
import { createRenderScheduler } from './viewer_render_scheduler.js';
import { createViewerPlayback } from './viewer_playback.js';
import { createViewerFileIO } from './viewer_file_io.js';
import { createViewerScene, applyViewerCameraPresetState } from './viewer_scene_setup.js';
import {
  parseViewerQueryState,
  buildViewerDeterministicSummary,
  applyViewerQueryStateToUi
} from './viewer_query_state.js';
import {
  downloadJsonDebug,
  sanitizePngFileName
} from './debug_download_utils.js';
import {
  sampleCurrentFramebufferStats as sampleFramebufferStatsForCanvas,
  captureSnapshotCanvasFromGpu,
  captureCanvasPngBlob
} from './gpu_framebuffer_debug_utils.js';
import { createGpuTileLiveDebugCapture } from './gpu_tile_live_debug_capture.js';
import {
  buildCandidateComparisonSummary,
  buildVisibleComparisonSummary
} from './gpu_visible_compare_debug.js';
import {
  captureGpuCandidateDryRunVisibleComparison,
  captureGpuCandidateScreenCoarseDryRunVisibleComparison,
  captureGpuCandidateScreenCoarseSweepComparison
} from './gpu_candidate_compare_runner.js';
import { runGpuVisibleRecordDryRun } from './gpu_visible_record_dry_run_runtime.js';
import { runGpuRawVisibleRecordDryRun } from './gpu_visible_record_raw_dry_run_runtime.js';
import { runWebGpuVisibleRecordDryRun } from './webgpu_visible_record_dry_run_runtime.js';
import {
  runNativeWebGpuProductionFrameDataPath
} from './webgpu_production_frame_data_path.js';
import {
  createPopulationSemanticComparisonController
} from './webgpu_population_semantic_comparison_controller.js';
import {
  buildWebGpuVisibleRecordDiagnosticArtifactBundle,
  normalizeWebGpuDiagnosticDetailSelection
} from './common_4dgs_diagnostic_artifact_contracts.js';
import { shouldUseWebGpuExclusiveFrameLifecycle } from './webgpu_exclusive_frame_lifecycle_switch.js';
import {
  buildWebGpuBackendViewerLifecycleControlledExecution,
  buildWebGpuBackendViewerLifecycleIntegrationBoundary
} from './webgpu_backend_viewer_lifecycle_integration.js';
import {
  executeWebGpuBackendViewerFrame
} from './webgpu_backend_viewer_frame_executor.js';
import {
  buildSchedulerFramePresentationBoundaryContract
} from './common_4dgs_backend_output_contracts.js';
import {
  buildGpuCandidateShadowOptionsFromQuery,
  isGpuCandidateShadowCompareEnabled,
  runGpuCandidateShadowCompare
} from './gpu_candidate_shadow_compare_runner.js';
import {
  buildGpuCandidateRuntimeConfig,
  buildGpuCandidateRuntimeSummary
} from './gpu_candidate_runtime_selector.js';
import { buildGpuCandidateRuntimeFallbackSummary } from './gpu_candidate_runtime_fallback.js';
import { buildGpuOwnedCandidateSourceComparison } from './gpu_candidate_source_runtime.js';
import {
  captureCachedWebGpuTileCompositorOutputPng,
  cachedWebGpuOutputMatchesSnapshot,
  observeZeroReferencePersistence,
  presentCachedWebGpuTileCompositorOutputHeartbeat
} from './webgpu_tile_list_compositor.js';
import {
  buildWebGpuRenderStateManifest
} from './common_4dgs_render_state_manifest.js';
import {
  buildWebGpuProductionPresentationFrameEvidence,
  createInitialProductionPresentationRecorder
} from './common_4dgs_initial_production_presentation.js';
import {
  createFinalCanvasPresentationTraceRecorder,
  FINAL_CANVAS_PRESENTATION_PATHS
} from './common_4dgs_final_canvas_presentation.js';
import {
  buildProductionPresentationMutationPolicy,
  buildProductionRuntimeSelectionContract,
  PRODUCTION_DIAGNOSTIC_OBSERVER_ROLE,
  PRODUCTION_WEBGPU_TILE_COMPOSITOR_IMPLEMENTATION,
  validateExpectedProductionRuntimeContract
} from './common_4dgs_production_runtime_contract.js';

const canvas = document.getElementById('glCanvas');

const WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION =
  PRODUCTION_WEBGPU_TILE_COMPOSITOR_IMPLEMENTATION;
const WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT = 8;
const WEBGPU_TILE_COMPOSITOR_RAF_TRACE_RING_BUFFER_CAPACITY = 240;
const webgpuTileCompositorFinalPresentTraceRecords = [];

const ui = {
  fileInput: document.getElementById('file'),
  timeSlider: document.getElementById('time'),
  timeVal: document.getElementById('timeVal'),
  splatScaleSlider: document.getElementById('splatScale'),
  splatScaleVal: document.getElementById('splatScaleVal'),
  sigmaScaleSlider: document.getElementById('sigmaScale'),
  sigmaScaleVal: document.getElementById('sigmaScaleVal'),
  prefilterVarSlider: document.getElementById('prefilterVar'),
  prefilterVarVal: document.getElementById('prefilterVarVal'),
  renderScaleSlider: document.getElementById('renderScale'),
  renderScaleVal: document.getElementById('renderScaleVal'),
  strideSlider: document.getElementById('stride'),
  strideVal: document.getElementById('strideVal'),
  maxVisibleSlider: document.getElementById('maxVisible'),
  maxVisibleVal: document.getElementById('maxVisibleVal'),
  bgGraySlider: document.getElementById('bgGray'),
  bgGrayVal: document.getElementById('bgGrayVal'),
  useSHCheck: document.getElementById('useSH'),
  useRot4dCheck: document.getElementById('useRot4d'),
  useNativeRot4dCheck: document.getElementById('useNativeRot4d'),
  useNativeMarginalCheck: document.getElementById('useNativeMarginal'),
  forceSh3dCheck: document.getElementById('forceSh3d'),
  timeDurationSlider: document.getElementById('timeDuration'),
  timeDurationVal: document.getElementById('timeDurationVal'),
  playBtn: document.getElementById('play'),
  renderBtn: document.getElementById('renderBtn'),
  resetCamBtn: document.getElementById('resetCam'),
  info: document.getElementById('info'),
  drop: document.getElementById('drop')
};

ensureTileDebugControls(ui);
ensureTemporalIndexControls(ui);
ensureTemporalBucketControls(ui);
ensureQualityOverrideControls(ui);
ensurePackedPathControls(ui);
ensureDebugLogControls(ui);
ensureDeterministicStateNote(ui);

applyInfoWrapStyle(ui.info);
applyPanelResizeStyle(ui.info);

const deterministicQueryState = parseViewerQueryState();
const scene = createViewerScene(canvas, {
  debugPreserveDrawingBuffer: !!deterministicQueryState.debugPreserveDrawingBuffer
});
const { camera, ensureGpu, getGpu, setCanvasSize } = scene;
let controls=scene.controls;

import { normalViewerScope, normalCacheMatches, isNormalAdoptedScene,
  normalScopeIdentity, NORMAL_POLICY_VERSION } from './common_4dgs_normal_on.js';
import { resolveCompositingPolicy } from './common_4dgs_compositing_policy.js';
import { createCaptureAdmission } from './viewer_capture_admission.js';
import { downloadBlob } from './debug_download_utils.js';
import { INTERACTIVE_PROFILE, INTERACTIVE_POLICY_VERSION, isInteractiveAdoptedScene,
  createInteractiveSession } from './common_4dgs_interactive_profile.js';
import { createInteractiveOperations, bindInteractiveOperations, InteractiveSuperseded } from './common_4dgs_interactive_operations.js';
import { createInteractiveLatency } from './common_4dgs_interactive_latency.js';
const captureAdmission = createCaptureAdmission();
let interactiveSession=null,interactiveFrame=null;
let interactiveInputDelivery=null,interactiveRequest=null;
let interactiveOperations=null,unbindInteractiveOperations=null,interactiveNormal=null,interactiveDiagnosis=null;
let interactiveObserverResult=null;
let interactiveLatency=null,interactiveLastObservation=null,fullManualUi=null;
// The reference fragment is evaluated once at startup; changing it cannot arm a running viewer.
const continuousDiagnostics = deterministicQueryState.adoptedProfile === CONTINUOUS_PROFILE &&
  window.location.hash === '#continuous-diagnostics'
  ? (await import('./viewer_continuous_diagnostics.js')).createContinuousDiagnostics(
      canvas, () => scheduler.getSynchronousSnapshot())
  : null;

const phase35Entry = deterministicQueryState.adoptedProfile === CONTINUOUS_PROFILE &&
  ['#phase35','#phase35-eval','#phase35-eval-on'].includes(window.location.hash)
  ? await (await import('./phase35_entry.js')).createPhase35Entry({ui,canvas,document,storage:window.localStorage,
      onNear:pose=>{
        if(!interactiveOperations||interactiveOperations.state().phase!=='idle')throw Error('静止・確定後に設定してください');
        camera.position.fromArray(pose.position);controls.target.fromArray(pose.target);camera.up.fromArray(pose.up);
        camera.lookAt(controls.target);controls.update();submitInteractiveInput();interactiveOperations.commit('near-pose');
      }})
  : null;

function observeInteractiveCamera() {
  if(interactiveSession?.profile===CONTINUOUS_PROFILE) {
    const s=interactiveOperations?.state()??{};
    return interactiveSession.observe(camera,controls,false,buildEffectiveGpuQualityConfig({ui,interactionState:s,isPlaying:s.playing}));
  }
  return interactiveSession?.observe(camera,controls) ?? null;
}
function coverInteractiveInput(snapshot) {
  interactiveInputDelivery={session:interactiveSession,revision:snapshot.revision,
    controlsGeneration:snapshot.controlsGeneration,error:null};
}
function submitInteractiveInput(updateError=null) {
  try {
    if(updateError)throw updateError;
    const snapshot=observeInteractiveCamera();
    if(!snapshot)return;
    if(interactiveInputDelivery?.session===interactiveSession &&
        interactiveInputDelivery.revision===snapshot.revision &&
        interactiveInputDelivery.controlsGeneration===snapshot.controlsGeneration)return;
    continuousDiagnostics?.gpu?.input();
    coverInteractiveInput(snapshot);
    // Pose validation alone never starts production.
  } catch(error) {
    interactiveSession?.fail();
    interactiveOperations?.fail(error);
    const message=String(error?.message??error).slice(0,240);
    if(interactiveInputDelivery?.error!==message)console.error('Interactive input rejected',message);
    interactiveInputDelivery={...interactiveInputDelivery,session:interactiveSession,error:message};
  }
}
function interactiveSchedulerFatalError(requestIdentity) {
  if(scheduler?.state?.lastRenderFailed!==true)return null;
  const failedRequest=scheduler.state.lastCompletedRequest?.requestIdentity;
  // Preserve scheduler history, but never relabel a known older error as this request's fatal.
  if(interactiveFrame && failedRequest && requestIdentity && failedRequest!==requestIdentity)return null;
  return scheduler.state.lastRenderError??null;
}
function rememberInteractiveFailure(requestIdentity,error,stage) {
  if(error && interactiveRequest?.requestIdentity===requestIdentity && !interactiveRequest.primary)
    interactiveRequest.primary={stage,name:String(error.name??'Error').slice(0,80),
      message:String(error.message??error).slice(0,240)};
}
function describeInteractiveFailure(requestIdentity,error) {
  if(error instanceof InteractiveSuperseded)return error;
  const request=interactiveRequest;
  if(!request || request.requestIdentity!==requestIdentity)return error;
  rememberInteractiveFailure(requestIdentity,error,'completion');
  let current=null,inputInvalid=false;
  try { current=observeInteractiveCamera(); } catch { inputInvalid=true; }
  const superseded=request.session!==interactiveSession || request.raw!==raw ||
    request.load!==fileIO.getLoadGeneration() || current &&
    (current.revision!==request.snapshot.revision || current.controlsGeneration!==request.snapshot.controlsGeneration);
  const disposition=superseded?'superseded':inputInvalid?'invalid-input':'failed-input';
  const terminal=String(error?.message??error).slice(0,240);
  const result=new Error(`${terminal} [request=${String(requestIdentity).slice(0,100)}; primary=${request.primary.stage}:${request.primary.name}:${request.primary.message}; disposition=${disposition}]`);
  result.interactiveFailure={requestIdentity,primary:request.primary,terminal,disposition};
  return result;
}
function assertCurrentInteractiveFrame(session,token,frameRaw,loadGeneration) {
  if (session!==interactiveSession || raw!==frameRaw || fileIO.getLoadGeneration()!==loadGeneration)
    throw new InteractiveSuperseded('scene-changed');
  if(session.profile===CONTINUOUS_PROFILE) {
    if(!session.matches(token))throw new InteractiveSuperseded('continuous-boundary');
    return;
  }
  const current=observeInteractiveCamera();
  if(current.revision!==token.binding.revision || current.controlsGeneration!==token.binding.controlsGeneration)
    throw new InteractiveSuperseded('stale-completion');
  if(current.inputGeneration!==token.binding.inputGeneration)throw new InteractiveSuperseded('input-generation');
  if (!session.matches(token)) throw new Error('interactive:failed-input');
}
function resetInteractiveCamera() {
  if(!interactiveSession||interactiveSession.raw!==raw)throw new Error('interactive:reset-scene');
  unbindInteractiveOperations?.();
  if(interactiveSession.profile!==CONTINUOUS_PROFILE)interactiveOperations?.cancel();
  controls=scene.resetInteractiveControls(interactiveSession.initial,submitInteractiveInput);
  if(interactiveOperations)unbindInteractiveOperations=bindInteractiveOperations(controls,interactiveOperations);
  coverInteractiveInput(interactiveSession.observe(camera,controls,true));
  // The scene-loaded/reset owner supplies exactly one forced request after reset.
}
function getInteractiveOperationState() {
  const load=fileIO.getAdoptedInitializationState();
  const operation=interactiveOperations?.state();
  return {...(operation??{phase:'loading'}),initializationStartedAtMs:load?.startedAtMs??null,
    ...(load?.phase==='loading'?{phase:'loading'}:{}),
    ...(load?.primary?{phase:'failed',primary:operation?.primary??load.primary}:{}),
    receipt:interactiveNormal&&interactiveSession?.canReuse(interactiveNormal.token)?structuredClone(interactiveNormal.result.normalReceipt):null,
    diagnostic:interactiveDiagnosis?{...interactiveDiagnosis}:null,
    observation:interactiveLatency?.snapshot()??structuredClone(interactiveLastObservation)};
}
function installInteractiveOperations() {
  interactiveOperations?.dispose();unbindInteractiveOperations?.();
  const session=interactiveSession;
  const assertManualOwner=()=>{
    if(session!==interactiveSession||session.raw!==raw||fileIO.getLoadGeneration()!==session.provenance.loadGeneration)
      throw new InteractiveSuperseded('scene-changed');
  };
  if(session.profile===CONTINUOUS_PROFILE) {
    interactiveOperations=createContinuousOperations({
      snapshot:state=>session.observe(camera,controls,false,buildEffectiveGpuQualityConfig({ui,interactionState:state,isPlaying:state.isPlaying})),
      remember:()=>{assertManualOwner();session.remember(camera,controls);},
      restore:()=>{assertManualOwner();session.restore(camera,controls);ui.timeSlider.value=String(session.getTime());},
      stopPlayback:()=>playback.setPlaying(false),
      isBusy:()=>scheduler.state.rendering||scheduler.state.renderPending||session.captureBusy(),
      schedule:operation=>scheduler.scheduleRender({source:'continuous-'+operation.reason,forceProductionUpdate:true,
        metadata:{continuousOperation:operation}})
    });
    session.attachOperations(interactiveOperations);
    unbindInteractiveOperations=bindInteractiveOperations(controls,interactiveOperations);return;
  }
  interactiveOperations=createInteractiveOperations({
    invalidate:()=>session.invalidateInput(),snapshot:()=>session.observe(camera,controls),
    ...(session.profile===FULL_MANUAL_PROFILE?{
      committed:value=>{assertManualOwner();session.rememberCommit(value,camera,controls);},
      restore:()=>{assertManualOwner();const restored=session.restoreCommitted(camera,controls);
        ui.timeSlider.value=String(session.getTime());coverInteractiveInput(restored);}
    }:{}),
    isBusy:()=>scheduler.state.rendering||scheduler.state.renderPending||!!interactiveDiagnosis||session.captureBusy?.()===true,
    schedule:operation=>scheduler.scheduleRender({source:'interactive-'+operation.reason,forceProductionUpdate:true,
      metadata:{interactiveOperation:operation}})
  });
  unbindInteractiveOperations=bindInteractiveOperations(controls,interactiveOperations);
}
function scheduleViewerInput() {
  continuousDiagnostics?.gpu?.input();
  if(interactiveSession?.phase35?.settingsChanged()){
    interactiveOperations.commit('quality');return;
  }
  if(interactiveSession?.profile===CONTINUOUS_PROFILE) {interactiveOperations?.sample('ui');return;}
  return scheduler.scheduleRender();
}
async function renderContinuousFrame({schedulerFrameState}) {
  const operation=schedulerFrameState?.requestMetadata?.continuousOperation;
  if(!operation)return {schedulerDisposition:'superseded'};
  const session=interactiveSession,operations=interactiveOperations,frameRaw=raw,load=fileIO.getLoadGeneration();
  const latency=createContinuousLatency(operation,schedulerFrameState,undefined,continuousDiagnostics?.detail);
  let failure=null,observationReceipt=null;
  const evaluation=session.phase35?.evaluation?.admit(operation,schedulerFrameState.requestIdentity);
  try {
    const token=await session.latch(schedulerFrameState.requestIdentity,operation);
    assertCurrentInteractiveFrame(session,token,frameRaw,load);interactiveFrame=token;
    latestViewerConnectedSchedulerRuntimeState={schedulerFrameState:{...schedulerFrameState}};
    if(session.phase35){
      const result=await session.phase35.render(token,operations,evaluation);
      assertCurrentInteractiveFrame(session,token,frameRaw,load);
      latestRenderResult=result;return result;
    }
    latency.bind(token);latency.mark('nativeEnteredAtMs');
    if (continuousDiagnostics?.gpu) latency.gpuObservation=continuousDiagnostics.gpu.bind(token);
    const result=await runNativeWebGpuProductionFrameFromViewerState({normalObservation:true,latency,
      requestedWebGpuBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,enableViewerLoopHook:true});
    assertCurrentInteractiveFrame(session,token,frameRaw,load);
    session.normalCompleted(token,result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract);
    latency.presented(result.normalReceipt);
    observationReceipt=result.normalReceipt;
    interactiveNormal={session,token,result,schedulerFrameState:{...schedulerFrameState}};
    latestRenderResult=result;return result;
  } catch(error) {failure=error;throw error;}
  finally {
    evaluation?.settle(failure);
    // Required settlement is not delegated to scheduler observation callbacks.
    operations.settled(operation,failure);
    try{interactiveLastObservation=latency.finish(operations.state().last,failure);fullManualUi?.refresh();}catch{}
    continuousDiagnostics?.gpu?.appSettled({requestIdentity:schedulerFrameState.requestIdentity,
      receipt:observationReceipt,host:interactiveLastObservation,detail:continuousDiagnostics.detail.readContinuousDetail,error:failure});
  }
}
async function renderCommittedInteractive({schedulerFrameState}) {
  const operation=schedulerFrameState?.requestMetadata?.interactiveOperation;
  if(!operation)return {schedulerDisposition:'superseded'};
  const session=interactiveSession,frameRaw=raw,load=fileIO.getLoadGeneration();
  const latency=interactiveLatency?.matches(operation,schedulerFrameState.requestIdentity)?interactiveLatency:null;
  const input=interactiveOperations.admit(operation);
  interactiveRequest={requestIdentity:schedulerFrameState.requestIdentity,session,raw:frameRaw,load,snapshot:input,primary:null};
  const token=await session.latch(schedulerFrameState.requestIdentity,{
    buildConfig:getVisibleBuildConfig(ui,buildRenderOverrides()),canvasWidth:canvas.width,canvasHeight:canvas.height,
    backgroundGray:Number(ui.bgGraySlider.value),productionResidentSelectionRequest:adoptedFrameArguments(raw).productionResidentSelectionRequest
  },input);
  assertCurrentInteractiveFrame(session,token,frameRaw,load);
  interactiveFrame=token;
  fullManualUi?.refresh(); // latch has now established the actual processing time
  latency?.bind(token);
  latestViewerConnectedSchedulerRuntimeState={schedulerFrameState:{...schedulerFrameState}};
  latency?.mark('nativeEnteredAtMs');
  const result=await runNativeWebGpuProductionFrameFromViewerState({normalObservation:true,latency,
    requestedWebGpuBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,enableViewerLoopHook:true});
  assertCurrentInteractiveFrame(session,token,frameRaw,load);
  session.normalCompleted(token,session.profile===FULL_MANUAL_PROFILE
    ?result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract:result.normalReceipt);
  latency?.presented(result.normalReceipt);
  interactiveNormal={session,token,result,schedulerFrameState:{...schedulerFrameState},committedAtMs:operation.committedAtMs};
  latestRenderResult=session.profile===FULL_MANUAL_PROFILE?result:{status:'normal-presented',interactiveNormalReceipt:result.normalReceipt};
  return latestRenderResult;
}
async function observeInteractiveCurrent() {
  if(interactiveDiagnosis)throw Error('interactive:diagnostic-busy');
  const current=interactiveNormal;
  if(!current||current.session!==interactiveSession||!current.session.canReuse(current.token)||
     scheduler.state.rendering||scheduler.state.renderPending||interactiveOperations.state().phase!=='idle')
    throw Error('interactive:diagnostic-pending');
  if(latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract) return;
  const startedAtMs=getNowMs();
  interactiveDiagnosis={startedAtMs};
  try {
    interactiveObserverResult=await current.result.observe();
    assertCurrentInteractiveFrame(current.session,current.token,raw,fileIO.getLoadGeneration());
    // Reuse strict evidence assembly and eight cached presentations. Native
    // dispatch is replaced by the already completed output's explicit observer.
    let result;
    if(current.result.normalReceipt.classification==='zero-reference') {
      const snapshot=interactiveObserverResult.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract;
      if(interactiveObserverResult.webgpuTileListCompositorContract?.tileCompositorReady!==true||
        !current.session.completed(current.token,snapshot))throw Error('interactive:zero-observation');
      const persistence=await observeZeroReferencePersistence({snapshot,viewerCanvasState:{canvas,provided:true,
        requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,webgl2FrameLifecycleSuppressed:true,
        schedulerFrameState:current.schedulerFrameState,isCurrentScene:()=>interactiveSession===current.session&&
          current.session.canReuse(current.token)&&interactiveOperations.state().phase==='idle'&&
          !scheduler.state.rendering&&!scheduler.state.renderPending}});
      result={...interactiveObserverResult,interactiveZeroReferencePersistence:persistence};
      latestRenderResult=result;
    } else result=await renderCurrentFrame({schedulerFrameState:{...current.schedulerFrameState,forceProductionUpdate:true}});
    assertCurrentInteractiveFrame(current.session,current.token,raw,fileIO.getLoadGeneration());
    if(result.webgpuTileCompositorViewerLoopPersistence?.presentationPersistsAcrossSteadyStateRaf!==true&&
       result.interactiveZeroReferencePersistence?.productionBlackPresentationReady!==true)
      throw Error('interactive:diagnostic-persistence');
    result.interactiveDiagnosticTiming={startedAtMs,completedAtMs:getNowMs(),productionDispatchCount:0};
  } catch(error) {
    if(!(error instanceof InteractiveSuperseded)){current.session.fail();interactiveOperations.fail(error);}
    throw error;
  } finally {interactiveObserverResult=null;interactiveDiagnosis=null;interactiveOperations.flush();}
}
let raw = null;
let normalProduction = null;
let normalInitialFrame = null;
function currentNormalScope() {
  return normalViewerScope(raw, getVisibleBuildConfig(ui,buildRenderOverrides()), canvas,
    Number(ui.bgGraySlider.value));
}
function currentNormalPublication() {
  return normalProduction?.raw === raw && normalProduction?.loadGeneration === fileIO.getLoadGeneration();
}
let lastDebugText = '';
let uiUnbindPersistence = null;
let defaultSceneLoadPromise = null;
const tokenRef = { value: 0 };
const interactionState = createGpuInteractionState();
let playback = null;
let latestRenderResult = null;
let latestGpuCandidateShadowCompare = null;
let latestViewerProductionRuntimeTimeState = null;
let latestViewerProductionRuntimeCameraState = null;
let latestViewerConnectedSchedulerRuntimeState = null;
let latestViewerConnectedSchedulerTimeControlEvidence = null;
let latestViewerConnectedSchedulerCameraControlEvidence = null;
const populationSemanticComparisonController =
  createPopulationSemanticComparisonController();
const initialProductionPresentationRecorder =
  createInitialProductionPresentationRecorder({
    initialScheduleSource: 'default-scene-loaded'
  });
const finalCanvasPresentationTraceRecorder =
  createFinalCanvasPresentationTraceRecorder({
    historyLimit: 256,
    requiredSteadyStateEventCount: 1,
    activePathIdentities:
      deterministicQueryState.webgpuBackendImplementation ===
          WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
        deterministicQueryState.webgpuBackendViewerLoopHook === true &&
        deterministicQueryState.webgpuAllowViewerCanvasPresentation === true
        ? [FINAL_CANVAS_PRESENTATION_PATHS.TILE_COMPOSITOR]
        : [FINAL_CANVAS_PRESENTATION_PATHS.GUARDED_PRESENTATION]
  });
let appliedCameraPresetName = deterministicQueryState.cameraPresetName ?? 'none';
let lastSnapshotSummary = {
  available: true,
  source: 'webgl-default-framebuffer-readpixels',
  renderWaitMode: 'direct-render-await',
  status: 'idle',
  reason: 'none'
};

const INSPECT_SOURCE_VALUES = new Set(['auto', 'actual-draw', 'packed', 'gpu-screen-fallback']);
const INSPECT_JSON_MODE_VALUES = new Set(['slim', 'full']);
const SHARED_REPRESENTATIVE_PIXEL_STORAGE_KEY = 'step86.sharedRepresentativePixel';
const SHARED_REPRESENTATIVE_ACCUMULATION_COLOR_STORAGE_KEY = 'step86.sharedRepresentativeAccumulationColor';
const SHARED_REPRESENTATIVE_DEFAULT_PIXEL = [2949, 688];
const SHARED_REPRESENTATIVE_COLOR_MATCH_TOLERANCE = 2.0 / 255.0;
const MAPPED_PROBE_PATCH_SIZES = [7, 21, 31];
const MAPPED_PROBE_PATCH_REFERENCE_STORAGE_PREFIX = 'step87.mappedProbePatchReference.';
const MAPPED_PROBE_PATCH_TOLERANCE = 2.0 / 255.0;

function refreshLatestDebugText(explicitText = null) {
  const text = explicitText ?? lastDebugText ?? ui.info?.textContent ?? '';
  lastDebugText = text;
  return text;
}

function exportLatestDebugTextToArea() {
  setDebugLogText(ui, refreshLatestDebugText());
}

function updateDeterministicStateNote() {
  if (!ui.deterministicStateNote) return;

  if (!deterministicQueryState.active) {
    ui.deterministicStateNote.textContent =
      'URL query can fix cameraPreset/time/drawPath/gpuFramePolicyOverride and window.gpuViewerDebug.captureFrame(...) can save the current canvas';
    return;
  }

  const parts = [];
  parts.push(`query active`);
  if (Array.isArray(deterministicQueryState.datasetCameraPosition) &&
      Array.isArray(deterministicQueryState.datasetCameraTarget)) {
    parts.push(`cameraSource=dataset-query-camera`);
    parts.push(`datasetImage=${deterministicQueryState.datasetImageName ?? 'none'}`);
    parts.push(`datasetTime=${Number.isFinite(deterministicQueryState.datasetTime) ? deterministicQueryState.datasetTime : 'none'}`);
  } else {
    parts.push(`cameraPreset=${deterministicQueryState.cameraPresetName ?? 'none'}`);
  }
  parts.push(`drawPath=${deterministicQueryState.drawPath ?? 'default'}`);
  parts.push(`tileCompositePath=${deterministicQueryState.tileCompositePath ?? 'baseline'}`);
  parts.push(`tileCompositePrimitive=${deterministicQueryState.tileCompositePrimitive ?? 'point'}`);
  parts.push(`inspectSource=${deterministicQueryState.inspectSource ?? 'auto'}`);
  parts.push(`inspectJsonMode=${deterministicQueryState.inspectJsonMode ?? 'slim'}`);
  parts.push(`gpuFramePolicyOverride=${deterministicQueryState.gpuFramePolicyOverride ?? 'auto'}`);
  if (Number.isFinite(deterministicQueryState.fixedCanvasWidth) &&
      Number.isFinite(deterministicQueryState.fixedCanvasHeight)) {
    parts.push(`fixedCanvas=${deterministicQueryState.fixedCanvasWidth}x${deterministicQueryState.fixedCanvasHeight}`);
  }
  if (deterministicQueryState.deterministicQueryString) {
    parts.push(`query=${deterministicQueryState.deterministicQueryString}`);
  }
  ui.deterministicStateNote.textContent =
    `${parts.join('  ')}  capture=window.gpuViewerDebug.captureFrame(...)`;
}

function updateStaticUiText() {
  ui.timeVal.textContent = Number(ui.timeSlider.value).toFixed(2);
  ui.splatScaleVal.textContent = Number(ui.splatScaleSlider.value).toFixed(2);
  ui.sigmaScaleVal.textContent = Number(ui.sigmaScaleSlider.value).toFixed(2);
  ui.prefilterVarVal.textContent = Number(ui.prefilterVarSlider.value).toFixed(2);
  ui.renderScaleVal.textContent = Number(ui.renderScaleSlider.value).toFixed(2);
  ui.strideVal.textContent = ui.strideSlider.value;
  ui.maxVisibleVal.textContent = ui.maxVisibleSlider.value;
  ui.bgGrayVal.textContent = ui.bgGraySlider.value;
  ui.timeDurationVal.textContent = Number(ui.timeDurationSlider.value).toFixed(1);
}

function buildRenderOverrides() {
  if(isInteractiveAdoptedScene(raw))return {enablePackedVisiblePath:!!ui.usePackedVisiblePathCheck?.checked};
  const quality = buildEffectiveGpuQualityConfig({
    ui,
    interactionState,
    isPlaying: playback ? playback.isPlaying() : false
  });

  return {
    ...quality.effectiveConfig,
    enablePackedVisiblePath: !!ui.usePackedVisiblePathCheck?.checked
  };
}

function buildDeterministicStateSummary() {
  if (getAdoptedBundleContext(raw)) return adoptedDeterministicState(raw);
  const summary = buildViewerDeterministicSummary(deterministicQueryState);
  const referencePose = convertDatasetTransformMatrixToViewerPose(
    summary.datasetTransformMatrix,
    summary.datasetCameraConvention ?? 'nerf-blender-c2w'
  );
  const convertedPose = summary.cameraControlContract === 'interactive-from-reference' &&
    summary.datasetViewMatrixMode !== 'cuda-aligned'
    ? buildInteractiveCameraPoseFromReferencePose(
        referencePose,
        summary.cameraOrientationPolicy ?? 'roll-free-reference-screen-up'
      )
    : referencePose;
  const cameraFoVyRad = Number.isFinite(summary.datasetCameraFoVyRad)
    ? Number(summary.datasetCameraFoVyRad)
    : (Number.isFinite(summary.datasetCameraFoVy) ? Number(summary.datasetCameraFoVy) : null);
  const cameraFoVxRad = Number.isFinite(summary.datasetCameraFoVxRad)
    ? Number(summary.datasetCameraFoVxRad)
    : (Number.isFinite(summary.datasetCameraFoVx) ? Number(summary.datasetCameraFoVx) : null);
  const cameraFoVyDeg = Number.isFinite(cameraFoVyRad) ? (cameraFoVyRad * 180 / Math.PI) : null;
  const cameraFoVxDeg = Number.isFinite(cameraFoVxRad) ? (cameraFoVxRad * 180 / Math.PI) : null;
  const cudaAlignedScreenSpaceCamera = buildCudaAlignedScreenSpaceCameraSummary(summary, convertedPose);
  const fixedReferenceScreenSpaceCamera = buildCudaAlignedScreenSpaceCameraSummary(
    { ...summary, datasetViewMatrixMode: 'cuda-aligned' },
    referencePose
  );
  return {
    ...summary,
    appliedCameraPresetName,
    deterministicQueryString: summary.deterministicQueryString ?? '',
    deterministicUrlSummary: summary.deterministicUrlSummary ?? '',
    deterministicRawQueryString: summary.rawQueryString ?? '',
    cameraSource: summary.cameraSource ?? 'camera-preset',
    datasetCameraConvention: summary.datasetCameraConvention ?? null,
    datasetViewMatrixMode: summary.datasetViewMatrixMode ?? 'threejs',
    cameraControlContract: summary.cameraControlContract ?? null,
    cameraOrientationPolicy: summary.cameraOrientationPolicy ?? null,
    datasetPixelXSign: [-1, 1].includes(summary.datasetPixelXSign) ? Number(summary.datasetPixelXSign) : 1,
    datasetCameraLabel: summary.datasetCameraLabel ?? null,
    imageName: summary.datasetImageName ?? null,
    frameNumber: Number.isFinite(summary.datasetFrameNumber) ? Number(summary.datasetFrameNumber) : null,
    viewId: Number.isFinite(summary.datasetViewId) ? Number(summary.datasetViewId) : null,
    datasetTime: Number.isFinite(summary.datasetTime) ? Number(summary.datasetTime) : null,
    rawTransformMatrix: Array.isArray(summary.datasetTransformMatrix) ? summary.datasetTransformMatrix.map((row) => [...row]) : null,
    convertedCameraPose: convertedPose
      ? {
          position: [...convertedPose.position],
          target: [...convertedPose.target],
          up: [...convertedPose.up],
          forward: [...convertedPose.forward],
          targetDistance: convertedPose.targetDistance,
          convertedMatrix: convertedPose.convertedMatrix.map((row) => [...row])
        }
      : null,
    referenceCameraPose: referencePose
      ? {
          position: [...referencePose.position],
          target: [...referencePose.target],
          up: [...referencePose.up],
          forward: [...referencePose.forward],
          targetDistance: referencePose.targetDistance
        }
      : null,
    screenAxisMapping: convertedPose?.screenAxisMapping ?? null,
    cameraPosition: convertedPose
      ? [...convertedPose.position]
      : (Array.isArray(summary.datasetCameraPosition) ? [...summary.datasetCameraPosition] : null),
    cameraTarget: convertedPose
      ? [...convertedPose.target]
      : (Array.isArray(summary.datasetCameraTarget) ? [...summary.datasetCameraTarget] : null),
    cameraUp: convertedPose
      ? [...convertedPose.up]
      : (Array.isArray(summary.datasetCameraUp) ? [...summary.datasetCameraUp] : null),
    cameraFoVyRad,
    cameraFoVxRad,
    cameraFoVyDeg,
    cameraFoVxDeg,
    cameraFoVy: Number.isFinite(summary.datasetCameraFoVy) ? Number(summary.datasetCameraFoVy) : null,
    cameraFoVx: Number.isFinite(summary.datasetCameraFoVx) ? Number(summary.datasetCameraFoVx) : null,
    appliedCameraFovDeg: Number.isFinite(camera?.fov) ? Number(camera.fov) : null,
    intrinsics: {
      fx: Number.isFinite(summary.datasetFx) ? Number(summary.datasetFx) : null,
      fy: Number.isFinite(summary.datasetFy) ? Number(summary.datasetFy) : null,
      cx: Number.isFinite(summary.datasetCx) ? Number(summary.datasetCx) : null,
      cy: Number.isFinite(summary.datasetCy) ? Number(summary.datasetCy) : null
    },
    stride: Number.isFinite(summary.stride) ? Number(summary.stride) : null,
    bgGray: Number.isFinite(summary.bgGray) ? Number(summary.bgGray) : null,
    debugPreserveDrawingBuffer: typeof summary.debugPreserveDrawingBuffer === 'boolean'
      ? summary.debugPreserveDrawingBuffer
      : null,
    cudaReferenceLabel: summary.cudaReferenceLabel ?? null,
    cudaReferencePath: summary.cudaReferencePath ?? null,
    actualCameraPosition: vector3ToArray(camera?.position),
    actualCameraQuaternion: quaternionToArray(camera?.quaternion),
    actualCameraUp: vector3ToArray(camera?.up),
    actualControlsTarget: vector3ToArray(controls?.target),
    actualCameraFov: Number.isFinite(camera?.fov) ? Number(camera.fov) : null,
    actualCameraNear: Number.isFinite(camera?.near) ? Number(camera.near) : null,
    actualCameraFar: Number.isFinite(camera?.far) ? Number(camera.far) : null,
    actualCameraMatrixWorld: matrix4ToRows(camera?.matrixWorld),
    actualCameraRight: column3(matrix4ToRows(camera?.matrixWorld), 0),
    cudaAlignedScreenSpaceCamera,
    fixedReferenceScreenSpaceCamera,
    snapshotApiAvailable: true,
    snapshotCaptureSource: lastSnapshotSummary.source,
    snapshotRenderWaitMode: lastSnapshotSummary.renderWaitMode,
    snapshotLastStatus: lastSnapshotSummary.status,
    snapshotLastReason: lastSnapshotSummary.reason
  };
}

function buildGpuCandidateRuntimeDebugSummary(options = {}) {
  const runtimeConfig = buildGpuCandidateRuntimeConfig(deterministicQueryState, options);
  const runtimeSummary = buildGpuCandidateRuntimeSummary(runtimeConfig);
  const limitedDrawSummary = latestRenderResult?.limitedDrawRuntimeSummary ?? null;
  const fallback = buildGpuCandidateRuntimeFallbackSummary({
    runtimeConfig,
    shadowCompare: latestGpuCandidateShadowCompare
  });
  const effectiveFallback = limitedDrawSummary?.fallback ?? fallback;
  return {
    schemaVersion: 'step105-gpu-candidate-runtime-summary-debug-v1',
    timestamp: new Date().toISOString(),
    purpose: 'Summarize GPU candidate runtime selector, limited-draw candidate source promotion, and fallback decisions.',
    runtimeSummary,
    fallback: effectiveFallback,
    limitedDrawSummary,
    candidateSourceSummary: limitedDrawSummary?.candidateSourceSummary ?? null,
    candidateSourceComparison: limitedDrawSummary?.candidateSourceComparison ?? null,
    candidateCoverageSummary: limitedDrawSummary?.candidateCoverageSummary ?? null,
    displayCandidateSource: limitedDrawSummary?.displayCandidateSource ?? effectiveFallback.displayCandidateSource ?? runtimeSummary.displayCandidateSource,
    gpuCandidateUsedForDisplay: !!(limitedDrawSummary?.gpuCandidateUsedForDisplay ?? effectiveFallback.gpuCandidateUsedForDisplay),
    limitedDrawConnectedToRendering: true,
    limitedDrawUsedForCandidateSource: !!(limitedDrawSummary?.limitedDrawUsedForCandidateSource ?? effectiveFallback.limitedDrawUsedForCandidateSource),
    latestShadowCompareStatus: latestGpuCandidateShadowCompare?.status ?? null,
    latestShadowCompareAnyMismatch: latestGpuCandidateShadowCompare?.summary?.anyMismatch ?? null,
    deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
    productionRuntimeContract: getProductionRuntimeSelectionContract(),
    lastRenderResultSummary: buildRenderResultInspectionSummary(latestRenderResult),
    readbackPolicy: runtimeSummary.readbackPolicy
  };
}

function getFixedCanvasSizeOverride() {
  const fixedCanvasWidth = Number.isFinite(deterministicQueryState.fixedCanvasWidth)
    ? Math.max(1, deterministicQueryState.fixedCanvasWidth | 0)
    : null;
  const fixedCanvasHeight = Number.isFinite(deterministicQueryState.fixedCanvasHeight)
    ? Math.max(1, deterministicQueryState.fixedCanvasHeight | 0)
    : null;
  if (fixedCanvasWidth === null || fixedCanvasHeight === null) {
    return null;
  }
  return { fixedCanvasWidth, fixedCanvasHeight };
}

function applyCanvasSize() {
  const fixedSize = getFixedCanvasSizeOverride();
  setCanvasSize(fixedSize ?? {});
}

function buildCanvasSizeSummary() {
  const gpu = getGpu();
  const gl = gpu?.gl ?? null;
  const contextAttributes = gl && typeof gl.getContextAttributes === 'function'
    ? gl.getContextAttributes()
    : null;
  const fixedSize = getFixedCanvasSizeOverride();
  const renderScale = Number(ui.renderScaleSlider?.value);
  return {
    clientWidth: Number.isFinite(canvas?.clientWidth) ? canvas.clientWidth : 0,
    clientHeight: Number.isFinite(canvas?.clientHeight) ? canvas.clientHeight : 0,
    windowInnerWidth: typeof window !== 'undefined' ? window.innerWidth : 0,
    windowInnerHeight: typeof window !== 'undefined' ? window.innerHeight : 0,
    canvasWidth: Number.isFinite(canvas?.width) ? canvas.width : 0,
    canvasHeight: Number.isFinite(canvas?.height) ? canvas.height : 0,
    framebufferWidth: gl ? (gl.drawingBufferWidth | 0) : (Number.isFinite(canvas?.width) ? canvas.width : 0),
    framebufferHeight: gl ? (gl.drawingBufferHeight | 0) : (Number.isFinite(canvas?.height) ? canvas.height : 0),
    devicePixelRatio: typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1,
    renderScale: Number.isFinite(renderScale) ? renderScale : 1,
    fixedCanvasWidth: fixedSize?.fixedCanvasWidth ?? null,
    fixedCanvasHeight: fixedSize?.fixedCanvasHeight ?? null,
    fixedCanvasActive: !!fixedSize,
    contextAttributes,
    preserveDrawingBuffer: typeof contextAttributes?.preserveDrawingBuffer === 'boolean'
      ? contextAttributes.preserveDrawingBuffer
      : null,
    coordinateSpaceForReadPixels: 'webgl-default-framebuffer-pixels',
    probeCoordinateWidth: gl ? (gl.drawingBufferWidth | 0) : (Number.isFinite(canvas?.width) ? canvas.width : 0),
    probeCoordinateHeight: gl ? (gl.drawingBufferHeight | 0) : (Number.isFinite(canvas?.height) ? canvas.height : 0)
  };
}

function vector3ToArray(v) {
  return v ? [Number(v.x), Number(v.y), Number(v.z)] : null;
}

function eulerToArray(euler) {
  return euler ? [Number(euler.x), Number(euler.y), Number(euler.z), euler.order ?? 'XYZ'] : null;
}

function quaternionToArray(q) {
  return q ? [Number(q.x), Number(q.y), Number(q.z), Number(q.w)] : null;
}

function matrix4ToRows(matrix) {
  if (!matrix || !Array.isArray(matrix.elements)) return null;
  const e = matrix.elements;
  return [
    [e[0], e[4], e[8], e[12]],
    [e[1], e[5], e[9], e[13]],
    [e[2], e[6], e[10], e[14]],
    [e[3], e[7], e[11], e[15]]
  ].map((row) => row.map(Number));
}

function cloneMatrixRows(matrixRows) {
  return Array.isArray(matrixRows)
    ? matrixRows.map((row) => Array.isArray(row) ? row.map(Number) : [])
    : null;
}

function multiplyMatrix4Rows(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== 4 || b.length !== 4) return null;
  const out = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        const av = Number(a[row]?.[k]);
        const bv = Number(b[k]?.[col]);
        if (!Number.isFinite(av) || !Number.isFinite(bv)) return null;
        sum += av * bv;
      }
      out[row][col] = sum;
    }
  }
  return out;
}

function invertRigidC2wMatrixRows(c2w) {
  if (!Array.isArray(c2w) || c2w.length !== 4) return null;
  const out = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const value = Number(c2w[col]?.[row]);
      if (!Number.isFinite(value)) return null;
      out[row][col] = value;
    }
  }
  const t = [Number(c2w[0]?.[3]), Number(c2w[1]?.[3]), Number(c2w[2]?.[3])];
  if (t.some((value) => !Number.isFinite(value))) return null;
  for (let row = 0; row < 3; row++) {
    out[row][3] = -(out[row][0] * t[0] + out[row][1] * t[1] + out[row][2] * t[2]);
  }
  out[3][3] = 1;
  return out;
}

function column3(matrixRows, column) {
  return Array.isArray(matrixRows) && matrixRows.length >= 3
    ? [Number(matrixRows[0]?.[column]), Number(matrixRows[1]?.[column]), Number(matrixRows[2]?.[column])]
    : null;
}

function buildCudaAlignedScreenSpaceCameraSummary(summary, convertedPose) {
  const mode = summary?.datasetViewMatrixMode ?? 'threejs';
  const enabled = mode === 'cuda-aligned';
  const c2w = cloneMatrixRows(convertedPose?.convertedMatrix);
  const cudaAlignedViewMatrix = enabled && c2w ? invertRigidC2wMatrixRows(c2w) : null;
  const signConversionMatrix = [
    [-1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, -1, 0],
    [0, 0, 0, 1]
  ];
  const threeJsViewMatrix = matrix4ToRows(camera?.matrixWorldInverse);
  const threeJsToCudaViewMatrix = threeJsViewMatrix
    ? multiplyMatrix4Rows(signConversionMatrix, threeJsViewMatrix)
    : null;
  const fx = Number.isFinite(summary?.datasetFx) ? Number(summary.datasetFx) : null;
  const fy = Number.isFinite(summary?.datasetFy) ? Number(summary.datasetFy) : null;
  const cx = Number.isFinite(summary?.datasetCx) ? Number(summary.datasetCx) : null;
  const cy = Number.isFinite(summary?.datasetCy) ? Number(summary.datasetCy) : null;
  const covarianceTanFov = -Math.tan(0.5);
  const pixelXSign = [-1, 1].includes(summary?.datasetPixelXSign)
    ? Number(summary.datasetPixelXSign)
    : 1;

  return {
    mode,
    enabled: enabled && !!cudaAlignedViewMatrix,
    viewMatrixSource: enabled ? 'dataset-transform-cuda-reader-c2w-inverse' : 'threejs-camera',
    signConversionMatrix,
    threeJsViewMatrix,
    threeJsToCudaViewMatrix,
    cudaAlignedViewMatrix,
    cudaAlignedCameraBasis: c2w
      ? {
          right: column3(c2w, 0),
          up: column3(c2w, 1),
          forward: column3(c2w, 2)
        }
      : null,
    intrinsics: { fx, fy, cx, cy },
    covarianceTanFovX: covarianceTanFov,
    covarianceTanFovY: covarianceTanFov,
    covarianceFocalContract: 'current-cuda-render-computeCov2D-uses-negative-tan-fov-0.5-rad',
    pixelXSign,
    pixelSignContract: 'debug-ablation-applied-to-center-projection-and-covariance-jacobian-x',
    projectionContract: enabled
      ? 'cuda-plus-z-forward-fx-fy-cx-cy'
      : 'threejs-camera-projection-matrix',
    screenYSign: 1,
    depthSign: 1
  };
}

function getCurrentUiDebugSummary() {
  return {
    drawPath: ui.drawPathSelect?.value ?? null,
    tileCompositePath: ui.tileCompositePathSelect?.value ?? null,
    tileCompositePrimitive: ui.tileCompositePrimitiveSelect?.value ?? null,
    time: Number.isFinite(Number(ui.timeSlider?.value)) ? Number(ui.timeSlider.value) : null,
    stride: Number.isFinite(Number(ui.strideSlider?.value)) ? Number(ui.strideSlider.value) : null,
    bgGray: Number.isFinite(Number(ui.bgGraySlider?.value)) ? Number(ui.bgGraySlider.value) : null
  };
}

function buildRawBoundsSummary() {
  if (!raw || !raw.xyz || raw.N <= 0) {
    return {
      available: false,
      count: raw?.N ?? 0,
      reason: raw ? 'missing-xyz-or-empty-scene' : 'scene-not-loaded'
    };
  }

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const dim = raw.xyzDim || 3;
  for (let i = 0; i < raw.N; i++) {
    for (let axis = 0; axis < 3; axis++) {
      const value = raw.xyz[i * dim + axis];
      if (!Number.isFinite(value)) continue;
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }

  if (min.some((value) => !Number.isFinite(value)) || max.some((value) => !Number.isFinite(value))) {
    return {
      available: false,
      count: raw.N,
      reason: 'non-finite-bounds'
    };
  }

  const center = min.map((value, axis) => 0.5 * (value + max[axis]));
  const size = max.map((value, axis) => value - min[axis]);
  return {
    available: true,
    count: raw.N,
    min,
    max,
    center,
    size
  };
}

function buildActualCameraSummary() {
  if (!camera) return null;
  camera.updateMatrixWorld(true);
  const forwardTarget = typeof camera.position?.clone === 'function' ? camera.position.clone() : null;
  const forward = camera.getWorldDirection && forwardTarget
    ? vector3ToArray(camera.getWorldDirection(forwardTarget))
    : null;
  return {
    position: vector3ToArray(camera.position),
    rotation: eulerToArray(camera.rotation),
    quaternion: quaternionToArray(camera.quaternion),
    up: vector3ToArray(camera.up),
    forward,
    fov: Number(camera.fov),
    aspect: Number(camera.aspect),
    near: Number(camera.near),
    far: Number(camera.far),
    matrix: matrix4ToRows(camera.matrix),
    matrixWorld: matrix4ToRows(camera.matrixWorld),
    matrixWorldInverse: matrix4ToRows(camera.matrixWorldInverse),
    projectionMatrix: matrix4ToRows(camera.projectionMatrix)
  };
}

function subtract3(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length >= 3 && b.length >= 3
    ? [Number(a[0]) - Number(b[0]), Number(a[1]) - Number(b[1]), Number(a[2]) - Number(b[2])]
    : null;
}

function vectorLengthSummary(v) {
  return Array.isArray(v) && v.length >= 3 ? length3(v.map(Number)) : null;
}

function referenceRightFromPose(pose) {
  const forward = normalize3(pose?.forward ?? []);
  const up = normalize3(pose?.up ?? []);
  return forward && up ? normalize3([
    forward[1] * up[2] - forward[2] * up[1],
    forward[2] * up[0] - forward[0] * up[2],
    forward[0] * up[1] - forward[1] * up[0]
  ]) : null;
}

function buildCameraControlContractComparison({ deterministicState, actualCamera, controlsSummary }) {
  const referencePose = deterministicState?.referenceCameraPose ?? null;
  const interactivePose = deterministicState?.convertedCameraPose ?? null;
  const actualForward = normalize3(actualCamera?.forward ?? []);
  const actualUp = normalize3(actualCamera?.up ?? []);
  const actualRight = normalize3(deterministicState?.actualCameraRight ?? []);
  const referenceForward = normalize3(referencePose?.forward ?? []);
  const referenceUp = normalize3(referencePose?.up ?? []);
  const referenceRight = referenceRightFromPose(referencePose);
  const interactiveUp = normalize3(interactivePose?.up ?? []);
  const positionDelta = subtract3(actualCamera?.position, referencePose?.position);
  const targetDelta = subtract3(controlsSummary?.target, referencePose?.target);
  return {
    schemaVersion: 'step131-camera-control-contract-comparison-v1',
    purpose: 'Compare fixed CUDA reference camera contract against current interactive Three.js/OrbitControls state without changing rendering.',
    cameraControlContract: deterministicState?.cameraControlContract ?? null,
    cameraOrientationPolicy: deterministicState?.cameraOrientationPolicy ?? null,
    activeDatasetViewMatrixMode: deterministicState?.datasetViewMatrixMode ?? 'threejs',
    fixedReference: {
      cameraSource: 'dataset-transform-matrix',
      datasetViewMatrixMode: 'cuda-aligned',
      referencePose,
      screenSpaceCamera: deterministicState?.fixedReferenceScreenSpaceCamera ?? null
    },
    interactive: {
      cameraSource: deterministicState?.cameraSource ?? null,
      datasetViewMatrixMode: deterministicState?.datasetViewMatrixMode ?? 'threejs',
      pose: interactivePose,
      actualCamera,
      controls: controlsSummary,
      screenSpaceCamera: deterministicState?.cudaAlignedScreenSpaceCamera ?? null
    },
    basisDotProducts: {
      actualForwardVsReferenceForward: actualForward && referenceForward ? dot3(actualForward, referenceForward) : null,
      actualUpVsReferenceUp: actualUp && referenceUp ? dot3(actualUp, referenceUp) : null,
      actualRightVsReferenceRight: actualRight && referenceRight ? dot3(actualRight, referenceRight) : null,
      interactiveUpVsReferenceUp: interactiveUp && referenceUp ? dot3(interactiveUp, referenceUp) : null
    },
    deltas: {
      actualPositionMinusReferencePosition: positionDelta,
      actualPositionDeltaLength: vectorLengthSummary(positionDelta),
      controlsTargetMinusReferenceTarget: targetDelta,
      controlsTargetDeltaLength: vectorLengthSummary(targetDelta)
    },
    screenAxisMapping: deterministicState?.screenAxisMapping ?? null,
    interpretationHints: {
      nearOneDotMeansAligned: true,
      nearMinusOneDotMeansFlipped: true,
      positionAndTargetShouldMatchBeforeManualInteraction: true,
      fixedReferenceUsesCudaAlignedProjectionSigns: true,
      interactiveUsesThreeJsCameraProjection: true
    }
  };
}

function getCameraDebugState() {
  const deterministicState = buildDeterministicStateSummary();
  const actualCamera = buildActualCameraSummary();
  const controlsSummary = {
    target: vector3ToArray(controls?.target),
    enabled: typeof controls?.enabled === 'boolean' ? controls.enabled : null,
    enableDamping: typeof controls?.enableDamping === 'boolean' ? controls.enableDamping : null,
    screenSpacePanning: typeof controls?.screenSpacePanning === 'boolean' ? controls.screenSpacePanning : null,
    panSpeed: Number.isFinite(controls?.panSpeed) ? Number(controls.panSpeed) : null,
    rotateSpeed: Number.isFinite(controls?.rotateSpeed) ? Number(controls.rotateSpeed) : null
  };
  return {
    timestamp: new Date().toISOString(),
    locationHref: window.location.href,
    rawQueryString: window.location.search.replace(/^\?/, ''),
    camera: actualCamera,
    controls: controlsSummary,
    deterministicState,
    cameraControlContractComparison: buildCameraControlContractComparison({
      deterministicState,
      actualCamera,
      controlsSummary
    }),
    convertedCameraPose: deterministicState.convertedCameraPose ?? null,
    lastRenderResultSummary: buildRenderResultInspectionSummary(latestRenderResult),
    canvasSizeSummary: buildCanvasSizeSummary(),
    sceneBounds: buildRawBoundsSummary(),
    uiState: getCurrentUiDebugSummary()
  };
}

function sampleCurrentFramebufferStats(options = {}) {
  const gpu = getGpu();
  return sampleFramebufferStatsForCanvas(gpu?.gl ?? null, canvas, options, buildCanvasSizeSummary());
}

async function captureCurrentDebugBundle(options = {}) {
  const includeInspect = !!options.includeInspect;
  let inspectActiveSplatResult = null;
  let inspectActiveSplatError = null;
  if (includeInspect) {
    try {
      inspectActiveSplatResult = await inspectActiveSplat({
        ensureCurrentFrame: options.ensureCurrentFrame !== false,
        inspectSource: options.inspectSource ?? deterministicQueryState.inspectSource ?? 'actual-draw',
        outputMode: options.outputMode ?? deterministicQueryState.inspectJsonMode ?? 'slim',
        index: Number.isFinite(Number(options.index)) ? Number(options.index) : 0
      });
    } catch (error) {
      inspectActiveSplatError = error?.message ?? 'unknown-inspect-error';
    }
  }

  const cameraDebugState = getCameraDebugState();
  const framebufferStats = sampleCurrentFramebufferStats(options.framebufferStats ?? {});
  const lastRenderResultSummary = buildRenderResultInspectionSummary(latestRenderResult);
  return {
    timestamp: new Date().toISOString(),
    locationHref: window.location.href,
    deterministicState: buildDeterministicStateSummary(),
    cameraDebugState,
    framebufferStats,
    lastRenderResultSummary,
    drawPathSummary: latestRenderResult?.drawPathSummary ?? null,
    canvasSizeSummary: buildCanvasSizeSummary(),
    inspectActiveSplatIncluded: includeInspect,
    inspectActiveSplat: inspectActiveSplatResult,
    inspectActiveSplatError
  };
}

function normalizeRepresentativeIndexList(input, fallbackReference = null) {
  const referenceLikeInput = Array.isArray(input?.selectedIndices) || Array.isArray(input?.splats)
    ? input
    : null;
  const source = Array.isArray(input)
    ? input
    : (Array.isArray(input?.indices)
        ? input.indices
        : (referenceLikeInput?.selectedIndices ?? fallbackReference?.selectedIndices));
  if (!Array.isArray(source)) return [];
  const out = [];
  const seen = new Set();
  for (const entry of source) {
    const value = Number.isFinite(Number(entry))
      ? Number(entry)
      : (Number.isFinite(Number(entry?.index)) ? Number(entry.index) : NaN);
    if (!Number.isFinite(value)) continue;
    const index = value | 0;
    if (seen.has(index)) continue;
    seen.add(index);
    out.push(index);
  }
  return out;
}

function toFiniteNumberOrNull(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function cloneNumberArray(values, length = null) {
  if (!Array.isArray(values) && !(values instanceof Float32Array)) return null;
  const count = Number.isFinite(length) ? Math.min(values.length, length | 0) : values.length;
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(toFiniteNumberOrNull(values[i]));
  }
  return out;
}

function computeRasterRectFromCenterRadius(centerPx, radiusPx) {
  if (!Array.isArray(centerPx) || centerPx.length < 2 || !Number.isFinite(radiusPx)) return null;
  const minX = Math.floor(centerPx[0] - radiusPx);
  const minY = Math.floor(centerPx[1] - radiusPx);
  const maxXExclusive = Math.floor(centerPx[0] + radiusPx) + 1;
  const maxYExclusive = Math.floor(centerPx[1] + radiusPx) + 1;
  return [minX, minY, maxXExclusive, maxYExclusive];
}

function computeTileCoverageFromTileRange(tileRange) {
  if (!Array.isArray(tileRange) || tileRange.length < 4) return null;
  const minX = Number(tileRange[0]);
  const minY = Number(tileRange[1]);
  const maxX = Number(tileRange[2]);
  const maxY = Number(tileRange[3]);
  if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null;
  return Math.max(0, (maxX - minX + 1) * (maxY - minY + 1));
}

function decodePackedPayloadItem(packed, itemIndex, floatsPerItem = 16) {
  const stride = Number.isFinite(floatsPerItem) ? Math.max(16, floatsPerItem | 0) : 16;
  const index = Number.isFinite(itemIndex) ? itemIndex | 0 : -1;
  const base = index * stride;
  if (!(packed instanceof Float32Array) || index < 0 || base + 16 > packed.length) return null;
  const centerPx = [packed[base + 0], packed[base + 1]];
  const radius = packed[base + 2];
  const depth = packed[base + 3];
  const colorAlpha = [
    packed[base + 4],
    packed[base + 5],
    packed[base + 6],
    packed[base + 7]
  ];
  const conic = [
    packed[base + 8],
    packed[base + 9],
    packed[base + 10]
  ];
  const misc = [
    packed[base + 12],
    packed[base + 13],
    packed[base + 14],
    packed[base + 15]
  ];
  const miscLooksLikeRect = misc.every(Number.isFinite) && misc[2] >= misc[0] && misc[3] >= misc[1];
  return {
    centerPx,
    radius,
    radiusPx: radius,
    depth,
    colorAlpha,
    color: colorAlpha.slice(0, 3),
    alpha: colorAlpha[3],
    opacity: colorAlpha[3],
    conic,
    reserved: packed[base + 11],
    misc,
    rasterRect: miscLooksLikeRect ? misc : computeRasterRectFromCenterRadius(centerPx, radius),
    rasterRectFromCenterRadius: computeRasterRectFromCenterRadius(centerPx, radius),
    packBaseFloatOffset: base,
    floatsPerItem: stride
  };
}

function buildActualPayloadFromVisibleItem(item, visibleIndex) {
  if (!item) return null;
  const centerPx = Array.isArray(item.centerPx)
    ? cloneNumberArray(item.centerPx, 2)
    : [toFiniteNumberOrNull(item.px), toFiniteNumberOrNull(item.py)];
  const radius = Number.isFinite(item.radiusPx) ? Number(item.radiusPx) : Number(item.radius);
  const colorAlpha = Array.isArray(item.colorAlpha)
    ? cloneNumberArray(item.colorAlpha, 4)
    : [
        ...(Array.isArray(item.color) ? cloneNumberArray(item.color, 3) : [0, 0, 0]),
        toFiniteNumberOrNull(item.opacity)
      ];
  const tileCoverage = computeTileCoverageFromTileRange(item.tileRange);
  return {
    payloadSource: 'visible',
    sourceItemIndex: visibleIndex,
    visibleIndex,
    originalSplatIndex: Number.isFinite(item.srcIndex) ? item.srcIndex | 0 : null,
    centerPx,
    depth: toFiniteNumberOrNull(item.depth),
    radius,
    radiusPx: radius,
    conic: cloneNumberArray(item.conic, 3),
    colorAlpha,
    color: colorAlpha ? colorAlpha.slice(0, 3) : null,
    alpha: colorAlpha ? colorAlpha[3] : null,
    opacity: colorAlpha ? colorAlpha[3] : null,
    rasterRect: cloneNumberArray(item.aabb, 4) ?? computeRasterRectFromCenterRadius(centerPx, radius),
    tileRange: cloneNumberArray(item.tileRange, 4),
    tileCoverage,
    stateConvention: typeof item.stateConvention === 'string' ? item.stateConvention : null,
    usedCuda4DStateHelper: typeof item.usedCuda4DStateHelper === 'boolean' ? item.usedCuda4DStateHelper : null,
    stateHelperVersion: typeof item.stateHelperVersion === 'string' ? item.stateHelperVersion : null
  };
}

function findPackedScreenSpacePayloadForIndex(packedScreenSpace, originalIndex) {
  const sourceItems = Array.isArray(packedScreenSpace?.sourceItems)
    ? packedScreenSpace.sourceItems
    : (Array.isArray(packedScreenSpace?.visible) ? packedScreenSpace.visible : []);
  let sourceItemIndex = -1;
  for (let i = 0; i < sourceItems.length; i++) {
    const srcIndex = Number(sourceItems[i]?.srcIndex);
    if (Number.isFinite(srcIndex) && (srcIndex | 0) === originalIndex) {
      sourceItemIndex = i;
      break;
    }
  }
  if (sourceItemIndex < 0) return null;

  const decoded = decodePackedPayloadItem(
    packedScreenSpace?.packed,
    sourceItemIndex,
    packedScreenSpace?.floatsPerItem
  );
  const sourceItem = sourceItems[sourceItemIndex];
  return {
    ...(decoded ?? buildActualPayloadFromVisibleItem(sourceItem, sourceItemIndex)),
    payloadSource: decoded ? 'packedScreenSpace.packed' : 'packedScreenSpace.sourceItems',
    packedIndex: sourceItemIndex,
    sourceItemIndex,
    visibleIndex: sourceItemIndex,
    originalSplatIndex: originalIndex,
    sourcePath: packedScreenSpace?.path ?? 'unknown',
    packedContract: packedScreenSpace?.packedContract ?? 'unknown',
    transformPath: packedScreenSpace?.transformSummary?.actualTransformPath ?? 'unknown',
    tileRange: cloneNumberArray(sourceItem?.tileRange, 4),
    tileCoverage: computeTileCoverageFromTileRange(sourceItem?.tileRange)
  };
}

function findAccumulationPayloadOccurrencesForIndex(tileCompositePlan, originalIndex) {
  const batches = Array.isArray(tileCompositePlan?.batches) ? tileCompositePlan.batches : [];
  const occurrences = [];
  let globalItemIndex = 0;
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    const packedCount = Number.isFinite(batch?.packedCount) ? Math.max(0, batch.packedCount | 0) : 0;
    const sourceIndices = batch?.sourceIndices instanceof Uint32Array ? batch.sourceIndices : null;
    const orderedIndices = batch?.orderedIndices instanceof Uint32Array ? batch.orderedIndices : null;
    for (let localIndex = 0; localIndex < packedCount; localIndex++) {
      const sourceSplatIndex = sourceIndices ? (sourceIndices[localIndex] | 0) : null;
      if (sourceSplatIndex !== originalIndex) continue;
      const decoded = decodePackedPayloadItem(batch.packed, localIndex, batch.floatsPerItem);
      occurrences.push({
        ...(decoded ?? {}),
        payloadSource: 'tileCompositePlan.batches[].packed',
        batchIndex,
        tileId: Number.isFinite(batch?.tileId) ? batch.tileId | 0 : -1,
        tile: [
          Number.isFinite(batch?.tx) ? batch.tx | 0 : 0,
          Number.isFinite(batch?.ty) ? batch.ty | 0 : 0
        ],
        tileRect: cloneNumberArray(batch?.rect, 4),
        localIndex,
        packedIndex: localIndex,
        accumulationGlobalItemIndex: globalItemIndex + localIndex,
        sourceVisibleIndex: orderedIndices ? (orderedIndices[localIndex] | 0) : null,
        originalSplatIndex: sourceSplatIndex,
        batchPackedCount: packedCount
      });
    }
    globalItemIndex += packedCount;
  }
  return occurrences;
}

function summarizeAccumulationOccurrenceConsistency(occurrences) {
  if (!Array.isArray(occurrences) || occurrences.length <= 1) {
    return { consistent: true, maxCenterDelta: 0, maxDepthDelta: 0, maxConicDelta: 0, maxRadiusDelta: 0 };
  }
  const first = occurrences[0];
  let maxCenterDelta = 0;
  let maxDepthDelta = 0;
  let maxConicDelta = 0;
  let maxRadiusDelta = 0;
  for (const occurrence of occurrences.slice(1)) {
    maxCenterDelta = Math.max(maxCenterDelta, vectorDistance(first.centerPx, occurrence.centerPx));
    maxDepthDelta = Math.max(maxDepthDelta, scalarAbsDelta(first.depth, occurrence.depth));
    maxConicDelta = Math.max(maxConicDelta, maxVectorAbsDelta(first.conic, occurrence.conic));
    maxRadiusDelta = Math.max(maxRadiusDelta, scalarAbsDelta(first.radius, occurrence.radius));
  }
  return {
    consistent: maxCenterDelta <= 1e-6 && maxDepthDelta <= 1e-6 && maxConicDelta <= 1e-9 && maxRadiusDelta <= 1e-6,
    maxCenterDelta,
    maxDepthDelta,
    maxConicDelta,
    maxRadiusDelta
  };
}

function scalarAbsDelta(a, b) {
  const av = Number(a);
  const bv = Number(b);
  return Number.isFinite(av) && Number.isFinite(bv) ? Math.abs(av - bv) : null;
}

function vectorDelta(a, b, length = null) {
  if (!Array.isArray(a) || !Array.isArray(b)) return null;
  const count = Number.isFinite(length) ? length : Math.min(a.length, b.length);
  const out = [];
  for (let i = 0; i < count; i++) {
    const av = Number(a[i]);
    const bv = Number(b[i]);
    out.push(Number.isFinite(av) && Number.isFinite(bv) ? bv - av : null);
  }
  return out;
}

function maxVectorAbsDelta(a, b, length = null) {
  const delta = vectorDelta(a, b, length);
  if (!Array.isArray(delta)) return null;
  let maxDelta = 0;
  for (const value of delta) {
    if (!Number.isFinite(value)) return null;
    maxDelta = Math.max(maxDelta, Math.abs(value));
  }
  return maxDelta;
}

function vectorDistance(a, b, length = null) {
  const delta = vectorDelta(a, b, length);
  if (!Array.isArray(delta)) return null;
  let sum = 0;
  for (const value of delta) {
    if (!Number.isFinite(value)) return null;
    sum += value * value;
  }
  return Math.sqrt(sum);
}

function getRepresentativeReferenceByIndex(referenceDebug) {
  const splats = Array.isArray(referenceDebug?.splats) ? referenceDebug.splats : [];
  const map = new Map();
  for (const splat of splats) {
    const index = Number(splat?.index);
    if (Number.isFinite(index)) map.set(index | 0, splat);
  }
  return map;
}

function buildReferencePayloadSummary(referenceEntry) {
  const projection = referenceEntry?.projections?.viewerCudaAlignedCurrent ?? null;
  if (!projection) return null;
  const color = Array.isArray(referenceEntry?.color) ? cloneNumberArray(referenceEntry.color, 3) : null;
  const alpha = Number.isFinite(projection.opacity)
    ? Number(projection.opacity)
    : (Number.isFinite(referenceEntry?.cudaNativeState?.opacity) ? Number(referenceEntry.cudaNativeState.opacity) : null);
  return {
    centerPx: cloneNumberArray(projection.centerPx, 2),
    depth: toFiniteNumberOrNull(projection.depth),
    conic: cloneNumberArray(projection.conic, 3),
    radius: toFiniteNumberOrNull(projection.radius),
    radiusPx: toFiniteNumberOrNull(projection.radius),
    rasterRect: cloneNumberArray(projection.rasterRect, 4),
    color,
    alpha,
    opacity: alpha,
    colorAlpha: color ? [...color, alpha] : null,
    culled: !!projection.culled,
    cullReason: projection.cullReason ?? 'none'
  };
}

function buildPayloadComparison(referencePayload, actualPayload) {
  if (!referencePayload || !actualPayload) return null;
  const centerDelta = vectorDelta(referencePayload.centerPx, actualPayload.centerPx, 2);
  const conicDelta = vectorDelta(referencePayload.conic, actualPayload.conic, 3);
  const rasterRectDelta = vectorDelta(referencePayload.rasterRect, actualPayload.rasterRect, 4);
  const colorDelta = vectorDelta(referencePayload.color, actualPayload.color, 3);
  return {
    centerDelta,
    centerDistance: vectorDistance(referencePayload.centerPx, actualPayload.centerPx, 2),
    depthDelta: scalarAbsDelta(referencePayload.depth, actualPayload.depth),
    conicDelta,
    conicMaxAbsDelta: maxVectorAbsDelta(referencePayload.conic, actualPayload.conic, 3),
    radiusDelta: scalarAbsDelta(referencePayload.radius, actualPayload.radius),
    rasterRectDelta,
    rasterRectMaxAbsDelta: maxVectorAbsDelta(referencePayload.rasterRect, actualPayload.rasterRect, 4),
    alphaDelta: scalarAbsDelta(referencePayload.alpha, actualPayload.alpha),
    colorDelta,
    colorMaxAbsDelta: maxVectorAbsDelta(referencePayload.color, actualPayload.color, 3)
  };
}

function summarizeRepresentativePayloadComparisons(items) {
  const found = items.filter((item) => item.found);
  const missing = items.filter((item) => !item.found);
  const stats = {};
  const fields = [
    ['centerDistance', (item) => item.compare?.centerDistance],
    ['depthAbsDelta', (item) => item.compare?.depthDelta],
    ['conicMaxAbsDelta', (item) => item.compare?.conicMaxAbsDelta],
    ['radiusAbsDelta', (item) => item.compare?.radiusDelta],
    ['rasterRectMaxAbsDelta', (item) => item.compare?.rasterRectMaxAbsDelta],
    ['alphaAbsDelta', (item) => item.compare?.alphaDelta],
    ['colorMaxAbsDelta', (item) => item.compare?.colorMaxAbsDelta]
  ];
  for (const [name, getter] of fields) {
    const values = found.map(getter).filter(Number.isFinite).sort((a, b) => a - b);
    stats[name] = values.length > 0
      ? {
          count: values.length,
          mean: values.reduce((sum, value) => sum + value, 0) / values.length,
          median: values[Math.floor(values.length / 2)],
          max: values[values.length - 1]
        }
      : { count: 0, mean: null, median: null, max: null };
  }
  const missingReasons = {};
  for (const item of missing) {
    const reason = item.missingReason ?? 'unknown';
    missingReasons[reason] = (missingReasons[reason] ?? 0) + 1;
  }
  const allCompared = found.length > 0 && found.every((item) => !!item.compare);
  const payloadMatchesDebug =
    allCompared &&
    stats.centerDistance.max !== null && stats.centerDistance.max <= 1e-3 &&
    stats.depthAbsDelta.max !== null && stats.depthAbsDelta.max <= 1e-4 &&
    stats.conicMaxAbsDelta.max !== null && stats.conicMaxAbsDelta.max <= 1e-6 &&
    stats.radiusAbsDelta.max !== null && stats.radiusAbsDelta.max <= 1e-6;
  return {
    selectedCount: items.length,
    foundCount: found.length,
    missingCount: missing.length,
    missingReasons,
    stats,
    indexMappingProblemLikely: missing.length > 0 || found.some((item) => !Number.isFinite(item.actualPayload?.originalSplatIndex)),
    payloadMatchesDebug,
    classification: missing.length > 0
      ? 'C'
      : (payloadMatchesDebug ? 'A' : 'B'),
    classificationReason: missing.length > 0
      ? 'one-or-more-representative-indices-missing-from-actual-payload'
      : (payloadMatchesDebug
          ? 'debug-viewerCudaAlignedCurrent-values-match-actual-payload-within-tolerance'
          : 'debug-viewerCudaAlignedCurrent-values-differ-from-actual-payload')
  };
}

function inspectActualPayloadForOriginalIndex(renderResult, originalIndex) {
  if (!renderResult) {
    return {
      found: false,
      missingReason: 'payload-not-retained',
      visiblePayload: null,
      packedPayload: null,
      accumulationOccurrences: []
    };
  }
  const visible = Array.isArray(renderResult.visible) ? renderResult.visible : [];
  const visibleIndex = visible.findIndex((item) => {
    const srcIndex = Number(item?.srcIndex);
    return Number.isFinite(srcIndex) && (srcIndex | 0) === originalIndex;
  });
  const visiblePayload = visibleIndex >= 0
    ? buildActualPayloadFromVisibleItem(visible[visibleIndex], visibleIndex)
    : null;
  const packedPayload = findPackedScreenSpacePayloadForIndex(renderResult.packedScreenSpace, originalIndex);
  const accumulationOccurrences = findAccumulationPayloadOccurrencesForIndex(renderResult.tileCompositePlan, originalIndex);
  const accumulationFirst = accumulationOccurrences.length > 0 ? accumulationOccurrences[0] : null;
  const actualPayload = accumulationFirst ?? packedPayload ?? visiblePayload;
  const found = !!actualPayload;
  let missingReason = 'none';
  if (!found) {
    if (visible.length > 0 && visible.every((item) => !Number.isFinite(item?.srcIndex))) {
      missingReason = 'source-index-not-preserved';
    } else if (!renderResult.packedScreenSpace && !renderResult.tileCompositePlan) {
      missingReason = 'payload-not-retained';
    } else {
      missingReason = 'not-visible-or-culled';
    }
  }
  return {
    found,
    missingReason,
    actualPayload,
    visiblePayload,
    packedPayload,
    accumulationPayload: accumulationFirst,
    accumulationOccurrences,
    accumulationOccurrenceCount: accumulationOccurrences.length,
    accumulationOccurrenceConsistency: summarizeAccumulationOccurrenceConsistency(accumulationOccurrences)
  };
}

function hasRetainedActualPayload(renderResult) {
  if (!renderResult) return false;
  if (Array.isArray(renderResult.visible) && renderResult.visible.length > 0) return true;
  if (renderResult.packedScreenSpace?.packed instanceof Float32Array) return true;
  if (Array.isArray(renderResult.packedScreenSpace?.sourceItems) && renderResult.packedScreenSpace.sourceItems.length > 0) return true;
  if (Array.isArray(renderResult.tileCompositePlan?.batches) && renderResult.tileCompositePlan.batches.length > 0) return true;
  return false;
}

function buildActualPayloadRetentionSummary(renderResult) {
  const visible = Array.isArray(renderResult?.visible) ? renderResult.visible : [];
  const packedScreenSpace = renderResult?.packedScreenSpace ?? null;
  const sourceItems = Array.isArray(packedScreenSpace?.sourceItems) ? packedScreenSpace.sourceItems : [];
  const batches = Array.isArray(renderResult?.tileCompositePlan?.batches) ? renderResult.tileCompositePlan.batches : [];
  const batchWithPackedCount = batches.filter((batch) => batch?.packed instanceof Float32Array).length;
  const batchWithSourceIndicesCount = batches.filter((batch) => batch?.sourceIndices instanceof Uint32Array).length;
  const visibleWithSrcIndexCount = visible.filter((item) => Number.isFinite(Number(item?.srcIndex))).length;
  const sourceItemsWithSrcIndexCount = sourceItems.filter((item) => Number.isFinite(Number(item?.srcIndex))).length;
  return {
    renderResultPresent: !!renderResult,
    retainedActualPayload: hasRetainedActualPayload(renderResult),
    visibleCount: visible.length,
    visibleWithSrcIndexCount,
    visibleSrcIndexPreserved: visible.length > 0 && visibleWithSrcIndexCount === visible.length,
    packedScreenSpacePresent: !!packedScreenSpace,
    packedScreenSpacePackedPresent: packedScreenSpace?.packed instanceof Float32Array,
    packedScreenSpacePackedCount: Number.isFinite(packedScreenSpace?.packedCount) ? packedScreenSpace.packedCount : 0,
    packedScreenSpaceFloatsPerItem: Number.isFinite(packedScreenSpace?.floatsPerItem) ? packedScreenSpace.floatsPerItem : 0,
    packedScreenSpaceSourceItemCount: sourceItems.length,
    packedScreenSpaceSourceItemsWithSrcIndexCount: sourceItemsWithSrcIndexCount,
    packedScreenSpaceSrcIndexPreserved: sourceItems.length > 0 && sourceItemsWithSrcIndexCount === sourceItems.length,
    tileCompositePlanPresent: !!renderResult?.tileCompositePlan,
    tileCompositeBatchCount: batches.length,
    tileCompositeBatchWithPackedCount: batchWithPackedCount,
    tileCompositeBatchWithSourceIndicesCount: batchWithSourceIndicesCount,
    tileCompositeSourceIndicesPreserved: batches.length > 0 && batchWithSourceIndicesCount === batches.length,
    tileCompositeTotalPackedCount: batches.reduce((sum, batch) => (
      sum + (Number.isFinite(batch?.packedCount) ? Math.max(0, batch.packedCount | 0) : 0)
    ), 0),
    actualDrawPath:
      renderResult?.drawThroughputSummary?.actualDrawPath ??
      renderResult?.drawPathSummary?.actualPath ??
      'none',
    tileCompositePath: renderResult?.executionSummary?.tileCompositePath ?? 'none',
    tileCompositePrimitive: renderResult?.executionSummary?.tileCompositePrimitive ?? 'none'
  };
}

function delayMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms | 0)));
}

function waitForAnimationFrameBoundary() {
  if (typeof requestAnimationFrame !== 'function') {
    return delayMs(16);
  }
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function appendTileCompositorFinalPresentTraceRecord(record) {
  if (!record?.finalPresentRecord) {
    return;
  }
  webgpuTileCompositorFinalPresentTraceRecords.push(record);
  while (
    webgpuTileCompositorFinalPresentTraceRecords.length >
    WEBGPU_TILE_COMPOSITOR_RAF_TRACE_RING_BUFFER_CAPACITY
  ) {
    webgpuTileCompositorFinalPresentTraceRecords.shift();
  }
}

function snapshotTileCompositorFinalPresentTraceRecords() {
  return webgpuTileCompositorFinalPresentTraceRecords.slice();
}

function buildViewerDebugDataReadinessSummary() {
  const rawCount = Number.isFinite(raw?.count)
    ? Number(raw.count)
    : Number.isFinite(raw?.N)
      ? Number(raw.N)
      : Array.isArray(raw?.xyz) || ArrayBuffer.isView(raw?.xyz)
        ? Math.floor(raw.xyz.length / Math.max(1, raw.xyzDim || 3))
        : 0;
  return {
    rawLoaded: !!raw,
    rawCount,
    latestRenderResultPresent: !!latestRenderResult,
    defaultSceneLoadInFlight: !!defaultSceneLoadPromise
  };
}

function buildRawAssetLineageSummary() {
  const rawCount = Number.isFinite(raw?.count)
    ? Number(raw.count)
    : Number.isFinite(raw?.N)
      ? Number(raw.N)
      : Array.isArray(raw?.xyz) || ArrayBuffer.isView(raw?.xyz)
        ? Math.floor(raw.xyz.length / Math.max(1, raw.xyzDim || 3))
        : null;
  return {
    rawLoaded: !!raw,
    rawCount,
    count: rawCount,
    assetPath:
      raw?.assetPath ??
      raw?.sourcePath ??
      raw?.filePath ??
      raw?.url ??
      deterministicQueryState.defaultSceneUrl ??
      null,
    hash: raw?.assetSha256 ?? raw?.sha256 ?? raw?.hash ?? null,
    sha256: raw?.assetSha256 ?? raw?.sha256 ?? raw?.hash ?? null,
    assetSha256: raw?.assetSha256 ?? raw?.sha256 ?? raw?.hash ?? null,
    assetSizeBytes: raw?.assetSizeBytes ?? raw?.sizeBytes ?? null,
    assetSourceKind: raw?.assetSourceKind ?? null,
    assetFormat: raw?.version === 2 ? 'SPL4-v2' : raw?.assetFormat ?? null,
    assetRecordIndexPreservedByParser:
      raw?.version === 2
        ? true
        : null,
    assetRecordIndexPreservationSource:
      raw?.version === 2
        ? 'parseSplat4DV2 sequential per-Gaussian record loop into raw typed arrays'
        : null,
    checkpointToAssetMappingArtifact:
      raw?.checkpointToAssetMappingArtifact ??
      raw?.indexMappingArtifact ??
      null,
    conversionReorderKnown:
      raw?.conversionReorderKnown ??
      (raw?.checkpointToAssetMappingArtifact || raw?.indexMappingArtifact ? true : null),
    conversionReorderApplied: raw?.conversionReorderApplied ?? null,
    lineageStatus:
      raw?.assetSha256 || raw?.sha256 || raw?.hash
        ? 'available'
        : raw
          ? 'partial-no-browser-file-hash'
          : 'unknown-no-scene-loaded'
  };
}

function buildStep114PreCullEvidenceMap(webgpuVisibleRecordDryRunResult) {
  const evidence =
    (webgpuVisibleRecordDryRunResult?.artifactRole ===
    'optional-bounded-detailed-lineage'
      ? webgpuVisibleRecordDryRunResult
      : null) ??
    webgpuVisibleRecordDryRunResult?.step114PreCullDirectEvidence ??
    webgpuVisibleRecordDryRunResult?.webgpuPreCullDirectGaussianEvidence ??
    null;
  const map = new Map();
  if (!Array.isArray(evidence?.records)) return map;
  for (const record of evidence.records) {
    const index = Number(record?.srcIndex ?? record?.sourceIndex);
    if (!Number.isFinite(index)) continue;
    map.set(index | 0, record);
  }
  return map;
}

function isStep114PreCullEvidenceAvailable(preCullEvidence) {
  if (!preCullEvidence || typeof preCullEvidence !== 'object') return false;
  const index = Number(preCullEvidence.srcIndex ?? preCullEvidence.sourceIndex);
  const source = String(preCullEvidence.actualEvidenceSource ?? '');
  return (
    Number.isFinite(index) &&
    preCullEvidence.available === true &&
    source.includes('webgpu-production') &&
    source.includes('readback')
  );
}

function classifyStep114PreCullEvidence(preCullEvidence) {
  if (!preCullEvidence) {
    return {
      available: false,
      classification: 'missing',
      reason: 'pre-cull-record-not-found-for-src-index'
    };
  }
  const available = isStep114PreCullEvidenceAvailable(preCullEvidence);
  if (!available) {
    return {
      available: false,
      classification: 'invalid',
      reason:
        preCullEvidence.invalidReason ??
        preCullEvidence.reason ??
        'pre-cull-record-source-or-availability-contract-invalid'
    };
  }
  if (preCullEvidence.valid === true) {
    return {
      available: true,
      classification: 'evidence-available',
      reason: 'pre-cull-production-readback-record-available-and-valid'
    };
  }
  return {
    available: true,
    classification: 'explicitly-culled',
    reason:
      preCullEvidence.culledReason ??
      preCullEvidence.cullReason ??
      'pre-cull-production-readback-record-explicitly-culled'
  };
}

function mergeStep114PreCullEvidenceRecord(record, preCullEvidence) {
  const preCullClassification = classifyStep114PreCullEvidence(preCullEvidence);
  if (!preCullEvidence) {
    return {
      ...record,
      preCullEvidenceAvailable: false,
      preCullAvailabilityClassification: preCullClassification.classification,
      preCullAvailabilityReason: preCullClassification.reason
    };
  }
  const preCullValid = preCullEvidence.valid === true;
  const preCullAvailable = preCullClassification.available === true;
  const cullReason =
    preCullEvidence.culledReason ??
    preCullEvidence.cullReason ??
    preCullEvidence.invalidReason ??
    (preCullValid ? 'none' : 'webgpu-visible-record-pre-cull-validity-failed');
  return {
    ...record,
    actualEvidenceSource: preCullAvailable
      ? 'webgpu-production-wgsl-visible-record-pre-cull-readback'
      : record.actualEvidenceSource,
    actualEvidenceDispatch: preCullAvailable
      ? 'same-webgpu-production-visible-record-dry-run-dispatch'
      : record.actualEvidenceDispatch ?? null,
    preCullEvidenceAvailable: preCullAvailable,
    preCullAvailabilityClassification: preCullClassification.classification,
    preCullAvailabilityReason: preCullClassification.reason,
    preCullEvidenceSource: preCullEvidence.actualEvidenceSource ?? null,
    found: record.found || preCullAvailable,
    invalid: preCullAvailable ? false : record.invalid,
    worldPosition:
      preCullEvidence.rawSourcePosition ??
      preCullEvidence.sourceWorldPosition ??
      record.worldPosition,
    temporalWorldPosition:
      preCullEvidence.temporalWorldPosition ??
      preCullEvidence.worldPosition ??
      record.temporalWorldPosition,
    temporalEvaluation:
      preCullEvidence.temporalEvaluation ??
      record.temporalEvaluation ??
      null,
    cameraSpacePosition:
      preCullEvidence.cameraSpacePosition ?? record.cameraSpacePosition,
    clipPosition: preCullEvidence.clipPosition ?? record.clipPosition,
    ndc: preCullEvidence.ndc ?? record.ndc,
    screenCenter:
      preCullEvidence.screenCenter ??
      preCullEvidence.centerPx ??
      record.screenCenter,
    centerPx:
      preCullEvidence.screenCenter ??
      preCullEvidence.centerPx ??
      record.centerPx,
    depth: preCullEvidence.depth ?? record.depth,
    radius:
      preCullEvidence.radius ??
      preCullEvidence.footprintRadius ??
      record.radius,
    footprintRadius:
      preCullEvidence.footprintRadius ??
      preCullEvidence.radius ??
      record.footprintRadius,
    valid: preCullValid || record.valid,
    culled: preCullAvailable ? !preCullValid : record.culled,
    culledStage:
      preCullEvidence.culledStage ??
      (preCullAvailable && !preCullValid ? 'visible-record-pre-cull-validity' : null),
    culledReason: cullReason,
    cullReason: cullReason,
    missingReason: preCullAvailable ? null : record.missingReason,
    preCullDirectEvidence: preCullEvidence
  };
}

function buildDirectGaussianEvidenceRecord(renderResult, srcIndex, preCullEvidenceMap = null) {
  const index = Number(srcIndex);
  if (!Number.isFinite(index)) return null;
  const originalIndex = index | 0;
  const actual = inspectActualPayloadForOriginalIndex(renderResult, originalIndex);
  const preCullEvidence = preCullEvidenceMap?.get(originalIndex) ?? null;
  const preCullClassification = classifyStep114PreCullEvidence(preCullEvidence);
  const preCullAvailable = preCullClassification.available === true;
  const xyzBase = originalIndex * Math.max(1, raw?.xyzDim ?? 3);
  const worldPosition = raw?.xyz
    ? [
        toFiniteNumberOrNull(raw.xyz[xyzBase + 0]),
        toFiniteNumberOrNull(raw.xyz[xyzBase + 1]),
        toFiniteNumberOrNull(raw.xyz[xyzBase + 2])
      ]
    : null;
  const payload = actual.actualPayload ?? actual.visiblePayload ?? actual.packedPayload ?? actual.accumulationPayload ?? null;
  const duplicateOccurrenceCount = Math.max(0, (actual.accumulationOccurrenceCount ?? 0) - 1);
  const record = {
    srcIndex: originalIndex,
    sourceIndex: originalIndex,
    actualEvidenceSource: payload
      ? `webgpu-production-${payload.payloadSource ?? 'payload'}`
      : 'webgpu-production-payload-missing',
    requestedByCanonicalIndexSet: true,
    found: actual.found,
    missingReason: actual.missingReason,
    invalid: !payload && actual.missingReason !== 'not-visible-or-culled',
    duplicateOccurrenceCount,
    originalIndexPreserved:
      preCullAvailable ||
      payload?.originalSplatIndex === originalIndex ||
      actual.visiblePayload?.originalSplatIndex === originalIndex ||
      actual.packedPayload?.originalSplatIndex === originalIndex ||
      actual.accumulationPayload?.originalSplatIndex === originalIndex,
    worldPosition,
    temporalWorldPosition: worldPosition,
    cameraSpacePosition: payload?.cameraSpacePosition ?? null,
    clipPosition: payload?.clipPosition ?? null,
    ndc: payload?.ndc ?? null,
    screenCenter: payload?.centerPx ?? null,
    centerPx: payload?.centerPx ?? null,
    depth: payload?.depth ?? null,
    radius: payload?.radius ?? payload?.radiusPx ?? null,
    footprintRadius: payload?.radius ?? payload?.radiusPx ?? null,
    conic: payload?.conic ?? null,
    valid: !!payload,
    culled: !payload,
    cullReason: payload ? 'none' : actual.missingReason,
    payloadSource: payload?.payloadSource ?? null,
    visiblePayloadPresent: !!actual.visiblePayload,
    packedPayloadPresent: !!actual.packedPayload,
    accumulationPayloadPresent: !!actual.accumulationPayload,
    accumulationOccurrenceCount: actual.accumulationOccurrenceCount,
    accumulationOccurrenceConsistency: actual.accumulationOccurrenceConsistency,
    sourcePath: payload?.sourcePath ?? null,
    packedContract: payload?.packedContract ?? null,
    tileRange: payload?.tileRange ?? null,
    tileCoverage: payload?.tileCoverage ?? null
  };
  return mergeStep114PreCullEvidenceRecord(record, preCullEvidence);
}

function countRawSourcePositionMatches(targetPosition, tolerance = 1e-6) {
  if (!targetPosition || !raw?.xyz) {
    return {
      matchCount: 0,
      matchingIndices: [],
      ready: false,
      reason: 'raw-source-position-or-runtime-xyz-buffer-missing'
    };
  }
  const dim = Math.max(1, raw.xyzDim ?? 3);
  const count = Number.isFinite(Number(raw.N))
    ? Number(raw.N)
    : Math.floor(raw.xyz.length / dim);
  const matchingIndices = [];
  for (let i = 0; i < count; i += 1) {
    const base = i * dim;
    const dx = Math.abs(Number(raw.xyz[base + 0]) - targetPosition[0]);
    const dy = Math.abs(Number(raw.xyz[base + 1]) - targetPosition[1]);
    const dz = Math.abs(Number(raw.xyz[base + 2]) - targetPosition[2]);
    if (dx <= tolerance && dy <= tolerance && dz <= tolerance) {
      matchingIndices.push(i);
      if (matchingIndices.length > 4) break;
    }
  }
  return {
    matchCount: matchingIndices.length,
    matchingIndices,
    ready: matchingIndices.length === 1,
    reason:
      matchingIndices.length === 1
        ? 'runtime-asset-source-position-unique-for-src-index'
        : 'runtime-asset-source-position-not-unique-or-missing'
  };
}

function buildSourcePositionUniquenessEvidence(records) {
  const rows = [];
  for (const record of records) {
    const targetPosition =
      record.preCullDirectEvidence?.rawSourcePosition ??
      record.worldPosition ??
      null;
    const uniqueness = countRawSourcePositionMatches(targetPosition);
    rows.push({
      srcIndex: record.srcIndex,
      targetPosition,
      ...uniqueness,
      requestedIndexMatchesUniquePosition:
        uniqueness.ready === true && uniqueness.matchingIndices[0] === record.srcIndex
    });
  }
  const ready =
    rows.length > 0 &&
    rows.every((row) => row.requestedIndexMatchesUniquePosition === true);
  return {
    schemaVersion: 'phase3-step114-fix7-source-position-uniqueness-v1',
    source:
      'browser-loaded-runtime-asset-raw-xyz-buffer-scanned-against-cuda-direct-source-position',
    ready,
    checkedCount: rows.length,
    uniqueMatchCount: rows.filter((row) => row.ready === true).length,
    requestedIndexMatchCount: rows.filter(
      (row) => row.requestedIndexMatchesUniquePosition === true
    ).length,
    tolerance: 1e-6,
    rows,
    decision: ready
      ? 'source-position-unique-mapping-evidence-ready'
      : 'source-position-unique-mapping-evidence-blocked'
  };
}

function buildWebGpuDirectGaussianEvidence(
  renderResult,
  requestedSrcIndices = [],
  { webgpuVisibleRecordDryRunResult = null } = {}
) {
  const indices = normalizeRepresentativeIndexList(requestedSrcIndices);
  const preCullEvidenceMap = buildStep114PreCullEvidenceMap(
    webgpuVisibleRecordDryRunResult
  );
  const records = indices
    .map((index) => buildDirectGaussianEvidenceRecord(renderResult, index, preCullEvidenceMap))
    .filter(Boolean);
  const sourcePositionUniquenessEvidence =
    buildSourcePositionUniquenessEvidence(records);
  const foundCount = records.filter((record) => record.found).length;
  const missingCount = records.filter((record) => !record.found).length;
  const invalidCount = records.filter((record) => record.invalid).length;
  const duplicateCount = records.reduce(
    (sum, record) => sum + Math.max(0, record.duplicateOccurrenceCount ?? 0),
    0
  );
  const preCullAvailableCount = records.filter(
    (record) => record.preCullAvailabilityClassification === 'evidence-available'
  ).length;
  const preCullCulledCount = records.filter(
    (record) => record.preCullAvailabilityClassification === 'explicitly-culled'
  ).length;
  const preCullMissingCount = records.filter(
    (record) => record.preCullAvailabilityClassification === 'missing'
  ).length;
  const preCullInvalidCount = records.filter(
    (record) => record.preCullAvailabilityClassification === 'invalid'
  ).length;
  const countAvailableField = (fieldName) =>
    records.filter((record) => record.preCullDirectEvidence?.actualFieldAvailability?.[fieldName] === true).length;
  const directEvidenceLayout =
    records.find((record) => record.preCullDirectEvidence?.diagnosticLayout?.directEvidenceLayout)
      ?.preCullDirectEvidence?.diagnosticLayout?.directEvidenceLayout ?? null;
  return {
    available: indices.length > 0,
    actualEvidenceSource: preCullEvidenceMap.size > 0
      ? 'webgpu-production-wgsl-visible-record-pre-cull-readback'
      : 'webgpu-production-render-result-visible-packed-or-tile-compositor-payload',
    actualEvidenceDispatch: preCullEvidenceMap.size > 0
      ? 'same-webgpu-production-visible-record-dry-run-dispatch'
      : 'same-production-renderCurrentFrame/latestRenderResult-consumed-by-presentation',
    requestedSrcIndices: indices,
    recordCount: records.length,
    foundCount,
    missingCount,
    duplicateCount,
    invalidCount,
    records,
    recordSummary: {
      requestedCount: indices.length,
      recordCount: records.length,
      foundCount,
      missingCount,
      duplicateCount,
      invalidCount,
      allRecordsUseRequestedOriginalIndex:
        records.length === indices.length &&
        records.every((record) => record.originalIndexPreserved === true),
      preCullAvailableCount,
      preCullCulledCount,
      preCullMissingCount,
      preCullInvalidCount
    },
    indexSemantics: {
      requestedIndexRole: 'CUDA direct rasterizer selected checkpoint srcIndex',
      runtimeIndexRole: 'WebGPU originalSplatIndex/srcIndex carried through pre-cull visible-record dispatch and visible/tile payloads',
      runtimeOriginalIndexPreserved:
        records.length > 0 && records.every((record) => record.originalIndexPreserved === true),
      preCullRuntimeOriginalIndexPreserved:
        records.length > 0 &&
        records.every((record) => record.preCullEvidenceAvailable === true),
      sourcePositionUniquenessEvidence,
      productionOrderMayDiffer: true,
      sortCompactionPreservesOriginalIndex: records.some((record) => record.accumulationPayloadPresent)
    },
    preCullEvidenceSummary: {
      available: preCullEvidenceMap.size > 0,
      source: preCullEvidenceMap.size > 0
        ? 'webgpu-visible-record-dry-run-step114-pre-cull-direct-evidence'
        : 'not-provided',
      recordCount: preCullEvidenceMap.size,
      requestedRecordCount: indices.length,
      matchedRequestedRecordCount: records.filter(
        (record) => record.preCullEvidenceAvailable === true
      ).length,
      evidenceAvailableCount: preCullAvailableCount,
      explicitlyCulledCount: preCullCulledCount,
      missingCount: preCullMissingCount,
      invalidCount: preCullInvalidCount,
      availabilityClassifications: records.map((record) => ({
        srcIndex: record.srcIndex,
        classification: record.preCullAvailabilityClassification,
        reason: record.preCullAvailabilityReason
      })),
      directEvidenceLayout,
      fieldAvailabilitySummary: {
        rawSourcePositionCount: countAvailableField('rawSourcePosition'),
        temporalWorldPositionCount: countAvailableField('temporalWorldPosition'),
        cameraSpacePositionCount: countAvailableField('cameraSpacePosition'),
        clipPositionCount: countAvailableField('clipPosition'),
        ndcCount: countAvailableField('ndc'),
        screenCenterCount: countAvailableField('screenCenter'),
        depthCount: countAvailableField('depth'),
        radiusCount: countAvailableField('radius')
      }
    },
    productionDiagnosticSeparation: {
      productionOutputDependsOnDirectReadback: false,
      readbackPurpose: 'Step114 manifest evidence only',
      productionPayloadConsumedByPresentation: !!renderResult
    },
    blockedReason: indices.length <= 0
      ? 'canonical-comparison-index-set-not-provided'
      : (records.length <= 0
          ? 'webgpu-direct-record-build-produced-no-records'
          : null)
  };
}

function captureWebGpuRenderStateManifestDebug(options = {}) {
  const input = options ?? {};
  const canonicalComparisonSrcIndices = normalizeRepresentativeIndexList(
    input.canonicalComparisonSrcIndices ?? input.selectedSrcIndices ?? input.indices
  );
  const directGaussianEvidence = buildWebGpuDirectGaussianEvidence(
    latestRenderResult,
    canonicalComparisonSrcIndices,
    {
      webgpuVisibleRecordDryRunResult:
        input.webgpuDetailedLineageArtifact ??
        input.webgpuVisibleRecordDryRunResult ??
        (typeof window !== 'undefined'
          ? window.__phase3LatestWebGpuVisibleRecordDetailedLineageArtifact ??
            window.__phase3LatestWebGpuVisibleRecordDryRunResult
          : null)
    }
  );
  return buildWebGpuRenderStateManifest({
    raw,
    productionEvaluationInputContract: latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract ?? null,
    deterministicState: buildDeterministicStateSummary(),
    canvasSizeSummary: buildCanvasSizeSummary(),
    renderResultSummary: buildRenderResultInspectionSummary(latestRenderResult),
    pngCaptureStatus: input.pngCaptureStatus ?? null,
    rawSummary: buildRawAssetLineageSummary(),
    canonicalComparisonSrcIndices,
    directGaussianEvidence,
    captureStateContract: input.captureStateContract ?? null,
    phaseStep: input.phaseStep ?? 'phase3-step114',
    comparisonMode:
      input.comparisonMode ??
      'phase3-step114-cuda-reference-provenance-render-state-audit'
  });
}

async function waitForViewerDebugDataReady({
  timeoutMs = 8000,
  retryDefaultScene = true,
  requireRaw = true,
  requireLatestRenderResult = false
} = {}) {
  const start = performance.now();
  const attempts = [];
  if (!raw && retryDefaultScene && fileIO?.loadDefaultScene) {
    if (!defaultSceneLoadPromise) {
    defaultSceneLoadPromise = fileIO.loadStartup(deterministicQueryState.adoptedProfile);
      attempts.push({ stage: 'start-default-scene-load-retry' });
    } else {
      attempts.push({ stage: 'await-existing-default-scene-load' });
    }
  }
  while (performance.now() - start < timeoutMs) {
    const ready =
      (!requireRaw || !!raw) &&
      (!requireLatestRenderResult || !!latestRenderResult);
    if (ready) {
      return {
        ready: true,
        waitedMs: performance.now() - start,
        attempts,
        ...buildViewerDebugDataReadinessSummary()
      };
    }
    if (defaultSceneLoadPromise) {
      await Promise.race([
        defaultSceneLoadPromise.catch((error) => {
          attempts.push({
            stage: 'default-scene-load-error',
            message: error?.message ?? String(error)
          });
          return null;
        }),
        delayMs(50)
      ]);
    } else {
      await delayMs(50);
    }
  }
  return {
    ready: false,
    waitedMs: performance.now() - start,
    attempts,
    ...buildViewerDebugDataReadinessSummary()
  };
}

async function waitForRenderSchedulerIdle(timeoutMs = 2000) {
  const start = performance.now();
  while (
    scheduler?.state &&
    (scheduler.state.rendering || scheduler.state.renderPending) &&
    performance.now() - start < timeoutMs
  ) {
    await delayMs(16);
  }
  return {
    idle: !scheduler?.state || (!scheduler.state.rendering && !scheduler.state.renderPending),
    waitedMs: performance.now() - start,
      schedulerState: scheduler?.state
        ? {
            rendering: !!scheduler.state.rendering,
            renderPending: !!scheduler.state.renderPending,
            needsRenderAgain: !!scheduler.state.needsRenderAgain,
            lastRenderFailed: scheduler.state.lastRenderFailed === true,
            lastRenderError: scheduler.state.lastRenderError ?? null
          }
        : null
  };
}

async function renderCurrentFrameForDebugPayload(options = {}) {
  const attempts = [];
  const idleBefore = await waitForRenderSchedulerIdle(options.schedulerIdleTimeoutMs ?? 2000);
  attempts.push({ stage: 'wait-for-scheduler-idle', ...idleBefore });

  const maxAttempts = Number.isFinite(options.maxAttempts)
    ? Math.max(1, Math.min(5, options.maxAttempts | 0))
    : 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const result = await renderCurrentFrame({
      preservePreviousOnNull: true,
      isolatedTokenRef: true
    });
    const retentionSummary = buildActualPayloadRetentionSummary(result);
    attempts.push({
      stage: 'render-current-frame',
      attempt,
      resultPresent: !!result,
      retentionSummary
    });
    if (hasRetainedActualPayload(result)) {
      return { renderResult: result, attempts };
    }
    if (hasRetainedActualPayload(latestRenderResult)) {
      attempts.push({
        stage: 'fallback-latest-render-result',
        resultPresent: true,
        retentionSummary: buildActualPayloadRetentionSummary(latestRenderResult)
      });
      return { renderResult: latestRenderResult, attempts };
    }
    await delayMs(32);
  }

  return {
    renderResult: hasRetainedActualPayload(latestRenderResult) ? latestRenderResult : null,
    attempts
  };
}

let tileLiveDebugCaptureApi = null;

function getTileLiveDebugCaptureApi() {
  if (!tileLiveDebugCaptureApi) {
    tileLiveDebugCaptureApi = createGpuTileLiveDebugCapture({
      getRaw: () => raw,
      getCanvas: () => canvas,
      getCamera: () => camera,
      getUi: () => ui,
      getGpu,
      getLatestRenderResult: () => latestRenderResult,
      hasRetainedActualPayload,
      buildActualPayloadRetentionSummary,
      buildRenderResultInspectionSummary,
      buildDeterministicStateSummary,
      buildSlimDeterministicStateSummary,
      renderCurrentFrameForDebugPayload,
      computeGaussianState,
      computeScreenSplat,
      evalSHColor,
      downloadJsonDebug
    });
  }
  return tileLiveDebugCaptureApi;
}

async function captureTileAccumulationDebug(input = {}) {
  return await getTileLiveDebugCaptureApi().captureTileAccumulationDebug(input);
}

async function captureViewerPayloadIndexAssociationDebug(input = {}) {
  return await getTileLiveDebugCaptureApi().captureViewerPayloadIndexAssociationDebug(input);
}

async function captureLiveSameStateTileAndAssociationDebug(input = {}) {
  return await getTileLiveDebugCaptureApi().captureLiveSameStateTileAndAssociationDebug(input);
}

async function downloadLiveSameStateTileAndAssociationDebugJson(input = {}, fileNames = {}) {
  return await getTileLiveDebugCaptureApi().downloadLiveSameStateTileAndAssociationDebugJson(input, fileNames);
}

async function captureVisibleComparisonDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  const renderResult = debugRender.renderResult;
  const referenceItems = Array.isArray(options.referenceItems)
    ? options.referenceItems
    : (Array.isArray(renderResult?.visible) ? renderResult.visible : []);
  const candidateItems = Array.isArray(options.candidateItems)
    ? options.candidateItems
    : (Array.isArray(renderResult?.visible) ? renderResult.visible : []);
  const referencePackedPayload =
    options.referencePackedPayload ??
    options.referencePackedScreenSpace ??
    renderResult?.packedScreenSpace ??
    null;
  const candidatePackedPayload =
    options.candidatePackedPayload ??
    options.candidatePackedScreenSpace ??
    renderResult?.packedScreenSpace ??
    null;
  return buildVisibleComparisonSummary({
    referenceItems,
    candidateItems,
    referencePackedPayload,
    candidatePackedPayload,
    referenceLabel: options.referenceLabel ?? 'cpu-visible-reference',
    candidateLabel: options.candidateLabel ?? 'cpu-visible-self',
    options: {
      epsilon: options.epsilon,
      maxMismatches: options.maxMismatches
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'latest-render-result-self-compare',
      renderAttempts: debugRender.attempts,
      deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
      lastRenderResultSummary: buildRenderResultInspectionSummary(renderResult),
      buildStats: renderResult?.buildStats ?? null,
      packedSummary: renderResult?.packedSummary ?? null
    }
  });
}

function buildCandidateComparisonArgs(options = {}) {
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  return {
    raw,
    stride: Number.isFinite(options.stride) ? options.stride : buildConfig.stride,
    temporalPrefilterMode: options.temporalPrefilterMode ?? buildConfig.temporalPrefilterMode,
    useTemporalIndex: typeof options.useTemporalIndex === 'boolean'
      ? options.useTemporalIndex
      : buildConfig.useTemporalIndex,
    useTemporalIndexCache: typeof options.useTemporalIndexCache === 'boolean'
      ? options.useTemporalIndexCache
      : buildConfig.useTemporalIndexCache,
    temporalWindowMode: options.temporalWindowMode ?? buildConfig.temporalWindowMode,
    fixedWindowRadius: Number.isFinite(options.fixedWindowRadius)
      ? options.fixedWindowRadius
      : buildConfig.fixedWindowRadius,
    useTemporalBucket: typeof options.useTemporalBucket === 'boolean'
      ? options.useTemporalBucket
      : buildConfig.useTemporalBucket,
    useTemporalBucketCache: typeof options.useTemporalBucketCache === 'boolean'
      ? options.useTemporalBucketCache
      : buildConfig.useTemporalBucketCache,
    temporalBucketWidth: Number.isFinite(options.temporalBucketWidth)
      ? options.temporalBucketWidth
      : buildConfig.temporalBucketWidth,
    temporalBucketRadius: Number.isFinite(options.temporalBucketRadius)
      ? options.temporalBucketRadius
      : buildConfig.temporalBucketRadius,
    timestamp: Number.isFinite(options.timestamp) ? options.timestamp : buildConfig.timestamp,
    sigmaScale: Number.isFinite(options.sigmaScale) ? options.sigmaScale : buildConfig.sigmaScale,
    temporalSigmaThreshold: Number.isFinite(options.temporalSigmaThreshold)
      ? options.temporalSigmaThreshold
      : 3.0
  };
}

async function captureCandidateComparisonDebug(options = {}) {
  const candidateArgs = buildCandidateComparisonArgs(options);
  const referenceCandidateInfo = buildCandidateInfo(candidateArgs);
  const candidateCandidateInfo = buildGpuStubCandidateInfo({
    raw,
    referenceCandidateInfo,
    reason: options.reason ?? 'step94-3-gpu-candidate-stub'
  });
  return buildCandidateComparisonSummary({
    referenceCandidateInfo,
    candidateCandidateInfo,
    referenceLabel: options.referenceLabel ?? 'cpu-candidate-reference',
    candidateLabel: options.candidateLabel ?? 'gpu-candidate-stub',
    options: {
      maxMismatches: options.maxMismatches
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'cpu-candidate-vs-gpu-stub',
      deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
      candidateArgs: {
        stride: candidateArgs.stride,
        temporalPrefilterMode: candidateArgs.temporalPrefilterMode,
        useTemporalIndex: candidateArgs.useTemporalIndex,
        useTemporalBucket: candidateArgs.useTemporalBucket,
        timestamp: candidateArgs.timestamp,
        sigmaScale: candidateArgs.sigmaScale,
        temporalSigmaThreshold: candidateArgs.temporalSigmaThreshold,
        temporalWindowMode: candidateArgs.temporalWindowMode,
        fixedWindowRadius: candidateArgs.fixedWindowRadius,
        temporalBucketWidth: candidateArgs.temporalBucketWidth,
        temporalBucketRadius: candidateArgs.temporalBucketRadius
      }
    }
  });
}

async function captureCandidateSubsetComparisonDebug(options = {}) {
  const candidateArgs = buildCandidateComparisonArgs(options);
  const referenceCandidateInfo = buildCandidateInfo(candidateArgs);
  const referenceSubsetCandidateInfo = buildCandidateSubsetInfo({
    raw,
    referenceCandidateInfo,
    subsetMode: options.subsetMode ?? 'firstN',
    subsetCount: Number.isFinite(options.subsetCount) ? options.subsetCount : 1024,
    explicitIndices: options.indices ?? options.explicitIndices ?? null,
    candidateMode: options.referenceSubsetMode ?? 'cpu-subset'
  });
  const candidateCandidateInfo = buildGpuSubsetCandidateInfo({
    raw,
    referenceSubsetCandidateInfo,
    reason: options.reason ?? 'step94-4-gpu-candidate-subset-stub'
  });
  return buildCandidateComparisonSummary({
    referenceCandidateInfo: referenceSubsetCandidateInfo,
    candidateCandidateInfo,
    referenceLabel: options.referenceLabel ?? 'cpu-candidate-subset-reference',
    candidateLabel: options.candidateLabel ?? 'gpu-candidate-subset-stub',
    options: {
      maxMismatches: options.maxMismatches
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'cpu-candidate-subset-vs-gpu-subset-stub',
      deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
      fullReferenceCandidateMode: referenceCandidateInfo.candidateMode ?? 'unknown',
      fullReferenceCandidateCount: referenceCandidateInfo.candidateIndices?.length ?? 0,
      subset: referenceSubsetCandidateInfo.candidateSubsetSummary ?? null,
      candidateArgs: {
        stride: candidateArgs.stride,
        temporalPrefilterMode: candidateArgs.temporalPrefilterMode,
        useTemporalIndex: candidateArgs.useTemporalIndex,
        useTemporalBucket: candidateArgs.useTemporalBucket,
        timestamp: candidateArgs.timestamp,
        sigmaScale: candidateArgs.sigmaScale,
        temporalSigmaThreshold: candidateArgs.temporalSigmaThreshold,
        temporalWindowMode: candidateArgs.temporalWindowMode,
        fixedWindowRadius: candidateArgs.fixedWindowRadius,
        temporalBucketWidth: candidateArgs.temporalBucketWidth,
        temporalBucketRadius: candidateArgs.temporalBucketRadius
      }
    }
  });
}

async function captureGpuCandidateSubsetComparisonDebug(options = {}) {
  const subsetCount = Number.isFinite(options.subsetCount) ? options.subsetCount : 1024;
  const startIndex = Number.isFinite(options.startIndex) ? options.startIndex : 0;
  const candidateArgs = buildCandidateComparisonArgs(options);
  const referenceCandidateInfo = buildCandidateInfo(candidateArgs);
  const referenceSubsetCandidateInfo = buildCandidateSubsetInfo({
    raw,
    referenceCandidateInfo,
    subsetMode: 'firstN',
    subsetCount,
    explicitIndices: null,
    candidateMode: options.referenceSubsetMode ?? 'cpu-firstn-subset'
  });
  ensureGpu();
  const candidateCandidateInfo = buildGpuFirstNCandidateInfo({
    gl: getGpu()?.gl,
    raw,
    referenceSubsetCandidateInfo,
    subsetCount,
    startIndex,
    filterMode: options.filterMode ?? 'all-valid'
  });
  return buildCandidateComparisonSummary({
    referenceCandidateInfo: referenceSubsetCandidateInfo,
    candidateCandidateInfo,
    referenceLabel: options.referenceLabel ?? 'cpu-firstn-candidate-reference',
    candidateLabel: options.candidateLabel ?? 'gpu-firstn-candidate-debug',
    options: {
      maxMismatches: options.maxMismatches
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'cpu-firstn-subset-vs-gpu-firstn-debug',
      deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
      fullReferenceCandidateMode: referenceCandidateInfo.candidateMode ?? 'unknown',
      fullReferenceCandidateCount: referenceCandidateInfo.candidateIndices?.length ?? 0,
      subset: referenceSubsetCandidateInfo.candidateSubsetSummary ?? null,
      gpuCandidateSummary: candidateCandidateInfo.gpuCandidateSummary ?? null,
      filterSummary: candidateCandidateInfo.filterSummary ?? null,
      candidateArgs: {
        stride: candidateArgs.stride,
        temporalPrefilterMode: candidateArgs.temporalPrefilterMode,
        useTemporalIndex: candidateArgs.useTemporalIndex,
        useTemporalBucket: candidateArgs.useTemporalBucket,
        timestamp: candidateArgs.timestamp,
        sigmaScale: candidateArgs.sigmaScale,
        temporalSigmaThreshold: candidateArgs.temporalSigmaThreshold,
        temporalWindowMode: candidateArgs.temporalWindowMode,
        fixedWindowRadius: candidateArgs.fixedWindowRadius,
        temporalBucketWidth: candidateArgs.temporalBucketWidth,
        temporalBucketRadius: candidateArgs.temporalBucketRadius
      }
    }
  });
}

async function captureGpuCandidateFilterComparisonDebug(options = {}) {
  const subsetCount = Number.isFinite(options.subsetCount) ? options.subsetCount : 1024;
  const startIndex = Number.isFinite(options.startIndex) ? options.startIndex : 0;
  const filterMode = options.filterMode ?? 'evenIndex';
  const candidateArgs = buildCandidateComparisonArgs(options);
  const referenceCandidateInfo = buildCandidateInfo(candidateArgs);
  const referenceSubsetCandidateInfo = buildCandidateSubsetInfo({
    raw,
    referenceCandidateInfo,
    subsetMode: 'firstN',
    subsetCount,
    explicitIndices: null,
    candidateMode: options.referenceSubsetMode ?? 'cpu-firstn-subset'
  });
  const referenceFilteredCandidateInfo = buildCpuFilteredCandidateInfo({
    raw,
    referenceSubsetCandidateInfo,
    filterMode,
    candidateMode: options.referenceFilterMode ?? 'cpu-firstn-filter-reference'
  });
  ensureGpu();
  const candidateCandidateInfo = buildGpuFirstNCandidateInfo({
    gl: getGpu()?.gl,
    raw,
    referenceSubsetCandidateInfo,
    subsetCount,
    startIndex,
    filterMode
  });
  return buildCandidateComparisonSummary({
    referenceCandidateInfo: referenceFilteredCandidateInfo,
    candidateCandidateInfo,
    referenceLabel: options.referenceLabel ?? 'cpu-firstn-candidate-filter-reference',
    candidateLabel: options.candidateLabel ?? 'gpu-firstn-candidate-filter-debug',
    options: {
      maxMismatches: options.maxMismatches
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'cpu-firstn-filter-vs-gpu-firstn-filter-debug',
      deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
      fullReferenceCandidateMode: referenceCandidateInfo.candidateMode ?? 'unknown',
      fullReferenceCandidateCount: referenceCandidateInfo.candidateIndices?.length ?? 0,
      subset: referenceSubsetCandidateInfo.candidateSubsetSummary ?? null,
      cpuFilterSummary: referenceFilteredCandidateInfo.filterSummary ?? null,
      gpuCandidateSummary: candidateCandidateInfo.gpuCandidateSummary ?? null,
      filterSummary: candidateCandidateInfo.filterSummary ?? null,
      candidateArgs: {
        stride: candidateArgs.stride,
        temporalPrefilterMode: candidateArgs.temporalPrefilterMode,
        useTemporalIndex: candidateArgs.useTemporalIndex,
        useTemporalBucket: candidateArgs.useTemporalBucket,
        timestamp: candidateArgs.timestamp,
        sigmaScale: candidateArgs.sigmaScale,
        temporalSigmaThreshold: candidateArgs.temporalSigmaThreshold,
        temporalWindowMode: candidateArgs.temporalWindowMode,
        fixedWindowRadius: candidateArgs.fixedWindowRadius,
        temporalBucketWidth: candidateArgs.temporalBucketWidth,
        temporalBucketRadius: candidateArgs.temporalBucketRadius
      }
    }
  });
}

async function captureGpuCandidateDryRunVisibleComparisonDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  ensureGpu();
  camera.updateMatrixWorld(true);
  const deterministicState = buildDeterministicStateSummary();
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const candidateArgs = buildCandidateComparisonArgs(options);
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  return captureGpuCandidateDryRunVisibleComparison({
    gl: getGpu()?.gl,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    candidateArgs,
    subsetCount: Number.isFinite(options.subsetCount) ? options.subsetCount : 1024,
    subsetMode: options.subsetMode ?? 'visibleSrcIndices',
    startIndex: Number.isFinite(options.startIndex) ? options.startIndex : 0,
    filterMode: options.filterMode ?? 'all-valid',
    maxMismatches: options.maxMismatches,
    epsilon: options.epsilon,
    visibleSourceItems: Array.isArray(debugRender.renderResult?.visible) ? debugRender.renderResult.visible : [],
    metadata: {
      comparisonMode: options.comparisonMode ?? 'gpu-candidate-dry-run-visible-comparison',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      renderAttempts: debugRender.attempts,
      lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult)
    }
  });
}

async function captureGpuCandidateScreenCoarseDryRunVisibleComparisonDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  ensureGpu();
  camera.updateMatrixWorld(true);
  const deterministicState = buildDeterministicStateSummary();
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const candidateArgs = buildCandidateComparisonArgs(options);
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  return captureGpuCandidateScreenCoarseDryRunVisibleComparison({
    gl: getGpu()?.gl,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    candidateArgs,
    referenceVisibleItems: Array.isArray(debugRender.renderResult?.visible) ? debugRender.renderResult.visible : [],
    referencePackedPayload: debugRender.renderResult?.packedScreenSpace ?? null,
    maxMismatches: options.maxMismatches,
    maxMissingSamples: options.maxMisses,
    epsilon: options.epsilon,
    filterMode: options.filterMode ?? 'all-valid',
    readbackMode: options.readbackMode ?? 'sync-debug',
    maxCount: Number.isFinite(options.maxCount) ? options.maxCount : 65536,
    minRadiusPx: Number.isFinite(options.minRadiusPx) ? options.minRadiusPx : 0.25,
    requireInViewport: typeof options.requireInViewport === 'boolean' ? options.requireInViewport : true,
    depthMode: options.depthMode ?? 'positive',
    metadata: {
      comparisonMode: options.comparisonMode ?? 'gpu-screen-coarse-candidate-dry-run-visible-comparison',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      renderAttempts: debugRender.attempts,
      lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult)
    }
  });
}

async function captureGpuCandidateScreenCoarseSweepComparisonDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  ensureGpu();
  camera.updateMatrixWorld(true);
  const deterministicState = buildDeterministicStateSummary();
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const candidateArgs = buildCandidateComparisonArgs(options);
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  return captureGpuCandidateScreenCoarseSweepComparison({
    gl: getGpu()?.gl,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    candidateArgs,
    referenceVisibleItems: Array.isArray(debugRender.renderResult?.visible) ? debugRender.renderResult.visible : [],
    referencePackedPayload: debugRender.renderResult?.packedScreenSpace ?? null,
    cases: Array.isArray(options.cases) ? options.cases : null,
    maxCounts: Array.isArray(options.maxCounts) ? options.maxCounts : null,
    minRadiusPxValues: Array.isArray(options.minRadiusPxValues) ? options.minRadiusPxValues : null,
    requireInViewportValues: Array.isArray(options.requireInViewportValues) ? options.requireInViewportValues : null,
    depthModes: Array.isArray(options.depthModes) ? options.depthModes : null,
    maxMismatches: options.maxMismatches,
    maxMissingSamples: options.maxMisses,
    epsilon: options.epsilon,
    filterMode: options.filterMode ?? 'all-valid',
    readbackMode: options.readbackMode ?? 'sync-debug',
    includeCaseResults: options.includeCaseResults === true,
    metadata: {
      comparisonMode: options.comparisonMode ?? 'gpu-screen-coarse-candidate-sweep-comparison',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      renderAttempts: debugRender.attempts,
      lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult)
    }
  });
}

async function captureGpuVisibleRecordDryRunDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  const existingSummary = debugRender.renderResult?.limitedDrawRuntimeSummary?.gpuVisibleRecordDryRunSummary;
  if (existingSummary && options.forceRebuild !== true) {
    return {
      ...existingSummary,
      metadata: {
        ...(existingSummary.metadata ?? {}),
        renderAttempts: debugRender.attempts,
        captureSource: 'latest-render-result'
      }
    };
  }
  ensureGpu();
  camera.updateMatrixWorld(true);
  const deterministicState = buildDeterministicStateSummary();
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const candidateArgs = buildCandidateComparisonArgs(options);
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  const runtimeSummary = debugRender.renderResult?.limitedDrawRuntimeSummary ?? {};
  const candidateInfo = runtimeSummary?.candidateSourceComparison?.gpuCandidateInfo ?? null;
  return runGpuVisibleRecordDryRun({
    gl: getGpu()?.gl,
    candidateInfo,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    temporalSigmaThreshold: candidateArgs.temporalSigmaThreshold ?? 3.0,
    referenceVisibleItems: Array.isArray(debugRender.renderResult?.visible) ? debugRender.renderResult.visible : [],
    maxRecords: Number.isFinite(options.maxRecords) ? options.maxRecords : 65536,
    epsilon: Number.isFinite(options.epsilon) ? options.epsilon : 1e-6,
    maxMismatches: Number.isFinite(options.maxMismatches) ? options.maxMismatches : 32,
    sourceMode: options.sourceMode ?? 'screenCoarse',
    readbackMode: options.readbackMode ?? 'sync-debug',
    displayCandidateSource: runtimeSummary.displayCandidateSource ?? 'cpu-reference',
    gpuCandidateUsedForDisplay: !!runtimeSummary.gpuCandidateUsedForDisplay,
    limitedDrawUsedForCandidateSource: !!runtimeSummary.limitedDrawUsedForCandidateSource,
    metadata: {
      comparisonMode: options.comparisonMode ?? 'gpu-visible-fixed-record-dry-run-vs-cpu-visible-record',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      renderAttempts: debugRender.attempts,
      lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult),
      captureSource: 'forced-rebuild'
    }
  });
}

async function captureGpuRawVisibleRecordDryRunDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  const existingSummary = debugRender.renderResult?.limitedDrawRuntimeSummary?.gpuRawVisibleRecordDryRunSummary;
  if (existingSummary && options.forceRebuild !== true) {
    return {
      ...existingSummary,
      metadata: {
        ...(existingSummary.metadata ?? {}),
        renderAttempts: debugRender.attempts,
        captureSource: 'latest-render-result'
      }
    };
  }
  ensureGpu();
  camera.updateMatrixWorld(true);
  const deterministicState = buildDeterministicStateSummary();
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const candidateArgs = buildCandidateComparisonArgs(options);
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  const runtimeSummary = debugRender.renderResult?.limitedDrawRuntimeSummary ?? {};
  const candidateInfo = runtimeSummary?.candidateSourceComparison?.gpuCandidateInfo ?? null;
  return runGpuRawVisibleRecordDryRun({
    gl: getGpu()?.gl,
    candidateInfo,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    temporalSigmaThreshold: candidateArgs.temporalSigmaThreshold ?? 3.0,
    maxRecords: Number.isFinite(options.maxRecords) ? options.maxRecords : 65536,
    epsilon: Number.isFinite(options.epsilon) ? options.epsilon : 1e-3,
    maxMismatches: Number.isFinite(options.maxMismatches) ? options.maxMismatches : 32,
    readbackMode: options.readbackMode ?? 'sync-debug',
    recordMode: options.recordMode ?? options.rawVisibleRecordMode ?? 'packed-like',
    displayCandidateSource: runtimeSummary.displayCandidateSource ?? 'cpu-reference',
    gpuCandidateUsedForDisplay: !!runtimeSummary.gpuCandidateUsedForDisplay,
    limitedDrawUsedForCandidateSource: !!runtimeSummary.limitedDrawUsedForCandidateSource,
    metadata: {
      comparisonMode: options.comparisonMode ?? 'gpu-raw-attribute-texture-packed-like-fixed-record-vs-cpu-packed-like-record',
      rawVisibleRecordMode: options.recordMode ?? options.rawVisibleRecordMode ?? 'packed-like',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      renderAttempts: debugRender.attempts,
      lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult),
      captureSource: 'forced-rebuild'
    }
  });
}

function buildScreenCoarseRuntimeConfigForDebug(options = {}) {
  return {
    sourceMode: 'screenCoarse',
    promotePolicy: 'never',
    readbackMode: options.readbackMode ?? 'sync-debug',
    screenCoarseMaxCount: Number.isFinite(options.maxCount) ? options.maxCount : 65536,
    screenCoarseMinRadiusPx: Number.isFinite(options.minRadiusPx) ? options.minRadiusPx : 0.25,
    screenCoarseRequireInViewport: typeof options.requireInViewport === 'boolean' ? options.requireInViewport : true,
    screenCoarseDepthMode: options.depthMode ?? 'positive'
  };
}

function resolveCandidateInfoForWebGpuDryRun({
  existingCandidateInfo = null,
  gl = null,
  raw = null,
  camera = null,
  screenSpaceCamera = null,
  canvasWidth = 0,
  canvasHeight = 0,
  camPos = null,
  tileGrid = null,
  buildConfig = null,
  candidateArgs = null,
  options = {}
} = {}) {
  if (existingCandidateInfo?.candidateIndices?.length > 0) {
    return {
      candidateInfo: existingCandidateInfo,
      source: 'latest-render-result-limited-draw-summary'
    };
  }
  if (!gl || !raw || !camera || !buildConfig || !candidateArgs) {
    if (
      options.allowCpuReferenceCandidateFallback === true &&
      raw &&
      camera &&
      buildConfig &&
      candidateArgs
    ) {
      return {
        candidateInfo: buildCandidateInfo(candidateArgs),
        source: 'cpu-reference-candidate-fallback-for-webgpu-exclusive-lifecycle',
        reason:
          'WebGL2 frame lifecycle was suppressed for guarded webgpu-exclusive mode'
      };
    }
    return {
      candidateInfo: null,
      source: 'unavailable',
      reason: [
        !gl ? 'webgl-context-missing-for-screen-coarse-candidate-rebuild' : null,
        !raw ? 'raw-missing' : null,
        !camera ? 'camera-missing' : null,
        !buildConfig ? 'build-config-missing' : null,
        !candidateArgs ? 'candidate-args-missing' : null
      ].filter(Boolean).join(',')
    };
  }
  const sourceComparison = buildGpuOwnedCandidateSourceComparison({
    gl,
    raw,
    runtimeConfig: buildScreenCoarseRuntimeConfigForDebug(options),
    referenceCandidateInfo: buildCandidateInfo(candidateArgs),
    filterMode: options.filterMode ?? 'all-valid',
    camera,
    screenSpaceCamera,
    canvasWidth,
    canvasHeight,
    camPos,
    tileGrid,
    buildConfig,
    metadata: {
      comparisonMode: 'phase3-step2-webgpu-dry-run-screen-coarse-candidate-input-rebuild'
    }
  });
  return {
    candidateInfo: sourceComparison?.gpuCandidateInfo ?? null,
    source: 'rebuilt-screen-coarse-candidate-source',
    sourceComparisonSummary: sourceComparison
      ? {
          status: sourceComparison.status,
          reason: sourceComparison.reason,
          sourceConfig: sourceComparison.sourceConfig,
          gpuCandidateSummary: sourceComparison.gpuCandidateSummary,
          candidateComparison: sourceComparison.candidateComparison
            ? {
                anyMismatch: !!sourceComparison.candidateComparison.anyMismatch,
                mismatchCount: sourceComparison.candidateComparison.mismatchCount ?? null,
                countEqual: sourceComparison.candidateComparison.countEqual ?? null
              }
            : null
        }
      : null
  };
}

function includeDetailedLineageCandidates(candidateInput, selection, maxRecords) {
  const normalizedSelection = normalizeWebGpuDiagnosticDetailSelection(selection);
  const explicitIndices = normalizedSelection.explicitSrcIndices;
  const candidateIndices = candidateInput?.candidateInfo?.candidateIndices;
  if (explicitIndices.length <= 0 || !candidateIndices?.length) {
    return candidateInput;
  }
  const targetCount = Math.min(
    Math.max(0, Number.isFinite(maxRecords) ? Math.floor(maxRecords) : 65536),
    Math.max(candidateIndices.length, explicitIndices.length)
  );
  const combined = [];
  const seen = new Set();
  const appendIndex = (index) => {
    const normalized = Number(index) | 0;
    if (normalized < 0 || seen.has(normalized) || combined.length >= targetCount) {
      return;
    }
    seen.add(normalized);
    combined.push(normalized);
  };
  for (const index of explicitIndices) appendIndex(index);
  for (const index of candidateIndices) {
    appendIndex(index);
    if (combined.length >= targetCount) break;
  }
  return {
    ...candidateInput,
    candidateInfo: {
      ...candidateInput.candidateInfo,
      candidateIndices: Uint32Array.from(combined),
      candidateCount: Math.max(
        Number(candidateInput.candidateInfo.candidateCount) || 0,
        combined.length
      ),
      detailSelectionCandidateInclusion: {
        mode: normalizedSelection.mode,
        explicitSrcIndices: [...explicitIndices],
        computeRecordCountPreserved: combined.length === targetCount
      }
    },
    source: `${candidateInput.source}+generic-detail-selection-inclusion`
  };
}

function recordViewerConnectedSchedulerTimeControlEvidence({
  viewerTimeState,
  schedulerFrameState,
  source
} = {}) {
  const beforeTimeSeconds = Number(viewerTimeState?.previousTimeSeconds);
  const afterTimeSeconds = Number(viewerTimeState?.timeSeconds);
  const schedulerFrameCount = Number(schedulerFrameState?.schedulerFrameCount);
  const timeChanged =
    Number.isFinite(beforeTimeSeconds) &&
    Number.isFinite(afterTimeSeconds) &&
    beforeTimeSeconds !== afterTimeSeconds;
  const schedulerFrameAdvanced =
    schedulerFrameState?.calledFromSchedulerFrameLoop === true &&
    schedulerFrameState?.requestAnimationFrameCallbackEntered === true &&
    schedulerFrameState?.renderFrameInvoked === true &&
    Number.isFinite(schedulerFrameCount) &&
    schedulerFrameCount > 0;

  if (!timeChanged || !schedulerFrameAdvanced) {
    return null;
  }

  latestViewerConnectedSchedulerTimeControlEvidence = {
    schemaVersion: 'phase3-step98-viewer-time-control-evidence-v1',
    source: source ?? 'viewer-scheduler-time-state-change',
    beforeTimeSeconds,
    afterTimeSeconds,
    timeDeltaSeconds: afterTimeSeconds - beforeTimeSeconds,
    schedulerFrameCount,
    schedulerFrameIndex: Number.isFinite(
      Number(schedulerFrameState?.schedulerFrameIndex)
    )
      ? Number(schedulerFrameState.schedulerFrameIndex)
      : null,
    schedulerFrameState: schedulerFrameState
      ? { ...schedulerFrameState }
      : null,
    viewerTimeState: viewerTimeState
      ? { ...viewerTimeState }
      : null
  };

  return latestViewerConnectedSchedulerTimeControlEvidence;
}

function buildViewerInteractiveCameraRuntimeSnapshot(source = 'viewer-interactive-camera-state') {
  if (typeof camera.updateProjectionMatrix === 'function') {
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld(true);
  return {
    schemaVersion: 'phase3-step99-viewer-camera-state-v1',
    source,
    position: camera.position.toArray(),
    quaternion: camera.quaternion.toArray(),
    up: camera.up.toArray(),
    fov: Number.isFinite(camera.fov) ? Number(camera.fov) : null,
    aspect: Number.isFinite(camera.aspect) ? Number(camera.aspect) : null,
    near: Number.isFinite(camera.near) ? Number(camera.near) : null,
    far: Number.isFinite(camera.far) ? Number(camera.far) : null,
    viewMatrix:
      typeof camera.matrixWorldInverse?.toArray === 'function'
        ? camera.matrixWorldInverse.toArray()
        : null,
    projectionMatrix:
      typeof camera.projectionMatrix?.toArray === 'function'
        ? camera.projectionMatrix.toArray()
        : null,
    controlsTarget: controls?.target?.toArray ? controls.target.toArray() : null
  };
}

function buildViewerViewportRuntimeSnapshot() {
  return {
    x: 0,
    y: 0,
    width: canvas.width,
    height: canvas.height,
    devicePixelRatio:
      typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
        ? window.devicePixelRatio
        : 1
  };
}

function maxArrayAbsDelta(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) {
    return 0;
  }
  const n = Math.min(a.length, b.length);
  let maxDelta = 0;
  for (let i = 0; i < n; i += 1) {
    const av = Number(a[i]);
    const bv = Number(b[i]);
    if (Number.isFinite(av) && Number.isFinite(bv)) {
      maxDelta = Math.max(maxDelta, Math.abs(av - bv));
    }
  }
  return maxDelta;
}

function computeCameraConstantsMaxAbsDelta(beforeCamera, afterCamera) {
  return Math.max(
    maxArrayAbsDelta(beforeCamera?.position, afterCamera?.position),
    maxArrayAbsDelta(beforeCamera?.quaternion, afterCamera?.quaternion),
    maxArrayAbsDelta(beforeCamera?.projectionMatrix, afterCamera?.projectionMatrix),
    maxArrayAbsDelta(beforeCamera?.viewMatrix, afterCamera?.viewMatrix),
    maxArrayAbsDelta(beforeCamera?.controlsTarget, afterCamera?.controlsTarget)
  );
}

function viewportSnapshotsDiffer(beforeViewport, afterViewport) {
  return (
    Number(beforeViewport?.width) !== Number(afterViewport?.width) ||
    Number(beforeViewport?.height) !== Number(afterViewport?.height) ||
    Number(beforeViewport?.devicePixelRatio) !==
      Number(afterViewport?.devicePixelRatio)
  );
}

function recordViewerConnectedSchedulerCameraControlEvidence({
  beforeCamera,
  afterCamera,
  beforeViewport,
  afterViewport,
  schedulerFrameState,
  source
} = {}) {
  const schedulerFrameCount = Number(schedulerFrameState?.schedulerFrameCount);
  const cameraConstantsMaxAbsDelta =
    computeCameraConstantsMaxAbsDelta(beforeCamera, afterCamera);
  const schedulerFrameAdvanced =
    schedulerFrameState?.calledFromSchedulerFrameLoop === true &&
    schedulerFrameState?.requestAnimationFrameCallbackEntered === true &&
    schedulerFrameState?.renderFrameInvoked === true &&
    Number.isFinite(schedulerFrameCount) &&
    schedulerFrameCount > 0;

  if (!(cameraConstantsMaxAbsDelta > 0) || !schedulerFrameAdvanced) {
    return null;
  }

  latestViewerConnectedSchedulerCameraControlEvidence = {
    schemaVersion: 'phase3-step99-viewer-camera-control-evidence-v1',
    source: source ?? 'viewer-scheduler-camera-state-change',
    beforeCamera,
    afterCamera,
    beforeViewport,
    afterViewport,
    cameraConstantsMaxAbsDelta,
    viewportChangedByProbe: viewportSnapshotsDiffer(beforeViewport, afterViewport),
    schedulerFrameCount,
    schedulerFrameIndex: Number.isFinite(
      Number(schedulerFrameState?.schedulerFrameIndex)
    )
      ? Number(schedulerFrameState.schedulerFrameIndex)
      : null,
    schedulerFrameState: schedulerFrameState
      ? { ...schedulerFrameState }
      : null
  };

  return latestViewerConnectedSchedulerCameraControlEvidence;
}

function buildViewerConnectedSchedulerViewerTimeStateForDryRun() {
  const latestViewerTimeState =
    latestViewerConnectedSchedulerRuntimeState?.viewerTimeState ?? null;
  const evidence = latestViewerConnectedSchedulerTimeControlEvidence;
  if (!evidence) {
    return latestViewerTimeState;
  }

  return {
    ...(latestViewerTimeState ?? {}),
    source: 'viewer-time-playback-state',
    timeSeconds: evidence.afterTimeSeconds,
    previousTimeSeconds: evidence.beforeTimeSeconds,
    timeSliderConnected:
      latestViewerTimeState?.timeSliderConnected ??
      evidence.viewerTimeState?.timeSliderConnected ??
      true,
    playbackConnected:
      latestViewerTimeState?.playbackConnected ??
      evidence.viewerTimeState?.playbackConnected ??
      false,
    playbackActive:
      latestViewerTimeState?.playbackActive ??
      evidence.viewerTimeState?.playbackActive ??
      false,
    schedulerFrameCount:
      latestViewerTimeState?.schedulerFrameCount ??
      evidence.schedulerFrameCount,
    schedulerFrameIndex:
      latestViewerTimeState?.schedulerFrameIndex ??
      evidence.schedulerFrameIndex,
    timeStateChangedByViewerControl: true,
    playbackOrTimeSliderDrivesDirtyTimeState: true,
    dirtyTimeState: true,
    dirtyCameraConstants:
      latestViewerTimeState?.dirtyCameraConstants ??
      evidence.viewerTimeState?.dirtyCameraConstants ??
      true,
    dirtyTimeStateReason: 'viewer-time-control-change',
    viewerTimeControlEvidence: evidence
  };
}

function buildViewerConnectedSchedulerViewerCameraStateForDryRun() {
  const latestViewerCameraState =
    latestViewerConnectedSchedulerRuntimeState?.viewerCameraState ?? null;
  const evidence = latestViewerConnectedSchedulerCameraControlEvidence;
  if (!evidence) {
    return latestViewerCameraState;
  }

  return {
    ...(latestViewerCameraState ?? {}),
    source: 'viewer-interactive-camera-state',
    cameraPosition: evidence.afterCamera?.position ?? null,
    cameraQuaternion: evidence.afterCamera?.quaternion ?? null,
    cameraFov: evidence.afterCamera?.fov ?? null,
    cameraAspect: evidence.afterCamera?.aspect ?? null,
    controlsTarget: evidence.afterCamera?.controlsTarget ?? null,
    viewport: evidence.afterViewport ?? null,
    viewportStateConnectedToRuntime: true,
    cameraStateChangedByViewerControl: true,
    cameraConstantsChanged: true,
    cameraConstantsMaxAbsDelta: evidence.cameraConstantsMaxAbsDelta,
    dirtyCameraConstants: true,
    dirtyCameraConstantsReason: 'viewer-camera-control-change',
    dirtyViewport: evidence.viewportChangedByProbe === true,
    dirtyViewportReason:
      evidence.viewportChangedByProbe === true
        ? 'viewer-viewport-change'
        : 'viewport-unchanged-for-step99-camera-probe',
    viewportChangedByProbe: evidence.viewportChangedByProbe === true,
    viewerCameraControlEvidence: evidence
  };
}

function isFixedReferenceCameraActivationRequested(options = {}) {
  return options.fixedReferenceCameraMode === true ||
    options.fixedReferenceCameraActivationMode === 'cuda-aligned-fixed-reference-camera' ||
    options.referenceCameraMode === 'cuda-aligned-fixed-reference-camera';
}

function buildFixedReferenceCameraDeterministicStateSummary(summary) {
  const referencePose = summary?.referenceCameraPose ?? null;
  const fixedReferenceScreenSpaceCamera =
    summary?.fixedReferenceScreenSpaceCamera ?? null;
  if (
    !referencePose ||
    fixedReferenceScreenSpaceCamera?.enabled !== true ||
    !Array.isArray(fixedReferenceScreenSpaceCamera?.cudaAlignedViewMatrix)
  ) {
    return {
      ...summary,
      fixedReferenceCameraActivationMode:
        'fixed-reference-camera-evidence-missing'
    };
  }

  return {
    ...summary,
    cameraSource: 'cuda-reference-fixed-camera',
    datasetViewMatrixMode: 'cuda-aligned',
    cameraControlContract: 'fixed-reference-camera-from-cuda-evidence',
    fixedReferenceCameraActivationMode: 'cuda-aligned-fixed-reference-camera',
    convertedCameraPose: referencePose,
    cameraPosition: Array.isArray(referencePose.position)
      ? [...referencePose.position]
      : null,
    cameraTarget: Array.isArray(referencePose.target)
      ? [...referencePose.target]
      : null,
    cameraUp: Array.isArray(referencePose.up) ? [...referencePose.up] : null,
    actualCameraPosition: Array.isArray(referencePose.position)
      ? [...referencePose.position]
      : null,
    actualControlsTarget: Array.isArray(referencePose.target)
      ? [...referencePose.target]
      : null,
    actualCameraUp: Array.isArray(referencePose.up) ? [...referencePose.up] : null,
    cudaAlignedScreenSpaceCamera: fixedReferenceScreenSpaceCamera,
    fixedReferenceScreenSpaceCamera
  };
}

function buildFixedReferenceCameraStateForDryRun(deterministicState, fallbackState) {
  const referencePose = deterministicState?.referenceCameraPose ?? null;
  if (!referencePose) {
    return fallbackState;
  }
  const position = Array.isArray(referencePose.position)
    ? [...referencePose.position]
    : null;
  const target = Array.isArray(referencePose.target)
    ? [...referencePose.target]
    : null;
  const up = Array.isArray(referencePose.up) ? [...referencePose.up] : null;
  return {
    ...(fallbackState ?? {}),
    source: 'cuda-reference-fixed-camera-state',
    fixedReferenceCameraMode: true,
    cameraPosition: position,
    cameraQuaternion: null,
    cameraFov: deterministicState?.cameraFoVyDeg ?? deterministicState?.cameraFoVy ?? null,
    cameraAspect:
      Number.isFinite(canvas?.width) && Number.isFinite(canvas?.height) &&
      Number(canvas.height) > 0
        ? Number(canvas.width) / Number(canvas.height)
        : null,
    controlsTarget: target,
    cameraSnapshot: {
      ...(fallbackState?.cameraSnapshot ?? {}),
      source: 'cuda-reference-camera-evidence',
      position,
      target,
      up
    },
    viewport: fallbackState?.viewport ?? buildViewerViewportRuntimeSnapshot(),
    viewportStateConnectedToRuntime: true,
    cameraStateChangedByViewerControl: false,
    cameraConstantsChanged: true,
    cameraConstantsMaxAbsDelta: 0,
    dirtyCameraConstants: true,
    dirtyCameraConstantsReason:
      'fixed-reference-camera-activation-from-cuda-evidence',
    dirtyViewport: false,
    dirtyViewportReason: 'viewport-unchanged-for-fixed-reference-camera',
    viewportChangedByProbe: false
  };
}

async function runWebGpuVisibleRecordDryRunFromViewerState({
  options = {},
  requestedWebGpuBackendMode = 'webgl2-fallback',
  allowViewerCanvasPresentation = false,
  enableViewerLoopHook = false,
  useExclusiveWebGpuFrameLifecycle = false,
  productionPresentationMutationPolicy = null,
  debugRender = { renderResult: null, attempts: [] },
  metadataOverrides = {}
} = {}) {
  camera.updateMatrixWorld(true);
  const baseDeterministicState = buildDeterministicStateSummary();
  const fixedReferenceCameraModeRequested =
    isFixedReferenceCameraActivationRequested(options);
  const deterministicState = fixedReferenceCameraModeRequested
    ? buildFixedReferenceCameraDeterministicStateSummary(baseDeterministicState)
    : baseDeterministicState;
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  const runtimeSummary = debugRender.renderResult?.limitedDrawRuntimeSummary ?? {};
  const detailedLineageSelection = normalizeWebGpuDiagnosticDetailSelection(
    options.diagnosticDetailSelection ??
    (options.canonicalComparisonSrcIndices
      ? {
          mode: 'explicit-src-indices',
          srcIndices: options.canonicalComparisonSrcIndices
        }
      : null)
  );
  const baseCandidateInput = resolveCandidateInfoForWebGpuDryRun({
    existingCandidateInfo: runtimeSummary?.candidateSourceComparison?.gpuCandidateInfo ?? null,
    gl: getGpu()?.gl,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    candidateArgs: buildCandidateComparisonArgs(options),
    options: {
      ...options,
      allowCpuReferenceCandidateFallback: useExclusiveWebGpuFrameLifecycle
    }
  });
  const candidateInput = includeDetailedLineageCandidates(
    baseCandidateInput,
    detailedLineageSelection,
    Number.isFinite(options.maxRecords) ? options.maxRecords : 65536
  );
  const gpu = getGpu();
  const viewerCanvasContextMode = gpu?.gl
    ? 'webgl2-active'
    : useExclusiveWebGpuFrameLifecycle
      ? 'webgpu-exclusive-lifecycle-requested'
      : 'unknown';
  const schedulerFrameStateForDryRun =
    latestViewerConnectedSchedulerRuntimeState?.schedulerFrameState ??
    latestViewerConnectedSchedulerTimeControlEvidence?.schedulerFrameState ??
    null;
  const viewerTimeStateForDryRun =
    buildViewerConnectedSchedulerViewerTimeStateForDryRun();
  const viewerCameraStateForDryRunBase =
    buildViewerConnectedSchedulerViewerCameraStateForDryRun();
  const viewerCameraStateForDryRun = fixedReferenceCameraModeRequested
    ? buildFixedReferenceCameraStateForDryRun(
        deterministicState,
        viewerCameraStateForDryRunBase
      )
    : viewerCameraStateForDryRunBase;
  // Viewer shell owns capture/query/camera/canvas adaptation only; WebGPU pass
  // construction stays in the backend modules and common contracts.
  return runWebGpuVisibleRecordDryRun({
    candidateInfo: candidateInput.candidateInfo,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    maxRecords: Number.isFinite(options.maxRecords) ? options.maxRecords : 65536,
    epsilon: Number.isFinite(options.epsilon) ? options.epsilon : 1e-3,
    maxMismatches: Number.isFinite(options.maxMismatches) ? options.maxMismatches : 32,
    detailedLineageSelection,
    viewerCanvasState: {
      provided: true,
      canvas,
      contextMode: viewerCanvasContextMode,
      requestedBackendMode: requestedWebGpuBackendMode,
      allowViewerCanvasPresentation,
      webgl2FrameLifecycleSuppressed: useExclusiveWebGpuFrameLifecycle,
      finalCanvasPresentationTraceRecorder,
      schedulerFrameState: schedulerFrameStateForDryRun,
      viewerTimeState: viewerTimeStateForDryRun,
      viewerCameraState: viewerCameraStateForDryRun,
      productionPresentationMutationPolicy
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'webgpu-storage-buffer-compute-fixed-record-vs-cpu-fixed-record',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      renderAttempts: debugRender.attempts,
      lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult),
      captureSource: metadataOverrides.captureSource ?? 'forced-rebuild',
      phase: metadataOverrides.phase ?? 'phase3-step4',
      viewerDataReadiness: metadataOverrides.viewerDataReadiness ?? null,
      candidateInputSource: candidateInput.source,
      candidateInputReason: candidateInput.reason ?? null,
      candidateInputSummary: candidateInput.sourceComparisonSummary ?? null,
      viewerLifecycleIntegrationRequest: {
        webgpuBackendViewerLoopHook: enableViewerLoopHook,
        requestedBackendMode: requestedWebGpuBackendMode,
        allowViewerCanvasPresentation,
        backendImplementationKind:
          metadataOverrides.selectedBackendImplementationKind ??
          metadataOverrides.webgpuBackendImplementation ??
          options.webgpuBackendImplementation ??
          null,
        webgpuBackendImplementation:
          metadataOverrides.selectedBackendImplementationKind ??
          metadataOverrides.webgpuBackendImplementation ??
          options.webgpuBackendImplementation ??
          null,
        renderLifecycleStage:
          metadataOverrides.renderLifecycleStage ??
          'captureWebGpuVisibleRecordDryRunDebug',
        invocationSource:
          metadataOverrides.invocationSource ??
          options.webgpuBackendViewerLifecycleInvocationSource ??
          'captureWebGpuVisibleRecordDryRunDebug',
        controlledExecutionRequested:
          metadataOverrides.controlledExecutionRequested === true ||
          options.webgpuBackendViewerLifecycleControlledExecution === true,
        backendExecutorRequest:
          metadataOverrides.backendExecutorRequest ?? null,
        lastRenderLifecycleIntegrationBoundary:
          debugRender.renderResult?.webgpuBackendViewerLifecycleIntegrationBoundary ?? null,
        lastRenderLifecycleControlledExecution:
          debugRender.renderResult?.webgpuBackendViewerLifecycleControlledExecution ?? null,
        lastRenderBackendFrameExecutor:
          debugRender.renderResult?.webgpuBackendViewerFrameExecutor ?? null,
        lastRenderSchedulerFramePresentationBoundary:
          debugRender.renderResult?.webgpuSchedulerFramePresentationBoundary ?? null,
        lastRenderTileCompositorViewerLoopPersistence:
          debugRender.renderResult?.webgpuTileCompositorViewerLoopPersistence ?? null,
        lastRenderSchedulerFatalError:
          scheduler?.state?.lastRenderFailed === true
            ? scheduler.state.lastRenderError ?? {
                name: 'Error',
                message: 'viewer scheduler recorded a render failure',
                stack: null,
                string: 'viewer scheduler recorded a render failure'
              }
            : null
      }
    }
  });
}

async function runNativeWebGpuProductionFrameFromViewerState({
  options = {},
  requestedWebGpuBackendMode = 'webgl2-fallback',
  allowViewerCanvasPresentation = false,
  enableViewerLoopHook = false,
  metadataOverrides = {},
  normalObservation = false,
  latency = null
} = {}) {
  const frameRaw = raw;
  const frameInteractive=interactiveFrame;
  const frameSession=interactiveSession;
  const loadGeneration = fileIO.getLoadGeneration();
  const requestedIdentity = latestViewerConnectedSchedulerRuntimeState?.schedulerFrameState?.requestIdentity ??
    latestViewerConnectedSchedulerTimeControlEvidence?.schedulerFrameState?.requestIdentity ?? null;
  camera.updateMatrixWorld(true);
  const baseDeterministicState = frameInteractive ? frameSession.deterministicState(frameInteractive) : buildDeterministicStateSummary();
  const adopted = adoptedFrameArguments(raw);
  const fixedReferenceCameraModeRequested =
    isFixedReferenceCameraActivationRequested(options);
  const deterministicState = adopted ? baseDeterministicState : fixedReferenceCameraModeRequested
    ? buildFixedReferenceCameraDeterministicStateSummary(baseDeterministicState)
    : baseDeterministicState;
  const buildConfig = [FULL_MANUAL_PROFILE,CONTINUOUS_PROFILE].includes(frameSession?.profile)?frameInteractive.binding.config:getVisibleBuildConfig(ui, buildRenderOverrides());
  const screenSpaceCamera = frameInteractive?.binding.camera.screenSpaceCamera ?? adopted?.screenSpaceCamera ?? buildScreenSpaceCameraProxy(camera, deterministicState);
  // The native compositor uses black; do not accept a conflicting UI background as matched.
  if (adopted && Number(ui.bgGraySlider.value) !== 0) throw new Error('adopted-bundle:background-mismatch');
  const gpu = getGpu();
  const viewerTimeState = buildViewerConnectedSchedulerViewerTimeStateForDryRun();
  const viewerCameraStateBase =
    buildViewerConnectedSchedulerViewerCameraStateForDryRun();
  const viewerCameraState = (adopted || fixedReferenceCameraModeRequested)
    ? buildFixedReferenceCameraStateForDryRun(
        deterministicState,
        viewerCameraStateBase
      )
    : viewerCameraStateBase;
  if(frameInteractive&&!normalObservation) {
    if(!interactiveObserverResult)throw Error('interactive:production-requires-committed-entry');
    assertCurrentInteractiveFrame(frameSession,frameInteractive,frameRaw,loadGeneration);
    return interactiveObserverResult;
  }
  const result = await runNativeWebGpuProductionFrameDataPath({
    latency,
    normalObservation,
    interactiveScope:frameInteractive,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: frameSession?.profile===CONTINUOUS_PROFILE?frameInteractive.binding.output.width:canvas.width,
    canvasHeight: frameSession?.profile===CONTINUOUS_PROFILE?frameInteractive.binding.output.height:canvas.height,
    buildConfig,
    productionResidentSelectionRequest: {
      mode: deterministicState?.webgpuProductionResidentSelectionMode ?? null,
      rangeStart:
        deterministicState?.webgpuProductionResidentRangeStart ?? null,
      rangeCount:
        deterministicState?.webgpuProductionResidentRangeCount ?? null
    },
    viewerCanvasState: {
      provided: true,
      canvas,
      contextMode: gpu?.gl
        ? 'webgl2-active'
        : 'webgpu-exclusive-lifecycle-requested',
      requestedBackendMode: requestedWebGpuBackendMode,
      allowViewerCanvasPresentation,
      webgl2FrameLifecycleSuppressed: true,
      finalCanvasPresentationTraceRecorder,
      schedulerFrameState:
        latestViewerConnectedSchedulerRuntimeState?.schedulerFrameState ??
        latestViewerConnectedSchedulerTimeControlEvidence?.schedulerFrameState ??
        null,
      viewerTimeState,
      viewerCameraState,
      backgroundGray:Number(ui.bgGraySlider.value),
      isCurrentScene:() => raw === frameRaw && fileIO.getLoadGeneration() === loadGeneration &&
        (!isFullAdoptedScene(frameRaw)||captureAdmission.isCurrentRequest(requestedIdentity,frameRaw,loadGeneration)) &&
        (!frameInteractive||frameSession===interactiveSession&&frameSession.matches(frameInteractive))
    },
    metadata: {
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      captureSource:
        metadataOverrides.captureSource ?? 'viewer-backend-frame-executor',
      phase: metadataOverrides.phase ?? 'phase3-step118',
      viewerLifecycleIntegrationRequest: {
        requestedBackendMode: requestedWebGpuBackendMode,
        allowViewerCanvasPresentation,
        webgpuBackendViewerLoopHook: enableViewerLoopHook,
        backendImplementationKind:
          metadataOverrides.selectedBackendImplementationKind ??
          WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION,
        renderLifecycleStage:
          metadataOverrides.renderLifecycleStage ?? 'renderCurrentFrame',
        invocationSource:
          metadataOverrides.invocationSource ??
          'renderCurrentFrame-viewer-backend-executor',
        backendExecutorRequest:
          metadataOverrides.backendExecutorRequest ?? null,
        lastRenderTileCompositorViewerLoopPersistence:
          latestRenderResult?.webgpuTileCompositorViewerLoopPersistence ?? null,
        lastRenderSchedulerFatalError:
          interactiveSchedulerFatalError(requestedIdentity)
      }
    }
  });
  if (raw !== frameRaw || fileIO.getLoadGeneration() !== loadGeneration) throw new Error('normal-on:scene-changed');
  const snapshot = result?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract;
  if (frameInteractive) {
    assertCurrentInteractiveFrame(frameSession,frameInteractive,frameRaw,loadGeneration);
    if (!normalObservation && !frameSession.completed(frameInteractive,snapshot)) throw new Error('interactive:completion-rejected');
  }
  if (snapshot?.status === 'ready' && snapshot.compositingPolicy?.schema === NORMAL_POLICY_VERSION) {
    normalProduction = {raw:frameRaw,loadGeneration,requestIdentity:requestedIdentity};
    normalInitialFrame ??= structuredClone({schema:'adopted-normal-initial-frame-v1',
      profile:deterministicQueryState.adoptedProfile,scopeIdentity:normalScopeIdentity(deterministicQueryState.adoptedProfile),
      requestIdentity:requestedIdentity,productionIdentity:snapshot.productionIdentity,
      compositingPolicy:snapshot.compositingPolicy});
  }
  return result;
}

async function captureWebGpuVisibleRecordDryRunDebug(options = {}) {
  const viewerDataReadiness = await waitForViewerDebugDataReady({
    timeoutMs: Number.isFinite(options.viewerDataReadyTimeoutMs)
      ? options.viewerDataReadyTimeoutMs
      : 10000,
    retryDefaultScene: options.retryDefaultScene !== false,
    requireRaw: true
  });
  const requestedWebGpuBackendMode =
    options.webgpuBackendMode ??
    deterministicQueryState.webgpuBackendMode ??
    'webgl2-fallback';
  const allowViewerCanvasPresentation =
    options.webgpuAllowViewerCanvasPresentation === true ||
    deterministicQueryState.webgpuAllowViewerCanvasPresentation === true;
  const enableViewerLoopHook =
    options.webgpuBackendViewerLoopHook === true ||
    deterministicQueryState.webgpuBackendViewerLoopHook === true;
  const captureBackendImplementation =
    options.webgpuBackendImplementation ??
    deterministicQueryState.webgpuBackendImplementation ??
    null;
  const useExclusiveWebGpuFrameLifecycle = shouldUseWebGpuExclusiveFrameLifecycle({
    requestedBackendMode: requestedWebGpuBackendMode,
    allowViewerCanvasPresentation
  });
  const ensureCurrentFrame =
    options.ensureCurrentFrame !== false && !useExclusiveWebGpuFrameLifecycle;
  const productionPresentationMutationPolicy =
    useExclusiveWebGpuFrameLifecycle &&
    captureBackendImplementation === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION
      ? buildProductionPresentationMutationPolicy({
          executionRole: PRODUCTION_DIAGNOSTIC_OBSERVER_ROLE
        })
      : null;
  const debugRender = useExclusiveWebGpuFrameLifecycle
    ? {
        renderResult: latestRenderResult,
        attempts: [
          {
            stage: 'skip-webgl2-render-current-frame',
            reason:
              'guarded webgpu-exclusive mode suppresses WebGL2 frame lifecycle before WebGPU viewer canvas ownership'
          }
        ]
      }
    : ensureCurrentFrame || !latestRenderResult
      ? await renderCurrentFrameForDebugPayload(options)
      : {
          renderResult: latestRenderResult,
          attempts: [{ stage: 'reuse-latest-render-result' }]
        };
  const detailedLineageSelection = normalizeWebGpuDiagnosticDetailSelection(
    options.diagnosticDetailSelection ??
    (options.canonicalComparisonSrcIndices
      ? {
          mode: 'explicit-src-indices',
          srcIndices: options.canonicalComparisonSrcIndices
        }
      : null)
  );
  const runtimeResult = await runWebGpuVisibleRecordDryRunFromViewerState({
    options: {
      ...options,
      diagnosticDetailSelection: detailedLineageSelection,
      webgpuBackendImplementation: captureBackendImplementation
    },
    requestedWebGpuBackendMode,
    allowViewerCanvasPresentation,
    enableViewerLoopHook,
    useExclusiveWebGpuFrameLifecycle,
    productionPresentationMutationPolicy,
    debugRender,
    metadataOverrides: {
      viewerDataReadiness,
      captureSource: viewerDataReadiness.ready
        ? 'forced-rebuild-viewer-data-ready'
        : 'forced-rebuild-viewer-data-unavailable',
      phase:
        options.phaseStep ??
        (typeof options.comparisonMode === 'string' &&
        options.comparisonMode.includes('step105')
          ? 'phase3-step105'
          : typeof options.comparisonMode === 'string' &&
        options.comparisonMode.includes('step104')
          ? 'phase3-step104'
          : typeof options.comparisonMode === 'string' &&
        options.comparisonMode.includes('step103')
          ? 'phase3-step103'
          : typeof options.comparisonMode === 'string' &&
        options.comparisonMode.includes('step102')
          ? 'phase3-step102'
          : typeof options.comparisonMode === 'string' &&
        options.comparisonMode.includes('step101')
          ? 'phase3-step101'
          : typeof options.comparisonMode === 'string' &&
            options.comparisonMode.includes('step100')
            ? 'phase3-step100'
          : typeof options.comparisonMode === 'string' &&
            options.comparisonMode.includes('step99')
            ? 'phase3-step99'
          : undefined),
      selectedBackendImplementationKind: captureBackendImplementation,
      webgpuBackendImplementation: captureBackendImplementation
    }
  });
  return buildWebGpuVisibleRecordDiagnosticArtifactBundle({
    runtimeResult,
    detailSelection: detailedLineageSelection,
    artifactSetIdentity: options.artifactSetIdentity ?? null,
    artifactProvenance: options.artifactProvenance ?? null
  });
}

async function runGpuCandidateShadowCompareForRender(renderResult, options = {}) {
  const shadowOptions = buildGpuCandidateShadowOptionsFromQuery(deterministicQueryState, options);
  if (!options.force && !isGpuCandidateShadowCompareEnabled(shadowOptions)) {
    latestGpuCandidateShadowCompare = null;
    return null;
  }
  ensureGpu();
  camera.updateMatrixWorld(true);
  const deterministicState = buildDeterministicStateSummary();
  const buildConfig = getVisibleBuildConfig(ui, buildRenderOverrides());
  const candidateArgs = buildCandidateComparisonArgs(options);
  const tileGrid = computeTileGrid(canvas.width, canvas.height, 32);
  const screenSpaceCamera = buildScreenSpaceCameraProxy(camera, deterministicState);
  latestGpuCandidateShadowCompare = runGpuCandidateShadowCompare({
    gl: getGpu()?.gl,
    raw,
    camera,
    screenSpaceCamera,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    camPos: camera.position.clone(),
    tileGrid,
    buildConfig,
    candidateArgs,
    renderResult,
    visibleSourceItems: Array.isArray(renderResult?.visible) ? renderResult.visible : [],
    options: {
      ...shadowOptions,
      force: !!options.force
    },
    metadata: {
      comparisonMode: options.comparisonMode ?? 'gpu-candidate-shadow-compare',
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      trigger: options.trigger ?? 'manual',
      lastRenderResultSummary: buildRenderResultInspectionSummary(renderResult)
    }
  });
  return latestGpuCandidateShadowCompare;
}

async function captureGpuCandidateShadowCompareDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  const result = await runGpuCandidateShadowCompareForRender(debugRender.renderResult, {
    ...options,
    force: options.force !== false,
    trigger: options.trigger ?? 'debug-api',
    comparisonMode: options.comparisonMode ?? 'gpu-candidate-shadow-compare-debug-api'
  });
  if (result?.metadata) {
    result.metadata.renderAttempts = debugRender.attempts;
  }
  return result;
}

async function captureGpuCandidateSourceCompareDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  const limitedDrawSummary = debugRender.renderResult?.limitedDrawRuntimeSummary ?? null;
  return {
    schemaVersion: 'step103-gpu-candidate-source-compare-debug-v1',
    timestamp: new Date().toISOString(),
    status: limitedDrawSummary?.candidateSourceComparison ? 'ok' : 'missing',
    reason: limitedDrawSummary?.candidateSourceComparison ? 'ok' : 'candidate-source-comparison-unavailable',
    candidateSourceSummary: limitedDrawSummary?.candidateSourceSummary ?? null,
    candidateSourceComparison: limitedDrawSummary?.candidateSourceComparison ?? null,
    candidateCoverageSummary: limitedDrawSummary?.candidateCoverageSummary ?? null,
    candidateComparison: limitedDrawSummary?.candidateSourceComparison?.candidateComparison ??
      limitedDrawSummary?.candidateComparison ??
      null,
    displayCandidateSource: limitedDrawSummary?.displayCandidateSource ?? 'cpu-reference',
    gpuCandidateUsedForDisplay: !!limitedDrawSummary?.gpuCandidateUsedForDisplay,
    limitedDrawUsedForCandidateSource: !!limitedDrawSummary?.limitedDrawUsedForCandidateSource,
    deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
    renderAttempts: debugRender.attempts,
    lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult)
  };
}

async function captureGpuCandidateScreenCoarseCompareDebug(options = {}) {
  const result = await captureGpuCandidateSourceCompareDebug(options);
  return {
    ...result,
    schemaVersion: 'step107-gpu-candidate-screen-coarse-compare-debug-v1',
    sourceMode: result?.candidateSourceComparison?.sourceConfig?.sourceMode ??
      result?.candidateSourceSummary?.sourceMode ??
      null
  };
}

async function captureGpuCandidateCoverageDebug(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrameForDebugPayload(options)
    : {
        renderResult: latestRenderResult,
        attempts: [{ stage: 'reuse-latest-render-result' }]
      };
  const limitedDrawSummary = debugRender.renderResult?.limitedDrawRuntimeSummary ?? null;
  return {
    schemaVersion: 'step105-gpu-candidate-coverage-debug-v1',
    timestamp: new Date().toISOString(),
    status: limitedDrawSummary?.candidateCoverageSummary ? 'ok' : 'missing',
    reason: limitedDrawSummary?.candidateCoverageSummary ? 'ok' : 'candidate-coverage-summary-unavailable',
    candidateCoverageSummary: limitedDrawSummary?.candidateCoverageSummary ?? null,
    candidateSourceSummary: limitedDrawSummary?.candidateSourceSummary ?? null,
    candidateSourceComparison: limitedDrawSummary?.candidateSourceComparison ?? null,
    displayCandidateSource: limitedDrawSummary?.displayCandidateSource ?? 'cpu-reference',
    gpuCandidateUsedForDisplay: !!limitedDrawSummary?.gpuCandidateUsedForDisplay,
    limitedDrawUsedForCandidateSource: !!limitedDrawSummary?.limitedDrawUsedForCandidateSource,
    deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
    renderAttempts: debugRender.attempts,
    lastRenderResultSummary: buildRenderResultInspectionSummary(debugRender.renderResult)
  };
}

async function captureRepresentativeActualPayloadDebug(input = {}, maybeOptions = {}) {
  const options = Array.isArray(input) || Array.isArray(input?.selectedIndices) || Array.isArray(input?.splats)
    ? maybeOptions
    : (input ?? {});
  const referenceDebug = options.referenceDebug ?? options.reference ?? (
    Array.isArray(input?.selectedIndices) || Array.isArray(input?.splats) ? input : null
  );
  const indices = normalizeRepresentativeIndexList(input, referenceDebug);
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const debugRender = ensureCurrentFrame || !hasRetainedActualPayload(latestRenderResult)
    ? await renderCurrentFrameForDebugPayload(options)
    : { renderResult: latestRenderResult, attempts: [{ stage: 'reuse-latest-render-result', retentionSummary: buildActualPayloadRetentionSummary(latestRenderResult) }] };
  const renderResult = debugRender.renderResult;
  const referenceByIndex = getRepresentativeReferenceByIndex(referenceDebug);
  const items = indices.map((index) => {
    const referenceEntry = referenceByIndex.get(index) ?? null;
    const referencePayload = buildReferencePayloadSummary(referenceEntry);
    const actual = inspectActualPayloadForOriginalIndex(renderResult, index);
    return {
      index,
      referenceAvailable: !!referencePayload,
      referencePayload,
      found: actual.found,
      missingReason: actual.missingReason,
      actualPayload: actual.actualPayload,
      visiblePayload: actual.visiblePayload,
      packedPayload: actual.packedPayload,
      accumulationPayload: actual.accumulationPayload,
      accumulationOccurrenceCount: actual.accumulationOccurrenceCount,
      accumulationOccurrenceConsistency: actual.accumulationOccurrenceConsistency,
      accumulationOccurrences: options.includeAllAccumulationOccurrences === true
        ? actual.accumulationOccurrences
        : actual.accumulationOccurrences.slice(0, 8),
      compare: buildPayloadComparison(referencePayload, actual.actualPayload)
    };
  });
  const summary = summarizeRepresentativePayloadComparisons(items);
  return {
    schemaVersion: 'step90-representative-actual-payload-compare-v1',
    timestamp: new Date().toISOString(),
    selectedIndices: indices,
    summary,
    actualPayloadSource: {
      preferredPayload: 'tileCompositePlan.batches[].packed when accumulation occurrences exist; otherwise packedScreenSpace.packed; otherwise visible',
      visibleSource: 'latestRenderResult.visible[] from buildVisibleSplats',
      packedSource: 'latestRenderResult.packedScreenSpace.packed/sourceItems',
      accumulationSource: 'latestRenderResult.tileCompositePlan.batches[].packed/sourceIndices before buildTileAccumulationPayload texture upload'
    },
    actualPayloadRetentionSummary: buildActualPayloadRetentionSummary(renderResult),
    debugRenderAttempts: debugRender.attempts,
    deterministicState: buildSlimDeterministicStateSummary(buildDeterministicStateSummary()),
    lastRenderResultSummary: buildRenderResultInspectionSummary(renderResult),
    items
  };
}

async function saveRepresentativeActualPayloadOverlayPng(compareResult, options = {}) {
  const width = Number.isFinite(options.width) ? Math.max(1, options.width | 0) : (canvas?.width ?? 1280);
  const height = Number.isFinite(options.height) ? Math.max(1, options.height | 0) : (canvas?.height ?? 720);
  const overlay = document.createElement('canvas');
  overlay.width = width;
  overlay.height = height;
  const ctx = overlay.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,1)';
  ctx.fillRect(0, 0, width, height);
  ctx.font = '11px sans-serif';
  ctx.lineWidth = 1.5;

  const drawPoint = (center, radius, color, label, labelOffsetY = 0) => {
    if (!Array.isArray(center) || center.length < 2 || !center.every(Number.isFinite)) return;
    const r = Number.isFinite(radius) ? Math.max(2, Math.min(80, radius)) : 4;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(center[0], center[1], r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(center[0] - 2, center[1] - 2, 4, 4);
    if (label) ctx.fillText(label, center[0] + 5, center[1] - 5 + labelOffsetY);
  };

  for (const item of compareResult?.items ?? []) {
    drawPoint(
      item.referencePayload?.centerPx,
      item.referencePayload?.radius,
      'rgba(0,200,255,0.9)',
      `${item.index} ref`,
      0
    );
    drawPoint(
      item.actualPayload?.centerPx,
      item.actualPayload?.radius,
      'rgba(255,210,0,0.9)',
      `${item.index} actual`,
      12
    );
  }

  ctx.fillStyle = 'rgba(0,200,255,0.9)';
  ctx.fillText('cyan: viewerCudaAlignedCurrent reference', 12, 18);
  ctx.fillStyle = 'rgba(255,210,0,0.9)';
  ctx.fillText('yellow: actual gpu-screen / accumulation payload', 12, 34);

  const fileName = sanitizeSnapshotFileName(options.name ?? 'step90_representative_actual_payload_overlay.png');
  const blob = await captureBlobFromCanvas(overlay, fileName, options.download !== false);
  return { blob, fileName, width, height, source: 'generated-debug-overlay-canvas' };
}

async function saveTileAccumulationDebugOverlayPng(debugResult, options = {}) {
  const width = Number.isFinite(options.width) ? Math.max(1, options.width | 0) : (canvas?.width ?? 1280);
  const height = Number.isFinite(options.height) ? Math.max(1, options.height | 0) : (canvas?.height ?? 720);
  const overlay = document.createElement('canvas');
  overlay.width = width;
  overlay.height = height;
  const ctx = overlay.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,1)';
  ctx.fillRect(0, 0, width, height);
  ctx.font = '12px sans-serif';
  ctx.lineWidth = 1.5;
  for (const result of debugResult?.pixels ?? []) {
    const [x, y] = result.pixel ?? [0, 0];
    ctx.strokeStyle = result.ok ? 'rgba(255,210,0,0.95)' : 'rgba(255,80,80,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.stroke();
    if (Array.isArray(result.tileBounds)) {
      ctx.strokeStyle = 'rgba(0,200,255,0.65)';
      ctx.strokeRect(
        result.tileBounds[0],
        result.tileBounds[1],
        result.tileBounds[2] - result.tileBounds[0],
        result.tileBounds[3] - result.tileBounds[1]
      );
    }
    ctx.fillStyle = 'rgba(255,210,0,0.95)';
    ctx.fillText(
      `${x},${y} tile=${result.tileId ?? -1} contrib=${result.accumulation?.contributionCount ?? 0}`,
      x + 10,
      y - 10
    );
  }
  const fileName = sanitizeSnapshotFileName(options.name ?? 'step90_tile_accumulation_debug_overlay.png');
  const blob = await captureBlobFromCanvas(overlay, fileName, options.download !== false);
  return { blob, fileName, width, height, source: 'generated-tile-accumulation-debug-overlay' };
}

function parseScreenshotProbeList(rawProbeList) {
  if (rawProbeList === null || rawProbeList === undefined || rawProbeList === '') {
    return [];
  }

  return String(rawProbeList)
    .split(';')
    .map((entry, index) => {
      const trimmed = String(entry ?? '').trim();
      if (!trimmed) return null;

      const labelMatch = trimmed.match(/^([^:@]+)[:@](.+)$/);
      const label = labelMatch ? labelMatch[1].trim() : null;
      const coordsText = (labelMatch ? labelMatch[2] : trimmed).trim();
      const coords = coordsText.split(',').map((value) => value.trim()).filter(Boolean);
      if (coords.length < 2) {
        return {
          valid: false,
          reason: 'invalid-screenshot-probe-format',
          probeId: label ?? `probe-${index + 1}`,
          screenshotProbeX: null,
          screenshotProbeY: null,
          screenshotProbePixel: [null, null]
        };
      }

      const screenshotProbeX = Number(coords[0]);
      const screenshotProbeY = Number(coords[1]);
      const probeId = label ?? `probe-${index + 1}`;
      if (!Number.isFinite(screenshotProbeX) || !Number.isFinite(screenshotProbeY)) {
        return {
          valid: false,
          reason: 'invalid-screenshot-probe-coordinate',
          probeId,
          screenshotProbeX: Number.isFinite(screenshotProbeX) ? screenshotProbeX : null,
          screenshotProbeY: Number.isFinite(screenshotProbeY) ? screenshotProbeY : null,
          screenshotProbePixel: [
            Number.isFinite(screenshotProbeX) ? screenshotProbeX : null,
            Number.isFinite(screenshotProbeY) ? screenshotProbeY : null
          ]
        };
      }

      return {
        valid: true,
        reason: 'probe-list-item-ok',
        probeId,
        screenshotProbeLabel: label ?? probeId,
        screenshotProbeX,
        screenshotProbeY,
        screenshotProbePixel: [screenshotProbeX, screenshotProbeY]
      };
    })
    .filter(Boolean);
}

function buildDefaultScreenshotProbeInput() {
  const screenshotProbeX = Number.isFinite(deterministicQueryState.screenshotProbeX)
    ? Number(deterministicQueryState.screenshotProbeX)
    : null;
  const screenshotProbeY = Number.isFinite(deterministicQueryState.screenshotProbeY)
    ? Number(deterministicQueryState.screenshotProbeY)
    : null;
  if (!Number.isFinite(screenshotProbeX) || !Number.isFinite(screenshotProbeY)) {
    return null;
  }
  return {
    valid: true,
    reason: 'single-screenshot-probe',
    probeId: 'probe-1',
    screenshotProbeLabel: 'probe-1',
    screenshotProbeX,
    screenshotProbeY,
    screenshotProbePixel: [screenshotProbeX, screenshotProbeY]
  };
}

function buildScreenshotProbeInputList() {
  const parsed = parseScreenshotProbeList(deterministicQueryState.screenshotProbeList);
  const screenshotImageWidth = Number.isFinite(deterministicQueryState.screenshotImageWidth)
    ? Math.max(1, deterministicQueryState.screenshotImageWidth | 0)
    : null;
  const screenshotImageHeight = Number.isFinite(deterministicQueryState.screenshotImageHeight)
    ? Math.max(1, deterministicQueryState.screenshotImageHeight | 0)
    : null;
  if (parsed.length > 0) {
    return parsed.map((entry) => ({
      ...entry,
      screenshotImageWidth,
      screenshotImageHeight
    }));
  }
  const single = buildDefaultScreenshotProbeInput();
  return single ? [{
    ...single,
    screenshotImageWidth,
    screenshotImageHeight
  }] : [];
}

function buildMappedScreenshotProbeSummaryFromInput(probeInput, canvasSizeSummary = buildCanvasSizeSummary()) {
  const screenshotProbeX = Number.isFinite(probeInput?.screenshotProbeX)
    ? Number(probeInput.screenshotProbeX)
    : null;
  const screenshotProbeY = Number.isFinite(probeInput?.screenshotProbeY)
    ? Number(probeInput.screenshotProbeY)
    : null;
  const screenshotImageWidth = Number.isFinite(probeInput?.screenshotImageWidth)
    ? Math.max(1, probeInput.screenshotImageWidth | 0)
    : (Number.isFinite(deterministicQueryState.screenshotImageWidth)
      ? Math.max(1, deterministicQueryState.screenshotImageWidth | 0)
      : null);
  const screenshotImageHeight = Number.isFinite(probeInput?.screenshotImageHeight)
    ? Math.max(1, probeInput.screenshotImageHeight | 0)
    : (Number.isFinite(deterministicQueryState.screenshotImageHeight)
      ? Math.max(1, deterministicQueryState.screenshotImageHeight | 0)
      : null);
  const targetWidth = Number.isFinite(canvasSizeSummary?.probeCoordinateWidth)
    ? Math.max(1, canvasSizeSummary.probeCoordinateWidth | 0)
    : 0;
  const targetHeight = Number.isFinite(canvasSizeSummary?.probeCoordinateHeight)
    ? Math.max(1, canvasSizeSummary.probeCoordinateHeight | 0)
    : 0;
  const usesFixedCanvas = !!canvasSizeSummary?.fixedCanvasActive;
  const coordinateSpace = canvasSizeSummary?.coordinateSpaceForReadPixels ?? 'webgl-default-framebuffer-pixels';

  const sourceSummary = {
    source: 'screenshot-query',
    probeId: probeInput?.probeId ?? 'probe-1',
    screenshotProbeLabel: probeInput?.screenshotProbeLabel ?? probeInput?.probeId ?? 'probe-1',
    screenshotProbePixel: [screenshotProbeX, screenshotProbeY],
    screenshotImageSize: [screenshotImageWidth, screenshotImageHeight],
    targetFramebufferSize: [targetWidth, targetHeight],
    scale: null,
    rounding: 'round-to-nearest-pixel',
    clamped: false,
    targetCoordinateSpace: coordinateSpace,
    fixedCanvasTarget: usesFixedCanvas ? [canvasSizeSummary.fixedCanvasWidth, canvasSizeSummary.fixedCanvasHeight] : null
  };

  if (!Number.isFinite(screenshotProbeX) ||
      !Number.isFinite(screenshotProbeY)) {
    return {
      screenshotProbeX: screenshotProbeX ?? null,
      screenshotProbeY: screenshotProbeY ?? null,
      screenshotProbePixel: [screenshotProbeX ?? null, screenshotProbeY ?? null],
      screenshotImageWidth: screenshotImageWidth ?? null,
      screenshotImageHeight: screenshotImageHeight ?? null,
      screenshotImageSize: [screenshotImageWidth ?? null, screenshotImageHeight ?? null],
      probeId: probeInput?.probeId ?? 'probe-1',
      screenshotProbeLabel: probeInput?.screenshotProbeLabel ?? probeInput?.probeId ?? 'probe-1',
      mappedProbeX: null,
      mappedProbeY: null,
      mappedProbeValid: false,
      mappedProbeReason: 'missing-screenshot-probe-coordinate',
      mappedProbeCoordinateSpace: coordinateSpace,
      mappedProbeUsesFixedCanvas: usesFixedCanvas,
      mappedProbeSourceSummary: sourceSummary
    };
  }

  if (!Number.isFinite(screenshotImageWidth) || !Number.isFinite(screenshotImageHeight)) {
    return {
      screenshotProbeX,
      screenshotProbeY,
      screenshotProbePixel: [screenshotProbeX, screenshotProbeY],
      screenshotImageWidth: screenshotImageWidth ?? null,
      screenshotImageHeight: screenshotImageHeight ?? null,
      screenshotImageSize: [screenshotImageWidth ?? null, screenshotImageHeight ?? null],
      probeId: probeInput?.probeId ?? 'probe-1',
      screenshotProbeLabel: probeInput?.screenshotProbeLabel ?? probeInput?.probeId ?? 'probe-1',
      mappedProbeX: null,
      mappedProbeY: null,
      mappedProbeValid: false,
      mappedProbeReason: 'missing-screenshot-image-size',
      mappedProbeCoordinateSpace: coordinateSpace,
      mappedProbeUsesFixedCanvas: usesFixedCanvas,
      mappedProbeSourceSummary: sourceSummary
    };
  }

  if (!(targetWidth > 0) || !(targetHeight > 0)) {
    return {
      screenshotProbeX,
      screenshotProbeY,
      screenshotProbePixel: [screenshotProbeX, screenshotProbeY],
      screenshotImageWidth,
      screenshotImageHeight,
      screenshotImageSize: [screenshotImageWidth, screenshotImageHeight],
      probeId: probeInput?.probeId ?? 'probe-1',
      screenshotProbeLabel: probeInput?.screenshotProbeLabel ?? probeInput?.probeId ?? 'probe-1',
      mappedProbeX: null,
      mappedProbeY: null,
      mappedProbeValid: false,
      mappedProbeReason: 'invalid-target-framebuffer-size',
      mappedProbeCoordinateSpace: coordinateSpace,
      mappedProbeUsesFixedCanvas: usesFixedCanvas,
      mappedProbeSourceSummary: sourceSummary
    };
  }

  const scaleX = targetWidth / screenshotImageWidth;
  const scaleY = targetHeight / screenshotImageHeight;
  const rawMappedX = screenshotProbeX * scaleX;
  const rawMappedY = screenshotProbeY * scaleY;
  const mappedProbeX = Math.min(targetWidth - 1, Math.max(0, Math.round(rawMappedX)));
  const mappedProbeY = Math.min(targetHeight - 1, Math.max(0, Math.round(rawMappedY)));
  const clamped = mappedProbeX !== Math.round(rawMappedX) || mappedProbeY !== Math.round(rawMappedY);

  return {
    screenshotProbeX,
    screenshotProbeY,
    screenshotProbePixel: [screenshotProbeX, screenshotProbeY],
    screenshotImageWidth,
    screenshotImageHeight,
    screenshotImageSize: [screenshotImageWidth, screenshotImageHeight],
    probeId: probeInput?.probeId ?? 'probe-1',
    screenshotProbeLabel: probeInput?.screenshotProbeLabel ?? probeInput?.probeId ?? 'probe-1',
    mappedProbeX,
    mappedProbeY,
    mappedProbeValid: true,
    mappedProbeReason: 'mapped-screenshot-to-viewer-framebuffer',
    mappedProbeCoordinateSpace: coordinateSpace,
    mappedProbeUsesFixedCanvas: usesFixedCanvas,
    mappedProbeSourceSummary: {
      ...sourceSummary,
      scale: [scaleX, scaleY],
      clamped
    }
  };
}

function readFramebufferPatchAtTopLeftPixel(gl, centerPixel, patchSize) {
  const normalizedCenter = normalizeSharedRepresentativePixel(centerPixel);
  const size = Number.isFinite(patchSize) ? Math.max(1, patchSize | 0) : 0;
  if (!normalizedCenter) {
    return {
      valid: false,
      reason: 'invalid-mapped-probe-center',
      patchSize: size,
      centerPixel: [0, 0],
      topLeft: [0, 0],
      bottomRight: [0, 0],
      pixelCount: 0,
      centerRgba8: [0, 0, 0, 0],
      meanRgb: [0, 0, 0],
      minRgb: [0, 0, 0],
      maxRgb: [0, 0, 0],
      rawRgba8: []
    };
  }

  const width = Number.isFinite(canvas?.width) ? (canvas.width | 0) : 0;
  const height = Number.isFinite(canvas?.height) ? (canvas.height | 0) : 0;
  if (!(size > 0) || (size % 2) === 0) {
    return {
      valid: false,
      reason: 'invalid-patch-size',
      patchSize: size,
      centerPixel: normalizedCenter,
      topLeft: [0, 0],
      bottomRight: [0, 0],
      pixelCount: 0,
      centerRgba8: [0, 0, 0, 0],
      meanRgb: [0, 0, 0],
      minRgb: [0, 0, 0],
      maxRgb: [0, 0, 0],
      rawRgba8: []
    };
  }
  if (width <= 0 || height <= 0) {
    return {
      valid: false,
      reason: 'invalid-canvas-size',
      patchSize: size,
      centerPixel: normalizedCenter,
      topLeft: [0, 0],
      bottomRight: [0, 0],
      pixelCount: 0,
      centerRgba8: [0, 0, 0, 0],
      meanRgb: [0, 0, 0],
      minRgb: [0, 0, 0],
      maxRgb: [0, 0, 0],
      rawRgba8: []
    };
  }

  const half = (size - 1) >> 1;
  const topLeftX = normalizedCenter[0] - half;
  const topLeftY = normalizedCenter[1] - half;
  const bottomRightX = topLeftX + size - 1;
  const bottomRightY = topLeftY + size - 1;
  if (topLeftX < 0 || topLeftY < 0 || bottomRightX >= width || bottomRightY >= height) {
    return {
      valid: false,
      reason: 'patch-out-of-bounds',
      patchSize: size,
      centerPixel: normalizedCenter,
      topLeft: [topLeftX, topLeftY],
      bottomRight: [bottomRightX, bottomRightY],
      pixelCount: 0,
      centerRgba8: [0, 0, 0, 0],
      meanRgb: [0, 0, 0],
      minRgb: [0, 0, 0],
      maxRgb: [0, 0, 0],
      rawRgba8: []
    };
  }

  const glX = topLeftX;
  const glY = height - topLeftY - size;
  const rgba = new Uint8Array(size * size * 4);
  const previousFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  try {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(glX, glY, size, size, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  } catch (error) {
    return {
      valid: false,
      reason: `readpixels-failed:${error?.message ?? 'unknown'}`,
      patchSize: size,
      centerPixel: normalizedCenter,
      topLeft: [topLeftX, topLeftY],
      bottomRight: [bottomRightX, bottomRightY],
      pixelCount: 0,
      centerRgba8: [0, 0, 0, 0],
      meanRgb: [0, 0, 0],
      minRgb: [0, 0, 0],
      maxRgb: [0, 0, 0],
      rawRgba8: []
    };
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, previousFramebuffer);
  }

  const rawRgba8 = new Array(size * size * 4);
  let pixelIndex = 0;
  let minR = 1;
  let minG = 1;
  let minB = 1;
  let maxR = 0;
  let maxG = 0;
  let maxB = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (let row = 0; row < size; row += 1) {
    const sourceRow = size - 1 - row;
    for (let col = 0; col < size; col += 1) {
      const srcIndex = (sourceRow * size + col) * 4;
      const r8 = rgba[srcIndex];
      const g8 = rgba[srcIndex + 1];
      const b8 = rgba[srcIndex + 2];
      const a8 = rgba[srcIndex + 3];
      rawRgba8[pixelIndex++] = r8;
      rawRgba8[pixelIndex++] = g8;
      rawRgba8[pixelIndex++] = b8;
      rawRgba8[pixelIndex++] = a8;
      const r = r8 / 255.0;
      const g = g8 / 255.0;
      const b = b8 / 255.0;
      sumR += r;
      sumG += g;
      sumB += b;
      minR = Math.min(minR, r);
      minG = Math.min(minG, g);
      minB = Math.min(minB, b);
      maxR = Math.max(maxR, r);
      maxG = Math.max(maxG, g);
      maxB = Math.max(maxB, b);
    }
  }

  const centerIndex = half * size + half;
  const centerBase = centerIndex * 4;
  return {
    valid: true,
    reason: 'readback-ok',
    patchSize: size,
    centerPixel: normalizedCenter,
    topLeft: [topLeftX, topLeftY],
    bottomRight: [bottomRightX, bottomRightY],
    pixelCount: size * size,
    centerRgba8: [
      rgba[centerBase],
      rgba[centerBase + 1],
      rgba[centerBase + 2],
      rgba[centerBase + 3]
    ],
    meanRgb: [
      sumR / (size * size),
      sumG / (size * size),
      sumB / (size * size)
    ],
    minRgb: [minR, minG, minB],
    maxRgb: [maxR, maxG, maxB],
    rawRgba8
  };
}

function getMappedProbePatchStorageKey(centerPixel, patchSize, probeKey = null) {
  const normalizedCenter = normalizeSharedRepresentativePixel(centerPixel);
  const size = Number.isFinite(patchSize) ? Math.max(1, patchSize | 0) : 0;
  if (!normalizedCenter || !(size > 0)) return null;
  const keyPrefix = probeKey ? `${probeKey}.` : '';
  return `${MAPPED_PROBE_PATCH_REFERENCE_STORAGE_PREFIX}${keyPrefix}${normalizedCenter[0]}x${normalizedCenter[1]}.${size}`;
}

function readMappedProbePatchReference(centerPixel, patchSize, probeKey = null) {
  const storageKey = getMappedProbePatchStorageKey(centerPixel, patchSize, probeKey);
  if (!storageKey) return null;
  const stored = readStoredJson(storageKey);
  if (!stored || !Array.isArray(stored.rawRgba8)) return null;
  return {
    ...stored,
    valid: stored.valid !== false,
    referenceSource: stored.referenceSource ?? 'stored-accumulation-patch-reference'
  };
}

function writeMappedProbePatchReference(centerPixel, patchSize, patchResult, probeKey = null) {
  const storageKey = getMappedProbePatchStorageKey(centerPixel, patchSize, probeKey);
  if (!storageKey || !patchResult?.valid || !Array.isArray(patchResult.rawRgba8)) return;
  writeStoredJson(storageKey, {
    valid: true,
    patchSize: patchResult.patchSize,
    centerPixel: patchResult.centerPixel,
    topLeft: patchResult.topLeft,
    bottomRight: patchResult.bottomRight,
    pixelCount: patchResult.pixelCount,
    rawRgba8: patchResult.rawRgba8,
    referenceSource: 'stored-accumulation-patch-reference'
  });
}

function buildPatchDeltaSummary(actualPatch, referencePatch) {
  if (!actualPatch?.valid) {
    return {
      valid: false,
      reason: actualPatch?.reason ?? 'patch-readback-invalid',
      comparedAgainstAccumulation: false,
      referenceSource: 'none',
      maxDelta: 0,
      meanDelta: 0,
      mismatchCountAboveTolerance: 0,
      worstPixelOffset: [0, 0],
      worstPixelDelta: [0, 0, 0]
    };
  }

  if (!referencePatch || !Array.isArray(referencePatch.rawRgba8)) {
    return {
      valid: false,
      reason: 'accumulation-reference-unavailable',
      comparedAgainstAccumulation: false,
      referenceSource: 'none',
      maxDelta: 0,
      meanDelta: 0,
      mismatchCountAboveTolerance: 0,
      worstPixelOffset: [0, 0],
      worstPixelDelta: [0, 0, 0]
    };
  }

  const actual = actualPatch.rawRgba8;
  const reference = referencePatch.rawRgba8;
  const pixelCount = Math.min(actual.length, reference.length) / 4;
  const size = actualPatch.patchSize;
  const half = (size - 1) >> 1;
  let maxDelta = 0;
  let sumDelta = 0;
  let mismatchCountAboveTolerance = 0;
  let worstPixelOffset = [0, 0];
  let worstPixelDelta = [0, 0, 0];

  for (let i = 0; i < pixelCount; i += 1) {
    const base = i * 4;
    const dr = actual[base] / 255.0 - reference[base] / 255.0;
    const dg = actual[base + 1] / 255.0 - reference[base + 1] / 255.0;
    const db = actual[base + 2] / 255.0 - reference[base + 2] / 255.0;
    const deltaAbsMax = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db));
    sumDelta += deltaAbsMax;
    if (deltaAbsMax > maxDelta) {
      maxDelta = deltaAbsMax;
      const row = Math.floor(i / size);
      const col = i - row * size;
      worstPixelOffset = [col - half, row - half];
      worstPixelDelta = [dr, dg, db];
    }
    if (deltaAbsMax > MAPPED_PROBE_PATCH_TOLERANCE) {
      mismatchCountAboveTolerance += 1;
    }
  }

  return {
    valid: true,
    reason: 'patch-delta-ok',
    comparedAgainstAccumulation: true,
    referenceSource: referencePatch.referenceSource ?? 'stored-accumulation-patch-reference',
    maxDelta,
    meanDelta: pixelCount > 0 ? sumDelta / pixelCount : 0,
    mismatchCountAboveTolerance,
    worstPixelOffset,
    worstPixelDelta
  };
}

function buildMappedProbePatchSummary(renderResultSummary, canvasSizeSummary = buildCanvasSizeSummary(), mappedProbeSummary = buildMappedScreenshotProbeSummary(canvasSizeSummary), probeKey = null) {
  const gl = getGpu()?.gl ?? null;
  const tileCompositePath = renderResultSummary?.drawThroughputSummary?.tileCompositePath ?? 'none';
  const mappedProbeX = Number.isFinite(mappedProbeSummary?.mappedProbeX)
    ? Number(mappedProbeSummary.mappedProbeX)
    : null;
  const mappedProbeY = Number.isFinite(mappedProbeSummary?.mappedProbeY)
    ? Number(mappedProbeSummary.mappedProbeY)
    : null;
  const centerPixel = mappedProbeSummary?.mappedProbeValid
    ? (normalizeSharedRepresentativePixel([mappedProbeX, mappedProbeY]) ?? [0, 0])
    : null;

  if (!mappedProbeSummary?.mappedProbeValid || !centerPixel) {
    const patchSizes = [...MAPPED_PROBE_PATCH_SIZES];
    const summaries = {};
    const deltaSummaries = {};
    for (const size of patchSizes) {
      const key = `${size}x${size}`;
      summaries[key] = {
        patchSize: [size, size],
        valid: false,
        reason: mappedProbeSummary?.mappedProbeReason ?? 'mapped-probe-invalid',
        centerPixel: centerPixel ?? [0, 0],
        topLeft: [0, 0],
        bottomRight: [0, 0],
        pixelCount: 0,
        rgba8: [0, 0, 0, 0],
        meanRgb: [0, 0, 0],
        minRgb: [0, 0, 0],
        maxRgb: [0, 0, 0],
        referenceSource: 'none'
      };
      deltaSummaries[key] = {
        valid: false,
        reason: mappedProbeSummary?.mappedProbeReason ?? 'mapped-probe-invalid',
        referenceSource: 'none',
        comparedAgainstAccumulation: false,
        maxDelta: 0,
        meanDelta: 0,
        mismatchCountAboveTolerance: 0,
        worstPixelOffset: [0, 0],
        worstPixelDelta: [0, 0, 0]
      };
    }
    return {
      mappedProbePatchSizes: patchSizes,
      mappedProbePatchReadbackValid: false,
      mappedProbePatchReadbackReason: mappedProbeSummary?.mappedProbeReason ?? 'mapped-probe-invalid',
      mappedProbePatchCenter: centerPixel ?? [0, 0],
      mappedProbePatchSummaries: summaries,
      mappedProbePatchComparedAgainstAccumulation: false,
      mappedProbePatchDeltaSummaries: deltaSummaries
    };
  }

  const patchSizes = [...MAPPED_PROBE_PATCH_SIZES];
  const summaries = {};
  const deltaSummaries = {};
  let allValid = true;
  let firstFailureReason = 'patch-readback-ok';
  let comparedAgainstAccumulation = false;

  for (const size of patchSizes) {
    const key = `${size}x${size}`;
    const actualPatch = gl ? readFramebufferPatchAtTopLeftPixel(gl, centerPixel, size) : {
      valid: false,
      reason: 'webgl-unavailable',
      patchSize: size,
      centerPixel,
      topLeft: [0, 0],
      bottomRight: [0, 0],
      pixelCount: 0,
      centerRgba8: [0, 0, 0, 0],
      meanRgb: [0, 0, 0],
      minRgb: [0, 0, 0],
      maxRgb: [0, 0, 0],
      rawRgba8: []
    };
    if (!actualPatch.valid) {
      allValid = false;
      if (firstFailureReason === 'patch-readback-ok') {
        firstFailureReason = actualPatch.reason;
      }
    }

    let referencePatch = readMappedProbePatchReference(centerPixel, size, probeKey);
    let referenceSource = referencePatch ? 'stored-accumulation-patch-reference' : 'none';
    if (!referencePatch && tileCompositePath === 'accumulation' && actualPatch.valid) {
      referencePatch = {
        valid: true,
        rawRgba8: actualPatch.rawRgba8,
        referenceSource: 'current-accumulation-patch-reference'
      };
      referenceSource = 'current-accumulation-patch-reference';
      writeMappedProbePatchReference(centerPixel, size, actualPatch, probeKey);
    }

    const delta = buildPatchDeltaSummary(actualPatch, referencePatch);
    if (delta.comparedAgainstAccumulation) {
      comparedAgainstAccumulation = true;
    }
    if (tileCompositePath === 'accumulation' && actualPatch.valid) {
      writeMappedProbePatchReference(centerPixel, size, actualPatch);
    }

    summaries[key] = {
      patchSize: [size, size],
      valid: !!actualPatch.valid,
      reason: actualPatch.reason ?? 'none',
      centerPixel: actualPatch.centerPixel ?? centerPixel,
      topLeft: actualPatch.topLeft ?? [0, 0],
      bottomRight: actualPatch.bottomRight ?? [0, 0],
      pixelCount: actualPatch.pixelCount ?? 0,
      rgba8: actualPatch.centerRgba8 ?? [0, 0, 0, 0],
      meanRgb: actualPatch.meanRgb ?? [0, 0, 0],
      minRgb: actualPatch.minRgb ?? [0, 0, 0],
      maxRgb: actualPatch.maxRgb ?? [0, 0, 0],
      referenceSource
    };

    deltaSummaries[key] = {
      valid: delta.valid,
      reason: delta.reason,
      referenceSource: delta.referenceSource,
      comparedAgainstAccumulation: delta.comparedAgainstAccumulation,
      maxDelta: delta.maxDelta,
      meanDelta: delta.meanDelta,
      mismatchCountAboveTolerance: delta.mismatchCountAboveTolerance,
      worstPixelOffset: delta.worstPixelOffset,
      worstPixelDelta: delta.worstPixelDelta
    };
  }

  if (tileCompositePath === 'accumulation' && allValid) {
    for (const size of patchSizes) {
      const key = `${size}x${size}`;
      const actualPatch = summaries[key];
      if (actualPatch?.valid) {
        writeMappedProbePatchReference(centerPixel, size, {
          valid: true,
          patchSize: actualPatch.patchSize?.[0] ?? size,
          centerPixel: actualPatch.centerPixel,
          topLeft: actualPatch.topLeft,
          bottomRight: actualPatch.bottomRight,
          pixelCount: actualPatch.pixelCount,
          rawRgba8: readFramebufferPatchAtTopLeftPixel(
            gl,
            centerPixel,
            size
          ).rawRgba8
        }, probeKey);
      }
    }
  }

  return {
    mappedProbePatchSizes: patchSizes,
    mappedProbePatchReadbackValid: allValid,
    mappedProbePatchReadbackReason: firstFailureReason,
    mappedProbePatchCenter: centerPixel,
    mappedProbePatchSummaries: summaries,
    mappedProbePatchComparedAgainstAccumulation: comparedAgainstAccumulation,
    mappedProbePatchDeltaSummaries: deltaSummaries
  };
}

function buildMappedProbeCollectionsSummary(renderResultSummary, canvasSizeSummary = buildCanvasSizeSummary()) {
  const probeInputs = buildScreenshotProbeInputList();
  const useProbeKeyPrefix = !!deterministicQueryState.screenshotProbeList;
  const fallbackProbeInputs = probeInputs.length > 0
    ? probeInputs
    : [{
      valid: false,
      reason: 'missing-screenshot-probe-coordinate',
      probeId: 'probe-1',
      screenshotProbeLabel: 'probe-1',
      screenshotProbeX: null,
      screenshotProbeY: null,
      screenshotProbePixel: [null, null]
    }];

  const mappedProbeList = fallbackProbeInputs.map((probeInput, index) => {
    const mappedProbeSummary = buildMappedScreenshotProbeSummaryFromInput(probeInput, canvasSizeSummary);
    const probeKey = useProbeKeyPrefix
      ? (mappedProbeSummary?.probeId ?? probeInput?.probeId ?? `probe-${index + 1}`)
      : null;
    const mappedProbePatchSummary = buildMappedProbePatchSummary(
      renderResultSummary,
      canvasSizeSummary,
      mappedProbeSummary,
      probeKey
    );
    return {
      ...mappedProbeSummary,
      ...mappedProbePatchSummary
    };
  });
  const primaryMappedProbe = mappedProbeList[0] ?? null;

  return {
    screenshotProbeList: fallbackProbeInputs,
    mappedProbeList,
    collectionSummary: {
      source: deterministicQueryState.screenshotProbeList ? 'explicit-screenshotProbeList' : 'single-screenshotProbe',
      probeCount: mappedProbeList.length,
      probeIds: mappedProbeList.map((probe) => probe?.probeId ?? 'probe-unknown'),
      probeLabels: mappedProbeList.map((probe) => probe?.screenshotProbeLabel ?? probe?.probeId ?? 'probe-unknown'),
      primaryProbeId: primaryMappedProbe?.probeId ?? 'probe-1',
      primaryProbeLabel: primaryMappedProbe?.screenshotProbeLabel ?? primaryMappedProbe?.probeId ?? 'probe-1',
      primaryProbeSource: primaryMappedProbe?.mappedProbeSourceSummary?.source ?? 'screenshot-query',
      primaryProbeValid: !!primaryMappedProbe?.mappedProbeValid,
      usesFixedCanvas: !!canvasSizeSummary?.fixedCanvasActive,
      coordinateSpaceForReadPixels: canvasSizeSummary?.coordinateSpaceForReadPixels ?? 'webgl-default-framebuffer-pixels'
    },
    firstMappedProbeSummary: primaryMappedProbe,
    firstMappedProbePatchSummary: primaryMappedProbe
  };
}

function normalizeInspectSource(value, fallback = 'auto') {
  return INSPECT_SOURCE_VALUES.has(value) ? value : fallback;
}

function normalizeInspectJsonMode(value, fallback = 'slim') {
  return INSPECT_JSON_MODE_VALUES.has(value) ? value : fallback;
}

function getRequestedTileCompositePrimitive() {
  return ui.tileCompositePrimitiveSelect?.value === 'quad' ? 'quad' : 'point';
}

function getRequestedTileCompositePath() {
  return ui.tileCompositePathSelect?.value === 'accumulation' ? 'accumulation' : 'baseline';
}

function parseNumberTuple(value, expectedLength) {
  if (value === null || value === undefined || value === '') return null;
  const parts = String(value).split(',').map((part) => Number(part.trim()));
  if (parts.length !== expectedLength || parts.some((part) => !Number.isFinite(part))) return null;
  return parts;
}

function getQueryNumberTuple(name, expectedLength) {
  if (typeof window === 'undefined') return null;
  return parseNumberTuple(new URLSearchParams(window.location.search || '').get(name), expectedLength);
}

function readStoredNumberTuple(key, expectedLength) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return parseNumberTuple(window.localStorage.getItem(key), expectedLength);
  } catch {
    return null;
  }
}

function writeStoredNumberTuple(key, values) {
  if (typeof window === 'undefined' || !window.localStorage || !Array.isArray(values)) return;
  try {
    window.localStorage.setItem(key, values.join(','));
  } catch {
    // Storage is best-effort diagnostics only.
  }
}

function readStoredJson(key) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const value = window.localStorage.getItem(key);
    if (!value) return null;
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function writeStoredJson(key, value) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is best-effort diagnostics only.
  }
}

function normalizeSharedRepresentativePixel(pixel) {
  if (!Array.isArray(pixel) || pixel.length < 2) return null;
  const x = Number.isFinite(pixel[0]) ? Math.floor(pixel[0]) : -1;
  const y = Number.isFinite(pixel[1]) ? Math.floor(pixel[1]) : -1;
  return x >= 0 && y >= 0 ? [x, y] : null;
}

function clampColor01ForSummary(rgb) {
  const safe = Array.isArray(rgb) ? rgb : [0, 0, 0];
  return [
    Number.isFinite(safe[0]) ? Number(safe[0]) : 0,
    Number.isFinite(safe[1]) ? Number(safe[1]) : 0,
    Number.isFinite(safe[2]) ? Number(safe[2]) : 0
  ];
}

function buildColorDeltaForSummary(referenceColor, color) {
  const reference = clampColor01ForSummary(referenceColor);
  const actual = clampColor01ForSummary(color);
  const delta = [
    actual[0] - reference[0],
    actual[1] - reference[1],
    actual[2] - reference[2]
  ];
  return {
    delta,
    deltaAbsMax: Math.max(Math.abs(delta[0]), Math.abs(delta[1]), Math.abs(delta[2]))
  };
}

function readFramebufferColorAtTopLeftPixel(gl, pixel) {
  const normalizedPixel = normalizeSharedRepresentativePixel(pixel);
  if (!normalizedPixel) {
    return {
      color: [0, 0, 0],
      rgba8: [0, 0, 0, 0],
      valid: false,
      reason: 'invalid-shared-representative-pixel',
      pixel: [0, 0],
      glPixel: [0, 0]
    };
  }
  const width = Number.isFinite(canvas?.width) ? (canvas.width | 0) : 0;
  const height = Number.isFinite(canvas?.height) ? (canvas.height | 0) : 0;
  const [x, yTop] = normalizedPixel;
  if (width <= 0 || height <= 0) {
    return {
      color: [0, 0, 0],
      rgba8: [0, 0, 0, 0],
      valid: false,
      reason: 'invalid-canvas-size',
      pixel: normalizedPixel,
      glPixel: [0, 0]
    };
  }
  if (x >= width || yTop >= height) {
    return {
      color: [0, 0, 0],
      rgba8: [0, 0, 0, 0],
      valid: false,
      reason: 'shared-representative-pixel-out-of-bounds',
      pixel: normalizedPixel,
      glPixel: [0, 0]
    };
  }

  const yGl = height - 1 - yTop;
  const rgba = new Uint8Array(4);
  const previousFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  try {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(x, yGl, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  } catch (error) {
    return {
      color: [0, 0, 0],
      rgba8: Array.from(rgba),
      valid: false,
      reason: `readpixels-failed:${error?.message ?? 'unknown'}`,
      pixel: normalizedPixel,
      glPixel: [x, yGl]
    };
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, previousFramebuffer);
  }

  return {
    color: [rgba[0] / 255.0, rgba[1] / 255.0, rgba[2] / 255.0],
    rgba8: Array.from(rgba),
    valid: true,
    reason: 'readback-ok',
    pixel: normalizedPixel,
    glPixel: [x, yGl]
  };
}

function resolveSharedRepresentativePixel(executionSummary) {
  const queryPixel = normalizeSharedRepresentativePixel(getQueryNumberTuple('sharedRepresentativePixel', 2));
  if (queryPixel) return { pixel: queryPixel, source: 'query-sharedRepresentativePixel' };

  const accumulationPixel = normalizeSharedRepresentativePixel(
    executionSummary?.tileAccumulationRepresentativeSamplePixel
  );
  if (accumulationPixel) {
    writeStoredNumberTuple(SHARED_REPRESENTATIVE_PIXEL_STORAGE_KEY, accumulationPixel);
    return { pixel: accumulationPixel, source: 'accumulation-representative-sample' };
  }

  const storedPixel = normalizeSharedRepresentativePixel(
    readStoredNumberTuple(SHARED_REPRESENTATIVE_PIXEL_STORAGE_KEY, 2)
  );
  if (storedPixel) return { pixel: storedPixel, source: 'stored-accumulation-representative-sample' };

  return {
    pixel: SHARED_REPRESENTATIVE_DEFAULT_PIXEL,
    source: 'step86-default-representative-pixel'
  };
}

function resolveSharedRepresentativeAccumulationReference(executionSummary, sharedPixel) {
  const currentColor = executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackValid
    ? clampColor01ForSummary(executionSummary.tileAccumulationRepresentativeSampleFramebufferColor)
    : null;
  const currentPixel = normalizeSharedRepresentativePixel(
    executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackPixel ??
    executionSummary?.tileAccumulationRepresentativeSamplePixel
  );
  if (currentColor && currentPixel && currentPixel[0] === sharedPixel[0] && currentPixel[1] === sharedPixel[1]) {
    writeStoredNumberTuple(SHARED_REPRESENTATIVE_ACCUMULATION_COLOR_STORAGE_KEY, currentColor);
    return {
      color: currentColor,
      source: 'current-accumulation-framebuffer-readback',
      pixel: currentPixel
    };
  }

  const queryColor = getQueryNumberTuple('sharedRepresentativeAccumulationColor', 3);
  if (queryColor) {
    return {
      color: clampColor01ForSummary(queryColor),
      source: 'query-sharedRepresentativeAccumulationColor',
      pixel: sharedPixel
    };
  }

  const storedColor = readStoredNumberTuple(SHARED_REPRESENTATIVE_ACCUMULATION_COLOR_STORAGE_KEY, 3);
  if (storedColor) {
    return {
      color: clampColor01ForSummary(storedColor),
      source: 'stored-accumulation-framebuffer-readback',
      pixel: sharedPixel
    };
  }

  return {
    color: null,
    source: 'accumulation-reference-unavailable',
    pixel: sharedPixel
  };
}

function buildSharedRepresentativeFramebufferProbe(renderResultSummary) {
  const gpu = getGpu();
  const gl = gpu?.gl;
  const executionSummary = renderResultSummary?.executionSummary ?? null;
  const { pixel, source } = resolveSharedRepresentativePixel(executionSummary);
  if (!gl) {
    return {
      sharedRepresentativePixel: pixel,
      sharedRepresentativePixelSource: source,
      sharedRepresentativeFramebufferColor: [0, 0, 0],
      sharedRepresentativeFramebufferReadbackValid: false,
      sharedRepresentativeFramebufferReadbackReason: 'webgl-unavailable',
      sharedRepresentativeFramebufferRgba8: [0, 0, 0, 0],
      sharedRepresentativeComparedAgainstAccumulationPixel: false,
      sharedRepresentativeAccumulationReferenceColor: [0, 0, 0],
      sharedRepresentativeAccumulationReferenceSource: 'accumulation-reference-unavailable',
      sharedRepresentativeColorDeltaVsAccumulation: [0, 0, 0],
      sharedRepresentativeColorDeltaVsAccumulationAbsMax: 0,
      sharedRepresentativeColorMatchesAccumulation: false,
      sharedRepresentativeColorMatchTolerance: SHARED_REPRESENTATIVE_COLOR_MATCH_TOLERANCE
    };
  }

  const readback = readFramebufferColorAtTopLeftPixel(gl, pixel);
  const reference = resolveSharedRepresentativeAccumulationReference(executionSummary, readback.pixel);
  const hasReference = Array.isArray(reference.color);
  const { delta, deltaAbsMax } = hasReference
    ? buildColorDeltaForSummary(reference.color, readback.color)
    : { delta: [0, 0, 0], deltaAbsMax: 0 };
  const comparedAgainstAccumulationPixel = hasReference &&
    Array.isArray(reference.pixel) &&
    reference.pixel[0] === readback.pixel[0] &&
    reference.pixel[1] === readback.pixel[1];

  return {
    sharedRepresentativePixel: readback.pixel,
    sharedRepresentativePixelSource: source,
    sharedRepresentativeFramebufferColor: readback.color,
    sharedRepresentativeFramebufferReadbackValid: readback.valid,
    sharedRepresentativeFramebufferReadbackReason: readback.reason,
    sharedRepresentativeFramebufferRgba8: readback.rgba8,
    sharedRepresentativeFramebufferReadbackGlPixel: readback.glPixel,
    sharedRepresentativeComparedAgainstAccumulationPixel: comparedAgainstAccumulationPixel,
    sharedRepresentativeAccumulationReferenceColor: hasReference ? reference.color : [0, 0, 0],
    sharedRepresentativeAccumulationReferenceSource: reference.source,
    sharedRepresentativeColorDeltaVsAccumulation: delta,
    sharedRepresentativeColorDeltaVsAccumulationAbsMax: deltaAbsMax,
    sharedRepresentativeColorMatchesAccumulation: readback.valid &&
      comparedAgainstAccumulationPixel &&
      deltaAbsMax <= SHARED_REPRESENTATIVE_COLOR_MATCH_TOLERANCE,
    sharedRepresentativeColorMatchTolerance: SHARED_REPRESENTATIVE_COLOR_MATCH_TOLERANCE
  };
}

function buildSlimDeterministicStateSummary(summary) {
  return {
    active: !!summary?.active,
    cameraPresetName: summary?.cameraPresetName ?? 'none',
    appliedCameraPresetName: summary?.appliedCameraPresetName ?? 'none',
    cameraSource: summary?.cameraSource ?? 'camera-preset',
    datasetCameraConvention: summary?.datasetCameraConvention ?? null,
    datasetViewMatrixMode: summary?.datasetViewMatrixMode ?? 'threejs',
    cameraControlContract: summary?.cameraControlContract ?? null,
    cameraOrientationPolicy: summary?.cameraOrientationPolicy ?? null,
    fixedReferenceCameraActivationMode:
      summary?.fixedReferenceCameraActivationMode ?? null,
    datasetPixelXSign: [-1, 1].includes(summary?.datasetPixelXSign) ? Number(summary.datasetPixelXSign) : 1,
    datasetCameraLabel: summary?.datasetCameraLabel ?? null,
    imageName: summary?.imageName ?? null,
    frameNumber: Number.isFinite(summary?.frameNumber) ? Number(summary.frameNumber) : null,
    viewId: Number.isFinite(summary?.viewId) ? Number(summary.viewId) : null,
    datasetTime: Number.isFinite(summary?.datasetTime) ? Number(summary.datasetTime) : null,
    rawTransformMatrix: Array.isArray(summary?.rawTransformMatrix) ? summary.rawTransformMatrix.map((row) => [...row]) : null,
    convertedCameraPose: summary?.convertedCameraPose ?? null,
    referenceCameraPose: summary?.referenceCameraPose ?? null,
    screenAxisMapping: summary?.screenAxisMapping ?? null,
    cameraPosition: Array.isArray(summary?.cameraPosition) ? [...summary.cameraPosition] : null,
    cameraTarget: Array.isArray(summary?.cameraTarget) ? [...summary.cameraTarget] : null,
    cameraUp: Array.isArray(summary?.cameraUp) ? [...summary.cameraUp] : null,
    cameraFoVyRad: Number.isFinite(summary?.cameraFoVyRad) ? Number(summary.cameraFoVyRad) : null,
    cameraFoVxRad: Number.isFinite(summary?.cameraFoVxRad) ? Number(summary.cameraFoVxRad) : null,
    cameraFoVyDeg: Number.isFinite(summary?.cameraFoVyDeg) ? Number(summary.cameraFoVyDeg) : null,
    cameraFoVxDeg: Number.isFinite(summary?.cameraFoVxDeg) ? Number(summary.cameraFoVxDeg) : null,
    cameraFoVy: Number.isFinite(summary?.cameraFoVy) ? Number(summary.cameraFoVy) : null,
    cameraFoVx: Number.isFinite(summary?.cameraFoVx) ? Number(summary.cameraFoVx) : null,
    appliedCameraFovDeg: Number.isFinite(summary?.appliedCameraFovDeg) ? Number(summary.appliedCameraFovDeg) : null,
    intrinsics: summary?.intrinsics ?? null,
    stride: Number.isFinite(summary?.stride) ? Number(summary.stride) : null,
    bgGray: Number.isFinite(summary?.bgGray) ? Number(summary.bgGray) : null,
    debugPreserveDrawingBuffer: typeof summary?.debugPreserveDrawingBuffer === 'boolean'
      ? summary.debugPreserveDrawingBuffer
      : null,
    cudaReferenceLabel: summary?.cudaReferenceLabel ?? null,
    cudaReferencePath: summary?.cudaReferencePath ?? null,
    actualCameraPosition: Array.isArray(summary?.actualCameraPosition) ? [...summary.actualCameraPosition] : null,
    actualCameraQuaternion: Array.isArray(summary?.actualCameraQuaternion) ? [...summary.actualCameraQuaternion] : null,
    actualCameraUp: Array.isArray(summary?.actualCameraUp) ? [...summary.actualCameraUp] : null,
    actualControlsTarget: Array.isArray(summary?.actualControlsTarget) ? [...summary.actualControlsTarget] : null,
    actualCameraFov: Number.isFinite(summary?.actualCameraFov) ? Number(summary.actualCameraFov) : null,
    actualCameraNear: Number.isFinite(summary?.actualCameraNear) ? Number(summary.actualCameraNear) : null,
    actualCameraFar: Number.isFinite(summary?.actualCameraFar) ? Number(summary.actualCameraFar) : null,
    actualCameraMatrixWorld: Array.isArray(summary?.actualCameraMatrixWorld)
      ? summary.actualCameraMatrixWorld.map((row) => Array.isArray(row) ? [...row] : row)
      : null,
    actualCameraRight: Array.isArray(summary?.actualCameraRight) ? [...summary.actualCameraRight] : null,
    cudaAlignedScreenSpaceCamera: summary?.cudaAlignedScreenSpaceCamera ?? null,
    fixedReferenceScreenSpaceCamera: summary?.fixedReferenceScreenSpaceCamera ?? null,
    drawPath: summary?.drawPath ?? 'none',
    tileCompositePath: summary?.tileCompositePath ?? 'baseline',
    tileCompositePrimitive: summary?.tileCompositePrimitive ?? 'point',
    inspectSource: summary?.inspectSource ?? 'auto',
    inspectJsonMode: summary?.inspectJsonMode ?? 'slim',
    webgpuBackendMode: summary?.webgpuBackendMode ?? null,
    webgpuAllowViewerCanvasPresentation:
      typeof summary?.webgpuAllowViewerCanvasPresentation === 'boolean'
        ? summary.webgpuAllowViewerCanvasPresentation
        : null,
    webgpuBackendViewerLoopHook:
      typeof summary?.webgpuBackendViewerLoopHook === 'boolean'
        ? summary.webgpuBackendViewerLoopHook
        : null,
    webgpuBackendImplementation: summary?.webgpuBackendImplementation ?? null,
    viewerRuntime: summary?.viewerRuntime ?? null,
    gpuFramePolicyOverride: summary?.gpuFramePolicyOverride ?? 'auto',
    gpuCandidateRuntime: summary?.gpuCandidateRuntime ?? 'off',
    gpuCandidateFallback: summary?.gpuCandidateFallback ?? null,
    gpuCandidateRequireCompare: typeof summary?.gpuCandidateRequireCompare === 'boolean'
      ? summary.gpuCandidateRequireCompare
      : null,
    gpuCandidateRequireShadowOk: typeof summary?.gpuCandidateRequireShadowOk === 'boolean'
      ? summary.gpuCandidateRequireShadowOk
      : null,
    gpuCandidateSubsetMode: summary?.gpuCandidateSubsetMode ?? null,
    gpuCandidateSubsetCount: Number.isFinite(summary?.gpuCandidateSubsetCount)
      ? Number(summary.gpuCandidateSubsetCount)
      : null,
    gpuCandidateFilterMode: summary?.gpuCandidateFilterMode ?? null,
    gpuCandidateSourceMode: summary?.gpuCandidateSourceMode ?? null,
    gpuCandidateRangeStart: Number.isFinite(summary?.gpuCandidateRangeStart)
      ? Number(summary.gpuCandidateRangeStart)
      : null,
    gpuCandidateRangeCount: Number.isFinite(summary?.gpuCandidateRangeCount)
      ? Number(summary.gpuCandidateRangeCount)
      : null,
    webgpuProductionResidentSelectionMode:
      summary?.webgpuProductionResidentSelectionMode ?? null,
    webgpuProductionResidentRangeStart:
      summary?.webgpuProductionResidentRangeStart ?? null,
    webgpuProductionResidentRangeCount:
      summary?.webgpuProductionResidentRangeCount ?? null,
    gpuCandidatePromotePolicy: summary?.gpuCandidatePromotePolicy ?? null,
    gpuCandidateReadbackMode: summary?.gpuCandidateReadbackMode ?? null,
    gpuCandidateCoverageCompare: typeof summary?.gpuCandidateCoverageCompare === 'boolean'
      ? summary.gpuCandidateCoverageCompare
      : null,
    gpuCandidateCoverageMaxMisses: Number.isFinite(summary?.gpuCandidateCoverageMaxMisses)
      ? Number(summary.gpuCandidateCoverageMaxMisses)
      : null,
    gpuCandidateCompare: typeof summary?.gpuCandidateCompare === 'boolean'
      ? summary.gpuCandidateCompare
      : null,
    gpuCandidateAllowReadbackInDraw: typeof summary?.gpuCandidateAllowReadbackInDraw === 'boolean'
      ? summary.gpuCandidateAllowReadbackInDraw
      : null,
    gpuCandidateDebugReadback: typeof summary?.gpuCandidateDebugReadback === 'boolean'
      ? summary.gpuCandidateDebugReadback
      : null,
    webgpuBackendMode: summary?.webgpuBackendMode ?? null,
    webgpuAllowViewerCanvasPresentation:
      typeof summary?.webgpuAllowViewerCanvasPresentation === 'boolean'
        ? summary.webgpuAllowViewerCanvasPresentation
        : null,
    webgpuBackendViewerLoopHook:
      typeof summary?.webgpuBackendViewerLoopHook === 'boolean'
        ? summary.webgpuBackendViewerLoopHook
        : null,
    time: Number.isFinite(summary?.time) ? Number(summary.time) : null,
    deterministicQueryString: summary?.deterministicQueryString ?? '',
    deterministicUrlSummary: summary?.deterministicUrlSummary ?? ''
  };
}

function buildRenderResultInspectionSummary(renderResult) {
  const executionSummary = renderResult?.executionSummary ?? null;
  const tileCompositeSummary = renderResult?.tileCompositePlan?.summary ?? null;
  const summary = {
    canvasSizeSummary: buildCanvasSizeSummary(),
    actualDrawPath:
      renderResult?.drawThroughputSummary?.actualDrawPath ??
      renderResult?.drawPathSummary?.actualPath ??
      'none',
    drawPathSummary: renderResult?.drawPathSummary ?? null,
    drawThroughputSummary: renderResult?.drawThroughputSummary ?? null,
    gpuFallbackSummary: renderResult?.gpuFallbackSummary ?? null,
    gpuCompatibilityBridgeSummary: renderResult?.gpuCompatibilityBridgeSummary ?? null,
    limitedDrawRuntimeSummary: renderResult?.limitedDrawRuntimeSummary ?? null,
    gpuCandidateRuntimeSummary: renderResult?.gpuCandidateRuntimeSummary ?? null,
    gpuCandidateRuntimeFallback: renderResult?.gpuCandidateRuntimeFallback ?? null,
    limitedDrawUsedForCandidateSource: !!renderResult?.limitedDrawRuntimeSummary?.limitedDrawUsedForCandidateSource,
    displayCandidateSource: renderResult?.limitedDrawRuntimeSummary?.displayCandidateSource ?? 'cpu-reference',
    executionSummary: executionSummary
      ? {
          requestedDrawPath: executionSummary.requestedDrawPath ?? 'none',
          actualDrawPath: executionSummary.actualDrawPath ?? 'none',
          drawPathFallbackReason: executionSummary.drawPathFallbackReason ?? 'none',
          compositingContract: executionSummary.compositingContract ?? 'none',
          tileCompositePath: executionSummary.tileCompositePath ?? 'none',
          tileCompositePrimitive: executionSummary.tileCompositePrimitive ?? 'none',
          tileCompositePrimitivePolicy: executionSummary.tileCompositePrimitivePolicy ?? 'none',
          tileCompositePrimitivePolicyReason: executionSummary.tileCompositePrimitivePolicyReason ?? 'none',
          tileCompositePrimitiveResolved: executionSummary.tileCompositePrimitiveResolved ?? 'none',
          tileCompositeRectContract: executionSummary.tileCompositeRectContract ?? 'none',
          tileCompositeAccumulationTargetFormat: executionSummary.tileCompositeAccumulationTargetFormat ?? 'none',
          tileCompositeAccumulationTargetType: executionSummary.tileCompositeAccumulationTargetType ?? 'none',
          tileCompositeAccumulationTargetPrecisionContract: executionSummary.tileCompositeAccumulationTargetPrecisionContract ?? 'none',
          tileCompositeAccumulationTargetFallbackReason: executionSummary.tileCompositeAccumulationTargetFallbackReason ?? 'none',
          tileCompositeResolveContract: executionSummary.tileCompositeResolveContract ?? 'none',
          tileBatchCount: executionSummary.tileBatchCount ?? 0,
          nonEmptyTileBatchCount: executionSummary.nonEmptyTileBatchCount ?? 0,
          totalTileDrawCount: executionSummary.totalTileDrawCount ?? 0,
          drawCallCount: executionSummary.drawCallCount ?? 0,
          uploadCount: executionSummary.uploadCount ?? 0,
          requestedTextureWidth: executionSummary.requestedTextureWidth ?? 0,
          requestedTextureHeight: executionSummary.requestedTextureHeight ?? 0,
          validatedTextureWidth: executionSummary.validatedTextureWidth ?? 0,
          validatedTextureHeight: executionSummary.validatedTextureHeight ?? 0,
          textureAllocationValid: !!executionSummary.textureAllocationValid,
          textureAllocationFailureReason: executionSummary.textureAllocationFailureReason ?? 'none',
          accumulationMaxItemsPerTile: executionSummary.accumulationMaxItemsPerTile ?? 0,
          accumulationTruncatedBatchCount: executionSummary.accumulationTruncatedBatchCount ?? 0,
          tileAccumulationTruncatedTileCount: executionSummary.tileAccumulationTruncatedTileCount ?? 0,
          tileAccumulationMaxObservedTileItems: executionSummary.tileAccumulationMaxObservedTileItems ?? 0,
          tileAccumulationTotalSkippedItems: executionSummary.tileAccumulationTotalSkippedItems ?? 0,
          tileAccumulationWorstTileId: executionSummary.tileAccumulationWorstTileId ?? -1,
          tileAccumulationWorstTileItemCount: executionSummary.tileAccumulationWorstTileItemCount ?? 0,
          tileAccumulationWorstTileSkippedCount: executionSummary.tileAccumulationWorstTileSkippedCount ?? 0,
          tileAccumulationEarlyOutEnabled: !!executionSummary.tileAccumulationEarlyOutEnabled,
          tileAccumulationEarlyOutThreshold: Number.isFinite(executionSummary.tileAccumulationEarlyOutThreshold)
            ? Number(executionSummary.tileAccumulationEarlyOutThreshold)
            : 0,
          tileAccumulationEarlyOutTriggeredTileCount: executionSummary.tileAccumulationEarlyOutTriggeredTileCount ?? 0,
          tileAccumulationEarlyOutTriggeredPixelEstimate: executionSummary.tileAccumulationEarlyOutTriggeredPixelEstimate ?? 0,
          tileAccumulationWorstEarlyOutTileId: executionSummary.tileAccumulationWorstEarlyOutTileId ?? -1,
          tileAccumulationWorstEarlyOutCount: executionSummary.tileAccumulationWorstEarlyOutCount ?? 0,
          tileAccumulationAverageVisitedItemsPerTile: Number.isFinite(executionSummary.tileAccumulationAverageVisitedItemsPerTile)
            ? Number(executionSummary.tileAccumulationAverageVisitedItemsPerTile)
            : 0,
          tileAccumulationMaxVisitedItemsPerTile: executionSummary.tileAccumulationMaxVisitedItemsPerTile ?? 0,
          tileAccumulationAverageVisitedItemsPerPixelEstimate: Number.isFinite(executionSummary.tileAccumulationAverageVisitedItemsPerPixelEstimate)
            ? Number(executionSummary.tileAccumulationAverageVisitedItemsPerPixelEstimate)
            : 0,
          tileAccumulationVisitedRatioSummary: executionSummary.tileAccumulationVisitedRatioSummary ?? null,
          tileAccumulationObservedTileSummaries: executionSummary.tileAccumulationObservedTileSummaries ?? [],
          tileAccumulationOrderingSummary: executionSummary.tileAccumulationOrderingSummary ?? null,
          tileAccumulationBatchBoundarySummary: executionSummary.tileAccumulationBatchBoundarySummary ?? null,
          tileAccumulationObservedOrderingMismatches: executionSummary.tileAccumulationObservedOrderingMismatches ?? [],
          tileAccumulationHeavyTileSummaries: executionSummary.tileAccumulationHeavyTileSummaries ?? [],
          tileAccumulationRepresentativeTileId: executionSummary.tileAccumulationRepresentativeTileId ?? -1,
          tileAccumulationRepresentativeTileItemCount: executionSummary.tileAccumulationRepresentativeTileItemCount ?? 0,
          tileAccumulationRepresentativeTileOrderPreview: executionSummary.tileAccumulationRepresentativeTileOrderPreview ?? null,
          tileAccumulationRepresentativeTileDepthPreview: executionSummary.tileAccumulationRepresentativeTileDepthPreview ?? null,
          tileAccumulationRepresentativeTileBatchSpan: executionSummary.tileAccumulationRepresentativeTileBatchSpan ?? 1,
          tileAccumulationRepresentativeTileSequenceConsistent: !!executionSummary.tileAccumulationRepresentativeTileSequenceConsistent,
          tileAccumulationContributionSummary: executionSummary.tileAccumulationContributionSummary ?? null,
          tileAccumulationRepresentativeSampleMode: executionSummary.tileAccumulationRepresentativeSampleMode ?? 'none',
          tileAccumulationRepresentativeSampleSelectionMode: executionSummary.tileAccumulationRepresentativeSampleSelectionMode ?? 'none',
          tileAccumulationRepresentativeSampleSelectionReason: executionSummary.tileAccumulationRepresentativeSampleSelectionReason ?? 'none',
          tileAccumulationRepresentativeSamplePixel: executionSummary.tileAccumulationRepresentativeSamplePixel ?? [0, 0],
          tileAccumulationRepresentativeSampleHasContribution: !!executionSummary.tileAccumulationRepresentativeSampleHasContribution,
          tileAccumulationRepresentativeSampleCandidateCount: executionSummary.tileAccumulationRepresentativeSampleCandidateCount ?? 0,
          tileAccumulationRepresentativeSampleEvaluatedCandidateCount: executionSummary.tileAccumulationRepresentativeSampleEvaluatedCandidateCount ?? 0,
          tileAccumulationRepresentativeSampleUsableItemSource: executionSummary.tileAccumulationRepresentativeSampleUsableItemSource ?? 'none',
          tileAccumulationRepresentativeSampleItemReadMode: executionSummary.tileAccumulationRepresentativeSampleItemReadMode ?? 'none',
          tileAccumulationRepresentativeSampleEvaluatedItemCount: executionSummary.tileAccumulationRepresentativeSampleEvaluatedItemCount ?? 0,
          tileAccumulationRepresentativeSampleContributionLog: executionSummary.tileAccumulationRepresentativeSampleContributionLog ?? [],
          tileAccumulationRepresentativeSampleFinalT: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleFinalT)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleFinalT)
            : 1,
          tileAccumulationRepresentativeSampleAccumColor: executionSummary.tileAccumulationRepresentativeSampleAccumColor ?? [0, 0, 0],
          tileAccumulationRepresentativeSampleResolvedColor: executionSummary.tileAccumulationRepresentativeSampleResolvedColor ?? [0, 0, 0],
          tileAccumulationRepresentativeSampleContributionCount: executionSummary.tileAccumulationRepresentativeSampleContributionCount ?? 0,
          tileAccumulationRepresentativeSampleAlphaSum: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleAlphaSum)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleAlphaSum)
            : 0,
          tileAccumulationRepresentativeSampleContributionSum: executionSummary.tileAccumulationRepresentativeSampleContributionSum ?? [0, 0, 0],
          tileAccumulationRepresentativeSampleLastContributedLocalOrder: executionSummary.tileAccumulationRepresentativeSampleLastContributedLocalOrder ?? -1,
          tileAccumulationRepresentativeSampleThresholdCrossingCount: executionSummary.tileAccumulationRepresentativeSampleThresholdCrossingCount ?? 0,
          tileAccumulationRepresentativeSampleThresholdSkippedCount: executionSummary.tileAccumulationRepresentativeSampleThresholdSkippedCount ?? 0,
          tileAccumulationRepresentativeSampleFirstThresholdSkipLocalOrder: executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipLocalOrder ?? -1,
          tileAccumulationRepresentativeSampleFirstThresholdSkipAlpha: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipAlpha)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipAlpha)
            : 0,
          tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceBefore: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceBefore)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceBefore)
            : 1,
          tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceAfter: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceAfter)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceAfter)
            : 1,
          tileAccumulationRepresentativeSampleThresholdSkipPreview: executionSummary.tileAccumulationRepresentativeSampleThresholdSkipPreview ?? [],
          tileAccumulationRepresentativeSampleThresholdSemantics: executionSummary.tileAccumulationRepresentativeSampleThresholdSemantics ?? null,
          tileAccumulationRepresentativeSampleFramebufferColor: executionSummary.tileAccumulationRepresentativeSampleFramebufferColor ?? [0, 0, 0],
          tileAccumulationRepresentativeSampleFramebufferReadbackValid: !!executionSummary.tileAccumulationRepresentativeSampleFramebufferReadbackValid,
          tileAccumulationRepresentativeSampleFramebufferReadbackReason: executionSummary.tileAccumulationRepresentativeSampleFramebufferReadbackReason ?? 'not-attempted',
          tileAccumulationRepresentativeSampleFramebufferReadbackPixel: executionSummary.tileAccumulationRepresentativeSampleFramebufferReadbackPixel ?? [0, 0],
          tileAccumulationRepresentativeSampleFramebufferReadbackGlPixel: executionSummary.tileAccumulationRepresentativeSampleFramebufferReadbackGlPixel ?? [0, 0],
          tileAccumulationRepresentativeSampleFramebufferReadbackRgba8: executionSummary.tileAccumulationRepresentativeSampleFramebufferReadbackRgba8 ?? [0, 0, 0, 0],
          tileAccumulationRepresentativeSampleResolvedColorDelta: executionSummary.tileAccumulationRepresentativeSampleResolvedColorDelta ?? [0, 0, 0],
          tileAccumulationRepresentativeSampleResolvedColorDeltaAbsMax: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleResolvedColorDeltaAbsMax)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleResolvedColorDeltaAbsMax)
            : 0,
          tileAccumulationRepresentativeSampleResolvedColorMatchesFramebuffer: !!executionSummary.tileAccumulationRepresentativeSampleResolvedColorMatchesFramebuffer,
          tileAccumulationRepresentativeSampleResolvedColorMatchTolerance: Number.isFinite(executionSummary.tileAccumulationRepresentativeSampleResolvedColorMatchTolerance)
            ? Number(executionSummary.tileAccumulationRepresentativeSampleResolvedColorMatchTolerance)
            : 0,
          tileAccumulationContractVersion: executionSummary.tileAccumulationContractVersion ?? 'none',
          tileAccumulationTruncationRatio: Number.isFinite(executionSummary.tileAccumulationTruncationRatio)
            ? Number(executionSummary.tileAccumulationTruncationRatio)
            : 0
        }
      : null,
    tileCompositeSummary: tileCompositeSummary
      ? {
          compositingContract: tileCompositeSummary.compositingContract ?? 'none',
          depthOrder: tileCompositeSummary.depthOrder ?? 'none',
          tileBatchCount: tileCompositeSummary.tileBatchCount ?? 0,
          nonEmptyTileBatchCount: tileCompositeSummary.nonEmptyTileBatchCount ?? 0,
          totalTileDrawCount: tileCompositeSummary.totalTileDrawCount ?? 0,
          maxTileDrawCount: tileCompositeSummary.maxTileDrawCount ?? 0,
          tileCompositeDuplicateRefs: tileCompositeSummary.tileCompositeDuplicateRefs ?? 0,
          tileCompositeOverlapFactor: tileCompositeSummary.tileCompositeOverlapFactor ?? 0
        }
      : null,
    packedSummary: renderResult?.packedSummary
      ? {
          path: renderResult.packedSummary.path ?? 'none',
          packedContract: renderResult.packedSummary.packedContract ?? 'none',
          transformPath: renderResult.packedSummary.transformPath ?? 'none',
          transformFallbackReason: renderResult.packedSummary.transformFallbackReason ?? 'none',
          transformFallbackContract: renderResult.packedSummary.transformFallbackContract ?? 'none',
          sourceItemCount: renderResult.packedSummary.sourceItemCount ?? 0,
          packedCount: renderResult.packedSummary.packedCount ?? 0,
          floatsPerItem: renderResult.packedSummary.floatsPerItem ?? 0
        }
      : null,
    gpuScreenSourceSummary: renderResult?.gpuScreenSourceInfo
      ? {
          sourceFallbackReason: renderResult.gpuScreenSourceInfo.sourceFallbackReason ?? 'none',
          sourceContract: renderResult.gpuScreenSourceInfo.sourceContract ?? 'none',
          sourceFallbackContract: renderResult.gpuScreenSourceInfo.sourceFallbackContract ?? 'none'
        }
      : null,
    gpuScreenExecutionSummary: renderResult?.gpuScreenExecutionSummary ?? null,
    webgpuBackendViewerLifecycleIntegrationBoundary:
      renderResult?.webgpuBackendViewerLifecycleIntegrationBoundary ?? null,
    webgpuBackendViewerLifecycleControlledExecution:
      renderResult?.webgpuBackendViewerLifecycleControlledExecution ?? null,
    webgpuBackendViewerFrameExecutor:
      renderResult?.webgpuBackendViewerFrameExecutor ?? null,
    productionResidentWorksetContract:
      renderResult?.productionResidentWorksetContract ?? null,
    webgpuProductionFrameDataPathContract:
      renderResult?.webgpuProductionFrameDataPathContract ?? null,
    tileAccumulationPayloadSummary: renderResult?.tileAccumulationPayloadSummary
      ? {
          payloadContract: renderResult.tileAccumulationPayloadSummary.payloadContract ?? 'none',
          batchCount: renderResult.tileAccumulationPayloadSummary.batchCount ?? 0,
          totalItemCount: renderResult.tileAccumulationPayloadSummary.totalItemCount ?? 0,
          maxBatchItemCount: renderResult.tileAccumulationPayloadSummary.maxBatchItemCount ?? 0,
          payloadFloatCount: renderResult.tileAccumulationPayloadSummary.payloadFloatCount ?? 0,
          payloadTextureWidth: renderResult.tileAccumulationPayloadSummary.payloadTextureWidth ?? 0,
          payloadTextureHeight: renderResult.tileAccumulationPayloadSummary.payloadTextureHeight ?? 0,
          payloadRowsPerColumn: renderResult.tileAccumulationPayloadSummary.payloadRowsPerColumn ?? 0,
          payloadColumnCount: renderResult.tileAccumulationPayloadSummary.payloadColumnCount ?? 0,
          payloadLayoutReason: renderResult.tileAccumulationPayloadSummary.payloadLayoutReason ?? 'none',
          payloadLayoutValid: !!renderResult.tileAccumulationPayloadSummary.payloadLayoutValid,
          payloadLayoutFailureReason: renderResult.tileAccumulationPayloadSummary.payloadLayoutFailureReason ?? 'none',
          maxTextureSize: renderResult.tileAccumulationPayloadSummary.maxTextureSize ?? 0
        }
      : null
  };
  const mappedProbeCollectionsSummary = buildMappedProbeCollectionsSummary(summary, summary.canvasSizeSummary);
  summary.mappedProbeCollectionsSummary = mappedProbeCollectionsSummary;
  summary.mappedProbeCollectionSummary = mappedProbeCollectionsSummary.collectionSummary ?? null;
  summary.screenshotProbeList = mappedProbeCollectionsSummary.screenshotProbeList;
  summary.mappedProbeList = mappedProbeCollectionsSummary.mappedProbeList;
  summary.mappedProbePatchSummary = mappedProbeCollectionsSummary.firstMappedProbePatchSummary;
  if (mappedProbeCollectionsSummary.firstMappedProbeSummary) {
    Object.assign(summary, mappedProbeCollectionsSummary.firstMappedProbeSummary);
  }
  summary.mappedProbeSummaryNote = 'top-level mappedProbe* fields reflect the first probe in mappedProbeList; use mappedProbeList for the full multi-probe comparison';
  return summary;
}

function buildEmptyPayloadSourceSummary(candidate) {
  const payloadArray = candidate?.screenSpace?.gpuPackedPayloads;
  return {
    screenSpacePresent: !!candidate?.screenSpace,
    inspectDataPresent: !!candidate?.inspectData,
    payloadArrayPresent: Array.isArray(payloadArray),
    payloadArrayLength: Array.isArray(payloadArray) ? payloadArray.length : 0,
    candidateCount: 0,
    usableCandidateCount: 0,
    glMatchCandidateCount: 0,
    textureCandidateCount: 0,
    distinctKinds: [],
    failureCounts: {
      noPayloadArray: Array.isArray(payloadArray) ? 0 : 1,
      noTexture: 0,
      noGl: 0,
      glMismatch: 0,
      unusable: 0
    }
  };
}

function buildInspectAttemptRecord(candidate, inspection = null) {
  const successful = !!inspection?.ok;
  return {
    requestedSource: candidate?.requestedSource ?? 'auto',
    source: candidate?.source ?? 'none',
    sourceReason: candidate?.reason ?? 'none',
    drawPath: candidate?.actualDrawPath ?? 'none',
    screenSpacePresent: !!candidate?.screenSpace,
    inspectDataPresent: !!candidate?.inspectData,
    ok: successful,
    failureReason: successful
      ? 'none'
      : (inspection?.failureReason ?? ((candidate?.screenSpace || candidate?.inspectData)
        ? 'inspect-not-attempted'
        : 'inspect-source-unavailable')),
    payloadCandidateCount: inspection?.payloadCandidateCount ?? 0,
    payloadSourceSummary: inspection?.payloadSourceSummary ?? buildEmptyPayloadSourceSummary(candidate)
  };
}

function buildActualDrawInspectCandidate(renderResult, actualDrawPath, requestedSource) {
  if (actualDrawPath === 'packed') {
    if (Array.isArray(renderResult?.tileCompositePlan?.batches) && renderResult.tileCompositePlan.batches.length > 0) {
      return {
        requestedSource,
        source: 'tile-composite-packed-batches',
        inspectMethod: 'tile-composite-packed-batches',
        inspectData: renderResult.tileCompositePlan,
        actualDrawPath,
        reason: 'actual-draw-uses-tile-composite-packed-batches'
      };
    }
    return {
      requestedSource,
      source: 'packed-screen-space',
      inspectMethod: 'gpu-packed-texture',
      screenSpace: renderResult?.packedScreenSpace ?? null,
      actualDrawPath,
      reason: 'actual-draw-uses-packed-screen-space'
    };
  }

  if (actualDrawPath === 'gpu-screen') {
    return {
      requestedSource,
      source: 'gpu-screen-source-space',
      inspectMethod: 'gpu-packed-texture',
      screenSpace: renderResult?.gpuScreenSourceInfo?.sourceSpace ?? null,
      actualDrawPath,
      reason: 'actual-draw-uses-gpu-screen-source-space'
    };
  }

  return {
    requestedSource,
    source: 'none',
    inspectMethod: 'unsupported',
    screenSpace: null,
    actualDrawPath,
    reason: `actual-draw-path-${actualDrawPath}-is-not-inspectable`
  };
}

function buildInspectableScreenSpaceCandidates(renderResult, requestedSource = 'auto') {
  const actualDrawPath =
    renderResult?.drawThroughputSummary?.actualDrawPath ??
    renderResult?.drawPathSummary?.actualPath ??
    'none';
  const packedCandidate = {
    requestedSource,
    source: 'packed-screen-space',
    screenSpace: renderResult?.packedScreenSpace ?? null,
    actualDrawPath
  };
  const gpuScreenFallbackCandidate = {
    requestedSource,
    source: actualDrawPath === 'gpu-screen'
      ? 'gpu-screen-source-space'
      : 'gpu-screen-source-space-fallback',
    screenSpace: renderResult?.gpuScreenSourceInfo?.sourceSpace ?? null,
    actualDrawPath
  };

  if (requestedSource === 'packed') {
    return [{
      ...packedCandidate,
      reason: actualDrawPath === 'packed'
        ? 'explicit-packed-source-matches-actual-draw'
        : 'explicit-packed-source'
    }];
  }

  if (requestedSource === 'gpu-screen-fallback') {
    return [{
      ...gpuScreenFallbackCandidate,
      reason: actualDrawPath === 'gpu-screen'
        ? 'explicit-gpu-screen-source-matches-actual-draw'
        : 'explicit-gpu-screen-fallback-source'
    }];
  }

  if (requestedSource === 'actual-draw') {
    return [buildActualDrawInspectCandidate(renderResult, actualDrawPath, requestedSource)];
  }

  if (actualDrawPath === 'gpu-screen') {
    return [
      {
        ...gpuScreenFallbackCandidate,
        reason: 'auto-prefers-actual-gpu-screen-source-space'
      },
      {
        ...packedCandidate,
        reason: 'auto-fallback-to-packed-screen-space'
      }
    ];
  }

  if (actualDrawPath === 'packed') {
    return [
      {
        ...packedCandidate,
        reason: 'auto-prefers-actual-packed-screen-space'
      },
      {
        ...gpuScreenFallbackCandidate,
        reason: 'auto-fallback-to-gpu-screen-source-space'
      }
    ];
  }

  return [
    {
      ...packedCandidate,
      reason: 'auto-packed-screen-space'
    },
    {
      ...gpuScreenFallbackCandidate,
      reason: 'auto-gpu-screen-source-space'
    }
  ];
}

function buildInspectResultBase({
  inspection,
  renderResult,
  attempts,
  requestedSource,
  outputMode,
  inspectedCandidate
}) {
  const deterministicState = buildDeterministicStateSummary();
  const renderResultSummary = buildRenderResultInspectionSummary(renderResult);
  const actualDrawPath = renderResultSummary.actualDrawPath ?? 'none';
  const executionSummary = renderResultSummary.executionSummary ?? null;
  const gpuFallbackSummary = renderResultSummary.gpuFallbackSummary ?? null;
  const gpuCompatibilityBridgeSummary = renderResultSummary.gpuCompatibilityBridgeSummary ?? null;
  const actualDrawCandidate = buildActualDrawInspectCandidate(renderResult, actualDrawPath, 'actual-draw');
  const actualDrawInspectSupported = actualDrawCandidate?.inspectMethod === 'tile-composite-packed-batches' ||
    actualDrawCandidate?.inspectMethod === 'gpu-packed-texture';
  const actualDrawAttempt = attempts.find((attempt) => attempt?.requestedSource === 'actual-draw') ?? null;
  const actualDrawInspectFailureReason = actualDrawInspectSupported
    ? (actualDrawAttempt?.failureReason ?? (inspection?.ok ? 'none' : inspection?.failureReason ?? 'none'))
    : (actualDrawCandidate?.reason ?? 'actual-draw-inspect-unsupported');
  const sharedRepresentativeProbe = buildSharedRepresentativeFramebufferProbe(renderResultSummary);
  const canvasSizeSummary = buildCanvasSizeSummary();
  const mappedProbeCollectionsSummary = renderResultSummary.mappedProbeCollectionsSummary ??
    buildMappedProbeCollectionsSummary(renderResultSummary, canvasSizeSummary);
  renderResultSummary.mappedProbeCollectionsSummary = mappedProbeCollectionsSummary;
  renderResultSummary.mappedProbeCollectionSummary = mappedProbeCollectionsSummary.collectionSummary ?? null;
  if (renderResultSummary.executionSummary) {
    renderResultSummary.executionSummary.mappedProbeCollectionSummary = mappedProbeCollectionsSummary.collectionSummary ?? null;
    renderResultSummary.executionSummary.screenshotProbeList = mappedProbeCollectionsSummary.screenshotProbeList;
    renderResultSummary.executionSummary.mappedProbeList = mappedProbeCollectionsSummary.mappedProbeList;
  }
  const firstMappedProbeSummary = mappedProbeCollectionsSummary.firstMappedProbeSummary ?? null;
  const firstMappedProbePatchSummary = mappedProbeCollectionsSummary.firstMappedProbePatchSummary ?? null;
  if (firstMappedProbeSummary) {
    Object.assign(renderResultSummary, firstMappedProbeSummary);
  }
  if (firstMappedProbePatchSummary) {
    renderResultSummary.mappedProbePatchSummary = firstMappedProbePatchSummary;
    Object.assign(renderResultSummary, firstMappedProbePatchSummary);
  }

  return {
    ok: !!inspection?.ok,
    failureReason: inspection?.failureReason ?? 'none',
    inspectSourceRequested: requestedSource,
    inspectJsonMode: outputMode,
    actualDrawPath,
    drawPath:
      inspection?.drawPath ??
      actualDrawPath,
    inspectedSourceSpace: inspectedCandidate?.source ?? 'none',
    inspectedSourceReason: inspectedCandidate?.reason ?? 'none',
    tileCompositePathRequested: getRequestedTileCompositePath(),
    tileCompositePathActual: executionSummary?.tileCompositePath ?? 'none',
    tileCompositePrimitiveRequested: getRequestedTileCompositePrimitive(),
    tileCompositePrimitiveActual: executionSummary?.tileCompositePrimitive ?? 'none',
    tileCompositePrimitivePolicy: executionSummary?.tileCompositePrimitivePolicy ?? 'none',
    tileCompositePrimitivePolicyReason: executionSummary?.tileCompositePrimitivePolicyReason ?? 'none',
    tileCompositePrimitiveResolved: executionSummary?.tileCompositePrimitiveResolved ?? 'none',
    tileCompositeRectContract: executionSummary?.tileCompositeRectContract ?? 'none',
    tileCompositeAccumulationTargetFormat: executionSummary?.tileCompositeAccumulationTargetFormat ?? 'none',
    tileCompositeAccumulationTargetType: executionSummary?.tileCompositeAccumulationTargetType ?? 'none',
    tileCompositeAccumulationTargetPrecisionContract: executionSummary?.tileCompositeAccumulationTargetPrecisionContract ?? 'none',
    tileCompositeAccumulationTargetFallbackReason: executionSummary?.tileCompositeAccumulationTargetFallbackReason ?? 'none',
    tileCompositeResolveContract: executionSummary?.tileCompositeResolveContract ?? 'none',
    tileCompositeContract:
      executionSummary?.compositingContract ??
      renderResultSummary.tileCompositeSummary?.compositingContract ??
      renderResult?.tileCompositePlan?.summary?.compositingContract ??
      'none',
    actualDrawInspectSupported,
    actualDrawInspectDataSource: actualDrawCandidate?.source ?? 'none',
    actualDrawInspectFailureReason,
    gpuFallbackActive: !!gpuFallbackSummary?.active,
    gpuCompatibilityBridgeActive: !!gpuCompatibilityBridgeSummary?.active,
    drawPathSummary: renderResultSummary.drawPathSummary,
    drawThroughputSummary: renderResultSummary.drawThroughputSummary,
    canvasSizeSummary,
    mappedProbeCollectionsSummary,
    mappedProbeCollectionSummary: mappedProbeCollectionsSummary.collectionSummary ?? null,
    screenshotProbeList: mappedProbeCollectionsSummary.screenshotProbeList,
    mappedProbeList: mappedProbeCollectionsSummary.mappedProbeList,
    ...firstMappedProbeSummary,
    ...firstMappedProbePatchSummary,
    deterministicState: buildSlimDeterministicStateSummary(deterministicState),
    attemptedSources: attempts,
    ...sharedRepresentativeProbe,
    lastRenderResultSummary: renderResultSummary
  };
}

function buildSlimInspectResult({
  inspection,
  renderResult,
  attempts,
  requestedSource,
  outputMode,
  inspectedCandidate
}) {
  const base = buildInspectResultBase({
    inspection,
    renderResult,
    attempts,
    requestedSource,
    outputMode,
    inspectedCandidate
  });

  if (!inspection?.ok) {
    return base;
  }

  const executionSummary = base?.lastRenderResultSummary?.executionSummary ?? null;
  const accumulationMaxItems = Number.isFinite(executionSummary?.accumulationMaxItemsPerTile)
    ? Math.max(0, executionSummary.accumulationMaxItemsPerTile | 0)
    : 0;
  const targetTileSplatCount = Number.isFinite(inspection.tileCompositeTileSplatCount)
    ? Math.max(0, inspection.tileCompositeTileSplatCount | 0)
    : 0;
  const targetLocalOrder = Number.isFinite(inspection.tileCompositeLocalOrder)
    ? Math.max(0, inspection.tileCompositeLocalOrder | 0)
    : 0;
  const centerSampleContext = inspection?.sampleContexts?.center ?? null;
  const targetVisitedItems = Number.isFinite(centerSampleContext?.accumulationVisitedItems)
    ? Math.max(0, centerSampleContext.accumulationVisitedItems | 0)
    : (accumulationMaxItems > 0 ? Math.min(targetTileSplatCount, accumulationMaxItems) : 0);
  const targetSkippedItems = Math.max(0, targetTileSplatCount - targetVisitedItems);
  const targetTileTruncated = targetSkippedItems > 0;
  const targetIncludedInLoopWindow = typeof centerSampleContext?.accumulationTargetReached === 'boolean'
    ? !!centerSampleContext.accumulationTargetReached
    : targetLocalOrder < targetVisitedItems;
  const targetSkippedNearerCount = Number.isFinite(centerSampleContext?.accumulationTargetSkippedByEarlyOutCount)
    ? Math.max(0, centerSampleContext.accumulationTargetSkippedByEarlyOutCount | 0)
    : (targetIncludedInLoopWindow ? 0 : Math.max(0, targetLocalOrder + 1 - targetVisitedItems));

  return {
    ...base,
    requestedIndex: inspection.requestedIndex,
    payloadIndex: inspection.payloadIndex,
    localIndex: inspection.localIndex,
    payloadKind: inspection.payloadKind,
    payloadCount: inspection.payloadCount,
    payloadWidth: inspection.payloadWidth,
    payloadHeight: inspection.payloadHeight,
    rowsPerColumn: inspection.rowsPerColumn,
    columnCount: inspection.columnCount,
    tileCompositeBatchIndex: inspection.tileCompositeBatchIndex,
    tileCompositeTileId: inspection.tileCompositeTileId,
    tileCompositeSourceVisibleIndex: inspection.tileCompositeSourceVisibleIndex,
    tileCompositeSourceSplatIndex: inspection.tileCompositeSourceSplatIndex,
    tileCompositeLocalOrder: inspection.tileCompositeLocalOrder,
    tileCompositeTileSplatCount: inspection.tileCompositeTileSplatCount,
    tileCompositeNearerNeighborCount: inspection.tileCompositeNearerNeighborCount,
    tileCompositeFartherNeighborCount: inspection.tileCompositeFartherNeighborCount,
    tileCompositeOverlappingNeighborCount: inspection.tileCompositeOverlappingNeighborCount,
    tileCompositeOverlappingNearerNeighborCount: inspection.tileCompositeOverlappingNearerNeighborCount,
    tileCompositeOverlappingFartherNeighborCount: inspection.tileCompositeOverlappingFartherNeighborCount,
    overlappingNearerAlphaSum: inspection.overlappingNearerAlphaSum,
    overlappingFartherAlphaSum: inspection.overlappingFartherAlphaSum,
    overlappingNearerCountAboveThreshold: inspection.overlappingNearerCountAboveThreshold,
    overlappingFartherCountAboveThreshold: inspection.overlappingFartherCountAboveThreshold,
    overlappingNearerRectOverlapAreaSum: inspection.overlappingNearerRectOverlapAreaSum,
    overlappingFartherRectOverlapAreaSum: inspection.overlappingFartherRectOverlapAreaSum,
    overlappingNearerRectOverlapRatioToTargetSum: inspection.overlappingNearerRectOverlapRatioToTargetSum,
    overlappingFartherRectOverlapRatioToTargetSum: inspection.overlappingFartherRectOverlapRatioToTargetSum,
    overlappingNearerDepthSpread: inspection.overlappingNearerDepthSpread,
    overlappingFartherDepthSpread: inspection.overlappingFartherDepthSpread,
    estimatedNearerTransmittanceAtCenter: inspection.estimatedNearerTransmittanceAtCenter,
    estimatedNearerAlphaCompositeAtCenter: inspection.estimatedNearerAlphaCompositeAtCenter,
    centerSamplePixelIndexPx: inspection.centerSamplePixelIndexPx,
    centerSampleCoordinateSpace: inspection.centerSampleCoordinateSpace,
    centerSampleAlignmentOk: inspection.centerSampleAlignmentOk,
    targetCenterPixelIndexPx: inspection.targetCenterPixelIndexPx,
    targetCenterPixelIndexSpace: inspection.targetCenterPixelIndexSpace,
    targetCenterPixelAlignmentReason: inspection.targetCenterPixelAlignmentReason,
    centerSampleNearerAlphaSum: inspection.centerSampleNearerAlphaSum,
    centerSampleFartherAlphaSum: inspection.centerSampleFartherAlphaSum,
    centerSampleOverlappingNearerAlphaSum: inspection.centerSampleNearerAlphaSum,
    centerSampleOverlappingFartherAlphaSum: inspection.centerSampleFartherAlphaSum,
    centerSampleNearerContributorCount: inspection.centerSampleNearerContributorCount,
    centerSampleFartherContributorCount: inspection.centerSampleFartherContributorCount,
    nearerContributorsAtCenterTopK: inspection.nearerContributorsAtCenterTopK,
    fartherContributorsAtCenterTopK: inspection.fartherContributorsAtCenterTopK,
    sampleContexts: inspection.sampleContexts,
    overlappingNearerTopKSummary: inspection.overlappingNearerTopKSummary,
    overlappingFartherTopKSummary: inspection.overlappingFartherTopKSummary,
    tileCompositeLocalOrderFraction: inspection.tileCompositeLocalOrderFraction,
    tileCompositeOrderBucket: inspection.tileCompositeOrderBucket,
    tileCompositeOverlapContext: inspection.tileCompositeOverlapContext,
    tileCompositeDepthOrderSummary: inspection.tileCompositeDepthOrderSummary,
    tileCompositeTileSummary: inspection.tileCompositeTileSummary,
    tileAccumulationMaxItems: accumulationMaxItems,
    tileAccumulationTruncatedTileCount: executionSummary?.tileAccumulationTruncatedTileCount ?? 0,
    tileAccumulationMaxObservedTileItems: executionSummary?.tileAccumulationMaxObservedTileItems ?? 0,
    tileAccumulationTotalSkippedItems: executionSummary?.tileAccumulationTotalSkippedItems ?? 0,
    tileAccumulationWorstTileId: executionSummary?.tileAccumulationWorstTileId ?? -1,
    tileAccumulationWorstTileItemCount: executionSummary?.tileAccumulationWorstTileItemCount ?? 0,
    tileAccumulationWorstTileSkippedCount: executionSummary?.tileAccumulationWorstTileSkippedCount ?? 0,
    tileAccumulationEarlyOutEnabled: !!executionSummary?.tileAccumulationEarlyOutEnabled,
    tileAccumulationEarlyOutThreshold: executionSummary?.tileAccumulationEarlyOutThreshold ?? 0,
    tileAccumulationEarlyOutTriggeredTileCount: executionSummary?.tileAccumulationEarlyOutTriggeredTileCount ?? 0,
    tileAccumulationEarlyOutTriggeredPixelEstimate: executionSummary?.tileAccumulationEarlyOutTriggeredPixelEstimate ?? 0,
    tileAccumulationWorstEarlyOutTileId: executionSummary?.tileAccumulationWorstEarlyOutTileId ?? -1,
    tileAccumulationWorstEarlyOutCount: executionSummary?.tileAccumulationWorstEarlyOutCount ?? 0,
    tileAccumulationAverageVisitedItemsPerTile: executionSummary?.tileAccumulationAverageVisitedItemsPerTile ?? 0,
    tileAccumulationMaxVisitedItemsPerTile: executionSummary?.tileAccumulationMaxVisitedItemsPerTile ?? 0,
    tileAccumulationAverageVisitedItemsPerPixelEstimate: executionSummary?.tileAccumulationAverageVisitedItemsPerPixelEstimate ?? 0,
    tileAccumulationVisitedRatioSummary: executionSummary?.tileAccumulationVisitedRatioSummary ?? null,
    tileAccumulationObservedTileSummaries: executionSummary?.tileAccumulationObservedTileSummaries ?? [],
    tileAccumulationOrderingSummary: executionSummary?.tileAccumulationOrderingSummary ?? null,
    tileAccumulationBatchBoundarySummary: executionSummary?.tileAccumulationBatchBoundarySummary ?? null,
    tileAccumulationObservedOrderingMismatches: executionSummary?.tileAccumulationObservedOrderingMismatches ?? [],
    tileAccumulationHeavyTileSummaries: executionSummary?.tileAccumulationHeavyTileSummaries ?? [],
    tileAccumulationRepresentativeTileId: executionSummary?.tileAccumulationRepresentativeTileId ?? -1,
    tileAccumulationRepresentativeTileItemCount: executionSummary?.tileAccumulationRepresentativeTileItemCount ?? 0,
    tileAccumulationRepresentativeTileOrderPreview: executionSummary?.tileAccumulationRepresentativeTileOrderPreview ?? null,
    tileAccumulationRepresentativeTileDepthPreview: executionSummary?.tileAccumulationRepresentativeTileDepthPreview ?? null,
    tileAccumulationRepresentativeTileBatchSpan: executionSummary?.tileAccumulationRepresentativeTileBatchSpan ?? 1,
    tileAccumulationRepresentativeTileSequenceConsistent: !!executionSummary?.tileAccumulationRepresentativeTileSequenceConsistent,
    tileAccumulationContributionSummary: executionSummary?.tileAccumulationContributionSummary ?? null,
    tileAccumulationRepresentativeSampleMode: executionSummary?.tileAccumulationRepresentativeSampleMode ?? 'none',
    tileAccumulationRepresentativeSampleSelectionMode: executionSummary?.tileAccumulationRepresentativeSampleSelectionMode ?? 'none',
    tileAccumulationRepresentativeSampleSelectionReason: executionSummary?.tileAccumulationRepresentativeSampleSelectionReason ?? 'none',
    tileAccumulationRepresentativeSamplePixel: executionSummary?.tileAccumulationRepresentativeSamplePixel ?? [0, 0],
    tileAccumulationRepresentativeSampleHasContribution: !!executionSummary?.tileAccumulationRepresentativeSampleHasContribution,
    tileAccumulationRepresentativeSampleCandidateCount: executionSummary?.tileAccumulationRepresentativeSampleCandidateCount ?? 0,
    tileAccumulationRepresentativeSampleEvaluatedCandidateCount: executionSummary?.tileAccumulationRepresentativeSampleEvaluatedCandidateCount ?? 0,
    tileAccumulationRepresentativeSampleUsableItemSource: executionSummary?.tileAccumulationRepresentativeSampleUsableItemSource ?? 'none',
    tileAccumulationRepresentativeSampleItemReadMode: executionSummary?.tileAccumulationRepresentativeSampleItemReadMode ?? 'none',
    tileAccumulationRepresentativeSampleEvaluatedItemCount: executionSummary?.tileAccumulationRepresentativeSampleEvaluatedItemCount ?? 0,
    tileAccumulationRepresentativeSampleContributionLog: executionSummary?.tileAccumulationRepresentativeSampleContributionLog ?? [],
    tileAccumulationRepresentativeSampleFinalT: executionSummary?.tileAccumulationRepresentativeSampleFinalT ?? 1,
    tileAccumulationRepresentativeSampleAccumColor: executionSummary?.tileAccumulationRepresentativeSampleAccumColor ?? [0, 0, 0],
    tileAccumulationRepresentativeSampleResolvedColor: executionSummary?.tileAccumulationRepresentativeSampleResolvedColor ?? [0, 0, 0],
    tileAccumulationRepresentativeSampleContributionCount: executionSummary?.tileAccumulationRepresentativeSampleContributionCount ?? 0,
    tileAccumulationRepresentativeSampleAlphaSum: executionSummary?.tileAccumulationRepresentativeSampleAlphaSum ?? 0,
    tileAccumulationRepresentativeSampleContributionSum: executionSummary?.tileAccumulationRepresentativeSampleContributionSum ?? [0, 0, 0],
    tileAccumulationRepresentativeSampleLastContributedLocalOrder: executionSummary?.tileAccumulationRepresentativeSampleLastContributedLocalOrder ?? -1,
    tileAccumulationRepresentativeSampleThresholdCrossingCount: executionSummary?.tileAccumulationRepresentativeSampleThresholdCrossingCount ?? 0,
    tileAccumulationRepresentativeSampleThresholdSkippedCount: executionSummary?.tileAccumulationRepresentativeSampleThresholdSkippedCount ?? 0,
    tileAccumulationRepresentativeSampleFirstThresholdSkipLocalOrder: executionSummary?.tileAccumulationRepresentativeSampleFirstThresholdSkipLocalOrder ?? -1,
    tileAccumulationRepresentativeSampleFirstThresholdSkipAlpha: executionSummary?.tileAccumulationRepresentativeSampleFirstThresholdSkipAlpha ?? 0,
    tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceBefore: executionSummary?.tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceBefore ?? 1,
    tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceAfter: executionSummary?.tileAccumulationRepresentativeSampleFirstThresholdSkipTransmittanceAfter ?? 1,
    tileAccumulationRepresentativeSampleThresholdSkipPreview: executionSummary?.tileAccumulationRepresentativeSampleThresholdSkipPreview ?? [],
    tileAccumulationRepresentativeSampleThresholdSemantics: executionSummary?.tileAccumulationRepresentativeSampleThresholdSemantics ?? null,
    tileAccumulationRepresentativeSampleFramebufferColor: executionSummary?.tileAccumulationRepresentativeSampleFramebufferColor ?? [0, 0, 0],
    tileAccumulationRepresentativeSampleFramebufferReadbackValid: !!executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackValid,
    tileAccumulationRepresentativeSampleFramebufferReadbackReason: executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackReason ?? 'not-attempted',
    tileAccumulationRepresentativeSampleFramebufferReadbackPixel: executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackPixel ?? [0, 0],
    tileAccumulationRepresentativeSampleFramebufferReadbackGlPixel: executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackGlPixel ?? [0, 0],
    tileAccumulationRepresentativeSampleFramebufferReadbackRgba8: executionSummary?.tileAccumulationRepresentativeSampleFramebufferReadbackRgba8 ?? [0, 0, 0, 0],
    tileAccumulationRepresentativeSampleResolvedColorDelta: executionSummary?.tileAccumulationRepresentativeSampleResolvedColorDelta ?? [0, 0, 0],
    tileAccumulationRepresentativeSampleResolvedColorDeltaAbsMax: executionSummary?.tileAccumulationRepresentativeSampleResolvedColorDeltaAbsMax ?? 0,
    tileAccumulationRepresentativeSampleResolvedColorMatchesFramebuffer: !!executionSummary?.tileAccumulationRepresentativeSampleResolvedColorMatchesFramebuffer,
    tileAccumulationRepresentativeSampleResolvedColorMatchTolerance: executionSummary?.tileAccumulationRepresentativeSampleResolvedColorMatchTolerance ?? 0,
    tileAccumulationContractVersion: executionSummary?.tileAccumulationContractVersion ?? 'none',
    tileAccumulationTruncationRatio: executionSummary?.tileAccumulationTruncationRatio ?? 0,
    tileAccumulationTargetTileTruncated: targetTileTruncated,
    tileAccumulationTargetTileVisitedItems: targetVisitedItems,
    tileAccumulationTargetTileSkippedItems: targetSkippedItems,
    tileAccumulationTargetIncludedInLoopWindow: targetIncludedInLoopWindow,
    tileAccumulationTargetSkippedNearerCount: targetSkippedNearerCount,
    tileAccumulationTargetTileEarlyOutTriggered: !!centerSampleContext?.accumulationEarlyOutTriggered,
    tileAccumulationTargetTileEarlyOutAtItem: centerSampleContext?.accumulationEarlyOutAtItem ?? -1,
    tileAccumulationTargetTileEarlyOutAtTransmittance: centerSampleContext?.accumulationEarlyOutAtTransmittance ?? 1,
    tileAccumulationTargetTileEarlyOutBeforeTarget: !!centerSampleContext?.accumulationEarlyOutBeforeTarget,
    tileAccumulationTargetTileContributingItems: centerSampleContext?.accumulationContributingItems ?? 0,
    tileCompositeTargetTileHeavy: !!inspection.tileCompositeTargetTileHeavy,
    tileCompositeTargetTileBatchSpan: inspection.tileCompositeTargetTileBatchSpan ?? 1,
    tileCompositeTargetSequenceConsistent: !!inspection.tileCompositeTargetSequenceConsistent,
    tileCompositeTargetOrderingMismatchCount: inspection.tileCompositeTargetOrderingMismatchCount ?? 0,
    tileCompositeTargetOrderingFirstMismatch: inspection.tileCompositeTargetOrderingFirstMismatch ?? null,
    tileCompositeTargetSequencePreview: inspection.tileCompositeTargetSequencePreview ?? [],
    textureColumnIndex: inspection.textureColumnIndex,
    textureRowIndex: inspection.textureRowIndex,
    textureXBase: inspection.textureXBase,
    centerPx: inspection.centerPx,
    depth: inspection.depth,
    payloadRadius: inspection.payloadRadius,
    colorAlpha: inspection.colorAlpha,
    conic: inspection.conic,
    unclampedPointSize: inspection.unclampedPointSize,
    clampedPointSize: inspection.clampedPointSize,
    clampApplied: inspection.clampApplied,
    rasterRectMinPx: inspection.rasterRectMinPx,
    rasterRectMaxPxExclusive: inspection.rasterRectMaxPxExclusive,
    rasterWidthPx: inspection.rasterWidthPx,
    rasterHeightPx: inspection.rasterHeightPx,
    rasterPixelArea: inspection.rasterPixelArea,
    rasterCoverageOvershootEstimate: inspection.rasterCoverageOvershootEstimate,
    rasterCoverageOvershootRatio: inspection.rasterCoverageOvershootRatio,
    fragmentSamples: inspection.fragmentSamples
  };
}

function buildFullInspectResult({
  inspection,
  renderResult,
  attempts,
  requestedSource,
  outputMode,
  inspectedCandidate
}) {
  const base = buildInspectResultBase({
    inspection,
    renderResult,
    attempts,
    requestedSource,
    outputMode,
    inspectedCandidate
  });

  return {
    ...inspection,
    ...base,
    debugText: refreshLatestDebugText(),
    lastRenderResult: renderResult
  };
}

function convertDatasetTransformMatrixToViewerPose(rawMatrix, convention = 'nerf-blender-c2w') {
  if (!Array.isArray(rawMatrix) || rawMatrix.length !== 4) return null;
  const c2w = rawMatrix.map((row) => (Array.isArray(row) ? row.slice(0, 4).map(Number) : []));
  if (c2w.some((row) => row.length !== 4 || row.some((value) => !Number.isFinite(value)))) {
    return null;
  }

  if (convention === 'nerf-blender-c2w') {
    for (let row = 0; row < 3; row++) {
      c2w[row][1] *= -1;
      c2w[row][2] *= -1;
    }
  }

  const position = [c2w[0][3], c2w[1][3], c2w[2][3]];
  const forward = [c2w[0][2], c2w[1][2], c2w[2][2]];
  const up = [c2w[0][1], c2w[1][1], c2w[2][1]];
  const targetDistance = 10.0;
  const target = [
    position[0] + forward[0] * targetDistance,
    position[1] + forward[1] * targetDistance,
    position[2] + forward[2] * targetDistance
  ];

  return {
    position,
    target,
    up,
    forward,
    targetDistance,
    convertedMatrix: c2w
  };
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function length3(v) {
  return Math.hypot(v[0], v[1], v[2]);
}

function normalize3(v) {
  const len = length3(v);
  return len > 1e-8 ? [v[0] / len, v[1] / len, v[2] / len] : null;
}

function projectOntoViewPlane(axis, forward) {
  const d = dot3(axis, forward);
  return normalize3([
    axis[0] - forward[0] * d,
    axis[1] - forward[1] * d,
    axis[2] - forward[2] * d
  ]);
}

function buildInteractiveCameraPoseFromReferencePose(referencePose, orientationPolicy = 'roll-free-reference-screen-up') {
  if (!referencePose || !Array.isArray(referencePose.forward) || !Array.isArray(referencePose.up)) {
    return null;
  }
  if (orientationPolicy !== 'roll-free-reference-screen-up') {
    return referencePose;
  }

  const forward = normalize3(referencePose.forward);
  const referenceScreenUp = normalize3(referencePose.up);
  if (!forward || !referenceScreenUp) return referencePose;

  const candidateAxes = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1]
  ];
  let best = null;
  for (const axis of candidateAxes) {
    const projected = projectOntoViewPlane(axis, forward);
    if (!projected) continue;
    const alignment = dot3(projected, referenceScreenUp);
    if (!best || alignment > best.alignment) {
      best = { axis, projected, alignment };
    }
  }
  if (!best) return referencePose;

  return {
    ...referencePose,
    up: [...best.axis],
    referenceUp: [...referencePose.up],
    orientationPolicy,
    screenAxisMapping: {
      source: 'reference-camera-pose',
      selectedWorldUpAxis: [...best.axis],
      projectedScreenUp: [...best.projected],
      referenceScreenUp: [...referenceScreenUp],
      alignment: best.alignment
    }
  };
}

function applyDeterministicDatasetCameraPose() {
  if (!raw) return false;
  const referencePose = convertDatasetTransformMatrixToViewerPose(
    deterministicQueryState.datasetTransformMatrix,
    deterministicQueryState.datasetCameraConvention ?? 'nerf-blender-c2w'
  );
  const useInteractiveReferenceContract =
    deterministicQueryState.cameraControlContract === 'interactive-from-reference' &&
    deterministicQueryState.datasetViewMatrixMode !== 'cuda-aligned';
  const convertedPose = useInteractiveReferenceContract
    ? buildInteractiveCameraPoseFromReferencePose(
        referencePose,
        deterministicQueryState.cameraOrientationPolicy ?? 'roll-free-reference-screen-up'
      )
    : referencePose;
  const position = Array.isArray(convertedPose?.position)
    ? convertedPose.position
    : deterministicQueryState.datasetCameraPosition;
  const target = Array.isArray(convertedPose?.target)
    ? convertedPose.target
    : deterministicQueryState.datasetCameraTarget;
  if (!Array.isArray(position) || position.length < 3 || !Array.isArray(target) || target.length < 3) {
    return false;
  }

  camera.position.set(Number(position[0]), Number(position[1]), Number(position[2]));
  controls.target.set(Number(target[0]), Number(target[1]), Number(target[2]));

  const up = Array.isArray(convertedPose?.up)
    ? convertedPose.up
    : deterministicQueryState.datasetCameraUp;
  if (Array.isArray(up) && up.length >= 3) {
    camera.up.set(Number(up[0]), Number(up[1]), Number(up[2]));
  } else {
    camera.up.set(0, 1, 0);
  }

  const fovYRadians = Number.isFinite(deterministicQueryState.datasetCameraFoVyRad)
    ? Number(deterministicQueryState.datasetCameraFoVyRad)
    : Number(deterministicQueryState.datasetCameraFoVy);
  if (Number.isFinite(fovYRadians) && fovYRadians > 0) {
    camera.fov = fovYRadians * 180 / Math.PI;
  }

  camera.lookAt(Number(target[0]), Number(target[1]), Number(target[2]));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  controls.update();
  appliedCameraPresetName = deterministicQueryState.datasetCameraLabel ?? deterministicQueryState.datasetImageName ?? 'dataset-camera';
  return true;
}

function applyDeterministicCameraPreset() {
  if (!raw) return false;

  if (applyDeterministicDatasetCameraPose()) {
    return true;
  }

  const preset = deterministicQueryState.cameraPreset;
  if (!preset || preset.name === 'fit') {
    fitCameraToRaw(raw, controls, camera);
    appliedCameraPresetName = preset?.name ?? 'none';
    return !!preset;
  }

  const applied = applyViewerCameraPresetState(camera, controls, preset);
  if (!applied) {
    fitCameraToRaw(raw, controls, camera);
    appliedCameraPresetName = 'fit';
    return false;
  }

  appliedCameraPresetName = preset.name;
  return true;
}

function applyDeterministicUiState() {
  const appliedState = applyViewerQueryStateToUi(ui, deterministicQueryState);
  if (deterministicQueryState.active) {
    updateDrawPathNoteFromState(appliedState);
  }
  updateDeterministicStateNote();
  return appliedState;
}

function sanitizeSnapshotFileName(name) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  const baseName = trimmed || `gpu-step70-${appliedCameraPresetName || 'view'}`;
  return sanitizePngFileName(baseName);
}

async function captureBlobFromCanvas(sourceCanvas, fileName, download) {
  return await captureCanvasPngBlob(sourceCanvas, fileName, download);
}

function isWebGpuExclusiveViewerLifecycleRequested(options = {}) {
  const requestedBackendMode =
    options.webgpuBackendMode ??
    deterministicQueryState.webgpuBackendMode ??
    'webgl2-fallback';
  const allowViewerCanvasPresentation =
    options.webgpuAllowViewerCanvasPresentation === true ||
    deterministicQueryState.webgpuAllowViewerCanvasPresentation === true;
  return shouldUseWebGpuExclusiveFrameLifecycle({
    requestedBackendMode,
    allowViewerCanvasPresentation
  });
}

function shouldKeepWebGpuTileCompositorViewerLoopAlive() {
  return shouldUseWebGpuExclusiveFrameLifecycle({
    requestedBackendMode:
      deterministicQueryState.webgpuBackendMode ?? 'webgl2-fallback',
    allowViewerCanvasPresentation:
      deterministicQueryState.webgpuAllowViewerCanvasPresentation === true
  }) &&
    deterministicQueryState.webgpuBackendViewerLoopHook === true &&
    deterministicQueryState.webgpuBackendImplementation ===
      WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION;
}

function getNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function classifyTileCompositorHeartbeatFinalPresentSource(heartbeat) {
  if (heartbeat?.presentationHeartbeatReady === true) {
    return 'tile-compositor-heartbeat-present';
  }
  if (heartbeat?.canvasClearBetweenCompositorFramesDetected === true) {
    return 'canvas-clear';
  }
  if (heartbeat?.reason === 'last-valid-compositor-output-unavailable') {
    return 'no-op';
  }
  return 'unknown';
}

async function runTileCompositorHeartbeatPresentationFrame({
  viewerCanvasState,
  animationFrameIndex = 0,
  waitForRaf = true
} = {}) {
  if (waitForRaf) {
    await waitForAnimationFrameBoundary();
  }
  const heartbeat = await presentCachedWebGpuTileCompositorOutputHeartbeat({
    viewerCanvasState,
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
    frameCount: 1
  });
  const finalPresentSource =
    classifyTileCompositorHeartbeatFinalPresentSource(heartbeat);
  const timestamp = getNowMs();
  return {
    heartbeat,
    finalPresentRecord: {
      rafIndex: animationFrameIndex,
      timestamp,
      finalPresentSource,
      finalPresentSourceDetail:
        heartbeat?.reason ??
        heartbeat?.presentationSource ??
        heartbeat?.currentTextureSource ??
        null,
      presentedByTileCompositorUpdate: false,
      presentedByTileCompositorHeartbeat:
        finalPresentSource === 'tile-compositor-heartbeat-present',
      presentedByNormalBackend: false,
      presentedByWebgl2Fallback: false,
      presentedByDebugClear: false,
      presentedByCanvasClear: finalPresentSource === 'canvas-clear',
      presentedByNoOp: finalPresentSource === 'no-op',
      presentedByUnknown: finalPresentSource === 'unknown',
      currentTextureSource: heartbeat?.currentTextureSource ?? null,
      nonzeroPixelRatio: heartbeat?.presentationNonzeroPixelRatioMin ?? 0,
      frameHash:
        Array.isArray(heartbeat?.presentationFrameSamples) &&
        heartbeat.presentationFrameSamples.length > 0
          ? heartbeat.presentationFrameSamples[0]?.frameHash ?? null
          : null,
      deviceConsistent: heartbeat?.webgpuDeviceConsistencyReady === true,
      contextConfiguredThisFrame:
        heartbeat?.currentTextureContextReconfigured === true,
      presentationSubmitted:
        heartbeat?.compositorCurrentTextureRenderPassSubmitted === true,
      queueSubmitFailureDetected:
        heartbeat?.queueSubmitFailureDetected === true
    }
  };
}

function buildTileCompositorUpdatePresentTraceRecord({
  frameImplementationContract,
  frameIndex = 0
} = {}) {
  const usesCompositorOutput =
    frameImplementationContract?.currentTextureUsesWebGpuTileCompositorOutput === true;
  const readbackMatches =
    frameImplementationContract?.currentTextureReadbackMatchesCompositorOutput === true;
  const finalPresentSource = usesCompositorOutput
    ? 'tile-compositor-update-present'
    : 'unknown';
  return {
    heartbeat: {
      presentationHeartbeatReady: usesCompositorOutput,
      currentTextureUsesWebGpuTileCompositorOutput: usesCompositorOutput,
      compositorCurrentTextureReadbackNonZero: readbackMatches,
      presentationSampleFrameCount: usesCompositorOutput ? 1 : 0,
      presentationNonBlankFrameCount: usesCompositorOutput && readbackMatches ? 1 : 0,
      presentationBlankFrameCount: usesCompositorOutput && readbackMatches ? 0 : 1,
      presentationAllSampledFramesNonBlank: usesCompositorOutput && readbackMatches,
      compositorOutputPresentedEverySampledFrame: usesCompositorOutput,
      presentationHeartbeatFrameCount: usesCompositorOutput ? 1 : 0,
      lastValidCompositorOutputCached: usesCompositorOutput,
      lastValidCompositorOutputPresentedOnCleanFrames: usesCompositorOutput,
      dirtySkippedCompositorUpdateButPresentedCachedOutput: false,
      webgpuDeviceConsistencyReady:
        frameImplementationContract?.webgpuDeviceConsistencyReady === true,
      presentationDeviceMatchesCompositorDevice:
        frameImplementationContract?.presentationDeviceMatchesCompositorDevice === true,
      currentTextureViewFreshPerPresentation:
        frameImplementationContract?.currentTextureViewFreshPerPresentation === true,
      currentTextureViewReusedAcrossFrames:
        frameImplementationContract?.currentTextureViewReusedAcrossFrames === true,
      staleTextureViewReuseDetected:
        frameImplementationContract?.staleTextureViewReuseDetected === true,
      crossDeviceTextureViewUseDetected:
        frameImplementationContract?.crossDeviceTextureViewUseDetected === true,
      contextReconfiguredOnDeviceChange:
        frameImplementationContract?.contextReconfiguredOnDeviceChange === true,
      compositorOutputCacheInvalidatedOnDeviceChange:
        frameImplementationContract?.compositorOutputCacheInvalidatedOnDeviceChange === true,
      webgpuValidationErrorDetected:
        frameImplementationContract?.webgpuValidationErrorDetected === true,
      invalidCommandBufferDetected:
        frameImplementationContract?.invalidCommandBufferDetected === true,
      queueSubmitFailureDetected:
        frameImplementationContract?.queueSubmitFailureDetected === true,
      currentTextureSource: frameImplementationContract?.currentTextureSource ?? null,
      presentationFrameSamples: []
    },
    finalPresentRecord: {
      rafIndex: frameIndex,
      timestamp: getNowMs(),
      finalPresentSource,
      finalPresentSourceDetail:
        frameImplementationContract?.reason ??
        frameImplementationContract?.currentTextureSource ??
        null,
      presentedByTileCompositorUpdate: usesCompositorOutput,
      presentedByTileCompositorHeartbeat: false,
      presentedByNormalBackend: false,
      presentedByWebgl2Fallback: false,
      presentedByDebugClear: false,
      presentedByCanvasClear: false,
      presentedByNoOp: false,
      presentedByUnknown: !usesCompositorOutput,
      currentTextureSource: frameImplementationContract?.currentTextureSource ?? null,
      nonzeroPixelRatio:
        frameImplementationContract?.presentationNonzeroPixelRatioMin ?? 0,
      frameHash: null,
      deviceConsistent:
        frameImplementationContract?.webgpuDeviceConsistencyReady === true,
      contextConfiguredThisFrame:
        frameImplementationContract?.contextReconfiguredOnDeviceChange === true,
      presentationSubmitted: usesCompositorOutput,
      queueSubmitFailureDetected:
        frameImplementationContract?.queueSubmitFailureDetected === true
    }
  };
}

function buildTileCompositorViewerLoopPersistenceContract({
  viewerLoopPersistenceRecords,
  viewerLoopPersistenceDelayMs,
  viewerLoopFrameImplementationActive,
  frameImplementationRegisteredWithViewerLoop,
  expectedSampledRafCount = WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
  requiredSteadyStateRafCount = WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
  rafTraceCapturedBeforeCommandStart = false,
  captureWaitedForSteadyStateRaf = false,
  captureSteadyStateWaitTimedOut = false,
  source
}) {
  const records = Array.isArray(viewerLoopPersistenceRecords)
    ? viewerLoopPersistenceRecords
    : [];
  const heartbeatResults = records.map((record) => record?.heartbeat ?? {});
  const finalPresentRecords = records.map((record) => record?.finalPresentRecord ?? {});
  const finalPresentSourceSequence = finalPresentRecords.map(
    (record) => record.finalPresentSource ?? 'unknown'
  );
  const countBySource = (sourceName) =>
    finalPresentSourceSequence.filter((sourceValue) => sourceValue === sourceName)
      .length;
  const isTileCompositorPresentSource = (sourceValue) =>
    sourceValue === 'tile-compositor-update-present' ||
    sourceValue === 'tile-compositor-heartbeat-present';
  const sampledRafCount = finalPresentRecords.length;
  const tileCompositorFinalPresentFrameCount =
    countBySource('tile-compositor-update-present') +
    countBySource('tile-compositor-heartbeat-present');
  const heartbeatFinalPresentFrameCount =
    countBySource('tile-compositor-heartbeat-present');
  const normalBackendFinalPresentFrameCount =
    countBySource('normal-backend-present');
  const webgl2FallbackFinalPresentFrameCount =
    countBySource('webgl2-fallback-present');
  const debugClearFinalPresentFrameCount = countBySource('debug-clear');
  const canvasClearFinalPresentFrameCount = countBySource('canvas-clear');
  const noOpFinalPresentFrameCount = countBySource('no-op');
  const unknownFinalPresentFrameCount = countBySource('unknown');
  const finalPresentSourceTracingReady = sampledRafCount > 0;
  const finalPresentSourceStable =
    finalPresentSourceTracingReady &&
    finalPresentSourceSequence.every(
      (sourceValue) => sourceValue === finalPresentSourceSequence[0]
    );
  const finalPresentSourceAlternates = finalPresentSourceSequence.some(
    (sourceValue, index, sequence) =>
      index > 0 && sourceValue !== sequence[index - 1]
  );
  const tileCompositorOwnsFinalPresentation =
    sampledRafCount > 0 &&
    tileCompositorFinalPresentFrameCount === sampledRafCount &&
    normalBackendFinalPresentFrameCount === 0 &&
    webgl2FallbackFinalPresentFrameCount === 0 &&
    debugClearFinalPresentFrameCount === 0 &&
    canvasClearFinalPresentFrameCount === 0 &&
    noOpFinalPresentFrameCount === 0 &&
    unknownFinalPresentFrameCount === 0;
  const firstValidCompositorOutputRecordIndex = finalPresentRecords.findIndex(
    (record) =>
      isTileCompositorPresentSource(record?.finalPresentSource) &&
      record?.currentTextureSource ===
        'cached-webgpu-tile-compositor-output-texture'
  );
  const firstValidCompositorOutputFrame =
    firstValidCompositorOutputRecordIndex >= 0
      ? Number(
          finalPresentRecords[firstValidCompositorOutputRecordIndex]?.rafIndex ??
            firstValidCompositorOutputRecordIndex
        )
      : -1;
  const startupTransientRecords =
    firstValidCompositorOutputRecordIndex > 0
      ? finalPresentRecords.slice(0, firstValidCompositorOutputRecordIndex)
      : [];
  const startupTransientFrameCount = startupTransientRecords.length;
  const startupTransientFinalPresentSourceSequence =
    startupTransientRecords.map((record) => record.finalPresentSource ?? 'unknown');
  const startupTransientObserved = startupTransientRecords.some(
    (record) =>
      !isTileCompositorPresentSource(record?.finalPresentSource) ||
      record?.presentedByCanvasClear === true ||
      record?.presentedByNoOp === true ||
      record?.presentedByUnknown === true
  );
  const steadyStateRecords =
    firstValidCompositorOutputRecordIndex >= 0
      ? records.slice(firstValidCompositorOutputRecordIndex)
      : [];
  const steadyStateFinalPresentRecords = steadyStateRecords.map(
    (record) => record?.finalPresentRecord ?? {}
  );
  const steadyStateHeartbeatResults = steadyStateRecords.map(
    (record) => record?.heartbeat ?? {}
  );
  const steadyStateFinalPresentSourceSequence =
    steadyStateFinalPresentRecords.map(
      (record) => record.finalPresentSource ?? 'unknown'
    );
  const steadyStateSampledRafCount =
    steadyStateFinalPresentSourceSequence.length;
  const steadyCountBySource = (sourceName) =>
    steadyStateFinalPresentSourceSequence.filter(
      (sourceValue) => sourceValue === sourceName
    ).length;
  const steadyStateTileCompositorFinalPresentFrameCount =
    steadyStateFinalPresentSourceSequence.filter(isTileCompositorPresentSource)
      .length;
  const steadyStateHeartbeatFinalPresentFrameCount =
    steadyCountBySource('tile-compositor-heartbeat-present');
  const steadyStateNormalBackendFinalPresentFrameCount =
    steadyCountBySource('normal-backend-present');
  const steadyStateWebgl2FallbackFinalPresentFrameCount =
    steadyCountBySource('webgl2-fallback-present');
  const steadyStateDebugClearFinalPresentFrameCount =
    steadyCountBySource('debug-clear');
  const steadyStateCanvasClearFinalPresentFrameCount =
    steadyCountBySource('canvas-clear');
  const steadyStateNoOpFrameCount = steadyCountBySource('no-op');
  const steadyStateUnknownFrameCount = steadyCountBySource('unknown');
  const steadyStateClearFrameCount =
    steadyStateDebugClearFinalPresentFrameCount +
    steadyStateCanvasClearFinalPresentFrameCount;
  const steadyStateTileCompositorOwnsFinalPresentation =
    steadyStateSampledRafCount >= requiredSteadyStateRafCount &&
    steadyStateTileCompositorFinalPresentFrameCount ===
      steadyStateSampledRafCount &&
    steadyStateNormalBackendFinalPresentFrameCount === 0 &&
    steadyStateWebgl2FallbackFinalPresentFrameCount === 0 &&
    steadyStateClearFrameCount === 0 &&
    steadyStateNoOpFrameCount === 0 &&
    steadyStateUnknownFrameCount === 0;
  const steadyStateFinalPresentSourceStable =
    steadyStateSampledRafCount > 0 &&
    steadyStateFinalPresentSourceSequence.every(
      (sourceValue) => isTileCompositorPresentSource(sourceValue)
    );
  const steadyStateFinalPresentSourceAlternates =
    steadyStateFinalPresentSourceSequence.some(
      (sourceValue) => !isTileCompositorPresentSource(sourceValue)
    );
  const presentationSampleFrameCount = heartbeatResults.reduce(
    (count, heartbeat) =>
      count + Math.max(0, Number(heartbeat?.presentationSampleFrameCount ?? 0)),
    0
  );
  const presentationNonBlankFrameCount = heartbeatResults.reduce(
    (count, heartbeat) =>
      count + Math.max(0, Number(heartbeat?.presentationNonBlankFrameCount ?? 0)),
    0
  );
  const presentationBlankFrameCount = heartbeatResults.reduce(
    (count, heartbeat) =>
      count + Math.max(0, Number(heartbeat?.presentationBlankFrameCount ?? 0)),
    0
  );
  const presentationNonzeroPixelRatios = heartbeatResults.flatMap((heartbeat) =>
    Array.isArray(heartbeat?.presentationFrameSamples)
      ? heartbeat.presentationFrameSamples.map((sample) =>
          Number(sample?.nonzeroPixelRatio ?? 0)
        )
      : []
  );
  const presentationFrameBlankStates = heartbeatResults.flatMap((heartbeat) =>
    Array.isArray(heartbeat?.presentationFrameSamples)
      ? heartbeat.presentationFrameSamples.map(
          (sample) => Number(sample?.nonzeroPixelCount ?? 0) <= 0
        )
      : []
  );
  const presentationFrameHashes = heartbeatResults.flatMap((heartbeat) =>
    Array.isArray(heartbeat?.presentationFrameSamples)
      ? heartbeat.presentationFrameSamples.map((sample) => sample?.frameHash ?? null)
      : []
  ).filter(Boolean);
  const steadyStatePresentationFrameSamples = steadyStateHeartbeatResults.flatMap(
    (heartbeat) =>
      Array.isArray(heartbeat?.presentationFrameSamples)
        ? heartbeat.presentationFrameSamples
        : []
  );
  const steadyStateBlankFrameCount =
    steadyStatePresentationFrameSamples.filter(
      (sample) => Number(sample?.nonzeroPixelCount ?? 0) <= 0
    ).length;
  const steadyStatePresentationSampleFrameCount =
    steadyStatePresentationFrameSamples.length;
  const steadyStatePresentationNonBlankFrameCount =
    steadyStatePresentationSampleFrameCount - steadyStateBlankFrameCount;
  const presentationAllSampledFramesNonBlank =
    steadyStatePresentationSampleFrameCount >= requiredSteadyStateRafCount &&
    steadyStateBlankFrameCount === 0 &&
    steadyStatePresentationNonBlankFrameCount ===
      steadyStatePresentationSampleFrameCount;
  const presentationAlternatingBlankDetected = presentationFrameBlankStates.some(
    (isBlank, index, states) => index > 0 && isBlank !== states[index - 1]
  );
  const presentationNonzeroPixelRatioMin =
    presentationNonzeroPixelRatios.length > 0
      ? Math.min(...presentationNonzeroPixelRatios)
      : 0;
  const presentationNonzeroPixelRatioMax =
    presentationNonzeroPixelRatios.length > 0
      ? Math.max(...presentationNonzeroPixelRatios)
      : 0;
  const presentationFrameHashChanges = presentationFrameHashes.reduce(
    (count, hash, index, hashes) =>
      index > 0 && hash !== hashes[index - 1] ? count + 1 : count,
    0
  );
  const animationFramePresentationCount = heartbeatResults.filter(
    (heartbeat) =>
      heartbeat?.currentTextureUsesWebGpuTileCompositorOutput === true &&
      heartbeat?.compositorCurrentTextureReadbackNonZero === true
  ).length;
  const steadyStateAnimationFramePresentationCount =
    steadyStateHeartbeatResults.filter(
      (heartbeat) =>
        heartbeat?.currentTextureUsesWebGpuTileCompositorOutput === true &&
        heartbeat?.compositorCurrentTextureReadbackNonZero === true
    ).length;
  const compositorOutputPresentedEverySampledFrame =
    steadyStateSampledRafCount >= requiredSteadyStateRafCount &&
    steadyStateHeartbeatResults.every(
      (heartbeat) =>
        heartbeat?.currentTextureUsesWebGpuTileCompositorOutput === true &&
        heartbeat?.presentationAllSampledFramesNonBlank === true &&
        heartbeat?.compositorOutputPresentedEverySampledFrame === true
    );
  const canvasClearBetweenCompositorFramesDetected =
    canvasClearFinalPresentFrameCount > 0 ||
    presentationBlankFrameCount > 0 ||
    heartbeatResults.some(
      (heartbeat) => heartbeat?.canvasClearBetweenCompositorFramesDetected === true
    );
  const presentationHeartbeatFrameCount = heartbeatResults.reduce(
    (count, heartbeat) =>
      count + Math.max(0, Number(heartbeat?.presentationHeartbeatFrameCount ?? 0)),
    0
  );
  const steadyStatePresentationHeartbeatFrameCount =
    steadyStateHeartbeatResults.reduce(
      (count, heartbeat) =>
        count + Math.max(0, Number(heartbeat?.presentationHeartbeatFrameCount ?? 0)),
      0
    );
  const viewerLoopPresentationCadenceStable =
    steadyStateSampledRafCount >= requiredSteadyStateRafCount &&
    steadyStateAnimationFramePresentationCount === steadyStateSampledRafCount &&
    compositorOutputPresentedEverySampledFrame &&
    !presentationAlternatingBlankDetected &&
    steadyStateClearFrameCount === 0 &&
    steadyStateTileCompositorOwnsFinalPresentation &&
    steadyStateFinalPresentSourceStable;
  const presentationStableVisualOutput =
    viewerLoopPresentationCadenceStable &&
    presentationAllSampledFramesNonBlank &&
    !finalPresentSourceAlternates;
  const presentationHeartbeatReady =
    steadyStateHeartbeatResults.length > 0 &&
    steadyStateHeartbeatResults.every(
      (heartbeat) => heartbeat?.presentationHeartbeatReady === true
    );
  const deviceConsistencyReady =
    steadyStateHeartbeatResults.length > 0 &&
    steadyStateHeartbeatResults.every(
      (heartbeat) => heartbeat?.webgpuDeviceConsistencyReady === true
    );
  const visualFlickerDetected =
    finalPresentSourceAlternates ||
    !tileCompositorOwnsFinalPresentation ||
    presentationAlternatingBlankDetected ||
    canvasClearBetweenCompositorFramesDetected ||
    presentationBlankFrameCount > 0;
  const steadyStateSamplingReady =
    steadyStateSampledRafCount >= requiredSteadyStateRafCount;
  const steadyStateVisualFlickerDetected =
    !steadyStateTileCompositorOwnsFinalPresentation ||
    steadyStateFinalPresentSourceAlternates ||
    steadyStateBlankFrameCount > 0 ||
    steadyStateNoOpFrameCount > 0 ||
    steadyStateClearFrameCount > 0 ||
    steadyStateUnknownFrameCount > 0 ||
    steadyStateNormalBackendFinalPresentFrameCount > 0 ||
    steadyStateWebgl2FallbackFinalPresentFrameCount > 0;
  const presentationPersistsAfterStartup =
    firstValidCompositorOutputFrame >= 0 &&
    steadyStateSamplingReady &&
    steadyStateTileCompositorOwnsFinalPresentation &&
    steadyStateVisualFlickerDetected === false;
  const presentationPersistsAcrossSteadyStateRaf =
    presentationPersistsAfterStartup &&
    steadyStateSampledRafCount >= 2 &&
    steadyStateFinalPresentSourceStable &&
    steadyStateFinalPresentSourceAlternates === false;
  return {
    contractVersion:
      'phase3-step88-fix10-raf-trace-ring-buffer-steady-state-v1',
    rafTraceRingBufferReady: true,
    rafTraceRecordedFromViewerLoopStart: true,
    rafTraceCapturedBeforeCommandStart,
    rafTraceRingBufferFrameCount: sampledRafCount,
    requiredSteadyStateRafCount,
    viewerLoopFrameImplementationActive,
    frameImplementationRegisteredWithViewerLoop,
    compositorOutputPresentedByViewerLoop: tileCompositorOwnsFinalPresentation,
    presentationPersistsAfterDelay:
      presentationStableVisualOutput && viewerLoopPersistenceDelayMs >= 16,
    presentationPersistenceDelayMs: viewerLoopPersistenceDelayMs,
    presentationPersistsAcrossAnimationFrames:
      presentationStableVisualOutput &&
      steadyStateAnimationFramePresentationCount >= 2,
    animationFramePresentationCount: steadyStateAnimationFramePresentationCount,
    presentationSampleFrameCount: steadyStatePresentationSampleFrameCount,
    presentationNonBlankFrameCount: steadyStatePresentationNonBlankFrameCount,
    presentationBlankFrameCount: steadyStateBlankFrameCount,
    presentationAllSampledFramesNonBlank,
    presentationAlternatingBlankDetected,
    presentationStableVisualOutput,
    presentationNonzeroPixelRatioMin,
    presentationNonzeroPixelRatioMax,
    presentationFrameHashChanges,
    compositorOutputPresentedEverySampledFrame,
    canvasClearBetweenCompositorFramesDetected,
    viewerLoopPresentationCadenceStable,
    attemptedAnimationFrameCount: sampledRafCount,
    finalPresentSourceTracingReady,
    sampledRafCount,
    tileCompositorFinalPresentFrameCount,
    heartbeatFinalPresentFrameCount,
    normalBackendFinalPresentFrameCount,
    webgl2FallbackFinalPresentFrameCount,
    debugClearFinalPresentFrameCount,
    canvasClearFinalPresentFrameCount,
    noOpFinalPresentFrameCount,
    unknownFinalPresentFrameCount,
    finalPresentSourceStable,
    finalPresentSourceAlternates,
    finalPresentSourceSequence,
    finalPresentSourceFrames: finalPresentRecords,
    tileCompositorOwnsFinalPresentation,
    summaryCanDetectObservedFlicker: finalPresentSourceTracingReady,
    startupTransientObserved,
    startupTransientFrameCount,
    startupTransientFinalPresentSourceSequence,
    firstValidCompositorOutputFrame,
    steadyStateSamplingReady,
    steadyStateSampledRafCount,
    steadyStateSamplingWindowStartFrame:
      steadyStateFinalPresentRecords.length > 0
        ? Number(steadyStateFinalPresentRecords[0]?.rafIndex ?? 0)
        : -1,
    steadyStateSamplingWindowEndFrame:
      steadyStateFinalPresentRecords.length > 0
        ? Number(
            steadyStateFinalPresentRecords[
              steadyStateFinalPresentRecords.length - 1
            ]?.rafIndex ?? 0
          )
        : -1,
    steadyStateFinalPresentSourceSequence,
    steadyStateTileCompositorOwnsFinalPresentation,
    steadyStateFinalPresentSourceStable,
    steadyStateFinalPresentSourceAlternates,
    steadyStateBlankFrameCount,
    steadyStateNoOpFrameCount,
    steadyStateClearFrameCount,
    steadyStateUnknownFrameCount,
    steadyStateNormalBackendFrameCount:
      steadyStateNormalBackendFinalPresentFrameCount,
    steadyStateWebgl2FallbackFrameCount:
      steadyStateWebgl2FallbackFinalPresentFrameCount,
    steadyStateVisualFlickerDetected,
    summaryCanDetectStartupTransient: firstValidCompositorOutputFrame >= 0,
    summaryCanDetectSteadyStateFlicker: steadyStateSamplingReady,
    presentationPersistsAfterStartup,
    presentationPersistsAcrossSteadyStateRaf,
    captureWaitedForSteadyStateRaf,
    captureSteadyStateWaitTimedOut,
    presentationHeartbeatReady,
    presentationHeartbeatRunsEveryViewerRaf:
      presentationHeartbeatReady &&
      steadyStateSampledRafCount >= requiredSteadyStateRafCount,
    presentationDecoupledFromCompositorUpdate:
      presentationHeartbeatReady &&
      steadyStateSampledRafCount >= requiredSteadyStateRafCount,
    lastValidCompositorOutputCached:
      steadyStateHeartbeatResults.length > 0 &&
      steadyStateHeartbeatResults.every(
        (heartbeat) => heartbeat?.lastValidCompositorOutputCached === true
      ),
    lastValidCompositorOutputPresentedOnCleanFrames:
      steadyStateHeartbeatResults.length > 0 &&
      steadyStateHeartbeatResults.every(
        (heartbeat) =>
          heartbeat?.lastValidCompositorOutputPresentedOnCleanFrames === true
      ),
    compositorUpdateFrameCount: 1,
    presentationHeartbeatFrameCount: steadyStatePresentationHeartbeatFrameCount,
    presentationHeartbeatFrameCountMatchesSampledRaf:
      steadyStatePresentationHeartbeatFrameCount === steadyStateSampledRafCount,
    dirtySkippedCompositorUpdateButPresentedCachedOutput:
      steadyStateHeartbeatResults.length > 0 &&
      steadyStateHeartbeatResults.every(
        (heartbeat) =>
          heartbeat?.dirtySkippedCompositorUpdateButPresentedCachedOutput === true
      ),
    noBlankFrameBetweenHeartbeatPresentations:
      presentationBlankFrameCount === 0 &&
      steadyStateNoOpFrameCount === 0 &&
      steadyStateUnknownFrameCount === 0,
    canvasVisibleOutputStableAcrossRaf: presentationStableVisualOutput,
    visualFlickerDetected: steadyStateVisualFlickerDetected,
    webgpuDeviceConsistencyReady: deviceConsistencyReady,
    presentationDeviceMatchesCompositorDevice:
      steadyStateHeartbeatResults.length > 0 &&
      steadyStateHeartbeatResults.every(
        (heartbeat) => heartbeat?.presentationDeviceMatchesCompositorDevice === true
      ),
    currentTextureViewFreshPerPresentation:
      steadyStateHeartbeatResults.length > 0 &&
      steadyStateHeartbeatResults.every(
        (heartbeat) => heartbeat?.currentTextureViewFreshPerPresentation === true
      ),
    currentTextureViewReusedAcrossFrames: heartbeatResults.some(
      (heartbeat) => heartbeat?.currentTextureViewReusedAcrossFrames === true
    ),
    staleTextureViewReuseDetected: heartbeatResults.some(
      (heartbeat) => heartbeat?.staleTextureViewReuseDetected === true
    ),
    crossDeviceTextureViewUseDetected: heartbeatResults.some(
      (heartbeat) => heartbeat?.crossDeviceTextureViewUseDetected === true
    ),
    contextReconfiguredOnDeviceChange: heartbeatResults.some(
      (heartbeat) => heartbeat?.contextReconfiguredOnDeviceChange === true
    ),
    compositorOutputCacheInvalidatedOnDeviceChange: heartbeatResults.some(
      (heartbeat) =>
        heartbeat?.compositorOutputCacheInvalidatedOnDeviceChange === true
    ),
    webgpuValidationErrorDetected: heartbeatResults.some(
      (heartbeat) => heartbeat?.webgpuValidationErrorDetected === true
    ),
    invalidCommandBufferDetected: heartbeatResults.some(
      (heartbeat) => heartbeat?.invalidCommandBufferDetected === true
    ),
    queueSubmitFailureDetected: heartbeatResults.some(
      (heartbeat) => heartbeat?.queueSubmitFailureDetected === true
    ),
    presentationErrorName:
      heartbeatResults.find((heartbeat) => heartbeat?.presentationErrorName)
        ?.presentationErrorName ?? null,
    presentationErrorMessage:
      heartbeatResults.find((heartbeat) => heartbeat?.presentationErrorMessage)
        ?.presentationErrorMessage ?? null,
    canvasOverwriteAfterCompositorPresentationDetected:
      canvasClearBetweenCompositorFramesDetected,
    normalBackendOverwriteAfterCompositorPresentationDetected:
      normalBackendFinalPresentFrameCount > 0,
    fallbackOverwriteAfterCompositorPresentationDetected:
      webgl2FallbackFinalPresentFrameCount > 0,
    currentTextureUsesWebGpuTileCompositorOutput:
      steadyStateTileCompositorOwnsFinalPresentation &&
      steadyStateHeartbeatResults.every(
        (heartbeat) => heartbeat?.currentTextureUsesWebGpuTileCompositorOutput === true
      ),
    currentTextureReadbackMatchesCompositorOutput:
      steadyStateTileCompositorOwnsFinalPresentation &&
      steadyStateHeartbeatResults.every(
        (heartbeat) => heartbeat?.compositorCurrentTextureReadbackNonZero === true
      ),
    currentTextureSource:
      steadyStateTileCompositorOwnsFinalPresentation
        ? 'cached-webgpu-tile-compositor-output-texture'
        : null,
    source,
    reason: presentationStableVisualOutput
      ? null
      : finalPresentSourceAlternates
        ? 'viewer-loop-final-present-source-alternates'
        : !tileCompositorOwnsFinalPresentation
          ? 'viewer-loop-final-present-source-not-owned-by-tile-compositor'
          : presentationBlankFrameCount > 0
            ? 'viewer-loop-tile-compositor-blank-frame-detected'
            : 'viewer-loop-tile-compositor-visual-persistence-not-observed'
  };
}

function admitInteractiveCapture(snapshot, input = {}) {
  if (!interactiveSession || scheduler.state.rendering || scheduler.state.renderPending || scheduler.state.queuedRequest)
    throw new Error('interactive:capture-pending');
  const admission=interactiveSession.capture(snapshot,input,{
    buildConfig:getVisibleBuildConfig(ui,buildRenderOverrides()),canvasWidth:canvas.width,canvasHeight:canvas.height,
    backgroundGray:Number(ui.bgGraySlider.value),
    productionResidentSelectionRequest:adoptedFrameArguments(raw).productionResidentSelectionRequest
  });
  admission.assertCurrent(raw,fileIO.getLoadGeneration());
  if (!cachedWebGpuOutputMatchesSnapshot(canvas,snapshot)) throw new Error('interactive:capture-cache-unavailable');
  return admission;
}
function getInteractiveCaptureRequest() {
  observeInteractiveCamera();
  if(interactiveNormal && interactiveSession===interactiveNormal.session&&interactiveSession.canReuse(interactiveNormal.token)&&
      interactiveOperations.state().phase==='idle')return structuredClone(interactiveNormal.token.request);
  const snapshot=latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract;
  return structuredClone(admitInteractiveCapture(snapshot).expected);
}

async function saveCurrentCanvasPng(options = {}) {
  if(interactiveSession?.profile) {
    if(options.renderBeforeCapture)throw Error('manual:capture-observer-only');
    if(scheduler.state.rendering||scheduler.state.renderPending||interactiveOperations.state().phase!=='idle')
      throw Error('manual:capture-pending');
    observeInteractiveCamera();
    const session=interactiveSession,frameRaw=raw,load=fileIO.getLoadGeneration();
    if(session.phase35)return session.phase35.save({naming:options.naming,download:options.download===false?null:downloadBlob});
    const save=interactiveSession.profile===CONTINUOUS_PROFILE?saveContinuousPresented:saveFullManualPresented;
    return save({session,naming:options.naming,executionKind:'webgpu',
      assertOwnerCurrent:()=>{
        if(interactiveSession!==session||raw!==frameRaw||fileIO.getLoadGeneration()!==load)
          throw new InteractiveSuperseded('manual-capture-load');
      },
      capture:(fields,assertCurrent)=>captureCachedWebGpuTileCompositorOutputPng({canvas,download:false,
        requestedStateIdentity:fields,assertCurrent}),
      download:options.download===false?null:downloadBlob,
      onReleased:()=>interactiveOperations.flush()});
  }
  let captureFailureOwner=null;
  try {
  const input = typeof options === 'string' ? { name: options } : (options ?? {});
  if ((isInteractiveAdoptedScene(raw)||isFullAdoptedScene(raw)) && input.renderBeforeCapture)
    throw new Error('interactive:capture-observer-only');
  if(isInteractiveAdoptedScene(raw))await observeInteractiveCurrent();
  const download = input.download !== false;
  const fileName = sanitizeSnapshotFileName(input.name ?? 'gpu-viewer-current-canvas.png');
  const guarded = isNormalAdoptedScene(raw)||isInteractiveAdoptedScene(raw);
  if (guarded) {
    for (const key of ['captureSource','source']) {
      if (input[key] !== undefined && input[key] !== 'last-valid-webgpu-tile-compositor-output')
        throw new Error('capture-admission:source-conflict');
    }
    if (input.useLastValidWebGpuTileCompositorOutput === false)
      throw new Error('capture-admission:source-conflict');
  }
  const requestedCaptureSource =
    input.captureSource ??
    input.source ??
    (
      guarded || input.useLastValidWebGpuTileCompositorOutput === true
        ? 'last-valid-webgpu-tile-compositor-output'
        : 'viewer-canvas-current-default-framebuffer'
    );
  let renderBeforeCaptureResult = null;
  if (input.renderBeforeCapture) {
    renderBeforeCaptureResult = await renderCurrentFrame(input.renderOptions ?? {});
  }
  if (requestedCaptureSource === 'last-valid-webgpu-tile-compositor-output') {
    const normalToken = currentNormalScope();
    observeInteractiveCamera();
    const captureSession=interactiveSession;
    const captureSnapshot=latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract;
    if(interactiveSession&&(scheduler.state.rendering||scheduler.state.renderPending||scheduler.state.queuedRequest))
      throw new Error('interactive:capture-pending');
    const admission = interactiveSession ? admitInteractiveCapture(captureSnapshot,input) : guarded ? captureAdmission.admit({raw,loadGeneration:fileIO.getLoadGeneration(),
      token:normalToken, snapshot:latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract,
      options:input}) : null;
    if(captureSession && admission) captureFailureOwner={session:captureSession,operations:interactiveOperations};
    const normalFields = admission?.fields ?? {};
    const deterministicState = buildDeterministicStateSummary();
    const cachedOutputCapture =
      await captureCachedWebGpuTileCompositorOutputPng({
        viewerCanvasState: { canvas },
        name: fileName,
        download: guarded ? false : download,
        requestedStateIdentity: {
          compositingMathVersion: input.compositingMathVersion ?? COMPOSITING_MATH_VERSION,
          compositingMode: input.compositingMode ?? 'NEW-OFF',
          compositingRequestIdentity: input.compositingRequestIdentity ??
            latestViewerConnectedSchedulerRuntimeState?.schedulerFrameState?.requestIdentity ?? null,
          ...normalFields,
          datasetCameraLabel:
            deterministicState?.datasetCameraLabel ??
            deterministicState?.imageName ??
            deterministicState?.cudaReferenceLabel ??
            null,
          datasetFrameNumber:
            deterministicState?.datasetFrameNumber ??
            deterministicState?.frameNumber ??
            null,
          datasetTime: deterministicState?.datasetTime ?? deterministicState?.time ?? null,
          referenceCameraLabel:
            deterministicState?.cudaReferenceLabel ??
            deterministicState?.datasetCameraLabel ??
            deterministicState?.imageName ??
            null,
          outputWidth: canvas?.width ?? null,
          outputHeight: canvas?.height ?? null
        }
      });
    let fullRecord=null;
    if (admission) {
      if (cachedOutputCapture.status !== 'success' || cachedOutputCapture.captureFreshnessKnown !== true ||
          cachedOutputCapture.capturedOutputGeneration !== admission.generation ||
          cachedOutputCapture.presentedOutputGeneration !== admission.generation)
        throw new Error('capture-admission:capture-not-current');
      for (const frame of [cachedOutputCapture.capturedFrameIdentity,cachedOutputCapture.presentedFrameIdentity])
        for (const [key,value] of Object.entries(admission.fields))
          if (frame?.[key] !== value) throw new Error('capture-admission:captured-frame-conflict');
      observeInteractiveCamera();
      if (captureSession && (captureSession!==interactiveSession || captureSnapshot!==
          latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract))
        throw new InteractiveSuperseded('capture-publication-changed');
      if(interactiveSession&&(scheduler.state.rendering||scheduler.state.renderPending||scheduler.state.queuedRequest))
        throw new InteractiveSuperseded('capture-pending');
      admission.assertCurrent(raw,fileIO.getLoadGeneration());
      if(isFullAdoptedScene(raw))fullRecord=fullCaptureRecord(captureSnapshot,cachedOutputCapture,getAdoptedBundleContext(raw));
      if (download) downloadBlob(cachedOutputCapture.blob,cachedOutputCapture.fileName);
    }
    if (cachedOutputCapture.status === 'success') {
      return {
        ...cachedOutputCapture,
        requestedCaptureSource,
        deterministicState,
        ...(fullRecord?{fullRecord}:{}),
        ...(admission?.expected ? {interactiveExpected:admission.expected,interactiveRecord:{
          schema:'adopted-interactive-capture-v1',request:admission.expected,
          snapshot:captureSnapshot,
          capture:Object.fromEntries(['status','captureFreshnessKnown','capturedOutputGeneration','presentedOutputGeneration',
            'requestedStateIdentity','capturedFrameIdentity','presentedFrameIdentity'].map(k=>[k,cachedOutputCapture[k]]))
        }} : {}),
        renderBeforeCaptureResultSummary:
          buildRenderResultInspectionSummary(renderBeforeCaptureResult),
        lastRenderResultSummary: buildRenderResultInspectionSummary(latestRenderResult),
        canvasSizeSummary: buildCanvasSizeSummary()
      };
    }
    if (guarded || input.fallbackToCanvasOnCaptureFailure === false) {
      throw new Error(
        `WebGPU tile compositor PNG capture failed: ${cachedOutputCapture.reason}`
      );
    }
  }
  const framebufferStats = sampleCurrentFramebufferStats(input.framebufferStats ?? {});
  console.info('[gpuViewerDebug.saveCurrentCanvasPng] framebufferStats', {
    likelyBlackFrame: framebufferStats?.likelyBlackFrame ?? null,
    nonBlackRatio: framebufferStats?.nonBlackRatio ?? null,
    nonBlackCount: framebufferStats?.nonBlackCount ?? null,
    maxRgb: framebufferStats?.maxRgb ?? null,
    preserveDrawingBuffer: buildCanvasSizeSummary().preserveDrawingBuffer
  });
  const blob = await captureBlobFromCanvas(canvas, fileName, download);
  return {
    blob,
    fileName,
    source: 'canvas-toBlob-current-default-framebuffer',
    requestedCaptureSource,
    renderBeforeCaptureResultSummary:
      buildRenderResultInspectionSummary(renderBeforeCaptureResult),
    framebufferStats,
    canvasSizeSummary: buildCanvasSizeSummary(),
    deterministicState: buildDeterministicStateSummary(),
    lastRenderResultSummary: buildRenderResultInspectionSummary(latestRenderResult)
  };
  } catch(error) {
    // Admission binds failure ownership before asynchronous PNG I/O. An old
    // request's real failure remains fatal to its session, even after new input.
    if(captureFailureOwner && !(error instanceof InteractiveSuperseded)) {
      captureFailureOwner.session.fail();
      captureFailureOwner.operations.fail(error);
    }
    throw error;
  }
}

async function renderCurrentFrame(options = {}) {
  if (isWebGpuExclusiveViewerLifecycleRequested(options)) {
    const requestedBackendMode =
      options.webgpuBackendMode ??
      deterministicQueryState.webgpuBackendMode ??
      'webgl2-fallback';
    const allowViewerCanvasPresentation =
      options.webgpuAllowViewerCanvasPresentation === true ||
      deterministicQueryState.webgpuAllowViewerCanvasPresentation === true;
    const enableViewerLoopHook =
      options.webgpuBackendViewerLoopHook === true ||
      deterministicQueryState.webgpuBackendViewerLoopHook === true;
    const backendImplementationKind =
      options.webgpuBackendImplementation ??
      deterministicQueryState.webgpuBackendImplementation ??
      'webgpu-visible-record-dry-run-runtime';
    const schedulerFrameState = options.schedulerFrameState ?? null;
    const calledFromSchedulerFrameLoop =
      schedulerFrameState?.calledFromSchedulerFrameLoop === true &&
      schedulerFrameState?.frameRequestIssued === true &&
      schedulerFrameState?.requestAnimationFrameCallbackEntered === true &&
      schedulerFrameState?.renderFrameInvoked === true;
    const frameIndex = Number.isFinite(latestRenderResult?.executionSummary?.frameIndex)
      ? latestRenderResult.executionSummary.frameIndex + 1
      : 0;
    if (typeof camera.updateProjectionMatrix === 'function') {
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld(true);
    const deterministicState = buildDeterministicStateSummary();
    const viewport = buildViewerViewportRuntimeSnapshot();
    const viewMatrix = typeof camera.matrixWorldInverse?.toArray === 'function'
      ? camera.matrixWorldInverse.toArray()
      : null;
    const projectionMatrix = typeof camera.projectionMatrix?.toArray === 'function'
      ? camera.projectionMatrix.toArray()
      : null;
    const viewProjectionMatrix =
      camera.projectionMatrix?.clone &&
      typeof camera.projectionMatrix.clone === 'function' &&
      camera.matrixWorldInverse
        ? camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).toArray()
        : null;
    const frameTimeSeconds =
      Number.isFinite(deterministicState.datasetTime)
        ? Number(deterministicState.datasetTime)
        : Number.isFinite(Number(ui.timeSlider?.value))
          ? Number(ui.timeSlider.value)
          : 0;
    const previousViewerProductionRuntimeTimeState =
      latestViewerProductionRuntimeTimeState;
    const playbackActive =
      playback && typeof playback.isPlaying === 'function'
        ? playback.isPlaying()
        : false;
    const timeSliderConnected = !!ui.timeSlider;
    const playbackConnected = !!playback;
    const previousTimeSeconds = Number(
      previousViewerProductionRuntimeTimeState?.timeSeconds
    );
    const viewerTimeChangedSinceLastRuntimeFrame =
      Number.isFinite(previousTimeSeconds) &&
      Number.isFinite(frameTimeSeconds) &&
      previousTimeSeconds !== frameTimeSeconds;
    const viewerTimeState = {
      source: 'viewer-time-playback-state',
      timeSeconds: frameTimeSeconds,
      previousTimeSeconds: Number.isFinite(previousTimeSeconds)
        ? previousTimeSeconds
        : null,
      timeSliderConnected,
      playbackConnected,
      playbackActive,
      schedulerFrameCount: Number.isFinite(
        Number(schedulerFrameState?.schedulerFrameCount)
      )
        ? Number(schedulerFrameState.schedulerFrameCount)
        : null,
      schedulerFrameIndex: Number.isFinite(
        Number(schedulerFrameState?.schedulerFrameIndex)
      )
        ? Number(schedulerFrameState.schedulerFrameIndex)
        : null,
      timeStateChangedByViewerControl:
        viewerTimeChangedSinceLastRuntimeFrame || playbackActive,
      playbackOrTimeSliderDrivesDirtyTimeState:
        timeSliderConnected || playbackConnected,
      dirtyTimeState: viewerTimeChangedSinceLastRuntimeFrame || playbackActive,
      dirtyCameraConstants: true
    };
    latestViewerProductionRuntimeTimeState = viewerTimeState;
    const currentCameraRuntimeSnapshot =
      buildViewerInteractiveCameraRuntimeSnapshot();
    const previousViewerProductionRuntimeCameraState =
      latestViewerProductionRuntimeCameraState;
    const cameraConstantsMaxAbsDelta =
      computeCameraConstantsMaxAbsDelta(
        previousViewerProductionRuntimeCameraState?.cameraSnapshot,
        currentCameraRuntimeSnapshot
      );
    const viewerCameraState = {
      source: 'viewer-interactive-camera-state',
      cameraSnapshot: currentCameraRuntimeSnapshot,
      cameraPosition: currentCameraRuntimeSnapshot.position,
      cameraQuaternion: currentCameraRuntimeSnapshot.quaternion,
      cameraFov: currentCameraRuntimeSnapshot.fov,
      cameraAspect: currentCameraRuntimeSnapshot.aspect,
      controlsTarget: currentCameraRuntimeSnapshot.controlsTarget,
      viewport,
      viewportStateConnectedToRuntime: true,
      cameraStateChangedByViewerControl:
        cameraConstantsMaxAbsDelta > 0,
      cameraConstantsChanged:
        cameraConstantsMaxAbsDelta > 0,
      cameraConstantsMaxAbsDelta,
      dirtyCameraConstants:
        cameraConstantsMaxAbsDelta > 0,
      dirtyCameraConstantsReason:
        cameraConstantsMaxAbsDelta > 0
          ? 'viewer-camera-control-change'
          : 'viewer-camera-clean-frame',
      dirtyViewport: false,
      dirtyViewportReason: 'viewport-unchanged',
      viewportChangedByProbe: false
    };
    latestViewerProductionRuntimeCameraState = viewerCameraState;
    const cameraSnapshot = {
      deterministicState: buildSlimDeterministicStateSummary(deterministicState),
      frameConstants: {
        frameIndex,
        timeSeconds: frameTimeSeconds,
        viewport,
        viewMatrix,
        projectionMatrix,
        viewProjectionMatrix
      },
      projectionContract: {
        source: 'viewer-lifecycle-camera-snapshot',
        contractMode: 'threejs-camera-matrix-frame-constants',
        viewMatrixProvided: Array.isArray(viewMatrix),
        projectionMatrixProvided: Array.isArray(projectionMatrix),
        viewProjectionMatrixProvided: Array.isArray(viewProjectionMatrix),
        viewportProvided: true,
        timeProvided: true,
        fullDatasetGpuResidencyRequired: false
      },
      viewport,
      timeSeconds: frameTimeSeconds,
      viewMatrix,
      projectionMatrix,
      viewProjectionMatrix,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      cameraPosition: camera.position.toArray(),
      cameraQuaternion: camera.quaternion.toArray(),
      controlsTarget: controls.target.toArray()
    };
    const viewerCanvasState = {
      provided: true,
      canvas,
      contextMode: 'webgpu-exclusive-lifecycle-requested',
      requestedBackendMode,
      allowViewerCanvasPresentation,
      webgl2FrameLifecycleSuppressed: true,
      finalCanvasPresentationTraceRecorder,
      viewport,
      schedulerFrameState,
      viewerTimeState,
      viewerCameraState
    };
    if (calledFromSchedulerFrameLoop) {
      latestViewerConnectedSchedulerRuntimeState = {
        schedulerFrameState: { ...schedulerFrameState },
        viewerTimeState: { ...viewerTimeState },
        viewerCameraState: { ...viewerCameraState }
      };
      recordViewerConnectedSchedulerTimeControlEvidence({
        viewerTimeState,
        schedulerFrameState,
        source: 'renderCurrentFrame-viewer-scheduler-time-state-change'
      });
    }
    const webgpuBackendViewerLifecycleIntegrationBoundary = enableViewerLoopHook
      ? buildWebGpuBackendViewerLifecycleIntegrationBoundary({
          requestedBackendMode,
          allowViewerCanvasPresentation,
          enableViewerLoopHook,
          renderLifecycleStage: 'renderCurrentFrame',
          viewerCanvasState,
          cameraSnapshot,
          adapterResult: null,
          adapterInvocationSource: 'viewer-render-lifecycle-hook-boundary'
        })
      : null;
    const normalToken = currentNormalScope();
    const policyRequest = schedulerFrameState?.requestMetadata?.compositingPolicyRequest ?? null;
    const inputSnapshot=observeInteractiveCamera();
    const frameSession=interactiveSession,frameRaw=raw,frameLoad=fileIO.getLoadGeneration();
    if(frameSession) {
      coverInteractiveInput(inputSnapshot);
      interactiveRequest={requestIdentity:schedulerFrameState?.requestIdentity,session:frameSession,
        raw:frameRaw,load:frameLoad,snapshot:inputSnapshot,primary:null};
    }
    const frameInteractive=frameSession ? await frameSession.latch(schedulerFrameState?.requestIdentity,{
      buildConfig:getVisibleBuildConfig(ui,buildRenderOverrides()),canvasWidth:canvas.width,canvasHeight:canvas.height,
      backgroundGray:Number(ui.bgGraySlider.value),
      productionResidentSelectionRequest:adoptedFrameArguments(raw).productionResidentSelectionRequest}) : null;
    if (frameInteractive) assertCurrentInteractiveFrame(frameSession,frameInteractive,frameRaw,frameLoad);
    interactiveFrame=frameInteractive;
    const requestedPolicy = resolveCompositingPolicy({request:policyRequest,normalScope:normalToken,
      interactiveScope:interactiveFrame,
      adoptedBundle:getAdoptedBundleContext(raw),requestIdentity:schedulerFrameState?.requestIdentity ?? null});
    captureAdmission.prepared(schedulerFrameState,requestedPolicy,raw,fileIO.getLoadGeneration());
    const cachedPolicy = latestRenderResult?.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract?.compositingPolicy;
    const normalHeartbeatMatches = (interactiveSession ? interactiveSession.canReuse(interactiveFrame) :
      normalCacheMatches(cachedPolicy,normalToken,currentNormalPublication())) &&
      (cachedPolicy == null || cachedPolicy.purpose === requestedPolicy.purpose && cachedPolicy.appliedMode === requestedPolicy.appliedMode);
    if (
      normalHeartbeatMatches && calledFromSchedulerFrameLoop &&
      backendImplementationKind === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
      shouldKeepWebGpuTileCompositorViewerLoopAlive() &&
      schedulerFrameState?.forceProductionUpdate !== true &&
      viewerTimeState.dirtyTimeState !== true
    ) {
      const heartbeatFrame = await runTileCompositorHeartbeatPresentationFrame({
        viewerCanvasState,
        animationFrameIndex: frameIndex,
        waitForRaf: false
      });
      if (frameInteractive) {
        assertCurrentInteractiveFrame(frameSession,frameInteractive,frameRaw,frameLoad);
        if (!frameSession.canReuse(frameInteractive) || heartbeatFrame.heartbeat?.presentationHeartbeatReady!==true)
          throw new Error('interactive:heartbeat-unavailable');
      }
      appendTileCompositorFinalPresentTraceRecord(heartbeatFrame);
      const heartbeat = heartbeatFrame.heartbeat;
      if (heartbeat?.presentationHeartbeatReady === true) {
        const traceRecords = snapshotTileCompositorFinalPresentTraceRecords();
        const tileCompositorViewerLoopPersistence =
          buildTileCompositorViewerLoopPersistenceContract({
            viewerLoopPersistenceRecords: traceRecords,
            viewerLoopPersistenceDelayMs: 16,
            viewerLoopFrameImplementationActive: true,
            frameImplementationRegisteredWithViewerLoop:
              enableViewerLoopHook === true &&
              webgpuBackendViewerLifecycleIntegrationBoundary
                ?.integrationBoundaryReady === true,
            expectedSampledRafCount:
              WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
            requiredSteadyStateRafCount:
              WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
            rafTraceCapturedBeforeCommandStart: traceRecords.length > 1,
            captureWaitedForSteadyStateRaf: false,
            captureSteadyStateWaitTimedOut:
              traceRecords.length <
              WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
            source:
              'scheduler RAF final presentation heartbeat reused cached WebGPU tile compositor output texture'
          });
        const renderResult = {
          ...latestRenderResult,
          webgpuTileCompositorViewerLoopPersistence:
            tileCompositorViewerLoopPersistence,
          executionSummary: {
            ...(latestRenderResult?.executionSummary ?? {}),
            frameIndex,
            webgpuTileCompositorPresentationHeartbeatReady: true,
            webgpuTileCompositorCompositorUpdateSkipped: true,
            finalPresentSource:
              heartbeatFrame.finalPresentRecord.finalPresentSource
          },
          limitedDrawRuntimeSummary: null
        };
        renderResult.webgpuProductionPresentationEvidence = {
          ...(latestRenderResult?.webgpuProductionPresentationEvidence ?? {}),
          schemaVersion: 'phase3-production-presentation-frame-evidence-v1',
          productionFrameCompleted: true,
          viewerCanvasPresented: true,
          knownNonblank:
            heartbeat?.compositorCurrentTextureReadbackNonZero === true
              ? true
              : latestRenderResult?.webgpuProductionPresentationEvidence
                  ?.knownNonblank ?? null,
          presentationSource:
            heartbeat?.currentTextureSource ??
            latestRenderResult?.webgpuProductionPresentationEvidence
              ?.presentationSource ??
            null,
          presentationTimestampMs: getNowMs(),
          completedAtMs: getNowMs()
        };
        latestRenderResult = renderResult;
        latestGpuCandidateShadowCompare = null;
        return renderResult;
      }
    }
    if(isFullAdoptedScene(raw)) {
      const result=await runNativeWebGpuProductionFrameFromViewerState({options,
        requestedWebGpuBackendMode:requestedBackendMode,allowViewerCanvasPresentation,enableViewerLoopHook:true});
      if(result.status!=='ok'||!result.fullNormalReceipt)throw Error('full-scene:normal-frame-failed');
      latestRenderResult=result;return result;
    }
    const backendFrameExecutorResult =
      webgpuBackendViewerLifecycleIntegrationBoundary
        ? await executeWebGpuBackendViewerFrame({
            requestedBackendMode,
            allowViewerCanvasPresentation,
            enableViewerLoopHook,
            invocationSource: 'renderCurrentFrame-viewer-backend-executor',
            frameIndex,
            integrationBoundary: webgpuBackendViewerLifecycleIntegrationBoundary,
            cameraSnapshot,
            viewerCanvasState,
            backendImplementationKind,
            runBackendFrame: ({
              executorContract,
              runnerContract,
              backendImplementationKind: selectedBackendImplementationKind,
              implementationContract,
              frameInputContract,
              frameConstantsContract,
              uniformResourcePreparationContract,
              uniformResourceLifecycleContract
            }) =>
              selectedBackendImplementationKind ===
              WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION
                ? runNativeWebGpuProductionFrameFromViewerState({
                    options,
                    requestedWebGpuBackendMode: requestedBackendMode,
                    allowViewerCanvasPresentation,
                    enableViewerLoopHook: true,
                    metadataOverrides: {
                      captureSource: 'viewer-backend-frame-executor',
                      phase: 'phase3-step118',
                      renderLifecycleStage: 'renderCurrentFrame',
                      invocationSource:
                        'renderCurrentFrame-viewer-backend-executor',
                      selectedBackendImplementationKind,
                      backendExecutorRequest: {
                        executorContract,
                        runnerContract,
                        implementationContract,
                        frameInputContract,
                        frameConstantsContract,
                        uniformResourcePreparationContract,
                        uniformResourceLifecycleContract
                      }
                    }
                  })
                : runWebGpuVisibleRecordDryRunFromViewerState({
                options: {
                  ...options,
                  ensureCurrentFrame: false,
                  webgpuBackendMode: requestedBackendMode,
                  webgpuBackendImplementation: 'webgpu-visible-record-dry-run-runtime',
                  webgpuAllowViewerCanvasPresentation: allowViewerCanvasPresentation,
                  webgpuBackendViewerLoopHook: true,
                  webgpuBackendViewerLifecycleInvocationSource:
                    'renderCurrentFrame-viewer-backend-executor',
                  webgpuBackendViewerLifecycleControlledExecution: true,
                  comparisonMode:
                    options.comparisonMode ??
                    (backendImplementationKind ===
                    'webgpu-normal-backend-frame-implementation'
                      ? 'phase3-step78-true-webgpu-visible-record-path'
                      : backendImplementationKind ===
                        WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION
                        ? 'phase3-step98-viewer-connected-interactive-scheduler'
                      : 'phase3-step61-viewer-backend-runtime-runner')
                },
                requestedWebGpuBackendMode: requestedBackendMode,
                allowViewerCanvasPresentation,
                enableViewerLoopHook: true,
                useExclusiveWebGpuFrameLifecycle: true,
                debugRender: {
                  renderResult: latestRenderResult,
                  attempts: [
                    {
                      stage: 'viewer-backend-frame-executor-direct-run',
                      reason:
                        'renderCurrentFrame invokes the WebGPU backend runtime runner through the executor boundary'
                    }
                  ]
                },
                metadataOverrides: {
                  captureSource: 'viewer-backend-frame-executor',
                  phase:
                    backendImplementationKind ===
                    'webgpu-normal-backend-frame-implementation'
                      ? 'phase3-step78'
                      : backendImplementationKind ===
                        WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION
                        ? 'phase3-step98'
                      : 'phase3-step61',
                  renderLifecycleStage: 'renderCurrentFrame',
                  invocationSource: 'renderCurrentFrame-viewer-backend-executor',
                  controlledExecutionRequested: true,
                  selectedBackendImplementationKind,
                  validationOracleBackendImplementationKind:
                    'webgpu-visible-record-dry-run-runtime',
                  backendExecutorRequest: {
                    executorContract,
                    runnerContract,
                    implementationContract,
                    frameInputContract,
                    frameConstantsContract,
                    uniformResourcePreparationContract,
                    uniformResourceLifecycleContract
                  }
                }
              })
          })
        : null;
    async function runTileCompositorViewerLoopPersistenceFrame({
      animationFrameIndex,
      executorFrameIndex
    }) {
      if (
        !webgpuBackendViewerLifecycleIntegrationBoundary ||
        backendImplementationKind !== WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION
      ) {
        return null;
      }
      await waitForAnimationFrameBoundary();
      return executeWebGpuBackendViewerFrame({
        requestedBackendMode,
        allowViewerCanvasPresentation,
        enableViewerLoopHook,
        invocationSource:
          'renderCurrentFrame-viewer-loop-tile-compositor-persistence',
        frameIndex: executorFrameIndex,
        integrationBoundary: webgpuBackendViewerLifecycleIntegrationBoundary,
        cameraSnapshot,
        viewerCanvasState,
        backendImplementationKind,
        runBackendFrame: ({
          executorContract,
          runnerContract,
          backendImplementationKind: selectedBackendImplementationKind,
          implementationContract,
          frameInputContract,
          frameConstantsContract,
          uniformResourcePreparationContract,
          uniformResourceLifecycleContract
        }) =>
          selectedBackendImplementationKind ===
          WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION
            ? runNativeWebGpuProductionFrameFromViewerState({
                options,
                requestedWebGpuBackendMode: requestedBackendMode,
                allowViewerCanvasPresentation,
                enableViewerLoopHook: true,
                metadataOverrides: {
                  captureSource: 'viewer-loop-tile-compositor-persistence',
                  phase: 'phase3-step118',
                  renderLifecycleStage: 'renderCurrentFrame',
                  invocationSource:
                    'renderCurrentFrame-viewer-loop-tile-compositor-persistence',
                  selectedBackendImplementationKind,
                  backendExecutorRequest: {
                    executorContract,
                    runnerContract,
                    implementationContract,
                    frameInputContract,
                    frameConstantsContract,
                    uniformResourcePreparationContract,
                    uniformResourceLifecycleContract
                  }
                }
              })
            : runWebGpuVisibleRecordDryRunFromViewerState({
            options: {
              ...options,
              ensureCurrentFrame: false,
              webgpuBackendMode: requestedBackendMode,
              webgpuBackendImplementation: 'webgpu-visible-record-dry-run-runtime',
              webgpuAllowViewerCanvasPresentation: allowViewerCanvasPresentation,
              webgpuBackendViewerLoopHook: true,
              webgpuBackendViewerLifecycleInvocationSource:
                'renderCurrentFrame-viewer-loop-tile-compositor-persistence',
              webgpuBackendViewerLifecycleControlledExecution: true,
      comparisonMode: 'phase3-step98-viewer-connected-interactive-scheduler'
            },
            requestedWebGpuBackendMode: requestedBackendMode,
            allowViewerCanvasPresentation,
            enableViewerLoopHook: true,
            useExclusiveWebGpuFrameLifecycle: true,
            debugRender: {
              renderResult: latestRenderResult,
              attempts: [
                {
                  stage: 'viewer-loop-tile-compositor-persistence-frame',
                  animationFrameIndex,
                  reason:
                    'viewer loop re-runs the WebGPU tile compositor frame implementation across animation frames'
                }
              ]
            },
            metadataOverrides: {
              captureSource: 'viewer-loop-tile-compositor-persistence',
              phase: 'phase3-step98',
              renderLifecycleStage: 'renderCurrentFrame',
              invocationSource:
                'renderCurrentFrame-viewer-loop-tile-compositor-persistence',
              controlledExecutionRequested: true,
              selectedBackendImplementationKind,
              validationOracleBackendImplementationKind:
                'webgpu-visible-record-dry-run-runtime',
              backendExecutorRequest: {
                executorContract,
                runnerContract,
                implementationContract,
                frameInputContract,
                frameConstantsContract,
                uniformResourcePreparationContract,
                uniformResourceLifecycleContract
              }
            }
          })
      });
    }

    const viewerLoopPersistenceStart =
      getNowMs();
    const viewerLoopPersistenceRecords = [];
    const initialFrameImplementationContract =
      backendFrameExecutorResult?.backendFrameResult
        ?.webgpuTileCompositorFrameImplementation ?? null;
    const useViewerLoopPresentationHeartbeat =
      backendImplementationKind === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
      shouldKeepWebGpuTileCompositorViewerLoopAlive();
    if (
      backendImplementationKind === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
      initialFrameImplementationContract?.frameImplementationSelected === true &&
      initialFrameImplementationContract?.frameImplementationExecuted === true
    ) {
      appendTileCompositorFinalPresentTraceRecord(
        buildTileCompositorUpdatePresentTraceRecord({
          frameImplementationContract: initialFrameImplementationContract,
          frameIndex
        })
      );
    }
    if (
      useViewerLoopPresentationHeartbeat &&
      backendImplementationKind === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
      initialFrameImplementationContract?.frameImplementationSelected === true &&
      initialFrameImplementationContract?.frameImplementationExecuted === true &&
      initialFrameImplementationContract
        ?.currentTextureUsesWebGpuTileCompositorOutput === true
    ) {
      for (
        let animationFrameIndex = 0;
        animationFrameIndex < WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT;
        animationFrameIndex += 1
      ) {
        const heartbeatFrame =
          await runTileCompositorHeartbeatPresentationFrame({
            viewerCanvasState,
            animationFrameIndex,
            waitForRaf: true
          });
        if (frameInteractive) {
          assertCurrentInteractiveFrame(frameSession,frameInteractive,frameRaw,frameLoad);
          if (heartbeatFrame.heartbeat?.presentationHeartbeatReady!==true)
            throw new Error('interactive:heartbeat-unavailable');
        }
        viewerLoopPersistenceRecords.push(heartbeatFrame);
        appendTileCompositorFinalPresentTraceRecord(heartbeatFrame);
      }
    } else if (
      !useViewerLoopPresentationHeartbeat &&
      backendImplementationKind === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
      initialFrameImplementationContract?.frameImplementationSelected === true &&
      initialFrameImplementationContract?.frameImplementationExecuted === true &&
      initialFrameImplementationContract
        ?.currentTextureUsesWebGpuTileCompositorOutput === true
    ) {
      for (
        let animationFrameIndex = 0;
        animationFrameIndex < WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT;
        animationFrameIndex += 1
      ) {
        const persistenceResult =
          await runTileCompositorViewerLoopPersistenceFrame({
            animationFrameIndex,
            executorFrameIndex: frameIndex + animationFrameIndex + 1
          });
        const contract =
          persistenceResult?.backendFrameResult?.webgpuTileCompositorFrameImplementation ??
          null;
        const persistenceFrame = {
          heartbeat: {
            presentationHeartbeatReady:
              contract?.currentTextureUsesWebGpuTileCompositorOutput === true,
            currentTextureUsesWebGpuTileCompositorOutput:
              contract?.currentTextureUsesWebGpuTileCompositorOutput === true,
            compositorCurrentTextureReadbackNonZero:
              contract?.currentTextureReadbackMatchesCompositorOutput === true,
            presentationSampleFrameCount:
              contract?.presentationSampleFrameCount ?? 0,
            presentationNonBlankFrameCount:
              contract?.presentationNonBlankFrameCount ?? 0,
            presentationBlankFrameCount:
              contract?.presentationBlankFrameCount ?? 0,
            presentationAllSampledFramesNonBlank:
              contract?.presentationAllSampledFramesNonBlank === true,
            compositorOutputPresentedEverySampledFrame:
              contract?.compositorOutputPresentedEverySampledFrame === true,
            webgpuDeviceConsistencyReady:
              contract?.webgpuDeviceConsistencyReady === true,
            presentationDeviceMatchesCompositorDevice:
              contract?.presentationDeviceMatchesCompositorDevice === true,
            currentTextureViewFreshPerPresentation:
              contract?.currentTextureViewFreshPerPresentation === true,
            currentTextureSource: contract?.currentTextureSource ?? null
          },
          finalPresentRecord: {
            rafIndex: animationFrameIndex,
            timestamp: getNowMs(),
            finalPresentSource:
              contract?.currentTextureUsesWebGpuTileCompositorOutput === true
                ? 'tile-compositor-update-present'
                : 'unknown',
            finalPresentSourceDetail:
              contract?.reason ?? 'viewer-loop-backend-rerun',
            presentedByTileCompositorUpdate:
              contract?.currentTextureUsesWebGpuTileCompositorOutput === true,
            presentedByTileCompositorHeartbeat: false,
            presentedByNormalBackend: false,
            presentedByWebgl2Fallback: false,
            presentedByDebugClear: false,
            presentedByCanvasClear: false,
            presentedByNoOp: false,
            presentedByUnknown:
              contract?.currentTextureUsesWebGpuTileCompositorOutput !== true,
            currentTextureSource: contract?.currentTextureSource ?? null,
            nonzeroPixelRatio: contract?.presentationNonzeroPixelRatioMin ?? 0,
            frameHash: null,
            deviceConsistent: contract?.webgpuDeviceConsistencyReady === true,
            contextConfiguredThisFrame: false,
            presentationSubmitted:
              contract?.currentTextureUsesWebGpuTileCompositorOutput === true,
            queueSubmitFailureDetected:
              contract?.queueSubmitFailureDetected === true
          }
        };
        viewerLoopPersistenceRecords.push(persistenceFrame);
        appendTileCompositorFinalPresentTraceRecord(persistenceFrame);
      }
    }
    const traceRecords = snapshotTileCompositorFinalPresentTraceRecords();
    const enoughSteadyStateTrace =
      traceRecords.filter(
        (record) =>
          record?.finalPresentRecord?.finalPresentSource ===
            'tile-compositor-heartbeat-present' ||
          record?.finalPresentRecord?.finalPresentSource ===
            'tile-compositor-update-present'
      ).length >= WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT;
    const viewerLoopPersistenceDelayMs =
      getNowMs() - viewerLoopPersistenceStart;
    const viewerLoopFrameImplementationActive =
      backendImplementationKind === WEBGPU_TILE_COMPOSITOR_FRAME_IMPLEMENTATION &&
      initialFrameImplementationContract?.frameImplementationSelected === true &&
      initialFrameImplementationContract?.frameImplementationExecuted === true &&
      initialFrameImplementationContract
        ?.currentTextureUsesWebGpuTileCompositorOutput === true &&
      initialFrameImplementationContract
        ?.currentTextureReadbackMatchesCompositorOutput === true;
    const frameImplementationRegisteredWithViewerLoop =
      viewerLoopFrameImplementationActive &&
      enableViewerLoopHook === true &&
      webgpuBackendViewerLifecycleIntegrationBoundary?.integrationBoundaryReady === true &&
      shouldKeepWebGpuTileCompositorViewerLoopAlive();
    const tileCompositorViewerLoopPersistence =
      buildTileCompositorViewerLoopPersistenceContract({
        viewerLoopPersistenceRecords: traceRecords,
        viewerLoopPersistenceDelayMs,
        viewerLoopFrameImplementationActive,
        frameImplementationRegisteredWithViewerLoop,
        expectedSampledRafCount:
          WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
        requiredSteadyStateRafCount:
          WEBGPU_TILE_COMPOSITOR_VIEWER_LOOP_PERSISTENCE_FRAME_COUNT,
        rafTraceCapturedBeforeCommandStart:
          traceRecords.length > viewerLoopPersistenceRecords.length,
        captureWaitedForSteadyStateRaf: viewerLoopPersistenceRecords.length > 0,
        captureSteadyStateWaitTimedOut: !enoughSteadyStateTrace,
        source:
          'renderCurrentFrame sampled final present source ownership from viewer RAF trace ring buffer'
      });
    const webgpuBackendViewerFrameExecutor =
      backendFrameExecutorResult?.summary ?? null;
    const webgpuBackendViewerFramePresentationPass =
      webgpuBackendViewerFrameExecutor?.webgpuBackendViewerFramePresentationPass ??
      webgpuBackendViewerFrameExecutor?.viewerFramePresentationPassContract ??
      null;
    const webgpuBackendViewerLifecycleControlledExecution =
      backendFrameExecutorResult?.controlledExecution ??
      (webgpuBackendViewerLifecycleIntegrationBoundary
        ? buildWebGpuBackendViewerLifecycleControlledExecution({
            integrationBoundary: webgpuBackendViewerLifecycleIntegrationBoundary,
            adapterResult: null,
            invocationRequested:
              webgpuBackendViewerLifecycleIntegrationBoundary.integrationBoundaryReady === true,
            invocationSource: 'renderCurrentFrame-viewer-backend-executor-unavailable',
            webgl2FrameLifecycleSuppressed: true,
            cameraSnapshot
          })
        : null);
    const renderResult = {
      status: 'webgpu-exclusive-frame-lifecycle-pending',
      reason:
        'webgpu-exclusive mode owns the viewer canvas lifecycle; WebGL2 render frame is suppressed',
      webgpuExclusiveFrameLifecyclePending: true,
      webgpuBackendViewerLifecycleIntegrationBoundary,
      webgpuBackendViewerLifecycleControlledExecution,
      webgpuBackendViewerFrameExecutor,
      webgpuBackendViewerFramePresentationPass,
      webgpuTileCompositorViewerLoopPersistence:
        tileCompositorViewerLoopPersistence,
      productionResidentWorksetContract:
        backendFrameExecutorResult?.backendFrameResult
          ?.productionResidentWorksetContract ?? null,
      webgpuProductionFrameDataPathContract:
        backendFrameExecutorResult?.backendFrameResult
          ?.webgpuProductionFrameDataPathContract ?? null,
      drawPathSummary: {
        requestedPath: 'webgpu-exclusive',
        actualPath:
          webgpuBackendViewerFrameExecutor?.executorReady
            ? 'webgpu-exclusive-viewer-backend-frame-executor'
            : webgpuBackendViewerLifecycleControlledExecution?.controlledExecutionReady
              ? 'webgpu-exclusive-controlled-backend-frame-executed'
              : webgpuBackendViewerLifecycleIntegrationBoundary?.integrationBoundaryReady
                ? 'webgpu-exclusive-viewer-loop-hook-ready'
                : 'webgpu-exclusive-pending'
      },
      executionSummary: {
        backendMode: 'webgpu-exclusive',
        webgl2FrameSuppressed: true,
        displayConnectionImplemented: false,
        frameIndex: webgpuBackendViewerFrameExecutor?.executorContract?.frameIndex ?? 0,
        webgpuBackendViewerLoopHookEnabled: enableViewerLoopHook,
        webgpuBackendViewerLoopHookReady:
          webgpuBackendViewerLifecycleIntegrationBoundary?.integrationBoundaryReady === true,
        webgpuBackendViewerFrameExecutorReady:
          webgpuBackendViewerFrameExecutor?.executorReady === true,
        webgpuBackendImplementation: backendImplementationKind,
        webgpuBackendViewerLifecycleControlledExecutionReady:
          webgpuBackendViewerLifecycleControlledExecution?.controlledExecutionReady === true,
        webgpuBackendViewerLifecycleControlledInvocationCount:
          webgpuBackendViewerLifecycleControlledExecution?.invocationCount ?? 0,
        webgpuBackendViewerLifecycleControlledSubmittedFrameCount:
          webgpuBackendViewerLifecycleControlledExecution?.submittedFrameCount ?? 0
      },
      limitedDrawRuntimeSummary: null
    };
    if(frameInteractive)rememberInteractiveFailure(frameInteractive.requestIdentity,
      backendFrameExecutorResult?.executionError,'runner');
    renderResult.webgpuProductionPresentationEvidence =
      buildWebGpuProductionPresentationFrameEvidence({
        backendFrameResult: backendFrameExecutorResult?.backendFrameResult ?? null,
        renderResult,
        completedAtMs: getNowMs()
      });
    if (frameInteractive) {
      assertCurrentInteractiveFrame(frameSession,frameInteractive,frameRaw,frameLoad);
      if (!frameSession.completed(frameInteractive,
          renderResult.webgpuProductionFrameDataPathContract?.productionEvaluationInputContract))
        throw new Error('interactive:completion-rejected');
    }
    latestRenderResult = renderResult;
    latestGpuCandidateShadowCompare = null;
    return renderResult;
  }
  ensureGpu();
  const renderResult = await renderGpuFrame({
    raw,
    gpu: getGpu(),
    canvas,
    camera,
    controls,
    ui,
    tokenRef: options.isolatedTokenRef ? { value: 0 } : tokenRef,
    infoEl: ui.info,
    interactionOverride: buildRenderOverrides(),
    deterministicStateSummary: buildDeterministicStateSummary(),
    latestGpuCandidateShadowCompare
  });
  if (renderResult || !options.preservePreviousOnNull) {
    latestRenderResult = renderResult;
  }
  if (renderResult) {
    const shadowOptions = buildGpuCandidateShadowOptionsFromQuery(deterministicQueryState);
    if (isGpuCandidateShadowCompareEnabled(shadowOptions)) {
      latestGpuCandidateShadowCompare = await runGpuCandidateShadowCompareForRender(renderResult, {
        ...shadowOptions,
        trigger: 'render-current-frame',
        comparisonMode: 'gpu-candidate-shadow-compare-runtime-query'
      });
    } else {
      latestGpuCandidateShadowCompare = null;
    }
  } else if (!options.preservePreviousOnNull) {
    latestGpuCandidateShadowCompare = null;
  }

  if (renderResult && typeof renderResult.debugText === 'string') {
    refreshLatestDebugText(renderResult.debugText);
  } else if (renderResult && typeof renderResult.infoText === 'string') {
    refreshLatestDebugText(renderResult.infoText);
  } else if (!options.preservePreviousOnNull) {
    refreshLatestDebugText();
  }

  return renderResult;
}

async function captureFrame(options = {}) {
  const download = options.download !== false;
  const fileName = sanitizeSnapshotFileName(options.name);

  try {
    await renderCurrentFrame();
    const snapshotCanvas = captureSnapshotCanvasFromGpu(getGpu());
    const blob = await captureBlobFromCanvas(snapshotCanvas, fileName, download);
    lastSnapshotSummary = {
      available: true,
      source: 'webgl-default-framebuffer-readpixels',
      renderWaitMode: 'direct-render-await',
      status: 'success',
      reason: 'none'
    };

    return {
      blob,
      fileName,
      source: lastSnapshotSummary.source,
      renderWaitMode: lastSnapshotSummary.renderWaitMode,
      status: lastSnapshotSummary.status,
      reason: lastSnapshotSummary.reason,
      deterministicState: buildDeterministicStateSummary(),
      lastRenderResultSummary: buildRenderResultInspectionSummary(latestRenderResult),
      debugText: refreshLatestDebugText(),
      lastRenderResult: latestRenderResult
    };
  } catch (error) {
    lastSnapshotSummary = {
      available: true,
      source: 'webgl-default-framebuffer-readpixels',
      renderWaitMode: 'direct-render-await',
      status: 'failure',
      reason: error?.message ?? 'unknown-snapshot-error'
    };
    throw error;
  }
}

async function inspectActiveSplat(options = {}) {
  const ensureCurrentFrame = options.ensureCurrentFrame !== false;
  const renderResult = ensureCurrentFrame || !latestRenderResult
    ? await renderCurrentFrame()
    : latestRenderResult;

  const gpu = getGpu();
  const gl = gpu?.gl;
  if (!gl) {
    throw new Error('inspectActiveSplat failed: WebGL renderer is not ready');
  }

  const inspectSource = normalizeInspectSource(
    options.inspectSource ?? deterministicQueryState.inspectSource,
    'auto'
  );
  const outputMode = normalizeInspectJsonMode(
    options.outputMode ?? options.inspectJsonMode ?? deterministicQueryState.inspectJsonMode,
    'slim'
  );
  const candidates = buildInspectableScreenSpaceCandidates(renderResult, inspectSource);
  if (candidates.length <= 0) {
    throw new Error('inspectActiveSplat failed: no inspectable screen-space payloads available');
  }

  const attempts = [];
  for (const candidate of candidates) {
    if (!candidate.screenSpace && !candidate.inspectData) {
      attempts.push(buildInspectAttemptRecord(candidate));
      continue;
    }

    let inspection;
    if (candidate.inspectMethod === 'tile-composite-packed-batches') {
      inspection = inspectPackedInterleavedTileCompositeItem(candidate.inspectData, options);
    } else {
      inspection = inspectGpuPackedPayloadItem(gl, candidate.screenSpace, options);
    }
    const inspectionWithSource = {
      ...inspection,
      drawPath: candidate.actualDrawPath,
      inspectedSourceSpace: candidate.source,
      inspectedSourceReason: candidate.reason
    };
    attempts.push(buildInspectAttemptRecord(candidate, inspection));
    if (inspection.ok) {
      return outputMode === 'full'
        ? buildFullInspectResult({
            inspection: inspectionWithSource,
            renderResult,
            attempts,
            requestedSource: inspectSource,
            outputMode,
            inspectedCandidate: candidate
          })
        : buildSlimInspectResult({
            inspection: inspectionWithSource,
            renderResult,
            attempts,
            requestedSource: inspectSource,
            outputMode,
            inspectedCandidate: candidate
          });
    }
  }

  const failedInspection = {
    ok: false,
    failureReason: 'inspect-no-usable-payload-source'
  };
  return outputMode === 'full'
    ? buildFullInspectResult({
        inspection: failedInspection,
        renderResult,
        attempts,
        requestedSource: inspectSource,
        outputMode,
        inspectedCandidate: null
      })
    : buildSlimInspectResult({
        inspection: failedInspection,
        renderResult,
        attempts,
        requestedSource: inspectSource,
        outputMode,
        inspectedCandidate: null
      });
}

function getFinalCanvasPresentationBoundarySnapshot(options = {}) {
  const initialSnapshot = initialProductionPresentationRecorder.getSnapshot();
  const boundaryKind = options.boundaryKind ?? 'url-only';
  const useInitialDefaults = boundaryKind === 'url-only';
  return finalCanvasPresentationTraceRecorder.getSnapshot({
    ...options,
    boundaryKind,
    boundaryTimestampMs: options.boundaryTimestampMs ?? getNowMs(),
    expectedRequestIdentity:
      options.expectedRequestIdentity ??
      (useInitialDefaults ? initialSnapshot.initialRequestIdentity : null),
    expectedGeneration:
      options.expectedGeneration ??
      (useInitialDefaults ? initialSnapshot.initialProductionGeneration : null),
    expectedFrameIdentity:
      options.expectedFrameIdentity ??
      (useInitialDefaults ? initialSnapshot.initialFrameIdentity : null)
  });
}

function getProductionRuntimeSelectionContract() {
  const finalCanvasRuntimeSnapshot =
    finalCanvasPresentationTraceRecorder.getRuntimeStateSnapshot();
  return buildProductionRuntimeSelectionContract({
    queryState: deterministicQueryState,
    latestFinalCanvasEvent: finalCanvasRuntimeSnapshot.latestEvent ?? null,
    snapshotTakenAtMs: finalCanvasRuntimeSnapshot.snapshotTakenAtMs
  });
}

function getSynchronousCommandStartFence() {
  const commandStartTimestampMs = getNowMs();
  const schedulerSnapshot = scheduler.getSynchronousSnapshot();
  const initialPresentationSnapshot =
    initialProductionPresentationRecorder.getSnapshot();
  const finalCanvasRuntimeSnapshot =
    finalCanvasPresentationTraceRecorder.getRuntimeStateSnapshot();
  const expectedInitialRequestIdentity =
    initialPresentationSnapshot.initialRequestIdentity ?? null;
  const urlOnlyFinalPresentation =
    finalCanvasPresentationTraceRecorder.getSnapshot({
      boundaryKind: 'url-only-synchronous-command-start-fence',
      boundaryTimestampMs: commandStartTimestampMs,
      expectedRequestIdentity: expectedInitialRequestIdentity,
      expectedGeneration:
        initialPresentationSnapshot.initialProductionGeneration ?? null,
      expectedFrameIdentity:
        initialPresentationSnapshot.initialFrameIdentity ?? null,
      requiredSteadyStateEventCount: 1,
      requireCanvasWritePathCoverage: true,
      requireQuiescence: true,
      canvasWritePathCoverage:
        finalCanvasRuntimeSnapshot.canvasWritePathCoverage ?? null,
      quiescenceEvidence:
        finalCanvasRuntimeSnapshot.quiescenceObservation ?? null
    });
  return structuredClone({
    schemaVersion: 'phase3-synchronous-command-start-fence-v1',
    source: 'common-viewer-debug-synchronous-command-boundary',
    commandStartTimestampMs,
    canonicalBoundary: {
      finalCanvasEventSequence:
        finalCanvasRuntimeSnapshot.latestEventSequence ?? 0,
      finalCanvasEventIdentity:
        finalCanvasRuntimeSnapshot.latestEventIdentity ?? null,
      schedulerLatestRequestSequence:
        schedulerSnapshot.latestRequestSequence ?? 0,
      schedulerLatestRequestIdentity:
        schedulerSnapshot.latestRequestIdentity ?? null
    },
    schedulerSnapshot,
    productionRuntimeContract: buildProductionRuntimeSelectionContract({
      queryState: deterministicQueryState,
      latestFinalCanvasEvent: finalCanvasRuntimeSnapshot.latestEvent ?? null,
      snapshotTakenAtMs: commandStartTimestampMs
    }),
    initialPresentationSnapshot,
    finalCanvasRuntimeSnapshot,
    urlOnlyFinalPresentation,
    initialRequestPresentationIdentityChain: {
      initialRequestIdentity: expectedInitialRequestIdentity,
      initialRequestSource:
        initialPresentationSnapshot.initialScheduleSource ?? null,
      productionSourceRequestIdentity:
        initialPresentationSnapshot.initialProductionSourceRequestIdentity ?? null,
      productionGeneration:
        initialPresentationSnapshot.initialProductionGeneration ?? null,
      compositorGeneration:
        initialPresentationSnapshot.initialCompositorGeneration ?? null,
      presentedGeneration:
        initialPresentationSnapshot.initialPresentedGeneration ?? null,
      finalCanvasSourceRequestIdentity:
        urlOnlyFinalPresentation.finalSourceRequestIdentity ?? null,
      finalCanvasEventIdentity:
        urlOnlyFinalPresentation.finalCanvasEventIdentity ?? null,
      frameIdentity: urlOnlyFinalPresentation.finalFrameIdentity ?? null,
      requestToProductionIdentityMatches:
        expectedInitialRequestIdentity != null &&
        initialPresentationSnapshot.initialProductionSourceRequestIdentity != null
          ? expectedInitialRequestIdentity ===
              initialPresentationSnapshot.initialProductionSourceRequestIdentity
          : null,
      requestToFinalCanvasIdentityMatches:
        expectedInitialRequestIdentity != null &&
        urlOnlyFinalPresentation.finalSourceRequestIdentity != null
          ? expectedInitialRequestIdentity ===
              urlOnlyFinalPresentation.finalSourceRequestIdentity
          : null
    },
    synchronousReadOnlyFence: true,
    capturedInSingleJavaScriptTurn: true,
    asyncOperationBeforeFence: false,
    mutationBeforeFence: false,
    renderScheduledByFence: false,
    readinessWaitPerformedByFence: false,
    sceneRetryPerformedByFence: false,
    gpuReadbackPerformedByFence: false,
    canvasWritePerformedByFence: false
  });
}

async function waitForFinalCanvasPresentationQuiescence(options = {}) {
  const timeoutMs = Math.max(0, Number(options.timeoutMs ?? 2000));
  const pollIntervalMs = Math.max(1, Number(options.pollIntervalMs ?? 25));
  const requiredConsecutive = Math.max(
    2,
    Math.round(Number(options.requiredConsecutive ?? 3))
  );
  const startedAtMs = getNowMs();
  let observation = null;
  do {
    observation = finalCanvasPresentationTraceRecorder.observeQuiescence({
      schedulerSnapshot: scheduler.getSynchronousSnapshot(),
      requiredConsecutive
    });
    if (observation.quiescent === true) break;
    if (getNowMs() - startedAtMs >= timeoutMs) break;
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  } while (true);
  const completedAtMs = getNowMs();
  const timedOut = observation?.quiescent !== true;
  const boundary = getFinalCanvasPresentationBoundarySnapshot({
    ...options,
    boundaryTimestampMs: completedAtMs,
    requiredSteadyStateEventCount: 1,
    requireCanvasWritePathCoverage: true,
    requireQuiescence: true,
    quiescenceEvidence: observation
  });
  return {
    ...boundary,
    quiescenceTimedOut: timedOut,
    quiescenceObservation: observation,
    passiveQuiescenceObservation: {
      requestedProductionFrame: false,
      scheduledRender: false,
      changedCamera: false,
      changedTime: false,
      performedGpuReadback: false,
      wroteCanvas: false,
      timerUsedOnlyAsObservationWindow: true,
      timeoutMs,
      pollIntervalMs,
      startedAtMs,
      completedAtMs
    }
  };
}

async function waitForFinalCanvasPresentationSteadyState(options = {}) {
  const requestedRafCount = Number(options.requiredRafCount ?? 8);
  const requiredRafCount = Math.max(
    1,
    Math.round(Number.isFinite(requestedRafCount) ? requestedRafCount : 8)
  );
  const startedAtMs = getNowMs();
  for (let index = 0; index < requiredRafCount; index += 1) {
    await waitForAnimationFrameBoundary();
  }
  const completedAtMs = getNowMs();
  return {
    ...getFinalCanvasPresentationBoundarySnapshot({
      ...options,
      boundaryTimestampMs: completedAtMs
    }),
    passiveSteadyStateObservation: {
      requestedProductionFrame: false,
      scheduledRender: false,
      changedCamera: false,
      changedTime: false,
      performedGpuReadback: false,
      wroteCanvas: false,
      waitedRafCount: requiredRafCount,
      startedAtMs,
      completedAtMs
    }
  };
}

function installViewerDebugApi() {
  const runPopulationAlignedSemanticComparison = () => {
    const productionEvaluationInputContract =
      latestRenderResult?.webgpuProductionFrameDataPathContract
        ?.productionEvaluationInputContract ?? null;
    return populationSemanticComparisonController
      .runPopulationAlignedSemanticComparison({
        raw,
        productionEvaluationInputContract
      });
  };
  window.gpuViewerDebug = {
    getInteractiveCaptureRequest,
    observeInteractiveCurrent,
    getInteractiveOperationState,
    ...continuousDiagnostics?.controls,
    getInteractiveRequestedInput: () => interactiveFrame ? structuredClone(interactiveFrame.request) : null,
    getNormalStartupEvidence: () => structuredClone(normalInitialFrame),
    getNormalAdoptedScene: () => { currentNormalScope(); return currentNormalPublication() ? raw : null; },
    loadAdoptedBundle: (options) => fileIO.loadAdoptedBundle(options),
    captureFrame,
    compareSingleSplat: (input = {}) => computeGaussianDebugState(input),
    inspectActiveSplat,
    inspectActiveSplatSlim: (options = {}) => inspectActiveSplat({
      ...options,
      outputMode: 'slim'
    }),
    inspectActiveSplatFull: (options = {}) => inspectActiveSplat({
      ...options,
      outputMode: 'full'
    }),
    getDefaultSingleSplatCompareInput: () => structuredClone(DEFAULT_SINGLE_SPLAT_COMPARE_INPUT),
    getDeterministicState: () => buildDeterministicStateSummary(),
    getCameraDebugState,
    sampleCurrentFramebufferStats,
    captureCurrentDebugBundle,
    waitForViewerDebugDataReady,
    captureRepresentativeActualPayloadDebug,
    inspectPackedPayloadForIndices: captureRepresentativeActualPayloadDebug,
    downloadJsonDebug,
    downloadRepresentativeActualPayloadCompareJson: async (input = {}, fileName = 'step90_representative_actual_payload_compare.json') => {
      const result = await captureRepresentativeActualPayloadDebug(input);
      return {
        result,
        download: downloadJsonDebug(result, fileName)
      };
    },
    saveRepresentativeActualPayloadOverlayPng,
    captureTileAccumulationDebug,
    captureRepresentativePixelAccumulationDebug: captureTileAccumulationDebug,
    saveTileAccumulationDebugOverlayPng,
    captureViewerPayloadIndexAssociationDebug,
    downloadViewerPayloadIndexAssociationDebugJson: async (input = {}, fileName = 'step90_viewer_payload_index_association_debug.json') => {
      const result = await captureViewerPayloadIndexAssociationDebug(input);
      return {
        result,
        download: downloadJsonDebug(result, fileName)
      };
    },
    captureVisibleComparisonDebug,
    captureCandidateComparisonDebug,
    captureCandidateSubsetComparisonDebug,
    captureGpuCandidateSubsetComparisonDebug,
    captureGpuCandidateFilterComparisonDebug,
    captureGpuCandidateDryRunVisibleComparisonDebug,
    captureGpuCandidateScreenCoarseDryRunVisibleComparisonDebug,
    captureGpuCandidateScreenCoarseSweepComparisonDebug,
    captureGpuVisibleRecordDryRunDebug,
    captureGpuRawVisibleRecordDryRunDebug,
    captureWebGpuVisibleRecordDryRunDebug,
    captureWebGpuRenderStateManifestDebug,
    captureGpuCandidateShadowCompareDebug,
    captureGpuCandidateSourceCompareDebug,
    captureGpuCandidateScreenCoarseCompareDebug,
    captureGpuCandidateCoverageDebug,
    captureGpuCandidateRuntimeSummaryDebug: buildGpuCandidateRuntimeDebugSummary,
    captureLiveSameStateTileAndAssociationDebug,
    downloadLiveSameStateTileAndAssociationDebugJson,
    saveCurrentCanvasPng,
    captureCurrentCanvasPng: saveCurrentCanvasPng,
    getLatestDebugText: () => refreshLatestDebugText(),
    getLastRenderResult: () => latestRenderResult,
    runPopulationAlignedSemanticComparison,
    getLastPopulationAlignedSemanticComparisonResult: () =>
      populationSemanticComparisonController
        .getLastPopulationAlignedSemanticComparisonResult(),
    getInitialProductionPresentationSnapshot: () =>
      initialProductionPresentationRecorder.getSnapshot(),
    getFinalCanvasPresentationBoundarySnapshot,
    waitForFinalCanvasPresentationSteadyState,
    getSynchronousCommandStartFence,
    getProductionRuntimeSelectionContract,
    validateExpectedProductionRuntimeContract,
    waitForFinalCanvasPresentationQuiescence,
    getRenderSchedulerSynchronousSnapshot: () => scheduler.getSynchronousSnapshot(),
    getLastGpuCandidateShadowCompare: () => latestGpuCandidateShadowCompare,
    runViewerConnectedSchedulerProbe,
    runViewerCameraDirtySchedulerProbe,
    scheduleRender: (options = {}) => scheduler.scheduleRender(options)
  };
}

function scheduleRenderAndPersist() {
  const state = readAndSaveUiState(ui);
  updateDrawPathNoteFromState(state);
  scheduleViewerInput();
}

async function runViewerConnectedSchedulerProbe(options = {}) {
  const waitMs = Number.isFinite(Number(options.waitMs))
    ? Number(options.waitMs)
    : 750;
  const timeDelta = Number.isFinite(Number(options.timeDelta))
    ? Number(options.timeDelta)
    : 0.05;
  const beforeCompletedFrameCount = scheduler.state.completedFrameCount;
  const beforeTime = Number(ui.timeSlider?.value ?? 0);
  const minTime = Number(ui.timeSlider?.min ?? 0);
  const maxTime = Number(ui.timeSlider?.max ?? Math.max(1, beforeTime + timeDelta));
  let nextTime = beforeTime + timeDelta;
  if (Number.isFinite(maxTime) && nextTime > maxTime) {
    nextTime = Number.isFinite(minTime) ? minTime : beforeTime - timeDelta;
  }
  if (ui.timeSlider && Number.isFinite(nextTime)) {
    ui.timeSlider.value = nextTime.toFixed(2);
    if (ui.timeVal) {
      ui.timeVal.textContent = Number(ui.timeSlider.value).toFixed(2);
    }
    ui.timeSlider.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    scheduler.scheduleRender();
  }

  const deadline = performance.now() + waitMs;
  while (
    scheduler.state.completedFrameCount <= beforeCompletedFrameCount &&
    performance.now() < deadline
  ) {
    await waitForAnimationFrameBoundary();
  }
  await waitForAnimationFrameBoundary();
  const afterTime = Number(ui.timeSlider?.value ?? beforeTime);
  const latestViewerTimeState =
    latestViewerConnectedSchedulerRuntimeState?.viewerTimeState ?? null;
  const latestSchedulerFrameState =
    latestViewerConnectedSchedulerRuntimeState?.schedulerFrameState ?? null;
  if (
    Number.isFinite(beforeTime) &&
    Number.isFinite(afterTime) &&
    beforeTime !== afterTime &&
    scheduler.state.completedFrameCount > beforeCompletedFrameCount
  ) {
    recordViewerConnectedSchedulerTimeControlEvidence({
      viewerTimeState: {
        ...(latestViewerTimeState ?? {}),
        source: 'viewer-time-playback-state',
        previousTimeSeconds: beforeTime,
        timeSeconds: afterTime,
        timeSliderConnected: !!ui.timeSlider,
        playbackConnected: !!playback,
        playbackActive:
          playback && typeof playback.isPlaying === 'function'
            ? playback.isPlaying()
            : false,
        playbackOrTimeSliderDrivesDirtyTimeState: !!ui.timeSlider || !!playback,
        timeStateChangedByViewerControl: true,
        dirtyTimeState: true,
        dirtyCameraConstants: true
      },
      schedulerFrameState: latestSchedulerFrameState,
      source: 'runViewerConnectedSchedulerProbe-time-slider-input'
    });
  }
  return {
    schemaVersion: 'phase3-step98-viewer-connected-scheduler-probe-v1',
    beforeCompletedFrameCount,
    afterCompletedFrameCount: scheduler.state.completedFrameCount,
    beforeTime,
    afterTime,
    schedulerFrameAdvanced:
      scheduler.state.completedFrameCount > beforeCompletedFrameCount,
    timeStateChangedByViewerControl:
      Number.isFinite(beforeTime) &&
      Number.isFinite(afterTime) &&
      beforeTime !== afterTime,
    latestViewerTimeState,
    latestSchedulerFrameState,
    latestTimeControlEvidence:
      latestViewerConnectedSchedulerTimeControlEvidence
  };
}

async function runViewerCameraDirtySchedulerProbe(options = {}) {
  const waitMs = Number.isFinite(Number(options.waitMs))
    ? Number(options.waitMs)
    : 750;
  const cameraDelta = Number.isFinite(Number(options.cameraDelta))
    ? Number(options.cameraDelta)
    : 0.025;
  const beforeCompletedFrameCount = scheduler.state.completedFrameCount;
  const beforeCamera =
    buildViewerInteractiveCameraRuntimeSnapshot('viewer-camera-probe-before');
  const beforeViewport = buildViewerViewportRuntimeSnapshot();

  camera.position.x += cameraDelta;
  if (controls?.target) {
    controls.target.x += cameraDelta * 0.25;
  }
  if (typeof controls?.update === 'function') {
    controls.update();
  }
  if (typeof camera.updateProjectionMatrix === 'function') {
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld(true);
  scheduler.scheduleRender();

  const deadline = performance.now() + waitMs;
  while (
    scheduler.state.completedFrameCount <= beforeCompletedFrameCount &&
    performance.now() < deadline
  ) {
    await waitForAnimationFrameBoundary();
  }
  await waitForAnimationFrameBoundary();

  const afterCamera =
    buildViewerInteractiveCameraRuntimeSnapshot('viewer-camera-probe-after');
  const afterViewport = buildViewerViewportRuntimeSnapshot();
  const latestSchedulerFrameState =
    latestViewerConnectedSchedulerRuntimeState?.schedulerFrameState ?? null;
  const evidence = recordViewerConnectedSchedulerCameraControlEvidence({
    beforeCamera,
    afterCamera,
    beforeViewport,
    afterViewport,
    schedulerFrameState: latestSchedulerFrameState,
    source: 'runViewerCameraDirtySchedulerProbe-orbit-controls-camera-input'
  });

  return {
    schemaVersion: 'phase3-step99-viewer-camera-dirty-scheduler-probe-v1',
    beforeCompletedFrameCount,
    afterCompletedFrameCount: scheduler.state.completedFrameCount,
    schedulerFrameAdvanced:
      scheduler.state.completedFrameCount > beforeCompletedFrameCount,
    cameraConstantsChanged:
      computeCameraConstantsMaxAbsDelta(beforeCamera, afterCamera) > 0,
    cameraConstantsMaxAbsDelta:
      computeCameraConstantsMaxAbsDelta(beforeCamera, afterCamera),
    viewportChangedByProbe:
      viewportSnapshotsDiffer(beforeViewport, afterViewport),
    latestSchedulerFrameState,
    latestCameraControlEvidence: evidence
  };
}

function updateDrawPathNoteFromState(stateLike) {
  const summary = summarizeUiState(stateLike);
  if (!ui.drawPathSelectNote) return;

  if (summary.drawPath === 'gpu-screen') {
    ui.drawPathSelectNote.textContent =
      `full-frame only; gpu-screen debug distinguishes actual, source, and reference; tile path=${summary.tileCompositePath}; tile primitive=${summary.tileCompositePrimitive}`;
    return;
  }

  if (summary.drawPath === 'packed') {
    ui.drawPathSelectNote.textContent =
      `full-frame only; packed is the formal reference path; tile path=${summary.tileCompositePath}; tile primitive=${summary.tileCompositePrimitive}`;
    return;
  }

  ui.drawPathSelectNote.textContent =
    `full-frame only; legacy is the fallback path; tile path=${summary.tileCompositePath}; tile primitive=${summary.tileCompositePrimitive}`;
}

function bindSliderTextUpdates() {
  [
    ['timeSlider', 'timeVal', 2],
    ['splatScaleSlider', 'splatScaleVal', 2],
    ['sigmaScaleSlider', 'sigmaScaleVal', 2],
    ['prefilterVarSlider', 'prefilterVarVal', 2],
    ['renderScaleSlider', 'renderScaleVal', 2],
    ['timeDurationSlider', 'timeDurationVal', 1]
  ].forEach(([sliderKey, valueKey, digits]) => {
    ui[sliderKey].addEventListener('input', () => {
      continuousDiagnostics?.gpu?.input();
      ui[valueKey].textContent = Number(ui[sliderKey].value).toFixed(digits);
      if([FULL_MANUAL_PROFILE,CONTINUOUS_PROFILE].includes(interactiveSession?.profile)) {
        if(interactiveSession.profile===CONTINUOUS_PROFILE&&sliderKey!=='timeSlider'){scheduleViewerInput();return;}
        if(sliderKey!=='timeSlider')return;
        try{interactiveOperations.begin('time');if(interactiveSession.profile===CONTINUOUS_PROFILE)playback.setPlaying(false);interactiveSession.setTime(Number(ui.timeSlider.value));fullManualUi?.refresh();}
        catch(error){interactiveOperations.fail(error);}
        return;
      }
      scheduleViewerInput();
    });
  });

  ui.strideSlider.addEventListener('input', () => {
    ui.strideVal.textContent = ui.strideSlider.value;
    scheduleViewerInput();
  });

  ui.maxVisibleSlider.addEventListener('input', () => {
    ui.maxVisibleVal.textContent = ui.maxVisibleSlider.value;
    scheduleViewerInput();
  });

  ui.bgGraySlider.addEventListener('input', () => {
    ui.bgGrayVal.textContent = ui.bgGraySlider.value;
    scheduleViewerInput();
  });
}

const scheduler = createRenderScheduler({
  renderFrame: async options => {
    try { return await (interactiveSession?.profile===CONTINUOUS_PROFILE?renderContinuousFrame(options):interactiveSession?renderCommittedInteractive(options):renderCurrentFrame(options)); }
    catch(error) { throw describeInteractiveFailure(options?.schedulerFrameState?.requestIdentity,error); }
  },
  tokenRef,
  isPlaying: () => interactiveSession?.profile===CONTINUOUS_PROFILE?false:(playback ? playback.isPlaying() : false),
  buildFramePresentationBoundary: ({ schedulerFrameState, renderResult }) => {
    const executor = renderResult?.webgpuBackendViewerFrameExecutor ?? null;
    const pass =
      renderResult?.webgpuBackendViewerFramePresentationPass ??
      executor?.webgpuBackendViewerFramePresentationPass ??
      executor?.viewerFramePresentationPassContract ??
      null;
    return buildSchedulerFramePresentationBoundaryContract({
      schedulerState: schedulerFrameState,
      viewerFramePresentationPassContract: pass,
      requestedBackendMode:
        deterministicQueryState.webgpuBackendMode ?? 'webgl2-fallback',
      allowViewerCanvasPresentation:
        deterministicQueryState.webgpuAllowViewerCanvasPresentation === true,
      enableViewerLoopHook:
        deterministicQueryState.webgpuBackendViewerLoopHook === true,
      backendImplementationKind:
        deterministicQueryState.webgpuBackendImplementation ?? null,
      frameIndex: renderResult?.executionSummary?.frameIndex ?? 0
    });
  },
  onScheduleRequest: (request) => {
    continuousDiagnostics?.gpu?.input();
    captureAdmission.scheduled(request,raw,fileIO.getLoadGeneration());
    initialProductionPresentationRecorder.recordScheduleRequest(request);
  },
  onFrameSettled: ({schedulerFrameState,error})=>{
    const operation=schedulerFrameState.requestMetadata?.interactiveOperation;
    // Capture the request-local owner before settled() can flush the next request.
    const latency=interactiveLatency?.matches(operation,schedulerFrameState.requestIdentity)?interactiveLatency:null;
    if(operation){
      interactiveOperations?.settled(operation,error);
      if(latency){
        interactiveLastObservation=latency.finish(interactiveOperations?.state().last,error);
        interactiveSession?.recordObservation?.(schedulerFrameState.requestIdentity,interactiveLastObservation);
        if(interactiveLatency===latency)interactiveLatency=null;
      }
    }
    else interactiveOperations?.flush();
    interactiveSession?.settledDisplay?.();
    fullManualUi?.refresh();
    continuousDiagnostics?.gpu?.schedulerSettled(schedulerFrameState.requestIdentity);
  },
  onFrameStarted: (schedulerFrameState) => {
    initialProductionPresentationRecorder.recordFrameStarted(schedulerFrameState);
    const operation=schedulerFrameState.requestMetadata?.interactiveOperation;
    if(operation)interactiveLatency=interactiveSession?.profile===FULL_MANUAL_PROFILE
      ?createFullManualLatency(operation,schedulerFrameState):createInteractiveLatency(operation,schedulerFrameState);
    fullManualUi?.refresh();
  },
  onFrameCompleted: ({ schedulerFrameState, renderResult }) => {
    captureAdmission.completed(schedulerFrameState,renderResult,raw,fileIO.getLoadGeneration());
    initialProductionPresentationRecorder.recordFrameCompleted({
      schedulerFrameState,
      frameEvidence:
        renderResult?.webgpuProductionPresentationEvidence ?? {
          schemaVersion: 'phase3-production-presentation-frame-evidence-v1',
          productionFrameCompleted: true,
          compositorOutputGenerated: null,
          viewerCanvasPresented: null,
          knownNonblank: null,
          blockedReason: 'production-presentation-evidence-unavailable',
          completedAtMs: getNowMs()
        }
    });
  },
  onFrameError: ({ schedulerFrameState, error }) => {
    if (!(error instanceof InteractiveSuperseded) && interactiveFrame?.requestIdentity===schedulerFrameState.requestIdentity)
      interactiveFrame.owner.fail(interactiveFrame);
    captureAdmission.failed(schedulerFrameState);
    initialProductionPresentationRecorder.recordFrameError({
      schedulerFrameState,
      error
    });
  }
});

playback = createViewerPlayback({
  ui,
  controls,
  getControls:()=>controls,
  scheduleRender:()=>{if(interactiveSession?.profile!==CONTINUOUS_PROFILE)scheduler.scheduleRender();},
  afterControlsUpdate:()=>{
    if(interactiveSession?.profile!==CONTINUOUS_PROFILE)return;
    try{interactiveSession.setTime(Number(ui.timeSlider.value));interactiveOperations.tick();fullManualUi?.refresh();}
    catch(error){interactiveSession.fail(error);}
  },
  getTimeRange: () => ({ min: parseFloat(ui.timeSlider.min), max: parseFloat(ui.timeSlider.max) }),
  requestNextFrame: (cb) => requestAnimationFrame(cb),
  onPlaybackStateChange: () => {
    continuousDiagnostics?.gpu?.input();
    if(interactiveSession?.profile===CONTINUOUS_PROFILE){interactiveOperations.setPlaying(playback.isPlaying());return;}
    scheduler.scheduleRender();
  },
  playbackSpeed: 2.0
});

const fileIO = createViewerFileIO({
  ui,
  parseArrayBuffer: (buf) => parseSplat4DV2(buf),
  onSceneLoaded: async (nextRaw, sourceMetadata = {}) => {
    if(phase35Entry){
      const generation=fileIO.getLoadGeneration();
      await phase35Entry.begin();
      if(fileIO.getLoadGeneration()!==generation)throw new InteractiveSuperseded('phase35-load');
    }
    captureAdmission.reset();
    normalProduction = null;
    normalInitialFrame = null;
    applyAdoptedUiDefaults(nextRaw, ui);
    raw = nextRaw;
    fullManualUi?.dispose();fullManualUi=null;
    interactiveOperations?.dispose();unbindInteractiveOperations?.();interactiveOperations=null;
    interactiveNormal=null;interactiveSession=null;interactiveFrame=null;
    interactiveLatency=null;interactiveLastObservation=null;continuousDiagnostics?.reset();
    if([INTERACTIVE_PROFILE,FULL_MANUAL_PROFILE,CONTINUOUS_PROFILE].includes(deterministicQueryState.adoptedProfile)) {
      const continuous=deterministicQueryState.adoptedProfile===CONTINUOUS_PROFILE;
      const manual=deterministicQueryState.adoptedProfile===FULL_MANUAL_PROFILE||continuous;
      if(!(continuous?isContinuousScene(raw):manual?isFullManualScene(raw):isInteractiveAdoptedScene(raw)))throw new Error('interactive:scene-replacement');
      const generation=fileIO.getLoadGeneration();
      const session=manual?await (continuous?createContinuousSession:createFullManualSession)(raw,generation,{
        isCurrent:()=>raw===nextRaw&&fileIO.getLoadGeneration()===generation
      }):createInteractiveSession(raw,generation);
      if(phase35Entry){
        await phase35Entry.attach({session,scene:generation,isCurrent:()=>raw===nextRaw&&fileIO.getLoadGeneration()===generation});
        updateStaticUiText();
      }
      interactiveSession=session;
      resetInteractiveCamera();
      installInteractiveOperations();
      for(const key of ['playBtn','timeSlider','timeDurationSlider','splatScaleSlider','sigmaScaleSlider',
        'prefilterVarSlider','renderScaleSlider','strideSlider','bgGraySlider','useSHCheck',
        'useRot4dCheck','useNativeRot4dCheck','useNativeMarginalCheck','forceSh3dCheck'])
        if(ui[key])ui[key].disabled=true;
      if(manual)fullManualUi=(continuous?bindContinuousUi:bindFullManualUi)({document,ui,session:interactiveSession,operations:interactiveOperations,
        save:saveCurrentCanvasPng,onFailure:error=>{if(!interactiveSession?.phase35 && !(error instanceof InteractiveSuperseded)){
          interactiveSession.fail();interactiveOperations.fail(error);
        }}});
    }
    if (!getAdoptedBundleContext(raw) && !applyDeterministicCameraPreset()) {
      fitCameraToRaw(raw, controls, camera);
      if (!deterministicQueryState.cameraPreset) {
        appliedCameraPresetName = 'none';
      }
    }
    if(interactiveOperations){interactiveOperations.commit('initialization');return;}
    await scheduler.scheduleRender({
      source:
        sourceMetadata.sourceKind === 'default-scene-url'
          ? 'default-scene-loaded'
          : 'scene-loaded',
      forceProductionUpdate: true,
      metadata: {
        transition: 'scene-ready-full-production-update',
        sourceKind: sourceMetadata.sourceKind ?? null
      }
    });
  },
  scheduleRender: scheduler.scheduleRender,
  defaultSceneUrl: './scene_v2.splat4d'
});

function bindPersistentUiState() {
  if (typeof uiUnbindPersistence === 'function') {
    uiUnbindPersistence();
    uiUnbindPersistence = null;
  }

  uiUnbindPersistence = bindUiStatePersistence(ui, {
    onChange: (state) => {
      updateDrawPathNoteFromState(state);
      if(interactiveSession?.profile===FULL_MANUAL_PROFILE)return;
      scheduleViewerInput();
    }
  });
}

function bindUiEvents() {
  [
    'useSHCheck',
    'useRot4dCheck',
    'useNativeRot4dCheck',
    'useNativeMarginalCheck',
    'forceSh3dCheck'
  ].forEach((key) => {
    ui[key].addEventListener('change', scheduleRenderAndPersist);
  });

  if (ui.debugLogBtn) {
    ui.debugLogBtn.addEventListener('click', () => {
      exportLatestDebugTextToArea();
    });
  }

  if (ui.debugLogCopyBtn) {
    ui.debugLogCopyBtn.addEventListener('click', async () => {
      if (!ui.debugLogArea?.value) exportLatestDebugTextToArea();
      await copyDebugLogText(ui);
    });
  }

  if (ui.drawPathSelect) {
    ui.drawPathSelect.addEventListener('change', () => {
      const state = readAndSaveUiState(ui);
      updateDrawPathNoteFromState(state);
      if(interactiveSession?.profile===FULL_MANUAL_PROFILE)return;
      scheduleViewerInput();
    });
  }

  ui.playBtn.addEventListener('click', () => {
    if(interactiveSession?.profile===FULL_MANUAL_PROFILE)return;
    playback.togglePlaying();
  });

  ui.renderBtn.addEventListener('click', ()=>{
    if([FULL_MANUAL_PROFILE,CONTINUOUS_PROFILE].includes(interactiveSession?.profile)){interactiveOperations.commit('redraw');return;}
    scheduleViewerInput();
  });

  ui.resetCamBtn.addEventListener('click', () => {
    if(interactiveSession?.profile===CONTINUOUS_PROFILE){interactiveOperations.reset(resetInteractiveCamera);return;}
    if(interactiveSession) {
      resetInteractiveCamera();interactiveOperations.commit('reset');return;
    }
    if (raw && !applyDeterministicCameraPreset()) {
      fitCameraToRaw(raw, controls, camera);
      if (!deterministicQueryState.cameraPreset) {
        appliedCameraPresetName = 'none';
      }
    }
    scheduleViewerInput();
  });

  controls.addEventListener('change', scheduler.scheduleRender);

  bindGpuDragInteraction(canvas, controls, interactionState, () => {
    scheduleViewerInput();
  });

  window.addEventListener('resize', () => {
    applyCanvasSize();
    if([FULL_MANUAL_PROFILE,CONTINUOUS_PROFILE].includes(interactiveSession?.profile)){interactiveOperations.commit('resize');return;}
    scheduleViewerInput();
  });
}

function initializeUiState() {
  const appliedState = loadAndApplyUiState(ui);
  const deterministicState = applyDeterministicUiState();
  updateStaticUiText();
  updateDrawPathNoteFromState(deterministicQueryState.active ? deterministicState : appliedState);
  bindPersistentUiState();
}

function initializeDebugLogArea() {
  setDebugLogText(ui, '');
}

initializeUiState();
initializeDebugLogArea();
bindSliderTextUpdates();
bindUiEvents();
installViewerDebugApi();

function observeFinalCanvasPresentationQuiescencePassively() {
  finalCanvasPresentationTraceRecorder.observeQuiescence({
    schedulerSnapshot: scheduler.getSynchronousSnapshot(),
    requiredConsecutive: 3
  });
  setTimeout(observeFinalCanvasPresentationQuiescencePassively, 25);
}
setTimeout(observeFinalCanvasPresentationQuiescencePassively, 0);

applyCanvasSize();
playback.startLoop();
fileIO.bindFileInput();
fileIO.bindDragAndDrop(document);
defaultSceneLoadPromise = fileIO.loadStartup(deterministicQueryState.adoptedProfile);

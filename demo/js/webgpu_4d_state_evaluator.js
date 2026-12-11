import { createFrameResourceOwner } from './webgpu_submission_cleanup.js';
import {assertContinuousWorkset} from './webgpu_production_workset_owner.js';
// Private provenance is issued by the evaluator that actually consumed the
// arrays. Coverage alone cannot detect equal-sized source-interval swaps.
const stateWorksets = new WeakMap();
export function assertProductionStateWorkset(resources, workset, device, raw) {
  const origin = stateWorksets.get(resources);
  if (!origin || origin.workset !== workset || origin.raw !== raw || origin.device !== device ||
      origin.indices !== workset.candidateIndices || origin.packed !== workset.rawXyzOpacity ||
      origin.identity !== workset.contract.resourceIdentity || resources.recordCount !== origin.count ||
      resources.sourceWorksetResourceIdentity !== origin.identity ||
      resources.statePositionBuffer !== origin.buffers[0] || resources.renderAttributeBuffer !== origin.buffers[1] ||
      resources.footprintPayloadBuffer !== origin.buffers[2] ||
      !workset.candidateIndices.every((v,i)=>v===origin.start+i*(origin.stride??1)))
    throw Error('full-scene:state-workset-binding');
  return origin;
}
import {
  buildWebGpu4DStateSourceContract,
  buildWebGpuGaussianAttributeEvaluationContract,
  buildWebGpuGaussianFootprintEvaluationContract
} from './common_4dgs_record_contracts.js';
import {
  POPULATION_SEMANTIC_EVIDENCE_VEC4_STRIDE,
  buildPopulationSemanticEvidenceLayoutContract
} from './common_4dgs_population_semantic_comparison_contracts.js';
import {
  PRODUCTION_CANDIDATE_ATTRIBUTE_VEC4_STRIDE,
  buildProductionCandidateAttributeInput,
  buildProductionSpatialShWgsl
} from './common_4dgs_candidate_attribute_input_contracts.js';

let nextProductionStateResourceIdentity = 1;
let nextCandidateAttributeInputResourceIdentity = 1;

function toFiniteNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function createBuffer(device, data, usage) {
  const buffer = device.createBuffer({
    size: Math.max(4, Math.ceil(data.byteLength / 4) * 4),
    usage,
    mappedAtCreation: true
  });
  const mapped = new Uint8Array(buffer.getMappedRange());
  mapped.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  buffer.unmap();
  return buffer;
}

function buildStateEvaluatorParams({ count, buildConfig }) {
  const data = new ArrayBuffer(16);
  const view = new DataView(data);
  view.setUint32(0, count >>> 0, true);
  view.setFloat32(4, toFiniteNumber(buildConfig?.timestamp, 0), true);
  view.setFloat32(8, toFiniteNumber(buildConfig?.scalingModifier, 1), true);
  view.setFloat32(12, toFiniteNumber(buildConfig?.sigmaScale, 1), true);
  return new Uint8Array(data);
}

function buildCandidateTimeScale(raw, candidateIndices) {
  const out = new Float32Array(candidateIndices.length * 4);
  for (let row = 0; row < candidateIndices.length; row += 1) {
    const srcIndex = candidateIndices[row] | 0;
    const o = row * 4;
    out[o + 0] = toFiniteNumber(raw.t?.[srcIndex * raw.tDim], 0);
    out[o + 1] = toFiniteNumber(raw.scale_t?.[srcIndex * raw.scaleTDim], 1);
    out[o + 2] = raw.tDim > 0 ? 1 : 0;
    out[o + 3] = raw.scaleTDim > 0 ? 1 : 0;
  }
  return out;
}

function buildCandidateRotationInput(raw, candidateIndices) {
  const out = new Float32Array(candidateIndices.length * 8);
  for (let row = 0; row < candidateIndices.length; row += 1) {
    const srcIndex = candidateIndices[row] | 0;
    const rotationBase = srcIndex * (raw.rotationDim ?? 0);
    const rotationRBase = srcIndex * (raw.rotationRDim ?? 0);
    const o = row * 8;
    out[o + 0] = toFiniteNumber(raw.rotation?.[rotationBase + 0], 1);
    out[o + 1] = toFiniteNumber(raw.rotation?.[rotationBase + 1], 0);
    out[o + 2] = toFiniteNumber(raw.rotation?.[rotationBase + 2], 0);
    out[o + 3] = toFiniteNumber(raw.rotation?.[rotationBase + 3], 0);
    out[o + 4] = toFiniteNumber(raw.rotation_r?.[rotationRBase + 0], 1);
    out[o + 5] = toFiniteNumber(raw.rotation_r?.[rotationRBase + 1], 0);
    out[o + 6] = toFiniteNumber(raw.rotation_r?.[rotationRBase + 2], 0);
    out[o + 7] = toFiniteNumber(raw.rotation_r?.[rotationRBase + 3], 0);
  }
  return out;
}

const STEP113_DIAGNOSTIC_ROW_COUNT = 8;
const STEP113_DIAGNOSTIC_VEC4_STRIDE = 8;
const STEP113_DIAGNOSTIC_ROW_SENTINEL = 0xffffffff;

function buildUnavailableEvaluatorResult({
  status = 'unavailable',
  reason,
  candidateAttributeInputLayout = null
}) {
  return {
    statePositions: new Float32Array(0),
    renderAttributes: new Float32Array(0),
    footprintPayload: new Float32Array(0),
    productionReadbackPerformed: false,
    gpuResources: null,
    candidateAttributeInputLayout,
    contract: buildWebGpu4DStateSourceContract({
      status,
      stateSourceMode: 'webgpu-partial-4d-state-evaluator',
      reason
    }),
    gaussianAttributeEvaluationContract:
      buildWebGpuGaussianAttributeEvaluationContract({
        status,
        evaluationMode: candidateAttributeInputLayout?.activeShDegree === 0 ? 'webgpu-sh0-gaussian-render-attribute-eval' : 'webgpu-degree2-spatial-sh-gaussian-render-attribute-eval',
        candidateAttributeInputLayout,
        spatialShDegree: candidateAttributeInputLayout?.activeShDegree ?? 2,
        spatialShEvaluationMode:
          candidateAttributeInputLayout?.spatialShEvaluation ?? 'cuda-aligned-degree-2-original-position-direction',
        higherSpatialDegreeDeferred: true,
        temporalShEvaluationDeferred: true,
        reason
      }),
    gaussianFootprintEvaluationContract:
      buildWebGpuGaussianFootprintEvaluationContract({
        status,
        reason
      })
  };
}

function buildStep113DiagnosticRowIndices(count, explicitRows = null) {
  const rows = new Uint32Array(STEP113_DIAGNOSTIC_ROW_COUNT);
  rows.fill(STEP113_DIAGNOSTIC_ROW_SENTINEL);
  if (count <= 0) return rows;
  const selected = [];
  if (explicitRows != null) {
    for (const value of Array.isArray(explicitRows) || ArrayBuffer.isView(explicitRows)
      ? explicitRows
      : []) {
      const row = Number(value);
      if (
        !Number.isInteger(row) ||
        row < 0 ||
        row >= count ||
        selected.includes(row)
      ) {
        continue;
      }
      selected.push(row);
      if (selected.length >= STEP113_DIAGNOSTIC_ROW_COUNT) break;
    }
  } else {
    for (const fraction of [0, 0.17, 0.37, 0.63, 0.83, 1]) {
      const row = Math.min(
        count - 1,
        Math.max(0, Math.round((count - 1) * fraction))
      );
      if (!selected.includes(row)) selected.push(row);
    }
  }
  for (let i = 0; i < Math.min(rows.length, selected.length); i += 1) {
    rows[i] = selected[i] >>> 0;
  }
  return rows;
}

function summarizeComputedStatePositions(statePositions) {
  const count = Math.floor((statePositions?.length ?? 0) / 4);
  let computed4DStatePositionCount = 0;
  let cudaConditionalTemporalMeanCount = 0;
  let unavailableStatePositionCount = 0;
  for (let row = 0; row < count; row += 1) {
    const w = Number(statePositions[row * 4 + 3]);
    if (w > 0.89) {
      computed4DStatePositionCount += 1;
      if (w > 0.99) cudaConditionalTemporalMeanCount += 1;
    } else {
      unavailableStatePositionCount += 1;
    }
  }
  return {
    computed4DStatePositionCount,
    cudaConditionalTemporalMeanCount,
    unavailableStatePositionCount
  };
}

function summarizeComputedRenderAttributes(renderAttributes) {
  const count = Math.floor((renderAttributes?.length ?? 0) / 8);
  let computedRenderAttributeCount = 0;
  let radiusSum = 0;
  let alphaSum = 0;
  for (let row = 0; row < count; row += 1) {
    const o = row * 8;
    const radius = Number(renderAttributes[o + 0]);
    const alpha = Number(renderAttributes[o + 1]);
    const sourceCode = Number(renderAttributes[o + 6]);
    if (radius > 0 && alpha > 0 && sourceCode === 81) {
      computedRenderAttributeCount += 1;
      radiusSum += radius;
      alphaSum += alpha;
    }
  }
  const averageComputedRadiusPx =
    computedRenderAttributeCount > 0
      ? radiusSum / computedRenderAttributeCount
      : null;
  return {
    computedRenderAttributeCount,
    averageComputedRadiusPx,
    averageComputedAlpha:
      computedRenderAttributeCount > 0
        ? alphaSum / computedRenderAttributeCount
        : null,
    normalBackendPointRadiusPx:
      averageComputedRadiusPx == null
        ? null
        : Math.max(3, Math.min(14, Math.round(averageComputedRadiusPx)))
  };
}

function summarizeComputedFootprintPayload(footprintPayload, candidateCount = null) {
  const count = Math.min(
    candidateCount ?? Number.POSITIVE_INFINITY,
    Math.floor((footprintPayload?.length ?? 0) / 12)
  );
  let computedFootprintPayloadCount = 0;
  let rotationAwareCovarianceCount = 0;
  let cameraJacobianConicCount = 0;
  let scaleOnlyFallbackCount = 0;
  let conicXSum = 0;
  let areaSum = 0;
  for (let row = 0; row < count; row += 1) {
    const o = row * 12;
    const conicX = Number(footprintPayload[o + 0]);
    const radius = Number(footprintPayload[o + 6]);
    const sourceCode = Number(footprintPayload[o + 8]);
    const area = Number(footprintPayload[o + 10]);
    if (
      conicX > 0 &&
      radius > 0 &&
      (sourceCode === 82 || sourceCode === 111 || sourceCode === 113)
    ) {
      computedFootprintPayloadCount += 1;
      if (sourceCode === 113) {
        rotationAwareCovarianceCount += 1;
        cameraJacobianConicCount += 1;
      } else if (sourceCode === 111) {
        scaleOnlyFallbackCount += 1;
      }
      conicXSum += conicX;
      areaSum += Number.isFinite(area) ? area : 0;
    }
  }
  return {
    computedFootprintPayloadCount,
    averageComputedConicX:
      computedFootprintPayloadCount > 0
        ? conicXSum / computedFootprintPayloadCount
        : null,
    averageComputedFootprintAreaPx:
      computedFootprintPayloadCount > 0
        ? areaSum / computedFootprintPayloadCount
        : null,
    rotationAwareCovarianceCount,
    cameraJacobianConicCount,
    scaleOnlyFallbackCount
  };
}

export async function buildWebGpu4DStatePositionsForCandidates({
  device,
  raw,
  candidateIndices,
  rawXyzOpacity,
  buildConfig,
  projectionParams = null,
  readbackPolicy = 'diagnostic',
  keepGpuResources = false,
  sourceWorksetResourceIdentity = null,
  sourceWorkset = null,
  step113DiagnosticRowIndices = null,
  populationSemanticDiagnostic = false,
  latency = null
}) {
  latency?.start('stateHost');
  const productionGpuOnly = readbackPolicy === 'none';
  if (sourceWorkset && (sourceWorkset.candidateIndices !== candidateIndices || sourceWorkset.rawXyzOpacity !== rawXyzOpacity ||
      sourceWorkset.contract.resourceIdentity !== sourceWorksetResourceIdentity ||
      !candidateIndices.every((v,i)=>v===candidateIndices[0]+i*(sourceWorkset.contract.selection?.stride??1)))) throw Error('full-scene:evaluator-workset');
  if(sourceWorkset?.contract.selection)assertContinuousWorkset(sourceWorkset,raw,device);
  const populationSemanticDiagnosticEnabled =
    populationSemanticDiagnostic === true && !productionGpuOnly;
  const count = candidateIndices?.length ?? 0;
  if (!device || !raw || !candidateIndices || !rawXyzOpacity || count <= 0) {
    return buildUnavailableEvaluatorResult({
      reason: 'webgpu-4d-state-evaluator-input-unavailable'
    });
  }

  const candidateAttributeInputResourceIdentity =
    `candidate-attribute-input-resource-${nextCandidateAttributeInputResourceIdentity++}`;
  const candidateAttributeInputResult = buildProductionCandidateAttributeInput({
    raw,
    candidateIndices,
    rawXyzOpacity,
    projectionParams,
    deviceLimits: device.limits,
    sourceWorksetResourceIdentity,
    resourceIdentity: candidateAttributeInputResourceIdentity,
    resourceOwnership: productionGpuOnly
      ? 'production-evaluator-input-destroyed-after-submitted-work-completion'
      : 'diagnostic-evaluator-call-scoped-destroyed-before-promise-resolution'
  });
  if (!candidateAttributeInputResult.ready) {
    return buildUnavailableEvaluatorResult({
      status: 'blocked',
      reason:
        candidateAttributeInputResult.contract.blockedReasons[0] ??
        'candidate-attribute-input-preflight-blocked',
      candidateAttributeInputLayout: candidateAttributeInputResult.contract
    });
  }

  const timeScale = buildCandidateTimeScale(raw, candidateIndices);
  const attributeInput = candidateAttributeInputResult.data;
  const candidateAttributeInputLayout = candidateAttributeInputResult.contract;
  const rotationInput = buildCandidateRotationInput(raw, candidateIndices);
  const projectionParamInput = projectionParams;
  const step113DiagnosticRows = buildStep113DiagnosticRowIndices(
    count,
    step113DiagnosticRowIndices
  );
  const step113DiagnosticRowsWgsl = Array.from(
    step113DiagnosticRows,
    (row) => `${row >>> 0}u`
  ).join(', ');
  const owner = createFrameResourceOwner(device);
  let failure = null;
  try {
  if (sourceWorkset) owner.openScopes();
  const shader = device.createShaderModule({
    label: 'phase3-step81-partial-4d-state-and-attribute-evaluator-wgsl',
    code: `
struct Params {
  count: u32,
  timestamp: f32,
  scalingModifier: f32,
  sigmaScale: f32,
};

@group(0) @binding(0) var<storage, read> rawXyzOpacity: array<vec4f>;
@group(0) @binding(1) var<storage, read> timeScale: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> statePositions: array<vec4f>;
@group(0) @binding(3) var<uniform> params: Params;
@group(0) @binding(4) var<storage, read> attributeInput: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> renderAttributes: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> footprintPayload: array<vec4f>;
@group(0) @binding(7) var<storage, read> rotationInput: array<vec4f>;
@group(0) @binding(8) var<storage, read> projectionParams: array<vec4f>;

const STEP113_DIAGNOSTIC_ROW_COUNT: u32 = 8u;
const STEP113_DIAGNOSTIC_VEC4_STRIDE: u32 = 8u;
const STEP113_DIAGNOSTIC_ROW_SENTINEL: u32 = 0xffffffffu;
const STEP113_DIAGNOSTIC_ROWS: array<u32, 8> = array<u32, 8>(
  ${step113DiagnosticRowsWgsl}
);
const CUDA_TEMPORAL_VISIBILITY_THRESHOLD: f32 = 0.05;
const POPULATION_SEMANTIC_DIAGNOSTIC_ENABLED: bool = ${populationSemanticDiagnosticEnabled};
const POPULATION_SEMANTIC_DIAGNOSTIC_VEC4_STRIDE: u32 = ${POPULATION_SEMANTIC_EVIDENCE_VEC4_STRIDE}u;
${buildProductionSpatialShWgsl(raw.activeShDegree)}

fn sigmoid(x: f32) -> f32 {
  return 1.0 / (1.0 + exp(-x));
}

fn quatToCudaRotationRows(qRaw: vec4f) -> mat3x3f {
  let qLen = max(length(qRaw), 1e-6);
  let q = qRaw / qLen;
  let r = q.x;
  let x = q.y;
  let y = q.z;
  let z = q.w;
  return mat3x3f(
    vec3f(1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y - r * z), 2.0 * (x * z + r * y)),
    vec3f(2.0 * (x * y + r * z), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z - r * x)),
    vec3f(2.0 * (x * z - r * y), 2.0 * (y * z + r * x), 1.0 - 2.0 * (x * x + y * y))
  );
}

fn cov3Apply(
  v: vec3f,
  c00: f32,
  c01: f32,
  c02: f32,
  c11: f32,
  c12: f32,
  c22: f32
) -> vec3f {
  return vec3f(
    c00 * v.x + c01 * v.y + c02 * v.z,
    c01 * v.x + c11 * v.y + c12 * v.z,
    c02 * v.x + c12 * v.y + c22 * v.z
  );
}

fn cov3Bilinear(
  a: vec3f,
  b: vec3f,
  c00: f32,
  c01: f32,
  c02: f32,
  c11: f32,
  c12: f32,
  c22: f32
) -> f32 {
  return dot(a, cov3Apply(b, c00, c01, c02, c11, c12, c22));
}

fn rotation4dRowsCudaGlm(qLRaw: vec4f, qRRaw: vec4f) -> mat4x4f {
  let qL = qLRaw / max(length(qLRaw), 1e-6);
  let qR = qRRaw / max(length(qRRaw), 1e-6);
  let a = qL.x;
  let b = qL.y;
  let c = qL.z;
  let d = qL.w;
  let p = qR.x;
  let q = qR.y;
  let r = qR.z;
  let s = qR.w;
  let ml0 = vec4f(a, -b, c, -d);
  let ml1 = vec4f(b, a, -d, -c);
  let ml2 = vec4f(-c, d, a, -b);
  let ml3 = vec4f(d, c, b, a);
  let mr0 = vec4f(p, -q, r, s);
  let mr1 = vec4f(q, p, -s, r);
  let mr2 = vec4f(-r, s, p, q);
  let mr3 = vec4f(-s, -r, -q, p);
  let mlCol0 = vec4f(ml0.x, ml1.x, ml2.x, ml3.x);
  let mlCol1 = vec4f(ml0.y, ml1.y, ml2.y, ml3.y);
  let mlCol2 = vec4f(ml0.z, ml1.z, ml2.z, ml3.z);
  let mlCol3 = vec4f(ml0.w, ml1.w, ml2.w, ml3.w);
  return mat4x4f(
    vec4f(dot(mr0, mlCol0), dot(mr0, mlCol1), dot(mr0, mlCol2), dot(mr0, mlCol3)),
    vec4f(dot(mr1, mlCol0), dot(mr1, mlCol1), dot(mr1, mlCol2), dot(mr1, mlCol3)),
    vec4f(dot(mr2, mlCol0), dot(mr2, mlCol1), dot(mr2, mlCol2), dot(mr2, mlCol3)),
    vec4f(dot(mr3, mlCol0), dot(mr3, mlCol1), dot(mr3, mlCol2), dot(mr3, mlCol3))
  );
}

fn sigma4Component(scaleSq: vec4f, colA: vec4f, colB: vec4f) -> f32 {
  return dot(scaleSq * colA, colB);
}

struct CudaConditional4dCovariance {
  spatial0: vec3f,
  spatial1: vec3f,
  temporalCouplingAndVariance: vec4f,
};

fn cudaConditional4dCovariance(
  scaleXYZ: vec3f,
  scaleT: f32,
  qLRaw: vec4f,
  qRRaw: vec4f
) -> CudaConditional4dCovariance {
  let r4 = rotation4dRowsCudaGlm(qLRaw, qRRaw);
  let row0 = r4[0];
  let row1 = r4[1];
  let row2 = r4[2];
  let row3 = r4[3];
  let col0 = vec4f(row0.x, row1.x, row2.x, row3.x);
  let col1 = vec4f(row0.y, row1.y, row2.y, row3.y);
  let col2 = vec4f(row0.z, row1.z, row2.z, row3.z);
  let col3 = vec4f(row0.w, row1.w, row2.w, row3.w);
  let scaleSq = vec4f(
    scaleXYZ.x * scaleXYZ.x,
    scaleXYZ.y * scaleXYZ.y,
    scaleXYZ.z * scaleXYZ.z,
    scaleT * scaleT
  );
  let covT = max(sigma4Component(scaleSq, col3, col3), 1e-8);
  let spatialTemporal = vec3f(
    sigma4Component(scaleSq, col0, col3),
    sigma4Component(scaleSq, col1, col3),
    sigma4Component(scaleSq, col2, col3)
  );
  let invCovT = 1.0 / covT;
  let sigma00 = sigma4Component(scaleSq, col0, col0);
  let sigma01 = sigma4Component(scaleSq, col0, col1);
  let sigma02 = sigma4Component(scaleSq, col0, col2);
  let sigma11 = sigma4Component(scaleSq, col1, col1);
  let sigma12 = sigma4Component(scaleSq, col1, col2);
  let sigma22 = sigma4Component(scaleSq, col2, col2);
  return CudaConditional4dCovariance(
    vec3f(
      sigma00 - spatialTemporal.x * spatialTemporal.x * invCovT,
      sigma01 - spatialTemporal.x * spatialTemporal.y * invCovT,
      sigma02 - spatialTemporal.x * spatialTemporal.z * invCovT
    ),
    vec3f(
      sigma11 - spatialTemporal.y * spatialTemporal.y * invCovT,
      sigma12 - spatialTemporal.y * spatialTemporal.z * invCovT,
      sigma22 - spatialTemporal.z * spatialTemporal.z * invCovT
    ),
    vec4f(spatialTemporal, covT)
  );
}

fn cudaConditionalTemporalMeanOffset(
  dt: f32,
  covariance: CudaConditional4dCovariance
) -> vec4f {
  let temporal = covariance.temporalCouplingAndVariance;
  return vec4f(temporal.xyz * (dt / temporal.w), temporal.w);
}

fn step113DiagnosticRowForSlot(count: u32, slot: u32) -> u32 {
  if (count == 0u || slot >= STEP113_DIAGNOSTIC_ROW_COUNT) {
    return STEP113_DIAGNOSTIC_ROW_SENTINEL;
  }
  return STEP113_DIAGNOSTIC_ROWS[slot];
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.x;
  if (row >= params.count) {
    return;
  }
  let raw0 = rawXyzOpacity[row];
  let ts = timeScale[row];
  let hasTime = ts.z > 0.5;
  let hasScaleT = ts.w > 0.5;
  let scaleT = max(select(1.0, ts.y, hasScaleT) * params.scalingModifier * params.sigmaScale, 1e-6);
  let dt = select(0.0, params.timestamp - ts.x, hasTime);
  let attrBaseInput = row * ${PRODUCTION_CANDIDATE_ATTRIBUTE_VEC4_STRIDE}u;
  let attrs = attributeInput[attrBaseInput + 0u];
  let scaleInfo = attributeInput[attrBaseInput + 1u];
  let meanScale = max(attrs.w, 1e-6);
  let scaleX = max(scaleInfo.x * params.scalingModifier, 1e-6);
  let scaleY = max(scaleInfo.y * params.scalingModifier, 1e-6);
  let scaleZ = max(scaleInfo.z * params.scalingModifier, 1e-6);
  let rotationBase = row * 2u;
  let qRaw = rotationInput[rotationBase + 0u];
  let qRRaw = rotationInput[rotationBase + 1u];
  let conditional4dCovariance = cudaConditional4dCovariance(
    vec3f(scaleX, scaleY, scaleZ),
    scaleT,
    qRaw,
    qRRaw
  );
  let temporalMean = cudaConditionalTemporalMeanOffset(
    dt,
    conditional4dCovariance
  );
  let temporalWeight = exp(-0.5 * dt * dt / max(temporalMean.w, 1e-8));
  let temporalEligible = temporalWeight > CUDA_TEMPORAL_VISIBILITY_THRESHOLD;
  if (!temporalEligible) {
    if (POPULATION_SEMANTIC_DIAGNOSTIC_ENABLED) {
      let semanticBase = params.count * 3u +
        STEP113_DIAGNOSTIC_ROW_COUNT * STEP113_DIAGNOSTIC_VEC4_STRIDE +
        row * POPULATION_SEMANTIC_DIAGNOSTIC_VEC4_STRIDE;
      footprintPayload[semanticBase + 0u] = vec4f(f32(row), 0.0, 0.0, 0.0);
      footprintPayload[semanticBase + 1u] = vec4f(0.0);
      footprintPayload[semanticBase + 2u] = vec4f(0.0);
      footprintPayload[semanticBase + 3u] = vec4f(0.0);
      footprintPayload[semanticBase + 4u] = vec4f(0.0);
      footprintPayload[semanticBase + 5u] = vec4f(0.0);
      footprintPayload[semanticBase + 6u] = vec4f(0.0);
      footprintPayload[semanticBase + 7u] = vec4f(0.0);
    }
    statePositions[row] = vec4f(0.0);
    let invalidAttributeBase = row * 2u;
    renderAttributes[invalidAttributeBase + 0u] = vec4f(0.0);
    renderAttributes[invalidAttributeBase + 1u] = vec4f(0.0);
    let invalidFootprintBase = row * 3u;
    footprintPayload[invalidFootprintBase + 0u] = vec4f(0.0);
    footprintPayload[invalidFootprintBase + 1u] = vec4f(0.0);
    footprintPayload[invalidFootprintBase + 2u] = vec4f(0.0);
    return;
  }
  let pos = raw0.xyz + temporalMean.xyz;
  statePositions[row] = vec4f(pos, 1.0);
  let alpha = sigmoid(raw0.w) * temporalWeight;
  let rgb = ${raw.activeShDegree === 0 ? 'evaluateProductionSh0' : 'evaluateProductionDegree2SpatialSh'}(row, raw0.xyz);
  let normalizedTemporal = clamp(dt / scaleT, -1.0, 1.0);
  let radiusPx = clamp(attrs.w * 900.0 + 2.0 + abs(normalizedTemporal) * 2.0, 3.0, 14.0);
  let attrBase = row * 2u;
  renderAttributes[attrBase + 0u] = vec4f(radiusPx, alpha, rgb.r, rgb.g);
  renderAttributes[attrBase + 1u] = vec4f(rgb.b, temporalWeight, 81.0, 0.0);
  let anisotropyX = clamp(scaleX / meanScale, 0.35, 2.75);
  let anisotropyY = clamp(scaleY / meanScale, 0.35, 2.75);
  let radiusX = max(radiusPx * anisotropyX, 1.0);
  let radiusY = max(radiusPx * anisotropyY, 1.0);
  let conservativeRadiusPx = max(radiusPx, max(radiusX, radiusY));
  let sigmaX = max(radiusX / 3.0, 0.5);
  let sigmaY = max(radiusY / 3.0, 0.5);
  let varianceX = sigmaX * sigmaX;
  let varianceY = sigmaY * sigmaY;
  var conicX = 1.0 / varianceX;
  var conicY = 0.0;
  var conicZ = 1.0 / varianceY;
  var covarianceA = varianceX;
  var covarianceB = 0.0;
  var covarianceC = varianceY;
  var finalRadiusPx = conservativeRadiusPx;
  var finalDepth = raw0.z;
  var footprintAreaPx = 3.14159265 * radiusX * radiusY;
  var footprintSourceCode = 111.0;
  var fallbackFlag = 1.0;

  let cov00 = conditional4dCovariance.spatial0.x;
  let cov01 = conditional4dCovariance.spatial0.y;
  let cov02 = conditional4dCovariance.spatial0.z;
  let cov11 = conditional4dCovariance.spatial1.x;
  let cov12 = conditional4dCovariance.spatial1.y;
  let cov22 = conditional4dCovariance.spatial1.z;

  let view0 = projectionParams[3u].xyz;
  let view1 = projectionParams[4u].xyz;
  let view2 = projectionParams[5u].xyz;
  let mv = vec3f(
    dot(projectionParams[3u], vec4f(pos, 1.0)),
    dot(projectionParams[4u], vec4f(pos, 1.0)),
    dot(projectionParams[5u], vec4f(pos, 1.0))
  );
  let covCam00 = cov3Bilinear(view0, view0, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam01 = cov3Bilinear(view0, view1, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam02 = cov3Bilinear(view0, view2, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam11 = cov3Bilinear(view1, view1, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam12 = cov3Bilinear(view1, view2, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam22 = cov3Bilinear(view2, view2, cov00, cov01, cov02, cov11, cov12, cov22);

  let fx = abs(projectionParams[2u].x);
  let fy = abs(projectionParams[2u].y);
  let renderW = max(abs(projectionParams[0u].y), 1.0);
  let renderH = max(abs(projectionParams[0u].z), 1.0);
  let zSafe = max(abs(mv.z), 1e-6);
  let tanFovX = renderW / max(2.0 * fx, 1e-6);
  let tanFovY = renderH / max(2.0 * fy, 1e-6);
  let clampedX = clamp(mv.x / zSafe, -1.3 * tanFovX, 1.3 * tanFovX) * zSafe;
  let clampedY = clamp(mv.y / zSafe, -1.3 * tanFovY, 1.3 * tanFovY) * zSafe;
  let jacobian0 = vec3f(fx / zSafe, 0.0, -(fx * clampedX) / (zSafe * zSafe));
  let jacobian1 = vec3f(0.0, fy / zSafe, -(fy * clampedY) / (zSafe * zSafe));
  let screenCovA = cov3Bilinear(
    jacobian0,
    jacobian0,
    covCam00,
    covCam01,
    covCam02,
    covCam11,
    covCam12,
    covCam22
  ) + 0.3;
  let screenCovB = cov3Bilinear(
    jacobian0,
    jacobian1,
    covCam00,
    covCam01,
    covCam02,
    covCam11,
    covCam12,
    covCam22
  );
  let screenCovC = cov3Bilinear(
    jacobian1,
    jacobian1,
    covCam00,
    covCam01,
    covCam02,
    covCam11,
    covCam12,
    covCam22
  ) + 0.3;
  let det = screenCovA * screenCovC - screenCovB * screenCovB;
  let mid = 0.5 * (screenCovA + screenCovC);
  let eigenDisc = max(0.1, mid * mid - det);
  let lambda1 = mid + sqrt(eigenDisc);
  let lambda2 = mid - sqrt(eigenDisc);
  let maxLambda = max(lambda1, lambda2);
  let jacobianRadiusPx = ceil(3.0 * sqrt(max(maxLambda, 1e-6)));
  if (
    fx > 0.0 &&
    fy > 0.0 &&
    abs(mv.z) > 1e-6 &&
    det > 1e-8 &&
    screenCovA > 0.0 &&
    screenCovC > 0.0 &&
    jacobianRadiusPx > 0.0
  ) {
    conicX = screenCovC / det;
    conicY = -screenCovB / det;
    conicZ = screenCovA / det;
    covarianceA = screenCovA;
    covarianceB = screenCovB;
    covarianceC = screenCovC;
    finalRadiusPx = jacobianRadiusPx;
    finalDepth = mv.z;
    footprintAreaPx = 3.14159265 * max(lambda1, 0.0) * max(lambda2, 0.0);
    footprintSourceCode = 113.0;
    fallbackFlag = 0.0;
  }
  let footprintBase = row * 3u;
  footprintPayload[footprintBase + 0u] = vec4f(conicX, conicY, conicZ, covarianceA);
  footprintPayload[footprintBase + 1u] = vec4f(covarianceB, covarianceC, finalRadiusPx, finalDepth);
  footprintPayload[footprintBase + 2u] = vec4f(footprintSourceCode, abs(finalDepth), footprintAreaPx, fallbackFlag);

  for (var slot: u32 = 0u; slot < STEP113_DIAGNOSTIC_ROW_COUNT; slot = slot + 1u) {
    if (step113DiagnosticRowForSlot(params.count, slot) == row) {
      let outBase = params.count * 3u + slot * STEP113_DIAGNOSTIC_VEC4_STRIDE;
      footprintPayload[outBase + 0u] = vec4f(f32(row), footprintSourceCode, finalRadiusPx, det);
      footprintPayload[outBase + 1u] = vec4f(cov00, cov01, cov02, cov11);
      footprintPayload[outBase + 2u] = vec4f(cov12, cov22, covCam00, covCam01);
      footprintPayload[outBase + 3u] = vec4f(covCam02, covCam11, covCam12, covCam22);
      footprintPayload[outBase + 4u] = vec4f(jacobian0.x, jacobian0.y, jacobian0.z, jacobian1.x);
      footprintPayload[outBase + 5u] = vec4f(jacobian1.y, jacobian1.z, screenCovA, screenCovB);
      footprintPayload[outBase + 6u] = vec4f(screenCovC, conicX, conicY, conicZ);
      footprintPayload[outBase + 7u] = vec4f(mv.x, mv.y, mv.z, fallbackFlag);
    }
  }
  if (POPULATION_SEMANTIC_DIAGNOSTIC_ENABLED) {
    let semanticBase = params.count * 3u +
      STEP113_DIAGNOSTIC_ROW_COUNT * STEP113_DIAGNOSTIC_VEC4_STRIDE +
      row * POPULATION_SEMANTIC_DIAGNOSTIC_VEC4_STRIDE;
    footprintPayload[semanticBase + 0u] = vec4f(f32(row), 1.0, pos.x, pos.y);
    footprintPayload[semanticBase + 1u] = vec4f(pos.z, cov00, cov01, cov02);
    footprintPayload[semanticBase + 2u] = vec4f(cov11, cov12, cov22, covCam00);
    footprintPayload[semanticBase + 3u] = vec4f(covCam01, covCam02, covCam11, covCam12);
    footprintPayload[semanticBase + 4u] = vec4f(covCam22, jacobian0.x, jacobian0.y, jacobian0.z);
    footprintPayload[semanticBase + 5u] = vec4f(jacobian1.x, jacobian1.y, jacobian1.z, screenCovA);
    footprintPayload[semanticBase + 6u] = vec4f(screenCovB, screenCovC, conicX, conicY);
    footprintPayload[semanticBase + 7u] = vec4f(conicZ, finalRadiusPx, footprintSourceCode, fallbackFlag);
  }
}`
  });
  const pipeline = device.createComputePipeline({
    layout: 'auto',
    compute: { module: shader, entryPoint: 'main' }
  });
  const rawBuffer = createBuffer(owner, rawXyzOpacity, GPUBufferUsage.STORAGE);
  const timeScaleBuffer = createBuffer(owner, timeScale, GPUBufferUsage.STORAGE);
  const attributeInputBuffer = createBuffer(
    owner,
    attributeInput,
    GPUBufferUsage.STORAGE
  );
  const rotationInputBuffer = createBuffer(
    owner,
    rotationInput,
    GPUBufferUsage.STORAGE
  );
  const projectionParamsBuffer = createBuffer(
    owner,
    projectionParamInput,
    GPUBufferUsage.STORAGE
  );
  const outputByteLength = Math.max(4, count * 4 * Float32Array.BYTES_PER_ELEMENT);
  const attributeOutputByteLength = Math.max(
    4,
    count * 8 * Float32Array.BYTES_PER_ELEMENT
  );
  const footprintProductionVec4Count = count * 3;
  const step113DiagnosticVec4Count =
    STEP113_DIAGNOSTIC_ROW_COUNT * STEP113_DIAGNOSTIC_VEC4_STRIDE;
  const populationSemanticDiagnosticVec4Count =
    populationSemanticDiagnosticEnabled
      ? count * POPULATION_SEMANTIC_EVIDENCE_VEC4_STRIDE
      : 0;
  const footprintVec4Count =
    footprintProductionVec4Count +
    step113DiagnosticVec4Count +
    populationSemanticDiagnosticVec4Count;
  const footprintOutputByteLength = Math.max(
    4,
    footprintVec4Count * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  const outputUsage = GPUBufferUsage.STORAGE |
    (productionGpuOnly ? 0 : GPUBufferUsage.COPY_SRC);
  const outputBuffer = owner.createBuffer({
    size: outputByteLength,
    usage: outputUsage
  });
  const attributeOutputBuffer = owner.createBuffer({
    size: attributeOutputByteLength,
    usage: outputUsage
  });
  const footprintOutputBuffer = owner.createBuffer({
    size: footprintOutputByteLength,
    usage: outputUsage
  });
  const paramsBuffer = createBuffer(
    owner,
    buildStateEvaluatorParams({
      count,
      buildConfig
    }),
    GPUBufferUsage.UNIFORM
  );
  const readbackBuffer = productionGpuOnly ? null : owner.createBuffer({
    size: outputByteLength,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
  });
  const attributeReadbackBuffer = productionGpuOnly ? null : owner.createBuffer({
    size: attributeOutputByteLength,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
  });
  const footprintReadbackBuffer = productionGpuOnly ? null : owner.createBuffer({
    size: footprintOutputByteLength,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
  });
  const bindGroup = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: rawBuffer } },
      { binding: 1, resource: { buffer: timeScaleBuffer } },
      { binding: 2, resource: { buffer: outputBuffer } },
      { binding: 3, resource: { buffer: paramsBuffer } },
      { binding: 4, resource: { buffer: attributeInputBuffer } },
      { binding: 5, resource: { buffer: attributeOutputBuffer } },
      { binding: 6, resource: { buffer: footprintOutputBuffer } },
      { binding: 7, resource: { buffer: rotationInputBuffer } },
      { binding: 8, resource: { buffer: projectionParamsBuffer } }
    ]
  });

  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.dispatchWorkgroups(Math.ceil(count / 64));
  pass.end();
  if (!productionGpuOnly) {
    encoder.copyBufferToBuffer(outputBuffer, 0, readbackBuffer, 0, outputByteLength);
    encoder.copyBufferToBuffer(
      attributeOutputBuffer,
      0,
      attributeReadbackBuffer,
      0,
      attributeOutputByteLength
    );
    encoder.copyBufferToBuffer(
      footprintOutputBuffer,
      0,
      footprintReadbackBuffer,
      0,
      footprintOutputByteLength
    );
  }
  owner.submit([encoder.finish()]);
  latency?.end('stateHost');
  latency?.start('stateQueueWait');
  await device.queue.onSubmittedWorkDone();
  latency?.end('stateQueueWait');
  owner.completed();
  await owner.checkErrors();

  if (productionGpuOnly) {
    const resourceIdentity =
      `production-state-resource-${nextProductionStateResourceIdentity++}`;
    const result = {
      statePositions: new Float32Array(0),
      renderAttributes: new Float32Array(0),
      footprintPayload: new Float32Array(0),
      productionReadbackPerformed: false,
      candidateAttributeInputLayout,
      gpuResources: keepGpuResources
        ? {
            resourceIdentity,
            sourceWorksetResourceIdentity,
            statePositionBuffer: outputBuffer,
            renderAttributeBuffer: attributeOutputBuffer,
            footprintPayloadBuffer: footprintOutputBuffer,
            recordCount: count,
            statePositionByteLength: outputByteLength,
            renderAttributeByteLength: attributeOutputByteLength,
            footprintPayloadByteLength: footprintOutputByteLength,
            candidateAttributeInputLayout
          }
        : null,
      contract: buildWebGpu4DStateSourceContract({
        stateSourceMode: 'native-webgpu-production-4d-state-resource',
        candidateCount: count,
        statePositionCount: count,
        computed4DStatePositionCount: count,
        baselineStatePositionCount: 0,
        unavailableStatePositionCount: 0,
        timestamp: buildConfig?.timestamp ?? null,
        stateParameterMode: 'viewer-build-config-webgpu-uniform',
        webgpuComputedStatePositions: true,
        webgpu4DStateEvaluationMode:
          'cuda-style-conditional-temporal-mean-position-eval',
        full4DStateEvaluationInWgsl: false,
        rawXyzRepairInVisibleRecordComputeRequired: false,
        reason: null
      }),
      gaussianAttributeEvaluationContract:
        buildWebGpuGaussianAttributeEvaluationContract({
          evaluationMode: candidateAttributeInputLayout?.activeShDegree === 0 ? 'webgpu-sh0-gaussian-render-attribute-eval' : 'webgpu-degree2-spatial-sh-gaussian-render-attribute-eval',
          candidateCount: count,
          computedRenderAttributeCount: count,
          webgpuComputedRenderAttributes: true,
          computedAttributeFields: [
            'radiusPx',
            'colorAlpha.rgb',
            'colorAlpha.a',
            'temporalWeight'
          ],
          partialAttributeFields: [
            'radiusPx-from-scale-mean',
            candidateAttributeInputLayout?.activeShDegree === 0 ? 'colorAlpha.rgb-from-cuda-sh0-constant' : 'colorAlpha.rgb-from-cuda-degree2-spatial-sh-original-position',
            'colorAlpha.a-from-opacity-and-temporal-weight'
          ],
          referenceAssistedAttributeFields: [],
          deferredAttributeFields: [
            'higher-spatial-degree-color',
            'temporal-SH-color'
          ],
          renderAttributeClassification: 'native-webgpu-production-resource',
          renderPayloadClassification:
            'native-webgpu-production-gaussian-render-attributes',
          fullGaussianAttributeEvaluationInWgsl: false,
          candidateAttributeInputLayout,
          spatialShDegree: candidateAttributeInputLayout?.activeShDegree ?? 2,
          spatialShEvaluationMode:
            candidateAttributeInputLayout?.spatialShEvaluation ?? 'cuda-aligned-degree-2-original-position-direction',
          higherSpatialDegreeDeferred: true,
          temporalShEvaluationDeferred: true,
          reason: null
        }),
      gaussianFootprintEvaluationContract:
        buildWebGpuGaussianFootprintEvaluationContract({
          candidateCount: count,
          computedFootprintPayloadCount: count,
          webgpuComputedFootprintPayload: true,
          computedFootprintFields: [
            'conditionalCovariance3D',
            'conic',
            'covariance2D',
            'radiusPx',
            'depth',
            'sortKey'
          ],
          partialFootprintFields: [
            'full-cuda-front-to-back-radius-clamp-parity-deferred'
          ],
          baselineFootprintFields: [],
          fallbackFootprintFields: [],
          deferredFootprintFields: [
            'gpu-tileRange-from-aabb'
          ],
          footprintPayloadClassification:
            'native-webgpu-production-camera-jacobian-conic-resource',
          fullGaussianFootprintEvaluationInWgsl: false,
          rotationAwareCovarianceCount: count,
          cameraJacobianConicCount: count,
          scaleOnlyFallbackCount: 0,
          reason: null
        })
    };
    if (sourceWorkset && result.gpuResources) stateWorksets.set(result.gpuResources, {
      workset:sourceWorkset, raw, device, indices:candidateIndices, packed:rawXyzOpacity,
      identity:sourceWorksetResourceIdentity, start:candidateIndices[0], count,stride:sourceWorkset.contract.selection?.stride??1,
      buffers:[outputBuffer,attributeOutputBuffer,footprintOutputBuffer]
    });
    if (result.gpuResources) owner.detach([outputBuffer, attributeOutputBuffer, footprintOutputBuffer]);
    return result;
  }

  await readbackBuffer.mapAsync(GPUMapMode.READ);
  const statePositions = new Float32Array(readbackBuffer.getMappedRange().slice(0));
  readbackBuffer.unmap();
  await attributeReadbackBuffer.mapAsync(GPUMapMode.READ);
  const renderAttributes = new Float32Array(
    attributeReadbackBuffer.getMappedRange().slice(0)
  );
  attributeReadbackBuffer.unmap();
  await footprintReadbackBuffer.mapAsync(GPUMapMode.READ);
  const footprintPayload = new Float32Array(
    footprintReadbackBuffer.getMappedRange().slice(0)
  );
  footprintReadbackBuffer.unmap();
  const step113DiagnosticFloatOffset = count * 12;
  const step113DiagnosticFloatCount =
    STEP113_DIAGNOSTIC_ROW_COUNT * STEP113_DIAGNOSTIC_VEC4_STRIDE * 4;
  const step113DiagnosticByteOffset =
    step113DiagnosticFloatOffset * Float32Array.BYTES_PER_ELEMENT;
  const step113DiagnosticByteSize =
    step113DiagnosticFloatCount * Float32Array.BYTES_PER_ELEMENT;
  const footprintProductionByteOffset = 0;
  const footprintProductionByteSize =
    footprintProductionVec4Count * 4 * Float32Array.BYTES_PER_ELEMENT;
  const footprintProductionByteEnd =
    footprintProductionByteOffset + footprintProductionByteSize;
  const step113DiagnosticByteEnd =
    step113DiagnosticByteOffset + step113DiagnosticByteSize;
  const step113DiagnosticAlignmentBytes = 16;
  const diagnosticWriteRangeWithinTail =
    step113DiagnosticByteOffset >= step113DiagnosticByteOffset &&
    step113DiagnosticByteEnd <= step113DiagnosticByteEnd;
  const diagnosticRegionsOverlap =
    footprintProductionByteEnd > step113DiagnosticByteOffset &&
    footprintProductionByteOffset < step113DiagnosticByteEnd;
  const step113DiagnosticLayout = {
    schemaVersion: 'phase3-step113-packed-diagnostic-tail-layout-v1',
    packingMode: 'packed-into-footprint-payload-tail-existing-storage-buffer',
    bufferName: 'footprintPayload',
    bufferTotalSizeBytes: footprintOutputByteLength,
    bufferTotalVec4Count: footprintVec4Count,
    productionPayloadOffsetBytes: footprintProductionByteOffset,
    productionPayloadSizeBytes: footprintProductionByteSize,
    productionPayloadEndBytes: footprintProductionByteEnd,
    productionPayloadVec4Offset: 0,
    productionPayloadVec4Count: footprintProductionVec4Count,
    diagnosticTailOffsetBytes: step113DiagnosticByteOffset,
    diagnosticTailSizeBytes: step113DiagnosticByteSize,
    diagnosticTailEndBytes: step113DiagnosticByteEnd,
    diagnosticTailVec4Offset: footprintProductionVec4Count,
    diagnosticTailVec4Count: step113DiagnosticVec4Count,
    requiredAlignmentBytes: step113DiagnosticAlignmentBytes,
    productionPayloadOffsetAligned:
      footprintProductionByteOffset % step113DiagnosticAlignmentBytes === 0,
    diagnosticTailOffsetAligned:
      step113DiagnosticByteOffset % step113DiagnosticAlignmentBytes === 0,
    readbackRangeOffsetAligned:
      step113DiagnosticByteOffset % step113DiagnosticAlignmentBytes === 0,
    productionRecordStrideVec4: 3,
    productionRecordStrideBytes: 3 * 4 * Float32Array.BYTES_PER_ELEMENT,
    productionRecordCount: count,
    diagnosticRowStrideVec4: STEP113_DIAGNOSTIC_VEC4_STRIDE,
    diagnosticRowStrideBytes:
      STEP113_DIAGNOSTIC_VEC4_STRIDE * 4 * Float32Array.BYTES_PER_ELEMENT,
    diagnosticRowCount: STEP113_DIAGNOSTIC_ROW_COUNT,
    regionsOverlap: diagnosticRegionsOverlap,
    bufferCapacitySufficient: step113DiagnosticByteEnd <= footprintOutputByteLength,
    wgslWriteRangeBytes: {
      offset: step113DiagnosticByteOffset,
      size: step113DiagnosticByteSize,
      end: step113DiagnosticByteEnd
    },
    readbackRangeBytes: {
      offset: step113DiagnosticByteOffset,
      size: step113DiagnosticByteSize,
      end: step113DiagnosticByteEnd
    },
    wgslWriteRangeWithinDiagnosticTail: diagnosticWriteRangeWithinTail,
    readbackRangeWithinDiagnosticTail: diagnosticWriteRangeWithinTail,
    productionRecordStridePreserved: true,
    productionRecordCountPreserved: true
  };
  const step113IntermediateReadback = footprintPayload.slice(
    step113DiagnosticFloatOffset,
    step113DiagnosticFloatOffset + step113DiagnosticFloatCount
  );
  const populationSemanticDiagnosticFloatOffset =
    step113DiagnosticFloatOffset + step113DiagnosticFloatCount;
  const populationSemanticDiagnosticFloatCount =
    populationSemanticDiagnosticVec4Count * 4;
  const populationSemanticIntermediateReadback =
    populationSemanticDiagnosticEnabled
      ? footprintPayload.slice(
          populationSemanticDiagnosticFloatOffset,
          populationSemanticDiagnosticFloatOffset +
            populationSemanticDiagnosticFloatCount
        )
      : new Float32Array(0);
  const populationSemanticDiagnosticLayout =
    buildPopulationSemanticEvidenceLayoutContract({
      recordCount: populationSemanticDiagnosticEnabled ? count : 0,
      productionVec4Count: footprintProductionVec4Count,
      step113DiagnosticVec4Count,
      totalVec4Count: footprintVec4Count
    });
  const stateSummary = summarizeComputedStatePositions(statePositions);
  const attributeSummary = summarizeComputedRenderAttributes(renderAttributes);
  const footprintSummary = summarizeComputedFootprintPayload(footprintPayload, count);
  return {
    statePositions,
    renderAttributes,
    footprintPayload,
    step113IntermediateReadback,
    step113IntermediateReadbackRows: Array.from(step113DiagnosticRows),
    populationSemanticIntermediateReadback,
    populationSemanticDiagnosticLayout,
    populationSemanticDiagnosticEnabled,
    candidateAttributeInputLayout,
    diagnosticGpuResourceOwnership:
      'evaluator-call-scoped-destroyed-before-promise-resolution',
    step113DiagnosticBindingEvidence: {
      productionComputeStorageBufferBindingCount: 8,
      deviceDefaultMaxStorageBuffersPerShaderStage: 8,
      adapterSupportedMaxStorageBuffersPerShaderStage:
        device?.limits?.maxStorageBuffersPerShaderStage ?? null,
      requestedMaxStorageBuffersPerShaderStage:
        device?.limits?.maxStorageBuffersPerShaderStage ?? null,
      requiredLimitsRaisedForStep113Diagnostic: false,
      diagnosticPackingMode:
        'packed-into-footprint-payload-tail-existing-storage-buffer',
      diagnosticReadbackSourceBuffer: 'footprintPayload',
      diagnosticPackedTailLayout: step113DiagnosticLayout,
      actualEvidenceSameProductionDispatch: true,
      storageBufferBindingBreakdown: [
        'rawXyzOpacity',
        'timeScale',
        'statePositions',
        'attributeInput',
        'renderAttributes',
        'footprintPayload-with-packed-step113-diagnostic-tail',
        'rotationInput-packed-left-and-right-4d-quaternions',
        'projectionParams'
      ]
    },
    contract: buildWebGpu4DStateSourceContract({
      stateSourceMode: 'webgpu-cuda-conditional-temporal-mean-evaluator',
      candidateCount: count,
      statePositionCount: count,
      computed4DStatePositionCount: stateSummary.computed4DStatePositionCount,
      baselineStatePositionCount: 0,
      unavailableStatePositionCount: stateSummary.unavailableStatePositionCount,
      timestamp: buildConfig?.timestamp ?? null,
      stateParameterMode: 'viewer-build-config-webgpu-uniform',
      webgpuComputedStatePositions: true,
      webgpu4DStateEvaluationMode: 'cuda-style-conditional-temporal-mean-position-eval',
      full4DStateEvaluationInWgsl: false,
      rawXyzRepairInVisibleRecordComputeRequired: false,
      reason:
        stateSummary.computed4DStatePositionCount > 0
          ? null
          : 'webgpu-partial-4d-state-evaluator-produced-no-valid-state-positions'
    }),
    gaussianAttributeEvaluationContract:
      buildWebGpuGaussianAttributeEvaluationContract({
        evaluationMode: candidateAttributeInputLayout?.activeShDegree === 0 ? 'webgpu-sh0-gaussian-render-attribute-eval' : 'webgpu-degree2-spatial-sh-gaussian-render-attribute-eval',
        candidateCount: count,
        computedRenderAttributeCount:
          attributeSummary.computedRenderAttributeCount,
        webgpuComputedRenderAttributes: true,
        computedAttributeFields: [
          'radiusPx',
          'colorAlpha.rgb',
          'colorAlpha.a',
          'temporalWeight'
        ],
        partialAttributeFields: [
          'radiusPx-from-scale-mean',
          candidateAttributeInputLayout?.activeShDegree === 0 ? 'colorAlpha.rgb-from-cuda-sh0-constant' : 'colorAlpha.rgb-from-cuda-degree2-spatial-sh-original-position',
          'colorAlpha.a-from-opacity-and-temporal-weight'
        ],
        referenceAssistedAttributeFields: ['none-for-normal-backend-visible-samples'],
        deferredAttributeFields: [
          'full-conic',
          'full-covariance',
          'higher-spatial-degree-color',
          'temporal-SH-color',
          'tile-range',
          'depth-sort'
        ],
        normalBackendPointRadiusPx:
          attributeSummary.normalBackendPointRadiusPx,
        averageComputedRadiusPx: attributeSummary.averageComputedRadiusPx,
        averageComputedAlpha: attributeSummary.averageComputedAlpha,
        renderAttributeClassification: 'partial-webgpu-computed',
        renderPayloadClassification:
          'partial-webgpu-gaussian-render-attributes',
        fullGaussianAttributeEvaluationInWgsl: false,
        candidateAttributeInputLayout,
        spatialShDegree: candidateAttributeInputLayout?.activeShDegree ?? 2,
        spatialShEvaluationMode:
          candidateAttributeInputLayout?.spatialShEvaluation ?? 'cuda-aligned-degree-2-original-position-direction',
        higherSpatialDegreeDeferred: true,
        temporalShEvaluationDeferred: true,
        reason:
          attributeSummary.computedRenderAttributeCount > 0
            ? null
            : 'webgpu-gaussian-attribute-evaluator-produced-no-valid-attributes'
    }),
    gaussianFootprintEvaluationContract:
      buildWebGpuGaussianFootprintEvaluationContract({
        candidateCount: count,
        computedFootprintPayloadCount:
          footprintSummary.computedFootprintPayloadCount,
        webgpuComputedFootprintPayload: true,
        computedFootprintFields: [
          'conditionalCovariance3D',
          'conic',
          'covariance2D',
          'radiusPx',
          'depth',
          'sortKey'
        ],
        partialFootprintFields: [
          'full-cuda-front-to-back-radius-clamp-parity-deferred'
        ],
        baselineFootprintFields: [],
        fallbackFootprintFields:
          footprintSummary.scaleOnlyFallbackCount > 0
            ? ['step111-scale-only-conic-fallback-for-invalid-jacobian-cases']
            : [],
        deferredFootprintFields: [
          'gpu-aabb-from-projected-center',
          'gpu-tileRange-from-aabb',
          'depth-sort-dispatch'
        ],
        averageComputedConicX: footprintSummary.averageComputedConicX,
        averageComputedFootprintAreaPx:
          footprintSummary.averageComputedFootprintAreaPx,
        footprintPayloadClassification:
          footprintSummary.cameraJacobianConicCount > 0
            ? 'partial-cuda-aligned-rotation-aware-camera-jacobian-conic'
            : 'partial-webgpu-gaussian-footprint',
        fullGaussianFootprintEvaluationInWgsl: false,
        rotationAwareCovarianceCount:
          footprintSummary.rotationAwareCovarianceCount,
        cameraJacobianConicCount: footprintSummary.cameraJacobianConicCount,
        scaleOnlyFallbackCount: footprintSummary.scaleOnlyFallbackCount,
        reason:
          footprintSummary.computedFootprintPayloadCount > 0
            ? null
            : 'webgpu-gaussian-footprint-evaluator-produced-no-valid-payload'
      })
  };
  } catch (error) { failure = error; throw error; } finally {
    await owner.release(failure);
  }
}

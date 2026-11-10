// Saved consumer: expected is a separately retained pre-render request, never a
// projection or pose recovered from the observed production/capture endpoints.
import { getAdoptedBundleContext, adoptedDeterministicState, verifyAdoptedSnapshotCommon, hashAdoptedBytes } from './common_4dgs_adopted_bundle.js';
import { checkInteractive as check, equalInteractive as equal, canonicalInteractive, initializeInteractiveCamera,
  requireInteractiveOrientation } from './common_4dgs_interactive_camera.js';
import { compareWebGpuPresentationFrameIdentity } from './webgpu_presentation_capture_orientation_contract.js';

export const INTERACTIVE_CAPTURE_SCHEMA='adopted-interactive-capture-v1';
export function verifyInteractiveSnapshot(raw,snapshot,expected,cameraIdentity,{allowLegacyOrientation=false}={}) {
  const c=verifyAdoptedSnapshotCommon(raw,snapshot),p=snapshot?.compositingPolicy;
  check(c&&expected?.schema==='adopted-interactive-request-v1'&&expected.inputMode==='interactive'&&
    expected.fixedCudaComparable===false&&expected.profile==='adopted-b-interactive-range'&&
    Number.isSafeInteger(expected.revision)&&expected.revision>0&&
    Number.isSafeInteger(expected.controlsGeneration)&&expected.controlsGeneration>0,'saved-request');
  check(equal(expected.provenance?.asset,c.external)&&equal(expected.provenance?.selection,c.selection)&&
    expected.provenance?.time===c.frame[3],'saved-provenance');
  const initial=expected.provenance?.initial;
  const legacy=initial&& !Object.hasOwn(initial,'orientationRule');
  if(!legacy||!allowLegacyOrientation)requireInteractiveOrientation(initial);
  check(equal(expected.camera?.up,initial?.up),'saved-orientation-axis');
  check(p?.schema==='adopted-interactive-compositing-policy-v1'&&p.purpose==='interactive'&&
    p.executed===true&&p.appliedMode==='NEW-ON'&&p.interactiveApplicationAuthorized===true&&
    p.cameraIdentity===cameraIdentity&&p.scopeIdentity===expected.provenance.scopeIdentity,'saved-policy');
  check(equal(snapshot.interactiveCamera,expected)&&
    equal(snapshot.projection?.values,expected.camera?.projectionValues),'saved-camera');
  for(const f of [snapshot.productionIdentity.productionFrameIdentity,snapshot.productionIdentity.presentedFrameIdentity])
    check(f.cameraMode==='interactive'&&f.cameraIdentity===cameraIdentity&&f.cameraRevision===expected.revision&&
      f.controlsGeneration===expected.controlsGeneration&&f.compositingPurpose==='interactive'&&
      f.compositingRequestIdentity===p.requestIdentity&&f.compositingScopeIdentity===p.scopeIdentity,'saved-frame');
  return c;
}

export async function verifyInteractiveCapture(raw,saved,expectedRequest) {
  check(saved?.schema===INTERACTIVE_CAPTURE_SCHEMA&&expectedRequest?.schema==='interactive-pre-render-v1', 'saved-schema');
  const {binding,cameraIdentity,requestIdentity}=expectedRequest;
  check(typeof requestIdentity==='string'&&requestIdentity.length>0,'saved-request-identity');
  const digest=await hashAdoptedBytes(new TextEncoder().encode(JSON.stringify(canonicalInteractive(binding))).buffer);
  check(digest===cameraIdentity&&equal(saved.request,expectedRequest),'saved-request-digest');
  check(getAdoptedBundleContext(raw),'saved-scene');
  // Read old captures as old binding evidence only; live completion uses the
  // strict default above. An explicit unknown/null rule is never legacy.
  verifyInteractiveSnapshot(raw,saved.snapshot,binding,cameraIdentity,{allowLegacyOrientation:true});
  check(saved.snapshot.compositingPolicy.requestIdentity===requestIdentity,'saved-request-transport');
  const capture=saved.capture,p=saved.snapshot.productionIdentity;
  check(capture?.status==='success'&&capture.captureFreshnessKnown===true&&
    capture.capturedOutputGeneration===p.productionGeneration&&capture.presentedOutputGeneration===p.presentedGeneration,'saved-capture');
  const frames=[p.productionFrameIdentity,p.presentedFrameIdentity,capture.requestedStateIdentity,
    capture.capturedFrameIdentity,capture.presentedFrameIdentity];
  for(const f of frames)check(compareWebGpuPresentationFrameIdentity(frames[0],f,
    f===capture.requestedStateIdentity?{requiredKeys:['datasetCameraLabel','datasetFrameNumber','datasetTime',
      'referenceCameraLabel','outputWidth','outputHeight']}:{}).matches,'saved-endpoint');
  check(new Set(frames.map(f=>f?.frameHash).filter(x=>x!=null)).size<=1,'saved-frame-hash');
  return {status:'verified',schema:INTERACTIVE_CAPTURE_SCHEMA,cameraIdentity,
    orientationRule:binding.provenance.initial.orientationRule??null,
    orientationRuleVerified:Object.hasOwn(binding.provenance.initial,'orientationRule'),
    productionGeneration:p.productionGeneration,fixedCudaComparable:false,imageAgreementVerified:false};
}

// Saved-set CPU boundary. Recompute the immutable initial datum from verified
// input, never from either observed frame. No per-frame/production traversal.
export async function verifyInteractiveResetPair(raw, initialSaved, resetSaved, initialRequest, resetRequest) {
  const a=await verifyInteractiveCapture(raw,initialSaved,initialRequest);
  const b=await verifyInteractiveCapture(raw,resetSaved,resetRequest);
  const x=initialRequest.binding,y=resetRequest.binding,c=getAdoptedBundleContext(raw);
  const initial=initializeInteractiveCamera(raw,c.selection,c.frame[3],
    adoptedDeterministicState(raw).referenceCameraPose,c.camera);
  check(equal(x.provenance,y.provenance)&&equal(x.provenance.initial,initial),'reset-provenance');
  check(equal(x.config,y.config),'reset-config');
  for(const binding of [x,y]) {
    for(const key of ['position','target','up']) check(binding.camera[key].every((v,i)=>
      Math.abs(v-initial[key][i])<=1e-10*Math.max(1,Math.abs(initial[key][i]))),'reset-pose:'+key);
    for(const key of ['fov','aspect','zoom']) check(binding.camera[key]===initial[key],'reset-lens:'+key);
  }
  // Same float32 shader input is required; pose tolerance is the existing
  // controls round-trip tolerance, not a new rendering tolerance.
  check(equal(x.camera.projectionValues,y.camera.projectionValues),'reset-projection');
  check(y.revision>x.revision&&y.controlsGeneration>x.controlsGeneration&&
    b.productionGeneration>a.productionGeneration&&initialRequest.requestIdentity!==resetRequest.requestIdentity&&
    initialRequest.cameraIdentity!==resetRequest.cameraIdentity,'reset-not-fresh');
  return {status:'reset-bindings-verified',fixedCudaComparable:false,imageAgreementVerified:false,
    imageCriterion:'decoded-top-left-RGBA-exact-same-interactive-view',accepted:false};
}

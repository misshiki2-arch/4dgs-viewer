import { FULL_RECEIPT, FULL_PROFILE, FULL_SCOPE_IDENTITY, FULL_COMPARISON, fullCheck, fullScenePlan } from './common_4dgs_full_scene.js';
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'
  ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));

export function verifyFullSnapshot(snapshot, context) {
  const r=snapshot?.fullReceipt,p=r?.productionIdentity,n=context?.rows;
  fullCheck(snapshot?.schema==='adopted-full-capture-snapshot-v1'&&snapshot.status==='ready'&&
    r?.schema===FULL_RECEIPT&&r.profile===FULL_PROFILE&&r.scopeIdentity===FULL_SCOPE_IDENTITY&&
    r.status==='presented'&&r.terminalVerified===true&&r.fullPopulationEvaluated===true&&r.sceneFullyResident===false&&
    equal(r.asset,context.external)&&equal(r.selection,context.selection)&&equal(r.frame,context.frame)&&
    r.selection.start===0&&r.selection.count===n&&r.assetCoverage==='all-indexed-members', 'capture-scope');
  verifyFullResourceEvidence(r,n);
  fullCheck(r.presentation?.queueCompleted===true&&r.presentation.validationError===false&&
    Number.isSafeInteger(p?.productionGeneration)&&p.productionGeneration>0&&p.productionGeneration===p.presentedGeneration&&
    equal(snapshot.productionIdentity,p)&&equal(snapshot.compositingPolicy,r.compositingPolicy)&&
    r.compositingPolicy?.executed===true&&r.compositingPolicy.profile===FULL_PROFILE&&
    r.compositingPolicy.requestIdentity===r.requestIdentity&&r.compositingPolicy.purpose==='normal'&&
    r.compositingPolicy.appliedMode==='NEW-ON'&&typeof r.outputTextureIdentity==='string', 'capture-presentation');
  for(const f of [p.productionFrameIdentity,p.presentedFrameIdentity])fullCheck(f?.generation===p.productionGeneration&&
    f.compositingRequestIdentity===r.requestIdentity&&f.compositingScopeIdentity===r.scopeIdentity&&
    f.compositingPurpose==='normal'&&f.compositingMode==='NEW-ON','capture-endpoint');
  return r;
}

export function verifyFullResourceEvidence(r,n) {
  fullCheck(equal(r.allocation,fullScenePlan(n,r.allocation?.limits))&&
    r.peakResidentRecords===r.allocation.peakResidentRecords&&r.fullCoverage?.verified===true&&
    r.fullCoverage.evaluatedRecords===n&&['duplicateRows','missingRows','outOfRangeRows'].every(k=>r.fullCoverage[k]===0),
    'capture-coverage');
  const e=r.executionPlan;
  fullCheck(e?.executionCompletionContract?.executionCompletionReady===true&&e.recordCount===n&&
    e.capacityOverflowDetected===false&&e.requiredReferenceCount>=0&&
    e.requiredReferenceCount<=e.requiredPaddedReferenceCapacity&&e.requiredPaddedReferenceCapacity<=e.referenceCapacity&&
    [e.scatteredReferenceCount,e.sortedReferenceCount,e.compositedReferenceCount].every(v=>v===e.requiredReferenceCount)&&
    r.hostChunkCount===Math.ceil(Math.min(n,e.referenceCapacity)/64), 'capture-execution');
  fullCheck(['sortOrderViolationCount','droppedReferenceCount','overflowReferenceCount','overflowTileCount',
    'unsortedFallbackTileCount'].every(k=>r.ordering?.[k]===0)&&
    r.ordering.sortedReferenceCount===e.requiredReferenceCount&&r.ordering.sourceReferenceCount===e.requiredReferenceCount&&
    r.summary.compositedReferenceCount===e.requiredReferenceCount&&r.summary.overflowCount===0,'capture-ordering');
}

// Saving support, not production policy. Prepare supplies the independent
// expected and measures served bytes; never derive expected from this receipt.
export function bindFullCaptureRecord(record, expected, observedDelivery) {
  const f=expected?.fixed,r=record?.snapshot?.fullReceipt;
  fullCheck(expected?.schema==='full-frame-expected-v1'&&
    ['webgpu','cpu-transport'].includes(expected.executionKind)&&equal(expected.comparison,FULL_COMPARISON)&&
    Object.keys(expected.sourceDelivery??{}).length>0&&equal(observedDelivery,expected.sourceDelivery),'saved-authority');
  verifyFullSnapshot(record?.snapshot,{external:f?.asset,selection:f?.selection,frame:f?.frame,rows:f?.rows});
  fullCheck(equal(r.config,f.config)&&equal(r.projection,f.projection),'saved-fixed-input');
  return {schema:'full-frame-saved-envelope-v1',executionKind:expected.executionKind,
    sourceDelivery:observedDelivery,record,accepted:false};
}

export function fullCaptureRecord(snapshot,capture,context) {
  const r=verifyFullSnapshot(snapshot,context),p=r.productionIdentity;
  fullCheck(capture?.status==='success'&&capture.captureFreshnessKnown===true&&
    capture.capturedOutputGeneration===p.productionGeneration&&capture.presentedOutputGeneration===p.presentedGeneration,
    'save-generation');
  fullCheck(equal(capture.capturedFrameIdentity,p.productionFrameIdentity)&&
    equal(capture.presentedFrameIdentity,p.presentedFrameIdentity), 'save-endpoints');
  fullCheck(capture.outputTextureIdentity===r.outputTextureIdentity&&
    capture.captureBlobIdentity?.sizeBytes>0&&/^[a-f0-9]{64}$/.test(capture.captureBlobIdentity?.sha256)&&
    capture.encodedPngPixelEvidence?.decodeCompleted===true&&
    capture.alphaNormalizationEvidence?.rgbInvariant===true&&
    capture.encodedPngPixelEvidence.width===p.productionFrameIdentity.outputWidth&&
    capture.encodedPngPixelEvidence.height===p.productionFrameIdentity.outputHeight,
    'save-png-evidence');
  return {schema:'adopted-full-saved-frame-v1',snapshot,
    capture:Object.fromEntries(['status','captureFreshnessKnown','capturedOutputGeneration','presentedOutputGeneration',
      'capturedFrameIdentity','presentedFrameIdentity','requestedStateIdentity','source',
      'outputTextureIdentity','captureBlobIdentity','encodedPngPixelEvidence','alphaNormalizationEvidence',
      'orientationEvidence'].filter(k=>capture[k]!==undefined).map(k=>[k,capture[k]])),
    imageAgreementVerified:false,accepted:false};
}

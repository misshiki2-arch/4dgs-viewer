// Shared by the finite runner and saved-evidence CPU checks. No GPU operation,
// retry, fault injection or result override. Missing evidence never means success.
const check=(value,reason)=>{if(!value)throw Error(reason);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const zeroCounts=['requiredReferenceCount','scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount'];
function terminalComplete(t,request,n) {
  const p=t.executionPlan,o=t.observations;
  check(Number.isSafeInteger(n)&&n>=0&&t.requiredReferenceCount===n&&
    t.classification===(n===0?'zero-reference':'nonzero-reference')&&t.capacity.tileReferenceCapacityReady===true,'terminal-classification');
  check(zeroCounts.every(k=>p[k]===n)&&p.capacityOverflowDetected===false&&p.overflowReferenceCount===0&&
    p.executionCompletionContract.executionCompletionReady===true,'terminal-counts');
  check(o.requestIdentity===request&&o.outputPassSubmitted===true&&o.outputTextureWriteCompleted===true&&
    o.compositedReferenceCount===n&&o.sortedReferenceCount===n&&o.sourceReferenceCount===n&&
    ['overflowCount','sortOrderViolationCount','droppedReferenceCount','overflowReferenceCount','overflowTileCount',
      'unsortedFallbackTileCount'].every(k=>o[k]===0),'terminal-output-ordering');
}
export function judgeNormalZero(seed,result) {
  try {
    const s=seed.record,r=result.record,t=r.terminal,f=r.receipt.productionIdentity;
    check([s,r].every(x=>['contextId','deviceId','outputId'].every(k=>Number.isSafeInteger(x[k])&&x[k]>0)&&
      typeof x.requestIdentity==='string'&&x.requestIdentity.length>0),'zero-owner');
    check(r.caseName==='Z'&&r.receipt.schema==='normal-output-probe-receipt-v1'&&r.receipt.terminalVerified===true,'zero-receipt');
    check(r.receipt.classification==='zero-reference'&&r.receipt.requiredReferenceCount===0&&
      t.classification==='zero-reference'&&t.requiredReferenceCount===0&&t.capacity.tileReferenceCapacityReady===true,'zero-classification');
    terminalComplete(t,r.requestIdentity,0);
    check(s.receipt.classification==='nonzero-reference'&&s.receipt.terminalVerified===true&&
      seed.members.output.some((v,i)=>i%4!==3&&v!==0),'nonblack-seed');
    check(r.deviceId===s.deviceId&&r.contextId===s.contextId&&r.outputId!==s.outputId&&
      r.requestIdentity!==s.requestIdentity&&f.productionGeneration===s.receipt.productionIdentity.productionGeneration+1&&
      f.presentedGeneration===f.productionGeneration,'zero-new-output');
    check([f.productionFrameIdentity,f.presentedFrameIdentity].every(x=>x.generation===f.productionGeneration&&
      x.compositingRequestIdentity===r.requestIdentity)&&r.capture.requestIdentity===r.requestIdentity&&
      r.capture.generation===f.productionGeneration&&r.capture.checkedBeforeAndAfter===true&&
      r.receipt.presentation.queueCompleted===true&&r.receipt.presentation.validationError===false,'zero-endpoints');
    const fmt=r.format;
    check(fmt.width===1280&&fmt.height===720&&fmt.orientation==='top-left'&&
      ['rgba8unorm','bgra8unorm'].includes(fmt.presentFormat)&&fmt.outputStride===5120&&fmt.presentStride===5120&&
      result.members.output.length===5120*720&&result.members.present.length===5120*720&&
      result.members.output.every(v=>v===0)&&result.members.present.every(v=>v===0),'zero-raw-not-clear');
    const z=r.zeroEvidence;
    check(z.requestIdentity===r.requestIdentity&&z.generation===f.productionGeneration&&z.pngStatus==='success'&&
      z.pngFresh===true&&z.pngSize>0&&z.pngDecoded===true&&z.pngWidth===1280&&z.pngHeight===720&&
      z.rgbNonzeroPixelCount===0&&z.alphaOpaquePixelCount===1280*720&&z.alphaZeroPixelCount===0,'zero-decoded-png');
    return {status:'observed-requires-independent-comparison',reason:'zero-terminal-presentation-save-bound'};
  }catch(error){return {status:'unexpected-failure',reason:error.message};}
}

export function judgeNormalRejection(e) {
  try {
    check(e?.schema==='normal-probe-rejection-evidence-v1'&&['C','E','L'].includes(e.caseName),'rejection-schema');
    const request=e.requestIdentity,seed=e.seed;
    check(typeof request==='string'&&request.length>0&&typeof seed.requestIdentity==='string'&&seed.requestIdentity.length>0&&
      request!==seed.requestIdentity&&Number.isSafeInteger(e.deviceId)&&e.deviceId>0&&e.deviceId===seed.deviceId&&
      Number.isSafeInteger(seed.generation)&&seed.generation>0,'rejection-request');
    check(e.adoption.requestIdentity===request&&e.adoption.adopted===false,'candidate-not-adopted');
    check(e.save.requestIdentity===request&&e.save.attempted===true&&e.save.outcome==='refused'&&
      e.save.reason===(e.caseName==='L'?'device-lost':'request-not-current')&&e.save.published===false,'latest-save-refusal');
    const c=e.cache;
    check(c.requestIdentity===request&&c.deviceId===e.deviceId&&c.before.requestIdentity===seed.requestIdentity&&
      c.before.generation===seed.generation&&c.before.valid===true&&c.before.deviceMatches===true,'cache-before');
    if(e.caseName==='L')check(c.after.valid===false&&c.after.present===false&&c.capture.status==='unavailable'&&
      c.capture.reason==='last-valid-webgpu-tile-compositor-output-unavailable'&&e.loss.requestIdentity===request&&
      e.loss.destroyReturned===true&&e.loss.observed===true&&e.loss.reason==='destroyed','loss-cache');
    else check(c.after.valid===true&&c.after.deviceMatches===true&&c.after.requestIdentity===seed.requestIdentity&&
      c.after.generation===seed.generation&&c.capture.status==='success'&&c.capture.requestIdentity===seed.requestIdentity&&
      c.capture.generation===seed.generation&&c.capture.fresh===true,'previous-cache-retained');
    check(e.cause&&e.cause.requestIdentity===request,'cause-binding');
    if(e.caseName==='C') {
      check(e.stage==='terminal-check'&&e.cause.origin==='terminal-validator'&&e.cause.reason==='terminal-completion','capacity-primary');
      check(same(e.allocation,{recordCount:3,tileCount:3600,referenceCapacity:10800})&&
        e.plan.capacityOverflowDetected===true&&e.plan.executionCompletionContract.terminalObserverCompleted===true&&
        e.plan.executionCompletionContract.staticPlanShapeMatches===true&&
        e.plan.requiredReferenceCount===10800&&e.plan.requiredPaddedReferenceCapacity===14400,'capacity-plan');
    }else if(e.caseName==='E') {
      check(e.stage==='presentation'&&e.terminal&&e.terminal.observations.requestIdentity===request,'presentation-terminal');
      terminalComplete(e.terminal,request,e.terminal.requiredReferenceCount);
      const a=e.cause.action;
      check(a?.requestIdentity===request&&a.operation==='destroy-candidate-texture'&&a.returned===true&&
        a.generation===seed.generation+1&&a.sameOutput===true&&e.cause.generation===a.generation&&
        e.cause.outputTextureIdentity===a.outputTextureIdentity,'presentation-fault-binding');
      if(e.cause.kind!=='gpu-validation')return {status:'unexpected-failure',reason:'other-presentation-error'};
      check(['validation-scope','candidate-view','candidate-bind'].includes(e.cause.origin),'presentation-error-origin');
      // WebGPU exposes no structured resource/cause code. Require a known,
      // resource-specific native sentence AND the actual scoped error/action.
      // Unsupported driver wording remains inconclusive, never a generic regex pass.
      const label=a.label;
      check(typeof label==='string'&&/^normal-probe-candidate-\d+$/.test(label),'candidate-label');
      const first=e.cause.message.split('\n').map(x=>x.trim()).find(Boolean);
      if(first!==`Destroyed texture [Texture "${label}"] used in a submit.`&&
        first!==`[Texture "${label}"] is destroyed.`)return {status:'inconclusive',reason:'native-cause-not-identified'};
    }else check(e.stage==='device-loss'&&e.cause.origin==='device-lost-promise'&&e.cause.reason==='destroyed','loss-primary');
    return {status:'expected-rejection-verified',reason:'cause-owner-admission-bound'};
  }catch(error){return {status:'inconclusive',reason:error.message};}
}

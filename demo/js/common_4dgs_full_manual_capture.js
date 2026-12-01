import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';
import {manualHostSpan} from './common_4dgs_manual_observation.js';
import {verifyFullResourceEvidence} from './common_4dgs_full_capture.js';
import {FULL_MANUAL_PROFILE as PROFILE,FULL_MANUAL_POLICY as POLICY,FULL_MANUAL_RECEIPT as RECEIPT,
  FULL_MANUAL_SCOPE_IDENTITY as SCOPE,MANUAL_FRAME_KEYS,fullManualFrameFields} from './common_4dgs_full_manual_contract.js';
import {equalInteractive as equal,checkInteractive as check} from './common_4dgs_interactive_camera.js';
export function verifyFullManualSnapshot(snapshot,expected) {
  const r=snapshot?.fullReceipt,b=expected?.binding,p=r?.productionIdentity;
  check(expected?.schema==='adopted-full-manual-request-v1'&&b?.profile===PROFILE&&
    snapshot?.schema==='adopted-full-manual-snapshot-v1'&&snapshot.status==='ready'&&
    r?.schema===RECEIPT&&r.profile===PROFILE&&r.scopeIdentity===SCOPE&&r.status==='presented'&&
    r.terminalVerified===true&&r.fullPopulationEvaluated===true&&r.sceneFullyResident===false,'manual-snapshot');
  check(equal(r.request,expected)&&equal(r.asset,b.provenance.asset)&&equal(r.selection,b.provenance.selection)&&
    r.selection.start===0&&r.selection.count>0&&r.assetCoverage==='all-indexed-members'&&
    equal(r.config,b.config)&&equal(r.projection,b.camera.projectionValues)&&!Object.hasOwn(r,'frame'),'manual-input');
  verifyFullResourceEvidence(r,r.selection.count);
  const fields=fullManualFrameFields(expected);
  check(r.presentation?.queueCompleted===true&&r.presentation.validationError===false&&
    Number.isSafeInteger(p?.productionGeneration)&&p.productionGeneration>0&&p.productionGeneration===p.presentedGeneration&&
    equal(snapshot.productionIdentity,p)&&equal(snapshot.compositingPolicy,r.compositingPolicy)&&
    r.compositingPolicy?.schema===POLICY&&r.compositingPolicy.executed===true&&r.compositingPolicy.profile===PROFILE&&
    r.compositingPolicy.requestIdentity===expected.requestIdentity&&r.compositingPolicy.purpose==='manual-full'&&
    r.compositingPolicy.appliedMode==='NEW-ON'&&typeof r.outputTextureIdentity==='string','manual-presentation');
  for(const f of [p.productionFrameIdentity,p.presentedFrameIdentity]) {
    check(f?.generation===p.productionGeneration,'manual-generation');
    for(const key of MANUAL_FRAME_KEYS)check(f[key]===fields[key],'manual-frame:'+key);
    check(!Object.hasOwn(f,'datasetCameraLabel')&&!Object.hasOwn(f,'frameNumber')&&!Object.hasOwn(f,'cudaReferenceLabel'),'manual-false-frame');
  }
  return r;
}
export function fullManualCaptureRecord(snapshot,capture,expected) {
  const r=verifyFullManualSnapshot(snapshot,expected),p=r.productionIdentity;
  check(capture?.status==='success'&&capture.captureFreshnessKnown===true&&
    capture.capturedOutputGeneration===p.productionGeneration&&capture.presentedOutputGeneration===p.presentedGeneration&&
    equal(capture.capturedFrameIdentity,p.productionFrameIdentity)&&equal(capture.presentedFrameIdentity,p.presentedFrameIdentity)&&
    capture.outputTextureIdentity===r.outputTextureIdentity,'manual-save-generation');
  check(capture.captureBlobIdentity?.sizeBytes>0&&/^[a-f0-9]{64}$/.test(capture.captureBlobIdentity?.sha256)&&
    capture.encodedPngPixelEvidence?.decodeCompleted===true&&capture.alphaNormalizationEvidence?.rgbInvariant===true&&
    capture.encodedPngPixelEvidence.width===1280&&capture.encodedPngPixelEvidence.height===720,'manual-save-png');
  const keys=['status','captureFreshnessKnown','capturedOutputGeneration','presentedOutputGeneration',
    'capturedFrameIdentity','presentedFrameIdentity','requestedStateIdentity','source','outputTextureIdentity',
    'captureBlobIdentity','encodedPngPixelEvidence','alphaNormalizationEvidence','orientationEvidence'];
  return {schema:'adopted-full-manual-saved-v1',request:expected,snapshot,
    capture:Object.fromEntries(keys.filter(k=>capture[k]!==undefined).map(k=>[k,capture[k]])),
    imageAgreementVerified:false,accepted:false};
}
export function fullManualSaveNames({work,run,purpose}) {
  check(/^[a-z][a-z0-9-]{0,99}$/.test(work)&&Number.isSafeInteger(run)&&run>0&&
    ['freepose','initialcamera-time0','initialcamera-time33','initialcamera-time16_6'].includes(purpose),'manual-save-name');
  const base=`${work}-run${run}-${purpose}`;
  return {record:base+'-record.json',png:base+'-canvas.png',failure:base+'-failure.json'};
}
// Public save owner shared by ordinary UI and CPU transport tests. Capture uses
// the retained presented texture; this function never starts production.
export async function saveFullManualPresented({session,capture,download,naming,executionKind='webgpu',onReleased=()=>{},
  assertOwnerCurrent=()=>{},now=()=>performance.now()}) {
  const names=fullManualSaveNames(naming);let lease=null,primary=null,stage='acquire';
  // Observations are deliberately unable to replace a capture failure.
  const timing=manualHostSpan(now);
  try {
    check(['webgpu','cpu-transport'].includes(executionKind),'manual-execution-kind');
    lease=session.acquireCapture();
    const assertCurrent=()=>{lease.assertCurrent();assertOwnerCurrent();};
    assertCurrent();stage='capture';
    const png=await capture(lease.fields,assertCurrent);assertCurrent();stage='bind';
    const record=fullManualCaptureRecord(lease.snapshot,png,lease.token.request);
    const identity=record.snapshot.productionIdentity;
    const observation={schema:'full-manual-observations-v1',requestIdentity:lease.token.requestIdentity,
      inputIdentity:lease.token.inputIdentity,loadGeneration:lease.token.binding.provenance.loadGeneration,
      productionGeneration:identity.productionGeneration,presentedGeneration:identity.presentedGeneration,
      captureGeneration:png.capturedOutputGeneration,outputTextureIdentity:png.outputTextureIdentity,
      initialization:lease.initialization,render:lease.observation,capture:{schema:'manual-capture-host-v2',...timing.finish()}};
    const envelope={schema:'adopted-full-manual-pair-v2',executionKind,naming,record,observation,accepted:false};
    const blob=new Blob([JSON.stringify(envelope,null,2)+'\n'],{type:'application/json'});
    assertCurrent();stage='download';
    if(download){download(png.blob,names.png);download(blob,names.record);}
    return {envelope,png,recordBlob:blob,names};
  } catch(error) {
    primary=error;
    if(!(error instanceof InteractiveSuperseded))session.fail();
    const failure={schema:'adopted-full-manual-failure-v1',executionKind,naming,accepted:false,
      status:'incomplete',request:lease?.token.request??null,
      failure:{stage,name:String(error.name??'Error').slice(0,80),reason:String(error.message??error).slice(0,512)}};
    try{download?.(new Blob([JSON.stringify(failure,null,2)+'\n'],{type:'application/json'}),names.failure);}catch{}
    throw error;
  } finally {
    lease?.release();
    try{onReleased();}catch(error){if(!primary)throw error;}
  }
}

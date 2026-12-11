import {CONTINUOUS_PROFILE as PROFILE,CONTINUOUS_POLICY as POLICY,CONTINUOUS_RECEIPT as RECEIPT,
  CONTINUOUS_SCOPE as SCOPE,CONTINUOUS_FRAME_KEYS,continuousFrameFields,continuousSelection,continuousCheck as check,
  continuousPresentationBinding,continuousCapAllocation} from './common_4dgs_continuous_contract.js';
import {verifyFullResourceEvidence} from './common_4dgs_full_capture.js';
import {equalInteractive as equal} from './common_4dgs_interactive_camera.js';
import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';

export function verifyContinuousSnapshot(snapshot,request) {
  const r=snapshot?.receipt,b=request?.binding,p=r?.productionIdentity;
  check(request?.schema==='adopted-continuous-request-v1'&&b?.profile===PROFILE&&
    snapshot?.schema==='adopted-continuous-snapshot-v1'&&snapshot.status==='ready'&&r?.schema===RECEIPT&&
    r.profile===PROFILE&&r.scopeIdentity===SCOPE&&r.status==='presented'&&r.terminalVerified===true,'snapshot');
  check(equal(r.request,request)&&equal(r.selection,b.selection)&&
    equal(b.selection,continuousSelection(b.selection.sourceRecords,b.config.stride,b.config.maxVisible))&&
    equal(r.asset,b.provenance.asset)&&r.assetCoverage==='all-indexed-members'&&
    equal(r.config,b.config)&&equal(r.projection,b.camera.projectionValues)&&
    equal(r.presentationExtent,b.presentation)&&r.fullPopulationEvaluated===(b.selection.stride===1)&&
    r.exactFullOutput===(b.selection.stride===1&&b.selection.maxVisible>=b.selection.sourceRecords&&b.config.renderScale===1),
    'input-binding');
  verifyFullResourceEvidence(r,b.selection.candidateCount);
  check(equal(r.capAllocation,continuousCapAllocation(r.allocation,b.selection)),'cap-allocation');
  check(r.presentation?.queueCompleted===true&&r.presentation.validationError===false&&
    equal(snapshot.productionIdentity,p)&&equal(snapshot.compositingPolicy,r.compositingPolicy)&&
    r.compositingPolicy.schema===POLICY&&r.compositingPolicy.profile===PROFILE&&r.compositingPolicy.purpose==='continuous'&&
    r.compositingPolicy.requestIdentity===request.requestIdentity&&r.compositingPolicy.executed===true&&
    r.compositingPolicy.appliedMode==='NEW-ON'&&typeof r.outputTextureIdentity==='string'&&
    Number.isSafeInteger(p?.productionGeneration)&&p.productionGeneration>0&&p.productionGeneration===p.presentedGeneration,'presentation');
  const fields=continuousFrameFields(request);
  for(const [f,extent] of [[p.productionFrameIdentity,b.output],[p.presentedFrameIdentity,b.presentation]]) {
    check(f?.generation===p.productionGeneration,'generation');
    for(const key of CONTINUOUS_FRAME_KEYS)check(f[key]===
      (key==='outputWidth'?extent.width:key==='outputHeight'?extent.height:fields[key]),'frame:'+key);
  }
  check(equal(r.presentationBinding,continuousPresentationBinding(p.productionFrameIdentity,p.presentedFrameIdentity,r.outputTextureIdentity)),
    'presentation-binding');
  return r;
}
export function continuousCaptureRecord(snapshot,capture,request) {
  const r=verifyContinuousSnapshot(snapshot,request),p=r.productionIdentity;
  check(request.binding.preview===false,'preview-save');
  check(capture?.status==='success'&&capture.captureFreshnessKnown===true&&
    capture.capturedOutputGeneration===p.productionGeneration&&capture.presentedOutputGeneration===p.presentedGeneration&&
    equal(capture.capturedFrameIdentity,p.productionFrameIdentity)&&equal(capture.presentedFrameIdentity,p.presentedFrameIdentity)&&
    capture.outputTextureIdentity===r.outputTextureIdentity&&equal(capture.presentationBinding,r.presentationBinding),'save-generation');
  check(capture.captureBlobIdentity?.sizeBytes>0&&/^[a-f0-9]{64}$/.test(capture.captureBlobIdentity?.sha256)&&
    capture.encodedPngPixelEvidence?.decodeCompleted===true&&capture.alphaNormalizationEvidence?.rgbInvariant===true&&
    capture.encodedPngPixelEvidence.width===request.binding.output.width&&
    capture.encodedPngPixelEvidence.height===request.binding.output.height,'save-png');
  const fields=['status','captureFreshnessKnown','capturedOutputGeneration','presentedOutputGeneration','capturedFrameIdentity',
    'presentedFrameIdentity','outputTextureIdentity','presentationBinding','captureBlobIdentity','encodedPngPixelEvidence','alphaNormalizationEvidence'];
  return {schema:'adopted-continuous-saved-v1',request,snapshot,capture:Object.fromEntries(fields.map(k=>[k,capture[k]])),
    imageAgreementVerified:false,accepted:false};
}
export function continuousSaveNames({work,run}) {
  check(/^[a-z][a-z0-9-]{0,99}$/.test(work)&&Number.isSafeInteger(run)&&run>0,'save-name');
  const base=`${work}-run${run}-continuous`;
  return {record:base+'-record.json',png:base+'-native.png',failure:base+'-failure.json'};
}
export async function saveContinuousPresented({session,capture,download,naming,executionKind='webgpu',assertOwnerCurrent=()=>{}}) {
  const names=continuousSaveNames(naming);let lease=null,stage='acquire';
  try {
    check(['webgpu','cpu-transport'].includes(executionKind),'execution-kind');lease=session.acquireCapture();
    const current=()=>{assertOwnerCurrent();lease.assertCurrent();};current();stage='capture';
    const png=await capture(lease.fields,current);current();stage='bind';
    const record=continuousCaptureRecord(lease.snapshot,png,lease.token.request);
    const envelope={schema:'adopted-continuous-pair-v1',executionKind,naming,record,accepted:false};
    const recordBlob=new Blob([JSON.stringify(envelope,null,2)+'\n'],{type:'application/json'});
    current();stage='download';download?.(png.blob,names.png);download?.(recordBlob,names.record);
    return {envelope,png,recordBlob,names};
  }catch(error){
    if(!(error instanceof InteractiveSuperseded)&&stage!=='acquire')session.fail(error);
    const failure={schema:'adopted-continuous-failure-v1',executionKind,naming,status:'incomplete',accepted:false,
      failure:{stage,name:String(error.name).slice(0,80),reason:String(error.message).slice(0,512)}};
    try{download?.(new Blob([JSON.stringify(failure,null,2)+'\n'],{type:'application/json'}),names.failure);}catch{}
    throw error;
  }finally{lease?.release();}
}

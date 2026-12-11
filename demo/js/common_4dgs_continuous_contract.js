import {FULL_SCOPE_IDENTITY} from './common_4dgs_full_scene.js';
import {buildWebGpuProjectionContract} from './common_4dgs_projection_contracts.js';

export const CONTINUOUS_PROFILE='adopted-b-continuous';
export const CONTINUOUS_POLICY='adopted-continuous-policy-v1';
export const CONTINUOUS_RECEIPT='adopted-continuous-receipt-v1';
export const CONTINUOUS_FRAME='adopted-continuous-frame-v1';
export const CONTINUOUS_SCOPE=`${FULL_SCOPE_IDENTITY}:continuous-v1`;
export const continuousCheck=(ok,reason)=>{if(!ok)throw Error('continuous:'+reason);};
export function continuousSelection(n,stride,maxVisible) {
  continuousCheck(Number.isSafeInteger(n)&&n>0&&n<2**24&&Number.isSafeInteger(stride)&&stride>0&&stride<=0xffffffff&&
    Number.isSafeInteger(maxVisible)&&maxVisible>0,'selection');
  return Object.freeze({schema:'continuous-stride-selection-v1',sourceRecords:n,stride,
    candidateCount:Math.ceil(n/stride),maxVisible,visibleLimit:Math.min(maxVisible,Math.ceil(n/stride)),
    order:'source-row-ascending',sourceRowStart:0});
}
export function continuousCamera(camera,scale) {
  continuousCheck(Number.isFinite(scale)&&scale>=.05&&scale<=1,'scale');
  const width=Math.round(1280*scale),height=Math.round(720*scale);
  const screenSpaceCamera=structuredClone(camera.screenSpaceCamera);
  const a=screenSpaceCamera.screenSpaceTransformOverride.intrinsics;
  a.fx*=width/1280;a.cx*=width/1280;a.fy*=height/720;a.cy*=height/720;
  const projection=buildWebGpuProjectionContract({camera:{},screenSpaceCamera,renderW:width,renderH:height,sx:1,sy:1});
  return {camera:{...camera,screenSpaceCamera,projectionValues:Array.from(projection.data)},
    output:{width,height},presentation:{width:1280,height:720,filter:'nearest'}};
}
export const CONTINUOUS_FRAME_KEYS=Object.freeze(['frameIdentitySchema','continuousInputIdentity','cameraMode','cameraIdentity',
  'cameraRevision','controlsGeneration','inputGeneration','selectedTime','effectiveTime','compositingMathVersion',
  'compositingMode','compositingPurpose','compositingScopeIdentity','compositingRequestIdentity','outputWidth','outputHeight',
  'nativeOutputWidth','nativeOutputHeight','presentationWidth','presentationHeight','presentationFilter','loadGeneration']);
export function continuousFrameFields(token) {
  const b=token.binding;
  return {frameIdentitySchema:CONTINUOUS_FRAME,continuousInputIdentity:token.inputIdentity,cameraMode:'continuous',
    cameraIdentity:token.cameraIdentity,cameraRevision:b.revision,controlsGeneration:b.controlsGeneration,inputGeneration:b.epoch,
    selectedTime:b.time.selected,effectiveTime:b.time.effective,compositingMathVersion:'cuda-aligned-composite-v1',
    compositingMode:'NEW-ON',compositingPurpose:'continuous',compositingScopeIdentity:CONTINUOUS_SCOPE,
    compositingRequestIdentity:token.requestIdentity,outputWidth:b.output.width,outputHeight:b.output.height,
    nativeOutputWidth:b.output.width,nativeOutputHeight:b.output.height,presentationWidth:b.presentation.width,
    presentationHeight:b.presentation.height,presentationFilter:b.presentation.filter,loadGeneration:b.provenance.loadGeneration};
}

// The shared frame comparator stays strict. Only this explicit source-to-target
// relation permits different extents, with both ends bound to the same input.
export function compareContinuousPresentationIdentity(source,target) {
  const keys=CONTINUOUS_FRAME_KEYS.filter(k=>!['outputWidth','outputHeight'].includes(k));
  const requiredKeys=[...keys,'generation'],missingKeys=requiredKeys.filter(k=>source?.[k]==null||target?.[k]==null);
  const mismatchedKeys=requiredKeys.filter(k=>source?.[k]!==target?.[k]);
  const require=(ok,key)=>{if(!ok)mismatchedKeys.push(key);};
  require(source?.frameIdentitySchema===CONTINUOUS_FRAME&&target?.frameIdentitySchema===CONTINUOUS_FRAME,'schema');
  require(Number.isSafeInteger(source?.generation)&&source.generation>0,'generation');
  for(const k of ['nativeOutputWidth','nativeOutputHeight','presentationWidth','presentationHeight'])
    require(Number.isSafeInteger(source?.[k])&&source[k]>0,k);
  require(source?.presentationFilter==='nearest','filter');
  require(source?.outputWidth===source?.nativeOutputWidth&&source?.outputHeight===source?.nativeOutputHeight,'native-extent');
  require(target?.outputWidth===source?.presentationWidth&&target?.outputHeight===source?.presentationHeight,'presentation-extent');
  return {matches:!missingKeys.length&&!mismatchedKeys.length,missingKeys,mismatchedKeys,requiredKeys};
}
export function continuousPresentationBinding(source,target,outputTextureIdentity) {
  continuousCheck(compareContinuousPresentationIdentity(source,target).matches&&
    typeof outputTextureIdentity==='string'&&outputTextureIdentity.length>0,'presentation-relation');
  return {schema:'adopted-continuous-presentation-binding-v1',inputIdentity:source.continuousInputIdentity,
    requestIdentity:source.compositingRequestIdentity,loadGeneration:source.loadGeneration,generation:source.generation,
    outputTextureIdentity,native:{width:source.outputWidth,height:source.outputHeight},
    presentation:{width:target.outputWidth,height:target.outputHeight,filter:source.presentationFilter}};
}

export function continuousCapAllocation(plan,selection) {
  continuousCheck(plan?.recordCount===selection?.candidateCount,'cap-allocation');
  const enabled=selection.visibleLimit<plan.recordCount,stages=enabled?Math.ceil(Math.log2(plan.recordCount)):0;
  const textureBytes=enabled?plan.textureBytes:0,prefixBytes=enabled?plan.recordCount*8:0,uniformBytes=stages*16;
  return {schema:'continuous-cap-allocation-v1',scope:'candidate-and-cap-only',enabled,scanStages:stages,
    additionalTextureBytes:textureBytes,prefixBufferCount:enabled?2:0,prefixBufferBytes:prefixBytes,
    uniformBufferCount:stages,uniformBufferBytes:uniformBytes,
    activeFrameAdditionalPeakBytes:textureBytes+prefixBytes+uniformBytes,
    candidateAndCapRetainedThroughLayoutBytes:plan.textureBytes+(plan.coverageWords+4)*4+textureBytes+prefixBytes+uniformBytes,
    pendingGpuBytes:0,postFrameCapResidentBytes:0,totalFramePeakMeasured:false,pipelineDriverBytes:null};
}

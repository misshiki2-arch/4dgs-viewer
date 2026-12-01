import {FULL_SCOPE,FULL_SCOPE_IDENTITY} from './common_4dgs_full_scene.js';
export const FULL_MANUAL_PROFILE='adopted-b-manual-full';
export const FULL_MANUAL_POLICY='adopted-full-manual-policy-v1';
export const FULL_MANUAL_RECEIPT='adopted-full-manual-receipt-v1';
export const FULL_MANUAL_FRAME='adopted-full-manual-frame-v1';
export const FULL_MANUAL_SCOPE_IDENTITY=`${FULL_SCOPE_IDENTITY}:manual-v1`;
export const FULL_MANUAL_SCOPE=Object.freeze({...FULL_SCOPE,id:FULL_MANUAL_PROFILE});
export const MANUAL_FRAME_KEYS=Object.freeze(['frameIdentitySchema','manualInputIdentity','cameraIdentity',
  'selectedTime','effectiveTime','inputGeneration','cameraRevision','controlsGeneration',
  'compositingMathVersion','compositingMode','compositingPurpose','compositingScopeIdentity',
  'compositingRequestIdentity','outputWidth','outputHeight']);
export function fullManualFrameFields(token) {
  const b=token.binding;
  return {frameIdentitySchema:FULL_MANUAL_FRAME,manualInputIdentity:token.inputIdentity,
    cameraMode:'manual-full',cameraIdentity:token.cameraIdentity,cameraRevision:b.revision,
    controlsGeneration:b.controlsGeneration,inputGeneration:b.inputGeneration,
    selectedTime:b.time.selected,effectiveTime:b.time.effective,
    compositingMathVersion:FULL_SCOPE.mathVersion,compositingMode:'NEW-ON',compositingPurpose:'manual-full',
    compositingScopeIdentity:FULL_MANUAL_SCOPE_IDENTITY,compositingRequestIdentity:token.requestIdentity,
    outputWidth:1280,outputHeight:720};
}

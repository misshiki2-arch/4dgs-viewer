import {FULL_MANUAL_PROFILE} from './common_4dgs_full_manual_contract.js';
import {CONTINUOUS_PROFILE} from './common_4dgs_continuous_contract.js';
import {continuousStartupParameters,continuousStartupInput,activateContinuousScene} from './common_4dgs_continuous.js';
import {fullManualStartupParameters,fullManualStartupInput,activateFullManualScene} from './common_4dgs_full_manual.js';
import { verifyInteractiveNormalReceipt } from './common_4dgs_interactive_receipt.js';
import { NORMAL_ADOPTED_SCOPE as scope, NORMAL_SCOPE_IDENTITY } from './common_4dgs_normal_adopted_scope.js';
import { normalStartupParameters, normalStartupInput, activateNormalAdoptedScene } from './common_4dgs_normal_on.js';
import { getAdoptedBundleContext, adoptedDeterministicState, validateAdoptedFrameConfig,
  hashAdoptedBytes } from './common_4dgs_adopted_bundle.js';
import { initializeInteractiveCamera, canonicalInteractiveCamera, freezeInteractive as freeze,
  equalInteractive as equal, canonicalInteractive, checkInteractive as check,
  requireInteractiveOrientation, INTERACTIVE_ORIENTATION_RULE } from './common_4dgs_interactive_camera.js';
import { PRODUCTION_DEPTH_ORDER, PRODUCTION_SORT_ALGORITHM } from './common_4dgs_record_contracts.js';
import { verifyInteractiveSnapshot } from './common_4dgs_interactive_capture.js';
import { INTERACTIVE_INPUT_POLICY, InteractiveSuperseded } from './common_4dgs_interactive_operations.js';

export const INTERACTIVE_PROFILE = 'adopted-b-interactive-range';
export const INTERACTIVE_POLICY_VERSION = 'adopted-interactive-compositing-policy-v1';
const scenes=new WeakSet(),tokens=new WeakSet();
export const isInteractiveAdoptedScene=raw=>!!raw&&scenes.has(raw);
export function adoptedStartupParameters(search) {
  const p=new URLSearchParams(search||'');
  if(p.get('adoptedProfile')===CONTINUOUS_PROFILE)return continuousStartupParameters(p);
  if(p.get('adoptedProfile')===FULL_MANUAL_PROFILE)return fullManualStartupParameters(p);
  if(p.get('adoptedProfile')!==INTERACTIVE_PROFILE)return normalStartupParameters(search);
  check(p.getAll('adoptedProfile').length===1,'duplicate-profile');
  p.set('adoptedProfile',scope.id);
  const result=normalStartupParameters(p);result.set('adoptedProfile',INTERACTIVE_PROFILE);return result;
}
export const adoptedStartupInput=profile=>profile===CONTINUOUS_PROFILE?continuousStartupInput():profile===FULL_MANUAL_PROFILE?fullManualStartupInput():profile===INTERACTIVE_PROFILE
  ? {...scope.input,normalProfile:profile}:normalStartupInput(profile);
export function activateAdoptedProfile(raw,profile,input) {
  if(profile===CONTINUOUS_PROFILE)return activateContinuousScene(raw,input);
  if(profile===FULL_MANUAL_PROFILE)return activateFullManualScene(raw,input);
  if(profile!==INTERACTIVE_PROFILE)return activateNormalAdoptedScene(raw,profile,input);
  const c=getAdoptedBundleContext(raw);
  check(equal(input,scope.input)&&c&&equal(c.external,scope.input.authority)&&
    equal(c.selection,scope.input.selection)&&c.rows===scope.rows&&equal(c.frame,scope.frame)&&
    equal(c.activeSh,[0,0])&&equal(c.maximumSh,[3,2])&&c.physicalSh===16,'loader-authority');
  scenes.add(raw);
}
export async function interactiveDigest(value) {
  return hashAdoptedBytes(new TextEncoder().encode(JSON.stringify(canonicalInteractive(value))).buffer);
}

export function createInteractiveSession(raw,loadGeneration) {
  check(isInteractiveAdoptedScene(raw)&&Number.isSafeInteger(loadGeneration),'scene');
  const c=getAdoptedBundleContext(raw),ref=adoptedDeterministicState(raw);
  const initial=initializeInteractiveCamera(raw,c.selection,c.frame[3],ref.referenceCameraPose,c.camera);
  const provenance=freeze({schema:'interactive-initial-pivot-v1',scopeIdentity:NORMAL_SCOPE_IDENTITY,
    profile:INTERACTIVE_PROFILE,loadGeneration,asset:c.external,selection:c.selection,time:c.frame[3],
    reference:ref.referenceCameraPose,initial});
  let revision=0,controlsGeneration=0,inputGeneration=0,current=null,presented=null,failed=false;
  const owner={raw,initial,provenance,
    invalidateInput() {inputGeneration++;presented=null;},
    observe(camera,controls,reset=false) {
      getAdoptedBundleContext(raw);
      requireInteractiveOrientation(initial);
      const input=canonicalInteractiveCamera(camera,controls.target,initial);
      check(equal(input.up,initial.up),'up-changed');
      if(reset)controlsGeneration++;
      if(reset||!current||current.inputGeneration!==inputGeneration||!equal(input,current.camera)) {
        revision++;
        current=freeze({schema:'adopted-interactive-request-v1',profile:INTERACTIVE_PROFILE,
          inputMode:'interactive',inputPolicy:INTERACTIVE_INPUT_POLICY,inputGeneration,
          fixedCudaComparable:false,revision,controlsGeneration,provenance,camera:input});
      }
      return current;
    },
    async latch(requestIdentity,frameInput,captured=current) {
      check(current&&typeof requestIdentity==='string'&&requestIdentity.length>0,'request');
      check(!failed,'failed-input');
      if(captured!==current||captured.inputGeneration!==inputGeneration)throw new InteractiveSuperseded('before-digest');
      const context=validateAdoptedFrameConfig({...frameInput,raw});
      check(context&&frameInput.backgroundGray===0&&frameInput.buildConfig.useRot4d===true&&
        frameInput.buildConfig.useNativeRot4d===true&&frameInput.buildConfig.useNativeMarginal===true,'frame-config');
      check(scope.mathVersion==='cuda-aligned-composite-v1'&&scope.depthOrder===PRODUCTION_DEPTH_ORDER&&
        scope.sortAlgorithm===PRODUCTION_SORT_ALGORITHM,'math-contract');
      const config=freeze(structuredClone(frameInput.buildConfig));
      const binding=freeze({...captured,config});
      const cameraIdentity=await interactiveDigest(binding);
      if(current!==captured||captured.inputGeneration!==inputGeneration)throw new InteractiveSuperseded('digest');
      const token=Object.freeze({schema:INTERACTIVE_POLICY_VERSION,profile:INTERACTIVE_PROFILE,
        scopeIdentity:NORMAL_SCOPE_IDENTITY,raw,owner,requestIdentity,cameraIdentity,binding,
        request:freeze({schema:'interactive-pre-render-v1',requestIdentity,cameraIdentity,binding})});
      tokens.add(token);return token;
    },
    matches(token) { return tokens.has(token)&&token.owner===owner&&current?.revision===token.binding.revision&&
      current.controlsGeneration===token.binding.controlsGeneration&&inputGeneration===token.binding.inputGeneration&&!failed; },
    canReuse(token) { return owner.matches(token)&&presented?.cameraIdentity===token.cameraIdentity; },
    normalCompleted(token,receipt) {
      if(!owner.matches(token))throw new InteractiveSuperseded('normal-completion');
      try{verifyInteractiveNormalReceipt(receipt,token);}catch(error){failed=true;throw error;}
      presented=token;return true;
    },
    completed(token,snapshot) {
      if(!owner.matches(token))return false;
      try {verifyInteractiveSnapshot(raw,snapshot,token.binding,token.cameraIdentity);}
      catch(error) {failed=true;throw error;}
      const p=snapshot?.productionIdentity;
      if(snapshot?.status!=='ready'||snapshot.compositingPolicy?.executed!==true||
        snapshot.compositingPolicy.requestIdentity!==token.requestIdentity||
        p?.productionGeneration<=0||p.productionGeneration!==p.presentedGeneration||
        [p.productionFrameIdentity,p.presentedFrameIdentity].some(f=>f?.cameraIdentity!==token.cameraIdentity||
          f?.cameraRevision!==token.binding.revision||f?.controlsGeneration!==token.binding.controlsGeneration)) {
        failed=true;return false;
      }
      presented=token;return true;
    },
    fail(token=null) {if (token===null||tokens.has(token)&&token.owner===owner) failed=true;},
    capture(snapshot,options={},frameInput) {
      const token=presented;
      check(token&&owner.matches(token),'capture-pending');
      validateInteractiveFrame({...frameInput,raw,projectionData:token.binding.camera.projectionValues},token);
      verifyInteractiveSnapshot(raw,snapshot,token.binding,token.cameraIdentity);
      const p=snapshot?.productionIdentity;
      check(snapshot?.status==='ready'&&snapshot.compositingPolicy?.executed===true&&
        snapshot.compositingPolicy.schema===INTERACTIVE_POLICY_VERSION&&
        p?.productionGeneration>0&&p.productionGeneration===p.presentedGeneration,'capture-status');
      const fields=interactiveFrameFields(token);
      for(const f of [p.productionFrameIdentity,p.presentedFrameIdentity])
        for(const [k,v] of Object.entries(fields))check(f?.[k]===v,'capture-binding:'+k);
      for(const [k,v] of Object.entries(fields))check(options[k]===undefined||options[k]===v,'capture-option:'+k);
      const captured=current;
      return {fields,generation:p.productionGeneration,expected:token.request,assertCurrent(nextRaw,nextLoad) {
        check(!failed,'failed-input');
        if(nextRaw!==raw||nextLoad!==loadGeneration||current!==captured||!owner.matches(token))
          throw new InteractiveSuperseded('capture-changed');
      }};
    },
    deterministicState(token) {
      assertInteractiveFrameScope(token);
      return {...ref,cameraSource:'interactive-threejs-canonical-basis',cameraControlContract:'interactive-from-reference',
        fixedReferenceCameraActivationMode:null,cameraOrientationPolicy:INTERACTIVE_ORIENTATION_RULE,
        actualCameraPosition:token.binding.camera.position,actualControlsTarget:token.binding.camera.target,
        actualCameraUp:token.binding.camera.up,interactiveCamera:token.binding};
    }
  };
  return owner;
}
export function assertInteractiveFrameScope(token) {
  check(tokens.has(token)&&isInteractiveAdoptedScene(token.raw),'unverified-token');
  getAdoptedBundleContext(token.raw);return token;
}
export function validateInteractiveFrame(input,token) {
  assertInteractiveFrameScope(token);
  check(input.raw===token.raw&&token.owner.matches(token),'stale-token');
  const c=validateAdoptedFrameConfig(input);
  check(equal(input.buildConfig,token.binding.config)&&input.backgroundGray===0&&
    equal(Array.from(input.projectionData),token.binding.camera.projectionValues),'dispatch-input');
  return c;
}
export function interactiveFrameFields(token) {
  assertInteractiveFrameScope(token);
  return {cameraMode:'interactive',cameraIdentity:token.cameraIdentity,cameraRevision:token.binding.revision,
    controlsGeneration:token.binding.controlsGeneration,compositingMathVersion:scope.mathVersion,
    compositingMode:'NEW-ON',compositingPurpose:'interactive',compositingScopeIdentity:token.scopeIdentity,
    compositingRequestIdentity:token.requestIdentity};
}

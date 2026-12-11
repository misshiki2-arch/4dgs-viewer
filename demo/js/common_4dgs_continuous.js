import {activateFullManualScene,createFullManualSession,fullManualStartupInput,fullManualStartupParameters} from './common_4dgs_full_manual.js';
import {FULL_MANUAL_PROFILE} from './common_4dgs_full_manual_contract.js';
import {getAdoptedBundleContext,hashAdoptedBytes} from './common_4dgs_adopted_bundle.js';
import {freezeInteractive as freeze,equalInteractive as equal,canonicalInteractive} from './common_4dgs_interactive_camera.js';
import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';
import {CONTINUOUS_PROFILE as PROFILE,CONTINUOUS_POLICY as POLICY,CONTINUOUS_SCOPE as SCOPE,
  continuousCheck as check,continuousSelection,continuousCamera,continuousFrameFields} from './common_4dgs_continuous_contract.js';
import {verifyContinuousSnapshot} from './common_4dgs_continuous_capture.js';
const scenes=new WeakSet(),tokens=new WeakSet();
export const isContinuousScene=raw=>!!raw&&scenes.has(raw);
export const continuousStartupInput=()=>({...fullManualStartupInput(),normalProfile:PROFILE});
export function continuousStartupParameters(search) {
  const p=new URLSearchParams(search);check(p.getAll('adoptedProfile').length===1&&p.get('adoptedProfile')===PROFILE,'query');
  p.set('adoptedProfile',FULL_MANUAL_PROFILE);const result=fullManualStartupParameters(p);result.set('adoptedProfile',PROFILE);return result;
}
export function activateContinuousScene(raw,input){activateFullManualScene(raw,input);scenes.add(raw);}
const digest=async x=>hashAdoptedBytes(new TextEncoder().encode(JSON.stringify(canonicalInteractive(x))).buffer);
export async function createContinuousSession(raw,loadGeneration,options={}) {
  check(isContinuousScene(raw),'scene');
  const source=await createFullManualSession(raw,loadGeneration,options),c=getAdoptedBundleContext(raw);
  let latest=null,revision=0,ops=null,failed=false,presented=null,lease=null;
  const owner={raw,profile:PROFILE,initial:source.initial,measurement:source.measurement,provenance:source.provenance,
    attachOperations(value){check(!ops,'operations-owner');ops=value;},
    setTime:value=>source.setTime(value),getTime:()=>source.getTime(),
    observe(camera,controls,reset=false,quality={baseConfig:{stride:1,maxVisible:200000,renderScale:1},effectiveConfig:{stride:1,maxVisible:200000,renderScale:1}}) {
      check(!failed,'failed');const b=source.observe(camera,controls,reset),q=quality.effectiveConfig;
      const selected=continuousSelection(raw.N,q.stride,q.maxVisible),geometry=continuousCamera(b.camera,q.renderScale);
      const config={...b.config,...q,timestamp:b.time.selected};
      const value={profile:PROFILE,sourceCamera:b.camera,controlsGeneration:b.controlsGeneration,
        time:b.time,quality,config,selection:selected,provenance:b.provenance,...geometry};
      if(!latest||!equal({...latest,revision:undefined},value))latest=freeze({...value,revision:++revision});
      return latest;
    },
    remember(camera,controls){const b=source.observe(camera,controls);source.rememberCommit(b,camera,controls);},
    restore(camera,controls){source.restoreCommitted(camera,controls);latest=null;},
    invalidateInput(){source.invalidateInput();latest=null;presented=null;},
    async latch(requestIdentity,operation) {
      check(!failed&&ops&&typeof requestIdentity==='string'&&requestIdentity.length>0,'request');
      const captured=ops.admit(operation),binding=freeze({...captured,epoch:operation.epoch,preview:operation.preview});
      const cameraIdentity=await digest(binding.camera),inputIdentity=await digest(binding);
      ops.admit(operation);
      const request=freeze({schema:'adopted-continuous-request-v1',requestIdentity,cameraIdentity,inputIdentity,binding});
      const token=Object.freeze({schema:POLICY,profile:PROFILE,scopeIdentity:SCOPE,raw,owner,operation,requestIdentity,
        cameraIdentity,inputIdentity,binding,request});tokens.add(token);return token;
    },
    matches(token){return tokens.has(token)&&token.owner===owner&&!failed&&ops.current(token.operation);},
    normalCompleted(token,snapshot) {
      if(!owner.matches(token))throw new InteractiveSuperseded('continuous-completion');
      verifyContinuousSnapshot(snapshot,token.request);
      const confirmed=ops.presented(token.operation);presented={token,snapshot,confirmed};return confirmed;
    },
    canReuse(token){return owner.matches(token)&&presented?.token===token;},
    captureBusy:()=>lease!==null,
    acquireCapture() {
      check(!lease&&presented?.confirmed&&!ops.state().active&&ops.confirmed(presented.token.operation)&&owner.matches(presented.token),'save-unavailable');
      const saved=presented,key={};lease=key;
      verifyContinuousSnapshot(saved.snapshot,saved.token.request);
      return {token:saved.token,snapshot:saved.snapshot,fields:continuousFrameFields(saved.token),
        assertCurrent(){check(!failed,'save-primary');if(lease!==key||presented!==saved||!owner.matches(saved.token)||!ops.confirmed(saved.token.operation))
          throw new InteractiveSuperseded('continuous-capture');},release(){if(lease===key)lease=null;}};
    },
    fail(error){failed=true;presented=null;source.fail();ops?.fail(error);},
    displayState(){return {selectedTime:source.getTime(),presentedTime:presented?.token.binding.time.selected??null,
      quality:presented?.token.binding.quality??null,confirmed:!!presented?.confirmed&&ops.confirmed(presented.token.operation),failed};},
    deterministicState(token){assertContinuousToken(token);return {active:true,cameraSource:token.binding.camera.gpuInputSource,
      actualCameraPosition:token.binding.camera.position,actualControlsTarget:token.binding.camera.target,actualCameraUp:token.binding.camera.up,
      datasetTime:token.binding.time.selected,webgpuProductionResidentSelectionMode:'range',
      webgpuProductionResidentRangeStart:c.selection.start,webgpuProductionResidentRangeCount:c.selection.count,...continuousFrameFields(token)};}
  };
  return owner;
}
export function assertContinuousToken(token){check(tokens.has(token)&&isContinuousScene(token.raw),'unverified-token');getAdoptedBundleContext(token.raw);return token;}
export function validateContinuousFrame(input,token) {
  assertContinuousToken(token);const b=token.binding,c=getAdoptedBundleContext(input.raw);
  check(input.raw===token.raw&&equal(input.buildConfig,b.config)&&input.backgroundGray===0&&
    input.canvasWidth===b.output.width&&input.canvasHeight===b.output.height&&
    equal(Array.from(input.projectionData),b.camera.projectionValues)&&
    equal(input.productionResidentSelectionRequest,{mode:'range',rangeStart:c.selection.start,rangeCount:c.selection.count}),'dispatch-binding');
  if(!token.owner.matches(token))throw new InteractiveSuperseded('continuous-dispatch');return c;
}

import {FULL_PROFILE} from './common_4dgs_full_scene.js';
import {normalStartupParameters} from './common_4dgs_normal_on.js';
import {FULL_MANUAL_PROFILE as PROFILE,FULL_MANUAL_POLICY as POLICY,FULL_MANUAL_SCOPE as scope,
  FULL_MANUAL_SCOPE_IDENTITY as scopeIdentity,fullManualFrameFields} from './common_4dgs_full_manual_contract.js';
import {getAdoptedBundleContext,adoptedFrameArguments,adoptedDeterministicState,
  validateAdoptedManualFrameConfig,hashAdoptedBytes} from './common_4dgs_adopted_bundle.js';
import {initializeFullInteractiveCamera,canonicalInteractiveCamera,freezeInteractive as freeze,
  equalInteractive as equal,canonicalInteractive,checkInteractive as check} from './common_4dgs_interactive_camera.js';
import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';
import {verifyFullManualSnapshot} from './common_4dgs_full_manual_capture.js';
import {manualHostSpan} from './common_4dgs_manual_observation.js';
import {buildWebGpuProjectionContract} from './common_4dgs_projection_contracts.js';
const scenes=new WeakSet(),tokens=new WeakSet();
export const isFullManualScene=raw=>!!raw&&scenes.has(raw);
export function fullManualStartupParameters(search) {
  const p=new URLSearchParams(search);check(p.getAll('adoptedProfile').length===1,'manual-query');
  check(p.get('adoptedProfile')===PROFILE,'manual-profile');p.set('adoptedProfile',FULL_PROFILE);
  const result=normalStartupParameters(p);result.set('adoptedProfile',PROFILE);return result;
}
export const fullManualStartupInput=()=>({...scope.input,normalProfile:PROFILE});
export function activateFullManualScene(raw,input) {
  const c=getAdoptedBundleContext(raw);
  check(equal(input,scope.input)&&c&&equal(c.external,scope.input.authority)&&
    equal(c.selection,scope.input.selection)&&c.rows===scope.rows&&equal(c.frame,scope.frame)&&
    equal(c.activeSh,[0,0])&&equal(c.maximumSh,[3,2])&&c.physicalSh===16,'manual-loader');
  scenes.add(raw);
}
export function fullManualTime(value) {
  check(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=33,'manual-time');
  return freeze({selected:value,effective:Math.fround(value),coordinate:'dataset',divisor:1});
}
export function fullManualConfig(raw,time) {
  fullManualTime(time);
  return freeze({...adoptedFrameArguments(raw).buildConfig,timestamp:time,maxVisible:200000,
    useRot4d:true,useNativeRot4d:true,useNativeMarginal:true,forceSh3d:false,
    interactionActive:false,playbackActive:false,qualityOverrideActive:false,qualityOverrideReason:'none',
    temporalPrefilterMode:'off',useTemporalIndex:false,useTemporalIndexCache:true,temporalWindowMode:'max',
    fixedWindowRadius:0,useTemporalBucket:false,useTemporalBucketCache:true,temporalBucketWidth:.05,
    temporalBucketRadius:1,qualityOverrideReasons:[],enablePackedVisiblePath:true});
}
const digest=async value=>hashAdoptedBytes(new TextEncoder().encode(JSON.stringify(canonicalInteractive(value))).buffer);
// The operation representation and the dispatched representation have different
// numerical provenance. Compare actual operation changes without an epsilon.
const operationState=({screenSpaceCamera,projectionValues,gpuInputSource,...pose})=>pose;
const sameOperation=(a,b)=>equal(operationState(a),operationState(b));
export async function createFullManualSession(raw,loadGeneration,options={}) {
  check(isFullManualScene(raw)&&Number.isSafeInteger(loadGeneration),'manual-scene');
  const c=getAdoptedBundleContext(raw),ref=adoptedDeterministicState(raw);
  const initializationSpan=manualHostSpan(options.now);
  const {initial,measurement}=await initializeFullInteractiveCamera(raw,c.selection,c.frame[3],ref.referenceCameraPose,c.camera,options);
  const initialization=freeze({schema:'full-manual-initialization-v1',loadGeneration,
    ...initializationSpan.finish(),focus:measurement});
  const provenance=freeze({schema:'adopted-full-manual-initial-v1',scopeIdentity,profile:PROFILE,loadGeneration,
    asset:c.external,selection:c.selection,initialReference:{frame:c.frame,camera:ref.referenceCameraPose},initial});
  const screenSpaceCamera=adoptedFrameArguments(raw).screenSpaceCamera;
  const referenceInput=freeze({gpuInputSource:'verified-adopted-runtime',screenSpaceCamera,
    projectionValues:Array.from(buildWebGpuProjectionContract({camera:{},screenSpaceCamera,
      renderW:c.camera.width,renderH:c.camera.height,sx:1,sy:1}).data)});
  let revision=0,controlsGeneration=0,inputGeneration=0,current=null,lastCommit=null,presented=null,
    selectedTime=c.frame[3],failed=false,lease=null,processingTime=null,lastPresentedTime=null;
  function observe(camera,controls,reset=false,restored=null) {
    getAdoptedBundleContext(raw);check(!failed,'manual-failed');
    const pose=canonicalInteractiveCamera(camera,controls.target,initial),time=fullManualTime(selectedTime);
    check(equal(pose.up,[0,0,1]),'manual-up');
    let bound;
    if(restored) {
      check(sameOperation(pose,restored),'manual-restore-operation');
      bound=restored;
    } else if(reset||!current) {
      // Same applied-initial geometry tolerance as replaceInteractiveControls;
      // never used to discard operation changes or to compare GPU components.
      check(pose.position.every((x,i)=>Math.abs(x-initial.position[i])<=1e-10*Math.max(1,Math.abs(x)))&&
        equal(pose.target,initial.target)&&pose.forward.reduce((s,x,i)=>s+x*initial.forward[i],0)>1-1e-10,
        'manual-initial-operation');
      bound=freeze({...pose,...referenceInput});
    } else if(sameOperation(pose,current.camera))bound=current.camera;
    else bound=freeze({...pose,gpuInputSource:'interactive-threejs-canonical-basis'});
    if(reset||restored)controlsGeneration++;
    if(reset||restored||!current||current.inputGeneration!==inputGeneration||!equal(bound,current.camera)||!equal(time,current.time)) {
      current=freeze({schema:'adopted-full-manual-input-v2',profile:PROFILE,inputMode:'manual-full',
        revision:++revision,controlsGeneration,inputGeneration,provenance,camera:bound,time,
        config:fullManualConfig(raw,selectedTime)});
    }
    return current;
  }
  const owner={raw,initial,provenance,measurement,profile:PROFILE,
    invalidateInput(){inputGeneration++;presented=null;},
    setTime(value){fullManualTime(value);selectedTime=value;},
    getTime(){return selectedTime;},
    displayState(){return {selectedTime,processingTime,presentedTime:lastPresentedTime,currentPresentation:!!presented,failed};},
    settledDisplay(){processingTime=null;},
    observe(camera,controls,reset=false){return observe(camera,controls,reset);},
    rememberCommit(snapshot,camera,controls){
      check(!failed&&snapshot===current&&controls.object===camera,'manual-commit');
      const pose=canonicalInteractiveCamera(camera,controls.target,initial);
      check(sameOperation(pose,snapshot.camera),'manual-commit-operation');
      const state=controls.captureConfirmedState();
      lastCommit={snapshot,camera,controls,state};
    },
    restoreCommitted(camera,controls){
      getAdoptedBundleContext(raw);check(!failed,'manual-failed');
      check(lastCommit,'manual-no-commit');
      check(lastCommit.camera===camera&&lastCommit.controls===controls&&controls.object===camera,'manual-restore-owner');
      const pose=canonicalInteractiveCamera(camera,controls.target,initial);
      check(equal(pose.up,[0,0,1]),'manual-up');
      controls.restoreConfirmedState(lastCommit.state);
      const p=lastCommit.snapshot.camera;
      selectedTime=lastCommit.snapshot.time.selected;
      owner.invalidateInput();
      return observe(camera,controls,false,p);
    },
    async latch(requestIdentity,input,captured=current) {
      check(!failed&&typeof requestIdentity==='string'&&requestIdentity.length>0,'manual-request');
      const assertCurrent=()=>{if(captured!==current||captured.inputGeneration!==inputGeneration)throw new InteractiveSuperseded('manual-digest');};
      assertCurrent();
      validateAdoptedManualFrameConfig({...input,raw},captured.time.selected);
      check(input.backgroundGray===0&&equal(input.buildConfig,captured.config),'manual-config');
      const cameraIdentity=await digest(captured.camera);assertCurrent();
      const inputIdentity=await digest(captured);assertCurrent();
      const request=freeze({schema:'adopted-full-manual-request-v1',requestIdentity,cameraIdentity,inputIdentity,binding:captured});
      const token=Object.freeze({schema:POLICY,profile:PROFILE,scopeIdentity,raw,owner,
        requestIdentity,cameraIdentity,inputIdentity,binding:captured,request});
      tokens.add(token);processingTime=captured.time.selected;return token;
    },
    matches(token){return tokens.has(token)&&token.owner===owner&&!failed&&current===token.binding&&
      inputGeneration===token.binding.inputGeneration;},
    canReuse(token){return owner.matches(token)&&presented?.token===token;},
    normalCompleted(token,snapshot){
      if(!owner.matches(token))throw new InteractiveSuperseded('manual-completion');
      try{verifyFullManualSnapshot(snapshot,token.request);}catch(error){failed=true;throw error;}
      presented={token,snapshot};lastPresentedTime=token.binding.time.selected;return true;
    },
    // Optional observations never determine presentation/save eligibility.
    recordObservation(requestIdentity,observation){
      if(presented?.token.requestIdentity!==requestIdentity)return;
      try{presented.observation=structuredClone(observation);}catch{presented.observation=null;}
    },
    fail(){failed=true;presented=null;lastCommit=null;},
    captureBusy(){return lease!==null;},
    acquireCapture(){
      check(!lease&&presented&&owner.matches(presented.token),'manual-save-unavailable');
      const saved=presented;
      verifyFullManualSnapshot(saved.snapshot,saved.token.request);
      const key={};lease=key;
      return {token:saved.token,snapshot:saved.snapshot,fields:fullManualFrameFields(saved.token),
        initialization,observation:saved.observation??null,
        assertCurrent(){check(!failed,'manual-save-primary');
          if(lease!==key||presented!==saved||!owner.matches(saved.token))throw new InteractiveSuperseded('manual-capture');},
        release(){if(lease===key)lease=null;}};
    },
    deterministicState(token){
      assertFullManualToken(token);
      return {active:true,cameraSource:token.binding.camera.gpuInputSource,
        cameraControlContract:'full-manual-operation-end',cameraOrientationPolicy:initial.orientationRule,
        actualCameraPosition:token.binding.camera.position,actualControlsTarget:token.binding.camera.target,
        actualCameraUp:token.binding.camera.up,initialReference:provenance.initialReference,
        datasetTime:token.binding.time.selected,webgpuProductionResidentSelectionMode:'range',
        webgpuProductionResidentRangeStart:c.selection.start,webgpuProductionResidentRangeCount:c.selection.count,
        ...fullManualFrameFields(token)};
    }
  };
  return owner;
}
export function assertFullManualToken(token){
  check(tokens.has(token)&&isFullManualScene(token.raw),'manual-unverified-token');getAdoptedBundleContext(token.raw);return token;
}
export function validateFullManualFrame(input,token){
  assertFullManualToken(token);
  check(input.raw===token.raw,'manual-raw');
  // Deterministic input failures take priority over mere supersession.
  const c=validateAdoptedManualFrameConfig(input,token.binding.time.selected);
  check(equal(input.buildConfig,token.binding.config)&&input.backgroundGray===0&&
    equal(Array.from(input.projectionData),token.binding.camera.projectionValues),'manual-dispatch');
  if(!token.owner.matches(token))throw new InteractiveSuperseded('manual-dispatch');return c;
}

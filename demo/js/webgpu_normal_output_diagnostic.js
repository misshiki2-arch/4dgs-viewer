// Finite probe controller, called only by production's fresh-canvas factory.
// No output/status injection, retry, live Viewer resource access or shader fork.
import {prepareInteractiveSmallDiagnostic} from './webgpu_interactive_small_diagnostic.js';
import {issueNormalProbeScope,requireNormalProbeScope} from './webgpu_normal_probe_scope.js';
import {buildWebGpu4DStatePositionsForCandidates} from './webgpu_4d_state_evaluator.js';
import {buildNativeWebGpuProductionTileInput} from './webgpu_production_tile_input.js';
import {buildWebGpuGpuOwnedTileListLayout} from './webgpu_gpu_owned_tile_list_layout.js';
import {buildWebGpuTileListCompositor,captureCachedWebGpuTileCompositorOutputPng,observeNormalProbeCache} from './webgpu_tile_list_compositor.js';
import {judgeNormalZero,judgeNormalRejection} from './common_4dgs_normal_probe_judgment.js';
import {resolveCompositingPolicy} from './common_4dgs_compositing_policy.js';
import {releaseSubmittedFrameResources} from './webgpu_submission_cleanup.js';
const check=(ok,why)=>{if(!ok)throw Error('normal-probe:'+why);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let nextContext=0;
export function normalProbeFixture(kind) {
  // Same two-overlap records as tools/step122_sort_fixture.mjs. Only the
  // surface grows to the agreed viewport; GPU layout builds its own table.
  const rows=[[3,3,1,4,80,0,4,80,1,0,0,.25],[3,3,1,1,80,0,1,80,0,0,1,.5]];
  const samples=rows.map(r=>({samplePx:{x:r[0],y:r[1]},depth:r[3],sortKey:r[6],
    footprintPayload:{radiusPx:r[2]},conic:[r[4],r[5],r[7]],colorAlpha:r.slice(8)}));
  if(kind==='C')return Array.from({length:3},(_,i)=>({...samples[i%2],samplePx:{x:640,y:360},
    depth:i+1,sortKey:i+1,footprintPayload:{radiusPx:2000}}));
  if(kind==='Z')return samples.map(s=>({...s,footprintPayload:{radiusPx:0},colorAlpha:[...s.colorAlpha.slice(0,3),0]}));
  return samples;
}
export function createNormalOutputDiagnosticOwner({token,prepared,canvas,resource}) {
  check(equal(prepareInteractiveSmallDiagnostic(token,prepared.indices),prepared),'prepared-input');
  check(canvas.width===1280&&canvas.height===720&&!resource.lost,'viewport-owner');
  const device=resource.device,contextId=++nextContext,outputIds=new WeakMap();let nextOutput=0,current=null,failed=false,closed=false,busy=false;
  const used=new Set(),saveFailures=new WeakMap();let latest=null;
  const live=()=>!failed&&!closed&&!resource.lost&&token.owner.matches(token);
  const ownerState=()=>({contextId,deviceId:contextId,live:live(),currentRequest:current?.requestIdentity??null});
  const captureLatest=async()=>{
    if(!(live()&&latest&&latest.request===current)) {
      const error=Error('normal-probe:latest-save-admission');
      saveFailures.set(error,{requestIdentity:current?.requestIdentity??null,
        reason:resource.lost?'device-lost':latest?.request!==current?'request-not-current':'owner-unavailable'});
      throw error;
    }
    return latest.output.capture();
  };
  const saveAttempt=async()=>{
    try{await captureLatest();return {requestIdentity:current?.requestIdentity,attempted:true,outcome:'saved',published:false};}
    catch(error){const rejection=saveFailures.get(error);return {requestIdentity:current?.requestIdentity,attempted:true,
      outcome:rejection?'refused':'error',reason:rejection?.reason??null,published:false};}
  };
  return Object.freeze({
    state:ownerState,
    captureLatest,
    async run(caseName) {
      check(!busy&&live()&&['N','O','Z','C','E','L'].includes(caseName)&&!used.has(caseName),'request');
      check(used.size===0||caseName==='O'&&used.size===1&&used.has('N'),'case-context');
      used.add(caseName);busy=true;
      let scope=null,scopeToken=null,cacheBefore=null,phase='seed',seed=null,loss=null;
      const onScope=(s,t)=>{scope=s;scopeToken=t;cacheBefore=observeNormalProbeCache(t,device,canvas,s.requestIdentity);};
      const rejection=async error=>{
        // Observe the *actual* save admission before latching the runner failed.
        // Otherwise our own failed flag would manufacture every refusal.
        const save=await saveAttempt();
        const after=scopeToken?observeNormalProbeCache(scopeToken,device,canvas,scope.requestIdentity):null;
        const old=await captureCachedWebGpuTileCompositorOutputPng({canvas,download:false}).catch(()=>null);
        const evidence={schema:'normal-probe-rejection-evidence-v1',caseName,requestIdentity:current?.requestIdentity??null,
          deviceId:contextId,seed:seed?{requestIdentity:seed.record.requestIdentity,deviceId:seed.record.deviceId,
            generation:seed.record.receipt.productionIdentity.productionGeneration}:null,
          stage:scope?.stage??phase,cause:error===null||scope?.failureError===error?scope?.failure??null:null,adoption:scope?.adoption??null,
          cache:{requestIdentity:current?.requestIdentity??null,deviceId:contextId,before:cacheBefore,after,
            capture:{status:old?.status??null,reason:old?.reason??null,requestIdentity:old?.capturedFrameIdentity?.compositingRequestIdentity??null,
              generation:old?.capturedOutputGeneration??null,fresh:old?.captureFreshnessKnown??null}},save,
          terminal:scope?.terminal??null,plan:scope?.executionPlan??null,allocation:scope?.allocation??null,loss};
        const judgment=['C','E','L'].includes(caseName)?judgeNormalRejection(evidence):
          {status:'unexpected-failure',reason:'normal-case-failed'};
        failed=true;
        return {schema:'normal-output-case-v1',caseName,...judgment,stage:evidence.stage,
          primary:error?{name:String(error.name).slice(0,80),message:String(error.message).slice(0,240)}:'device-lost',
          terminal:evidence.terminal,executionPlan:evidence.plan,allocation:evidence.allocation,
          adopted:scope?.adoption?.adopted??null,latestSaveRefused:save.outcome==='refused',
          previousCacheAvailable:after?.valid===true&&old?.status==='success',evidence,seed,owner:ownerState(),accepted:false};
      };
      try {
        seed=await execute('seed',caseName+'-seed');
        check(seed.record.receipt.classification==='nonzero-reference','seed-terminal');
        // Real raw bytes distinguish the nonblack seed; not the capture status.
        check(seed.members.output.some((v,i)=>i%4!==3&&v!==0),'seed-pixels');
        phase='candidate';
        if(caseName==='L'){
          await beginRequest(caseName,caseName,onScope);scope.stage='device-loss';
          device.destroy();const info=await device.lost;
          loss={requestIdentity:current.requestIdentity,destroyReturned:true,observed:resource.lost===true,reason:info?.reason??null};
          scope.failure={requestIdentity:current.requestIdentity,origin:'device-lost-promise',reason:info?.reason??null};
          return await rejection(null);
        }
        const result=await execute(caseName,caseName,onScope);
        if(['C','E'].includes(caseName))throw Error('normal-probe:expected-rejection-missing');
        if(caseName==='Z'){
          const judgment=judgeNormalZero(seed,result);
          if(judgment.status!=='observed-requires-independent-comparison'){
            failed=true;
            return {schema:'normal-output-case-v1',caseName,...judgment,stage:'saved',primary:{message:judgment.reason},
              adopted:true,latestSaveRefused:(await saveAttempt()).outcome==='refused',seed,result,owner:ownerState(),accepted:false};
          }
        }
        if(['N','O'].includes(caseName))check(result.record.receipt.classification==='nonzero-reference','real-input-empty');
        return {schema:'normal-output-case-v1',caseName,status:'observed-requires-independent-comparison',
          stage:'saved',primary:null,adopted:true,latestSaveRefused:false,seed,result,owner:ownerState(),accepted:false};
      } catch(error) {
        return await rejection(error);
      } finally {busy=false;}
    },
    async close(){check(!busy,'busy-close');closed=true;device.destroy();await device.lost;}
  });
  async function beginRequest(kind,suffix,onScope) {
    check(live(),'owner');
    const binding=token.binding,selection=binding.provenance.selection;
    const frameInput={raw:token.raw,buildConfig:binding.config,canvasWidth:1280,canvasHeight:720,backgroundGray:0,
      productionResidentSelectionRequest:{mode:'range',rangeStart:selection.start,rangeCount:selection.count}};
    const request=await token.owner.latch(token.requestIdentity+':probe:'+suffix,frameInput);
    current=request;const isCurrent=()=>live()&&current===request;
    const scopeToken=issueNormalProbeScope({device,canvas,caseName:kind,requestIdentity:request.requestIdentity});
    const scope=requireNormalProbeScope(scopeToken,device,canvas,request.requestIdentity);onScope(scope,scopeToken);
    return {request,isCurrent,scopeToken,scope,binding};
  }
  async function execute(kind,suffix,onScope=()=>{}) {
    const {request,isCurrent,scopeToken,scope,binding}=await beginRequest(kind,suffix,onScope);
    let state=null,tile=null,layout=null,compositor=null;
    try {
      if(['N','O'].includes(kind)) {
        const candidateIndices=new Uint32Array(prepared.indices),raw=request.raw,rawXyzOpacity=new Float32Array(candidateIndices.length*4);
        candidateIndices.forEach((src,i)=>rawXyzOpacity.set([...raw.xyz.slice(src*raw.xyzDim,src*raw.xyzDim+3),raw.opacity[src*raw.opacityDim]],i*4));
        const projectionParams=new Float32Array(binding.camera.projectionValues),sourceWorksetResourceIdentity=prepared.sourceWorksetResourceIdentity;
        state=await buildWebGpu4DStatePositionsForCandidates({device,raw,candidateIndices,rawXyzOpacity,
          buildConfig:binding.config,projectionParams,readbackPolicy:'none',keepGpuResources:true,sourceWorksetResourceIdentity});
        check(state.gpuResources,'state');
        tile=await buildNativeWebGpuProductionTileInput({device,workset:{candidateIndices,contract:{resourceIdentity:sourceWorksetResourceIdentity}},
          stateGpuResources:state.gpuResources,projectionParams});check(tile.contract.tileAwareRenderInputReady,'tile');
        layout=await buildWebGpuGpuOwnedTileListLayout({device,tileInputResource:tile.gpuResource,
          canvasWidth:1280,canvasHeight:720,tileSize:16,sourceTileAwareRenderInputContract:tile.contract,keepGpuResources:true});
      } else layout=await buildWebGpuGpuOwnedTileListLayout({device,visibleSamples:normalProbeFixture(kind),
        canvasWidth:1280,canvasHeight:720,tileSize:16,keepGpuResources:true});
      check(layout.gpuResources&&isCurrent(),'layout-or-owner');
      compositor=await buildWebGpuTileListCompositor({device,gpuOwnedTileListLayout:layout,canvasWidth:1280,canvasHeight:720,
        normalObservation:true,normalProbe:scopeToken,compositingPolicy:resolveCompositingPolicy({interactiveScope:request,requestIdentity:request.requestIdentity}),
        viewerCanvasState:{canvas,provided:true,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
          webgl2FrameLifecycleSuppressed:true,isCurrentScene:isCurrent,schedulerFrameState:{requestIdentity:request.requestIdentity}},
        metadata:{deterministicState:request.owner.deterministicState(request)}});
      check(isCurrent()&&compositor.normalReceipt?.schema==='normal-output-probe-receipt-v1','normal-receipt');
      const p=compositor.probeOutput;check(!outputIds.has(p.output),'output-reuse');outputIds.set(p.output,++nextOutput);
      latest={request,output:p};
      const captured=await captureLatest(),present=await p.witness.read();check(isCurrent(),'publication-current');
      const receipt=compositor.normalReceipt;
      check(receipt.productionIdentity.productionGeneration===captured.generation&&captured.requestIdentity===request.requestIdentity,'capture-endpoint');
      const record={schema:'normal-output-record-v1',caseName:kind,contextId,deviceId:contextId,outputId:nextOutput,
        requestIdentity:request.requestIdentity,semantic:{prepared,viewport:[1280,720],mathVersion:'cuda-aligned-composite-v1',mode:'NEW-ON'},
        receipt,terminal:scope.terminal,format:{width:1280,height:720,outputStride:captured.bytesPerRow,
          presentStride:p.witness.bytesPerRow,presentFormat:p.witness.format,orientation:'top-left',pngAlpha:'opaque'},
        capture:{generation:captured.generation,requestIdentity:captured.requestIdentity,checkedBeforeAndAfter:true},accepted:false};
      if(kind==='Z'){
        const png=captured.png,d=png.encodedPngPixelEvidence;
        record.zeroEvidence={requestIdentity:png.capturedFrameIdentity?.compositingRequestIdentity??null,
          generation:png.capturedOutputGeneration,pngStatus:png.status,pngFresh:png.captureFreshnessKnown,pngSize:png.blob?.size??0,
          pngDecoded:d?.decodeCompleted??false,pngWidth:d?.width??null,pngHeight:d?.height??null,
          rgbNonzeroPixelCount:d?.rgbNonzeroPixelCount??null,alphaOpaquePixelCount:d?.alphaOpaquePixelCount??null,
          alphaZeroPixelCount:d?.alphaZeroPixelCount??null};
      }
      // Binary members, never population arrays in JSON. Each member is owned by
      // this request, copied before advancing to a new independent request.
      return {record,members:{output:captured.raw,present,png:captured.png.blob,
        ...(kind==='O'?{inlineOutput:p.inlineOutput,inlinePresent:p.inlinePresentation.bytes}:{})}};
    } finally {
      await compositor?.probeOutput?.witness?.release();
      const s=state?.gpuResources,t=layout?.gpuResources;
      await releaseSubmittedFrameResources(device,[s?.statePositionBuffer,s?.renderAttributeBuffer,s?.footprintPayloadBuffer,
        tile?.gpuResource?.buffer,...(tile?[]:[t?.inputBuffer]),t?.tileTableBuffer,t?.referenceListBuffer,t?.tileChunkTableBuffer,
        t?.executionPlanBuffer,t?.compositorIndirectBuffer,...(t?.transientBuffers??[])]);
    }
  }
}

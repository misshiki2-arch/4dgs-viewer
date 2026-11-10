// Actual native JS pipeline, terminal and cache; GPU transport only is synthetic.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root,context,load,linker,setup} from './step123_interactive_fixture.mjs';
const x=await setup(),token=await x.s.latch('normal-cpu',x.input);
let source=await readFile('tools/smoke_step122_runtime_connection.mjs','utf8');
source=source.slice(0,source.indexOf('const camera=new PerspectiveCamera'))+'\nexport {gpu,requests,buffers,dispatched};';
const module=new vm.SourceTextModule(source,{context,identifier:resolve('tools/smoke_step122_runtime_connection.mjs')});
await module.link(linker);await module.evaluate();const {gpu,dispatched,buffers}=module.namespace;
gpu.limits.maxStorageBufferBindingSize=gpu.limits.maxBufferSize=128*1024**2;
let pixelCopies=0,draws=0,error=null;
gpu.pushErrorScope=()=>{};gpu.popErrorScope=async()=>error;gpu.createSampler=()=>({});
gpu.createRenderPipeline=()=>({getBindGroupLayout:()=>({})});
const encoder=gpu.createCommandEncoder;
gpu.createCommandEncoder=()=>{const enc=encoder();const copy=enc.copyTextureToBuffer;
 return {...enc,copyTextureToBuffer(...args){pixelCopies++;return copy(...args);},
   beginRenderPass:()=>({setPipeline(){},setBindGroup(){},draw(){draws++;},end(){}})};};
context.navigator.gpu.getPreferredCanvasFormat=()=> 'rgba8unorm';
const canvas={width:1280,height:720,getContext:()=>({configure(){},getCurrentTexture:()=>({createView:()=>({})})})};
const state={provided:true,canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
 webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>x.s.matches(token),schedulerFrameState:{requestIdentity:token.requestIdentity}};
const runtime=await load(root+'/webgpu_production_frame_data_path.js');
const result=await runtime.runNativeWebGpuProductionFrameDataPath({...x.input,camera:x.camera,interactiveScope:token,
 screenSpaceCamera:token.binding.camera.screenSpaceCamera,viewerCanvasState:state,normalObservation:true,
 metadata:{deterministicState:x.s.deterministicState(token)}});
assert.equal(result.status,'normal-presented');assert.equal(result.normalReceipt.status,'presented');
assert.equal(result.normalReceipt.pixelObservation,'unobserved');assert.equal(result.normalReceipt.persistenceObservation,'unobserved');
assert.equal(pixelCopies,0);assert.equal(draws,1);assert.equal(x.s.normalCompleted(token,result.normalReceipt),true);
const beforeDispatch=dispatched.length;
const observed=await result.observe();assert.equal(dispatched.length,beforeDispatch,'observer never dispatches compute');
assert.equal(pixelCopies,2,'one output and one currentTexture explicit readback');
assert.ok(observed.webgpuProductionFrameDataPathContract,'old strict assembly reused');
await assert.rejects(result.observe(),/diagnostic-cache/);
assert.throws(()=>x.s.completed(token,result.normalReceipt)); // legacy strict never accepts a normal receipt
// The previous assertion intentionally failed the session; inspect the normal
// receipt independently rather than falsely recovering that session.
const receipt=await load(root+'/common_4dgs_interactive_receipt.js');
for(const mutation of [r=>r.terminalVerified=false,r=>r.presentation.queueCompleted=false,r=>r.presentation.validationError=true,
 r=>r.productionIdentity.presentedGeneration++,r=>r.input.inputGeneration++]){
 const bad=structuredClone(result.normalReceipt);mutation(bad);assert.throws(()=>receipt.verifyInteractiveNormalReceipt(bad,token));}
console.log(JSON.stringify({status:'pass',actualNativeGraph:true,normalPixelCopies:0,explicitPixelCopies:pixelCopies,draws,zeroReference:true,
 oldStrictRejected:true,dispatches:dispatched.length,shaderExecuted:false,gpuExecuted:false}));

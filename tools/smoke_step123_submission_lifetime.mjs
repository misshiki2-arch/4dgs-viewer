import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {root,load,context,linker,setup} from './step123_interactive_fixture.mjs';
import {transport,deferred} from './step123_gpu_transport_fixture.mjs';
let outer=[],inner=[];
function buffersIn(value,out){if(!value||typeof value!=='object')return;
 if(typeof value.destroy==='function'){out.push(value);return;}for(const v of Object.values(value))buffersIn(v,out);}
async function observedModule(path,name,select,out){const api=await load(path);
 return new vm.SyntheticModule(Object.keys(api),function(){for(const [k,v]of Object.entries(api))this.setExport(k,k===name?async args=>{
 const result=await v(args);buffersIn(select(result),out());return result;}:v);},{context});}
const bounded=await observedModule(root+'/webgpu_bounded_tile_sort_and_compositor.js','executeBoundedProductionTileSortAndCompositor',
 r=>[r.outputTexture,r.orderedReferenceBuffer,r.transientBuffers],()=>inner);
const comp=new vm.SourceTextModule(await readFile(root+'/webgpu_tile_list_compositor.js','utf8'),{context,identifier:root+'/webgpu_tile_list_compositor.js'});
await comp.link((name,ref)=>name==='./webgpu_bounded_tile_sort_and_compositor.js'?bounded:linker(name,ref));await comp.evaluate();
const owners={};
for(const [file,name,key]of [['webgpu_4d_state_evaluator','buildWebGpu4DStatePositionsForCandidates','gpuResources'],
 ['webgpu_production_tile_input','buildNativeWebGpuProductionTileInput','gpuResource'],['webgpu_gpu_owned_tile_list_layout','buildWebGpuGpuOwnedTileListLayout','gpuResources']])
 owners['./'+file+'.js']=await observedModule(root+'/'+file+'.js',name,r=>r[key],()=>outer);
const native=new vm.SourceTextModule(await readFile(root+'/webgpu_production_frame_data_path.js','utf8'),{context,identifier:root+'/webgpu_production_frame_data_path.js'});
await native.link((name,ref)=>owners[name]??(name==='./webgpu_tile_list_compositor.js'?comp:linker(name,ref)));await native.evaluate();
const results=[];
for(const kind of ['success','superseded','validation-and-stale','loss-and-stale','rejected-queue-later-loss']) {
 outer=[];inner=[];const x=await setup(),t=transport(),gate=deferred(),presenting=deferred();let current=true,drawn=false;
 const token=await x.s.latch('lifetime-'+kind,x.input);
 const state={provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',allowViewerCanvasPresentation:true,
 webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>current,schedulerFrameState:{requestIdentity:token.requestIdentity}};
 t.hooks.draw=()=>{drawn=true;presenting.resolve();};
 t.hooks.queue=()=>drawn?gate.promise:undefined;
 const running=native.namespace.runNativeWebGpuProductionFrameDataPath({...x.input,camera:x.camera,interactiveScope:token,
 screenSpaceCamera:token.binding.camera.screenSpaceCamera,viewerCanvasState:state,normalObservation:true,metadata:{deterministicState:x.s.deterministicState(token)}});
 // Attach immediately so intentionally rejected fence cannot be unhandled.
 const outcome=running.then(value=>({value}),error=>({error}));
 await presenting.promise;const owned=[...new Set([...outer,...inner])];
 // State outputs (3), tile input (1), layout outputs (5) transfer to the frame.
 // Count/scan scratch now retires at layout completion, before sort/presentation.
 assert.equal(new Set(outer).size,9);assert.ok(inner.length>10);
 for(const label of ['phase3-production-count-tile-table-placeholder-buffer',
  'phase3-production-tile-plan-scan-a-buffer','phase3-production-tile-plan-scan-b-buffer']){
  const scratch=t.buffers.filter(b=>b.d.label===label);assert.equal(scratch.length,1);
  assert.equal(scratch[0].destroyCount,1,'completed layout scratch is already retired');
 }
 assert.ok(owned.every(r=>r.destroyCount===0),'all owned frame resources still live during presentation');
 if(kind!=='success')current=false;
 if(kind==='validation-and-stale')t.hooks.pop=()=>Object.assign(Error('fixture GPU validation'),{name:'GPUValidationError'});
 if(kind==='loss-and-stale'){t.lost.resolve();await t.gpu.lost;}
 if(kind==='rejected-queue-later-loss')gate.reject(Error('fixture queue completion unknown'));else gate.resolve();
 const {value,error}=await outcome;
 if(kind==='success'){
  assert.equal(value.status,'normal-presented');assert.ok([...new Set(outer)].every(r=>r.destroyCount===1));
  const texture=t.textures.at(-1);assert.equal(texture.destroyCount,0);assert.ok(inner.filter(r=>r!==texture).every(r=>r.destroyCount===1));
  t.lost.resolve();await t.gpu.lost;await Promise.resolve();assert.equal(texture.destroyCount,1);
 }else {
  assert.ok(error);if(kind==='superseded')assert.equal(error.name,'InteractiveSuperseded');
  else assert.notEqual(error.name,'InteractiveSuperseded');
  if(kind==='validation-and-stale')assert.equal(error.name,'GPUValidationError');
  if(kind==='loss-and-stale')assert.match(error.message,/device-lost/);
  if(kind==='rejected-queue-later-loss'){
   assert.match(error.message,/queue completion unknown/);assert.ok(owned.every(r=>r.destroyCount===0),'unknown completion retains resources');
   t.lost.resolve();await t.gpu.lost;await Promise.resolve();
  }
  assert.ok(owned.every(r=>r.destroyCount===1),'outer and candidate retire exactly once');
 }
 assert.ok(t.buffers.every(r=>r.destroyCount<=1));
 results.push({kind,outer:new Set(outer).size,inner:new Set(inner).size,error:error?.name??null});
}
// Same-device loss can release a still-pending completion; late completion must
// not destroy twice. No new queue submission/retry is used by retirement.
const {releaseSubmittedFrameResources}=await load(root+'/webgpu_submission_cleanup.js');
const queue=deferred(),loss=deferred();let destroyed=0;
const retiring=releaseSubmittedFrameResources({queue:{onSubmittedWorkDone:()=>queue.promise},lost:loss.promise},[{destroy(){destroyed++;}}]);
assert.equal(destroyed,0);loss.resolve();await retiring;assert.equal(destroyed,1);queue.resolve();await Promise.resolve();assert.equal(destroyed,1);
console.log(JSON.stringify({status:'pass',cases:results,pendingUntilLoss:true,noDoubleDestroy:true,actualNativeAndCompositor:true,gpuExecuted:false}));

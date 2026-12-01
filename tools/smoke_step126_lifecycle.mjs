// Product capture/session/queue lifetimes; no renderer success stub.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {root,load,three,copy} from './step123_interactive_fixture.mjs';
import {transport,deferred} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
import {installPngDom} from './step123_normal_output_fixture.mjs';
const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js');
const manual=await load(root+'/common_4dgs_full_manual.js'),contract=await load(root+'/common_4dgs_full_manual_contract.js');
const adopted=await load(root+'/common_4dgs_adopted_bundle.js'),native=await load(root+'/webgpu_production_frame_data_path.js');
const capture=await load(root+'/common_4dgs_full_manual_capture.js'),comp=await load(root+'/webgpu_tile_list_compositor.js');
const life=await load(root+'/webgpu_device_lifetime.js'),opsApi=await load(root+'/common_4dgs_interactive_operations.js');
const latApi=await load(root+'/common_4dgs_full_manual_latency.js'),uiApi=await load(root+'/viewer_full_manual_ui.js');
const e={status:'running',gpuExecuted:false,checks:[]};
async function setup(){
 let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
 await io.loadStartup(contract.FULL_MANUAL_PROFILE);const s=await manual.createFullManualSession(raw,io.getLoadGeneration()),i=s.initial;
 const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);camera.position.fromArray(i.position);camera.up.fromArray(i.up);
 const controls={target:new three.Vector3(...i.target)};camera.lookAt(controls.target);
 const t=transport({references:1});instrumentFullTransport(t);installPngDom(t.hooks);
 let ordinal=0;
 async function render(time=16.6,latency=null){s.invalidateInput();s.setTime(time);const b=s.observe(camera,controls),id='lifetime-'+(++ordinal);
  const input={...adopted.adoptedFrameArguments(raw),raw,backgroundGray:0,buildConfig:manual.fullManualConfig(raw,time)};
  const token=await s.latch(id,input,b),result=await native.runNativeWebGpuProductionFrameDataPath({...input,camera,normalObservation:true,latency,
   interactiveScope:token,screenSpaceCamera:b.camera.screenSpaceCamera,metadata:{deterministicState:s.deterministicState(token)},
   viewerCanvasState:{provided:true,canvas:t.canvas,backgroundGray:0,requestedBackendMode:'webgpu-exclusive',
    allowViewerCanvasPresentation:true,webgl2FrameLifecycleSuppressed:true,isCurrentScene:()=>s.matches(token),schedulerFrameState:{requestIdentity:id}}});
  s.normalCompleted(token,result.webgpuProductionFrameDataPathContract.productionEvaluationInputContract);return result;
 }
 return {s,t,camera,controls,render};
}
try{
 for(const phase of ['queue','map','encode','primary-encode','queue-unknown']){
  const {s,t,render}=await setup();await render();const fence=deferred(),entered=deferred(),downloads=[],scheduled=[];
  const op=opsApi.createInteractiveOperations({invalidate:()=>s.invalidateInput(),snapshot:()=>({}),
   isBusy:()=>s.captureBusy(),schedule:x=>scheduled.push(x)});
  let once=false;
  if(phase==='queue'||phase==='queue-unknown')t.hooks.queue=async()=>{if(phase==='queue-unknown'){entered.resolve();await fence.promise;}else if(!once){once=true;entered.resolve();await fence.promise;}};
  if(phase==='map'){const create=t.gpu.createBuffer;t.gpu.createBuffer=d=>{const b=create(d);b.mapAsync=async()=>{entered.resolve();await fence.promise;};return b;};}
  if(phase==='encode'||phase==='primary-encode')t.hooks.encode=async()=>{entered.resolve();await fence.promise;if(phase==='primary-encode')throw Error('primary-encode');};
  const before=t.counts().draws;
  const saved=capture.saveFullManualPresented({session:s,naming:{work:'lifetime',run:1,purpose:'freepose'},executionKind:'cpu-transport',
   capture:(fields,assertCurrent)=>comp.captureCachedWebGpuTileCompositorOutputPng({canvas:t.canvas,download:false,requestedStateIdentity:fields,assertCurrent}),
   download:(blob,name)=>downloads.push({blob,name}),onReleased:()=>op.flush()});
  await entered.promise;assert.equal(s.captureBusy(),true);
  op.begin('time');s.setTime(0);op.end('time');assert.equal(scheduled.length,0);
  if(phase==='queue-unknown')fence.reject(Error('primary-queue'));else fence.resolve();
  let failure;try{await saved;assert.fail('must reject');}catch(error){failure=error;}
  if(phase==='primary-encode')assert.ok(!(failure instanceof opsApi.InteractiveSuperseded),'primary must survive stale');
  else if(phase==='queue-unknown')assert.match(failure.message,/primary-queue|completion|queue/);
  else assert.ok(failure instanceof opsApi.InteractiveSuperseded,failure.stack);
  assert.equal(s.captureBusy(),false);assert.equal(t.counts().draws,before);
  assert.equal(downloads.length,1);assert.match(downloads[0].name,/-failure.json$/);
  const record=JSON.parse(await downloads[0].blob.text());assert.equal(record.status,'incomplete');
  if(phase==='queue-unknown'){
   assert.equal(life.deviceLifetime(t.gpu).queueUnknown,true);const before=t.buffers.length;
   await assert.rejects(render(0));assert.equal(t.buffers.length,before,'unknown queue cannot admit allocations');
   t.lost.resolve({reason:'test'});await Promise.resolve();await Promise.resolve();
  }
  assert.ok(t.buffers.every(b=>b.destroyCount<=1));assert.ok(t.textures.every(b=>b.destroyCount<=1));
  assert.equal(life.deviceLifetime(t.gpu).pendingSubscribers(),0);
  e.checks.push('capture lease '+phase);
 }
 const {s,t,render}=await setup();
 for(let i=0;i<4;i++){await render(i);assert.equal(life.deviceLifetime(t.gpu).pendingSubscribers(),0);}
 assert.ok(t.textures.filter(r=>r.destroyCount===0).length<=1,'only presented output survives');
 e.checks.push('repeated frames retain one output and no loss subscribers');
 // Real UI binding uses event listeners, never needs console save calls.
 const element=()=>({value:'',textContent:'',disabled:false,handlers:{},addEventListener(k,f){this.handlers[k]=f;},removeEventListener(k){delete this.handlers[k];}});
 const ids=Object.fromEntries(['fullManualPanel','fullManualStatus','fullManualSave','fullManualWork','fullManualRun','fullManualPurpose'].map(k=>[k,element()]));
 ids.fullManualWork.value='manual';ids.fullManualRun.value='1';ids.fullManualPurpose.value='freepose';
 const slider=element(),calls=[];
 const ui=uiApi.bindFullManualUi({document:{getElementById:k=>ids[k]},ui:{timeSlider:slider},session:s,
  operations:{state:()=>({phase:'idle'}),end:k=>calls.push(k),cancelInput:k=>calls.push(k)},save:async options=>calls.push(options),onFailure:e=>{throw e;}});
 slider.handlers.change();slider.handlers.blur();await ids.fullManualSave.handlers.click();
 assert.deepEqual(calls.slice(0,2),['time','blur']);assert.equal(calls[2].naming.purpose,'freepose');
 assert.match(ids.fullManualStatus.textContent,/選択.*処理.*提示/);ui.dispose();assert.equal(ids.fullManualPanel.hidden,true);
 e.checks.push('ordinary UI change/blur/named save/status/disposal');
 const bad=latApi.createFullManualLatency({sequence:1,committedAtMs:0},{requestIdentity:'x'},()=>{throw Error('clock');});
 const primary=Error('GPU primary');const result=bad.finish({sequence:1,status:'error',settledAtMs:2},primary);
 assert.equal(result.renderFailure,'GPU primary');
 e.checks.push('observation does not replace primary');e.status='pass';
}catch(error){e.status='failed';e.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

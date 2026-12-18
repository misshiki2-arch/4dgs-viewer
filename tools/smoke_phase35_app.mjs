import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {context,root,raf,load,provideCpuExports,wasModuleRequested} from './step123_interactive_fixture.mjs';
import {htmlFixture} from './phase35_html_fixture.mjs';
import {cpuDevice} from './phase35_cpu_transport.mjs';
import {deferred} from './step123_gpu_transport_fixture.mjs';
const out=resolve(process.argv[2]);await mkdir(out);
const {document,canvas,source,nodes,t,downloads}=await htmlFixture('phase35',{
  'gpuViewerUiStateStep29':JSON.stringify({useInteractionOverride:true,usePlaybackOverride:false,
    interactionStride:16,interactionMaxVisible:1000,interactionRenderScale:.25,
    playbackStride:8,playbackMaxVisible:30000,playbackRenderScale:.5})
});
const transport=cpuDevice(context),domCreate=document.createElement;
canvas.getContext=transport.gpuContext;
document.createElement=tag=>{
  const node=domCreate(tag);
  if(tag==='canvas'){const previous=node.getContext;node.getContext=kind=>kind==='webgpu'?transport.gpuContext():previous(kind);}
  return node;
};
const product=await load(root+'/phase35_backend.js');
provideCpuExports(root+'/phase35_backend.js',{openPhase35:options=>product.openPhase35({...options,executionKind:'cpu-transport'})});
const saveJson=(file,data)=>writeFile(resolve(out,file),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
await load(source);
const api=context.window.gpuViewerDebug,receipt=()=>api.getLastRenderResult()?.phase35Receipt;
const pending=()=>api.getRenderSchedulerSynchronousSnapshot().activeRequest;
const count=(tag,name)=>transport.events.filter(e=>e[0]===tag&&e[1]===name).length;
const front=()=>transport.events.filter(e=>e[0]==='front').at(-1);
let clock=0;
async function tick(){for(const callback of raf.splice(0))await callback(clock+=20);await new Promise(r=>setImmediate(r));}
async function until(fn,where){
  while(!fn()){
    const state=api.getInteractiveOperationState();
    if(state.phase==='failed')throw Error(where+' '+JSON.stringify(state.primary));
    await tick();
  }
}
const click=id=>nodes.get(id).emit('click');
const uiSave=()=>[...nodes.get('continuousSave').events.get('click')][0]();
await until(receipt,'initial');
const first=receipt();
assert.equal(first.generation,1);assert.equal(first.request.binding.quality.configured.base.stride,8);
assert.equal(first.request.binding.quality.configured.interaction.stride,16);
assert.equal(first.request.binding.quality.playbackOverride.enabled,false);
assert.equal(first.request.binding.quality.interactionOverride.stride,8);
assert.equal(wasModuleRequested(root+'/viewer_continuous_diagnostics.js'),false);
const bankWrites=count('write','phase35-bank'),terminalMaps=count('map','phase35-terminal');
click('play');canvas.emit('pointerdown');canvas.emit('pointermove',{clientX:9,clientY:4});
await until(()=>front()?.[2]>first.generation,'preview');
assert.equal(nodes.get('continuousSave').disabled,true);
assert.equal(count('map','phase35-terminal'),terminalMaps);
const previous=front().slice();
transport.hooks.invalid=true;
await until(()=>front()[1]===0,'rejected preview');
assert.deepEqual(front().slice(2),previous.slice(2));
transport.hooks.invalid=false;canvas.emit('pointerup');click('play');
await until(()=>receipt()?.generation>first.generation,'stop');
const afterStop=receipt().generation,slider=nodes.get('time');
slider.value='1';slider.emit('input');slider.emit('change');
await until(()=>receipt()?.generation>afterStop,'seek');
assert.equal(receipt().request.binding.time.selected,1);
const seek=receipt().generation;
slider.value='2';slider.emit('input');slider.emit('blur');
await until(()=>receipt()?.generation>seek,'cancel');
assert.equal(slider.value,'1');
const cancelled=receipt().generation;click('resetCam');
await until(()=>receipt()?.generation>cancelled,'reset');
assert.deepEqual(receipt().request.binding.camera,first.request.binding.camera);
click('renderBtn');
await until(()=>api.getRenderSchedulerSynchronousSnapshot().renderPending,'pre-render request');
const req=pending(),op=req.metadata.continuousOperation;
const binding={...op.snapshot,epoch:op.epoch,preview:op.preview};
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?
  Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const digest=x=>createHash('sha256').update(JSON.stringify(canon(x))).digest('hex');
await saveJson('expected.json',{executionKind:'cpu-transport',requestIdentity:req.requestIdentity,generation:op.sequence,
  naming:{work:nodes.get('continuousWork').value,run:Number(nodes.get('continuousRun').value)},
  binding,cameraIdentity:digest(binding.camera),inputIdentity:digest(binding),native:[640,360],presentation:[1280,720],rows:[0],
  source:{position:[0,0,0],scale:[2,3,4],scaleT:2,time:.5,opacityLogit:.25,dc:[4,-4,.5],rotation:'identity-pair'}});
await until(()=>receipt()?.generation===op.sequence,'save generation');
const draws=count('render','picture');await uiSave();
assert.equal(count('render','picture'),draws);assert.equal(downloads.length,2);
const savedLayer=transport.events.find(e=>e[0]==='save-layer');
assert.deepEqual(savedLayer.slice(1,3),transport.events.filter(e=>e[0]==='picture-layer').at(-1).slice(1,3));
for(const {blob,name} of downloads)await writeFile(resolve(out,name),Buffer.from(await blob.arrayBuffer()),{flag:'wx'});
const encode=deferred(),started=deferred();t.hooks.encode=()=>{started.resolve();return encode.promise;};
const before=receipt().generation;
const stale=api.saveCurrentCanvasPng({naming:{work:'stale',run:1}});
const rejection=assert.rejects(stale,/phase35-save/);await started.promise;
click('renderBtn');await until(()=>receipt()?.generation>before,'render during encode');encode.resolve();await rejection;
assert.equal(downloads.length,2);
t.hooks.encode=()=>{throw Error('injected encode failure');};
await assert.rejects(api.saveCurrentCanvasPng({naming:{work:'encode',run:1}}));
assert.equal(downloads.length,2);
await uiSave();
assert.match(nodes.get('continuousStatus').textContent,/保存不可/);
assert.notEqual(api.getInteractiveOperationState().phase,'failed');
assert.equal(count('write','phase35-bank'),bankWrites);
assert.ok(!transport.events.some(e=>e[0]==='map'&&!['phase35-terminal','phase35-save'].includes(e[1])));
assert.ok(transport.resources.filter(r=>r.label==='phase35-save').every(r=>r.destroyCount===1));
// Replace the verified scene while an active preview is held at its compute fence.
// The old queue owns the attributes until it settles and its late result cannot present.
const blocker=deferred(),entered=deferred();
transport.hooks.wait=()=>{entered.resolve();return blocker.promise;};
click('play');
await until(()=>api.getRenderSchedulerSynchronousSnapshot().renderPending,'pending held preview');
const inFlight=tick();await entered.promise;
click('play');click('renderBtn');click('renderBtn');
const operations=api.getInteractiveOperationState();
assert.ok(operations.active&&operations.pending);
const oldPresent=count('render','picture');
const replacement=cpuDevice(context);
const {continuousStartupInput}=await load(root+'/common_4dgs_continuous.js');
const swap=api.loadAdoptedBundle(continuousStartupInput());
await new Promise(r=>setImmediate(r));
assert.equal(count('destroy','phase35-bank'),0);
blocker.resolve();await inFlight;await swap;
await until(()=>receipt()?.scene===2,'new scene confirmation');
assert.equal(count('render','picture'),oldPresent);
assert.ok(transport.resources.every(r=>r.destroyCount===1));
const mapStarted=deferred(),mapGate=deferred();
replacement.hooks.map=async label=>{if(label==='phase35-save'){mapStarted.resolve();await mapGate.promise;}};
const lossSave=api.saveCurrentCanvasPng({naming:{work:'device-loss',run:1}});
const lost=assert.rejects(lossSave,/phase35-save|device-lost/);
await mapStarted.promise;replacement.lose();await new Promise(r=>setImmediate(r));
assert.equal(replacement.resources.at(-1).destroyCount,0);
const replacementPresentedTime=receipt().presentedTime;
mapGate.resolve();await lost;
await new Promise(r=>setImmediate(r));
assert.ok(replacement.resources.every(r=>r.destroyCount===1));
assert.equal(downloads.length,2);
await saveJson('commands.json',transport.events);
await saveJson('result.json',{status:'pass',gpuExecuted:false,shaderExecuted:false,source,bankWrites,
  savedGeneration:op.sequence,savedTime:binding.time.effective,replacementPresentedTime,drawsAtSave:draws,
  saves:downloads.map(x=>x.name),configured:first.request.binding.quality.configured});
console.log('CPU development entry, terminal, preview/stop/seek/cancel, save and overlap passed');

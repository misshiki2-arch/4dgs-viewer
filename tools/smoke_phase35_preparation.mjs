import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {context,root,raf,load,provideCpuExports,wasModuleRequested} from './step123_interactive_fixture.mjs';
import {htmlFixture} from './phase35_html_fixture.mjs';
import {cpuDevice} from './phase35_cpu_transport.mjs';
import {deferred} from './step123_gpu_transport_fixture.mjs';
const [dest,mode]=process.argv.slice(2);
await mkdir(dest);
const direct=mode==='direct';
const on=['on','unsupported','sequence'].includes(mode);
const storage={gpuViewerUiStateStep29:JSON.stringify({useInteractionOverride:true,usePlaybackOverride:false,
  interactionStride:16,interactionMaxVisible:1000,interactionRenderScale:.25,playbackStride:8,playbackMaxVisible:30000,playbackRenderScale:.5})};
const {document,canvas,source,nodes,downloads,t}=await htmlFixture(on?'phase35-eval-on':'phase35-eval',storage);
const originalFetch=context.fetch;
context.fetch=async url=>new URL(url).pathname.endsWith('/phase35-candidate.json')?
  new Response(await readFile(resolve(root,'../phase35-candidate.json'))):originalFetch(url);
const listeners=new Map();
document.addEventListener=(name,fn)=>listeners.set(name,fn);
const transport=cpuDevice(context,mode==='on'||mode==='sequence');
const create=document.createElement;canvas.getContext=transport.gpuContext;
document.createElement=tag=>{const el=create(tag);
  if(tag==='canvas'){const previous=el.getContext;el.getContext=kind=>kind==='webgpu'?transport.gpuContext():previous(kind);}
  return el;};
const product=await load(root+'/phase35_backend.js');
provideCpuExports(root+'/phase35_backend.js',{openPhase35:opts=>product.openPhase35({...opts,executionKind:'cpu-transport'})});
await load(source);
assert.ok(wasModuleRequested(root+'/phase35_evaluation.js'));
const api=context.window.gpuViewerDebug,receipt=()=>api.getLastRenderResult()?.phase35Receipt;
let clock=0;
async function until(test){while(!test()){
  if(api.getInteractiveOperationState().phase==='failed')throw Error(JSON.stringify(api.getInteractiveOperationState().primary));
  for(const cb of raf.splice(0))await cb(clock+=20);
  await new Promise(r=>setImmediate(r));
}}
const press=async id=>{for(const f of nodes.get(id).events.get('click'))await f();};
const visibility=v=>{document.visibilityState=v;listeners.get('visibilitychange')();};
await until(receipt);visibility('hidden');visibility('visible');
const first=receipt().generation,slider=nodes.get('time');
if(!direct){slider.value='1';slider.emit('input');slider.emit('change');await until(()=>receipt()?.generation>first);}
else assert.equal(nodes.get('continuousWork').value,'phase35-direct');
if(mode==='sequence'){
  const candidate=JSON.parse(await readFile(resolve(root,'../phase35-candidate.json')));
  const before=receipt().generation;await press('phase35EvalNear');await until(()=>receipt()?.generation>before);
  const pose=receipt().request.binding.sourceCamera;
  for(const k of ['position','target','up'])assert.deepEqual(Array.from(pose[k],Math.fround),candidate.near[k].map(Math.fround));
  const near=receipt().generation;nodes.get('resetCam').emit('click');await until(()=>receipt()?.generation>near);
}
const base=receipt().generation;
if(!direct)nodes.get('continuousWork').value=mode==='usage'?'phase35-use':mode==='overlap'?'phase35-overlap':'phase35-q0';nodes.get('continuousRun').value=on&&mode!=='sequence'?'2':'1';
await press('phase35EvalStart');
if(mode==='hidden'){visibility('hidden');visibility('visible');}
if(mode==='usage'){
  const started=performance.now();nodes.get('play').emit('click');
  canvas.emit('pointerdown');canvas.emit('pointermove',{clientX:8,clientY:4});canvas.emit('pointerup');canvas.emit('wheel',{deltaY:-1});
  const count=()=>transport.events.filter(e=>e[0]==='front').length,before=count();
  await until(()=>count()>=before+4);
  await new Promise(done=>setTimeout(done,Math.max(0,10030-(performance.now()-started))));
  nodes.get('play').emit('click');await until(()=>receipt()?.generation>base);
  const stopped=receipt().generation;nodes.get('resetCam').emit('click');await until(()=>receipt()?.generation>stopped);
  const reset=receipt().generation;slider.value='1';slider.emit('input');slider.emit('change');await until(()=>receipt()?.generation>reset);
}else{nodes.get('renderBtn').emit('click');await until(()=>receipt()?.generation>base);}
assert.equal(transport.events.filter(x=>x[0]==='map'&&x[1]==='phase35-evaluation-history').length,0);
await press('continuousSave');
if(mode==='overlap'){
  const before=receipt().generation,encoded=deferred(),hold=deferred();
  t.hooks.encode=()=>{encoded.resolve();return hold.promise;};
  const stale=press('continuousSave');await encoded.promise;
  nodes.get('renderBtn').emit('click');await until(()=>receipt()?.generation>before);
  hold.resolve();await stale;assert.equal(downloads.length,2);
}
const begun=deferred(),release=deferred();
transport.hooks.map=async label=>{if(label==='phase35-evaluation-history'){begun.resolve();await release.promise;}};
const finish=press('phase35EvalFinish');await begun.promise;
if(mode==='loss'){transport.lose();await new Promise(r=>setImmediate(r));
  assert.equal(transport.resources.find(x=>x.label==='phase35-evaluation-history').destroyCount,0);}
release.resolve();await finish;visibility('hidden');
for(const d of downloads)await writeFile(resolve(dest,d.name),Buffer.from(await d.blob.arrayBuffer()),{flag:'wx'});
assert.equal(downloads.length,4);
const series=JSON.parse(await downloads.find(x=>x.name.endsWith('-series.json')).blob.text());
if(direct){
  const proof=document.phase35Direct.evidence();
  assert.equal(proof.terminals.length,2);
  assert.deepEqual(proof.terminals.map(e=>e.words[14]).join(','),proof.terminals.map((e,i)=>(i?169:84)+(e.words[8]?(i+1)*256:0)).join(','));
  const row=series.rows[0];
  assert.equal(row.layers.kept,1);assert.equal(row.layers.pick,2);
  assert.equal(row.layers.records[0][0],first);
  assert.equal(row.layers.records[1][0],receipt().generation);
  assert.equal(proof.copy.origin.z,1);assert.equal(series.save.source.origin.z,1);
  assert.equal(transport.events.find(e=>e[0]==='save-layer')[1],2);
}
if(!['usage','overlap'].includes(mode))assert.equal(series.rows.length,1);
assert.equal(series.rows.at(-1).gate.frontGeneration,receipt()?.generation??base+1);
assert.equal(series.rows[0].timed,mode==='on');assert.equal(!!series.rows[0].timestampNs,mode==='on');
assert.equal(series.issues.includes('visibility-hidden'),mode==='hidden');assert.equal(series.environment.kind,'cpu-transport');
if(mode==='unsupported')assert.equal(series.environment.timestampMissing,'timestamp-query-unavailable');
if(mode==='loss'){await new Promise(r=>setImmediate(r));assert.ok(transport.resources.every(r=>r.destroyCount===1));}
if(mode==='sequence'){
  document.visibilityState='visible';transport.hooks.map=null;
  for(let run=2;run<=4;run++){
    const before=receipt().generation;nodes.get('continuousRun').value=String(run);await press('phase35EvalStart');
    nodes.get('renderBtn').emit('click');await until(()=>receipt()?.generation>before);await press('continuousSave');await press('phase35EvalFinish');
    const added=downloads.slice((run-1)*4);assert.equal(added.length,4);
    for(const d of added)await writeFile(resolve(dest,d.name),Buffer.from(await d.blob.arrayBuffer()),{flag:'wx'});
    const sample=JSON.parse(await added.find(d=>d.name.endsWith('-series.json')).blob.text());
    assert.equal(sample.rows.length,1);assert.equal(sample.rows[0].timed,run===2||run===3);assert.equal(sample.issues.length,0);
  }
  nodes.get('continuousRun').value='5';await press('phase35EvalStart');await press('phase35EvalFinish');
  const retained=JSON.parse(await downloads.at(-1).blob.text());
  assert.equal(retained.naming.run,4);assert.equal(retained.rows.length,1);
}
console.log(JSON.stringify({mode,source,normalSave:series.save,kind:series.environment.kind,issues:series.issues,
  historyMaps:transport.events.filter(x=>x[0]==='map'&&x[1]==='phase35-evaluation-history').length,
  uploads:transport.events.filter(x=>x[0]==='write'&&x[1]==='phase35-bank').length,shaderExecuted:false}));

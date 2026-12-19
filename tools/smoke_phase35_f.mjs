import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {transport,gate} from './phase35_f_model.mjs';
const out=process.argv[2];await mkdir(out);
const page=new URL('4dgs_gpu_viewer.html',process.env.VIEWER_CPU_DEMO_ROOT?
  pathToFileURL(process.env.VIEWER_CPU_DEMO_ROOT+'/'):new URL('../demo/',import.meta.url));
const html=await readFile(page,'utf8');
const [,entry]=html.match(/<script type="module">\s*import\('([^']+)'\)/);
const {start}=await import(new URL(entry,page));
const {saveDisplayed}=await import(new URL('./js/phase35_f/save.js',page));
const {adopted}=await import(new URL('./js/phase35_f/input.js',page));
const {qualitySettings}=await import(new URL('./js/phase35_f/quality.js',page));
assert.equal(entry,'./js/phase35_f/entry.js');
const camera={camera:{time_duration:33,time_divisor:1,frame:{effective_time:16.6},values:{
  world_view_transform:[[0,0,1,0],[-1,0,0,0],[0,-1,0,0],[0,0,0,1]],
  camera_center:[0,0,0],width:1280,height:720,fx:1280,fy:1280,cx:640,cy:360}}};
function population(depths){
  const count=depths.length*8,bytes=new Uint8Array(128+count*80);
  new Uint32Array(bytes.buffer).set([0x344c5053,2,count,0,0,0x01010001,3,4,4,3,3,0,1,1,1]);
  for(const [i,z] of depths.entries())new Float32Array(bytes.buffer,128+640*i,20).set(
    [z,0,0,1,0,0,0,1,0,0,0,.01,.01,.01,+(i===1),+(i===2),.5,0,16.6,1]);
  return bytes;
}
const example=population([4,2,2,1]);
await writeFile(out+'/sample.splat4d',example,{flag:'wx'});
let source=example,t,el,raf;
const downloads=[],urls=new Map();
URL.createObjectURL=blob=>{const key='blob:'+urls.size;urls.set(key,blob);return key;};
URL.revokeObjectURL=url=>urls.delete(url);
Object.defineProperty(globalThis,'navigator',{value:{}});
function install(){
  t=transport();navigator.gpu=t.gpu;
  const nodes=new Map(),storage=new Map();
  el=id=>nodes.get(id);
  const element=tag=>({style:{},tag,children:[],clientHeight:720,validity:{valid:true},parentElement:{style:{},insertBefore(){}},
    set id(id){this._id=id;nodes.set(id,this);},get id(){return this._id;},
    getBoundingClientRect:()=>({toJSON:()=>({width:1280,height:720})}),
    append(...values){this.children.push(...values);},appendChild(v){this.append(v);},
    replaceChildren(...values){this.children=values;},
    addEventListener(name,fn){this['on'+name]=fn;},setPointerCapture(){},
    click(){downloads.push([this.download,urls.get(this.href)]);},getContext:t.canvases[0].getContext});
  for(const [,tag,attrs,id] of html.matchAll(/<(\w+)([^>]*?id="([^"]+)"[^>]*)>/g)){
    const n=element(tag);n.id=id;
    for(const [,key,v] of attrs.matchAll(/(value|type)="([^"]*)"/g))n[key]=v;
  }
  el('controls').disabled=true;
  Object.assign(globalThis,{location:new URL(page),
    window:{addEventListener(){},removeEventListener(){}},document:{getElementById:el,createElement:element,createTextNode:v=>v},
    devicePixelRatio:1,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame:cb=>{raf=cb;return 1;},cancelAnimationFrame(){},
    Worker:class{
      constructor(url){
        this.w=new NodeWorker(new URL('./phase35_f_worker.mjs',import.meta.url),{workerData:{url:url.href,bytes:source}});
        this.w.on('message',data=>this.onmessage({data}));this.w.on('error',e=>this.onerror(e));
      }
      terminate(){this.w.terminate();}
      postMessage(data,transfer){
        // Node's structured clone preserves Blob bytes but loses File metadata.
        const f=data.source;
        if(f instanceof Blob)data={...data,fileMetadata:{name:f.name,lastModified:f.lastModified}};
        this.w.postMessage(data,transfer);
      }
    },
    fetch:async url=>{
      if(url===adopted.camera)return {ok:true,json:async()=>camera};
      assert.equal(url.protocol,'file:');assert(url.pathname.endsWith('.wgsl'));
      return {ok:true,text:async()=>readFile(url,'utf8')};
    }});
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function boot(){
  const app=await start();await app.ready;assert(!el('controls').disabled);
  assert(app.session,el('info').textContent);
  await app.session.ops.idle();
  assert(app.session.display,el('info').textContent);
  return app;
}
const logs={shaderExecuted:false,canvasSimulated:true,page:page.href};
const fKey='phase35-continuous-quality-v1',legacyKey='gpuViewerUiStateStep29';
const jsonFile=data=>({name:'saved.json',text:async()=>JSON.stringify(data)});
const pick=files=>{el('file').files=files;return el('file').onchange();};
const seek=v=>{el('time').value=v;el('time').onchange();};
const play=()=>el('play').onclick();
const save=()=>el('continuousSave').onclick();
const redraw=()=>el('renderBtn').onclick();
const active=()=>el('wrap').children.at(-1);
install();
const focus=gate(),prepare=gate();
t.hooks.map=k=>k==='focus'?focus.promise:null;
let n=0;
t.hooks.terminal=()=>++n===1?prepare.promise:null;
const normal=await start();await normal.ready;
const c=normal.session;
assert(c,el('info').textContent);
assert(!c.display);assert(t.events.includes('present'),el('info').textContent);
prepare.resolve();await c.ops.idle();
assert(c.display?.confirmed,el('info').textContent);
assert(!globalThis.phase35Observation);
assert.deepEqual(t.events.filter(Array.isArray).filter(x=>x[0]==='map'),[['map','focus']]);
assert(!t.byName.work0&&!t.byName.trace);
assert.deepEqual([...new Uint32Array(t.byName.values.data).slice(0,4)],[3,1,2,0]);
const mouse={pointerId:7,clientX:0,clientY:0,button:0};
active().onpointerdown(mouse);active().onpointermove({...mouse,clientX:10});
focus.resolve();await c.ops.idle();await tick();
assert.equal(c.pose.target,null);assert.equal(c.pose.source,'free-three');
active().onpointercancel();await c.ops.idle();
assert.equal(c.pose.source,'attached-runtime');
el('playbackStride').value='16';el('playbackStride').onchange();await c.ops.idle();
el('playbackStride').value='9';
play();await c.ops.idle();assert.equal(c.display.request.state.render.stride,16);
assert(!c.display.confirmed);raf();play();await c.ops.idle();
assert.equal(c.display.request.reason,'stop');assert.equal(c.display.request.state.render.stride,8);
el('playbackStride').onchange();assert.equal(el('playbackStride').value,'16');
const stop=c.display;
const blocker=gate();t.hooks.terminal=()=>blocker.promise;
redraw();seek(30);seek(33);
assert.equal(c.display,stop);
blocker.resolve();await c.ops.idle();t.hooks.terminal=null;
assert.equal(c.display.request.state.selected,33);assert(c.display.confirmed);
assert.equal(new Uint32Array(t.byName.args.data)[1],0);
assert(!new Uint8Array(c.display.out.texture.data).some(Boolean));
assert.throws(()=>c.graph.copy(stop.out,stop.request.state.render));
seek(16.6);await c.ops.idle();
const selected=c.display;
const gate1=gate();t.hooks.map=k=>k==='save'?gate1.promise:null;
const pending=save();await tick();assert(el('continuousSave').disabled);
const before=t;
t=transport();navigator.gpu=t.gpu;
const replace=el('adoptedScene').onclick();await tick();
assert(!before.byName.save.dead);assert(!normal.session);
gate1.resolve();await Promise.all([replace,pending]);assert.equal(before.live,0);
assert.equal(downloads.length,2);assert.equal(el('saveLinks').children.filter(x=>x.download).length,2);
const saved=JSON.parse(await downloads.find(([k])=>k.endsWith('.json'))[1].text());
assert.equal(saved.id,selected.request.id);
assert.equal(saved.state.selected,16.6);
const c2=normal.session;await c2.ops.idle();await tick();
assert(!c2.lost);assert.deepEqual(c2.pose.target,[2,0,0]);
const display=c2.display;
assert.throws(()=>c2.graph.copy({...display.out,texture:before.byName.native0},display.request.state.render));
const err=()=>{throw Error('injected');};
for(const broken of ['png','json']){
  const delivered=[];
  const parts=await saveDisplayed(display,c2.graph,4,name=>delivered.push(name),{[broken]:err});
  assert.equal(parts.filter(p=>p.error).length,1);
  assert.equal(delivered.length,1);assert(!delivered[0].endsWith(broken));
}
const gate2=gate();t.hooks.map=()=>gate2.promise;
const failing=saveDisplayed(display,c2.graph,6,()=>{});
t.loss.resolve({reason:'unknown',message:'test'});gate2.reject(Error('loss'));await tick();
assert(c2.lost);assert(el('continuousSave').disabled);
const lost=await failing;
assert(lost[0].error&&lost[1].name);
assert.throws(()=>c2.graph.copy(display.out,display.request.state.render));
logs.normal={events:before.events,bindings:before.bindings,peak:before.peak,lossDuringMap:lost,scene:saved.scene};
await normal.close();assert.equal(t.live,0);assert.equal(urls.size,0);
install();
const restored=await boot();
el('stride').value='24';el('stride').onchange();await restored.session.ops.idle();
t=transport();navigator.gpu=t.gpu;
await restored.replace({...adopted,restore:saved.state});
assert(restored.session,el('info').textContent);
await restored.session.ops.idle();
assert.deepEqual(restored.session.display.request.state.projection,saved.state.projection);
assert.deepEqual(restored.session.display.request.state.render,saved.state.render);
assert(!t.byName.focus);
assert.equal(JSON.parse(localStorage.getItem(fKey)).base.stride,24);
el('interactionMaxVisible').value='';
el('interactionMaxVisible').onchange();
assert.equal(el('stride').value,'8');
assert.equal(JSON.parse(localStorage.getItem(fKey)).base.stride,24);
const original=restored.session;
await pick([jsonFile(saved),jsonFile(saved)]);
assert.equal(restored.session,original);
await pick([jsonFile({schema:'phase35-banded-save-v1'})]);
assert.equal(restored.session,original);
const mismatched=structuredClone(saved);
mismatched.state.render.width++;
await pick([jsonFile(mismatched)]);
assert.equal(restored.session,original);
const sh=structuredClone(saved);sh.state.render.sh=[2,0];
await pick([jsonFile(sh)]);assert.match(el('info').textContent,/sh/);
assert.equal(restored.session,original);assert(!el('continuousSave').disabled);
await pick([{name:'no-camera.splat4d'}]);assert.equal(restored.session,original);
const slow=gate();
const late=pick([{name:'slow.json',text:()=>slow.promise}]);
const camFile={name:'runtime.json',text:async()=>JSON.stringify(camera)};
const popFile=Object.assign(new Blob([example]),{name:'test.splat4d',lastModified:20});
t=transport();navigator.gpu=t.gpu;
await pick([popFile,camFile]);
const next=restored.session;
assert(next&&next!==original,el('info').textContent);
await next.ops.idle();
assert.equal(next.source.name,'test.splat4d');
slow.resolve(JSON.stringify(saved));await late;
assert.equal(restored.session,next);
const stale=gate();
const obsolete=pick([{name:'invalid.json',text:()=>stale.promise}]);
const local={schema:saved.schema,state:structuredClone(next.display.request.state)};
t=transport();navigator.gpu=t.gpu;
await pick([camFile,jsonFile(local),popFile]);
const localScene=restored.session;assert(localScene&&localScene!==next,el('info').textContent);
await localScene.ops.idle();assert.equal(localScene.source.name,popFile.name);
const message=el('info').textContent;
stale.reject(Error('obsolete'));await obsolete;
assert.equal(el('info').textContent,message);
t.loss.resolve({reason:'unknown',message:'file loss'});await tick();
assert(localScene.lost);
const retired=t;
t=transport();navigator.gpu=t.gpu;
el('stride').value='32';el('stride').onchange();await tick();
assert.equal(restored.session,localScene);assert(!t.events.length);assert(el('continuousSave').disabled);
await el('adoptedScene').onclick();assert.equal(retired.live,0);
await restored.session.ops.idle();assert.equal(restored.session.source.name,adopted.population);
const truncated=Object.assign(popFile.slice(0,-80),{name:popFile.name,lastModified:20});
t=transport();navigator.gpu=t.gpu;
await pick([truncated,camFile,jsonFile(local)]);
assert.equal(restored.session,null);assert(el('continuousSave').disabled);
assert.match(el('info').textContent,/復元元/);assert.equal(t.live,0);
const other=gate(),abandoned=pick([{name:'last.json',text:()=>other.promise}]);
const closing=restored.close();assert.equal(restored.close(),closing);
other.resolve(JSON.stringify(saved));await Promise.all([closing,abandoned]);
assert.equal(restored.session,null);assert.equal(t.live,0);
logs.selection={localRestore:true,lateFailureIgnored:true,rowsMismatch:true,noRestartOnLoss:true,olderIgnored:true,afterCloseIgnored:true,restoreEditReverted:true};
install();
const legacy={useInteractionOverride:true,interactionStride:16,interactionMaxVisible:0,interactionRenderScale:0.31};
localStorage.setItem(legacyKey,JSON.stringify(legacy));
for(const [field,min,max,step] of [['stride',8,256,8],['maxVisible',1000,30000,1000],['renderScale',.1,.5,.05]]){
  const check=v=>qualitySettings({base:{stride:8,maxVisible:1000,renderScale:.5,[field]:v}});
  check(min);check(max);assert.throws(()=>check(min-step));assert.throws(()=>check(max+step));
}
for(const [field,min,max,step] of [['stride',8,9992,8],['maxVisible',0,30000,1],['renderScale',.05,.5,.01]]){
  const check=v=>qualitySettings({interaction:{stride:8,maxVisible:0,renderScale:.31,[field]:v}});
  check(min);check(max);assert.throws(()=>check(min-step));assert.throws(()=>check(max+step));
}
const prior=await boot(),priorScene=prior.session;
assert.equal(localStorage.getItem(fKey),null);
assert.equal(el('interactionRenderScale').value,'0.31');
el('stride').value='32';el('stride').onchange();
assert.equal(el('interactionRenderScale').value,'0.31');
active().onpointerdown(mouse);
active().onpointermove({...mouse,clientX:12});play();
await priorScene.ops.idle();
const q=priorScene.display.request.state;
assert(q.quality.effectiveConfig.interactionActive&&q.quality.effectiveConfig.playbackActive);
assert.equal(q.render.stride,32);assert.equal(q.render.maxVisible,1);assert.equal(q.render.renderScale,.31);
play();await priorScene.ops.idle();assert(priorScene.display.confirmed);
el('resetCam').onclick();await priorScene.ops.idle();assert.equal(priorScene.pose.source,'attached-runtime');
assert.equal(localStorage.getItem(legacyKey),JSON.stringify(legacy));
const preview={schema:saved.schema,state:q};
t=transport();navigator.gpu=t.gpu;
await pick([jsonFile(preview)]);
assert(prior.session,el('info').textContent);await prior.session.ops.idle();
assert(!prior.session.clock.playing&&!prior.session.display.confirmed);
assert.equal(prior.session.display.request.state.render.renderScale,.31);
await prior.close();
install();
localStorage.setItem(legacyKey,'broken');
localStorage.setItem(fKey,JSON.stringify(saved.state.quality.configured));
const preferred=await boot();
assert.equal(localStorage.getItem(legacyKey),'broken');await preferred.close();
install();
localStorage.setItem(legacyKey,JSON.stringify({interactionStride:1,useInteractionOverride:false}));
const incompatible=await start();
assert(!incompatible.session);assert.equal(localStorage.getItem(fKey),null);
await incompatible.close();
install();
localStorage.getItem=localStorage.setItem=()=>{throw Error('storage denied');};
const unavailable=await start();assert(!unavailable.session);
el('continuousPanel').children.find(e=>e.textContent==='通常品質に戻す').onclick();
for(let i=0;!unavailable.session&&i<1000;i++)await new Promise(resolve=>setTimeout(resolve,2));
assert(unavailable.session);await unavailable.session.ops.idle();
assert.match(el('continuousStatus').textContent,/未保存/);
await unavailable.close();
logs.storage={legacy:true,combined:true,blocked:true,priority:true};
install();
navigator.gpu=undefined;
const unsupported=await start();await unsupported.ready;
assert(!unsupported.session);assert.match(el('info').textContent,/WebGPU/);
await unsupported.close();
logs.startErrors=[];
for(const [stage,adapter,reason] of [
  ['adapter',async()=>null,/adapter unavailable/],
  ['adapter',async()=>{throw Error('adapter fault');},/adapter .*adapter fault/],
  ['limits',async()=>({limits:{maxBufferSize:1}}),/adapter maxBufferSize required .*available 1/],
  ['device',async()=>({requestDevice:async()=>{throw Error('device fault');}}),/device .*device fault/]
]){
  install();let calls=0;
  navigator.gpu.requestAdapter=()=>{calls++;return adapter();};
  const failed=await start();await failed.ready;
  assert.equal(calls,1);assert(!failed.session&&el('continuousSave').disabled);
  assert.match(el('info').textContent,reason);assert.match(el('continuousStatus').textContent,/保存不可/);
  await failed.close();logs.startErrors.push(stage);
}
install();
localStorage.setItem(legacyKey,JSON.stringify(legacy));
localStorage.setItem(fKey,'{');
const corrupt=await start();
assert(!corrupt.session);assert.equal(localStorage.getItem(fKey),'{');await corrupt.close();
install();
const faulted=await boot(),session=faulted.session,visible=session.display;
const held=gate();t.hooks.terminal=()=>held.promise;
redraw();seek(31);
t.hooks.uncaptured({error:{message:'uncaptured while drawing'}});
held.resolve();await session.ops.idle();
assert(session.lost&&el('continuousSave').disabled);
assert.equal(session.display,visible);
const received=downloads.length;
await save();assert.equal(downloads.length,received);
el('stride').value='16';el('stride').onchange();await tick();
assert.equal(faulted.session,session);
assert.match(el('continuousStatus').textContent,/GPU停止.*保存不可.*uncaptured while drawing/);
await faulted.close();assert.equal(t.live,0);
logs.uncaptured={publishedLate:false,newSave:false,restarted:false,live:t.live};
install();
localStorage.setItem('phase35-continuous-quality-v1',JSON.stringify({base:{stride:5,maxVisible:50000,renderScale:2}}));
const invalid=await start();
assert(!invalid.session);assert(el('info').textContent.includes('50000'));
el('continuousPanel').children.find(e=>e.textContent==='通常品質に戻す').onclick();
for(let i=0;!invalid.session&&i<1000;i++)await new Promise(resolve=>setTimeout(resolve,2));
assert(invalid.session,el('info').textContent);await invalid.session.ops.idle();
assert(invalid.session.display);await invalid.close();assert.equal(t.live,0);
// An in-progress camera response must not reopen the retiring scene.
install();
const originalFetch=globalThis.fetch;
let signal;
globalThis.fetch=(url,options)=>{
  if(url!==adopted.camera)return originalFetch(url,options);
  signal=options.signal;
  return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('retired camera'))));
};
const reading=await start();await tick();assert(signal&&!signal.aborted);
await Promise.all([reading.close(),reading.ready]);
assert(signal.aborted);assert.equal(reading.session,null);assert.equal(t.live,0);
// A late device belongs to the retired scene and may not allocate buffers.
install();
const lateDevice=gate(),requested=gate();
t.gpu.requestAdapter=async()=>({requestDevice:()=>{requested.resolve();return lateDevice.promise;}});
const opening=await start();await requested.promise;
const retiring=opening.close();lateDevice.resolve(t.device);
await Promise.all([opening.ready,retiring]);assert(t.hooks.destroyed);assert.equal(t.peak,0);
logs.lateDevice=true;
install();
const app=await boot();await tick();
const first=app.session.display;
assert(first.confirmed);
assert.deepEqual(app.session.pose.target,[2,0,0]);
const pixels=Buffer.from(new Uint8Array(first.out.texture.data));
assert(pixels.some(Boolean));
await writeFile(out+'/native.rgba',pixels,{flag:'wx'});
const order=[...new Uint32Array(t.byName.values.data).slice(0,4)];
assert.deepEqual(order,[3,1,2,0]);
const delayed=gate(),busy=gate();
t.hooks.map=k=>k==='save'?delayed.promise:null;
t.hooks.terminal=()=>busy.promise;
seek(18.89);
assert.match(el('continuousStatus').textContent,/反映待ち/);
const activeSave=save();
await tick();
assert.equal(app.session.display,first);
busy.resolve();await app.session.ops.idle();
seek(33);await app.session.ops.idle();
const final=app.session.display;
assert.equal(first.out.write,1);assert.equal(final.out.write,3);
assert.equal(final.out.slot,first.out.slot);
assert(!new Uint8Array(first.out.texture.data).some(Boolean));
delayed.resolve();await activeSave;
assert.equal(downloads.length,4);
assert(!el('continuousSave').disabled);
const pair=downloads.slice(-2);
for(const [name,blob] of pair)await writeFile(out+'/'+name,new Uint8Array(await blob.arrayBuffer()),{flag:'wx'});
const record=JSON.parse(await pair.find(([name])=>name.endsWith('.json'))[1].text());
assert.deepEqual(pair.map(([name])=>name).sort(),Object.values(record.names).sort());
assert.deepEqual(record.state,JSON.parse(JSON.stringify(first.request.state)));
for(const key of ['id','epoch','preview'])assert.equal(record[key],first.request[key]);
for(const key of ['scene','write','slot'])assert.equal(record[key],first.out[key]);
assert(record.confirmed);
assert.deepEqual(t.events.filter(e=>e[0]==='map'),[['map','focus'],['map','save']]);
assert.equal(t.events.filter(e=>e[0]==='write'&&e[1]==='bank').length,1);
assert.equal(t.events.filter(e=>e[0]==='write'&&e[1]==='frame').length,3);
logs.reuse={order,first:first.out.write,slot:first.out.slot,final:final.out.write,names:record.names,events:t.events};
await app.close();assert.equal(t.live,0);assert.equal(urls.size,0);
assert.equal(el('adoptedScene').onclick,null);assert(el('controls').disabled);
console.log(JSON.stringify(logs));

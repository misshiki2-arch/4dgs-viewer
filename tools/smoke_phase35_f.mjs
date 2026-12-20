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
const {qualitySettings,restoreQuality}=await import(new URL('./js/phase35_f/quality.js',page));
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
let source=example,t,el,raf,headers,pngWait,opens=0;
let now=1200;
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}});
const [legacy,cameraPath]=process.argv.slice(3);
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
    addEventListener(name,fn){this['on'+name]=fn;},setAttribute(k,v){this[k]=v;},setPointerCapture(){},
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
        const png=url.pathname.endsWith('png_worker.js');
        if(!png)opens++;
        this.w=new NodeWorker(new URL('./phase35_f_worker.mjs',import.meta.url),{workerData:{url:url.href,bytes:source,headers}});
        this.w.on('message',async data=>{if(png&&pngWait)await pngWait.promise;this.onmessage({data});});this.w.on('error',e=>this.onerror(e));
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
  assert(app.session.display,el("continuousStatus").textContent);
  return app;
}
const logs={shaderExecuted:false,canvasSimulated:true,page:page.href};
const fKey='phase35-continuous-quality-v2',legacyKey='gpuViewerUiStateStep29';
const jsonFile=data=>({name:'saved.json',text:async()=>JSON.stringify(data)});
const pick=files=>{el('file').files=files;return el('file').onchange();};
const seek=v=>{el('time').value=v;el('time').onchange();};
const play=()=>el('play').onclick();
const save=()=>el('continuousSave').onclick();
const redraw=()=>el('renderBtn').onclick();
const active=()=>el('wrap').children.at(-1);
const change=(name,value)=>{
  const control=el(name);
  if(typeof value==='boolean')control.checked=value;else control.value=String(value);
  control.onchange();
};
const delay=n=>new Promise(resolve=>setTimeout(resolve,n));
async function until(test){
  for(let i=0;i<500;i++){if(test())return;await delay(10);}
  assert.fail('wait timeout '+test+' '+el('continuousStatus').textContent+' '+el('info').textContent);
}
const mouse={pointerId:7,clientX:0,clientY:0,button:0};
const down=()=>active().onpointerdown(mouse);
const move=x=>active().onpointermove({...mouse,clientX:x});
const up=()=>active().onpointerup(mouse);
const fire=name=>el(name).onclick();
const writes=(key)=>t.events.filter(e=>e[0]==='write'&&e[1]===key).length;
const checkReleased=t=>{assert.equal(t.live,0);assert(t.hooks.destroyed);};
const report=(key,value)=>{logs[key]=value;console.log(JSON.stringify({[key]:value}));};

// Commit and release a gate explicitly. No event recorder in the product.
install();
const old={interactionMaxVisible:0,useInteractionOverride:false,playbackStride:3,playbackRenderScale:.4375};
localStorage.setItem(legacyKey,JSON.stringify(old));
const migrated=restoreQuality(localStorage);
assert.equal(migrated.interaction.legacyBudget,0);
assert.equal(migrated.interaction.maxVisible,1);assert(!migrated.interactionEnabled);
assert.equal(migrated.playback.renderScale,.4375);
localStorage.setItem('phase35-continuous-quality-v1',JSON.stringify(qualitySettings()));
assert.deepEqual(restoreQuality(localStorage),qualitySettings());
for(const key of ['stride','maxVisible','renderScale'])for(const x of [NaN,Infinity,0,-1])
  assert.throws(()=>qualitySettings({base:{...qualitySettings().base,[key]:x}}));
const focus=gate(),prepare=gate();
t.hooks.map=k=>k==='focus'?focus.promise:null;
let n=0;t.hooks.terminal=()=>++n===1?prepare.promise:null;
const normal=await start();await normal.ready;
const c=normal.session;
assert(c,el('info').textContent);
await until(()=>t.events.includes('present'));
assert(!c.display);prepare.resolve();await c.ops.idle();
assert(c.display.confirmed);
assert.deepEqual([...new Uint32Array(t.byName.values.data).slice(0,4)],[3,1,2,0]);
assert(!globalThis.phase35Observation);
down();move(10);focus.resolve();await c.ops.idle();await tick();
assert.equal(c.pose.target,null);assert.equal(c.pose.source,'free-three');
active().onlostpointercapture(mouse);await c.ops.idle();const released=c.last;up();assert.equal(c.last,released);
fire('resetCam');await c.ops.idle();
assert.equal(c.pose.source,'attached-runtime');
change('stride',0);assert.match(el('continuousStatus').textContent,/未反映/);
assert.equal(c.requested.render.stride,8);
change('stride',3);change('maxVisible',1);change('renderScale',.501);
await c.ops.idle();
assert.deepEqual([c.display.out.width,c.display.out.height],[641,361]);
assert.equal(c.display.request.state.render.K,11);
assert.equal(new Uint32Array(t.byName.values.data)[0],0);
const snap=c.display.request.state;assert(Object.isFrozen(snap.pose.view[0]));
change('playbackStride',3);change('playbackMaxVisible',200000);change('playbackRenderScale',.75);
fire('fullMode');await c.ops.idle();
assert.equal(c.display.request.state.render.renderScale,.501);
fire('nativeSize');await c.ops.idle();
const show=()=>c.display.request.state,eff=()=>show().quality.effectiveConfig;
const triple=()=>[eff().stride,eff().maxVisible,eff().renderScale];
assert.deepEqual(triple(),[1,null,1]);
el('playbackStride').value='7'; // uncommitted draft
play();await c.ops.idle();assert.deepEqual(triple(),[3,200000,.75]);
down();move(20);await c.ops.idle();assert.deepEqual(triple(),[8,30000,.5]);
up();await c.ops.idle();assert.deepEqual(triple(),[3,200000,.75]);
now+=500;play();await c.ops.idle();assert.deepEqual(triple(),[1,null,1]);
assert.equal(show().selected,17.6);
play();down();move(30);await c.ops.idle();
now+=100;play();await c.ops.idle();
assert.deepEqual(triple(),[8,30000,.5]);assert.equal(show().selected,17.8);
move(50);const pose=c.pose;up();await c.ops.idle();
assert.deepEqual(triple(),[1,null,1]);assert.equal(show().selected,17.8);assert.deepEqual(show().pose,pose);
assert(c.display.confirmed);
play();el('time').value='4.56';el('time').oninput();await c.ops.idle();
assert(!c.clock.playing);assert.equal(show().selected,4.56);assert(eff().interactionActive);
el('time').onblur();await c.ops.idle();assert(c.display.confirmed);
down();active().onwheel({deltaY:1,preventDefault(){}});up();await c.ops.idle();
assert(eff().interactionActive);await delay(170);await c.ops.idle();assert(c.display.confirmed);
change('interactionStrideInherit',true);change('interactionMaxVisibleInherit',true);
change('interactionRenderScaleInherit',true);
down();move(4);await c.ops.idle();assert.deepEqual(triple(),[1,null,1]);
change('useInteractionOverride',false);await c.ops.idle();
assert(show().quality.activity.interaction&&!eff().interactionActive);
up();await c.ops.idle();
report('overlap',{bothOrders:true,selected:show().selected,unchangedInput:writes('mother'),confirmed:c.display.confirmed});

// Same-epoch progress cannot be starved by later input. Stop invalidates the preceding publication.
const first=gate(),second=gate();let pending=[first,second];
t.hooks.terminal=()=>pending.shift()?.promise;
const before=c.sequence;
down();await tick();const lead=c.last;
for(let i=0;i<50;i++)move(1+i);
const latest=c.last;
first.resolve();await tick();
assert.equal(c.sequence,before+1);assert.equal(c.display.request.id,lead);
second.resolve();await c.ops.idle();assert.equal(c.sequence,before+2);assert.equal(c.display.request.id,latest);
up();await c.ops.idle();
const gateStop=gate();t.hooks.terminal=()=>gateStop.promise;
const prior=c.sequence;play();await tick();now+=50;raf();play();gateStop.resolve();
await c.ops.idle();assert.equal(c.sequence,prior+1);assert.equal(c.display.request.reason,'stop');
assert.equal(writes('mother'),1);assert.equal(opens,1);
report('coalescing',{lead,latest,stop:c.display.request.id});
const oldSurface=c.display;
const steadyC=writes('admitted');
const queuedDraw=gate();let gateOnce=true;
t.hooks.terminal=()=>{if(gateOnce){gateOnce=false;return queuedDraw.promise;}};
seek(22);await tick();assert.equal(c.display,oldSurface);
const saveMap=gate();t.hooks.map=k=>k==='save'?saveMap.promise:null;
const task=save();await save();assert(el('continuousSave').disabled);
queuedDraw.resolve();await c.ops.idle();seek(24);await c.ops.idle();
assert.equal(writes('admitted'),steadyC);
assert.equal(oldSurface.out.texture,c.display.out.texture);assert.notEqual(oldSurface.out.write,c.display.out.write);
assert.throws(()=>c.graph.copy(oldSurface.out,oldSurface.request.state.render));
const oldDevice=t;t=transport();navigator.gpu=t.gpu;
const replacing=fire('adoptedScene');await tick();assert(!normal.session&&!oldDevice.byName.save.dead);
saveMap.resolve();await Promise.all([task,replacing]);checkReleased(oldDevice);
assert.equal(downloads.length,2);
const saved=JSON.parse(await downloads.find(([name])=>name.endsWith('.json'))[1].text());
assert(saved.pendingAtPress);assert.equal(saved.id,oldSurface.request.id);assert.equal(saved.write,oldSurface.out.write);
const c2=normal.session;await c2.ops.idle();
for(const broken of ['png','json']){
  const delivered=[];
  const parts=await saveDisplayed(c2.display,c2.graph,4,name=>delivered.push(name),{[broken]:()=>{throw Error('injected');}});
  assert.equal(parts.filter(p=>p.error).length,1);
  assert.equal(delivered.length,1);assert(!delivered[0].endsWith(broken));
}
const failMap=gate();t.hooks.map=()=>failMap.promise;
const failing=saveDisplayed(c2.display,c2.graph,6,()=>{});
t.loss.resolve({reason:'unknown',message:'test'});failMap.reject(Error('loss'));await tick();
const lost=await failing;
assert(c2.lost&&el('continuousSave').disabled&&lost[0].error&&lost[1].name);
await Promise.all([normal.close(),normal.close()]);checkReleased(t);assert.equal(urls.size,0);
report('ownership',{copyBeforeReuse:true,retired:oldDevice.live,lossDuringMap:lost});

// Original pixels come from the slot that was actually published.
// Capture outside the application to compare with both output files.
const fixture=population([4,4,4,4]);
for(let j=0;j<32;j+=8)new Float32Array(fixture.buffer,128+80*j,20)[18]=0;
function point(j,x,y,rgb,scale=.001){
  new Float32Array(fixture.buffer,128+80*j,20).set([4,(639.5-x)/320,(359.5-y)/320,
    1,0,0,0,1,0,0,0,scale,scale,.001,...rgb,3,16.6,1]);
}
point(1,.125,.125,[1,-2,-2]);
point(2,1279.125,719.125,[-2,1,-2]);
point(3,1024,512,[-2,-2,1]);
point(7,1024,512,[1,0,0]);
point(15,1008,496,[0,1,0]);
point(31,1032,520,[0,0,1]);
point(4,1279.125,.125,[-2,-2,1]);
point(5,.125,719.125,[1,1,-2]);
await writeFile(out+'/full.splat4d',fixture,{flag:'wx'});
source=fixture;install();
const app=await boot(),s=app.session;
const settle=async()=>{await s.ops.idle();assert(!s.problem,s.problem);};
const saves=[];
async function capture(during=async()=>{}){
  const d=s.display,{width,height,texture}=d.out;
  const held=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)held.set(new Uint8Array(texture.data,4*y*texture.w,width*4),4*y*width);
  const projected=new Uint8Array(t.byName.projected.data).slice(0,d.request.state.render.K*48);
  const start=downloads.length;
  const result=save();
  await during();await result;
  const parts=downloads.slice(start);
  assert.equal(parts.length,2,el('info').textContent);
  for(const [name,blob] of parts)await writeFile(out+'/'+name,new Uint8Array(await blob.arrayBuffer()),{flag:'wx'});
  const data=JSON.parse(await parts.find(p=>p[0].endsWith('.json'))[1].text());
  assert.equal(data.schema,'phase35-f-save-v3');assert.equal(data.write,d.out.write);
  await writeFile(out+'/'+data.names.png+'.rgba',held,{flag:'wx'});
  await writeFile(out+'/'+data.names.png+'.projected',projected,{flag:'wx'});
  assert(!('V' in data.state.render||'A' in data.state.render));
  saves.push(data.presented.status);return data;
}
// First increase P alone, then C alone, and the face dimensions last.
const initial=t.byName.native0,smallKeys=t.byName.keys,smallRaw=t.byName.rawKeys;
change('maxVisible',4);await settle();change('stride',1);await settle();
assert(smallRaw.dead&&!smallKeys.dead);assert.equal(t.byName.rawKeys.size,32*4);
const raw=t.byName.rawKeys;
change('noBudget',true);await settle();
assert(smallKeys.dead&&!raw.dead&&!initial.dead);
const keep=s.display;
const oldCreate=t.device.createTexture;
t.device.createTexture=desc=>{if(desc.label.startsWith('native'))throw Error('allocation injected');return oldCreate(desc);};
fire('nativeSize');await s.ops.idle();
assert.match(s.problem,/allocation injected/);assert.strictEqual(s.display,keep);assert(!keep.out.texture.dead);
assert.equal((await s.graph.copy(keep.out,keep.request.state.render)).length,640*360*4);
t.device.createTexture=oldCreate;
const waiting=gate();let held=false;
t.hooks.scope=kind=>{if(kind==='validation'&&!held){held=true;return waiting.promise;}};
const beforeGrowth=writes('frame');redraw();await tick();assert(held);
seek(4);seek(8);seek(16.6);waiting.resolve(null);await settle();
assert.equal(writes('frame'),beforeGrowth+1);assert.equal(s.display.request.state.selected,16.6);
assert(!raw.dead);assert.equal(t.byName.mid.w,1280);
assert.equal(t.resources.filter(r=>r.label.startsWith('native')&&!r.dead).length,2);
const q3=await capture();assert(q3.confirmed&&q3.state.render.M===32);
assert.deepEqual([...new Uint32Array(t.byName.values.data).slice(0,8)],[1,2,3,4,5,7,15,31]);
change('renderScale',.501);await settle();
const holdMap=gate();t.hooks.map=k=>k==='save'?holdMap.promise:null;
const odd=s.display;
const oddRecord=await capture(async()=>{
  seek(33);await settle();assert.equal(new Uint32Array(t.byName.args.data)[1],0);
  seek(32);await settle();assert.strictEqual(s.display.out.texture,odd.out.texture);
  holdMap.resolve();
});
assert.deepEqual([oddRecord.copy.width,oddRecord.copy.height,oddRecord.copy.pitch],[641,361,2816]);
seek(16.6);change('playbackStride',3);change('playbackMaxVisible',1);change('playbackRenderScale',.501);
play();await settle();
const mid=await capture();assert(mid.preview&&!mid.confirmed&&mid.state.render.stride===3&&mid.state.render.M===1);
play();await settle();change('stride',17);await settle();
const stored=localStorage.getItem(fKey);
await pick([jsonFile(mid)]);await settle();
assert.equal(s.display.status,'restored');assert(!s.clock.playing);
assert.equal(s.display.request.state.render.stride,3);
assert.equal(localStorage.getItem(fKey),stored);
const again=await capture();
assert.equal(again.state.restore.image.status,'intermediate');
await pick([jsonFile(again)]);await settle();assert.equal(s.display.request.state.render.M,1);
redraw();await settle();assert.equal(s.display.request.state.render.stride,1);assert(s.display.confirmed);
const priorRestore=s.display;
for(const corrupt of [d=>d.presented.id++,d=>d.state.source.rows--,d=>d.state.projectionWords[8]++,
  d=>d.state.render.K++,d=>d.state.quality.configured.playback.stride++,d=>d.schema='other',
  d=>d.state.restore.image.activity.playback=false,d=>d.copy.pitch++]){
  const bad=structuredClone(again);corrupt(bad);await pick([jsonFile(bad)]);await settle();
  assert.strictEqual(s.display,priorRestore);
}
const pause=gate();t.hooks.terminal=()=>pause.promise;
await pick([jsonFile(mid)]);await tick();seek(33);pause.resolve();await settle();
assert.equal(s.display.status,'confirmed');assert.equal(s.display.request.state.selected,33);
assert.equal(writes('mother'),1);
report('v3',{saves,odd:oddRecord.copy,active:s.display.request.id,oneRead:true,restoreInterrupted:true});

// Retire the GPU after the CPU copy, independently of PNG generation.
pngWait=gate();const queued=save();
await until(()=>t.byName.save.dead);
const owner=t;
t=transport();navigator.gpu=t.gpu;
await fire('adoptedScene');await app.session.ops.idle();checkReleased(owner);
assert(el('continuousSave').disabled);
pngWait.resolve();await queued;assert.equal(el('saveLinks').children.length,2);
await app.close();checkReleased(t);pngWait=null;

// Make preparation, the last terminal and the first draw independent.
install();source=example;
const deviceGate=gate(),adapter=t.gpu.requestAdapter;
t.gpu.requestAdapter=async()=>{await deviceGate.promise;return adapter();};
const beforeReady=await start();
await until(()=>beforeReady.session?.pose);
change('stride',6);seek(19);down();move(7);up();
deviceGate.resolve();await beforeReady.ready;
const firstSession=beforeReady.session;await firstSession.ops.idle();
assert.equal(firstSession.display.request.state.render.stride,6);
assert.equal(firstSession.display.request.state.selected,19);
assert.equal(firstSession.pose.source,'free-three');
assert.deepEqual(restoreQuality(localStorage).base,{stride:6,maxVisible:30000,renderScale:.5});
await beforeReady.close();checkReleased(t);
// With both credits lent, a third upload cannot be submitted yet.
install();
source=new Uint8Array(128+65539*80);
source.set(example);new Uint32Array(source.buffer)[2]=65539;
const windows=[gate(),gate()],late=gate();
let sent=0;
t.hooks.terminal=()=>[...windows,late][sent++]?.promise;
const failed=await start();
await until(()=>writes('mother')===2);await tick();
assert.equal(writes('mother'),2);
assert(!t.events.includes('present'));windows[1].resolve();windows[0].resolve();
await failed.ready;
await until(()=>t.events.includes('present'));const invalid=failed.session;
seek(14);assert(!invalid.display);late.reject(Error('last window failure'));
await until(()=>invalid.lost);assert(!invalid.display&&el('continuousSave').disabled);
assert.equal(writes('mother'),3);
assert.deepEqual(t.events.filter(e=>e[0]==='write'&&e[1]==='mother').map(e=>[e[2],e[3]]),
  [[32768*96,0],[32768*96,32768*96],[288,65536*96]]);
await failed.close();checkReleased(t);source=example;
report('lastWindow',{failure:invalid.lost,unpublished:!invalid.display,retired:t.live});

install();
const cancelled=await start();fire('abortRead');await cancelled.ready;
assert(!cancelled.session);await cancelled.close();assert.equal(t.live,0);
install();
const local=await boot(),oldOwner=t;
const file=(name,bytes)=>Object.assign(new Blob([bytes]),{name,lastModified:13});
const pop=file('local.splat4d',fixture),cam=file('runtime.json',JSON.stringify(camera));
const sliced=[],slice=pop.slice.bind(pop);pop.slice=(...args)=>{sliced.push(args);return slice(...args);};
await pick([pop]);assert(local.session?.display);assert.equal(oldOwner.hooks.destroyed,undefined);
t=transport();navigator.gpu=t.gpu;await pick([pop,cam]);await local.session.ops.idle();
assert.deepEqual(sliced,[[0,128]]);assert.equal(local.session.source.bytes,fixture.length);
assert.equal(local.session.source.rows,32);assert.equal(local.session.source.origin,'file');
checkReleased(oldOwner);await local.close();checkReleased(t);
report('local',{selectionPrefix:sliced,cancel:true});

// These actual old records use their recorded source metadata. A separate
// simulation below verifies publication of the original image vs next config.
const {restoredSettings}=await import(new URL('./js/phase35_f/selection.js',page));
const {cameraInput}=await import(new URL('./js/phase35_f/camera.js',page));
const reference=cameraInput(JSON.parse(await readFile(cameraPath)));
const {readdir}=await import('node:fs/promises');
const {mount}=await import(new URL('./js/phase35_f/viewer.js',page));
const migratedFrames=[];
for(const name of (await readdir(legacy)).filter(x=>x.endsWith('.json')).sort()){
  const record=JSON.parse(await readFile(legacy+'/'+name));
  const src=record.state.source;
  const view=restoredSettings(record,src,reference);
  assert.equal(view.render.stride,record.state.render.stride);
  assert.equal(view.selected,record.state.selected);
  assert.equal(view.render.width,record.state.render.width);
  if(record.schema.endsWith('v1')){
    const zero=structuredClone(record);
    zero.state.quality.configured.interaction.maxVisible=0;
    zero.state.quality.interactionOverride={active:true,enabled:true,reason:'interaction',stride:8,maxVisible:1,renderScale:.5};
    Object.assign(zero.state.quality.effectiveConfig,{maxVisible:1,qualityOverrideActive:true,interactionActive:true,
      qualityOverrideReason:'interaction',qualityOverrideReasons:['interaction']});
    zero.state.render.maxVisible=1;zero.preview=true;zero.confirmed=false;
    assert.equal(restoredSettings(zero,src,reference).render.M,1);
  }
  if(record.schema.endsWith('v2')){
    assert.equal(view.render.budget,null);
    assert.equal(view.quality.configured.base.stride,8);
    const bad=structuredClone(record);bad.state.quality.playbackOverride.active=true;
    assert.throws(()=>restoredSettings(bad,src,reference));
    const signed=structuredClone(record);signed.state.projectionWords[3]=0x80000000;
    assert.equal(restoredSettings(signed,src,reference).projectionWords[3],0x80000000);
  }
  migratedFrames.push([name,view.selected,view.render.stride]);
  if(name==='scene1-frame4-save2.json'){
    install();
    const graph={ensure:async()=>{},draw:async({id})=>({scene:1,write:id}),publish(){}};
    const stub=mount({open:()=>({ready:Promise.resolve({source:src,reference,time:16.6,graph}),close(){}})});
    await stub.ready;await stub.session.ops.idle();
    await pick([jsonFile(record)]);await stub.session.ops.idle();
    assert.equal(stub.session.display.request.state.render.stride,1);
    assert.equal(stub.session.display.status,'restored');
    redraw();await stub.session.ops.idle();
    assert.equal(stub.session.display.request.state.render.stride,8);
    await stub.close();
  }
}
if(process.argv[5]){
  const localV1=JSON.parse(await readFile(process.argv[5]));
  const source={...localV1.state.source,invalidLight:localV1.state.source.invalidSelected,readId:1,cameraVersion:9};
  assert.equal(restoredSettings(localV1,source,reference).render.stride,32);
  assert.throws(()=>restoredSettings(localV1,{...source,modified:1},reference));
}
// Page exit can explicitly cancel an unresponsive worker. Scene replacement
// above uses the normal drain and keeps the CPU output instead.
install();
const exitApp=await boot(),priorDownloads=downloads.length;
pngWait=gate();
const interrupted=save();await until(()=>t.byName.save?.dead);await tick();
await exitApp.close({type:'pagehide'});await interrupted;
assert.equal(downloads.length,priorDownloads+1);
assert(downloads.at(-1)[0].endsWith('.json'));assert.equal(urls.size,0);
checkReleased(t);pngWait.resolve();pngWait=null;
report('exit',{jsonPreserved:true,pngCancelled:true,live:t.live});
assert.equal(migratedFrames.length,5);report('legacy',migratedFrames);
console.log(JSON.stringify(logs));

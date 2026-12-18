import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {start,route} from '../demo/js/phase35_f/entry.js';
import {saveDisplayed} from '../demo/js/phase35_f/save.js';
import {adopted} from '../demo/js/phase35_f/input.js';
import {transport,gate} from './phase35_f_model.mjs';
import {receiver} from './collect_phase35_f.mjs';
const out=process.argv[2];await mkdir(out);
const html=await readFile(new URL('../demo/4dgs_gpu_viewer.html',import.meta.url),'utf8');
assert(html.includes("import {start} from './js/phase35_f/entry.js'"));
for(const search of ['', '?adoptedProfile=adopted-b-manual-full'])assert.equal(route({search,hash:'#phase35'}),null);
const search='?adoptedProfile=adopted-b-continuous';
assert.equal(route({search,hash:''}),null);
assert.throws(()=>route({search:search+'&bad=1',hash:'#phase35'}));
assert.deepEqual(route({search,hash:'#phase35-eval'}),{timing:false,evaluation:true});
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
function install(hash,custom=transport()){
  t=custom;navigator.gpu=t.gpu;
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
  Object.assign(globalThis,{location:new URL('file:///demo/4dgs_gpu_viewer.html'+search+hash),
    window:{addEventListener(){},removeEventListener(){}},document:{getElementById:el,createElement:element,createTextNode:v=>v},
    devicePixelRatio:1,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame:cb=>{raf=cb;return 1;},cancelAnimationFrame(){},
    Worker:class{
      constructor(url){
        this.w=new NodeWorker(new URL('./phase35_f_worker.mjs',import.meta.url),{workerData:{url:url.href,bytes:source}});
        this.w.on('message',data=>this.onmessage({data}));this.w.on('error',e=>this.onerror(e));
      }
      terminate(){this.w.terminate();}
      postMessage(...args){this.w.postMessage(...args);}
    },
    fetch:async url=>{
      if(url===adopted.camera)return {ok:true,json:async()=>camera};
      assert.equal(url.protocol,'file:');assert(url.pathname.endsWith('.wgsl'));
      return {ok:true,text:async()=>readFile(url,'utf8')};
    }});
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function boot(){
  const app=await start();await app.ready;
  assert(app.session,el('info').textContent);
  await app.session.ops.idle();
  assert(app.session.display,el('info').textContent);
  return app;
}
const logs={shaderExecuted:false,canvasSimulated:true};
const seek=v=>{el('time').value=v;el('time').onchange();};
const play=()=>el('play').onclick();
const save=()=>el('continuousSave').onclick();
const redraw=()=>el('renderBtn').onclick();
const active=()=>el('wrap').children.at(-1);
install('#phase35');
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
assert.throws(()=>c.graph.copy(stop.out,stop.request.state.render,20));
seek(16.6);await c.ops.idle();
const selected=c.display;
const gate1=gate();t.hooks.map=k=>k==='save'?gate1.promise:null;
const pending=save();await tick();assert(el('continuousSave').disabled);
const before=t;
t=transport();navigator.gpu=t.gpu;
const replace=normal.replace(adopted);await tick();
assert(!before.byName.save.dead);assert(!normal.session);
gate1.resolve();await Promise.all([replace,pending]);assert.equal(before.live,0);
assert.equal(downloads.length,2);
const saved=JSON.parse(await downloads.find(([k])=>k.endsWith('.json'))[1].text());
assert.equal(saved.id,selected.request.id);
assert.equal(saved.state.selected,16.6);
const c2=normal.session;await c2.ops.idle();await tick();
assert(!c2.lost);assert.deepEqual(c2.pose.target,[2,0,0]);
const display=c2.display;
assert.throws(()=>c2.graph.copy({...display.out,texture:before.byName.native0},display.request.state.render,3));
const err=()=>{throw Error('injected');};
for(const broken of ['png','json']){
  const delivered=[];
  const parts=await saveDisplayed(display,c2.graph,4,name=>delivered.push(name),null,{[broken]:err});
  assert.equal(parts.filter(p=>p.error).length,1);
  assert.equal(delivered.length,1);assert(!delivered[0].endsWith(broken));
}
const gate2=gate();t.hooks.map=()=>gate2.promise;
const failing=saveDisplayed(display,c2.graph,6,()=>{});
t.loss.resolve({reason:'unknown',message:'test'});gate2.reject(Error('loss'));await tick();
assert(c2.lost);assert(el('continuousSave').disabled);
const lost=await failing;
assert(lost[0].error&&lost[1].name);
assert.throws(()=>c2.graph.copy(display.out,display.request.state.render,7));
logs.normal={events:before.events,bindings:before.bindings,peak:before.peak,lossDuringMap:lost,scene:saved.scene};
await normal.close();assert.equal(t.live,0);assert.equal(urls.size,0);
install('#phase35');
const restored=await boot();
el('stride').value='24';el('stride').onchange();await restored.session.ops.idle();
t=transport();navigator.gpu=t.gpu;
await restored.replace({...adopted,restore:saved.state});
assert(restored.session,el('info').textContent);
await restored.session.ops.idle();
assert.deepEqual(restored.session.display.request.state.projection,saved.state.projection);
assert.deepEqual(restored.session.display.request.state.render,saved.state.render);
assert(!t.byName.focus);await restored.close();assert.equal(t.live,0);
install('#phase35');
localStorage.setItem('phase35-continuous-quality-v1',JSON.stringify({base:{stride:5,maxVisible:50000,renderScale:2}}));
const invalid=await start();
assert(!invalid.session);assert(el('info').textContent.includes('50000'));
el('continuousPanel').children.find(e=>e.textContent==='通常品質に戻す').onclick();
for(let i=0;!invalid.session&&i<1000;i++)await new Promise(resolve=>setTimeout(resolve,2));
assert(invalid.session,el('info').textContent);await invalid.session.ops.idle();
assert(invalid.session.display);await invalid.close();assert.equal(t.live,0);
install('#phase35-eval-on');
const writer=receiver(out+'/original');
globalThis.phase35Write=writer;globalThis.phase35Detail=true;
globalThis.phase35Screen=async()=>{throw Error('screen unavailable');};
const app=await boot(),o=phase35Observation;
await o.drain();
const first=app.session.display;
assert(first.confirmed);
assert.deepEqual(app.session.pose.target,[2,0,0]);
const delayed=gate();t.hooks.map=k=>k==='save'?delayed.promise:null;
const activeSave=save();
await tick();
for(const selected of [18.89,33]){
  seek(selected);await app.session.ops.idle();await o.drain();
  assert(!app.session.lost,el('info').textContent);
}
assert.equal(app.session.display.out.slot,first.out.slot);
assert(!new Uint8Array(first.out.texture.data).some(Boolean));
delayed.resolve();await activeSave;await o.drain();
assert.equal(downloads.length,4);
assert(!el('continuousSave').disabled);
const bytes=await readFile(out+'/original/s1-r1-native.bin');
assert(bytes.some(Boolean));
assert.deepEqual(bytes,await readFile(out+'/original/s1-save1-raw.bin'));
assert.deepEqual(new Uint32Array((await readFile(out+'/original/s1-r1-values.bin')).buffer,0,4),new Uint32Array([3,1,2,0]));
logs.eval={events:t.events,snapshot:o.snapshot(),peak:t.peak};
await app.close();logs.drain=await o.drain();
assert.equal(logs.drain[0].gaps,0);assert.equal(t.live,0);
assert.equal(writer({name:'gap.bin',off:1,size:2,part:'QQ=='}),false);
assert.equal((await readFile(out+'/original/gap.bin.1.2.part')).toString(),'A');
assert.throws(()=>writer({name:'../x.bin',off:0,size:1,part:'QQ=='}));
await writeFile(out+'/planned.json',JSON.stringify({'s1-r1':{selected:16.61}}),{flag:'wx'});
console.log(JSON.stringify(logs));

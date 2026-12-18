import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {layout,decode,windowRows} from '../demo/js/phase35_f/input.js';
import {backend} from '../demo/js/phase35_f/gpu.js';
import {saveDisplayed} from '../demo/js/phase35_f/save.js';
import {observation} from '../demo/js/phase35_f/evidence.js';
import {radix} from '../demo/js/phase35_f/radix.js';
import {slots} from '../demo/js/phase35_f/pipelines.js';
import {transport,gate} from './phase35_f_model.mjs';
const logs={device:'model',shaderExecuted:false};
const load=key=>readFile(new URL('../demo/js/phase35_f/'+key+'.wgsl',import.meta.url),'utf8');
const indices=code=>[...code.matchAll(/@binding\(\s*(\d+)/g)].map(m=>Number(m[1])).sort((a,b)=>a-b);
assert.equal(radix.length,16);
for(const [n,item] of radix.entries()){
  const code=await load(item.key);
  assert.deepEqual(indices(code),item.slots.map(v=>v[0]));
  if(n<3)assert(!/40611[23]u|199u/.test(code));
  if(n===2)assert.equal(code.match(/nodeVar30 < frame\[11\].w/g).length,8);
  if(n>=3)assert(item.slots.some(([,name])=>name==='admitted'));
  if(n>=4)assert.deepEqual(item.dispatch,n%3===2?[256,1,1]:'indirect');
}
for(const key of ['prepare','project','admit','blend','convert']){
  const code=await load(({blend:'surface',convert:'output'})[key]??key);
  assert.deepEqual(indices(code),slots[key].map((_,i)=>i));
}
assert.deepEqual(indices(await load('project-detail')),[0,1,2,3,4]);
assert.deepEqual(indices(await load('focus')),[0,1,2,3,4]);
const surface=await load('surface');
assert(surface.indexOf('slot>=a[0]')<surface.indexOf('order[rank]'));
assert(surface.includes('rank=a[0]-1u-slot')&&surface.includes('a<1.0/255.0'));
logs.bindings=radix.length;
function data(n,rest=0){
  const bytes=new Uint8Array(128+n*(20+rest)*4);
  new Uint32Array(bytes.buffer).set([0x344c5053,2,n,0,0,0x01010101,3,4,4,3,3,rest,1,1,1]);
  const words=new Float32Array(bytes.buffer,128);
  for(let i=0;i<n;i+=8){
    const p=i*(20+rest);
    words.set([i,0,0,1,0,0,0,1,0,0,0,-1,-1,-1,.1,.2,.3],p);
    if(rest)words[p+17]=NaN;
    words.set([0,16.6,0],p+17+rest);
  }
  return bytes;
}
async function read(bytes,step=853,fail=false){
  const windows=[];let rows=0;
  async function* stream(){
    for(let i=0;i<bytes.length;i+=step)yield bytes.subarray(i,i+step);
    if(fail)throw Error('cut');
  }
  const block=new ArrayBuffer(windowRows*96);
  const source=await decode(stream(),{header(){},acquire:()=>block,send({first,buffer,count}){
    assert.equal(first,rows);rows+=count;windows.push(count);
    const w=new Uint32Array(buffer),f=new Float32Array(buffer);
    for(let j=0;j<count;j++){
      assert.equal(w[j*24+20],8*(first+j));
      if(w[j*24+22]){
        assert.equal(f[j*24],8*(first+j));
        assert.equal(f[j*24+12],Math.fround(Math.exp(-1)));
      }
    }
  }});
  assert.equal(rows,Math.ceil(source.rows/8));
  return {...source,windows};
}
for(const n of [0,1,7,8,9,windowRows*8-1,windowRows*8,windowRows*8+1]){
  const r=await read(data(n),n<10?1:1048573);
  assert.equal(r.rows,n);assert.equal(r.windows.length,Math.ceil(n/(windowRows*8)));
  assert.equal(r.partial,false);
}
const broken=data(17,45);
new Float32Array(broken.buffer,128+8*260)[13]=NaN;
const part=await read(broken.subarray(0,-3),1,true);
assert.equal(part.invalidSelected,1);assert.equal(part.rows,16);assert.equal(part.tail,257);assert(part.partial);
assert.equal((await read(broken)).invalidSelected,1);
assert((await read(new Uint8Array([...data(1),1]))).partial);
await assert.rejects(read(data(3).slice(0,140)));
assert.throws(()=>layout(new Uint8Array(128)));
for(const [column,bad] of [[3,1e30],[11,50],[11,1000],[3,0],[0,Infinity]]){
  const test=data(1);
  new Float32Array(test.buffer,128)[column]=bad;
  assert.equal((await read(test,3)).invalidSelected,1);
}
logs.partial=part;
function create(t,observer){
  const errors=[];
  const g=backend({device:t.device,canvases:t.canvases,format:'rgba8unorm',scene:1,observer,onError:e=>errors.push(String(e)),load});
  return {g,errors};
}
const w=64,h=36;
const state={projection:[1,w,h,0,1,1,1,0,32,32,31.5,17.5,0,-1,0,0,0,0,-1,0,1,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
  effective:0,render:{width:w,height:h,stride:8,maxVisible:30000}};
function request(id,K,cap=30000,time=0){
  return {id,state:{...state,effective:time,source:{rows:8*K},render:{...state.render,K,maxVisible:cap}}};
}
const N=30001,buffer=new ArrayBuffer(N*96);
function depth(i){return i<2050?5:i>29995?2:1+i%3;}
for(let i=0;i<N;i++){
  const f=new Float32Array(buffer,i*96,24);
  f.set([depth(i),0,0,0,1,0,0,0,1,0,0,0,.001,.001,.001,1,0,.1,0,0,0,.001]);
  const row=new Uint32Array(buffer,i*96,24);row[20]=i*8;row[22]=1;
}
async function setup(g,n){
  await g.initialize({N:n*8});
  if(n){
    assert.throws(()=>g.upload({first:1,count:n,buffer}));
    await g.upload({first:0,count:n,buffer});
  }
  await g.finish({rows:n*8});
}
const t=transport(),{g}=create(t);await setup(g,N);
const words=name=>new Uint32Array(t.byName[name].data);
let id=0;logs.counts=[];
const focus=gate();
for(const k of [30001,1,0,255,256,257,1023,1024,1025,2047,2048,2049,29999,30000,30001]){
  const cap=id?30000:1000;
  const req=request(++id,k,cap);
  const out=await g.draw(req,focus.resolve);g.publish(out);
  if(id===1)assert.equal(await focus.promise,2); // Keep the initial keys live for this selection case.
  const order=Array.from({length:Math.min(k,cap)},(_,i)=>i).sort((a,b)=>depth(a)-depth(b)||a-b);
  assert.equal(words('admitted')[0],order.length);assert.equal(words('radix_compactCount')[0],k);
  assert.deepEqual([...words('values').slice(0,order.length)],order);
  assert.deepEqual([...words('args')],[6144,Math.ceil(order.length/1024),0,0,0]);
  logs.counts.push({K:k,A:order.length,draw:words('args')[1],groups:words('radix_sortIndirectArgs')[0]});
}
logs.focus=await focus.promise;assert.equal(logs.focus,2);
assert.equal(t.events.filter(x=>x==='countDepth').length,4);
assert.equal(t.events.filter(x=>x==='prepare').length,1);
const raw=await g.draw(request(++id,1));
g.publish(raw);
const data1=await g.copy(raw,{width:63,height:35},1);
assert.equal(data1.byteLength,63*35*4);
const last=gate(),result=saveDisplayed({request:request(raw.id,1),out:raw},g,9,()=>{},null,
  {png:async pixels=>{last.resolve();await tick();return pixels;}});
function tick(){return new Promise(resolve=>setImmediate(resolve));}
await last.promise;t.loss.resolve({reason:'unknown',message:'after cpu copy'});
await tick();assert((await result).every(x=>x.name));
assert.throws(()=>g.draw(request(100,1)));await g.close();assert.equal(t.live,0);
for(const failure of ['limit','pipeline','submit','empty','lag']){
  const t=transport(),lag=gate(),got=[];
  const obs=failure==='lag'?observation({scene:1,send:async e=>{got.push(e);return true;}}):null;
  if(failure==='limit')t.device.limits.maxBufferSize=1024;
  if(failure==='pipeline')t.device.createRenderPipelineAsync=async()=>{throw Error('compile rejected');};
  const {g}=create(t,obs);
  if(failure==='limit'||failure==='pipeline')await assert.rejects(setup(g,1),failure==='limit'?/required.*available/:/compile rejected/);
  else{
    await setup(g,failure==='empty'?0:1);
    if(failure==='submit'){
      t.device.queue.submit=()=>{throw Error('injected submit');};
      await assert.rejects(g.draw(request(1,1)),/injected submit/);
    }else if(failure==='empty'){
      const blank=gate();g.publish(await g.draw(request(1,0),blank.resolve));assert.equal(await blank.promise,null);
      assert.equal(new Uint32Array(t.byName.args.data)[1],0);
    }else{
      t.hooks.map=()=>lag.promise;
      for(let i=1;i<=3;i++)g.publish(await g.draw(request(i,1)));
      assert(!t.byName.trace);
      lag.resolve();await obs.drain();
      const events=got.filter(e=>e.name.endsWith('.json')).flatMap(e=>JSON.parse(Buffer.from(e.part,'base64')).events);
      assert(events.some(e=>e.kind==='missing'&&e.data.id===3));
      assert(got.some(e=>e.name==='s1-r1-work.bin')&&got.some(e=>e.name==='s1-r2-work.bin'));
    }
  }
  await g.close();assert.equal(t.live,0);
  logs[failure]={peak:t.peak,live:t.live};
}
console.log(JSON.stringify(logs));

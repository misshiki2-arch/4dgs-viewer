import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {layout,decode,windowRows} from '../demo/js/phase35_f/input.js';
import {backend,openDevice} from '../demo/js/phase35_f/gpu.js';
import {saveDisplayed} from '../demo/js/phase35_f/save.js';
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
  if(n>=3){
    assert(!code.includes('30000u'));
    if(n%3===2){
      assert.deepEqual(item.slots,[[0,'radix_sortIndirectArgs'],[2,'radix_sortBlockHistograms'],[3,'radix_sortDigitTotals']]);
      assert(code.includes('var<uniform> sortShape : vec4u;')&&code.includes('let nodeConst0 = sortShape.x;'));
      assert(code.includes('i < nodeConst0; i += 256u')&&code.includes('workgroupId.x * nodeConst0'));
    }else{
      const slot=n===3?1:0;
      assert(item.slots.some(([i,name])=>i===slot&&name==='admitted'));
      assert(code.includes('min( nodeUniform'+slot+'.value[ 0u ], nodeUniform'+slot+'.value[ 1u ] )'));
    }
  }
  if(n>=4)assert.deepEqual(item.dispatch,n%3===2?[256,1,1]:'indirect');
}
for(const key of ['prepare','project','admit','blend','convert']){
  const code=await load(({blend:'surface',convert:'output'})[key]??key);
  if(key==='prepare')assert.deepEqual(slots.prepare,['mother','derived','window']);
  assert.deepEqual(indices(code),slots[key].map((_,i)=>i));
}
assert.deepEqual(indices(await load('project')),[0,1,2,3,4]);
assert.deepEqual(indices(await load('focus')),[0,1,2,3,4]);
const surface=await load('surface');
assert(surface.indexOf('slot>=a[0]')<surface.indexOf('order[rank]'));
assert(surface.includes('rank=a[0]-1u-slot')&&surface.includes('a<1.0/255.0'));
const project=await load('project');
assert.equal(project.match(/struct Splat .*/)[0],surface.match(/struct Splat .*/)[0]);
assert(project.includes('r.xz|(r.yw<<vec2u(16u))')&&surface.includes('r>>vec2u(16u)'));
assert(surface.includes('@interpolate(flat) rect:vec2u'));
assert(project.includes('let row=i*f.ids.x')&&project.includes('3u*local')&&project.includes('local=row-first'));
assert((await load('output')).includes('vec2f(frame[14].xy)'));
logs.bindings=radix.length;
function data(n,rest=0){
  const bytes=new Uint8Array(128+n*(20+rest)*4);
  new Uint32Array(bytes.buffer).set([0x344c5053,2,n,0,0,0x01010101,3,4,4,3,3,rest,1,1,1]);
  const words=new Float32Array(bytes.buffer,128);
  for(let i=0;i<n;i++){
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
      assert.equal(w[j*24+20],first+j);
      if(w[j*24+22]){
        assert.equal(f[j*24],first+j);
        assert.equal(f[j*24+12],Math.fround(Math.exp(-1)));
      }
    }
  }});
  assert.equal(rows,source.rows);
  return {...source,windows};
}
for(const n of [0,1,7,8,9,windowRows-1,windowRows,windowRows+1]){
  const r=await read(data(n),n<10?1:1048573);
  assert.equal(r.rows,n);assert.equal(r.windows.length,Math.ceil(n/(windowRows)));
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
function create(t){
  const errors=[];
  const g=backend({device:t.device,canvases:t.canvases,format:'rgba8unorm',scene:1,onError:e=>errors.push(String(e)),load});
  return {g,errors};
}
const w=64,h=36;
const state={pose:{position:[0,0,0]},projection:[1,w,h,0,1,1,1,0,32,32,31.5,17.5,0,-1,0,0,0,0,-1,0,1,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
  effective:0,render:{width:w,height:h,stride:8,maxVisible:30000}};
function request(id,K,cap=30000,time=0){
  return {id,state:{...state,effective:time,source:{rows:K,readId:1,scene:1},render:{...state.render,stride:1,K,maxVisible:Math.min(K,cap)}}};
}
const N=30001,buffer=new ArrayBuffer(N*96);
function depth(i){return i<2050?5:i>29995?2:1+i%3;}
for(let i=0;i<N;i++){
  const f=new Float32Array(buffer,i*96,24);
  f.set([depth(i),0,0,0,1,0,0,0,1,0,0,0,.001,.001,.001,1,0,.1,0,0,0,.001]);
  const row=new Uint32Array(buffer,i*96,24);row[20]=i;row[22]=1;
}
async function setup(g,n){
  await g.initialize({N:n});
  if(n){
    assert.throws(()=>g.upload({first:1,count:n,buffer}));
    await g.upload({first:0,count:n,buffer});
  }
  await (await g.finish({rows:n,readId:1,geometry:{formula:'cuda-conditional-4d-v1'}})).terminal;
  await g.ensure(request(0,n,n).state.render);
}


let id=0;logs.counts=[];

for(const k of [30001,1,0,255,256,257,1023,1024,1025,2047,2048,2049,29999,30000,30001]){
  const t=transport(),{g}=create(t);await setup(g,k);
  const words=name=>new Uint32Array(t.byName[name].data),focus=gate();
  const cap=id?30001:1000;
  const req=request(++id,k,cap);
  const out=await g.draw(req,focus.resolve);g.publish(out);
  const depthAtFocus=await focus.promise;
  if(id===1)assert.equal(depthAtFocus,2); // Keep the initial keys live for this selection case.
  const order=Array.from({length:Math.min(k,cap)},(_,i)=>i).sort((a,b)=>depth(a)-depth(b)||a-b);
  assert.equal(words('admitted')[0],order.length);assert.equal(words('radix_compactCount')[0],k);
  assert.deepEqual([...words('values').slice(0,order.length)],order);
  assert.deepEqual([...words('args')],[6144,Math.ceil(order.length/1024),0,0,0]);
  logs.counts.push({K:k,A:order.length,draw:words('args')[1],groups:words('radix_sortIndirectArgs')[0]});
  assert.equal(t.events.filter(x=>x==='countDepth').length,k?4:0);
  assert.equal(t.events.filter(x=>x==='prepare').length,k?1:0);
  await g.close();assert.equal(t.live,0);
}
const t=transport(),{g}=create(t);await setup(g,1);
const cropped=request(++id,1);
cropped.state.render.width=63;cropped.state.render.height=35;
assert.throws(()=>g.draw({...cropped,state:{...cropped.state,source:{...cropped.state.source,scene:2}}}),/outside/);
const raw=await g.draw(cropped);
g.publish(raw);
assert.throws(()=>g.copy(raw,{width:64,height:36}));
const data1=await g.copy(raw,{width:63,height:35});
assert.equal(data1.byteLength,63*35*4);
const last=gate(),result=saveDisplayed({request:cropped,out:raw},g,9,()=>{},
  {png:async pixels=>{last.resolve();await tick();return pixels;}});
function tick(){return new Promise(resolve=>setImmediate(resolve));}
await last.promise;t.loss.resolve({reason:'unknown',message:'after cpu copy'});
await tick();assert((await result).every(x=>x.name));
assert.throws(()=>g.draw(request(100,1)));await g.close();assert.equal(t.live,0);
for(const failure of ['limit','pipeline','submit','empty','scope','uncaptured']){
  const t=transport();
  if(failure==='limit'){
    t.hooks.deviceLimits={maxBufferSize:1024};
    await assert.rejects(openDevice(await t.gpu.requestAdapter(),1),/device maxBufferSize/);
    assert(t.hooks.destroyed);
    const limited=await openDevice(await transport().gpu.requestAdapter(),3248901);
    assert.equal(limited.limits.maxStorageBufferBindingSize,2**27);
    limited.destroy();
    continue;
  }
  if(failure==='pipeline')t.device.createRenderPipelineAsync=async()=>{throw Error('compile rejected');};
  const {g,errors}=create(t);
  if(failure==='pipeline')await assert.rejects(setup(g,1),/compile rejected/);
  else{
    await setup(g,failure==='empty'?0:1);
    if(failure==='submit'){
      t.device.queue.submit=()=>{throw Error('injected submit');};
      await assert.rejects(g.draw(request(1,1)),/injected submit/);
    }else if(failure==='empty'){
      const blank=gate();g.publish(await g.draw(request(1,0),blank.resolve));assert.equal(await blank.promise,null);
      assert.equal(new Uint32Array(t.byName.args.data)[1],0);
    }else if(failure==='scope'){
      t.hooks.scope=kind=>kind==='validation'?{message:'scope fault'}:null;
      await assert.rejects(g.draw(request(1,1)),/scope fault/);
    }else{
      const hold=gate();t.hooks.terminal=()=>hold.promise;
      const inFlight=g.draw(request(1,1));
      t.hooks.uncaptured({error:{message:'uncaptured fault'}});
      hold.resolve();
      await assert.rejects(inFlight,/uncaptured fault/);
      assert.throws(()=>g.draw(request(2,1)),/uncaptured fault/);
      assert.deepEqual(errors,['Error: uncaptured fault']);
    }
  }
  await g.close();assert.equal(t.live,0);
  logs[failure]={peak:t.peak,live:t.live};
}
console.log(JSON.stringify(logs));

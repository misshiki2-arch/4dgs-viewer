// CPU only. Actual B upload/coefficients, then injected depth keys for sort in isolation.
import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {open,readFile,writeFile} from 'node:fs/promises';
import {transport} from './phase35_f_model.mjs';
import {backend,openDevice,sizes,frameWords} from '../demo/js/phase35_f/gpu.js';
import {sceneSpec,decode,windowRows} from '../demo/js/phase35_f/input.js';
import {cameraInput,snapshot} from '../demo/js/phase35_f/camera.js';
import {qualitySettings} from '../demo/js/phase35_f/quality.js';

const [path,camera,out]=process.argv.slice(2);
const N=3248901,t=transport();
t.hooks.adapterLimits={maxStorageBufferBindingSize:2147483644,maxBufferSize:2147483648};
const d=await openDevice(await t.gpu.requestAdapter(),N);
assert.deepEqual(t.hooks.requested.requiredLimits,{maxBufferSize:311894496,maxStorageBufferBindingSize:311894496});
const graph=backend({device:d,format:'rgba8unorm',canvases:t.canvases,scene:1,onError:assert.fail,
  load:k=>readFile(new URL('../demo/js/phase35_f/'+k+'.wgsl',import.meta.url),'utf8')});
const plan=sizes(N),steady=Object.values(plan).reduce((x,y)=>x+y)+1280*720*16;
assert.equal(steady,705157680);
const windows=[],bank=new ArrayBuffer(windowRows*96);
const file=await open(out+'/full-packed.bin','wx');
let total=0;
const meta=await decode(createReadStream(path,{highWaterMark:1048573}),{
  header:h=>graph.initialize(sceneSpec(h)),acquire:()=>bank,
  async send(win){
    const {first,count,buffer}=win;
    assert.equal(first,total);
    const u=new Uint32Array(buffer);
    for(let j=0;j<count;j++)assert.equal(u[24*j+20],first+j);
    await file.writeFile(new Uint8Array(buffer,0,count*96));
    await graph.upload(win);total+=count;windows.push([first,count]);
  }
});
await file.close();
assert.equal(total,N);assert.equal(meta.N,N);assert.equal(meta.rows,N);
assert(!meta.partial);assert.equal(windows.length,100);assert.equal(windows.at(-1)[1],4869);
const source={...sceneSpec(meta),readId:1,scene:1};
await (await graph.finish(source)).terminal;
const view=cameraInput(JSON.parse(await readFile(camera)));
const configured=qualitySettings({base:{stride:1,maxVisible:null,renderScale:1}});
const state=snapshot(source,view,16.6,configured,false,false);
assert.deepEqual([...frameWords(state).slice(44,52)],[1280,720,N,N,1,N,80,45]);
assert.deepEqual(state.projection.slice(10,12),[639.5,359.5]);
const writes=t.events.filter(e=>e[0]==='write'&&e[1]==='mother');
assert.deepEqual(writes.map(e=>[e[3]/96,e[2]/96]),windows);
assert.equal(t.events.filter(e=>e==='prepare').length,100);
await writeFile(out+'/full-coeff.bin',new Uint8Array(t.byName.derived.data),{flag:'wx'});
await writeFile(out+'/full-state.json',JSON.stringify({state,windows}),{flag:'wx'});

// Synthetic depth keys replace only projection and pixel overdraw.
const groupCounts=[];
let expected,seq=0,holes=false;
t.hooks.sortInput=(raw,K,cap)=>{
  const ref=[];
  for(let i=0;i<K;i++){
    const bits=[0x3f8000ff,0x400000ff,0x3f80ff00,0x40ff00ff,0x3effffff];
    raw[i]=holes&&i%11===0?0xffffffff:bits[i%bits.length];
    if(raw[i]!==0xffffffff)ref.push(i);
  }
  expected=ref.slice(0,cap).sort((i,j)=>raw[i]-raw[j]||i-j);
};
t.hooks.sorted=(order,A)=>{
  assert.equal(A,expected.length);
  for(let i=0;i<A;i++)if(order[i]!==expected[i])assert.fail('wrong rank '+i);
};
for(const [s,budget] of [[8,30000],[3,1],[6,30001],[2,524289],[256,N],[9999,null],[1,null],[1,null],[8,30000]]){
  holes=seq===7;
  const sample=snapshot(source,view,16.6,qualitySettings({base:{stride:s,maxVisible:budget,renderScale:s===8?.5:1}}),false,false);
  const k=Math.ceil(N/s);
  assert.equal(sample.render.K,k);
  assert.equal(sample.render.M,Math.min(k,budget??k));
  if(s===3)assert.deepEqual([s*10922,s*10923,s*(k-1)],[32766,32769,3248898]);
  await graph.ensure(sample.render);
  if(!seq)assert.equal(t.live,493155808);
  const start=t.events.length;
  const output=await graph.draw({id:++seq,state:sample});
  graph.publish(output);
  const u=name=>new Uint32Array(t.byName[name].data);
  const A=expected.length,G=Math.max(1,Math.ceil(A/2048));
  assert.deepEqual([...u('admitted')],[A,t.byName.keys.size/4]);
  assert.deepEqual([...u('radix_sortIndirectArgs')],[G,1,1,0]);
  assert.deepEqual([...u('args')],[6144,Math.ceil(A/1024),0,0,0]);
  assert.equal(u('radix_compactCount')[0],holes?k-Math.ceil(k/11):k);
  assert.deepEqual(t.events.slice(start).filter(x=>typeof x==='string'),[
    ...(k?['project','fixed0','fixed1','fixed2']:[]),'admit',
    ...Array.from({length:13},(_,i)=>'fixed'+(i+3)),'blend','convert','present']);
  const updated=t.events.slice(start).filter(e=>e[0]==='write').map(e=>e[1]);
  assert.deepEqual(updated,[1,3,4,7].includes(seq)?['frame','admitted']:['frame']);
  groupCounts.push({s,budget,K:k,A,G,scanIterations:Math.ceil(G/256)});
}
assert.equal(t.events.filter(e=>e[0]==='map').length,0);
assert.equal(t.events.filter(e=>e[0]==='write'&&e[1]==='mother').length,100);
assert.equal(t.live,steady);

// Reuse this B read for one genuine CPU projection across upload boundaries.
// Record the prefix and rank separately from the synthetic stress shapes.
delete t.hooks.sortInput;
const probe=snapshot(source,view,16.6,qualitySettings({base:{stride:3,maxVisible:30001,renderScale:1}}),false,false);
await graph.ensure(probe.render);
graph.publish(await graph.draw({id:++seq,state:probe}));
const u=name=>new Uint32Array(t.byName[name].data);
const visible=u('radix_compactCount')[0],count=u('admitted')[0];
assert.equal(count,Math.min(visible,30001));
const sourceRows=u('values').slice(0,count).map(j=>3*j);
assert(Array.from(sourceRows).every(r=>r<N&&r%3===0));
await writeFile(out+'/stride3-order.bin',sourceRows,{flag:'wx'});
assert.equal(t.events.filter(e=>e[0]==='write'&&e[1]==='mother').length,100);
await graph.close();
assert.equal(t.live,0);
console.log(JSON.stringify({N,bytes:source.bytes,total,invalid:meta.invalidSelected,windows:windows.length,
  last:windows.at(-1),plan,steady,peak:t.peak,groupCounts,live:t.live,
  shaderExecuted:false,syntheticStressKeys:true,modelStride3:{visible,count},fullImageRendered:false}));

// Isolate dispatch, binding and capacity contracts with analytic small scenes.
// Deliberately uses the actual frame encoder; command execution is CPU modeled.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {cpuDevice} from './phase35_cpu_transport.mjs';
import {context,root,load} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
transport();
const {allocation,MAX_ROWS,UPLOAD_WINDOW,BUDGET,packBank}=await load(root+'/phase35_scene.js');
const {createFrameGraph}=await load(root+'/phase35_frame.js');
const max=allocation(MAX_ROWS);
assert.equal(max.bankRows,406113);assert.equal(max.pairs,3450000);
assert.ok(max.saveOverlap+UPLOAD_WINDOW<BUDGET);assert.throws(()=>allocation(MAX_ROWS+1));
const cases=[];
async function model(name,rows,cap,width,height,time,expected,inspect){
  const {gpu,events,resources}=cpuDevice(context);
  const plan=allocation(Math.max(0,(rows.length-1)*8+1));
  const buffers=Object.fromEntries(Object.entries(plan.sizes).map(([key,size])=>[key,gpu.createBuffer({label:'phase35-'+key,size})]));
  // Arrange actual packed bank slots, with unused source rows between them.
  const n=rows.length?8*(rows.length-1)+1:0;
  const raw={N:n};
  for(const [field,size] of Object.entries({xyz:3,opacity:1,rotation:4,rotation_r:4,scale_xyz:3,scale_t:1,f_dc:3,t:1}))
    raw[field]=new Float32Array(n*size);
  rows.forEach((r,i)=>{
    const at=i*8;
    raw.xyz.set(r.point,at*3);raw.opacity[at]=r.logit??0;
    raw.rotation.set(r.rotation??[1,0,0,0],at*4);raw.rotation_r.set([1,0,0,0],at*4);
    raw.scale_xyz.set(r.scale??[1,1,1],at*3);raw.scale_t[at]=r.scaleT??1;
    raw.f_dc.set(r.dc??[0,0,0],at*3);raw.t[at]=r.t??0;
  });
  packBank(raw,0,rows.length,buffers.bank.data);
  for(let i=0;i<rows.length;i++)assert.equal(new Uint32Array(buffers.bank.data)[24*i+20],8*i);
  const tex=gpu.createTexture({size:[640,360,2]}),encode=createFrameGraph(gpu,buffers,tex,256),cmd=gpu.createCommandEncoder();
  const projection=[1,width,height,0,1,1,1,0,16,16,width/2,height/2,...[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
    1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  encode(cmd,{camera:{projectionValues:projection},selection:{stride:8,candidateCount:rows.length,visibleLimit:cap},
    config:{scalingModifier:1,sigmaScale:1},time:{effective:time},output:{width,height}},[1,1,1,0]);
  gpu.queue.submit([cmd.finish()]);
  const state=new Uint32Array(buffers.state.data),depth=new Uint32Array(buffers.depth0.data);
  const accepted=Array.from({length:state[7]},(_,i)=>depth[2*i+1]);
  assert.deepEqual(accepted,expected);
  assert.equal(state[0],1);assert.equal(state[10],rows.length);assert.equal(state[8],state[12]);
  assert.equal(state[9],Math.ceil(width/80));
  const pixel=(x,y)=>Array.from(tex.layers[0].slice((y*640+x)*4,(y*640+x+1)*4));
  inspect?.(pixel,state);
  assert.ok(events.filter(e=>e[0]==='indirect').every(e=>e[2]<=Math.ceil(plan.pairs/256)||e[1]==='compose'));
  cases.push({name,K:rows.length,V:state[6],A:state[7],R:state[8],bands:state[9]});
  for(const resource of resources)resource.destroy();
}
const center={point:[0,0,2]};
await model('empty',[],0,81,33,0,[],(pixel,s)=>{assert.equal(s[8],0);assert.deepEqual(pixel(80,32),[0,0,0,0]);});
await model('temporal rejection',[{...center,t:8}],1,81,33,0,[]);
const rows=Array.from({length:259},(_,i)=>({point:[0,0,2+(i%5)*2**-21],t:i%7===0?20:0}));
const survivors=rows.map((r,i)=>[r,i]).filter(([r])=>r.t===0);
for(const cap of [survivors.length-1,survivors.length,survivors.length+1]){
  const expected=survivors.slice(0,cap).sort(([a,i],[b,j])=>a.point[2]-b.point[2]||i-j).map(([,i])=>i);
  await model('259 slots, cap '+cap,rows,cap,81,33,0,expected);
}
const dc=channel=>[0,1,2].map(k=>k===channel?1.77245385:-1.77245385);
await model('equal depth, threshold crossing then excluded blue',[
  {...center,dc:dc(0),logit:30},{...center,dc:dc(1),logit:30},{...center,dc:dc(2),logit:30}
],3,80,32,0,[0,1,2],pixel=>{
  assert.deepEqual(pixel(40,16),[252,0,0,252]);
});
await model('whole image and partial last tile',[{...center,scale:[50,50,1]}],1,81,33,0,[0],(pixel,s)=>{
  assert.equal(s[8],18);assert.ok(pixel(80,32)[3]>0);
});
await model('finite positive f32 maximum',[{point:[0,0,3.4028234663852886e38]},center],2,81,33,0,[1,0]);
const h=Math.SQRT1_2;
await model('4D conditional X/T rotation and time shift',[{point:[0,0,4],scale:[1,1,1],scaleT:3,
  rotation:[h,0,0,h]}],1,80,32,1,[0],(pixel)=>{
  // A 45 degree X/T rotation yields covXX=covTT=5, covXT=4,
  // mean X=4/5, conditional varX=9/5. Projected X has derivatives 4
  // with respect to X and -0.8 with respect to Z (unit depth variance).
  for(const x of [36,40,43,48]){
    const weight=Math.exp(-.5/5)*Math.exp(-.5*(x-43.2)**2/(16*1.8+.8**2+.3));
    assert.equal(pixel(x,16)[3],Math.round(255*.5*weight));
  }
});
await writeFile(process.argv[2],JSON.stringify({status:'pass',cases,maximum:max,budget:BUDGET,uploadWindow:UPLOAD_WINDOW,
  shaderExecuted:false},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(cases));

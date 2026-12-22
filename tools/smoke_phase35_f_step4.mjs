// Offline numerical and encoder examples. Only the selected legacy rows are actual learned SH.
import assert from 'node:assert/strict';
import {open,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {transport,spatial,light,gate} from './phase35_f_model.mjs';
import {placement,backend} from '../demo/js/phase35_f/gpu.js';
import {specialize} from '../demo/js/phase35_f/pipelines.js';
import {layout,decode,windowSize,sceneSpec} from '../demo/js/phase35_f/input.js';
import {initial,fit} from '../demo/js/phase35_f/display.js';
import {snapshot,move} from '../demo/js/phase35_f/camera.js';
import {qualitySettings} from '../demo/js/phase35_f/quality.js';
const load=k=>readFile(new URL('../demo/js/phase35_f/'+k+'.wgsl',import.meta.url),'utf8');
const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<=tol,JSON.stringify({a,b}));
const lens={width:65,height:37,cx:32.5,cy:18.5,fx:32,fy:32};
const pose={lens,position:[0,0,0],forward:[1,0,0],target:[4,0,0],axis:[0,0,1],
  screenUp:[0,0,1],view:[[0,-1,0,0],[0,0,-1,0],[1,0,0,0],[0,0,0,1]]};
const pan=move(pose,'pan',1,2,74,130,lens);
near(pan.position[1],.0625);near(pan.position[2],.125);
assert.deepEqual(fit([16,9],[1,1]),[1,1]);
const C=.28209479177387814;
async function packed(bytes,profile={}){
  let win;
  async function* chunks(){yield bytes.subarray(0,49);yield bytes.subarray(49);}
  const meta=await decode(chunks(),{profile,header:()=>{},acquire:m=>new ArrayBuffer(windowSize(m)),send:w=>{win=w;}});
  return {win,source:{...sceneSpec(meta),scene:1,readId:1}};
}
function sample(n,{T=1,R=4,F=141,d=3,e=2}={}){
  const words=14+R+F+2*T;
  const bytes=new Uint8Array(128+n*words*4);
  new Uint32Array(bytes.buffer).set([0x344c5053,2,n,d,e,0x01010000+Number(!!R),3,4,R,3,3,F,1,T,T]);
  const row=i=>new Float32Array(bytes.buffer,128+i*words*4,words);
  for(let i=0;i<n;i++){
    const a=row(i);a[0]=4;a[3]=1;if(R)a[7]=1;a.set([.1,.1,.1],7+R);
    if(T)a.set([0,1],14+R+F);
  }
  return {bytes,row};
}
const base=sample(62);
for(let i=0;i<62;i++)if(i!==3&&i!==6)base.row(i)[3]=0;
base.row(6)[0]=2;
base.row(3)[17+15*3]=1/(4*C);
base.row(3)[17+31*3+1]=1/(4*C);
base.row(6)[17+46*3]=.5;
const temporal=await packed(base.bytes);
assert.equal(temporal.source.stats.valid,2);
assert.throws(()=>layout(sample(1,{F:93}).bytes.subarray(0,128)),/不足/);
const sparse=sample(1);sparse.row(0)[17+23*3]=NaN;
const short=await packed(sparse.bytes);
assert.equal(short.source.stats.colorShort,1);
assert.equal(new Uint32Array(short.win.buffer)[23],24);
const tiny={maxComputeWorkgroupsPerDimension:65535,maxStorageBufferBindingSize:2820,maxBufferSize:2**28};
const limits={...tiny,maxStorageBufferBindingSize:2**27};
assert.equal(placement(limits,{N:3248901}).rows,1398101);
assert.equal(placement(limits,{N:3231588,L:48}).rows,237974);
assert.equal(placement(tiny,temporal.source).rows,5);
assert.equal(placement(tiny,temporal.source).split,true);
const project=await load('project'),color=await load('color'),surface=await load('surface');
const codes=[];
for(const split of [false,true])for(const multi of [false,true])for(const L of [1,9,48]){
  const opts={L,split,multi,shape:'js',colorKind:L===9?'gpu':'cpu'};
  const code=specialize('project',project,opts,color);
  const vert=specialize('surface',surface,opts);
  assert.equal(code.includes('binding(6)'),multi);
  assert.equal(code.includes('binding(5)'),L>1);
  assert.equal(code.includes('arrayLength(&projected)'),split);
  assert.equal(vert.includes('binding(4)'),split);
  assert.equal(code.includes('const SHAPE=1u'),true);
  assert.equal(code.includes('const CPU_COLOR=true'),L!==9);
  assert(code.includes('id.x>=stop-begin')&&code.includes('shift.x-1.3')&&code.includes('coupling.w+f.values.w'));
  if(L>1)assert(code.includes('local*REST+16u*n+i-1u')&&code.includes('const REST='+(L-1)+'u'));
  if(split)assert(code.includes('arrayLength(&projected)+4u*i')&&vert.includes('arrayLength(&splats)+4u*order[rank]'));
  codes.push({split,multi,L,sha256:createHash('sha256').update(code).update(vert).digest('hex')});
}
console.log(JSON.stringify({codes,shaderExecuted:false}));
async function graphFor({source,win},limited=false){
  const t=transport();if(limited)Object.assign(t.device.limits,tiny);
  const afterUpload=gate();
  const g=backend({device:t.device,canvases:t.canvases,format:'rgba8unorm',scene:1,onError:assert.fail,
    load:async key=>{if(key==='project')await afterUpload.promise;return load(key);}});
  await g.initialize(source);await g.upload(win);
  assert.equal(t.hooks.shape,undefined);
  afterUpload.resolve();await (await g.finish(source)).terminal;
  assert.equal(t.hooks.prepareShape,t.hooks.shape);
  let id=0;
  async function show(stride,maxVisible,patch={},time=0,view=pose){
    const config=qualitySettings({base:{stride,maxVisible,renderScale:1}});
    const options={...initial(source,view.lens),mode:'fixed',...patch};
    const state=snapshot(source,view,time,config,false,false,null,options);
    await g.ensure(state.render);const result=await g.draw({state,id:++id});g.publish(result);
    const b=t.byName,A=new Uint32Array(b.admitted.data)[0];
    const order=[...new Uint32Array(b.values.data).slice(0,A)].map(x=>stride*x);
    const image=new Uint8Array(result.texture.data);
    const payload=new Float32Array((limited?b.rawKeys:b.projected).data);
    const sample=j=>{const start=limited?b.projected.size/32+4*j:12*j+8;
      return [...payload.slice(start,start+4)];};
    return {order,rgba:[...image.slice(4*(18*65+32),4*(18*65+33))],sample,state};
  }
  return {t,show,close:async()=>{await g.close();assert.equal(t.live,0);}};
}
const runs=[];
for(const limited of [true,false]){
  const {t,show,close}=await graphFor(temporal,limited);
  const full=await show(1,null);
  assert.deepEqual(full.order,[6,3]);
  assert.equal(t.byName.projected.size,62*(limited?32:48));
  assert.deepEqual((await show(3,1)).order,[3]);
  const all=await show(3,null);
  assert.deepEqual(all.order,[6,3]);
  assert.equal(all.sample(2)[3],2);
  assert.equal(all.sample(1)[3],4);
  const phase=[];
  for(const [time,red,green] of [[0,.75,.75],[.25,.5,.25],[.5,.25,.75]]){
    const p=(await show(3,null,{period:1},time)).sample(1);
    near(p[0],red);near(p[1],green);near(p[2],.5);phase.push(p);
  }
  const low=await show(3,null,{d:1});
  assert.deepEqual(low.state.render.sh,[1,0]);near(low.sample(1)[0],.5);
  const back=await show(3,null,{d:3});
  near(back.sample(1)[0],.75);
  assert.equal(t.events.filter(x=>x==='prepare').length,limited?13:1);
  assert.equal(t.events.filter(x=>x==='fixed0').length,8);
  await close();runs.push({limited,phase,order:all.order,rgba:all.rgba});
}
assert.deepEqual(runs[0].rgba,runs[1].rgba);
console.log(JSON.stringify({syntheticTime:runs}));
const reds=[];
for(const reverse of [false,true]){
  const st=sample(2,{R:0,T:0,F:0,d:0,e:0});
  for(let i=0;i<2;i++){
    const a=st.row(i);a[0]=reverse?3-i:2+i;
    a.set((i?[0,0,1]:[1,0,0]).map(n=>(n-.5)/C),10);
  }
  const {show,close}=await graphFor(await packed(st.bytes));
  const black=await show(1,null);
  const gray=await show(1,null,{gray:128});
  assert.deepEqual(black.rgba,reverse?[64,0,128,255]:[128,0,64,255]);
  assert.deepEqual(gray.rgba,reverse?[96,32,160,255]:[160,32,96,255]);
  reds.push([black.rgba,gray.rgba]);await close();
}
const tm=sample(1,{T:1,R:0,F:0,d:0,e:0});tm.row(0)[15]=.25;
const timed=await graphFor(await packed(tm.bytes));await timed.show(1,null,{},1);
console.log(JSON.stringify({prepare:timed.t.hooks.prepareShape,project:timed.t.hooks.shape,
  denominator:new Float32Array(timed.t.byName.derived.data)[3],alpha:new Float32Array(timed.t.byName.projected.data)[7]}));
near(new Float32Array(timed.t.byName.projected.data)[7],Math.exp(-2)/2);
await timed.close();
const a=new Float32Array(24);a.set([1,1,0,0,1,0,1,0,.1,.3,.5,.7],4);
const shapes=[0,1].map(k=>spatial(a,1,1,k));
assert.notDeepEqual(shapes[0].coupling,shapes[1].coupling);
const p=new Float32Array(64);p[63]=1;
a[16]=.4;
near(light(a,a,[],p,16,true)[0],.9);near(light(a,a,[],p,0,true)[0],.5+.4*C);
a[16]=1/C;near(light(a,a,[],p,0,false)[0],1.5);
console.log(JSON.stringify({reds,shapeCross:shapes.map(x=>x.coupling),timeDenominator:.25}));
const info=JSON.parse(await readFile(process.argv[2])).headerEvidence.legacy;
const file=await open(info.path,'r'),header=Buffer.alloc(128),body=Buffer.alloc(260*16),start=524288;
await file.read(header,0,128,0);await file.read(body,0,body.length,128+start*260);await file.close();
assert.equal(createHash('sha256').update(header).digest('hex'),info.first128Sha256);
assert.throws(()=>layout(header),/色規約/);
header.writeUInt32LE(16,8);
const real=await packed(Buffer.concat([header,body]),{color:'gpu'});
const bank=new Float32Array(real.win.buffer);
const sh=new Float32Array(real.win.buffer,32768*96);
const viewFrame=new Float32Array(64);
viewFrame.set([1,0,0,0,0,1,0,0,0,0,1,0],12);viewFrame[63]=1;
const points=[];
for(let i=0;i<16;i++){
  const row=bank.subarray(24*i,24*(i+1)),co=sh.subarray(i*24,i*24+24);
  const data=new Float32Array(body.buffer,body.byteOffset+260*i,65);
  assert.deepEqual(co,data.slice(17,41));
  const output=[2,1,0,2].map(d=>light(row,row,co,viewFrame,d,false));
  assert.deepEqual(output[0],output[3]);assert.notDeepEqual(output[1],output[0]);
  viewFrame[15]=-20;
  const moved=light(row,row,co,viewFrame,2,false);
  assert.notDeepEqual(output[0],moved);viewFrame[15]=0;
  points.push({row:start+i,output,moved});
}
console.log(JSON.stringify({legacy:points,source:info.path,offset:128+260*start,bytes:body.length,
  sha256:createHash('sha256').update(body).digest('hex')}));

// The preference units differ from v4's cap on the presentation basis.
import {defaults,options,normalized,mergeDisplay,freezeSize,pixels,terminal,subset} from '../demo/js/phase35_f/settings.js';
{
  const source=temporal.source;
  const c={source,pose,graph:{edge:8192,nativeLimit:8192}};
  const factory=defaults(source),B=[1000,600],I={interaction:true},P={playback:true},both={...I,...P};
  const motions=(r)=>({enabled:true,normalRatio:r,stride:'inherit',maxVisible:'inherit'});
  const fitRule={mode:'fit',framing:'screen',linearScale:.5};
  function apply(start,patch,gui=false){
    const {display,errors}=mergeDisplay(c,start,patch,B,gui);
    assert.deepEqual(errors,[]);return display;
  }
  const auto=apply(factory,{resolution:fitRule,interaction:motions(.5),playback:motions(.75)});
  const fixed=apply(auto,{resolution:freezeSize(auto,B)},true);
  for(const d of [auto,fixed,apply(fixed,{resolution:fitRule})]){
    assert.deepEqual([{},I,P,both].map(active=>pixels(d,B,active)),[[500,300],[250,150],[375,225],[250,150]]);
    assert.equal(normalized(d).base.renderScale,1);
  }
  assert.deepEqual(pixels(fixed,[1200,720]),[500,300]);
  assert.deepEqual(pixels(auto,[1200,720]),[600,360]);
  const tiny=apply(auto,{resolution:{...fitRule,linearScale:.1},interaction:motions(.05)});
  assert.deepEqual(pixels(tiny,B,I),[5,3]);
  const oldBasis=[1001,751];
  const old=apply(auto,{interaction:motions(.5),playback:motions(.5),resolution:{
    mode:'fixed',width:501,height:376,framing:'vertical',
    rounding:{basis:oldBasis,normalScale:.5,minimumOne:false,legacyCaps:{interaction:.25}}}});
  assert.deepEqual([{},I,P,both].map(a=>pixels(old,oldBasis,a)),[[501,376],[250,188],[251,188],[250,188]]);
  const kept=apply(old,{interaction:{...old.interaction,enabled:false}},true);
  assert.equal(kept.resolution.rounding.legacyCaps.interaction,.25);
  const modern=apply(kept,{interaction:motions(.5)});
  assert.deepEqual(pixels(modern,oldBasis,I),[251,188]);
  assert(!subset(old,['resolution']).resolution.rounding.legacyCaps);
  const automatic=apply(auto,{resolution:{...fitRule,rounding:{legacyCaps:{interaction:.25}}},interaction:motions(.5)});
  assert.deepEqual(pixels(apply(automatic,{resolution:freezeSize(automatic,oldBasis)},true),oldBasis,I),[250,188]);
  const standalone=apply(automatic,{resolution:{mode:'fixed',width:800,height:480,framing:'vertical'}});
  assert.deepEqual(pixels(standalone,[800,480],I),[400,240]);
  assert.deepEqual(pixels(standalone,[800,480],P),[600,360]);
  for(const invalid of [{resolution:old.resolution},{interaction:motions(.8),resolution:old.resolution},
      {resolution:{...old.resolution,width:502},interaction:motions(.5)},
      {resolution:{mode:'fixed',width:1,height:1,framing:'vertical'},interaction:motions(.05)}]){
    const result=mergeDisplay(c,tiny,{...invalid,backgroundGray:44},B);
    assert(result.errors.length);assert.equal(result.display.backgroundGray,44);
    assert.deepEqual(result.display.resolution,tiny.resolution);
  }
  const previous={...qualitySettings(),base:{stride:3,maxVisible:null,renderScale:.5},interaction:{stride:8,maxVisible:0,renderScale:.25}};
  const storage={getItem:k=>k==='phase35-continuous-quality-v1'?JSON.stringify(previous):null};
  const {display:loaded}=terminal(storage,source);
  assert.equal(loaded.interaction.maxVisible,1);assert.equal(loaded.interaction.normalRatio,.5);
  assert.deepEqual(pixels(apply(factory,loaded),oldBasis,I),[250,188]);
  assert.throws(()=>terminal({getItem:()=>'{broken'},source));
  assert.deepEqual(terminal({getItem:k=>k==='phase35-display-defaults-v1'?'{}':storage.getItem(k)},source),{});
  const timing={origin:0,divisor:1,range:[0,33],unit:'u'};
  const custom=apply(factory,{timeColor:{degree:2,period:18.12345}});
  for(const shDegree of [3,2,3]){
    const d=apply(custom,{shDegree}),o=options(source,lens,d,c.graph,B,timing);
    const s=snapshot(source,pose,16.6,normalized(d),false,false,null,o,null,{display:d,basis:o.base});
    assert.deepEqual(s.render.sh,[shDegree,shDegree===3?2:0]);assert.equal(s.render.period,18.12345);
  }
  console.log(JSON.stringify({normal:pixels(old,oldBasis),legacy:pixels(old,oldBasis,I),new:pixels(old,oldBasis,P),
    temporalPeriod:custom.timeColor.period,overlap:pixels(auto,B,both),terminalZero:loaded.interaction.maxVisible}));
}

// Inject only the browser opportunities and the monotonic clock. Counts are
// dispatches in this simulation, not estimates of monitor or GPU throughput.
{
  const {timeline,scheduler}=await import('../demo/js/phase35_f/operations.js');
  const {mergeTransport,factoryTransport,resumedTransport}=await import('../demo/js/phase35_f/settings.js');
  const {explain,settingsFile}=await import('../demo/js/phase35_f/description.js');
  const turn=()=>new Promise(resolve=>setImmediate(resolve));
  const at=(u,q,ms,rate=1,hi=1e5,lo=0)=>{
    const c=timeline(u,hi,rate,lo,q);c.play(0);
    const result=c.value(ms);assert.equal(result,c.value(ms));return result;
  };
  near(at(600,.001,1000),1600);near(at(20,.01,1000),120);near(at(20,null,1000),21);
  near(at(11.8,1,6600,1,12,10),10.4,1e-12);
  assert.equal(at(10,1,2000,1,12,10),12);
  assert.equal(at(10,1,4000,1,12,10),10);
  assert.equal(at(7,1,1000,1,7,7),7);
  near(at(0,1,1,1e-6),1e-9,1e-20);
  const huge=timeline(0,1,1,0,1e-308);huge.play(0);
  const finite=huge.value(500);assert.throws(()=>huge.value(3000),/範囲/);
  assert(!huge.playing);assert.equal(huge.value(4000),finite);
  const c=timeline(10);c.play(0);c.speed(.5,2000);
  assert.equal(c.stop(4000),13);c.play(9000);assert.equal(c.stop(11000),14);
  for(const rate of [1e-9,1e6,0,1e-10,1e7,Infinity,NaN,'1',true,null]){
    const r=mergeTransport(factoryTransport,{rate,maxFps:60},{});
    assert.equal(r.value.maxFps,60);
    assert.equal(!r.errors.length,rate===1e-9||rate===1e6);
  }
  const stat={shape:'static'};
  assert.deepEqual(mergeTransport(factoryTransport,{rate:4,maxFps:30},stat).value,{maxFps:30});
  assert.deepEqual(resumedTransport({}, {rate:4,maxFps:'30'},true).transport,{rate:4,maxFps:'auto'});
  assert.deepEqual(resumedTransport({}, {rate:4,maxFps:60},false).transport,factoryTransport);
  const raw={time:{from:'centers',unit:'s',origin:0,divisor:1},color:{}};
  assert.equal(explain(raw,{}).timeScale.secondsPerUnit,null);
  assert.equal(explain({...raw,...stat},{}).timeScale.kind,'static');
  const input={target:{sample:'view04'},source:'documented',
    clock:{unit:'ms',origin:100,divisor:1000,range:[100,5100],secondsPerUnit:.001}};
  const doc={kind:'viewer-settings',version:2,input};
  assert.equal(settingsFile(doc).input,input);
  assert.throws(()=>settingsFile({...doc,version:1}));
  for(const q of [1,'0.001',-1,true,undefined]){
    const bad=settingsFile({...doc,input:{...input,clock:{...input.clock,secondsPerUnit:q}}});
    assert(bad.clockWarning&&!bad.input.clock);
  }
  const render={K:8,maxVisible:4,width:128,height:72,presentation:[128,72]};
  const counts=[];
  for(const hz of [60,120,144,59.94])for(const cap of ['auto',30,60]){
    let now=0;const indices=[],clock=timeline(10);clock.play(now);
    const ops=scheduler({ensure:async()=>{},draw:async()=>indices.push(Math.round(now*hz/1000)),
      publish(){},now:()=>now,error:assert.fail});
    ops.limit(cap);
    for(let i=0;i<hz;i++){
      now=i*1000/hz;
      ops.offer(()=>({render,selected:clock.value(now)}),'playback',true,false,true);
      ops.offer(()=>({render,selected:clock.value(now)}),'move',true,false,true);
      ops.frame();await turn();
    }
    assert.equal(indices.length,cap==='auto'?Math.ceil(hz):cap);
    assert.equal(new Set(indices).size,indices.length);
    if(hz===144&&cap===60)assert.deepEqual(indices.slice(0,6),[0,3,5,8,10,12]);
    if(cap===30)assert.equal(at(10,1,4000,.5),12);
    assert.equal(clock.stop(4000),14);counts.push([hz,cap,indices.length]);
    await ops.close();await ops.idle();
  }

  const started=[],issued=[],done=[],prepare=gate(),slow=gate();
  let now=0,width=1,angle=0,visible=true;
  const ops=scheduler({now:()=>now,visible:()=>visible,
    ensure:async r=>{started.push(r.width);if(started.length===1)await prepare.promise;},
    draw:async r=>{issued.push([now,r.state.selected,r.state.angle,r.state.render.width]);if(issued.length===1)await slow.promise;},
    publish:(_,r)=>done.push(r.id),error:assert.fail});
  const demand=()=>ops.offer(()=>({render:{...render,width},selected:10+now/1000,angle}),'move',true,false,true);
  const frame=async ms=>{now=ms;ops.frame();await turn();};
  ops.limit(30);demand();await frame(0);angle=1;width=2;const lead=demand();await frame(20);
  now=40;prepare.resolve();await turn();
  assert.deepEqual(started,[1,2]);assert.deepEqual(issued,[[40,10.04,1,2]]);
  angle=2;demand();await frame(88);angle=3;demand();await frame(135);
  slow.resolve();await turn();assert.deepEqual(done,[lead]);assert.equal(issued.length,1);
  await frame(145);assert.deepEqual(issued[1],[145,10.145,3,2]);
  demand();ops.limit(60);await frame(161);assert.equal(issued.length,2);
  ops.limit('auto');ops.limit(30);await frame(178);assert.equal(issued.length,2);
  await frame(179);assert.equal(issued.length,3);
  visible=false;demand();await frame(4110);assert.equal(issued.length,3);
  visible=true;await frame(4117);assert.equal(issued.length,4);
  demand();await frame(4118);assert.equal(issued.length,4);
  ops.offer({render,selected:14,angle:4},'stop');await ops.idle();
  assert.equal(issued.length,5);
  for(const ms of [4131,4288,5000])await frame(ms);
  assert.equal(issued.length,5);
  demand();const idle=ops.idle();await ops.close();await idle;
  const preparing=gate(),times=[];
  const recheck=scheduler({now:()=>now,ensure:()=>preparing.promise,draw:()=>times.push(now),publish(){},error:assert.fail});
  const offer=()=>recheck.offer({render},'move',true,false,true);
  now=0;offer();recheck.frame();preparing.resolve();await turn();
  now=2;offer();recheck.frame();recheck.limit(30);await turn();
  assert.deepEqual(times,[0]);assert(recheck.busy);
  now=34;recheck.frame();await recheck.idle();assert.deepEqual(times,[0,34]);
  await recheck.close();
  console.log(JSON.stringify({counts,started,issued,done,rechecked:times}));
}

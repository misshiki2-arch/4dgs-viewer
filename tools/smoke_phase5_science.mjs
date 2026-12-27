// Exercise the built page's controller, worker, dispatch and saved data without a socket or real GPU.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {Writable} from 'node:stream';
import {viewerHandler} from '../util/viewer-server.mjs';
import {observation,lookup,inquiries,pixel,asset,record} from '../build/viewer/js/phase35_f/observation.js';
import {transfer,settings,defaults,reopenScience} from '../build/viewer/js/phase35_f/science_state.js';
import {specialize} from '../build/viewer/js/phase35_f/pipelines.js';
import {openDevice} from '../build/viewer/js/phase35_f/gpu.js';
import {observeAso} from '../build/viewer/js/phase35_f/science.js';
import {encodePNG} from '../build/viewer/js/phase35_f/png.js';
import {saveDisplayed} from '../build/viewer/js/phase35_f/save.js';
const [science,out,...archives]=process.argv.slice(2);
const savedFixtures=archives[0]==='--saved'?archives.splice(0,2)[1]:null;
await mkdir(out);
const serve=await viewerHandler({science});
const counts={};
let absent='',pageRequests=0,lastProjection;

globalThis.fetch=async(url,options={})=>{
  if(url instanceof URL){
    assert.equal(url.protocol,'file:');
    return {ok:true,text:()=>readFile(url,'utf8')};
  }
  assert(url.startsWith('/science/aso/'));
  const headers={},chunks=[];
  const res=new Writable({write(data,_,done){chunks.push(data);done();}});
  res.statusCode=200;res.setHeader=(name,v)=>headers[name]=String(v);
  if(url.endsWith('.bin'))assert.equal(options.redirect,'error');
  if(/-pages?-/.test(url))pageRequests++;
  if(absent&&url.endsWith(absent))return new Response(null,{status:404});
  await serve({url,method:'GET',headers:{host:'127.0.0.1:8080'}},res);
  const key=url.split('/').at(-1).replace(/-\d+\./,'.');
  counts[key]=(counts[key]??0)+1;
  return new Response(Buffer.concat(chunks),{status:res.statusCode,headers});
};
for(const name of ['registration.json','../archive/basis50.bin','private.json','0-pages-9999.json']){
  assert.equal((await fetch('/science/aso/'+name,{redirect:'error'})).status,404);
}
const m=await observation(),[zero,fifty]=m.frames;
assert.equal(fifty.time.ordinal,50);assert.equal(fifty.time.index,1);
assert.equal(fifty.time.relative,null);assert.equal(m.meaning.permanence,null);
assert.equal((await lookup(zero,0)).initialId,'1');
assert.equal((await lookup(fifty,0)).initialId,'746503');
const old=await lookup(zero,21870),now=await lookup(fifty,22907);
assert.equal(old.initialId,now.initialId);assert.equal(now.initialId,'21871');
assert.equal(now.strings[5],'22560');assert.deepEqual(old.values.slice(3),[0,0,0,0]);
assert(22907%8);
const final=await lookup(fifty,831347);
assert.equal(final.row,831347);
await assert.rejects(lookup({...fifty,indices:zero.indices},22907));
await assert.rejects(asset({...fifty.columns.xyz[0],sha256:fifty.columns.xyz[1].sha256}));
const block=(await asset({file:'50-page-0.bin',...JSON.parse(new TextDecoder().decode(
  (await asset(fifty.indices[0])).data)).pages[0]})).data;
const binary=new DataView(block);
binary.setUint32(257*4+8,1<<24,true);
assert.equal(record(block,{first:0,count:256},0).values[6],null);
binary.setUint32(4,3,true);
assert.throws(()=>record(block,{first:0,count:256},0));
const box={left:2,top:1,width:8,height:4},size={width:5,height:3,presentation:[6,4]};
assert.equal(pixel([1,1],box,size),null);assert.equal(pixel([10,3],box,size),null);
assert.deepEqual(pixel([9.9,4.99],box,size),[4,2]);
let complete,observed;
const gate=new Promise(r=>complete=r);
const iq=inquiries(x=>observed=x,()=>gate);
const late=iq.select({sequence:12,frame:fifty},null,()=>22907);
assert.equal(observed.status,'page-pending');
await iq.select({sequence:13,frame:fifty},[1,1],()=>null);
complete(now);await late;
assert.equal(observed.status,'background');assert.equal(observed.sequence,13);
const tf=(r,alpha=.5,p='signed')=>transfer(r,3,alpha,p);
assert.throws(()=>tf([0,0]));assert.throws(()=>tf([-1,Infinity]));
assert.equal(tf([-2,7]).method,'zero-centered');
assert.equal(tf([22000,23000]).method,'linear');
assert.equal(tf([0,1],0).words[11],0);
assert.equal(transfer(null,0,1,'continuous').method,'neutral');
assert.equal(tf([1,1+1e-12]).words[8],0);
assert.equal(tf([-1e300,1e300]).words.every(Number.isFinite),true);
assert.throws(()=>settings(m,{...defaults(m),schema:'viewer-settings-v2'}));
const load=n=>readFile('build/viewer/js/phase35_f/'+n+'.wgsl','utf8');
for(const split of [false,true]){
  const plan={science:true,shape:'static',L:1,multi:split,split};
  const code=specialize('project',await load('project'),plan,await load('science'));
  const surface=specialize('surface',await load('surface'),plan);
  assert(code.includes('let opacity=tf[2].w;')&&code.includes('let rgb=attributeColor(local);')&&
    !code.includes('rgb=p.dcTime')&&code.includes('const SHAPE=2u;'));
  assert.equal(code.includes('@binding(6)'),split);
  assert.equal(surface.includes('payload:array'),split);
  assert(surface.includes('result.rank=order[rank]*f.ids.x+1u;')&&surface.includes('if(alpha==0.0){discard;}'));
  assert(surface.includes('a<1.0/255.0'));
  assert(specialize('output',await load('output'),plan).includes('2u*vec2u(pos.xy)'));
  await writeFile(out+'/project-'+split+'.wgsl',code,{flag:'wx'});
  await writeFile(out+'/surface-'+split+'.wgsl',surface,{flag:'wx'});
}
// CPU order example: discard leaves both attachments unchanged.
const fragment=(alphas,stride=8)=>alphas.reduce((last,a,j)=>a<1/255?last:j*stride+1,0);
assert.equal(fragment([.5,1/256]),1);assert.equal(fragment([.5,1/255]),9);assert.equal(fragment([0]),0);

Object.assign(globalThis,{GPUBufferUsage:{STORAGE:1,UNIFORM:2,MAP_READ:4,INDEX:8,INDIRECT:16,COPY_SRC:32,COPY_DST:64},
  GPUTextureUsage:{RENDER_ATTACHMENT:1,STORAGE_BINDING:2,TEXTURE_BINDING:4,COPY_SRC:8},GPUMapMode:{READ:1}});
const limits={maxComputeInvocationsPerWorkgroup:256,maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:256,
  maxComputeWorkgroupStorageSize:16384,maxComputeWorkgroupsPerDimension:65535,maxBindingsPerBindGroup:8,
  maxStorageBuffersPerShaderStage:8,maxUniformBufferBindingSize:65536,maxUniformBuffersPerShaderStage:3,
  maxStorageTexturesPerShaderStage:4,maxSampledTexturesPerShaderStage:16,maxTextureDimension2D:8192,
  maxStorageBufferBindingSize:64*1024*1024,maxBufferSize:268435456,maxColorAttachments:2,maxColorAttachmentBytesPerSample:12};
await assert.rejects(openDevice({limits:{...limits,maxUniformBuffersPerShaderStage:2}},{N:fifty.rows,L:1,science:true}),/uniform/);
const events=[],live=new Set(),allocated={},writes={};
let lost,uncaptured,number=9,destroyed=0,duplicate=0;
function own(x){
  live.add(x);allocated[x.label]=(allocated[x.label]??0)+1;
  x.destroy=()=>{if(!live.delete(x))duplicate++;};
  return x;
}
const pipeline=async spec=>({...spec,getBindGroupLayout:()=>spec.label});
function pass({label,colorAttachments}){
  events.push(label);
  if(label==='blendPick'){
    assert.equal(colorAttachments[1].view.format,'r32uint');
    assert.equal(colorAttachments[1].view.width,colorAttachments[0].view.width);
    assert.equal(colorAttachments[1].storeOp,'store');
  }
  return {setPipeline:p=>{
    assert.equal(p.label,label);
    if(label==='blendPick')assert.deepEqual(p.fragment.targets[1],{format:'r32uint'});
  },setBindGroup:(_,g)=>{
    if(label==='project')assert.deepEqual(g.entries.map(x=>x.binding),[0,1,2,3,4,5,6,7]);
    for(const e of g.entries)assert(live.has(e.resource.buffer??e.resource));
  },setViewport(){},setScissorRect(){},setIndexBuffer(){},drawIndexedIndirect(){},draw(){},
    dispatchWorkgroups(){},dispatchWorkgroupsIndirect(){},end(){}};
}
const device={limits,lost:new Promise(r=>lost=r),addEventListener:(k,f)=>uncaptured=f,
  queue:{submit(){events.push('submit');},onSubmittedWorkDone:async()=>{},
    writeBuffer(b,offset,data,x=0,n=data.byteLength){
      assert(live.has(b)&&n+offset<=b.size&&x+n<=data.byteLength);
      writes[b.label]=(writes[b.label]??0)+n;
      if(b.label==='frame'){
        assert.equal(data[58]&32,0);
        lastProjection=Array.from(data.slice(0,44));
      }
      if(b.label==='mother'){
        const u=new Uint32Array(data);
        assert.equal(u[x/4+22],1);
      }
    }},
  destroy(){destroyed++;},pushErrorScope(){},popErrorScope:async()=>null,
  createComputePipelineAsync:pipeline,createRenderPipelineAsync:pipeline,createShaderModule:s=>s,
  createBindGroup:s=>s,
  createTexture:s=>own({...s,width:s.size[0],height:s.size[1],createView(){return this;}}),
  createBuffer:s=>own({...s,mapAsync:async function(){this.mapState='mapped';},
    getMappedRange(){return this.data;},unmap(){this.mapState='unmapped';}}),
  createCommandEncoder:()=>({beginComputePass:pass,beginRenderPass:pass,finish(){},
    copyTextureToBuffer({texture,origin},{buffer,bytesPerRow},[w,h]){
      assert(live.has(texture)&&origin[0]+w<=texture.width&&origin[1]+h<=texture.height);
      assert.equal(bytesPerRow%256,0);
      buffer.data=new ArrayBuffer(buffer.size);
      if(buffer.label==='pixel'){
        assert.equal(w*h,1);assert.equal(buffer.size,256);
        new Uint32Array(buffer.data)[0]=number;
      }else{
        const rgba=new Uint8Array(buffer.data);
        for(let i=3;i<rgba.length;i+=4)rgba[i]=255;
      }
      events.push('copy-'+buffer.label);
    }})};
const md=new Map(),downloads=[],blobs=new Map();
URL.createObjectURL=b=>{const key='blob:'+blobs.size;blobs.set(key,b);return key;};
URL.revokeObjectURL=k=>blobs.delete(k);
const nodes=id=>md.get(id);
const html=await readFile('build/viewer/4dgs_gpu_viewer.html','utf8');
for(const [,id] of html.matchAll(/\bid="([^"]+)"/g)){
  assert(!md.has(id),id);md.set(id,{style:{},replaceChildren(){},append(){},value:'',hidden:false});
}
const canvases=[0,1].map(()=>({style:{},getBoundingClientRect:()=>({left:0,top:0,width:1280,height:720}),
  getContext(){return {configure(){},unconfigure(){},getCurrentTexture:()=>({width:this.width,height:this.height,createView:()=>({})})};}}));
const handlers={};
assert(![...md.keys()].some(k=>k.startsWith('field')));
Object.assign(nodes('scope'),{querySelectorAll:()=>canvases,clientHeight:720,clientWidth:1280,setPointerCapture(){},
  addEventListener:(k,f)=>handlers[k]=f});
const turn=()=>new Promise(r=>setTimeout(r,4));
let raf;
Object.assign(globalThis,{document:{getElementById:nodes,createElement:()=>({style:{},click(){downloads.push([this.download,blobs.get(this.href)]);}})},
  localStorage:{getItem:()=>null},window:{addEventListener(){}},requestAnimationFrame:f=>{raf=f;return 1;},cancelAnimationFrame(){raf=null;}});
Object.defineProperty(globalThis,'navigator',{value:{gpu:{requestAdapter:async()=>({limits,requestDevice:async()=>device}),
  getPreferredCanvasFormat:()=>'bgra8unorm'}}});
globalThis.self={};
await import('../build/viewer/js/phase35_f/observation_worker.js');
globalThis.Worker=class {
  constructor(url){assert.match(url.pathname,/\/(png|observation)_worker\.js$/);this.png=url.pathname.endsWith('/png_worker.js');}
  terminate(){this.dead=true;}
  postMessage(data){
    const send=m=>{if(!this.dead)this.onmessage({data:m});};
    if(this.png){queueMicrotask(()=>send(encodePNG(data.pixels,data.width,data.height)));return;}
    self.postMessage=send;self.onmessage({data});
  }
};
const app=await observeAso();
assert(app,String(nodes('scienceMessage').textContent));
const until=async predicate=>{
  for(let i=0;i<2000;i++){if(predicate())return;raf?.();await turn();}
  assert.fail([nodes('intent').textContent,nodes('scienceMessage').textContent].join(' / '));
};
const shown=()=>app.display.request.state;
const change=(k,v)=>{nodes(k).value=String(v);nodes(k).onchange();};
const click=k=>nodes(k).onclick();
const next=async fn=>{const before=app.display;fn();await until(()=>app.display!==before);};
await until(()=>app.display);
assert.equal(shown().source.attribute,'pressure');assert.equal(shown().selected,1);
assert.equal(writes.mother,96*831348);assert.equal(writes.attribute,8*831348);
assert.equal(shown().render.K,103919);
assert(!events.includes('copy-pixel'));
const event={pointerId:1,clientX:123,clientY:32,button:0};
handlers.pointerdown({...event,type:'pointerdown'});handlers.pointerup({...event,type:'pointerup'});
assert.deepEqual(events.slice(-2),['copy-pixel','submit']);
await until(()=>app.display.selection.status==='record');
assert.equal(app.display.selection.row,8);
absent='50-page-89.bin';nodes('sourceRow').value='22907';click('inspectRow');
await until(()=>app.display.selection.status==='unavailable');
assert.equal(app.display.selection.row,22907);absent='';
click('inspectRow');
await until(()=>app.display.selection.status==='record');
assert.deepEqual(app.display.selection.record,now);
click('sciencePanel');
const held=app.display;
const saving=click('scienceSave');
assert.deepEqual(events.slice(-2),['copy-save','submit']);
await next(()=>change('observationIndex',0));await saving;
const frozen=await savePair('science-save-v1');
assert.equal(frozen.state.selected,1);assert.equal(frozen.selection.row,22907);
assert.equal(shown().selected,0);assert.equal(app.display.selection.status,'none');
assert.equal(writes.mother,2*96*831348);
change('attribute','vx');await turn();
assert.equal(shown().source.attribute,'pressure');
assert.equal(writes.attribute,16*831348);
nodes('childWidth').value='321';nodes('childHeight').value='180';
await click('writeChild');
const exported=await savePair('science-export-v1');
assert.equal(exported.presented,false);assert.equal(exported.parent.sequence,held.sequence);
assert.equal(exported.state.source.frameRef,fifty.frameRef);assert.equal(exported.state.render.width,321);
await until(()=>shown().source.attribute==='vx');
assert.equal(writes.mother,2*96*831348);assert.equal(writes.attribute,24*831348);
const allocatedBefore=JSON.stringify(allocated);
nodes('alpha').value='0';await next(()=>click('scienceApply'));
assert.equal(shown().tf.alpha,0);assert.equal(JSON.stringify(allocated),allocatedBefore);
number=0;handlers.pointerdown({...event,type:'pointerdown'});handlers.pointerup({...event,type:'pointerup'});
await until(()=>app.display.selection.status==='background');
await next(()=>handlers.wheel({preventDefault(){},deltaY:-1}));
assert.equal(writes.mother,2*96*831348);
const open=doc=>{
  nodes('scienceFile').files=[new Blob([JSON.stringify(doc)])];return nodes('scienceFile').onchange();
};
const reverse=x=>Array.isArray(x)?x.map(reverse):x&&typeof x==='object'?
  Object.fromEntries(Object.entries(x).reverse().map(([k,v])=>[k,reverse(v)])):x;
const images=[frozen,exported];
for(const dir of archives){
  const files=(await readdir(dir)).filter(n=>n.endsWith('.json'));
  const docs=await Promise.all(files.map(async name=>JSON.parse(await readFile(dir+'/'+name))));
  assert.deepEqual(docs.map(d=>d.schema).sort(),['science-export-v1','science-save-v1']);
  images.push(...docs);
}
assert.deepEqual(frozen.selection.record.sKey,[m.dataset,'50','aso_50.csv',22907]);
assert.notEqual(exported.next.index,exported.state.selected);
function reject(doc,change){
  const d=structuredClone(doc);
  change(d,d.parent?.selection??d.selection);
  assert.throws(()=>reopenScience(m,d));
}
const pagesBefore=pageRequests;
absent='50-page-89.bin';
for(const doc of images){
  const s=doc.state,selected=doc.parent?.selection??doc.selection;
  const expected=reopenScience(m,reverse(doc)).first;
  assert.deepEqual(expected.projectionWords,s.projectionWords);
  const other=structuredClone(doc);
  other.state.projectionWords[15]=0;other.state.pose.view[0][3]=-0;
  assert.equal(reopenScience(m,other).first.projectionWords[15],0);
  assert.equal(s.projectionWords[15],0x80000000);
  for(const bad of [d=>d.state.projectionWords[8]^=1,d=>d.state.projectionWords.pop(),
    d=>d.state.projectionWords[15]=1,d=>d.state.projectionWords[0]=String(d.state.projectionWords[0]),
    d=>d.state.projection[8]+=1,d=>d.state.source.frameRef=zero.frameRef,
    d=>d.state.source.time=zero.time,d=>d.derived.generations[0]++,d=>d.derived.readId++,
    d=>d.state.tf.alpha=.1,d=>d.state.control.index=0,d=>d.copy.width++,
    (_,q)=>q.frameRef=zero.frameRef,(_,q)=>q.sequence++,(_,q)=>q.record.frameRef=zero.frameRef,
    (_,q)=>q.row++,(_,q)=>q.record.row++,(_,q)=>q.record.sourceKey[0]='0',
    (_,q)=>q.record.indexRef=zero.indices[0].sha256,(_,q)=>q.record.values[3]++,
    (_,q)=>q.record.initialId='1',(_,q)=>q.record.sKey=[m.dataset,'0','aso_0.csv',22907]])reject(doc,bad);
  if(selected.display)reject(doc,(_,q)=>q.display.write++);
  if(doc.parent){
    for(const bad of [p=>p.readId++,p=>p.scene+='x',p=>p.frameRef=zero.frameRef,p=>p.sequence++,
      p=>p.projectionWords[8]^=1,p=>p.render.width++,p=>p.render.stride++,p=>p.write=doc.write])
      reject(doc,d=>bad(d.parent));
    if(doc.parent.control)reject(doc,d=>d.parent.control.alpha=.2);
  }else{
    reject(doc,d=>d.presented.effective=0);
    reject(doc,d=>d.presented.id++);
  }
  lastProjection=null;
  await next(()=>open(reverse(doc)));
  assert.equal(app.display.status,'restored');
  assert.equal(shown().selected,s.selected);assert.deepEqual(shown().render,s.render);
  assert.deepEqual(shown().projectionWords,s.projectionWords);
  assert.deepEqual(lastProjection,s.projectionWords);
  assert.equal(app.display.selection.status,'none');
  assert.deepEqual(JSON.parse(nodes('historical').textContent),selected);
  await click('scienceSave');
  const again=await savePair('science-save-v1');
  assert.deepEqual(again.restoredFrom.historical,selected);
  assert.deepEqual(again.state.projectionWords,s.projectionWords);
  assert.deepEqual(again.next,doc.next);
  assert.deepEqual(reopenScience(m,again).first.render,s.render);
  if(doc===exported){
    click('sciencePanel');nodes('childWidth').value='222';nodes('childHeight').value='148';
    await click('writeChild');
    const grandchild=await savePair('science-export-v1');
    assert.deepEqual(grandchild.parent.projectionWords,s.projectionWords);
    assert.equal(reopenScience(m,grandchild).first.render.width,222);
  }
  await next(()=>click('homePose'));
  assert.equal(shown().selected,doc.next.index);
  assert.equal(shown().source.attribute,doc.next.attribute);
  assert.equal(shown().output,null);
  console.log('first / writeBuffer / saved / next',doc.names.json,JSON.stringify({
    resaved:again.names.json,words:s.projectionWords.length,first:s.selected,next:shown().selected,
    attribute:shown().source.attribute,width:s.render.width,negativeZero:s.projectionWords[15]===0x80000000}));
}
for(const status of ['pixel-only','background','request','page-pending','unavailable']){
  const d=structuredClone(frozen),q=d.selection;
  delete q.record;delete q.row;q.status=status;
  if(['pixel-only','background'].includes(status)){q.pixel=[0,0];q.mode='last-valid-fragment';}
  if(['page-pending','unavailable'].includes(status))q.row=22907;
  if(status==='unavailable')q.reason='page 404';
  await next(()=>open(d));
  assert.equal(app.display.status,'restored');
  assert.equal(app.display.selection.status,'none');
  assert.deepEqual(JSON.parse(nodes('historical').textContent),q);
}
assert.equal(pageRequests,pagesBefore);absent='';
console.log('ordered & reordered, signed zeros, nonzero and attribution controls, five incomplete/background histories, no page reads');
const orphan=await saveDisplayed(held,{copy:()=>Promise.reject(Error('copy unavailable'))},90,()=>{});
assert(orphan[0].error&&orphan[1].bytes);
console.log('PNG missing / JSON retained',orphan[1].bytes);
const noJson=await saveDisplayed(held,{copy:async()=>new Uint8Array(4)},91,()=>{},
  {png:async()=>new Uint8Array(8),json:()=>{throw Error('no JSON');}});
assert(noJson[0].bytes&&noJson[1].error);
console.log('JSON missing / PNG retained',noJson[0].bytes);
await next(()=>open(defaults(m)));
await next(()=>click('advance'));
assert.equal(shown().activity.playing,true);
await next(()=>click('advance'));
assert.equal(shown().activity.playing,false);
console.log('start / stop',shown().source.time);

if(savedFixtures){
  const dir=savedFixtures;
  const saved=await Promise.all((await readdir(dir)).filter(n=>n.endsWith('.json')).map(
    async n=>JSON.parse(await readFile(dir+'/'+n))));
  saved.sort((a,b)=>a.image.save-b.image.save);
  assert.equal(saved.length,7);
  const [one,loading,,parent,,,seven]=saved;
  const history=()=>nodes('savedHistory').textContent;
  const before=pageRequests;
  for(const doc of saved){
    lastProjection=null;
    await next(()=>open(doc));
    assert.equal(app.display.status,'restored');
    assert.deepEqual(lastProjection,doc.image.state.projectionWords);
    assert.deepEqual(shown().render,doc.image.state.render);
    assert.deepEqual(app.display.archive.history,doc.query);
    assert.equal(app.display.selection.status,'none');
    if(doc===loading)assert.match(history(),/読込み途中/);
    if(doc===seven)assert.match(history(),/先行参照.*\/ 1/);
    if(doc===one)assert.match(history(),/参照場.*\n近似場/);
  }
  assert.equal(pageRequests,before);
  await click('scienceSave');
  const re=await savePair('science-save-v2');
  assert.equal(re.historyRef.save,7);
  assert.deepEqual(re.query,{status:'none'});
  await next(()=>open(parent));
  click('sciencePanel');
  await next(()=>open(one));
  nodes('childWidth').value='320';nodes('childHeight').value='180';
  await click('writeChild');
  const child=await savePair('science-export-v2');
  assert.equal(child.image.presented,false);
  assert.equal(child.historyRef.kind,'parent');
  assert.equal(child.historyRef.save,4);
  assert.deepEqual(child.image.parent.projectionWords,parent.image.state.projectionWords);
  assert.deepEqual(child.nextQuery,one.nextQuery);
  await next(()=>open(child));
  assert.equal(shown().render.width,320);
  const damaged=structuredClone(one);
  damaged.query.owner.write++;
  await next(()=>open(damaged));
  assert.match(history(),/帰属不明/);
  assert.equal(app.display.archive.history,undefined);
  await next(()=>open({schema:'science-settings-v2',image:one.image.next,nextQuery:parent.nextQuery}));
  click('sciencePrefs');
  const pref=JSON.parse(await downloads.at(-1)[1].text());
  assert.deepEqual(pref.nextQuery,parent.nextQuery);
  assert(!pref.query&&!pref.historyRef);
  let resolve;
  nodes('scienceFile').files=[{name:'late.json',size:1,text:()=>new Promise(r=>resolve=r)}];
  const delayed=nodes('scienceFile').onchange();
  await next(()=>open(seven));
  resolve(JSON.stringify(one));await delayed;
  assert.equal(app.display.archive.inputRef.save,7);
  // A newer file can change controls before input arrives. Saving still refers to the visible front.
  const oldFront=app.display;
  const opening=open(saved[5]);
  await opening;
  assert.equal(app.display,oldFront);
  await click('scienceSave');
  const waiting=await savePair('science-save-v2');
  assert.equal(waiting.historyRef.save,7);
  assert.equal(waiting.image.state.selected,1);
  assert.equal(waiting.image.next.index,0);
  await until(()=>app.display!==oldFront);
  assert.equal(app.display.archive.inputRef.save,6);
  await open(one);
  change('observationIndex',0);
  await until(()=>app.display.request.reason==='stop');
  assert.equal(app.display.archive.inputRef.save,6);
  await next(()=>open(frozen));
  assert(nodes('savedHistory').hidden);
  await next(()=>open(defaults(m)));
  assert.equal(pageRequests,before);
  console.log('7 legacy restores, 44 words, invalid history, parent/next split, late read, save during input, supersession, no page fetch');
}
click('sciencePanel');await next(()=>change('attribute','vz'));
change('attribute','vy');await turn();assert.equal(shown().source.attribute,'vz');
click('releaseParent');await until(()=>shown().source.attribute==='vy');
lost({message:'offline loss'});
await until(()=>destroyed===1);app.close();await turn();
assert.equal(live.size,0);assert.equal(duplicate,0);assert.equal(destroyed,1);
console.log(JSON.stringify({scope:'mock device, no WGSL execution',writes,allocated,counts,draws:events.filter(k=>k==='blendPick').length,
  childDraws:events.filter(k=>k==='blend').length,retained:downloads.map(([name,b])=>[name,b.size]),live:live.size,duplicate,destroyed}));

async function savePair(schema){
  const pair=downloads.slice(-2);
  assert.equal(pair.length,2,String(nodes('scienceMessage').textContent));
  const doc=JSON.parse(await pair.find(([n])=>n.endsWith('.json'))[1].text());
  assert.equal(doc.schema,schema);
  for(const [name,b] of pair){
    const raw=new Uint8Array(await b.arrayBuffer());
    assert(Object.values((doc.image??doc).names).includes(name));
    await writeFile(out+'/'+name,raw,{flag:'wx'});
    assert.deepEqual(new Uint8Array(await readFile(out+'/'+name)),raw);
  }
  return doc;
}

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
    const n=element(tag);n.id=id;n.hidden=attrs.includes(' hidden');n.checked=attrs.includes(' checked');
    for(const [,key,v] of attrs.matchAll(/(value|type)="([^"]*)"/g))n[key]=v;
  }
  el('controls').disabled=true;
  Object.assign(globalThis,{location:new URL(page),
    window:{
      addEventListener(k,fn,{signal}={}){
        this[k]=fn;
        signal?.addEventListener('abort',()=>this.removeEventListener(k,fn),{once:true});
      },
      removeEventListener(k,fn){if(this[k]===fn)delete this[k];}
    },document:{getElementById:el,createElement:element,createTextNode:v=>v},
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
async function drain(c){
  const idle=c.ops.idle();
  for(let turns=0;c.ops.busy;turns++){
    assert(turns<10000,'scene did not settle');
    raf();await tick();
  }
  await idle;
}
async function boot(){
  const app=await start();await app.ready;assert(!el('controls').disabled);
  assert(app.session,el('info').textContent);
  await drain(app.session);
  assert(app.session.display,el("continuousStatus").textContent);
  return app;
}
const logs={shaderExecuted:false,canvasSimulated:true,page:page.href};
const fKey='phase35-continuous-quality-v2',legacyKey='gpuViewerUiStateStep29';
const jsonFile=data=>({name:'saved.json',text:async()=>JSON.stringify(data)});
const settings=(display,input)=>jsonFile({kind:'viewer-settings',version:1,display,input});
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

if(process.argv[6]){
  install();
  const demo=await boot();
  const session=()=>demo.session,shown=()=>session().display.request.state;
  const settle=async()=>{await drain(session());assert(!session().problem,session().problem);};
  const value=(id,x)=>{el(id).value=String(x);};
  const freeze=async (start,dir=out)=>{
    const files=downloads.slice(start);
    for(const [name,blob] of files)await writeFile(dir+'/'+name,new Uint8Array(await blob.arrayBuffer()),{flag:'wx'});
    assert.equal(files.length,2,el('info').textContent);
    return JSON.parse(await files.find(([name])=>name.endsWith('.json'))[1].text());
  };
  const file=(name,bytes)=>Object.assign(new Blob([bytes]),{name,lastModified:13});
  const colorOnly=process.argv[8]==='color';
  if(!colorOnly){
  const lens=[1600,900,1200,1000,600,400];
  const calibration=Object.fromEntries(['width','height','fx','fy','cx','cy'].map((k,i)=>[k,lens[i]]));
  const correction={source:'test',target:{sample:'view04'},lens:calibration,corrects:['lens']};
  const originalPose=session().pose;
  await pick([settings({backgroundGray:57},correction)]);
  fire('cancelProposal');assert.strictEqual(session().pose,originalPose);assert.equal(session().prefs.backgroundGray,0);
  await pick([settings(undefined,correction)]);await fire('acceptProposal');
  window.devicePixelRatio=1.25;
  el('wrap').getBoundingClientRect=()=>({width:1001,height:701});
  window.resize();await settle();
  const auto=shown();
  assert.deepEqual(auto.render.presentation,[1251,704]);
  assert.deepEqual([auto.render.width,auto.render.height],[626,352]);
  assert.deepEqual(auto.projection.slice(8,12),[469.5,1000*352/900,234.25,400*352/900-.5].map(Math.fround));
  const id=session().last;window.resize();assert.equal(id,session().last);
  const area=el('wrap').getBoundingClientRect;
  el('wrap').getBoundingClientRect=()=>({width:0,height:0});window.resize();
  change('gray',15);await settleHeld();
  async function settleHeld(){
    await drain(session());assert.strictEqual(shown(),auto);assert.match(session().problem,/領域/);
  }
  el('wrap').getBoundingClientRect=area;window.resize();await settle();assert.equal(shown().render.gray,15);
  change('gray',0);await settle();
  fire('fullMode');fire('nativeSize');
  fire('editSize');fire('fixedSize');el('viewLock').checked=false;value('viewW',1200);value('viewH',900);fire('applySize');await settle();
  const fixed=shown();
  assert.deepEqual(fixed.projection.slice(8,12),[1200,1000,399.5,399.5]);
  window.devicePixelRatio=2;window.resize();assert.strictEqual(fixed,shown());
  const held=downloads.length;await save();const original=await freeze(held);
  report('sizing',{auto:auto.render.lens,fixed:fixed.render.lens});
  const firstPrepare=t.events.filter(x=>x==='prepare').length;
  fire('editShape');value('p',.5);fire('applyShape');await settle();
  assert.equal(t.events.filter(x=>x==='prepare').length,firstPrepare);
  const fence=gate();let block=true;
  t.hooks.terminal=()=>{if(block){block=false;return fence.promise;}};
  fire('editShape');value('g',1.5);value('h',2);fire('applyShape');await tick();
  fire('editShape');value('g',1);value('h',1);fire('applyShape');fence.resolve();await settle();
  assert.equal(t.events.filter(x=>x==='prepare').length,firstPrepare+2);
  assert.equal(writes('mother'),1);
  fire('editShape');value('p',0);fire('applyShape');fire('resetCam');fire('lightMode');fire('acceptProposal');await settle();
  play();await settle();
  const parent=session().display;
  change('rate',.25);change('maxFps',30);
  fire('openImage');await settle();
  change('rate',4);change('maxFps',60);
  assert(!session().clock.playing&&session().display.sequence>parent.sequence);
  const count=downloads.length;
  change('outSize',1920);
  const busy=gate();t.hooks.map=k=>k==='save'?busy.promise:null;
  const work=fire('makeImage');
  await until(()=>t.byName.save?.mapState==='unmapped'&&!t.byName.save.dead);
  await save();seek(1.25);await settle();
  assert.equal(shown().selected,1.25);
  busy.resolve();await work;
  const exported=await freeze(count);
  assert.deepEqual([exported.copy.width,exported.copy.height],[1920,1080]);
  assert.equal(exported.schema,'phase35-f-export-v3');
  assert.deepEqual(exported.state.resume.transport,{rate:.25,maxFps:30});
  assert.equal(exported.parent.sequence,parent.sequence);
  assert.equal(exported.parent.write,parent.out.write);
  assert(!('presented'in exported||'confirmed'in exported));
  await pick([jsonFile(exported)]);await settle();
  assert.equal(shown().render.width,1920,el('info').textContent);
  assert.equal(session().display.status,'restored');
  assert.deepEqual(session().transport,{rate:.25,maxFps:30});
  change('rate',1);change('maxFps','auto');
  const restoredFace=shown();window.resize();await settle();assert.strictEqual(shown(),restoredFace);
  const next=downloads.length;await save();const resaved=await freeze(next);
  await pick([jsonFile(resaved)]);await settle();
  assert.equal(shown().render.width,1920);
  const reexport=downloads.length;
  fire('openImage');change('outSize',1280);await fire('makeImage');
  const child=await freeze(reexport);
  assert.equal(child.parent.lens.width,1920);assert.equal(child.copy.width,1280);
  await pick([jsonFile(child)]);await settle();assert.equal(shown().render.width,1280,el('info').textContent);
  const altered=structuredClone(child);altered.parent.projectionWords[13]++;
  const savedFace=shown();await pick([jsonFile(altered)]);await settle();assert.strictEqual(shown(),savedFace);
  redraw();await settle();
  assert.equal(shown().render.width,parent.request.state.render.width);
  const bad=structuredClone(exported);bad.state.projectionWords=bad.parent.projectionWords;
  const sequence=session().sequence;await pick([jsonFile(bad)]);await settle();assert.equal(session().sequence,sequence);
  const image=session().display;
  fire('openImage');value('outW',9000);await fire('makeImage');assert.strictEqual(session().display,image);
  fire('openImage');const cancel=fire('makeImage');fire('cancelOutput');await cancel;
  assert.strictEqual(session().display,image);
  const sameStart=downloads.length;fire('openImage');await fire('makeImage');
  const same=await freeze(sameStart);
  assert.deepEqual(same.state.projectionWords,image.request.state.projectionWords);
  assert.strictEqual(session().display,image);
  await pick([jsonFile(original)]);await settle();assert.equal(shown().render.width,1200);
  fire('editSize');fire('autoSize');fire('applySize');await settle();assert.equal(shown().render.presentation[0],2002);
  report('output',{width:exported.copy.width,parent:exported.parent.sequence,write:exported.write,
    held:resaved.write,unpublished:true,ordinaryDuringMap:true,preSubmitCancel:true});
  }
  const {open}=await import('node:fs/promises');
  const readSample=async(key,start,n)=>{
    const evidence=JSON.parse(await readFile(process.argv[6])).headerEvidence[key];
    const src=await open(evidence.path,'r');
    const stride=key==='legacy'?260:56,bytes=Buffer.alloc(128+n*stride);
    assert.equal((await src.read(bytes,0,128,0)).bytesRead,128);
    assert.equal((await src.read(bytes,128,n*stride,128+stride*start)).bytesRead,n*stride);
    await src.close();bytes.writeUInt32LE(n,8);
    return file(key+'-subset.splat4d',bytes);
  };
  async function drop(local,...extra){
    const prior=t;t=transport();navigator.gpu=t.gpu;
    await window.drop({preventDefault(){},dataTransfer:{files:[local,...extra]}});
    await settle();checkReleased(prior);
  }
  if(!colorOnly)for(const key of ['karman','aso50']){
    await drop(await readSample(key,0,8));
    assert.equal(session().source.shape,'static');
    assert.equal(session().source.stride,56);assert(el('timeRow').hidden);
    assert.equal(shown().selected,0);
    assert(el('degreeRow').hidden&&el('timeShape').hidden&&el('playbackGroup').hidden);
    await pick([settings({backgroundGray:96,shDegree:3,timeColor:{degree:1,period:10}})]);await settle();
    assert.equal(session().prefs.shDegree,'input');assert.match(el('info').textContent,/未適用/);
    assert.equal(shown().render.gray,96);
    const before=downloads.length;await save();await freeze(before);
    report(key,{rows:session().source.stats.valid,pose:shown().pose.source});
  }
  change('stride',8);await settle();assert.equal(shown().render.stride,8);
  const legacySample=await readSample('legacy',524288,16);
  const stay=session();
  await pick([legacySample]);assert.strictEqual(session(),stay);
  await drop(legacySample,settings(undefined,{target:{name:legacySample.name,bytes:legacySample.size,rows:16},source:'legacy',color:'legacy-gpu-sh2'}));
  assert.equal(session().source.L,9);
  const degrees=[];
  for(const d of [2,1,0,2]){
    change('degree',d);await settle();degrees.push(new Uint32Array(t.byName.frame.data)[58]&3);
    assert.equal(shown().render.K,2);assert.equal(writes('coefficients'),1);
  }
  assert.deepEqual(degrees,[2,1,0,2]);
  const before=shown().projection;down();move(26);up();await settle();
  assert.notDeepEqual(shown().projection,before);
  report('legacySH2',{degrees,retained:session().source.L,rows:session().source.rows});
  await demo.close();checkReleased(t);
  const {restoredSettings}=await import(new URL('./js/phase35_f/selection.js',page));
  const {cameraInput}=await import(new URL('./js/phase35_f/camera.js',page));
  const reference=cameraInput(JSON.parse(await readFile(cameraPath)));
  const {readdir}=await import('node:fs/promises');
  const versions=[];
  for(const name of (await readdir(process.argv[7])).filter(x=>x.endsWith('.json'))){
    const record=JSON.parse(await readFile(process.argv[7]+'/'+name));
    const state=restoredSettings(record,record.state.source,reference);
    assert.deepEqual(state.projectionWords,record.state.projectionWords);versions.push(record.presented.status);
  }
  assert(versions.includes('restored')&&versions.includes('intermediate'));
  report('v3',versions);
  if(process.argv[8]&&process.argv[8]!=='color'){
    const {reopen}=await import(new URL('./js/phase35_f/selection.js',page));
    const {pixels}=await import(new URL('./js/phase35_f/settings.js',page));
    const transitions=[],failures=[];
    let oldSave;
    for(const root of process.argv.slice(8)){
      for(const name of (await readdir(root)).filter(n=>n.endsWith('.received')).sort()){
        const bytes=await readFile(root+'/'+name);if(bytes[0]!==123)continue;
        const rec=JSON.parse(bytes);
        const src=rec.state.source;
        const pose={...reference,lens:src.calibration.lens};
        let first;
        try{first=reopen(rec,src,pose);}
        catch(error){
          failures.push({root,name,write:rec.write,homogeneous:rec.state.pose.view[3],error:String(error)});
          continue;
        }
        const m=first.resume;
        assert.deepEqual(first.projectionWords,rec.state.projectionWords);
        assert.deepEqual(first.render,rec.state.render);
        const normal=pixels(m.display,m.basis);
        const expect=rec.state.options.base.map(x=>Math.max(1,Math.round(x*rec.state.quality.configured.base.renderScale)));
        assert.deepEqual(normal,expect);
        const parent=rec.parent?.write;
        if(rec.schema==='phase35-f-save-v4'&&rec.write===311)oldSave=rec;
        transitions.push({schema:rec.schema,parent,write:rec.write,width:first.render.width,next:normal});
      }
    }
    assert(transitions.some(x=>x.parent===303&&x.width===1920&&x.next[0]===1280));
    assert(transitions.some(x=>x.parent===7&&x.width===1920&&x.next[0]===640));
    report('recordedTransitions',{transitions,failures});
    assert(transitions.some(x=>x.write===311&&x.width===1280&&x.next[0]===640));
    assert.deepEqual(failures,[]);

    // Reuse the recorded B metadata only. A solid mock copy exercises the
    // save worker and download path without running or claiming a GPU draw.
    const {mount}=await import(new URL('./js/phase35_f/viewer.js',page));
    const v2=JSON.parse(await readFile(legacy+'/scene1-frame4-save2.json'));
    const raw=oldSave.state.source,dir=out+'/legacy-reopen';
    await mkdir(dir);
    install();
    let write=0;
    const graph={ensure:async()=>{},publish(){},
      draw:async({id,state,output})=>{
        const {scene,readId,geometry:{formula}}=raw,{g,h}=state.options,slot=id%2;
        return {scene,readId,slot,allocation:slot+1,write:++write,...(output?{pixels:new Uint8Array(state.render.width*state.render.height*4).fill(255)}:{}),texture:{label:'native'+slot},
          derived:{scene,readId,formula,g,h}};
      },
      copy:(_,r)=>new Uint8Array(4*r.width*r.height).fill(255)};
    const ui=mount({open:()=>({ready:Promise.resolve({source:raw,reference,time:16.6,graph}),close(){}})});
    await ui.ready;await drain(ui.session);
    const display=()=>ui.session.display;
    const restore=async record=>{
      const prior=display();
      await pick([jsonFile(record)]);await drain(ui.session);
      assert.notStrictEqual(display(),prior,el('info').textContent);
      assert.equal(display().status,'restored');
      const s=display().request.state;
      assert.deepEqual(s.pose,record.state.pose);
      assert.deepEqual(s.projectionWords,record.state.projectionWords);
      assert.equal(s.restore.from,record.schema);
      assert.equal(s.restore.write,record.write);
      return s;
    };
    const capture=async()=>{
      const i=downloads.length;await save();
      const d=await freeze(i,dir);
      assert.equal(d.schema,'phase35-f-save-v6');
      assert.deepEqual(d.state.pose,display().request.state.pose);
      return d;
    };
    const dimensions=s=>[s.render.width,s.render.height,s.render.stride,s.render.budget,s.selected];
    const first=[1280,720,1,null,19.9],normal=[640,360,8,30000,19.9];
    assert.deepEqual(v2.state.projectionWords,oldSave.state.projectionWords);
    assert.deepEqual(dimensions(await restore(v2)),first);
    assert.deepEqual(dimensions(await restore(oldSave)),first);
    const saved=await capture();
    assert.equal(saved.state.restore.image.legacySchema,v2.schema);
    assert.deepEqual(dimensions(await restore(saved)),first);
    const start=downloads.length;
    fire('openImage');await fire('makeImage');
    const exportedLegacy=await freeze(start,dir);
    assert.equal(exportedLegacy.schema,'phase35-f-export-v3');
    assert.deepEqual(dimensions(await restore(exportedLegacy)),first);
    const heldChild=await capture();
    assert.deepEqual(dimensions(await restore(heldChild)),first);
    assert.equal(heldChild.state.restore.image.legacySchema,v2.schema);
    await restore(saved);
    redraw();await drain(ui.session);
    assert.equal(display().status,'confirmed');
    const ordinary=await capture();
    assert.equal(ordinary.state.restore,null);
    assert.deepEqual(dimensions(ordinary.state),normal);
    assert.deepEqual(ordinary.state.pose.view[3],[0,0,0,1]);
    assert.deepEqual(ordinary.state.projectionWords.slice(12,28),v2.state.projectionWords.slice(12,28));
    assert.deepEqual(dimensions(await restore(ordinary)),normal);
    await restore(saved);fire('undoPose');await drain(ui.session);
    assert.deepEqual(dimensions(display().request.state),normal);
    assert.equal(display().request.state.pose.view[3][3],1);
    await ui.close();

    const reject=(record,change)=>{
      const bad=structuredClone(record);change(bad.state);
      assert.throws(()=>reopen(bad,raw,reference));
    };
    reject(exportedLegacy,s=>s.pose.view[3][0]=1e-50);
    reject(heldChild,s=>s.pose.view[3][3]=1.001);
    reject(oldSave,s=>s.pose.view[3][0]=1e-50);
    reject(oldSave,s=>s.pose.view[3][3]=1.001);
    reject(oldSave,s=>s.pose.view[0][0]+=1);
    reject(oldSave,s=>s.pose.position[0]+=1);
    reject(oldSave,s=>s.projectionWords[13]^=1);
    reject(oldSave,s=>s.source.version='different');
    reject(saved,s=>s.resume.initial.view[3][3]=v2.state.pose.view[3][3]);
    reject(ordinary,s=>s.pose.view[3][3]=v2.state.pose.view[3][3]);
    const external=JSON.parse(await readFile(cameraPath));
    external.camera.values.world_view_transform[3][3]=v2.state.pose.view[3][3];
    assert.throws(()=>cameraInput(external),/回転・中心/);
    report('legacyReopen',{first,normal,original:v2.state.pose.view[3],held:saved.names,
      resumed:ordinary.names,undo:true,syntheticCopy:true});
  }
}else{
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
assert.match(html,/@media\(max-width:56rem\)/);
assert(!el('lensfx')&&!el('time2')&&!el('shape')&&!el('color'));
assert.equal(el('instant').type,'number');
assert.equal(el('time').type,'range');
const focus=gate(),prepare=gate();
t.hooks.map=k=>k==='focus'?focus.promise:null;
let n=0;t.hooks.terminal=()=>++n===1?prepare.promise:null;
const normal=await start();await normal.ready;
const c=normal.session;
assert(c,el('info').textContent);
await until(()=>t.events.includes('present'));
assert(!c.display);prepare.resolve();await drain(c);
assert(c.display.confirmed);
assert.deepEqual([...new Uint32Array(t.byName.values.data).slice(0,4)],[3,1,2,0]);
assert(!globalThis.phase35Observation);
down();move(10);focus.resolve();await drain(c);await tick();
assert.equal(c.pose.target,null);assert.equal(c.pose.source,'free-three');
active().onlostpointercapture(mouse);await drain(c);const released=c.last;up();assert.equal(c.last,released);
fire('resetCam');await drain(c);
assert.equal(c.pose.source,'attached-runtime');
change('stride',0);assert.match(el('localError').textContent,/未反映/);
assert.equal(c.requested.render.stride,8);
change('stride',3);change('maxVisible',1);change('renderScale',50.1);
assert.match(el('proposal').textContent,/丸め/);fire('acceptProposal');
await drain(c);
assert.deepEqual([c.display.out.width,c.display.out.height],[641,361]);
assert.equal(c.display.request.state.render.K,11);
assert.equal(new Uint32Array(t.byName.values.data)[0],0);
const snap=c.display.request.state;assert(Object.isFrozen(snap.pose.view[0]));
fire('editMotion');change('playbackStride',3);change('playbackMaxVisible',200000);change('playbackRenderScale',75);change('interactionRenderScale',50);fire('applyMotion');
fire('fullMode');await drain(c);
assert.equal(c.display.request.state.resume.display.resolution.linearScale,.501);
fire('nativeSize');await drain(c);
const show=()=>c.display.request.state,eff=()=>show().quality.effectiveConfig;
const triple=()=>[eff().stride,eff().maxVisible,eff().renderScale];
assert.deepEqual(triple(),[1,null,1]);
el('playbackStride').value='7'; // uncommitted draft
play();await drain(c);assert.deepEqual(triple(),[3,200000,.75]);
down();move(20);await drain(c);assert.deepEqual(triple(),[8,30000,.5]);
up();await drain(c);assert.deepEqual(triple(),[3,200000,.75]);
now+=500;play();await drain(c);assert.deepEqual(triple(),[1,null,1]);
assert.equal(show().selected,17.1); // 16.6 + 500 ms at 1x
play();down();move(30);await drain(c);
now+=100;play();await drain(c);
assert.deepEqual(triple(),[8,30000,.5]);assert(Math.abs(show().selected-17.2)<1e-12);
move(50);const pose=c.pose;up();await drain(c);
assert.deepEqual(triple(),[1,null,1]);assert(Math.abs(show().selected-17.2)<1e-12);assert.deepEqual(show().pose,pose);
assert(c.display.confirmed);
play();el('time').value='4.56';el('time').oninput();await drain(c);
assert(!c.clock.playing);assert.equal(show().selected,4.56);assert(eff().interactionActive);
el('time').onblur();const afterBlur=c.last;el('time').onchange();
assert.equal(c.last,afterBlur);await drain(c);assert(c.display.confirmed);
// Feed the 150 ms wheel deadline explicitly. CPU rendering may itself take
// longer than the gesture, so both orders are legal and need distinct checks.
function wheelEvent(){
  const native=globalThis.setTimeout;
  let expire;
  try{
    globalThis.setTimeout=(fn,ms)=>{assert.equal(ms,150);expire=fn;};
    active().onwheel({deltaY:1,preventDefault(){}});
  }finally{globalThis.setTimeout=native;}
  assert.equal(typeof expire,'function');
  return expire;
}
down();const staleEnd=wheelEvent(),end=wheelEvent();up();staleEnd();await drain(c);
assert(eff().interactionActive);now+=150;end();await drain(c);assert(c.display.confirmed);
down();const fastEnd=wheelEvent();up();now+=150;fastEnd();await drain(c);
assert(c.display.confirmed&&!eff().interactionActive);assert.equal(c.display.request.reason,'wheel-end');
fire('editMotion');change('interactionStrideInherit',true);change('interactionMaxVisibleInherit',true);
change('interactionRenderScaleInherit',true);fire('applyMotion');
down();move(4);await drain(c);assert.deepEqual(triple(),[1,null,1]);
fire('editMotion');change('useInteractionOverride',false);fire('applyMotion');await drain(c);
assert(show().quality.activity.interaction&&!eff().interactionActive);
up();await drain(c);
report('overlap',{bothOrders:true,selected:show().selected,unchangedInput:writes('mother'),confirmed:c.display.confirmed});

// Same-epoch progress cannot be starved by later input. Stop invalidates the preceding publication.
const first=gate(),second=gate();let pending=[first,second];
t.hooks.terminal=()=>pending.shift()?.promise;
const before=c.sequence;
down();raf();await tick();const lead=c.last;
for(let i=0;i<50;i++)move(1+i);
const latest=c.last;
first.resolve();await tick();
assert.equal(c.sequence,before+1);assert.equal(c.display.request.id,lead);
second.resolve();await drain(c);assert.equal(c.sequence,before+2);assert.equal(c.display.request.id,latest);
up();await drain(c);
const gateStop=gate();t.hooks.terminal=()=>gateStop.promise;
const prior=c.sequence;play();raf();await tick();now+=50;raf();play();gateStop.resolve();
await drain(c);assert.equal(c.sequence,prior+1);assert.equal(c.display.request.reason,'stop');
assert.equal(writes('mother'),1);assert.equal(opens,1);
report('coalescing',{lead,latest,stop:c.display.request.id});
const oldSurface=c.display;
const steadyC=writes('admitted');
const queuedDraw=gate();let gateOnce=true;
t.hooks.terminal=()=>{if(gateOnce){gateOnce=false;return queuedDraw.promise;}};
seek(22);await tick();assert.equal(c.display,oldSurface);
const saveMap=gate();t.hooks.map=k=>k==='save'?saveMap.promise:null;
const task=save();await save();assert(el('continuousSave').disabled);
queuedDraw.resolve();await drain(c);seek(24);await drain(c);
assert.equal(writes('admitted'),steadyC);
assert.equal(oldSurface.out.texture,c.display.out.texture);assert.notEqual(oldSurface.out.write,c.display.out.write);
assert.throws(()=>c.graph.copy(oldSurface.out,oldSurface.request.state.render));
const oldDevice=t;t=transport();navigator.gpu=t.gpu;
const replacing=fire('adoptedScene');await tick();assert(!normal.session&&!oldDevice.byName.save.dead);
saveMap.resolve();await Promise.all([task,replacing]);checkReleased(oldDevice);
assert.equal(downloads.length,2);
const saved=JSON.parse(await downloads.find(([name])=>name.endsWith('.json'))[1].text());
assert(saved.pendingAtPress);assert.equal(saved.id,oldSurface.request.id);assert.equal(saved.write,oldSurface.out.write);
const c2=normal.session;await drain(c2);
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
const settle=async()=>{await drain(s);assert(!s.problem,s.problem);};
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
  assert.equal(data.schema,'phase35-f-save-v6');assert.equal(data.write,d.out.write);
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
fire('nativeSize');await drain(s);
assert.match(s.problem,/allocation injected/);assert.strictEqual(s.display,keep);assert(!keep.out.texture.dead);
assert.equal((await s.graph.copy(keep.out,keep.request.state.render)).length,640*360*4);
t.device.createTexture=oldCreate;
const waiting=gate();let held=false;
t.hooks.scope=kind=>{if(kind==='validation'&&!held){held=true;return waiting.promise;}};
// After failed growth Design2 restores the last working quality.
// Request 1x explicitly so subsequent seeks exercise the pending growth.
assert.equal(el('renderScale').value,'50');
const beforeGrowth=writes('frame');fire('nativeSize');await tick();assert(held);
seek(4);seek(8);seek(16.6);waiting.resolve(null);await settle();
assert.equal(writes('frame'),beforeGrowth+1);assert.equal(s.display.request.state.selected,16.6);
assert(!raw.dead);assert.equal(t.byName.mid.w,1280);
assert.equal(t.resources.filter(r=>r.label.startsWith('native')&&!r.dead).length,2);
const q3=await capture();assert(q3.confirmed&&q3.state.render.M===32);
assert.deepEqual([...new Uint32Array(t.byName.values.data).slice(0,8)],[1,2,3,4,5,7,15,31]);
change('renderScale',50.1);await settle();
const holdMap=gate();t.hooks.map=k=>k==='save'?holdMap.promise:null;
const odd=s.display;
const oddRecord=await capture(async()=>{
  seek(33);await settle();assert.equal(new Uint32Array(t.byName.args.data)[1],0);
  seek(32);await settle();assert.strictEqual(s.display.out.texture,odd.out.texture);
  holdMap.resolve();
});
assert.deepEqual([oddRecord.copy.width,oddRecord.copy.height,oddRecord.copy.pitch],[641,361,2816]);
seek(16.6);fire('editMotion');change('playbackStride',3);change('playbackMaxVisible',1);change('playbackRenderScale',100);fire('applyMotion');
play();await settle();
const lastPresented=s.display;
change('rate',.5);change('maxFps',30);
assert.strictEqual(s.display,lastPresented);
const mid=await capture(async()=>{change('rate',4);change('maxFps',60);});
assert.deepEqual(mid.state.resume.transport,{rate:.5,maxFps:30});
assert.equal(mid.state.selected,16.6);assert(!mid.pendingAtPress);
assert(mid.preview&&!mid.confirmed&&mid.state.render.stride===3&&mid.state.render.M===1);
play();await settle();change('stride',17);await settle();
const stored=localStorage.getItem(fKey);
await pick([jsonFile(mid)]);await settle();
assert.equal(s.display.status,'restored');assert(!s.clock.playing);
assert.equal(s.display.request.state.render.stride,3);
assert.equal(localStorage.getItem(fKey),stored);
assert.deepEqual(s.transport,{rate:.5,maxFps:30});
const again=await capture();
assert.deepEqual(again.state.resume.transport,mid.state.resume.transport);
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
for(const [patch,expected] of [[{rate:0,maxFps:60},{rate:1,maxFps:60}],
    [{rate:4,maxFps:true},{rate:4,maxFps:'auto'}],[undefined,{rate:1,maxFps:'auto'}]]){
  const bad=structuredClone(mid);bad.state.resume.transport=patch;
  await pick([jsonFile(bad)]);await settle();
  assert.deepEqual(s.transport,expected);assert(!s.clock.playing);assert.equal(s.display.status,'restored');
}
const wrong=structuredClone(mid);
wrong.state.source.timeScale.secondsPerUnit=.001;
await pick([jsonFile(wrong)]);await settle();
assert.equal(s.source.timeScale.kind,'unknown');assert.equal(s.source.adjustments.clock.value.secondsPerUnit,null);
delete wrong.state.source.timeScale;
await pick([jsonFile(wrong)]);await settle();assert.equal(s.source.timeScale.kind,'adopted');
const delayedResume=gate();t.hooks.terminal=()=>delayedResume.promise;
await pick([jsonFile(mid)]);await tick();change('maxFps',60);delayedResume.resolve();await settle();
assert.deepEqual(s.transport,{rate:.5,maxFps:60});assert(s.held);
const heldDisplay=s.display;
change('maxFps','auto');assert(s.held);assert.strictEqual(heldDisplay,s.display);
play();now+=2000;await settle();assert.equal(s.display.request.state.selected,17.6);
play();await settle();change('rate',1);
const pause=gate();t.hooks.terminal=()=>pause.promise;
await pick([jsonFile(mid)]);await tick();seek(33);pause.resolve();await settle();
assert.equal(s.display.status,'confirmed');assert.equal(s.display.request.state.selected,33);
assert.equal(writes('mother'),1);
report('v6',{saves,odd:oddRecord.copy,active:s.display.request.id,oneRead:true,restoreInterrupted:true});

// Retire the GPU after the CPU copy, independently of PNG generation.
pngWait=gate();const queued=save();
await until(()=>t.byName.save.dead);
const owner=t;
t=transport();navigator.gpu=t.gpu;
await fire('adoptedScene');await drain(app.session);checkReleased(owner);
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
const firstSession=beforeReady.session;await drain(firstSession);
assert.equal(firstSession.display.request.state.render.stride,6);
assert.equal(firstSession.display.request.state.selected,19);
assert.equal(firstSession.pose.source,'free-three');
assert.deepEqual(restoreQuality(localStorage).base,{stride:8,maxVisible:30000,renderScale:.5});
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
await pick([pop,pop]);assert(local.session?.display);assert.equal(oldOwner.hooks.destroyed,undefined);
t=transport();navigator.gpu=t.gpu;await pick([pop,cam]);await drain(local.session);
assert.deepEqual(sliced,[[0,128]]);assert.equal(local.session.source.bytes,fixture.length);
assert.equal(local.session.source.rows,32);assert.equal(local.session.source.origin,'file');
checkReleased(oldOwner);
const live=()=>local.session,currentState=()=>live().display.request.state;
const resolve=async()=>{await drain(live());assert(!live().problem,live().problem);};
const countBefore=opens,startDisplay=live().display;
const reload=settings({backgroundGray:96});
for(const docs of [[reload,reload],[jsonFile({...camera,schema:'unknown'})],[jsonFile({...camera,state:{}})],
  [jsonFile({kind:'viewer-settings',version:2,...camera})],[jsonFile({schema:'phase35-f-save-v5',camera})],
  [settings({unknown:0})],[settings({resolution:{mode:'fit',linearScale:.5,framing:'input',linearCap:1}})],
  [jsonFile(saved),reload],[settings({backgroundGray:45},{target:{sample:'view04'},source:'x',world:'source-z-up'})]]){
  await pick(docs);await resolve();assert.strictEqual(live().display,startDisplay);
}
const target={name:pop.name,rows:32,bytes:pop.size},descr={target,source:'lab',clock:{origin:10,divisor:2,range:[10,76],unit:'u'}};
seek(1.5);await resolve();
await pick([settings({backgroundGray:24},descr)]);await resolve();assert.match(el('info').textContent,/corrects/);
assert.equal(currentState().selected,1.5);
await pick([settings({backgroundGray:24},{...descr,corrects:['clock']})]);
assert.equal(live().prefs.backgroundGray,0);
await fire('acceptProposal');await resolve();
assert.equal(currentState().dataset,1.5);assert.equal(currentState().selected,13);assert.equal(currentState().unit,'u');
el('time0').value='14';el('time1').value='16';fire('setTime');await resolve();
assert.equal(currentState().selected,14);assert.equal(currentState().dataset,2);
const sameClock=live().clock,oldPose=live().pose;
play();await resolve();
const delayed=gate();
let reads=0;
const lateSettings=pick([{name:'prefs.json',text:async()=>{reads++;await delayed.promise;
  return '{"kind":"viewer-settings","version":1,"display":{"shDegree":2},"display":{"sampling":{"stride":3,"maxVisible":null},"backgroundGray":0,"backgroundGray":128}}';}}]);
change('stride',4);delayed.resolve();await lateSettings;await resolve();
assert.equal(reads,1);assert.equal(live().prefs.sampling.stride,4);assert.equal(currentState().render.gray,128);
assert.strictEqual(live().clock,sameClock);assert(sameClock.playing);assert.strictEqual(live().pose,oldPose);
fire('showDisplay');fire('editMotion');change('interactionRenderScale',25);
await pick([settings({interaction:{enabled:true,stride:8,maxVisible:30000,normalRatio:.8}})]);
fire('applyMotion');assert.match(el('localError').textContent,/編集/);
fire('undoEdit');assert.equal(el('interactionRenderScale').value,'80');fire('back');
const cancelText=gate();
const cancelledText=pick([{name:'cancel.json',text:async()=>{await cancelText.promise;return reload.text();}}]);
fire('cancelFiles');cancelText.resolve();await cancelledText;assert.equal(live().prefs.backgroundGray,128);
const heldSetting=gate();
const late2=pick([{name:'older.json',text:async()=>{await heldSetting.promise;return reload.text();}}]);
await pick([settings({sampling:{stride:3,maxVisible:null},backgroundGray:255})]);heldSetting.resolve();
await late2;await resolve();assert.equal(currentState().render.gray,255);
fire('showDisplay');fire('editMotion');change('interactionRenderScale',50);
const activeBefore=live().last;
fire('showSettings');fire('exportSettings');
const exported=JSON.parse(await downloads.at(-1)[1].text());
assert.deepEqual(Object.keys(exported),['kind','version','display','transport']);
assert.equal(exported.display.sampling.maxVisible,null);assert.equal(exported.display.interaction.normalRatio,.8);
assert.equal(live().last,activeBefore);assert.equal(opens,countBefore);
await pick([settings({backgroundGray:'reset',sampling:{stride:'4',maxVisible:40}})]);await resolve();
assert.equal(currentState().render.gray,0);assert.equal(live().prefs.sampling.stride,3);
await pick([jsonFile(exported)]);await resolve();assert.equal(currentState().render.gray,255);
assert.equal(localStorage.getItem('phase35-display-defaults-v1'),null);
el('backgroundGrayKeep').checked=true;fire('remember');fire('acceptProposal');
assert.deepEqual(JSON.parse(localStorage.getItem('phase35-display-defaults-v2')),{display:{backgroundGray:255}});
play();fire('showInfo');fire('undoInput');await fire('acceptProposal');await resolve();
assert.equal(currentState().selected,2);assert.equal(currentState().dataset,2);
const versioned=file('runtime.json',JSON.stringify({...camera,schema:'adopted-view-runtime-v1'}));
const explicit=settings({sampling:{stride:7,maxVisible:70}},{target,source:'lab',lengthUnit:'m'});
for(const files of [[explicit,pop,versioned],[pop,cam,explicit]]){
  const before=t;t=transport();navigator.gpu=t.gpu;await pick(files);await resolve();checkReleased(before);
  assert.equal(currentState().render.gray,255);assert.equal(currentState().render.stride,7);
  assert.equal(currentState().source.adjustments.lengthUnit.value,'m');
  assert.equal(currentState().unit,'単位不明');
}
fire('forget');assert.equal(localStorage.getItem('phase35-display-defaults-v2'),'{}');
const store=localStorage.setItem;localStorage.setItem=()=>{throw Error('denied');};
fire('forget');assert.match(el('info').textContent,/denied/);localStorage.setItem=store;
report('settings',{clock:13,dataset:1.5,partial:true,delayed:true,combined:true,explicitDefaults:true});
await local.close();checkReleased(t);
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
    const compatible={...src,shape:'cuda',colorKind:'dc',L:1,temporal:0,color:{active:[0,0],period:null},calibration:{lens:reference.lens},geometry:{formula:'cuda-conditional-4d-v1'},time:{initial:16.6,range:[0,33],unit:'s',origin:0,divisor:1}};
    const stub=mount({open:()=>({ready:Promise.resolve({source:compatible,reference,time:16.6,graph}),close(){}})});
    await stub.ready;await drain(stub.session);
    await pick([jsonFile(record)]);await drain(stub.session);
    assert.equal(stub.session.display.request.state.render.stride,1,el("info").textContent);
    assert.equal(stub.session.display.status,'restored');
    redraw();await drain(stub.session);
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
// Drive the ordinary HTML controls and assert elapsed time independently of the frame count.
install();
const timed=await boot();
{
  const c=timed.session,settings2=values=>jsonFile({kind:'viewer-settings',version:2,...values});
  const settle=async()=>{await drain(c);assert(!c.problem,c.problem);};
  const near=(a,b)=>assert(Math.abs(a-b)<1e-10,JSON.stringify([a,b]));
  const apply=async values=>{await pick([settings2(values)]);await fire('acceptProposal');await settle();};
  const sample={sample:'view04'},input={source:'test',target:sample,corrects:['clock']};
  const ms={origin:100,divisor:1000,range:[100,33100],unit:'ms',secondsPerUnit:.001};
  const state=()=>c.display.request.state;
  seek(10);await settle();play();await settle();
  const before=c.display,pose=c.pose,seq=c.last;
  const resources=t.resources.length,initialMother=writes('mother'),frameCount=writes('frame');
  now+=2000;change('rate',.5);change('maxFps',30);
  now+=2000;assert.equal(c.clock.value(now),13);assert.strictEqual(pose,c.pose);
  assert.strictEqual(c.display,before);assert.equal(c.last,seq);
  assert.deepEqual([t.resources.length,writes('mother'),writes('frame')],[resources,initialMother,frameCount]);
  change('rate','custom');el('rateInput').value='3.7';
  window.keydown({target:el('rateInput'),key:'Escape'});assert.equal(c.transport.rate,.5);
  assert.equal(el('rate').value,'0.5');
  for(const v of ['',0,-1,1e-10,2e6,'Infinity'])change('rateInput',v);
  assert.equal(c.transport.rate,.5);change('rateInput','1e-6');assert.equal(c.transport.rate,1e-6);
  change('rate',.5);
  await pick([settings2({transport:{maxFps:60,rate:0},display:{backgroundGray:128}})]);await settle();
  assert.equal(state().render.gray,128);assert.deepEqual(c.transport,{maxFps:60,rate:.5});
  const reading=gate(),late=pick([{name:'late.json',text:async()=>{
    await reading.promise;return settings2({transport:{maxFps:'auto',rate:.1}}).text();
  }}]);
  change('rate',.25);reading.resolve();await late;
  assert.deepEqual(c.transport,{rate:.25,maxFps:'auto'});assert(c.clock.playing);
  await pick([settings2({input:{target:sample,clock:ms},transport:{rate:4}})]);
  assert.equal(c.transport.rate,4);assert.equal(c.source.timeScale.kind,'adopted');
  await pick([settings2({input:{...input,clock:ms,target:{name:'mismatch',rows:1,bytes:80}},transport:{rate:2}})]);
  assert.equal(c.transport.rate,4);assert(c.clock.playing);
  await pick([settings2({input:{...input,clock:{...ms,secondsPerUnit:1}},transport:{rate:'reset'}})]);
  assert.equal(c.transport.rate,1);assert(c.clock.playing);assert.equal(c.source.timeScale.kind,'adopted');
  await pick([settings2({input:{source:'test',target:sample,clock:ms},transport:{rate:2}})]);
  assert(c.clock.playing);assert.equal(c.transport.rate,2);assert.equal(c.source.timeScale.kind,'adopted');
  await pick([settings2({input:{...input,clock:ms}})]);fire('cancelProposal');
  assert(c.clock.playing);change('rate',1);
  await apply({input:{...input,clock:ms}});
  assert(!c.clock.playing);assert.equal(state().selected,13100);assert.equal(state().dataset,13);
  play();now+=123.456;raf();await settle();
  near(state().selected,13223.456);assert.equal(state().effective,Math.fround(13.123456));
  const savedAt=downloads.length;await save();
  const dir=out+'/timing';await mkdir(dir);
  for(const [name,blob] of downloads.slice(savedAt))await writeFile(dir+'/'+name,new Uint8Array(await blob.arrayBuffer()),{flag:'wx'});
  const rec=JSON.parse(await downloads.slice(savedAt).find(([name])=>name.endsWith('.json'))[1].text());
  await pick([jsonFile(rec)]);await settle();assert(!c.clock.playing);assert.equal(c.source.timeScale.secondsPerUnit,.001);
  const k=state().selected;
  await apply({input:{...input,clock:{...ms,secondsPerUnit:null}}});
  assert.equal(state().selected,k);assert.equal(c.source.timeScale.kind,'unknown');
  play();now+=1000;play();await settle();near(state().selected,k+1);
  await apply({input:{...input,clock:'reset'}});
  assert.equal(c.source.timeScale.kind,'adopted');
  const wrongAxis=structuredClone(rec);wrongAxis.state.options.timing.unit='s';wrongAxis.state.unit='s';
  const visible=c.display;await pick([jsonFile(wrongAxis)]);await settle();assert.strictEqual(c.display,visible);
  const edit=el('instant');
  seek(2.123456789123);await settle();
  document.activeElement=edit;edit.onfocus();assert.equal(+edit.value,2.123456789123);
  document.activeElement=null;edit.onblur();assert.equal(c.clock.value(now),2.123456789123);
  // Model the browser's focus and change order. A select call alone cannot prove native selection.
  const seed=12.135420000001789,selections=[];
  edit.select=()=>selections.push(edit.value);
  const tab=(from,extra={})=>window.keydown({key:'Tab',target:from,preventDefault:()=>assert.fail('Tab blocked'),...extra});
  const cleared=()=>{for(const name of ['focus','keyup','pointerdown','blur'])assert.equal(window[name],undefined);};
  function focusTime(byTab){
    const count=selections.length,value=String(c.clock.value(now));
    document.activeElement=edit;window.focus?.({target:edit});edit.onfocus();
    assert.equal(edit.value,value);assert.deepEqual(selections.slice(count),byTab?[value]:[]);cleared();
  }
  function leave(changed=false){
    document.activeElement=null;
    if(changed)edit.onchange();
    edit.onblur();window.focus?.({target:el('time')});cleared();
  }
  for(const time of [seed,10]){
    seek(time);await settle();
    const frame=c.display,id=c.last;
    for(const shiftKey of [false,true]){
      tab(shiftKey?el('timeOptions'):el('time'),{shiftKey});focusTime(true);
      tab(edit,{shiftKey});leave();
      assert.equal(c.clock.value(now),time);assert.equal(c.last,id);assert.strictEqual(c.display,frame);
    }
  }
  seek(seed);await settle();
  for(const cancelTab of [()=>window.focus({target:el('rate')}),()=>window.keyup({key:'Tab'}),
    ()=>window.pointerdown({target:edit}),()=>window.blur({target:window}),()=>window.keydown({key:'ArrowLeft'})]){
    tab(el('time'));cancelTab();cleared();focusTime(false);leave();
  }
  for(const flag of ['defaultPrevented','isComposing','ctrlKey','altKey','metaKey']){
    tab(el('time'),{[flag]:true});cleared();focusTime(false);leave();
  }
  const beforeInvalid=c.last;
  tab(el('time'));focusTime(true);edit.value='3';window.keydown({key:'Escape',target:edit});
  assert.equal(edit.value,String(seed));leave();
  for(const value of ['','34']){
    focusTime(false);edit.value=value;leave(true);assert.match(el('info').textContent,/未反映/);
  }
  assert.equal(c.last,beforeInvalid);assert.equal(c.clock.value(now),seed);
  focusTime(false);edit.value=edit.value.replace(/^12/,'10');leave(true);await settle();
  assert.equal(state().selected,10.135420000001789);
  for(const shiftKey of [false,true]){
    seek(seed);await settle();
    const id=c.last;
    tab(shiftKey?el('timeOptions'):el('time'),{shiftKey});focusTime(true);
    edit.value='10';tab(edit);leave(true);await settle();
    assert.equal(c.last,id+1);assert.equal(state().selected,10);assert.equal(c.display.request.reason,'seek');
  }
  play();await settle();now+=125;
  tab(el('time'));focusTime(true);edit.value='4.25';
  const count=selections.length;
  now+=250;raf();await settle();
  assert(c.clock.playing);assert.equal(edit.value,'4.25');assert.equal(selections.length,count);
  const lastPlaying=c.last;
  let prevented=false;
  edit.blur=()=>leave(true);
  window.keydown({target:edit,key:'Enter',preventDefault:()=>{prevented=true;}});
  await settle();assert(prevented&&!c.clock.playing);assert.equal(state().selected,4.25);
  assert.equal(c.last,lastPlaying+1);assert.equal(c.display.request.reason,'seek');
  report('instant',{nativeSelectionTested:false,selections,partial:10.135420000001789,playingCommit:state().selected});
  el('time0').value=el('time1').value='2';fire('setTime');await settle();
  assert(el('play').hidden&&!c.clock.playing);assert.equal(state().selected,2);
  el('time1').value='8';fire('setTime');await settle();
  assert(!el('rateField').hidden);play();now+=1000;play();await settle();near(state().selected,3);
  el('rateKeep').checked=true;change('rate',2);fire('remember');fire('acceptProposal');
  assert.deepEqual(JSON.parse(localStorage.getItem('phase35-display-defaults-v2')),{transport:{rate:2}});
  change('rate',1);assert.equal(writes('mother'),1);
  const prior=c.display,failure=gate();
  t.hooks.terminal=()=>failure.promise;
  play();raf();await tick();now+=91;raf();change('rate',.25);
  failure.reject(Error('slow draw failure'));await drain(c);
  assert(!c.clock.playing);assert.strictEqual(c.display,prior);assert.equal(c.transport.rate,.25);
  assert.match(c.problem,/slow draw failure/);
  report('transport',{independent:true,delayed:true,ms:k,reset:true,zeroWidth:true});
  tab(el('time'));assert(window.focus);
  await timed.close();cleared();
}
checkReleased(t);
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

}

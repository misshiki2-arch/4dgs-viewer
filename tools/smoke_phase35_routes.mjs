import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const page=pathToFileURL('build/viewer/4dgs_gpu_viewer.html');
const html=await readFile(page,'utf8');
const [,entry]=html.match(/<script type="module">\s*import\('([^']+)'\)/);
const {start}=await import(new URL(entry,page));
const profile='?adoptedProfile=adopted-b-continuous';
const choices=['fixed-full','manual-full','fixed-range','interactive-range'];
const reference='4dgs_gpu_reference.html';
const sh2='?viewerRuntime=webgpu&gpuCandidateRuntime=cpu-reference&webgpuBackendMode=webgpu-exclusive'+
  '&webgpuBackendImplementation=webgpu-tile-compositor-frame-implementation'+
  '&webgpuAllowViewerCanvasPresentation=true&webgpuBackendViewerLoopHook=true';
const errors=['?adoptedProfile=','#phase35','?viewerRuntime=webgpu','?unknown=1','?x=1&adoptedProfile=adopted-b-continuous#phase35',
  profile+'&adopted%50rofile=adopted-b-continuous#phase35',profile+'#other',profile+'#phase35-eval-onX',
  '?adoptedProfile=adopted-b-manual-full#phase35','?viewerRuntime=webgl2&x=1',sh2+'&viewerRuntime=webgpu',
  sh2.replace('true','false'),'?viewerRuntime=webgl2#phase35-eval'];
assert(!html.includes(reference));
assert.match(html,/<fieldset id="controls" disabled>/);
assert.match(html,/\.then\(\(\{start\}\) => start\(\)\)\.catch/);
const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
for(const k of ['continuousWork','continuousRun','useSH','bgGray','fullManualPanel','drop'])assert(!ids.has(k));
for(const k of ['adoptedScene','controls','info'])assert(ids.has(k));
const nodes={controls:{disabled:true},info:{replaceChildren(...args){this.message=args;}}};
globalThis.document={getElementById:id=>nodes[id],createElement:name=>({name})};
for(const key of ['localStorage','navigator','Worker','fetch']){
  Object.defineProperty(globalThis,key,{get(){assert.fail('early '+key);},configurable:true});
}
const refused=[...errors,...choices.map(k=>'?adoptedProfile=adopted-b-'+k),profile,
  profile+'#continuous-diagnostics','?viewerRuntime=webgl2',sh2,profile+'#phase35',
  profile+'#phase35-eval-on',profile+'#phase35-eval','#unknown','?adopted%50rofile=x'];
for(const spec of refused){
  globalThis.location=new URL(spec,page);
  const original=location.href;
  nodes.info.message=null;
  assert.equal(await start(),undefined);
  assert.equal(location.href,original);
  assert(nodes.controls.disabled);
  const [notice,link]=nodes.info.message;
  assert.match(notice,/対象外/);
  assert.equal(link.name,'a');
  assert.equal(new URL(link.href,page).href,page.href);
}
const [save,camera]=process.argv.slice(2);
const record=JSON.parse(await readFile(save)),{state}=record;
const {cameraInput}=await import(new URL('./js/phase35_f/camera.js',page));
const {restoredSettings,selection}=await import(new URL('./js/phase35_f/selection.js',page));
const referenceCamera=cameraInput(JSON.parse(await readFile(camera)));
const {adopted}=await import(new URL('./js/phase35_f/input.js',page));
const {population}=await selection([{name:'saved.json',text:()=>readFile(save,'utf8')}],()=>true);
assert.equal(population,adopted.population);
assert.equal(state.source.version,null);
assert.equal(state.source.camera,adopted.camera);
const settings=restoredSettings(record,state.source,referenceCamera);
assert.deepEqual(settings.quality.configured.base,{stride:32,maxVisible:30000,renderScale:0.25});
for(const field of ['name','camera','version','N','rows','modified','stride','partial']){
  assert.throws(()=>restoredSettings(record,{...state.source,[field]:'other'},referenceCamera));
}
assert.throws(()=>restoredSettings(record,state.source,{lens:{fx:0}}));
const bad=structuredClone(state);
bad.projection[0]++;
assert.throws(()=>restoredSettings({...record,state:bad},state.source,referenceCamera));
const optional=['rowStart','rowRule','background','sh','presentation','filter'];
const earlier=structuredClone(state);
for(const k of optional){
  assert(Object.hasOwn(state.render,k));
  const changed=structuredClone(state);
  changed.render[k]=k==='sh'?'SH2':null;
  assert.throws(()=>restoredSettings({...record,state:changed},state.source,referenceCamera),new RegExp(k));
  delete earlier.render[k];
}
assert.deepEqual(restoredSettings({...record,state:earlier},state.source,referenceCamera),settings);
for(const bad of [{name:'old.json',text:async()=>'{"state":{},"schema":"old-save"}'},{name:'image.png'}])
  await assert.rejects(selection([bad],()=>true),/F保存/);
console.log(JSON.stringify({refused:refused.length,optional,
  savedTime:state.selected,savedSettings:settings.quality.configured,restoredMetadataOnly:true}));

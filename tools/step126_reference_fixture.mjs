// Real, index-verified camera metadata; three synthetic population rows. The
// saved focus replaces ONLY the expensive scan at its existing finishing seam.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {webcrypto,createHash} from 'node:crypto';
import {bundleFixture} from './step21_adopted_bundle_fixture.mjs';
export const root=resolve('demo/js'),copy=structuredClone;
export const referenceRoot='/home/demo/work/reports/corrected-4dgs/phase4/step20/step20-implement1/reference-run/bundle';
export const focusPath='/home/demo/work/reports/webgpu-4dgs-viewer/phase3/step126/step126-implement1/full-focus-cpu.json';
export const identity=b=>({size:b.byteLength,sha256:createHash('sha256').update(new Uint8Array(b)).digest('hex')});
const indexBytes=await readFile(referenceRoot+'/index.json'),index=JSON.parse(indexBytes);
export const runtimes={};
for(const id of ['01','04','07']) {
  const member=`references/${id}/runtime.json`,bytes=await readFile(referenceRoot+'/'+member);
  assert.deepEqual(identity(bytes),index.members[member]);runtimes[id]=JSON.parse(bytes);
}
const focusBytes=await readFile(focusPath);
export const savedFocus=JSON.parse(focusBytes);
export const evidence={index:identity(indexBytes),runtimes:Object.fromEntries(['01','04','07'].map(id=>[id,index.members[`references/${id}/runtime.json`]])),
  focus:identity(focusBytes),scope:'real camera metadata; synthetic three-row CPU transport; saved focus consumption, no rescan'};
const fixture=bundleFixture(({manifest})=>{
  for(const id of ['01','04','07']) {
    const r=manifest.references[Number(id)],actual=runtimes[id];
    r.frame=copy(actual.frame);r.camera=copy(actual.camera);
    r.native.scalars=copy(actual.native.scalars);r.native.matrices=copy(actual.native.matrices);
    manifest.input.selected.representatives[Number(id)]=copy(actual.frame);
  }
});
const scope={id:'synthetic-real-camera-full',input:{baseUrl:'/synthetic-bundle/',authority:fixture.authority,selection:fixture.selection},rows:3,
  frame:runtimes['04'].frame,mathVersion:'cuda-aligned-composite-v1',
  depthOrder:'positive-depth-ascending-source-index-ascending-v2',sortAlgorithm:'bounded-global-bitonic-stage-v2-depth-ascending-source-index'};
const scopeId=createHash('sha256').update(JSON.stringify(scope)).digest('hex');
const raf=[];
export const context=vm.createContext({console,crypto:webcrypto,TextEncoder,TextDecoder,URL,URLSearchParams,
  ArrayBuffer,DataView,Float32Array,Float64Array,Uint32Array,Int32Array,Uint8Array,Uint8ClampedArray,
  setTimeout,clearTimeout,structuredClone,performance,requestAnimationFrame:fn=>raf.push(fn),
  location:{href:'http://cpu.invalid/'},window:{devicePixelRatio:1,location:{href:'http://cpu.invalid/',search:''}},document:{baseURI:'http://cpu.invalid/'},
  fetch:async url=>{const name=new URL(url,'http://cpu.invalid').pathname.split('/synthetic-bundle/')[1];
    return new Response(fixture.files.get(name)??null,{status:fixture.files.has(name)?200:404});}});
context.hostClone=structuredClone;context.hostPrototype=Object.prototype;
context.structuredClone=vm.runInContext(`x=>{const y=hostClone(x);function visit(v){if(v&&typeof v==='object'){
 if(Array.isArray(v))Object.setPrototypeOf(v,Array.prototype);else if(Object.getPrototypeOf(v)===hostPrototype)Object.setPrototypeOf(v,Object.prototype);else return v;
 Object.values(v).forEach(visit);}return v;}return visit(y);}`,context);
const modules=new Map(),cameraPath=resolve(root,'common_4dgs_interactive_camera.js'),actualCameraPath=resolve(root,'step126_cpu_camera_actual.js');
async function moduleAt(path) {
  if(!modules.has(path))modules.set(path,(async()=>{
    let source=await readFile(path===actualCameraPath?cameraPath:path,'utf8');
    if(path===resolve(root,'common_4dgs_normal_adopted_scope.js'))source=`export const NORMAL_ADOPTED_SCOPE=${JSON.stringify(scope)};export const NORMAL_SCOPE_IDENTITY=${JSON.stringify(scopeId)};`;
    if(path===cameraPath)source=`export * from './step126_cpu_camera_actual.js';
      import {interactiveCameraFromFocus} from './step126_cpu_camera_actual.js';
      export async function initializeFullInteractiveCamera(raw,selection,time,reference,intrinsics){
        return {initial:interactiveCameraFromFocus(reference,intrinsics,${JSON.stringify(savedFocus.initial.focus)}),measurement:${JSON.stringify(savedFocus.measurement)}};}`;
    return new vm.SourceTextModule(source,{context,identifier:path});
  })());return modules.get(path);
}
const threeModule=resolve(process.env.VIEWER_CPU_THREE_ROOT || 'node_modules/three','build/three.module.js');
async function linker(name,ref) {return moduleAt(name==='three'?threeModule:resolve(dirname(ref.identifier),name));}
export async function load(path) {const m=await moduleAt(resolve(path));if(m.status==='unlinked')await m.link(linker);if(m.status==='linked')await m.evaluate();return m.namespace;}
export const three=await load(threeModule);
export async function setup() {
  const file=await load(root+'/viewer_file_io.js'),parser=await load(root+'/splat4d_parser_v2.js'),manual=await load(root+'/common_4dgs_full_manual.js');
  let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,onSceneLoaded:r=>raw=r,scheduleRender:()=>{throw Error('fallback');}});
  await io.loadStartup('adopted-b-manual-full');const session=await manual.createFullManualSession(raw,io.getLoadGeneration());
  return {raw,io,session};
}
export async function saveComparisonFixture(directory) {
  // Separate, explicitly synthetic publication. Never modify the real bundle.
  await mkdir(directory);
  for(const name of ['index.json','population.json',...['01','04','07'].map(id=>`references/${id}/runtime.json`)]) {
    const p=directory+'/'+name;await mkdir(dirname(p),{recursive:true});await writeFile(p,Buffer.from(fixture.files.get('bundle/'+name)),{flag:'wx'});
  }
  return {directory,index:fixture.authority.index,focusPath,focusIdentity:identity(focusBytes)};
}

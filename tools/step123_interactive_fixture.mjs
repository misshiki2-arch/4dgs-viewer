// CPU module graph, real parser/loader/policy/scheduler/saved consumer.
// Only trusted publication data and DOM/GPU external boundaries are fixtures.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {webcrypto,createHash} from 'node:crypto';
import {bundleFixture} from './step21_adopted_bundle_fixture.mjs';
// Interactive-only nonpolar capture camera: P=(-8,0,0), F=+X, screen up=+Z.
// The shared fixed-profile fixture and its projection tests remain unchanged.
const f=bundleFixture(({manifest})=>{
  const rows=[[0,-1,0,0],[0,0,-1,0],[1,0,0,8],[0,0,0,1]];
  const stored=rows[0].map((_,i)=>rows.map(row=>row[i]));
  for(const r of manifest.references){
    r.camera.values.world_view_transform=stored;r.camera.values.full_proj_transform=stored;
    r.camera.values.camera_center=[-8,0,0];
    r.native.matrices[13]=stored;r.native.matrices[14]=stored;r.native.matrices[22]=[-8,0,0];
  }
}),root=resolve(process.env.VIEWER_CPU_DEMO_ROOT || 'demo','js'),copy=structuredClone;
const scope={id:'synthetic-fixed',input:{baseUrl:'/synthetic-bundle/',authority:f.authority,selection:f.selection},rows:3,
  frame:['train',4,'images/view4.png',.5],mathVersion:'cuda-aligned-composite-v1',
  depthOrder:'positive-depth-ascending-source-index-ascending-v2',sortAlgorithm:'bounded-global-bitonic-stage-v2-depth-ascending-source-index'};
const scopeId=createHash('sha256').update(JSON.stringify(scope)).digest('hex');
const threeRoot = resolve(process.env.VIEWER_CPU_THREE_ROOT || 'node_modules/three');
const deliveryLib=process.env.VIEWER_CPU_DEMO_ROOT&&resolve(root,'../lib');
const threeModule = deliveryLib?resolve(deliveryLib,'three.module.js'):resolve(threeRoot,'build/three.module.js');
let reads=0;const raf=[];
// Partial app fixtures run the ordinary entry with no optional observer.
const context=vm.createContext({continuousDiagnostics:null,console,crypto:webcrypto,TextEncoder,TextDecoder,URL,URLSearchParams,
  ArrayBuffer,DataView,Float32Array,Float64Array,Uint32Array,Int32Array,Uint8Array,Uint8ClampedArray,
  setTimeout,clearTimeout,structuredClone,performance,requestAnimationFrame:fn=>raf.push(fn),
  fetch:async url=>{reads++;const path=new URL(url,'http://cpu.invalid').pathname.split('/synthetic-bundle/')[1];
    return new Response(f.files.get(path)??null,{status:f.files.has(path)?200:404});},
  location:{href:'http://cpu.invalid/'},window:{location:{href:'http://cpu.invalid/',search:''}},document:{baseURI:'http://cpu.invalid/'}});
// The host's structuredClone otherwise produces host-realm plain objects, unlike
// the single browser realm. Preserve the native clone and rehome only JSON data.
context.hostStructuredClone=structuredClone;
context.hostObjectPrototype=Object.prototype;
context.structuredClone=vm.runInContext(`value=>{
  const cloned=hostStructuredClone(value);
  function rehome(x){
    if(x&&typeof x==='object'){
      if(Array.isArray(x))Object.setPrototypeOf(x,Array.prototype);
      else if(Object.getPrototypeOf(x)===hostObjectPrototype)Object.setPrototypeOf(x,Object.prototype);
      else return x;
      Object.values(x).forEach(rehome);
    }return x;
  }return rehome(cloned);
}`,context);
const modules=new Map();
async function getModule(path){
  if(modules.has(path))return modules.get(path);
  // Cache before the asynchronous read: parallel imports must share WeakMap owners.
  const pending=(async()=>{
    let source=await readFile(path,'utf8');
    if(path===resolve(root,'common_4dgs_normal_adopted_scope.js'))source=`export const NORMAL_ADOPTED_SCOPE=${JSON.stringify(scope)};export const NORMAL_SCOPE_IDENTITY=${JSON.stringify(scopeId)};`;
    return new vm.SourceTextModule(source,{context,identifier:path,
      importModuleDynamically: (name, ref) => load(resolve(dirname(ref.identifier), name))});
  })();modules.set(path,pending);return pending;
}
async function linker(name,ref){
  if(name==='three')return getModule(threeModule);
  if(name==='https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js')
    return getModule(deliveryLib?resolve(deliveryLib,'OrbitControls.js'):resolve(threeRoot,'examples/jsm/controls/OrbitControls.js'));
  if(name.startsWith('node:')) {const api=await import(name);return new vm.SyntheticModule(Object.keys(api),function(){
    for(const key of Object.keys(api))this.setExport(key,api[key]);},{context});}
  return getModule(resolve(dirname(ref.identifier),name));
}
async function load(path){const m=await getModule(resolve(path));if(m.status==='unlinked')await m.link(linker);
  if(m.status==='linked')await m.evaluate();return m.namespace;}
const profile=await load(root+'/common_4dgs_interactive_profile.js'),parser=await load(root+'/splat4d_parser_v2.js');
const adopted=await load(root+'/common_4dgs_adopted_bundle.js'),policy=await load(root+'/common_4dgs_compositing_policy.js');
const query=await load(root+'/viewer_query_state.js'),file=await load(root+'/viewer_file_io.js');
const consumer=await load(root+'/common_4dgs_interactive_capture.js'),three=await load(threeModule);
const fixture=await load('tools/step21_adopted_bundle_fixture.mjs');
async function scene(){let raw;const io=file.createViewerFileIO({ui:{},parseArrayBuffer:parser.parseSplat4DV2,
  onSceneLoaded:r=>{raw=r;},scheduleRender:()=>{throw Error('unexpected fallback');}});
  await io.loadStartup(profile.INTERACTIVE_PROFILE);return {raw,io};}
async function setup(){const {raw,io}=await scene(),s=profile.createInteractiveSession(raw,io.getLoadGeneration()),i=s.initial;
  const camera=new three.PerspectiveCamera(i.fov,i.aspect,.01,5000);camera.position.fromArray(i.position);camera.up.fromArray(i.up);
  const controls={target:new three.Vector3(...i.target)};camera.lookAt(controls.target);s.observe(camera,controls,true);
  const a=adopted.adoptedFrameArguments(raw),input={...a,raw,backgroundGray:0,
    buildConfig:{...a.buildConfig,useRot4d:true,useNativeRot4d:true,useNativeMarginal:true}};
  return {raw,io,s,camera,controls,input};}
function snapshot(raw,t){const p=policy.resolveCompositingPolicy({interactiveScope:t,requestIdentity:t.requestIdentity});
  return fixture.readySnapshot(raw,{interactiveToken:t,compositingPolicy:policy.compositingExecutionEvidence(p,true,0,1280*720),
    frameFields:policy.compositingFrameFields(p)});}

export const wasModuleRequested = path => modules.has(resolve(path));
// An already loaded product implementation can be decorated at the VM import boundary.
export function provideCpuExports(path,exports) {
  modules.set(resolve(path),new vm.SyntheticModule(Object.keys(exports),function(){
    for(const [key,value] of Object.entries(exports))this.setExport(key,value);
  },{context}));
}
export {root,copy,context,raf,load,linker,setup,snapshot,profile,adopted,policy,query,consumer,three,reads};

import {fullCheck} from './common_4dgs_full_scene.js';
import {PRODUCTION_TILE_EXECUTION_PLAN_STATUS as STATUS,PRODUCTION_TILE_EXECUTION_PLAN_WORD as WORD} from './common_4dgs_production_tile_execution_plan_contracts.js';
const states=new WeakMap();
const sourceRead=`@group(0) @binding(0) var source:texture_2d<f32>;
fn readSource(i:u32)->vec4f {let w=textureDimensions(source).x;return textureLoad(source,vec2i(i32(i%w),i32(i/w)),0);}`;
function pipeline(device,code,entryPoint){return device.createComputePipeline({layout:'auto',compute:{module:device.createShaderModule({code}),entryPoint}});}
function group(device,p,entries){return device.createBindGroup({layout:p.getBindGroupLayout(0),entries:entries.map((resource,binding)=>({binding,resource}))});}
function dispatch(device,p,g,n){const e=device.createCommandEncoder(),pass=e.beginComputePass();pass.setPipeline(p);pass.setBindGroup(0,g);pass.dispatchWorkgroups(Math.ceil(n/64));pass.end();return e.finish();}

// Stable inclusive scan of the existing native valid predicate (encoded as
// positive radius). No candidate is chosen by atomic scheduling order.
export async function applyContinuousCap(device,destination,owner) {
  const n=destination.recordCount,m=destination.selection?.visibleLimit;
  if(!destination.writeTexture)return;
  fullCheck(!states.has(destination)&&m<n,'cap-state');
  const bytes=n*4;
  fullCheck(bytes<=device.limits.maxStorageBufferBindingSize&&bytes<=device.limits.maxBufferSize&&
    Math.ceil(n/64)<=device.limits.maxComputeWorkgroupsPerDimension,'cap-capacity');
  const a=owner.createBuffer({label:'continuous-cap-prefix-a',size:bytes,usage:GPUBufferUsage.STORAGE});
  const b=owner.createBuffer({label:'continuous-cap-prefix-b',size:bytes,usage:GPUBufferUsage.STORAGE});
  const init=pipeline(device,`${sourceRead}
@group(0) @binding(1) var<storage,read_write> ranks:array<u32>;
@compute @workgroup_size(64) fn initialize(@builtin(global_invocation_id) id:vec3u){if(id.x<${n}u){ranks[id.x]=select(0u,1u,readSource(id.x*3u).z>0.0);}}`,'initialize');
  const scan=pipeline(device,`@group(0) @binding(0) var<storage,read> input:array<u32>;
@group(0) @binding(1) var<storage,read_write> output:array<u32>;
@group(0) @binding(2) var<uniform> span:vec4u;
@compute @workgroup_size(64) fn prefix(@builtin(global_invocation_id) id:vec3u){let i=id.x;if(i>=${n}u){return;}
var v=input[i];if(i>=span.x){v+=input[i-span.x];}output[i]=v;}`,'prefix');
  owner.submitted();device.queue.submit([dispatch(device,init,group(device,init,[destination.writeTexture.createView(),{buffer:a}]),n)]);
  let read=a,write=b;
  for(let step=1;step<n;step*=2) {
    const span=owner.createBuffer({label:'continuous-cap-span',size:16,usage:GPUBufferUsage.UNIFORM,mappedAtCreation:true});
    new Uint32Array(span.getMappedRange()).set([step,0,0,0]);span.unmap();
    owner.submitted([read,write,span]);device.queue.submit([dispatch(device,scan,group(device,scan,[{buffer:read},{buffer:write},{buffer:span}]),n)]);
    [read,write]=[write,read];
  }
  const mask=pipeline(device,`${sourceRead}
@group(0) @binding(1) var<storage,read> ranks:array<u32>;
@group(0) @binding(2) var output:texture_storage_2d<rgba32float,write>;
@compute @workgroup_size(64) fn mask(@builtin(global_invocation_id) id:vec3u){let q=id.x;if(q>=${n}u){return;}
let width=textureDimensions(output).x;
for(var j=0u;j<3u;j++){let i=q*3u+j;var v=readSource(i);if(j==0u&&ranks[q]>${m}u){v.z=-1.0;}
textureStore(output,vec2i(i32(i%width),i32(i/width)),v);}}`,'mask');
  owner.submitted();device.queue.submit([dispatch(device,mask,group(device,mask,[destination.writeTexture.createView(),{buffer:read},destination.texture.createView()]),n)]);
  await device.queue.onSubmittedWorkDone();owner.completed();await owner.checkErrors();
  states.set(destination,{device,rank:read,owner});
}
export function requireContinuousCap(destination,device) {
  if(destination.writeTexture)fullCheck(states.get(destination)?.device===device,'cap-not-completed');
}
export function markContinuousCapCompleted(destination) {
  const s=states.get(destination);if(s)s.owner.completed([s.rank,destination.writeTexture,destination.texture]);
}
export function submitContinuousCapGate(device,destination,plan) {
  if(!destination.writeTexture)return;
  requireContinuousCap(destination,device);
  const s=states.get(destination),n=destination.recordCount,m=destination.selection.visibleLimit;
  const p=pipeline(device,`${sourceRead}
@group(0) @binding(1) var<storage,read> ranks:array<u32>;
@group(0) @binding(2) var masked:texture_2d<f32>;
@group(0) @binding(3) var<storage,read_write> plan:array<atomic<u32>>;
@compute @workgroup_size(64) fn validate(@builtin(global_invocation_id) id:vec3u){let q=id.x;if(q>=${n}u){return;}
let valid=readSource(q*3u).z>0.0;var previous=0u;if(q>0u){previous=ranks[q-1u];}
let width=textureDimensions(masked).x;let i=q*3u;let kept=textureLoad(masked,vec2i(i32(i%width),i32(i/width)),0).z>0.0;
if(ranks[q]!=previous+select(0u,1u,valid)||ranks[q]>${n}u||kept!=(valid&&ranks[q]<=${m}u)){
atomicStore(&plan[${WORD.status}u],${STATUS.executionFailure}u);}}`,'validate');
  s.owner.submitted([s.rank,destination.writeTexture,destination.texture]);
  device.queue.submit([dispatch(device,p,group(device,p,[destination.writeTexture.createView(),{buffer:s.rank},destination.texture.createView(),{buffer:plan}]),n)]);
}

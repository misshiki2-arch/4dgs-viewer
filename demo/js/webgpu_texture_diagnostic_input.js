// Diagnostic-owned resources only. The production writer/address and reader
// are shared; projected fixture values are inputs, never observed references.
import {tileInputTextureStoreWgsl, tileInputReadWgsl, tileInputReadLayout}
  from './webgpu_tile_input_storage.js';

export function prepareTextureDiagnosticInput({device,spec,buffer,owned,references,capacity}) {
  const width=spec.textureWidth,height=Math.ceil(spec.records.length*3/width);
  if (!Number.isInteger(device.limits.maxTextureDimension2D)||
      Math.max(width,height)>device.limits.maxTextureDimension2D||
      !(device.limits.maxStorageTexturesPerShaderStage>=1)||
      !(device.limits.maxSampledTexturesPerShaderStage>=1))
    throw Error('compositing-diagnostic:texture-limits');
  const texture=device.createTexture({label:'diagnostic-rgba32float-input',size:[width,height],
    format:'rgba32float',usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING});
  owned.push(texture);
  const writer=device.createShaderModule({label:'diagnostic-shared-tile-writer',code:`
@group(0) @binding(0) var<storage,read> sourceRows: array<vec4f>;
@group(0) @binding(1) var tileOutput: texture_storage_2d<rgba32float,write>;
@group(0) @binding(2) var<uniform> range: vec4u;
fn storeTile(index:u32,value:vec4f) { ${tileInputTextureStoreWgsl()} }
@compute @workgroup_size(64) fn writeDiagnosticRows(@builtin(global_invocation_id) id:vec3u) {
 if(id.x>=range.y){return;}
 for(var component=0u;component<3u;component++) {
  storeTile((range.x+id.x)*3u+component,sourceRows[id.x*3u+component]);
 }
}`});
  const writeLayout=device.createBindGroupLayout({entries:[
    {binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:'read-only-storage'}},
    {binding:1,visibility:GPUShaderStage.COMPUTE,storageTexture:{access:'write-only',format:'rgba32float'}},
    {binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform'}}]});
  const writePipeline=device.createComputePipeline({layout:device.createPipelineLayout({bindGroupLayouts:[writeLayout]}),
    compute:{module:writer,entryPoint:'writeDiagnosticRows'}});
  const submit=(pipeline,group,count)=>{
    const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass();
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(count/64));
    pass.end();device.queue.submit([encoder.finish()]);
  };
  const ranges=[];
  for(let start=0;start<spec.records.length;start+=spec.inputChunkSize) {
    const count=Math.min(spec.inputChunkSize,spec.records.length-start);
    const source=buffer(new Float32Array(spec.records.slice(start,start+count).flat()),GPUBufferUsage.STORAGE,'diagnostic-source-range');
    const params=buffer(new Uint32Array([start,count,0,0]),GPUBufferUsage.UNIFORM,'diagnostic-write-range');
    const group=device.createBindGroup({layout:writeLayout,entries:[
      {binding:0,resource:{buffer:source}},{binding:1,resource:texture.createView()},{binding:2,resource:{buffer:params}}]});
    submit(writePipeline,group,count);ranges.push({start,count});
  }
  // Each reference slot reads its row from the actual texture. CPU only supplies
  // tile membership/row addresses. Depth and sort key are NOT copied from spec.
  const observed=buffer(new Float32Array(capacity*12),GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC,'diagnostic-texture-observed');
  const params=buffer(new Uint32Array([capacity,0,0,0]),GPUBufferUsage.UNIFORM,'diagnostic-reference-count');
  const reader=device.createShaderModule({label:'diagnostic-texture-reference-reader',code:`
${tileInputReadWgsl(true)}
@group(0) @binding(1) var<storage,read_write> references: array<vec4f>;
@group(0) @binding(2) var<storage,read_write> observed: array<vec4f>;
@group(0) @binding(3) var<uniform> params: vec4u;
@compute @workgroup_size(64) fn readDiagnosticReferences(@builtin(global_invocation_id) id:vec3u) {
 if(id.x>=params.x){return;}
 let row=i32(references[id.x].x);if(row<0){return;}
 let a=readTileInput(u32(row)*3u);
 let b=readTileInput(u32(row)*3u+1u);
 let c=readTileInput(u32(row)*3u+2u);
 observed[id.x*3u]=a;observed[id.x*3u+1u]=b;observed[id.x*3u+2u]=c;
 references[id.x]=vec4f(f32(row),0.0,a.w,b.z);
}`});
  const readLayout=device.createBindGroupLayout({entries:[tileInputReadLayout(true),
    {binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},
    {binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:'storage'}},
    {binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:'uniform'}}]});
  const readPipeline=device.createComputePipeline({layout:device.createPipelineLayout({bindGroupLayouts:[readLayout]}),
    compute:{module:reader,entryPoint:'readDiagnosticReferences'}});
  submit(readPipeline,device.createBindGroup({layout:readLayout,entries:[
    {binding:0,resource:texture.createView()},{binding:1,resource:{buffer:references}},
    {binding:2,resource:{buffer:observed}},{binding:3,resource:{buffer:params}}]}),capacity);
  return {texture,observed,storage:{kind:'rgba32float-texture',format:'rgba32float',width,height,ranges}};
}

// CPU transport only: one modeled reference (or canonical zero), fixed pixel
// bytes, queue fences and faults. Actual native/terminal/presentation JS runs.
import {context,load,root} from './step123_interactive_fixture.mjs';
const {PRODUCTION_TILE_EXECUTION_PLAN_WORD:W,PRODUCTION_TILE_EXECUTION_PLAN_MAGIC:MAGIC,
 PRODUCTION_TILE_EXECUTION_PLAN_STATUS:STATUS}=await load(root+'/common_4dgs_production_tile_execution_plan_contracts.js');
export function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
export function transport({references=0}={}) {
 const buffers=[],textures=[],events=[],lost=deferred();let copies=0,draws=0,dispatches=0;
 const hooks={queue:null,pop:null,draw:null,encode:null};
 Object.assign(context,{GPUBufferUsage:{STORAGE:1,UNIFORM:2,COPY_SRC:4,COPY_DST:8,MAP_READ:16,INDIRECT:32},
 GPUTextureUsage:{STORAGE_BINDING:1,COPY_SRC:2,TEXTURE_BINDING:4,RENDER_ATTACHMENT:8},GPUShaderStage:{COMPUTE:4},GPUMapMode:{READ:1}});
 const gpu={lost:lost.promise,limits:{maxStorageBufferBindingSize:128*1024**2,maxBufferSize:128*1024**2,
 maxStorageBuffersPerShaderStage:8,maxComputeWorkgroupsPerDimension:65535,minUniformBufferOffsetAlignment:256},
 createBuffer(d){const data=new ArrayBuffer(d.size);const b={d,data,destroyCount:0,
 getMappedRange:()=>data,unmap(){},async mapAsync(){},destroy(){this.destroyCount++;events.push(['destroy-buffer',d.label??d.size]);}};buffers.push(b);return b;},
 createTexture(d){const t={d,destroyCount:0,createView:()=>({texture:t}),destroy(){this.destroyCount++;events.push(['destroy-texture',d.label]);}};textures.push(t);return t;},
 createShaderModule:d=>d,createBindGroupLayout:d=>d,createPipelineLayout:d=>d,createBindGroup:d=>d,
 createComputePipeline:d=>({...d,getBindGroupLayout:()=>({})}),createRenderPipeline:()=>({getBindGroupLayout:()=>({})}),createSampler:()=>({}),
 pushErrorScope(){events.push(['push-scope']);},async popErrorScope(){return hooks.pop?.()??null;},
 createCommandEncoder({label}={}){const ops=[];return {
 beginComputePass(){let p,g;return {setPipeline(v){p=v;},setBindGroup(_,v){g=v;},dispatchWorkgroups(){const a=p,b=g;ops.push(()=>kernel(a,b));},dispatchWorkgroupsIndirect(){const a=p,b=g;ops.push(()=>kernel(a,b));},end(){}};},
 beginRenderPass(){return {setPipeline(){},setBindGroup(){},draw(){draws++;hooks.draw?.();},end(){}};},
 copyBufferToBuffer(a,ao,b,bo,n){ops.push(()=>new Uint8Array(b.data,bo,n).set(new Uint8Array(a.data,ao,n)));},
 clearBuffer(b,offset=0,size=b.data.byteLength-offset){ops.push(()=>new Uint8Array(b.data,offset,size).fill(0));},
 copyTextureToBuffer(_from,{buffer,bytesPerRow},{width,height}){copies++;ops.push(()=>{
 const data=new Uint8Array(buffer.data);for(let y=0;y<height;y++)for(let x=0;x<width;x++)data[y*bytesPerRow+x*4+3]=255;
 // Independent four-pixel transport pattern, not computed from a consumer flag.
 if(references)for(let x=0;x<4;x++)data.set([23+x*17,51,91,255],x*4);
 });},finish:()=>({ops,label})};},
 queue:{submit(commands){for(const c of commands){events.push(['submit',c.label]);for(const op of c.ops)op();}},
 async onSubmittedWorkDone(){events.push(['wait']);await hooks.queue?.();events.push(['complete']);},
 writeBuffer(b,offset,data){new Uint8Array(b.data,offset,data.byteLength).set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength));}}};
 function kernel(p,g){dispatches++;const e=p.compute.entryPoint,b=i=>g.entries.find(x=>x.binding===i)?.resource.buffer,n=references;
 if(e==='finalizePlan'){const params=new Uint32Array(b(6).data),plan=new Uint32Array(b(5).data);plan.fill(0);
 for(const [k,v]of Object.entries({magic:MAGIC,status:STATUS.ready,recordCount:params[1],tileCount:params[0],referenceCapacity:params[2],
 requiredReferenceCount:n,requiredPaddedReferenceCapacity:n,maxReferencesPerTile:n,totalReferenceChunkCount:n,maxReferenceChunksPerTile:n,
 scatteredReferenceCount:n,sortedReferenceCount:n,compositedReferenceCount:n,compactOffsetTableReady:1,planIdentity:params[4]}))plan[W[k]]=v;}
 if(e==='validateOrderedReferences'&&n){const o=new Uint32Array(b(3).data),p=new Uint32Array(b(4).data);o.fill(0);
 for(const [k,v]of Object.entries({0:1,1:1,2:1,3:1,4:1,5:p[1],6:94,7:1,8:1,9:1,11:1,12:1,16:1,17:100000,18:100000,19:1,22:1}))o[k]=v;}
 if(e==='finalizeSummary'){const s=new Float32Array(b(4).data),p=new Float32Array(b(5).data);s.fill(0);s[0]=p[0];s[4]=1;s[9]=87;s[15]=1;
 if(n){for(const k of [1,2,3,5,6,7,10,11,12,13,14,16,17,18,19,20,21,22,23,24,25,26,27,28,31,33,34,35,36,40])s[k]=1;
 s[29]=p[0]-1;s[30]=256;s[32]=1-256/(p[4]*p[5]);}}
 }
 context.navigator={gpu:{getPreferredCanvasFormat:()=> 'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>gpu})}};
 const canvas={width:1280,height:720,getContext:()=>({configure(){},getCurrentTexture:()=>({createView:()=>({})})})};
 context.document.createElement=()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),putImageData(){}}),
 toBlob(callback){Promise.resolve().then(()=>hooks.encode?.()).then(value=>callback(value==='null'?null:new Blob(['CPU PNG transport; not encoded image evidence'])),()=>callback(null));}});
 return {gpu,canvas,buffers,textures,events,hooks,lost,counts:()=>({copies,draws,dispatches})};
}

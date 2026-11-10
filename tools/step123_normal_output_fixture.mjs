// CPU WebGPU/DOM transport. No shader, browser, adapter or real GPU is used.
// The native graph, terminal/cache/admission and download utilities are real JS.
import {deflateSync,inflateSync} from 'node:zlib';
import {context,load,root} from './step123_interactive_fixture.mjs';
import {deferred} from './step123_gpu_transport_fixture.mjs';
const {PRODUCTION_TILE_EXECUTION_PLAN_WORD:W,PRODUCTION_TILE_EXECUTION_PLAN_MAGIC:MAGIC,
  PRODUCTION_TILE_EXECUTION_PLAN_STATUS:STATUS}=await load(root+'/common_4dgs_production_tile_execution_plan_contracts.js');
// Real PNG bytes using Node stdlib. Independent validation uses 4dgs310/Pillow.
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,crc]);}
function imageIO(input,mode,width,height){
 const b=Buffer.from(input);
 if(mode==='encode'){
  const h=Buffer.alloc(13);h.writeUInt32BE(width);h.writeUInt32BE(height,4);h[8]=8;h[9]=6;
  const scan=Buffer.alloc(height*(width*4+1));for(let y=0;y<height;y++)b.copy(scan,y*(width*4+1)+1,y*width*4,(y+1)*width*4);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(scan)),chunk('IEND',Buffer.alloc(0))]);
 }
 if(!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('CPU PNG signature');
 const idat=[];let w,h;for(let o=8;o<b.length;){const n=b.readUInt32BE(o),t=b.toString('ascii',o+4,o+8),d=b.subarray(o+8,o+8+n);
  if(crc32(b.subarray(o+4,o+8+n))!==b.readUInt32BE(o+8+n))throw Error('CPU PNG CRC');
  if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);if(d[8]!==8||d[9]!==6||d[12]!==0)throw Error('CPU PNG format');}
  if(t==='IDAT')idat.push(d);o+=n+12;}
 const scan=inflateSync(Buffer.concat(idat)),out=Buffer.alloc(8+w*h*4);out.writeUInt32LE(w);out.writeUInt32LE(h,4);
 for(let y=0;y<h;y++){const o=y*(w*4+1);if(scan[o]!==0)throw Error('CPU codec expects its filter-zero PNG');scan.copy(out,8+y*w*4,o+1,o+1+w*4);}return out;
}
export function installPngDom(hooks={},downloads=[]){
  const urls=new Map();let id=0;
  context.Blob=Blob;
  context.URL=class extends URL {static createObjectURL(blob){const u='blob:cpu/'+(++id);urls.set(u,blob);return u;}
    static revokeObjectURL(u){urls.delete(u);}};
  context.document.body={appendChild(){}};
  context.document.createElement=kind=>{
    if(kind==='a')return {click(){downloads.push({name:this.download,blob:urls.get(this.href)});},remove(){}};
    const canvas={width:0,height:0,data:null,getContext:()=>({
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData(image){canvas.data=Uint8Array.from(image.data);},
      drawImage(bitmap){canvas.data=Uint8Array.from(bitmap.data);},
      getImageData:()=>({data:canvas.data})}),
      toBlob(callback){Promise.resolve().then(()=>hooks.encode?.()).then(()=>{
        callback(new Blob([imageIO(canvas.data,'encode',canvas.width,canvas.height)],{type:'image/png'}));
      }).catch(()=>callback(null));}};return canvas;
  };
  context.createImageBitmap=async blob=>{const b=imageIO(Buffer.from(await blob.arrayBuffer()),'decode');
    return {width:b.readUInt32LE(0),height:b.readUInt32LE(4),data:new Uint8Array(b.subarray(8)),close(){}};};
}
export function normalOutputTransport(){
  const buffers=[],textures=[],events=[],downloads=[],loss=deferred();let copies=0,draws=0,dispatches=0;
  let zeroFixture=false,pendingValidation=null;
  const control={references:1,overflow:false,corruptOutput:false,clearOnly:false,probeFixtures:false,zeroTerminalReferences:0,scopedValidation:false};
  const hooks={pop:null,queue:null,draw:null,encode:null,candidateView:null};
  class GPUValidationError extends Error {constructor(message){super(message);this.name='GPUValidationError';}}
  context.GPUValidationError=GPUValidationError;
  Object.assign(context,{GPUBufferUsage:{STORAGE:1,UNIFORM:2,COPY_SRC:4,COPY_DST:8,MAP_READ:16,INDIRECT:32},
    GPUTextureUsage:{STORAGE_BINDING:1,COPY_SRC:2,TEXTURE_BINDING:4,RENDER_ATTACHMENT:8},
    GPUShaderStage:{COMPUTE:4},GPUMapMode:{READ:1}});
  const gpu={lost:loss.promise,limits:{maxStorageBufferBindingSize:128*1024**2,maxBufferSize:128*1024**2,
      maxStorageBuffersPerShaderStage:8,maxComputeWorkgroupsPerDimension:65535,minUniformBufferOffsetAlignment:256},
    createBuffer(d){const data=new ArrayBuffer(d.size);const b={d,data,destroyCount:0,getMappedRange:()=>data,
      unmap(){},async mapAsync(){},destroy(){this.destroyCount++;}};buffers.push(b);return b;},
    createTexture(d){const w=d.size.width??d.size[0],h=d.size.height??d.size[1];
      const t={d,label:d.label,data:new Uint8Array(w*h*4),destroyCount:0,createView(){
        if(t.label?.startsWith('normal-probe-candidate-'))hooks.candidateView?.(t,GPUValidationError);
        if(t.destroyCount){const error=new GPUValidationError(`[Texture "${t.label}"] is destroyed.`);
          if(control.scopedValidation)pendingValidation=error;else throw error;}return {texture:t};},
        destroy(){t.destroyCount++;events.push(['destroy',textures.indexOf(t)]);}};textures.push(t);return t;},
    createShaderModule:d=>d,createBindGroupLayout:d=>d,createPipelineLayout:d=>d,createBindGroup:d=>d,
    createComputePipeline:d=>({...d,getBindGroupLayout:()=>({})}),createRenderPipeline:()=>({getBindGroupLayout:()=>({})}),createSampler:()=>({}),
    pushErrorScope(){},async popErrorScope(){const error=hooks.pop?.()??pendingValidation;pendingValidation=null;return error;},destroy(){loss.resolve({reason:'destroyed'});},
    createCommandEncoder({label}={}){const ops=[];return {
      beginComputePass(){let p,g;return {setPipeline(v){p=v;},setBindGroup(_,v){g=v;},
        dispatchWorkgroups(){const a=p,b=g;ops.push(()=>kernel(a,b));},dispatchWorkgroupsIndirect(){const a=p,b=g;ops.push(()=>kernel(a,b));},end(){}};},
      beginRenderPass(d){let group;const attachment=d.colorAttachments[0],target=attachment.view.texture;
        ops.push(()=>{const c=attachment.clearValue,rgba=[c.r,c.g,c.b,c.a].map(v=>Math.round(v*255));
          for(let i=0;i<target.data.length;i+=4)target.data.set(rgba,i);});
        return {setPipeline(){},setBindGroup(_,g){group=g;},draw(){draws++;hooks.draw?.();
          const source=group.entries.find(e=>e.binding===1).resource.texture;
          ops.push(()=>{if(source.destroyCount){if(control.scopedValidation)return;throw Error('CPU transport: destroyed presentation source');}
            if(!control.clearOnly)target.data.set(source.data);});},end(){}};},
      copyBufferToBuffer(a,ao,b,bo,n){ops.push(()=>new Uint8Array(b.data,bo,n).set(new Uint8Array(a.data,ao,n)));},
      clearBuffer(b,offset=0,size=b.data.byteLength-offset){ops.push(()=>new Uint8Array(b.data,offset,size).fill(0));},
      copyTextureToBuffer({texture},{buffer,bytesPerRow},{width,height}){copies++;ops.push(()=>{
        if(texture.destroyCount)throw Error('CPU transport: copied destroyed texture');
        const data=new Uint8Array(buffer.data);
        for(let y=0;y<height;y++)data.set(texture.data.subarray(y*width*4,(y+1)*width*4),y*bytesPerRow);
        if(control.corruptOutput&&texture.d.label?.includes('compositor-output'))data[0]^=1;
      });},finish:()=>({ops,label})};},
    queue:{submit(commands){for(const c of commands){events.push(['submit',c.label]);for(const op of c.ops)op();}},
      async onSubmittedWorkDone(){await hooks.queue?.();},writeBuffer(b,offset,data){new Uint8Array(b.data,offset,data.byteLength).set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength));}}};
  function kernel(p,g){dispatches++;const e=p.compute.entryPoint,b=i=>g.entries.find(x=>x.binding===i)?.resource.buffer;
    if(control.probeFixtures&&e==='countReferences'){
      const v=new Float32Array(b(0).data);zeroFixture=b(0).d.label!=='phase3-native-production-tile-input-resource'&&v[2]===0&&v[11]===0;
      control.references=zeroFixture?control.zeroTerminalReferences:1;
      control.overflow=v[2]===2000; if(control.overflow)control.references=10800;
    }
    const n=control.references;
    if(e==='finalizePlan'){const v=new Uint32Array(b(6).data),plan=new Uint32Array(b(5).data);plan.fill(0);
      for(const [k,value]of Object.entries({magic:MAGIC,status:control.overflow?STATUS.capacityOverflow:STATUS.ready,
        recordCount:v[1],tileCount:v[0],referenceCapacity:v[2],requiredReferenceCount:n,
        requiredPaddedReferenceCapacity:control.overflow?(control.probeFixtures?14400:v[2]+1):n,maxReferencesPerTile:n,totalReferenceChunkCount:n,maxReferenceChunksPerTile:n,
        scatteredReferenceCount:n,sortedReferenceCount:n,compositedReferenceCount:n,compactOffsetTableReady:1,planIdentity:v[4],
        overflowReferenceCount:control.overflow?1:0}))plan[W[k]]=value;}
    if(e==='validateOrderedReferences'&&n){const o=new Uint32Array(b(3).data),v=new Uint32Array(b(4).data);o.fill(0);
      for(const [k,value]of Object.entries({0:1,1:1,2:1,3:1,4:1,5:v[1],6:94,7:1,8:1,9:1,11:1,12:1,16:1,17:100000,18:100000,19:1,22:1}))o[k]=value;}
    if(e==='writeProductionOutput'){const t=g.entries.find(x=>x.binding===3).resource.texture;t.data.fill(0);
      if(n&&!zeroFixture)for(let i=0;i<4;i++)t.data.set([23+i*17,51,91,255],i*4);}
    if(e==='finalizeSummary'){const s=new Float32Array(b(4).data),v=new Float32Array(b(5).data);s.fill(0);s[0]=v[0];s[4]=1;s[9]=87;s[15]=1;
      if(n){for(const k of [1,2,3,5,6,7,10,11,12,13,14,16,17,18,19,20,21,22,23,24,25,26,27,28,31,33,34,35,36,40])s[k]=1;
        s[29]=v[0]-1;s[30]=256;s[32]=1-256/(v[4]*v[5]);}}
  }
  context.navigator={gpu:{getPreferredCanvasFormat:()=> 'rgba8unorm',requestAdapter:async()=>({requestDevice:async()=>gpu})}};
  const canvas={width:1280,height:720,getContext:()=>({configure(){},getCurrentTexture:()=>gpu.createTexture({label:'CPU currentTexture',size:[1280,720],format:'rgba8unorm'})})};
  installPngDom(hooks,downloads);
  return {gpu,canvas,buffers,textures,events,control,hooks,downloads,loss,counts:()=>({copies,draws,dispatches})};
}

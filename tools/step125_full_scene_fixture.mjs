import assert from 'node:assert/strict';
export function instrumentFullTransport(t,{omitCoverage=false,duplicate=false,overflow=false}={}) {
 Object.assign(t.gpu.limits,{maxTextureDimension2D:8192,maxStorageTexturesPerShaderStage:4,maxSampledTexturesPerShaderStage:16});
 const bind=t.gpu.createBindGroup;t.gpu.createBindGroup=d=>{
  for(const layout of d.layout.entries??[]){const value=d.entries.find(e=>e.binding===layout.binding)?.resource;
   if(layout.buffer)assert.ok(value?.buffer,'buffer layout must bind buffer, including sort tileTable');
   if(layout.texture||layout.storageTexture)assert.ok(value?.texture,'texture layout must bind view');
  }return bind(d);};
 const encode=t.gpu.createCommandEncoder;const trace=[],maps=[];
 const create=t.gpu.createBuffer;t.gpu.createBuffer=d=>{const b=create(d),map=b.mapAsync;b.mapAsync=async()=>{maps.push(d.label??d.size);return map();};return b;};
 t.gpu.createCommandEncoder=(...args)=>{const e=encode(...args),begin=e.beginComputePass;return {...e,beginComputePass(...a){
  const p=begin(...a);let pipeline,group;return {...p,setPipeline(v){pipeline=v;p.setPipeline(v);},setBindGroup(i,v,...o){group=v;p.setBindGroup(i,v,...o);},
   dispatchWorkgroups(...size){const entry=pipeline.compute.entryPoint,b=i=>group.entries.find(v=>v.binding===i)?.resource.buffer;
    trace.push({entry,size});
    if(entry==='main'&&b(7)?.d.label==='full-scene-coverage') {
     const params=new Uint32Array(b(6).data),data=new Uint32Array(b(7).data),words=data.length-4;
     if(!omitCoverage)for(let local=0;local<params[0];local++){
      const row=params[1]+local,mask=1<<(row%32),word=Math.floor(row/32);
      if(data[word]&mask)data[words+1]++;
      data[word]|=mask;data[words]++;
     }
     if(duplicate)data[words+1]++;
    }
    if(entry==='validateCoverage') {
     const data=new Uint32Array(b(0).data),plan=new Uint32Array(b(1).data),words=data.length-4;
     // Independent bitmap oracle (bit by bit, not WGSL countOneBits/tail mask).
     let missing=0;for(let row=0;row<plan[2];row++)if(!(data[row>>>5]&(1<<(row%32))))missing++;
     data[words+2]=missing;
     if(missing||data[words]!==plan[2]||data[words+1]||data[words+3])plan[1]=3;
     if(overflow){plan[1]=2;plan[6]=plan[4]+1;}
    }
    p.dispatchWorkgroups(...size);
   }};}};};return {trace,maps};
}

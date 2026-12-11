// Real layout/plan/compositor host bindings plus a bounded CPU interpretation of
// the generated WGSL address block. No adapter, shader compilation or pixels.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {root,load} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
const [out,priorEvidence,priorSource]=process.argv.slice(2);
assert.ok(out&&priorEvidence&&priorSource,'explicit output and preserved counterexample/source');
const layout=await load(root+'/webgpu_gpu_owned_tile_list_layout.js');
const compositor=await load(root+'/webgpu_bounded_tile_sort_and_compositor.js');
const diagnostic=await load(root+'/webgpu_compositing_diagnostic.js');
const evidence={status:'running',gpuExecuted:false,shaderExecuted:false,cases:[],counterexamples:[],diagnostics:[],negative:[]};

// This is deliberately not a WGSL interpreter. Only the scalar, non-negative
// integer pixel-address slice below is translated; other shader work is excluded.
// Read the actual generated body, retaining its tile/table/clip early returns.
function addressFunction(shader) {
 const body=shader.slice(shader.indexOf('fn compositeReferenceChunk('),shader.indexOf('fn writeProductionOutput('));
 const start=body.indexOf('  let tileWidth')>=0?body.indexOf('  let tileWidth'):body.indexOf('  let tileSizeX');
 const end=body.indexOf('  let count =');assert.ok(start>=0&&end>start);
 let code=body.slice(start,end)+body.match(/  if \(pixelX >= tileEndX \|\| pixelY >= tileEndY\) \{ return; \}/)[0];
 code=code.replace(/\b(\d+)u\b/g,'$1').replace(/\b(u32|f32|floor|ceil|min|max)\(/g,(_,f)=>({u32:'Math.floor',f32:'Math.fround',floor:'Math.floor',ceil:'Math.ceil',min:'Math.min',max:'Math.max'}[f])+'(');
 // WGSL integer division truncates, unlike JS. Both versions use these locals.
 code=code.replace(/let (subtileCols|subtileRows|tileX|tileY) = ([^;]+);/g,(_,name,expr)=>`let ${name} = Math.floor(${expr});`);
 assert.ok(!/\b(u32|f32|var|fn|atomic)\b/.test(code),'bounded address-only slice');
 return new Function('params','workgroupId','localId','tileTable',code+'\nreturn {tile,tileX,tileY,pixelX,pixelY,tileStartX,tileStartY,tileEndX,tileEndY,subtileX,subtileY};');
}
function uniform(data) {
 const keys=['tileCount','tileCols','tileRows','referenceCapacity','outputWidth','outputHeight','canvasWidth','canvasHeight','tileWidth','tileHeight'];
 assert.equal(data.length,12);return Object.fromEntries(keys.map((k,i)=>[k,data[i]]));
}
function enumerate(shader,params,grid,tileWidth,tileHeight) {
 const pixel=addressFunction(shader),w=params.outputWidth,h=params.outputHeight;
 const tables=Array.from({length:params.tileCount},()=>({w:84,y:1}));
 const visits=new Uint16Array(w*h),owners=new Int32Array(w*h).fill(-1);
 let wrong=0,clipped=0,referenceLanes=0,activeArea=0;
 for(let gy=0;gy<grid[1];gy++)for(let gx=0;gx<grid[0];gx++)for(let ly=0;ly<8;ly++)for(let lx=0;lx<8;lx++){
  const a=pixel(params,{x:gx,y:gy},{x:lx,y:ly},tables);
  if(!a){clipped++;continue;}
  assert.ok(a.pixelX>=0&&a.pixelX<w&&a.pixelY>=0&&a.pixelY<h,'no out-of-bounds address');
  const index=a.pixelY*w+a.pixelX;visits[index]++;owners[index]=a.tile;
  const expected=Math.floor(a.pixelY/tileHeight)*Math.ceil(w/tileWidth)+Math.floor(a.pixelX/tileWidth);
  if(a.tile!==expected)wrong++;
  if(a.subtileX===0&&a.subtileY===0&&lx===0&&ly===0){referenceLanes++;activeArea+=(a.tileEndX-a.tileStartX)*(a.tileEndY-a.tileStartY);}
 }
 return {missing:visits.reduce((n,v)=>n+Number(v===0),0),duplicate:visits.reduce((n,v)=>n+Number(v>1),0),wrong,clipped,referenceLanes,activeArea,owners};
}
const valid=r=>r.missing===0&&r.duplicate===0&&r.wrong===0;
function trace(t) {
 const events=[],encode=t.gpu.createCommandEncoder;
 t.gpu.createCommandEncoder=(...args)=>{
  const e=encode(...args),begin=e.beginComputePass;
  e.beginComputePass=(...a)=>{const p=begin(...a),set=p.setPipeline,bind=p.setBindGroup,direct=p.dispatchWorkgroups,indirect=p.dispatchWorkgroupsIndirect;let pipeline,group;
   p.setPipeline=v=>{pipeline=v;set(v);};p.setBindGroup=(i,v,...o)=>{group=v;bind(i,v,...o);};
   const record=(grid,buffer=null,offset=null)=>{const b=i=>group.entries.find(e=>e.binding===i)?.resource.buffer;
    events.push({entry:pipeline.compute.entryPoint,code:pipeline.compute.module.code,group,grid,buffer,offset,
     params:b(5)?Array.from(new Float32Array(b(5).data)):null,
     plan:pipeline.compute.entryPoint==='buildCompositorDispatches'?Array.from(new Uint32Array(b(6).data)):null});};
   p.dispatchWorkgroups=(...grid)=>{record(grid);direct(...grid);};
   p.dispatchWorkgroupsIndirect=(b,o)=>{record(null,b,o);indirect(b,o);};return p;};return e;};
 return events;
}
function free(t){for(const b of [...t.buffers,...t.textures])if(!b.destroyCount)b.destroy();assert.ok([...t.buffers,...t.textures].every(x=>x.destroyCount===1));}
const old=await readFile(priorSource,'utf8');const oldShader=old.slice(old.indexOf('export function buildAlignedCompositorWgsl'));
const saved=JSON.parse(await readFile(priorEvidence,'utf8'));assert.equal(saved.status,'confirmed-cpu-domain-mismatch');
try {
 // Include full control, both non-multiple axes, below-workgroup extents, and
 // a non-16 layout. The expected tile comes directly from the layout input.
 for(const [width,height,tileSize] of [[64,36,16],[640,360,16],[36,64,16],[35,19,16],[7,3,16],[1,1,1],[19,17,7],[1280,720,16]]) {
  const t=transport(),events=trace(t);
  t.gpu.limits.maxStorageBufferBindingSize=Math.max(65536,width*height*16);
  const input=t.gpu.createBuffer({size:65*48});
  const {gpuResources:r}=await layout.buildWebGpuGpuOwnedTileListLayout({device:t.gpu,
   tileInputResource:{buffer:input,recordCount:65,resourceIdentity:'tile-domain-cpu'},canvasWidth:width,canvasHeight:height,tileSize,keepGpuResources:true});
  const result=await compositor.executeBoundedProductionTileSortAndCompositor({device:t.gpu,resources:r,outputWidth:width,outputHeight:height});
  assert.equal(result.executionPlanObserver.executionCompletionContract.executionCompletionReady,true,'modeled zero-reference terminal preserved');
  const plan=events.find(e=>e.entry==='buildCompositorDispatches'),chunks=events.filter(e=>e.entry==='compositeReferenceChunk');
  assert.ok(plan&&chunks.length===2);const grid=plan.plan.slice(6,8);
  assert.deepEqual(grid,[Math.ceil(width/tileSize)*Math.ceil(tileSize/8),Math.ceil(height/tileSize)*Math.ceil(tileSize/8)]);
  assert.match(plan.code,/compositorDispatches\[base \+ 0u\] = select\(0u, params.reserved0, dispatchEnabled\)/);
  assert.match(plan.code,/compositorDispatches\[base \+ 1u\] = select\(0u, params.reserved1, dispatchEnabled\)/);
  chunks.forEach((e,i)=>{assert.equal(e.buffer,r.compositorIndirectBuffer);assert.equal(e.offset,i*12);});
  const params=uniform(chunks[0].params);assert.equal(params.tileWidth,tileSize);assert.equal(params.tileHeight,tileSize);
  const actual=enumerate(chunks[0].code,params,grid,tileSize,tileSize);
  assert.ok(valid(actual),JSON.stringify({width,height,missing:actual.missing,duplicate:actual.duplicate,wrong:actual.wrong}));
  assert.equal(actual.referenceLanes,r.tileCount);assert.equal(actual.activeArea,width*height);
  // Actual evidence accounting is once per tile, in the first chunk only;
  // clipped area replaces nonEmpty * a re-divided average tile area.
  assert.match(chunks[0].code,/if \(execution.referenceChunkStart == 0u\) \{\s*atomicAdd\(&evidence\[8\], 1u\);\s*atomicMax\(&evidence\[9\], count\);\s*atomicAdd\(&evidence\[11\], \(tileEndX - tileStartX\) \* \(tileEndY - tileStartY\)\);/);
  assert.match(chunks[0].code,/let activeTilePixelWork = f32\(atomicLoad\(&evidence\[11\]\)\);/);
  assert.equal(chunks[0].group.entries.find(e=>e.binding===8).resource.buffer.data.byteLength,48);
  const groups=grid[0]*grid[1],perSubmit=Math.max(1,Math.floor(65535/groups));
  assert.equal(t.events.filter(e=>e[0]==='submit'&&e[1]==='phase3-bounded-production-compositeReferenceChunk-encoder').length,Math.ceil(2/perSubmit));
  for(const entry of ['clearProductionAccumulation','writeProductionOutput'])assert.deepEqual(events.find(e=>e.entry===entry).grid,[Math.ceil(width/8),Math.ceil(height/8)]);
  if(tileSize===16&&height===720){const before=enumerate(oldShader,params,grid,tileSize,tileSize);assert.ok(valid(before));assert.deepEqual(actual.owners,before.owners);}
  if((width%tileSize||height%tileSize)&&tileSize===16&&(width>tileSize||height>tileSize)){
   const before=enumerate(oldShader,params,grid,tileSize,tileSize);assert.ok(!valid(before),'old mispartition must fail');
   evidence.negative.push({name:`old-domain-${width}x${height}`,missing:before.missing,duplicate:before.duplicate,wrong:before.wrong});
  }
  const previous=saved.cases.find(c=>c.extent.width===width&&c.extent.height===height);
  if(previous){const index=previous.pixel[1]*width+previous.pixel[0],owner=actual.owners[index];
   const [x0,y0,x1,y1]=previous.producerTileBounds,tx=owner%r.tileCols,ty=Math.floor(owner/r.tileCols);
   assert.ok(x0<=tx&&tx<=x1&&y0<=ty&&ty<=y1);assert.ok(previous.independentAlpha>=1/255&&previous.independentRGB.some(v=>v*255>1));
   evidence.counterexamples.push({extent:previous.extent,pixel:previous.pixel,correctTile:owner,independentAlpha:previous.independentAlpha,nonzeroContributionNoLongerLost:true});}
  // Omitted/duplicate submissions, bad stride or grid must not pass ownership.
  const lastGroup=Math.floor((width-1)/tileSize)*Math.ceil(tileSize/8)+Math.floor(((width-1)%tileSize)/8);
  assert.ok(!valid(enumerate(chunks[0].code,params,[lastGroup,grid[1]],tileSize,tileSize)));
  if(width>tileSize){const wrong={...params,tileWidth:tileSize+1};assert.ok(!valid(enumerate(chunks[0].code,wrong,grid,tileSize,tileSize)));}
  const count=t.buffers.length;
  for(const change of [x=>delete x.tileSize,x=>x.tileSize=0,x=>x.tileSize=1.5,x=>x.tileRows++,x=>x.tileCols++]){
   const bad={...r};change(bad);await assert.rejects(compositor.executeBoundedProductionTileSortAndCompositor({device:t.gpu,resources:bad,outputWidth:width,outputHeight:height}),/tile-domain/);assert.equal(t.buffers.length,count);}
  evidence.cases.push({width,height,tileSize,grid,missing:actual.missing,duplicate:actual.duplicate,wrong:actual.wrong,clipped:actual.clipped,referenceLanes:actual.referenceLanes,activePixelArea:actual.activeArea});free(t);
 }
 // Direct consumer: v1's single rectangular tile must NOT be changed to 16px.
 // v2/v3 retain their explicit 16px grid. Buffer/texture and both math modes.
 for(const schema of [1,2,3]){
  const spec={schema:`small-compositing-diagnostic-v${schema}`,executionAuthorized:true,width:schema===1?19:32,height:schema===1?9:16,
   records:[[8,8,3,1,1,0,1,1,.5,.25,.75,.5]],chunkSize:64,modes:['NEW-OFF','NEW-ON']};
  if(schema>1)Object.assign(spec,{tileCols:2,tileRows:1,tiles:[[0],[0]]});
  if(schema===3)Object.assign(spec,{textureWidth:4,inputChunkSize:1});
  const t=transport(),events=trace(t);t.gpu.destroy=()=>{};
  Object.assign(t.gpu.limits,{maxTextureDimension2D:8192,maxStorageTexturesPerShaderStage:4,maxSampledTexturesPerShaderStage:16});
  const result=await diagnostic.runCompositingDiagnostic({input:spec,requestAdapter:async()=>({requestDevice:async()=>t.gpu})});
  assert.equal(result.status,'observed-requires-independent-comparison',JSON.stringify(result.failure));
  const chunks=events.filter(e=>e.entry==='compositeReferenceChunk');assert.equal(chunks.length,2);
  for(const c of chunks){const p=uniform(c.params),tw=schema===1?19:16,th=schema===1?9:16;
   assert.deepEqual([p.tileWidth,p.tileHeight],[tw,th]);assert.equal(c.group.entries.find(e=>e.binding===8).resource.buffer.data.byteLength,48);
   const actual=enumerate(c.code,p,c.grid,tw,th);assert.ok(valid(actual));assert.equal(actual.activeArea,spec.width*spec.height);}
  assert.ok(chunks[0].code.includes('TERMINATION_ENABLED: bool = false'));assert.ok(chunks[1].code.includes('TERMINATION_ENABLED: bool = true'));
  evidence.diagnostics.push({schema,width:spec.width,height:spec.height,grid:chunks[0].grid,bufferOrTexture:schema===3?'texture':'buffer',bothModes:true});free(t);
 }
 evidence.status='pass';
} catch(error){evidence.status='failed';evidence.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(out,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:evidence.status,cases:evidence.cases.length,counterexamples:evidence.counterexamples.length,diagnostics:evidence.diagnostics.length,negative:evidence.negative,failure:evidence.failure,shaderExecuted:false}));

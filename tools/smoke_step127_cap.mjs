// CPU external transport model: real candidate/cap dispatch/ownership contracts,
// independent ordinal oracle. This does not compile or execute WGSL.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {root,load,copy} from './step123_interactive_fixture.mjs';
import {transport} from './step123_gpu_transport_fixture.mjs';
import {instrumentFullTransport} from './step125_full_scene_fixture.mjs';
const e={status:'running',gpuExecuted:false,shaderExecuted:false,cases:[]};
try {
 const contract=await load(root+'/common_4dgs_continuous_contract.js');
 const work=await load(root+'/webgpu_production_workset_owner.js');
 const tile=await load(root+'/webgpu_full_tile_input.js');
 const cap=await load(root+'/webgpu_continuous_cap.js');
 const full=await load(root+'/common_4dgs_full_scene.js');
 const cleanup=await load(root+'/webgpu_submission_cleanup.js');
 const {PRODUCTION_TILE_EXECUTION_PLAN_WORD:W,PRODUCTION_TILE_EXECUTION_PLAN_STATUS:S}=await load(root+'/common_4dgs_production_tile_execution_plan_contracts.js');
 for(const spec of [
  {name:'first-invisible-cap-boundary',n:17,stride:2,m:3,valid:[1,2,4,5,8]},
  {name:'chunk-boundary-equal-depth',n:129,stride:2,m:9,valid:[0,2,4,6,7,8,9,10,63,64]},
  {name:'all-invisible',n:17,stride:2,m:2,valid:[]},
  {name:'no-cap',n:3,stride:2,m:3,valid:[0,1]},
  {name:'cap-queue-unknown-loss',n:17,stride:2,m:3,valid:[0,1,2,3],loss:true}
 ]) {
  const t=transport();instrumentFullTransport(t);t.gpu.limits.maxStorageBufferBindingSize=2048;
  const owner=cleanup.createFrameResourceOwner(t.gpu);owner.openScopes();
  const raw={N:spec.n,xyzDim:3,xyz:Float32Array.from({length:spec.n*3},(_,i)=>i),opacityDim:1,opacity:new Float32Array(spec.n).fill(.5)};
  const selection=contract.continuousSelection(raw.N,spec.stride,spec.m),dest=tile.createFullTileInput(t.gpu,raw,owner,selection);
  const rows=[];
  for(let i=0;i<dest.plan.chunkCount;i++){
   const {start,count}=full.fullChunkRange(dest.plan,i),w=work.selectContinuousWorkset({raw,device:t.gpu,selection,start,count});
   work.assertContinuousWorkset(w,raw,t.gpu);rows.push(...w.candidateIndices);
   for(let j=0;j<count;j++)assert.deepEqual(Array.from(w.rawXyzOpacity.slice(j*4,j*4+4)),[(start+j)*spec.stride*3,(start+j)*spec.stride*3+1,(start+j)*spec.stride*3+2,.5]);
   assert.throws(()=>work.assertContinuousWorkset({...w},raw,t.gpu),/provenance/);
   const old=w.candidateIndices[0];w.candidateIndices[0]++;assert.throws(()=>work.assertContinuousWorkset(w,raw,t.gpu),/provenance/);w.candidateIndices[0]=old;
  }
  assert.deepEqual(rows,Array.from({length:Math.ceil(spec.n/spec.stride)},(_,i)=>i*spec.stride));
  const n=rows.length,src=dest.writeTexture??dest.texture,spans=[],passes=[];
  src.pixels=new Float32Array(dest.plan.width*dest.plan.height*4);
  for(let i=0;i<n;i++)src.pixels.set([0,0,spec.valid.includes(i)?1:-1,5,0,0,0,0,rows[i],0,0,.5],i*12);
  const encode=t.gpu.createCommandEncoder.bind(t.gpu);
  t.gpu.createCommandEncoder=(...args)=>{
   const enc=encode(...args),begin=enc.beginComputePass.bind(enc),ops=[];
   enc.beginComputePass=()=>{
    const pass=begin(),set=pass.setPipeline.bind(pass),bind=pass.setBindGroup.bind(pass),dispatch=pass.dispatchWorkgroups.bind(pass);let p,g;
    pass.setPipeline=v=>{p=v;set(v);};pass.setBindGroup=(i,v)=>{g=v;bind(i,v);};
    pass.dispatchWorkgroups=(grid,...a)=>{
     const entry=p.compute.entryPoint,entries=g.entries;
     if(['initialize','prefix','mask','validate'].includes(entry))ops.push(()=>{
      passes.push({entry,grid});assert.equal(grid,Math.ceil(n/64));
      const r=i=>entries.find(x=>x.binding===i).resource,b=i=>new Uint32Array(r(i).buffer.data),tex=i=>r(i).texture;
      if(entry==='initialize')for(let q=0;q<n;q++)b(1)[q]=Number(tex(0).pixels[q*12+2]>0);
      if(entry==='prefix'){const input=b(0),output=b(1),step=b(2)[0];spans.push(step);for(let q=0;q<n;q++)output[q]=input[q]+(q>=step?input[q-step]:0);}
      if(entry==='mask'){tex(2).pixels=tex(0).pixels.slice();for(let q=0;q<n;q++)if(b(1)[q]>spec.m)tex(2).pixels[q*12+2]=-1;}
      if(entry==='validate')for(let q=0;q<n;q++){
       const valid=tex(0).pixels[q*12+2]>0,rank=b(1)[q],previous=q?b(1)[q-1]:0,kept=tex(2).pixels[q*12+2]>0;
       if(rank!==previous+Number(valid)||rank>n||kept!==(valid&&rank<=spec.m))b(3)[W.status]=S.executionFailure;
      }
     });
     dispatch(grid,...a);
    };return pass;
   };
   const finish=enc.finish.bind(enc);enc.finish=()=>{const command=finish();command.ops.unshift(...ops);return command;};return enc;
  };
  if(spec.loss){
   const primary=Error('modeled-cap-queue-failure');t.hooks.queue=()=>{throw primary;};
   await assert.rejects(cap.applyContinuousCap(t.gpu,dest,owner),x=>x===primary);
   await owner.release(primary);assert.ok(t.buffers.some(b=>b.destroyCount===0));assert.ok(t.textures.some(b=>b.destroyCount===0));
   t.lost.resolve();await t.gpu.lost;await new Promise(resolve=>setImmediate(resolve));
   assert.ok([...t.buffers,...t.textures].every(x=>x.destroyCount===1));
   e.cases.push({name:spec.name,primaryPreserved:true,retiredExactlyOnceAfterLoss:true});continue;
  }
  if(dest.writeTexture)assert.throws(()=>cap.requireContinuousCap(dest,t.gpu),/not-completed/);
  await cap.applyContinuousCap(t.gpu,dest,owner);cap.requireContinuousCap(dest,t.gpu);
  const want=spec.valid.slice(0,spec.m),kept=rows.flatMap((_,q)=>dest.texture.pixels[q*12+2]>0?[q]:[]);
  assert.deepEqual(kept,want);for(const q of kept)assert.equal(dest.texture.pixels[q*12+8],rows[q]);
  assert.deepEqual(spans,dest.writeTexture?Array.from({length:Math.ceil(Math.log2(n))},(_,i)=>2**i):[]);
  const beforeBuffers=t.buffers.length,extraBuffers=t.buffers.filter(b=>b.d.label?.startsWith('continuous-cap-'));
  const actualExtra=extraBuffers.reduce((sum,b)=>sum+b.d.size,0)+(dest.writeTexture?dest.plan.width*dest.plan.height*16:0);
  assert.equal(actualExtra,dest.capAllocation.activeFrameAdditionalPeakBytes);
  assert.equal(dest.capAllocation.candidateAndCapRetainedThroughLayoutBytes,actualExtra+dest.plan.textureBytes+dest.coverageBuffer.d.size);
  assert.equal(dest.capAllocation.totalFramePeakMeasured,false);assert.equal(dest.capAllocation.pipelineDriverBytes,null);
  if(dest.writeTexture){
   const plan=t.gpu.createBuffer({size:256,usage:1}),words=new Uint32Array(plan.data);words[W.status]=S.ready;
   cap.submitContinuousCapGate(t.gpu,dest,plan);assert.equal(words[W.status],S.ready);
   // Contradict the masked result; actual gate dispatch must reject it.
   dest.texture.pixels[2]=dest.texture.pixels[2]>0?-1:1;
   cap.submitContinuousCapGate(t.gpu,dest,plan);assert.equal(words[W.status],S.executionFailure);
   await t.gpu.queue.onSubmittedWorkDone();cap.markContinuousCapCompleted(dest);plan.destroy();
  }
  await owner.release();await owner.release();assert.ok([...t.buffers,...t.textures].every(x=>x.destroyCount===1));
  e.cases.push({name:spec.name,sourceRows:rows,keptOrdinals:kept,keptSourceRows:kept.map(q=>rows[q]),spans,passes,
   allocation:copy(dest.capAllocation),actualCapBytes:actualExtra,buffersBeforeGate:beforeBuffers,retiredExactlyOnce:true});
 }
 e.status='pass';
}catch(error){e.status='failed';e.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(e,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(e));

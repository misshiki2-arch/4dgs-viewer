// Actual sort/chunk submissions, CPU network model, independent scalar oracle.
// This does not execute the WGSL; small-GPU numerical validation remains required.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fake} from './smoke_step122_compositing_diagnostic.mjs';
import {runCompositingDiagnostic} from '../demo/js/webgpu_compositing_diagnostic.js';
import {expectedSortedFixture} from './step122_sort_fixture.mjs';
const f=Math.fround, row=(depth,color,alpha)=>[3,3,1,depth,80,0,depth,80,...color,alpha];
function fixture(name,records,order){return {name,order:[order],input:{schema:'small-compositing-diagnostic-v2',
 executionAuthorized:true,width:16,height:16,records,tiles:[records.map((_,i)=>records.length-1-i)],
 chunkSize:64,tileCols:1,tileRows:1,modes:['NEW-ON']}};}
const crossing=fixture('two-source-chunks-cross-depth',[row(1,[1,0,0],.5),row(4,[0,1,0],.5),
 row(2,[0,0,1],.5),row(3,[1,1,0],.5)],[0,2,3,1]);
const ties=fixture('cross-chunk-exact-tie',[row(2,[1,0,0],.5),row(2,[0,1,0],.25),
 row(2,[0,0,1],.75),row(2,[1,1,1],.5)],[0,1,2,3]);
function boundary(name,first){const r=Array.from({length:66},(_,i)=>row(i+1,[.25,.5,.75],1/256));
 r[first]=row(first+1,[1,0,0],1);r[first+1]=row(first+2,[0,1,0],1);r[65]=row(66,[0,0,1],.5);
 return fixture(name,r,r.map((_,i)=>i));}
// Model actual K/J submissions; expected order above is explicitly independent.
function network(dispatches){const states=new Map();
 const before=(a,b)=>a[0]<0?false:b[0]<0?true:a[3]<b[3]||(a[3]===b[3]&&a[0]<b[0]);
 for(const d of dispatches.filter(d=>['seedOrderedReferences','compareSwapBitonicStage'].includes(d.entry))){
  const g=d.group.entries,table=new Float32Array(g[0].resource.buffer.bytes),source=new Float32Array(g[1].resource.buffer.bytes),out=g[2].resource.buffer;
  const [,capacity,,,start,end,k,j]=new Uint32Array(d.params);
  if(!states.has(out))states.set(out,Array.from({length:capacity},()=>[0,0,0,0]));const values=states.get(out);
  for(let t=0;t<table.length;t+=4){const [offset,count,padded]=table.slice(t,t+3);
   for(let local=0;local<padded;local++){const ix=offset+local;if(ix<start||ix>=end)continue;
    if(d.entry==='seedOrderedReferences')values[ix]=local<count?Array.from(source.slice(ix*4,ix*4+4)):[-1,0,0,0];
    else if(k<=padded){const peer=local^j;if(peer<=local||peer>=padded)continue;
     const swap=(local&k)===0?before(values[offset+peer],values[ix]):before(values[ix],values[offset+peer]);
     if(swap)[values[ix],values[offset+peer]]=[values[offset+peer],values[ix]];}
   }
  }
 }return states;
}
// One scalar centre, driven by actual submitted start/size and buffer ownership.
function composite(dispatches,states,records,reset=false){let C=[0,0,0],T=1,done=false,acc,doneBuffer;
 for(const d of dispatches.filter(d=>d.entry==='compositeReferenceChunk')){
  const g=d.group.entries,b=i=>g.find(v=>v.binding===i).resource.buffer;
  if(acc){assert.equal(b(6),acc);assert.equal(b(10),doneBuffer);}acc=b(6);doneBuffer=b(10);
  if(reset){C=[0,0,0];T=1;done=false;}
  const [start,size]=new Uint32Array(d.params),ids=states.get(b(2)).filter(v=>v[0]>=0).map(v=>v[0]);
  for(const id of ids.slice(start,start+size)){
   const r=records[id],a=Math.min(f(.99),f(r[11]));if(done||a<f(1/255))continue;
   const next=f(T*f(1-a));if(next<f(1e-4)){done=true;continue;}
   C=C.map((c,i)=>f(c+f(f(f(r[8+i])*a)*T)));T=next;
  }
 }return {values:[...C,T],done:Number(done)};
}
const evidence={status:'running',gpuExecuted:false,shaderExecuted:false,cases:[]};
try{
 for(const test of [crossing,ties,boundary('terminate-after-64-boundary',63),boundary('done-before-64-boundary',62)]){
  const t=fake(),requestAdapter=async()=>{const adapter=await t.requestAdapter(),request=adapter.requestDevice;
   adapter.requestDevice=async options=>{const device=await request(options),encode=device.createCommandEncoder;
    device.createCommandEncoder=(...args)=>{const encoder=encode(...args),begin=encoder.beginComputePass;
     encoder.beginComputePass=(...a)=>{const pass=begin(...a),set=pass.setPipeline,bind=pass.setBindGroup,dispatch=pass.dispatchWorkgroups;
      let pipeline,group;pass.setPipeline=p=>{pipeline=p;set(p);};pass.setBindGroup=(i,g)=>{group=g;bind(i,g);};
      pass.dispatchWorkgroups=(...grid)=>{dispatch(...grid);if(pipeline.compute.entryPoint==='compositeReferenceChunk')
       t.dispatches.at(-1).params=group.entries.find(e=>e.binding===7).resource.buffer.bytes.slice(0);};return pass;};return encoder;};return device;};return adapter;};
  await runCompositingDiagnostic({input:test.input,requestAdapter});
  const states=network(t.dispatches),expected=expectedSortedFixture(test),want=expected.frames[0];
  for(const rows of states.values())assert.deepEqual(rows.slice(0,test.order[0].length).map(v=>v[0]),test.order[0]);
  const actual=composite(t.dispatches,states,test.input.records),offset=(3*16+3)*4;
  assert.deepEqual(actual.values,want.accumulation.slice(offset,offset+4));assert.equal(actual.done,want.done[3*16+3]);
  if(test.input.records.length>64){assert.equal(actual.done,1);assert.notDeepEqual(composite(t.dispatches,states,test.input.records,true),actual);}
  const shader=t.shaders.find(s=>s.includes('fn compositeReferenceChunk'));
  for(const text of ['var accumulated = pixelAccumulation[pixelIndex];','if (pixelDone[pixelIndex] != 0u) { return; }',
   'sampleAlpha < (1.0 / 255.0)','testT < 0.0001','pixelDone[pixelIndex] = 1u;'])assert.ok(shader.includes(text));
  evidence.cases.push({name:test.name,order:test.order[0],center:actual,actualSubmissionsModeled:true});
 }
 assert.notDeepEqual(crossing.order[0],[0,1,2,3]); // per-input-chunk images would have wrong depth order
 assert.notDeepEqual(ties.order[0],[0,2,1,3]); // local-row tie would interleave two chunks
 evidence.status='pass';
}catch(error){evidence.status='failed';evidence.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await writeFile(process.argv[2],JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(evidence));

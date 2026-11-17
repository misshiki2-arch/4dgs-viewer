// CPU transport layered on the existing isolated diagnostic fake. Models the
// submitted commands and bound bytes; never consumes the fixture's expected.
// Import also runs that fake's existing v1 admission/ownership regression.
import assert from 'node:assert/strict';
import {fake} from './smoke_step122_compositing_diagnostic.mjs';
import {PRODUCTION_TILE_EXECUTION_PLAN_WORD as W} from '../demo/js/common_4dgs_production_tile_execution_plan_contracts.js';
const f=Math.fround;
export function textureTransport(fault=null) {
  const transport=fake(),events=[],chunks=[];
  let inputTexture=null,device;
  globalThis.GPUTextureUsage.TEXTURE_BINDING=4;
  const requestAdapter=async()=>{
    const adapter=await transport.requestAdapter();device=await adapter.requestDevice({requiredLimits:{maxStorageBuffersPerShaderStage:8}});
    Object.assign(device.limits,{maxTextureDimension2D:256,maxStorageTexturesPerShaderStage:4,maxSampledTexturesPerShaderStage:16});
    const createTexture=device.createTexture;
    device.createTexture=d=>{
      const t=createTexture(d);t.values=d.format==='rgba32float'?new Float32Array(d.size[0]*d.size[1]*4):new Uint8Array(d.size[0]*d.size[1]*4);
      if(d.format==='rgba32float')inputTexture=t;
      return t;
    };
    const resource=(group,index)=>group.entries.find(e=>e.binding===index).resource;
    const buf=(g,i)=>resource(g,i).buffer;
    const float=(g,i)=>new Float32Array(buf(g,i).bytes);
    const uint=(g,i)=>new Uint32Array(buf(g,i).bytes);
    const texture=(g,i)=>resource(g,i).texture;
    const execute=(pipeline,g,grid)=>{
      const entry=pipeline.compute.entryPoint;events.push({entry,grid});
      if(entry==='writeDiagnosticRows') {
        const source=float(g,0),t=texture(g,1),[start,count]=uint(g,2);
        assert.equal(g.layout.entries[1].storageTexture.format,'rgba32float');assert.equal(t,inputTexture);
        assert.equal(t.d.format,'rgba32float');
        for(let local=0;local<count;local++)for(let component=0;component<3;component++) {
          const row=fault==='row-address'?(start+local)^1:start+local;
          const j=row*3+component,x=j%t.d.size[0],y=Math.floor(j/t.d.size[0]);
          if(fault!=='wrong-write-target')t.values.set(source.slice(local*12+component*4,local*12+component*4+4),(y*t.d.size[0]+x)*4);
        }
        Object.assign(events.at(-1),{start,count,texture:0});return;
      }
      if(entry==='readDiagnosticReferences') {
        const t=texture(g,0),refs=float(g,1),observed=float(g,2),[count]=uint(g,3);
        assert.equal(t,inputTexture);assert.equal(g.layout.entries[0].texture.sampleType,'unfilterable-float');
        for(let slot=0;slot<count;slot++) {
          const row=refs[slot*4];if(row<0)continue;
          const values=t.values.slice(row*12,row*12+12);
          observed.set(values,slot*12);
          // Fault injection changes only the actual reference's read depth/key.
          const key=fault==='reference-key'?t.values[(row^1)*12+6]:values[6];
          refs.set([row,0,values[3],key],slot*4);
        }
        Object.assign(events.at(-1),{texture:0,observed:buf(g,2),references:buf(g,1)});return;
      }
      if(['seedOrderedReferences','compareSwapBitonicStage','validateOrderedReferences'].includes(entry)) {
        const table=float(g,0),source=float(g,1),out=float(g,2),summary=uint(g,3),p=uint(g,4),plan=uint(g,5);
        const [,capacity,,,start,end,k,j]=p;
        assert.equal(buf(g,1),events.find(e=>e.entry==='readDiagnosticReferences').references);
        const before=(a,b)=>a[0]<0?false:b[0]<0?true:a[3]<b[3]||(a[3]===b[3]&&a[0]<b[0]);
        for(let tile=0;tile<table.length;tile+=4){const [offset,count,padded]=table.slice(tile,tile+3);
          for(let local=0;local<padded;local++) {
            const ix=offset+local;if(ix<start||ix>=end||ix>=capacity)continue;
            if(entry==='seedOrderedReferences')out.set(local<count?source.slice(ix*4,ix*4+4):[-1,0,0,0],ix*4);
            else if(entry==='compareSwapBitonicStage'&&k<=padded){
              const peer=local^j;if(peer<=local||peer>=padded)continue;
              const a=out.slice(ix*4,ix*4+4),b=out.slice((offset+peer)*4,(offset+peer)*4+4);
              if((local&k)===0?before(b,a):before(a,b)){out.set(b,ix*4);out.set(a,(offset+peer)*4);}
            } else if(entry==='validateOrderedReferences') {
              const a=out.slice(ix*4,ix*4+4);
              if(local>=count){if(a[0]!==-1)summary[20]++;continue;}
              if(!(Number.isInteger(a[0])&&a[0]>=0&&a[0]<plan[W.recordCount]&&a[3]>0))summary[20]++;
              if(local+1<count){const b=out.slice((ix+1)*4,(ix+1)*4+4);if(before(b,a)||a[0]===b[0])summary[20]++;}
              summary[0]++;plan[W.sortedReferenceCount]++;
            }
          }
        }return;
      }
      const t=texture(g,0);assert.equal(t,inputTexture);
      assert.equal(g.layout.entries[0].texture.sampleType,'unfilterable-float');
      const table=float(g,1),refs=float(g,2),image=texture(g,3),summary=float(g,4),params=float(g,5),
        accum=float(g,6),execution=uint(g,7),evidence=uint(g,8),plan=uint(g,9),done=uint(g,10);
      const width=params[4],height=params[5],tileCols=params[1];
      if(entry==='clearProductionAccumulation') {
        accum.fill(0);done.fill(0);image.values.fill(0);
        for(let i=0;i<width*height;i++)accum[i*4+3]=1;return;
      }
      if(entry==='compositeReferenceChunk') {
        const [start,size]=execution;
        const terminate=pipeline.compute.module.code.includes('TERMINATION_ENABLED: bool = true');
        for(let tile=0;tile<table.length;tile+=4){const count=table[tile+1];const amount=Math.max(0,Math.min(count,start+size)-start);
          evidence[0]+=amount;plan[W.compositedReferenceCount]+=amount;}
        for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
          const pix=y*width+x,ti=(Math.floor(y/16)*tileCols+Math.floor(x/16))*4;
          const [offset,count]=table.slice(ti,ti+2);
          if(done[pix])continue;
          for(let local=start;local<Math.min(count,start+size);local++) {
            const row=refs[(offset+local)*4],r=t.values.slice(row*12,row*12+12);
            const dx=x-r[0],dy=y-r[1];
            const power=f(f(f(r[4]*dx)*dx)+f(f(f(2*r[5])*dx)*dy)+f(f(r[7]*dy)*dy));
            const weight=f(Math.exp(f(-.5*Math.min(80,Math.max(0,power)))));
            const alpha=Math.max(0,Math.min(f(.99),f(r[11]*weight)));
            if(alpha<f(1/255))continue;
            const oldT=accum[pix*4+3],next=f(oldT*f(1-alpha));
            if(terminate&&next<f(1e-4)){done[pix]=1;evidence[10]++;break;}
            for(let c=0;c<3;c++)accum[pix*4+c]=f(accum[pix*4+c]+f(f(Math.max(0,r[8+c])*alpha)*oldT));
            accum[pix*4+3]=next;
          }
        }
        chunks.push({start,size,center:Array.from(accum.slice((3*width+3)*4,(3*width+3)*4+4)),done:done[3*width+3]});return;
      }
      if(entry==='writeProductionOutput') {
        for(let i=0;i<width*height;i++)for(let c=0;c<4;c++)image.values[i*4+c]=Math.round(255*Math.min(1,Math.max(0,c<3?accum[i*4+c]:f(1-accum[i*4+3]))));return;
      }
      if(entry==='finalizeSummary') {
        // Only diagnostic reader's selected counters are modeled; no claim to
        // interpret every production summary field or WGSL instruction.
        for(const i of [2,3,10,11])summary[i]=evidence[0];summary[40]=evidence[10];return;
      }
      throw Error('unmodeled-command:'+entry);
    };
    device.createCommandEncoder=()=>{
      const commands=[];
      return {beginComputePass(){let pipeline,group;return {setPipeline:p=>{pipeline=p;},setBindGroup:(_,g)=>{group=g;},
        dispatchWorkgroups(...grid){const p=pipeline,g=group;commands.push(()=>execute(p,g,grid));},end(){}};},
        copyBufferToBuffer(a,ao,b,bo,n){commands.push(()=>new Uint8Array(b.bytes,bo,n).set(new Uint8Array(a.bytes,ao,n)));},
        copyTextureToBuffer({texture:t},{buffer,bytesPerRow},{width,height}){commands.push(()=>{
          for(let y=0;y<height;y++)new Uint8Array(buffer.bytes,y*bytesPerRow,width*4).set(t.values.slice(y*width*4,(y+1)*width*4));
        });},finish:()=>commands};
    };
    device.queue.submit=commands=>{for(const list of commands)for(const command of list)command();};
    return {requestDevice:async()=>device};
  };
  return {requestAdapter,transport,events,chunks,get texture(){return inputTexture;}};
}

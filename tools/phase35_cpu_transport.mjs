// CPU model of the commands submitted to the development backend. Each pass
// consumes its bound buffers and the dispatch dimensions at execution time.
import assert from 'node:assert/strict';
import {deferred} from './step123_gpu_transport_fixture.mjs';
const u=b=>new Uint32Array(b.data), f=b=>new Float32Array(b.data);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function project(bank,slot,P,time,modifier,sigma){
  const a=f(bank).slice(slot*24,slot*24+24);
  const quaternion=i=>Array.from(a.slice(i,i+4),x=>x/Math.hypot(...a.slice(i,i+4)));
  const [l,xl,yl,zl]=quaternion(4),[r,xr,yr,zr]=quaternion(8);
  const L=[[l,-xl,yl,-zl],[xl,l,-zl,-yl],[-yl,zl,l,-xl],[zl,yl,xl,l]];
  const R=[[r,-xr,yr,zr],[xr,r,-zr,yr],[-yr,zr,r,xr],[-zr,-yr,-xr,r]];
  const rot=R.map(row=>row.map((_,i)=>dot(row,L.map(line=>line[i]))));
  const scales=[...a.slice(12,15),a[15]*sigma].map(v=>Math.max(1e-6,v*modifier));
  const covariance=(i,j)=>rot.reduce((sum,row,k)=>sum+scales[k]**2*row[i]*row[j],0);
  const ct=Math.max(covariance(3,3),1e-8),coupling=[0,1,2].map(k=>covariance(k,3));
  const dt=time-a[19],w=Math.exp(-.5*dt**2/ct);
  if(w<=.05)return null;
  const xyz=[...coupling.map((v,i)=>a[i]+dt*v/ct),1];
  const view=[0,1,2].map(i=>Array.from(P.slice(12+4*i,16+4*i)));
  const [x,y,z]=view.map(r=>dot(r,xyz));
  const center=[P[6]*P[8]*x/z+P[10],P[9]*y/z+P[11]];
  if(!(z>1e-6 && center[0]>=0 && center[0]<P[1] && center[1]>=0 && center[1]<P[2]))return null;
  const axes=[x,y].map((v,i)=>{
    const focal=P[8+i], edge=1.3*P[1+i]/(2*focal);
    const slope=Math.max(-edge,Math.min(edge,v/z));
    return [0,1,2].map(j=>focal/z*(view[i][j]-slope*view[2][j]));
  });
  const form=(a,b)=>a.reduce((sum,v,i)=>sum+v*b.reduce((s,k,j)=>s+k*(covariance(i,j)-coupling[i]*coupling[j]/ct),0),0);
  const A=form(axes[0],axes[0])+.3,B=form(axes[0],axes[1]),C=form(axes[1],axes[1])+.3;
  const det=A*C-B*B,half=(A+C)/2,radius=Math.ceil(3*Math.sqrt(half+Math.sqrt(Math.max(.1,half*half-det))));
  const bounds=center.map((v,i)=>[Math.max(0,Math.trunc((v-radius)/16)),Math.min(Math.ceil(P[1+i]/16),Math.trunc((v+radius+15)/16))]);
  return {center,depth:z,rect:[bounds[0][0],bounds[1][0],bounds[0][1],bounds[1][1]],conic:[C/det,-B/det,A/det],
    color:Array.from(a.slice(16,19),x=>Math.max(0,.5+.28209479177387814*x)),alpha:w/(1+Math.exp(-a[3]))};
}

export function cpuDevice(context,timestamps=false){
  const events=[],resources=[],loss=deferred(),hooks={};let lost=false;
  const limits={maxBufferSize:2**28,maxStorageBufferBindingSize:2**27,maxComputeInvocationsPerWorkgroup:256,
    maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:256,maxComputeWorkgroupsPerDimension:65535,
    maxComputeWorkgroupStorageSize:16384,maxStorageBuffersPerShaderStage:8,maxTextureDimension2D:8192,maxTextureArrayLayers:256,minUniformBufferOffsetAlignment:256,
    maxStorageTexturesPerShaderStage:4,maxSampledTexturesPerShaderStage:16,maxUniformBuffersPerShaderStage:12};
  const own=(label,obj)=>{const r={...obj,label,destroyCount:0,destroy(){assert.equal(++this.destroyCount,1);events.push(['destroy',label]);}};
    resources.push(r);return r;};
  let projections=[],sorted=[],references=[],ordered=[],counts=[],ranges=[],nonempty=[];
  function simulate(name,b,groups){
    const get=key=>b.find(v=>v.buffer?.label==='phase35-'+key)?.buffer;
    const state=get('state'),s=state&&u(state),frame=get('frame'),v=frame&&u(frame),P=frame&&f(frame);
    const params=b.find(v=>v.buffer?.label==='phase35-parameters');
    const band=params?u(params.buffer)[params.offset/4]:0;
    if(groups===0)return;
    const record=get('frontInfo'),h=record&&u(record);
    const expected=layer=>[v[50],v[52],v[44],v[45],layer,v[48],v[49],v[51]];
    function valid(layer){
      return h[3]===0 && h[4]===v[50] && h[0]<3 && (!h[2]||h[2]===h[0]) &&
        layer===(h[0]===1?2:1) && expected(layer).every((word,i)=>h[layer*8+i]===word);
    }
    const proof=(prior,slot,refs)=>prior+84*slot+(refs?256*slot:0);
    const approved=()=>valid(h[1]) && s[0]===1 && s[13]===0 && s[15]===v[52] &&
      v.slice(48,52).every((x,i)=>s[i+1]===x) && s[5]===v[46] && s[9]===v[59] &&
      s[6]<=s[5] && s[7]===Math.min(s[6],v[47]) && s[7]===s[17] && s[10]===s[5] &&
      s[8]===s[11] && s[8]===s[12] && s[8]<=115*s[7]*s[9] &&
      s[18]===h[1] && s[19]===(s[8]?h[1]:0);
    hooks.before?.(name,{s,h,v,b});
    switch(name){
    case 'reserveLayer':{
      const pick=s[20];
      if(h[3] || h[0]>2 || h[2]!==pick || v[50]<=h[4] || (pick?
        pick!==(h[0]===1?2:1) || pick!==h[1] || s[14]!==proof(h[0],pick,s[8]) ||
        h[8*pick]!==h[4] || h[8*pick+4]!==pick || h[8*pick+5]!==v[48] || h[8*pick+6]!==v[49]:
        s[14]!==0)){h[3]=1;break;}
      if(pick)h[0]=pick;
      h[1]=h[0]===1?2:1;h[4]=v[50];h.set(expected(h[1]),h[1]*8);
      break;}
    case 'clearImage':{
      if(valid(h[1])){
        const pixels=b.at(-1).texture.layers[h[1]-1];
        for(let y=0;y<v[45];y++)pixels.fill(0,y*2560,y*2560+v[44]*4);
        s[18]=h[1];
      }
      break;}
    case 'evaluate':{
      projections=[];const ranks=u(get('rank'));
      for(let i=0;i<Math.min(groups*256,v[46]);i++){
        assert.equal(u(get('bank'))[i*v[56]*24+20],i*v[56]*8);
        projections[i]=project(get('bank'),i*v[56],P,P[52],P[53],P[54]);ranks[i]=Number(!!projections[i]);s[10]++;
      }
      break;}
    case 'scanValid': case 'scanBand':{
      const arr=u(name==='scanValid'?get('rank'):get('offsets')),sums=u(get('block'));
      const count=name==='scanValid'?v[46]:s[7];
      for(let g=0;g<groups;g++){let total=0;for(let i=g*256;i<Math.min(count,(g+1)*256);i++){const n=arr[i];arr[i]=total;total+=n;}sums[g]=total;}break;}
    case 'sumValid': case 'sumBand':{
      const first=name==='sumValid',n=first?v[46]:s[7],sums=u(get('block')),args=u(get('indirect'));
      let total=0;for(let i=0;i<Math.ceil(n/256);i++){const x=sums[i];sums[i]=total;total+=x;}
      if(first){s[6]=total;s[7]=Math.min(total,v[47]);args.set([Math.ceil(s[7]/256),1,1]);}
      else{s[16]=total;s[8]+=total;args.set([Math.ceil(total/256),1,1],3);}
      break;}
    case 'compact':{
      const output=u(get('depth0')),ranks=u(get('rank')),sums=u(get('block'));
      for(let i=0;i<v[46];i++){
        const index=ranks[i]+sums[i>>8];
        if(projections[i]&&index<s[7]){f(get('depth0'))[2*index]=projections[i].depth;output[2*index+1]=i;s[17]++;}
      }
      break;}
    case 'histDepth': case 'histTile': case 'scatterDepth': case 'scatterTile':{
      const depth=name.endsWith('Depth'),hist=name.startsWith('hist'),n=depth?s[7]:s[16];
      const h=u(get('histogram')),src=u(b[2].buffer),step=depth?2:1,shift=u(params.buffer)[params.offset/4+1];
      assert.equal(groups,Math.ceil(n/256));
      for(let group=0;group<groups;group++){
        const bins=Array(16).fill(0);
        for(let i=group*256;i<Math.min(n,(group+1)*256);i++){
          const d=(src[step*i]>>>shift)&15,rank=bins[d]++;
          if(!hist){const offset=h.slice(0,d).reduce((a,b)=>a+b,0)+h[32+d*groups+group]+rank;
            u(b[3].buffer).set(src.subarray(step*i,step*i+step),step*offset);}
        }
        if(hist)bins.forEach((count,d)=>{h[32+d*groups+group]=count;});
      }break;}
    case 'prefixDepth':case 'prefixTile':{
      const n=name==='prefixDepth'?s[7]:s[16],ng=Math.ceil(n/256),h=u(get('histogram'));
      assert.equal(groups,16);
      for(let d=0;d<16;d++){let total=0;
        for(let g=0;g<ng;g++){const i=32+d*ng+g,x=h[i];h[i]=total;total+=x;}h[d]=total;}
      break;}
    case 'bandCount':{
      sorted=Array.from({length:s[7]},(_,i)=>u(get('depth0'))[i*2+1]);
      counts=sorted.map(i=>{const [x,y,X,Y]=projections[i].rect;return Math.max(0,Math.min(X,band*5+5)-Math.max(x,band*5))*(Y-y);});
      u(get('offsets')).set(counts);break;}
    case 'bandOffsets':{const offsets=u(get('offsets')),sums=u(get('block'));
      for(let i=0;i<s[7];i++)offsets[i]+=sums[i>>8];break;}
    case 'emit':{
      references=[];const offsets=u(get('offsets'));
      sorted.forEach((i,rank)=>{const [x,y,X,Y]=projections[i].rect;
        assert.equal(references.length,offsets[rank]);for(let j=y;j<Y;j++)for(let k=Math.max(x,band*5);k<Math.min(X,5*band+5);k++)
          references.push(((j*5+k-5*band)<<15)|rank);});
      assert.equal(groups,Math.ceil(references.length/256));s[11]+=references.length;u(get('pairs0')).set(references);break;}
    case 'ranges':{
      ordered=Array.from(u(get('pairs0')).subarray(0,s[16]));
      ranges=[];for(let i=0;i<ordered.length;i++){assert.ok(i===0||ordered[i-1]<=ordered[i]);const tile=ordered[i]>>>15;
        (ranges[tile]??=[]).push(ordered[i]&32767);}break;}
    case 'listTiles':{
      if(!s[16])ranges=[];nonempty=[];
      ranges.forEach((list,tile)=>{s[12]+=list.length;nonempty.push(tile);});
      u(get('indirect')).set([nonempty.length,1,1],6);s[9]++;break;}
    case 'compose':{
      if(!valid(h[1]))break;
      const pixels=b.at(-1).texture.layers[h[1]-1];s[19]|=h[1];assert.equal(groups,nonempty.length);
      for(const tile of nonempty){const x0=(5*band+tile%5)*16,y0=Math.floor(tile/5)*16;
        for(let y=y0;y<Math.min(y0+16,v[45]);y++)for(let x=x0;x<Math.min(x0+16,v[44]);x++){
          let T=1;const rgb=[0,0,0];
          for(const rank of ranges[tile]){const p=projections[sorted[rank]],dx=x-p.center[0],dy=y-p.center[1];
            const [a,b,c]=p.conic;const alpha=Math.fround(Math.min(.99,p.alpha*Math.exp(-.5*Math.min(80,Math.max(0,a*dx*dx+2*b*dx*dy+c*dy*dy)))));
            if(alpha<Math.fround(1/255))continue;const next=Math.fround(T*Math.fround(1-alpha));if(next<Math.fround(.0001))break;
            for(let j=0;j<3;j++)rgb[j]+=p.color[j]*alpha*T;T=next;}
          pixels.set([...rgb,1-T].map(n=>Math.round(255*Math.min(1,n))),(y*640+x)*4);
        }}break;}
    case 'terminal':s.set([Number(!hooks.invalid&&s[10]===v[46]&&s[17]===s[7]&&s[9]===v[59]&&s[11]===s[8]&&s[12]===s[8]),...v.slice(48,52),v[46]]);
      s[15]=v[52];break;
    case 'chooseLayer':s[20]=approved()?h[1]:0;break;
    case 'picture':case 'annotation':{
      const ok=s[20]===h[1]&&approved(),slot=ok?s[20]:h[0];
      if(name==='picture'){
        assert.equal(b[0].dimension,'2d-array');
        events.push(['picture-layer',slot,b[0].texture.label]);
      }else events.push(['front',Number(ok),...(slot?h.slice(8*slot,8*slot+4):[0,0,0,0])]);
      break;}
    case 'verifyLayer':{
      if(approved()&&s[20]===h[1])s[14]=proof(h[0],s[20],s[8]);
      break;}
    default:throw Error('unmodeled compute pass '+name);
    }
  }
  function pass(ops,render){
    let pipe,bindings;
    const run=(n,indirect)=>{const name=(pipe.compute??pipe.fragment).entryPoint;
      events.push([indirect?'indirect':render?'render':'dispatch',name,n]);
      simulate(name,bindings,n);};
    return {setPipeline:p=>pipe=p,setBindGroup:(_,g)=>bindings=g.entries.map(x=>x.resource),
      dispatchWorkgroups:n=>ops.push(()=>run(n,false)),dispatchWorkgroupsIndirect:(b,o)=>ops.push(()=>run(u(b)[o/4],true)),
      draw:n=>ops.push(()=>run(n,false)),end(){}};
  }
  let timestamp=0n;
  const features=new Set(timestamps?['timestamp-query']:[]);
  const gpu={limits,features:new Set(),createQuerySet:d=>own('phase35-evaluation-query',{values:new BigUint64Array(d.count)}),lost:loss.promise,addEventListener(){},destroy(){if(!lost){lost=true;loss.resolve({message:'CPU device retired'});}},
    pushErrorScope(){},popErrorScope:async()=>null,createBindGroupLayout:d=>d,createPipelineLayout:d=>d,createBindGroup:d=>d,
    createShaderModule:d=>d,createComputePipeline:d=>({...d,getBindGroupLayout:()=>({})}),createRenderPipeline:d=>({...d,getBindGroupLayout:()=>({})}),
    createBuffer:d=>own(d.label,{size:d.size,data:new ArrayBuffer(d.size),async mapAsync(){events.push(['map',d.label]);await hooks.map?.(d.label);},
      getMappedRange(){return this.data;},unmap(){}}),
    createTexture:d=>{
      assert.equal(d.size[2],2);
      return own(d.label,{layers:Array.from({length:2},()=>new Uint8Array(d.size[0]*d.size[1]*4)),
        createView({dimension}){assert.equal(dimension,'2d-array');return {texture:this,dimension};}});
    },
    createCommandEncoder(){const ops=[];return {beginComputePass:({timestampWrites}={})=>{
        const p=pass(ops,false);if(!timestampWrites)return p;
        const {querySet,beginningOfPassWriteIndex:start,endOfPassWriteIndex:end}=timestampWrites;
        if(start!==undefined)ops.push(()=>{querySet.values[start]=++timestamp;});
        return {...p,end(){if(end!==undefined)ops.push(()=>{querySet.values[end]=++timestamp;});}};
      },resolveQuerySet:(query,first,count,buffer,at)=>ops.push(()=>new BigUint64Array(buffer.data,at,count).set(query.values.slice(first,first+count))),beginRenderPass:()=>pass(ops,true),
      clearBuffer:b=>ops.push(()=>u(b).fill(0)),copyBufferToBuffer:(a,x,b,y,n)=>ops.push(()=>new Uint8Array(b.data,y,n).set(new Uint8Array(a.data,x,n))),
      copyTextureToBuffer:({texture,origin},{buffer,bytesPerRow},[w,h,depth])=>ops.push(()=>{
        assert.equal(depth,1);assert.equal(origin.x,0);assert.equal(origin.y,0);
        events.push(['save-layer',origin.z+1,texture.label,w,h,bytesPerRow]);
        for(let i=0;i<h;i++)new Uint8Array(buffer.data,i*bytesPerRow,w*4).set(texture.layers[origin.z].subarray(i*640*4,(i*640+w)*4));
      }),finish:()=>ops};},
    queue:{writeBuffer(b,o,a,start=0,n=a.byteLength){events.push(['write',b.label,n]);new Uint8Array(b.data,o,n).set(new Uint8Array(a.buffer??a,(a.byteOffset??0)+start,n));},
      submit:commands=>{events.push(['submit']);for(const ops of commands)for(const op of ops)op();},onSubmittedWorkDone:async()=>{events.push(['wait']);await hooks.wait?.();}}};
  const gpuContext=()=>({configure(){},getCurrentTexture:()=>({createView:()=>({})})});
  context.navigator={gpu:{requestAdapter:async()=>({limits,features,requestDevice:async options=>{for(const feature of options.requiredFeatures??[]){assert.ok(features.has(feature));gpu.features.add(feature);}return gpu;}}),
    getPreferredCanvasFormat:()=>'rgba8unorm'}};
  return {gpu,events,resources,hooks,gpuContext,lose:()=>gpu.destroy()};
}

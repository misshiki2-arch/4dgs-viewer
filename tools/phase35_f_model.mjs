// CPU transport for the production encoders. No WebGPU entry points are opened.
import assert from 'node:assert/strict';
// Quantize a nonnegative finite channel at the intermediate surface boundary.
function half(value){
  if(value<=0)return 0;
  const exp=Math.max(-14,Math.floor(Math.log2(value)));
  const units=value*2**(10-exp),low=Math.floor(units);
  const rounded=units-low===.5?low+(low&1):Math.round(units);
  return Math.min(31744,(exp+14)*1024+rounded);
}
const words=b=>new Uint32Array(b.data),floats=b=>new Float32Array(b.data);
export function gate(){
  let resolve,reject;
  const promise=new Promise((a,b)=>{resolve=a;reject=b;});
  return {promise,resolve,reject};
}

export function transport(){
  Object.assign(globalThis,{GPUBufferUsage:{STORAGE:1,UNIFORM:2,MAP_READ:4,INDEX:8,INDIRECT:16,COPY_SRC:32,COPY_DST:64},
    GPUTextureUsage:{RENDER_ATTACHMENT:1,STORAGE_BINDING:2,TEXTURE_BINDING:4,COPY_SRC:8},GPUMapMode:{READ:1}});
  const events=[],resources=[],hooks={},loss=gate(),byName={},bindings={};
  let live=0,peak=0;
  function own(obj){
    live+=obj.size;peak=Math.max(live,peak);
    resources.push(obj);byName[obj.label]=obj;
    return Object.assign(obj,{destroy(){assert(!this.dead);this.dead=true;live-=this.size;}});
  }
  function tex({size:[w,h],label,format}){
    const bpp=format==='rgba16float'?8:4;
    return {label,format,w,h,width:w,height:h,bpp,size:w*h*bpp,data:new ArrayBuffer(w*h*bpp),
      createView({label}){return {label,texture:this};}};
  }
  function context(){
    const canvas=tex({size:[1280,720],format:'rgba8unorm',label:'canvas'});
    return {configure({usage,alphaMode}){assert.equal(usage,GPUTextureUsage.RENDER_ATTACHMENT);assert.equal(alphaMode,"opaque");},unconfigure(){},getCurrentTexture:()=>canvas};
  }
  const canvases=[0,1].map(()=>({style:{},getContext:context}));
  function prefix(data,first,length){
    let carry=0;
    for(let start=0;start<length;start+=256){
      let sum=0;
      for(let j=start;j<Math.min(start+256,length);j++){
        const count=data[first+j];
        data[first+j]=carry+sum;sum+=count;
      }
      carry+=sum;
    }
    return carry;
  }
  function simulate(key,bindings,groups,view,indirect){
    const b=bindings.map(x=>x?.buffer??x?.texture);
    for(const obj of b)if(obj)assert(!obj.dead);
    const frame=b.find(x=>x?.label==='frame');
    const W=frame?words(frame):[],P=frame?floats(frame):[];
    const [w,h,K,cap,step]=W.slice(44,49);
    if(key==='prepare'){
      const [start,count]=words(b[2]);
      assert.equal(groups[0],Math.ceil(count/256));
      assert.deepEqual(b.map(x=>x.label),['mother','derived','window']);
      assert.deepEqual([...floats(b[2]).slice(2)],[1,1]);
      const source=f(b[0]),input=words(b[0]),dest=f(b[1]);
      for(let i=start;i<start+count;i++){
        const a=source.subarray(i*24,i*24+24),k=i*12;
        assert.equal(input[i*24+20],i);
        dest[k+11]=-1;
        if(!input[i*24+22])continue;
        const {covariance,coupling,C}=spatial(a);
        if(coupling.some(v=>Math.abs(v)>Math.sqrt(3.4028234663852886e38)))continue;
        dest.set([...coupling,covariance(3,3),C(0,0),C(1,1),C(2,2),a[21],
          C(0,1),C(0,2),C(1,2),1/(1+Math.exp(-a[3]))],k);
      }
    }else if(key==='project'){
      assert.equal(groups[0],Math.ceil(K/256));
      assert.deepEqual([...W.slice(56,60)],[1280,720,0,1]);
      assert.equal(K,Math.ceil(W[49]/step));
      if(hooks.sortInput)return hooks.sortInput(words(b[4]),K,cap,step);
      const source=words(b[1]),dst=words(b[3]),data=f(b[3]),raw=words(b[4]),depth=f(b[4]);
      for(let i=0;i<K;i++){
        const slot=i*step;
        assert.equal(source[slot*24+20],slot);
        const p=source[slot*24+22]?project(b[1],b[2],slot,P,P[52]):null;
        raw[i]=0xffffffff;
        if(!p)continue;
        depth[i]=p.depth;
        const [x,y,r,s]=p.rect;
        data.set([...p.center,0,0,...p.conic,p.alpha,...p.color,p.depth],i*12);
        dst[i*12+2]=x|y<<16;dst[i*12+3]=r|s<<16;
      }
    }else if(key==='fixed0'){
      assert.equal(groups[0],Math.ceil(K/2048));
      const counts=words(b[2]),raw=words(b[1]);
      for(let n=0;n<groups[0];n++){
        let count=0;
        for(let j=2048*n;j<Math.min(K,2048*n+2048);j++)if(raw[j]!==0xffffffff)count++;
        counts[n]=count;
      }
    }else if(key==='fixed1'){
      const offsets=words(b[1]);
      words(b[2])[0]=prefix(offsets,0,Math.ceil(K/2048));
    }else if(key==='fixed2'){
      const raw=words(b[1]),offsets=words(b[2]),keys=words(b[3]),order=words(b[4]);
      for(let n=0;n<groups[0];n++){
        let dest=offsets[n];
        for(let j=n*2048;j<Math.min(K,(n+1)*2048)&&dest<cap;j++)
          if(raw[j]!==0xffffffff){keys[dest]=raw[j];order[dest++]=j;}
      }
    }else if(key==='admit'){
      const A=words(b[2])[0]=Math.min(words(b[1])[0],cap);
      assert(A<=words(b[2])[1]);
      words(b[3]).set([6144,Math.ceil(A/1024),0,0,0]);
    }else if(key==='fixed3'){
      const [a,c]=words(b[1]);
      words(b[0]).set([Math.max(1,Math.ceil(Math.min(a,c)/2048)),1,1,0]);
    }else if(key.startsWith('fixed')){
      const n=Number(key.slice(5)),shift=Math.floor((n-4)/3)*8;
      if(n%3===2){
        const [g,y,z,pad]=words(b[0]),hist=words(b[2]),totals=words(b[3]);
        assert.deepEqual([groups[0],y,z,pad],[256,1,1,0]);
        assert(b[0].usage&GPUBufferUsage.UNIFORM);
        assert(g>=1&&hist.length>=256*g);
        for(let d=0;d<256;d++)totals[d]=prefix(hist,d*g,g);
        return;
      }
      const [a,c]=words(b[0]),G=groups[0];
      assert.equal(G,Math.max(1,Math.ceil(Math.min(a,c)/2048)));
      if(n%3===1){
        const hist=words(b[3]),keys=words(b[2]);
        hist.fill(0,0,G*256);
        for(let j=0;j<a;j++)hist[((keys[j]>>>shift)&255)*G+(j>>>11)]++;
      }else{
        const keys=words(b[3]),values=words(b[7]),hist=words(b[4]),base=words(b[2]).slice();
        const dst=words(b[5]),ids=words(b[6]),rank=new Uint32Array(256);
        assert.equal(prefix(base,0,256),a);
        assert(dst.length>=a&&ids.length>=a&&keys.length>=a&&values.length>=a);
        for(let j=0;j<a;j++){
          if(!(j%2048))rank.fill(0);
          const digit=(keys[j]>>>shift)&255;
          const at=base[digit]+hist[digit*G+(j>>>11)]+rank[digit]++;
          dst[at]=keys[j];ids[at]=values[j];
        }
      }
    }else if(key==='init'){
      const V=words(b[2])[0];words(b[4]).set([0,(Math.max(1,V)-1)>>1,24,+!!V]);
    }else if(key==='countDepth'){
      const [prefix,,shift]=words(b[4]);
      for(const x of words(b[1]).slice(0,K))if(x!==0xffffffff&&((x&~(0xffffffff>>>(24-shift)))>>>0)===prefix)
        words(b[3])[(x>>>shift)&255]++;
    }else if(key==='chooseDepth'){
      const c=words(b[4]);if(!c[3])return;
      for(const [i,n] of words(b[3]).entries()){
        if(c[1]<n){c[0]|=i<<c[2];c[2]=Math.max(0,c[2]-8);break;}
        c[1]-=n;
      }
    }else if(key==='blend'){
      const result=view.pixels=new Float32Array(4*w*h);
      const A=words(b[1])[0];
      assert.deepEqual([...words(indirect)],[6144,Math.ceil(A/1024),0,0,0]);
      if(hooks.sortInput)return hooks.sorted(words(b[2]),A);
      const order=words(b[2]),splats=f(b[3]),bits=words(b[3]);
      for(let slot=0;slot<groups[1]*1024;slot++){
        if(slot>=A)continue;
        const k=order[A-1-slot]*12,lo=bits[k+2],hi=bits[k+3];
        const [x0,y0,x1,y1]=[lo&65535,lo>>>16,hi&65535,hi>>>16];
        const p={center:splats.subarray(k,k+2),conic:splats.subarray(k+4,k+7),alpha:splats[k+7],color:splats.subarray(k+8,k+11)};
        for(let y=y0*16;y<Math.min(y1*16,h);y++)for(let x=x0*16;x<Math.min(x1*16,w);x++){
          const dx=x-p.center[0],dy=y-p.center[1],[a,b,c]=p.conic;
          const alpha=Math.min(.99,p.alpha*Math.exp(-.5*Math.min(80,Math.max(0,a*dx*dx+2*b*dx*dy+c*dy*dy))));
          if(alpha<Math.fround(1/255))continue;
          for(let ch=0;ch<4;ch++){
            const i=(y*w+x)*4+ch;
            result[i]=result[i]*(1-alpha)+(ch===3?1:p.color[ch])*alpha;
          }
        }
      }
    }else if(key==='convert'){
      const dest=new Uint8ClampedArray(b[2].data),mid=new Uint16Array(b[1].data);
      for(let y=0;y<h;y++)for(let x=0;x<w*4;x++){
        const i=y*b[1].w*4+x,n=mid[i]=half(b[1].pixels[y*w*4+x]);
        const exp=n>>10;
        dest[y*b[2].w*4+x]=((n&1023)+(exp?1024:0))*2**(Math.max(1,exp)-25)*255;
      }
    }else if(key==='present'){
      const dest=words(view),src=words(b[1]);
      for(let y=0;y<720;y++)for(let x=0;x<1280;x++)
        dest[y*1280+x]=src[Math.floor((y+.5)*h/720)*b[1].w+Math.floor((x+.5)*w/1280)]|0xff000000;
    }else throw Error(key);
  }
  function pipeline(spec){
    if(spec.label==='blend')for(const mix of Object.values(spec.fragment.targets[0].blend))
      assert.deepEqual(mix,{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'});
    return {...spec,getBindGroupLayout:()=>spec.label};
  }
  function encoder(){
    const ops=[];
    function pass({label,colorAttachments,timestampWrites}){
      assert.equal(timestampWrites,undefined);
      assert.deepEqual(scopes,['internal','out-of-memory','validation']);
      let entries=[],groups,indirect;
      return {setPipeline(p){assert.equal(p.label,label);},
        setBindGroup(idx,g){
          assert.equal(g.layout,label);for(const e of g.entries)entries[e.binding]=e.resource;
          bindings[label]=g.entries.map(e=>e.binding);
          if(label==='project'){
            assert.deepEqual(bindings[label],[0,1,2,3,4]);
            assert.deepEqual(entries.map(e=>e.buffer.label),['frame','mother','derived','projected','rawKeys']);
          }
        },
        dispatchWorkgroups(...args){groups=()=>args;},
        dispatchWorkgroupsIndirect(buf,offset){assert(buf.usage&GPUBufferUsage.INDIRECT);assert.equal(buf.label,'radix_sortIndirectArgs');assert.equal(offset,0);groups=()=>words(buf);},
        setViewport(){},setScissorRect(){},setIndexBuffer(buf,fmt){assert.equal(buf.label,'index');assert.equal(fmt,'uint16');},
        drawIndexedIndirect(buf,offset){indirect=buf;assert.equal(buf.label,'args');assert.equal(offset,0);groups=()=>words(buf);},
        draw(n){assert.equal(n,3);groups=()=>[3];},
        end(){ops.push(()=>{events.push(label);simulate(label,entries,groups(),colorAttachments?.[0].view.texture,indirect);});}};
    }
    return {beginComputePass:pass,beginRenderPass:pass,finish:()=>ops,
      clearBuffer(b){ops.push(()=>words(b).fill(0));},
      copyBufferToBuffer(a,x,b,y,n){
        assert.deepEqual([a.label,x,b.label,y,n],['cursor',0,'focus',0,16]);
        ops.push(()=>new Uint8Array(b.data,y,n).set(new Uint8Array(a.data,x,n)));},
      copyTextureToBuffer({texture:t},{buffer,bytesPerRow},[w,h]){
        ops.push(()=>{
          assert(!t.dead);events.push(['copy',t.label,buffer.label]);
          for(let y=0;y<h;y++)new Uint8Array(buffer.data,y*bytesPerRow,w*t.bpp).set(new Uint8Array(t.data,y*t.w*t.bpp,w*t.bpp));
        });
      }};
  }
  const scopes=[];
  const device={lost:loss.promise,features:new Set(['timestamp-query']),limits:{
      maxComputeInvocationsPerWorkgroup:256,maxComputeWorkgroupSizeX:256,maxComputeWorkgroupSizeY:256,
      maxComputeWorkgroupStorageSize:16384,maxComputeWorkgroupsPerDimension:65535,maxBindingsPerBindGroup:1000,
      maxStorageBuffersPerShaderStage:8,maxUniformBufferBindingSize:65536,maxStorageTexturesPerShaderStage:4,
      maxSampledTexturesPerShaderStage:16,maxTextureDimension2D:8192,maxBufferSize:2**28,maxStorageBufferBindingSize:2**27},
    addEventListener(name,fn){assert.equal(name,'uncapturederror');hooks.uncaptured=fn;},
    pushErrorScope(kind){scopes.push(kind);},
    async popErrorScope(){
      assert(scopes.length);
      const kind=scopes.pop();return hooks.scope?.(kind)??null;
    },
    createShaderModule:spec=>spec,createRenderPipelineAsync:async spec=>pipeline(spec),
    createComputePipelineAsync:async spec=>pipeline(spec),createBindGroup:g=>g,
    createCommandEncoder:encoder,
    createTexture(spec){
      const U=GPUTextureUsage;
      assert.equal(spec.usage,U.TEXTURE_BINDING|(spec.label==='mid'?U.RENDER_ATTACHMENT:U.STORAGE_BINDING|U.COPY_SRC));
      return own(tex(spec));
    },
    createBuffer({size,label,usage}){
      const U=GPUBufferUsage;
      const flags=label==='cursor'?U.STORAGE|U.COPY_SRC:U.COPY_DST|(
        ['save','focus'].includes(label)?U.MAP_READ:
        ['window','frame'].includes(label)?U.UNIFORM:label==='index'?U.INDEX:
        label==='radix_sortIndirectArgs'?U.STORAGE|U.INDIRECT|U.UNIFORM:label==='args'?U.STORAGE|U.INDIRECT:U.STORAGE);
      assert.equal(usage,flags,label);
      return own({label,size,usage,data:new ArrayBuffer(size),mapState:'unmapped',
        async mapAsync(){
          assert(['focus','save'].includes(label));events.push(['map',label]);await hooks.map?.(label);this.mapState='mapped';},
        unmap(){this.mapState='unmapped';},getMappedRange(){assert.equal(this.mapState,'mapped');return this.data;}});
    },queue:{
      writeBuffer(b,off,src,x=0,len=src.byteLength){
        if(b.label==='frame')assert.equal(len,256);
        assert(!b.dead);events.push(['write',b.label,len,off]);new Uint8Array(b.data,off,len).set(new Uint8Array(src.buffer??src,src.byteOffset??x,len));
      },
      submit(commands){for(const list of commands)for(const op of list)op();},
      async onSubmittedWorkDone(){await hooks.terminal?.();}
    },destroy(){assert.equal(scopes.length,0);hooks.destroyed=true;loss.resolve({reason:'destroyed',message:'closed'});}
  };
  const gpu={requestAdapter:async()=>({limits:{...device.limits,...hooks.adapterLimits},features:device.features,requestDevice:async desc=>{
    hooks.requested=desc;Object.assign(device.limits,desc.requiredLimits,hooks.deviceLimits);assert.deepEqual(desc.requiredFeatures,[]);return device;
  }}),getPreferredCanvasFormat:()=>'rgba8unorm'};
  return {gpu,device,events,canvases,resources,byName,hooks,loss,bindings,get live(){return live;},get peak(){return peak;}};
}

// Reused numerical CPU model from phase35_cpu_transport.mjs (no VM context).
const f=floats;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function spatial(a,modifier=1,sigma=1){
  const quaternion=i=>Array.from(a.slice(i,i+4),x=>x/Math.max(1e-6,Math.hypot(...a.slice(i,i+4))));
  const [l,xl,yl,zl]=quaternion(4),[r,xr,yr,zr]=quaternion(8);
  const L=[[l,-xl,yl,-zl],[xl,l,-zl,-yl],[-yl,zl,l,-xl],[zl,yl,xl,l]];
  const R=[[r,-xr,yr,zr],[xr,r,-zr,yr],[-yr,zr,r,xr],[-zr,-yr,-xr,r]];
  const rot=R.map(row=>row.map((_,i)=>dot(row,L.map(line=>line[i]))));
  const scales=[...a.slice(12,15),a[15]*sigma].map(v=>Math.max(1e-6,v*modifier));
  const covariance=(i,j)=>rot.reduce((sum,row,k)=>sum+scales[k]**2*row[i]*row[j],0);
  const ct=Math.max(covariance(3,3),1e-8),coupling=[0,1,2].map(k=>covariance(k,3));
  return {ct,coupling,covariance,C:(i,j)=>covariance(i,j)-coupling[i]*coupling[j]/ct};
}
function project(bank,derived,slot,P,time){
  const a=f(bank).subarray(slot*24,slot*24+24),b=f(derived).subarray(slot*12,slot*12+12);
  const ct=Math.max(b[3],1e-8),coupling=Array.from(b.subarray(0,3));
  const matrix=[[b[4],b[8],b[9]],[b[8],b[5],b[10]],[b[9],b[10],b[6]]];
  const dt=time-a[19],w=Math.exp(-.5*dt**2/ct);
  if(w<=.05||!(b[11]>0))return null;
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
  const form=(a,b)=>a.reduce((sum,v,i)=>sum+v*b.reduce((s,k,j)=>s+k*matrix[i][j],0),0);
  const A=form(axes[0],axes[0])+.3,B=form(axes[0],axes[1]),C=form(axes[1],axes[1])+.3;
  const det=A*C-B*B,half=(A+C)/2,radius=Math.ceil(3*Math.sqrt(half+Math.sqrt(Math.max(.1,half*half-det))));
  const bounds=center.map((v,i)=>[Math.max(0,Math.trunc((v-radius)/16)),Math.min(Math.ceil(P[1+i]/16),Math.trunc((v+radius+15)/16))]);
  return {center,radius,depth:z,rect:[bounds[0][0],bounds[1][0],bounds[0][1],bounds[1][1]],conic:[C/det,-B/det,A/det],
    color:Array.from(a.slice(16,19),x=>Math.max(0,.5+.28209479177387814*x)),alpha:w*b[11]};
}


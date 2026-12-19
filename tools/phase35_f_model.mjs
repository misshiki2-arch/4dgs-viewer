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
  let packed,projection=[],live=0,peak=0;
  function own(obj){
    live+=obj.size;peak=Math.max(live,peak);
    resources.push(obj);byName[obj.label]=obj;
    return Object.assign(obj,{destroy(){assert(!this.dead);this.dead=true;live-=this.size;}});
  }
  function tex({size:[w,h],label,format}){
    const bpp=format==='rgba16float'?8:4;
    return {label,format,w,h,bpp,size:w*h*bpp,data:new ArrayBuffer(w*h*bpp),
      createView({label}){return {label,texture:this};}};
  }
  function context(){
    const canvas=tex({size:[1280,720],format:'rgba8unorm',label:'canvas'});
    return {configure({usage,alphaMode}){assert.equal(usage,GPUTextureUsage.RENDER_ATTACHMENT);assert.equal(alphaMode,"opaque");},unconfigure(){},getCurrentTexture:()=>canvas};
  }
  const canvases=[0,1].map(()=>({style:{},getContext:context}));
  function simulate(key,bindings,groups,view){
    const b=bindings.map(x=>x?.buffer??x?.texture);
    const F=byName.frame,W=words(F),P=floats(F),[w,h,K,cap,step]=W.slice(44,49);
    if(key==='prepare'){
      const [start,count]=words(b[2]);
      packed??={data:new ArrayBuffer(b[1].size)};
      assert.equal(groups[0],Math.ceil(count/256));
      words(packed).set(words(b[0]).subarray(0,count*24),start*24);
      for(let i=start;i<start+count;i++){
        const a=f(packed).slice(i*24,i*24+24),k=i*24;
        words(b[1])[k+22]=words(packed)[k+20];
        if(!words(packed)[k+22])continue;
        const {ct,coupling,C}=spatial(a);
        f(b[1]).set([...a.slice(0,3),1/(1+Math.exp(-a[3])),...coupling,ct,
          C(0,0),C(1,1),C(2,2),a[21],C(0,1),C(0,2),C(1,2),a[19],
          ...a.slice(16,19),a[15],a[12],a[13]],k);
        words(b[1])[k+23]=1;
      }
    }else if(key==='project'){
      assert.equal(groups[0],Math.ceil(K/256));
      for(let i=0;i<K;i++){
        const slot=i*step;
        const p=words(packed)[slot*24+22]?project(packed,slot,P,P[52],1,1):null;
        projection[i]=p;
        words(b[3])[i]=0xffffffff;
        if(!p)continue;
        floats(b[3])[i]=p.depth;
        const [x,y,r,s]=p.rect;
        floats(b[2]).set([...p.center,p.radius,p.depth,...p.conic,p.alpha,...p.color],i*12);
        words(b[2])[i*12+11]=x|y<<6|r<<11|s<<17;
      }
    }else if(key==='fixed0'){
      assert.equal(groups[0],Math.ceil(K/2048));
      for(let n=0;n<groups[0];n++)words(b[2])[n]=words(b[1]).slice(n*2048,Math.min(K,(n+1)*2048)).filter(x=>x!==0xffffffff).length;
    }else if(key==='fixed1'){
      words(b[2])[0]=words(b[1]).slice(0,Math.ceil(K/2048)).reduce((x,y)=>x+y,0);
    }else if(key==='fixed2'){
      for(let j=0,a=0;j<K&&a<cap;j++)if(words(b[1])[j]!==0xffffffff){
        words(b[3])[a]=words(b[1])[j];words(b[4])[a++]=j;
      }
    }else if(key==='admit'){
      const A=words(b[2])[0]=Math.min(words(b[1])[0],cap);
      words(b[3]).set([6144,Math.ceil(A/1024),0,0,0]);
    }else if(key==='fixed3'){
      words(b[0]).set([Math.max(1,Math.ceil(words(b[1])[0]/2048)),1,1]);
    }else if(key.startsWith('fixed')){
      const n=Number(key.slice(5)),A=words(b[0])[0];
      assert.equal(groups[0],n%3===2?256:Math.max(1,Math.ceil(A/2048)));
      if(n%3===0){
        const shift=(n-6)/3*8,keys=words(b[3]),values=words(b[7]);
        const buckets=Array.from({length:256},()=>[]);
        for(let j=0;j<A;j++)buckets[(keys[j]>>>shift)&255].push(j);
        for(const [dest,src] of buckets.flat().entries()){
          words(b[5])[dest]=keys[src];words(b[6])[dest]=values[src];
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
      assert.deepEqual(Array.from(words(byName.args)),[6144,Math.ceil(A/1024),0,0,0]);
      for(let slot=0;slot<groups[1]*1024;slot++){
        if(slot>=A)continue;
        const p=projection[words(b[2])[A-1-slot]], [x0,y0,x1,y1]=p.rect;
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
        const i=y*640*4+x,n=mid[i]=half(b[1].pixels[y*w*4+x]);
        const exp=n>>10;
        dest[i]=((n&1023)+(exp?1024:0))*2**(Math.max(1,exp)-25)*255;
      }
    }else if(key==='present'){
      const dest=words(view),src=words(b[1]);
      for(let y=0;y<720;y++)for(let x=0;x<1280;x++)
        dest[y*1280+x]=src[Math.floor((y+.5)*h/720)*640+Math.floor((x+.5)*w/1280)]|0xff000000;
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
      let entries=[],groups;
      return {setPipeline(p){assert.equal(p.label,label);},
        setBindGroup(idx,g){
          assert.equal(g.layout,label);for(const e of g.entries)entries[e.binding]=e.resource;
          bindings[label]=g.entries.map(e=>e.binding);
          if(label==='project'){
            assert.deepEqual(bindings[label],[0,1,2,3]);
            assert.deepEqual(entries.map(e=>e.buffer.label),['frame','coeff','projected','rawKeys']);
          }
        },
        dispatchWorkgroups(...args){groups=()=>args;},
        dispatchWorkgroupsIndirect(buf,offset){assert.equal(buf.label,'radix_sortIndirectArgs');assert.equal(offset,0);groups=()=>words(buf);},
        setViewport(){},setScissorRect(){},setIndexBuffer(buf,fmt){assert.equal(buf.label,'index');assert.equal(fmt,'uint16');},
        drawIndexedIndirect(buf,offset){assert.equal(buf.label,'args');assert.equal(offset,0);groups=()=>words(buf);},
        draw(n){assert.equal(n,3);groups=()=>[3];},
        end(){ops.push(()=>{events.push(label);simulate(label,entries,groups(),colorAttachments?.[0].view.texture);});}};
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
  const device={lost:loss.promise,features:new Set(['timestamp-query']),limits:{maxBufferSize:2**28,maxStorageBufferBindingSize:2**27},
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
        ['radix_sortIndirectArgs','args'].includes(label)?U.STORAGE|U.INDIRECT:U.STORAGE);
      assert.equal(usage,flags,label);
      return own({label,size,data:new ArrayBuffer(size),mapState:'unmapped',
        async mapAsync(){
          assert(['focus','save'].includes(label));events.push(['map',label]);await hooks.map?.(label);this.mapState='mapped';},
        unmap(){this.mapState='unmapped';},getMappedRange(){assert.equal(this.mapState,'mapped');return this.data;}});
    },queue:{
      writeBuffer(b,off,src,x=0,len=src.byteLength){
        if(b.label==='frame')assert.equal(len,256);
        events.push(['write',b.label,len]);new Uint8Array(b.data,off,len).set(new Uint8Array(src.buffer??src,src.byteOffset??x,len));
      },
      submit(commands){for(const list of commands)for(const op of list)op();},
      async onSubmittedWorkDone(){await hooks.terminal?.();}
    },destroy(){assert.equal(scopes.length,0);hooks.destroyed=true;loss.resolve({reason:'destroyed',message:'closed'});}
  };
  const gpu={requestAdapter:async()=>({features:device.features,requestDevice:async desc=>{
    assert.deepEqual(desc.requiredFeatures,[]);return device;
  }}),getPreferredCanvasFormat:()=>'rgba8unorm'};
  return {gpu,device,events,canvases,resources,byName,hooks,loss,bindings,get live(){return live;},get peak(){return peak;}};
}

// Reused numerical CPU model from phase35_cpu_transport.mjs (no VM context).
const f=floats;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
function spatial(a,modifier=1,sigma=1){
  const quaternion=i=>Array.from(a.slice(i,i+4),x=>x/Math.hypot(...a.slice(i,i+4)));
  const [l,xl,yl,zl]=quaternion(4),[r,xr,yr,zr]=quaternion(8);
  const L=[[l,-xl,yl,-zl],[xl,l,-zl,-yl],[-yl,zl,l,-xl],[zl,yl,xl,l]];
  const R=[[r,-xr,yr,zr],[xr,r,-zr,yr],[-yr,zr,r,xr],[-zr,-yr,-xr,r]];
  const rot=R.map(row=>row.map((_,i)=>dot(row,L.map(line=>line[i]))));
  const scales=[...a.slice(12,15),a[15]*sigma].map(v=>Math.max(1e-6,v*modifier));
  const covariance=(i,j)=>rot.reduce((sum,row,k)=>sum+scales[k]**2*row[i]*row[j],0);
  const ct=Math.max(covariance(3,3),1e-8),coupling=[0,1,2].map(k=>covariance(k,3));
  return {ct,coupling,covariance,C:(i,j)=>covariance(i,j)-coupling[i]*coupling[j]/ct};
}
function project(bank,slot,P,time,modifier,sigma){
  const a=f(bank).slice(slot*24,slot*24+24);
  const {ct,coupling,covariance}=spatial(a,modifier,sigma);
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
  return {center,radius,depth:z,rect:[bounds[0][0],bounds[1][0],bounds[0][1],bounds[1][1]],conic:[C/det,-B/det,A/det],
    color:Array.from(a.slice(16,19),x=>Math.max(0,.5+.28209479177387814*x)),alpha:w/(1+Math.exp(-a[3]))};
}


// Loaded only at the two explicit research entries.
// Same bounded {name,off,size,part} transport as the existing isolated receiver.
const chunk=512*1024;
function base64(view){
  let text='';
  for(let i=0;i<view.length;i+=8192)text+=String.fromCharCode(...view.subarray(i,i+8192));
  return btoa(text);
}
export function observation({scene,timing=false,detail=false,send=globalThis.phase35Write}){
  const jobs=new Set(),encoder=new TextEncoder();
  let seq=0,events=[],scheduled=false,gaps=0,device,b,alloc,release,track,query,resolve;
  const pool=[],busy=new Set();
  let capture=null,coeffSent=false,fullPending=false;
  function retain(p){
    jobs.add(p);
    p.then(()=>jobs.delete(p),()=>{jobs.delete(p);gaps++;});
    return p;
  }
  async function emit(name,bytes){
    if(!send){gaps++;return;}
    for(let off=0;off<bytes.length;off+=chunk){
      try{
        const part=base64(bytes.subarray(off,off+chunk));
        if(!await send({name,off,size:bytes.length,part}))gaps++;
      }catch{gaps++;}
    }
  }
  function file(name,data){return retain(emit(name,data));}
  function flush(){
    scheduled=false;
    if(!events.length)return;
    const batch=events;events=[];
    if(jobs.size>=256){gaps+=batch.length;return;}
    try{file('s'+scene+'-events-'+(++seq)+'.json',encoder.encode(JSON.stringify({scene,seq,gaps,events:batch})));}
    catch{gaps++;}
  }
  function record(kind,data){
    events.push({kind,at:performance.now(),data});
    if(!scheduled){scheduled=true;queueMicrotask(flush);}
  }
  async function drain(){flush();while(jobs.size)await Promise.allSettled([...jobs]);return {seq,gaps};}
  function stamp(n){
    if(!query||!capture)return undefined;
    return {querySet:query,beginningOfPassWriteIndex:n*2,endOfPassWriteIndex:n*2+1};
  }
  function stage(key,size){
    const target=alloc('readback-'+capture.id+'-'+key,size,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
    capture.parts.push({key,target});return target;
  }
  function saveBuffer(e,key,from){
    e.copyBufferToBuffer(from,0,stage(key,from.size),0,from.size);
  }
  function saveTexture(e,key,texture,w,h,bpp){
    const pitch=Math.ceil(w*bpp/256)*256;
    e.copyTextureToBuffer({texture},{buffer:stage(key,pitch*h),bytesPerRow:pitch},[w,h,1]);
    record('texture',{id:capture.id,key,pitch,w,h,bpp,format:texture.format});
  }
  async function pull({target,key},id){
    try{
      await target.mapAsync(GPUMapMode.READ);
      const bytes=new Uint8Array(target.getMappedRange());
      // Keep this one mapped allocation alive while sending bounded fragments.
      await emit('s'+scene+'-r'+id+'-'+key+'.bin',bytes);
    }catch(e){record('missing',{id,key,error:String(e)});}
    finally{
      if(target.mapState==='mapped')target.unmap();
      if(key==='work')busy.delete(target);else release(target);
    }
  }
  function screen(point){
    if(!globalThis.phase35Screen)return;
    retain(Promise.resolve().then(()=>globalThis.phase35Screen({scene,...point})).catch(e=>{
      record('screen-error',{...point,error:String(e)});
    }));
  }
  return {record,file,detail,timing,drain,screen,
    device(adapter,d){
      const info=adapter.info||{};
      const limits={},adapterLimits={};
      for(const key in adapter.limits)adapterLimits[key]=adapter.limits[key];
      for(const key in d.limits)limits[key]=d.limits[key];
      record('device',{scene,features:[...d.features],limits,adapterLimits,
        adapter:[info.vendor,info.architecture,info.device,info.description],timing,detail});
    },
    init(resources){
      ({d:device,buffers:b,buffer:alloc,release,track}=resources);
      const U=GPUBufferUsage;
      if(detail)b.trace=alloc('trace',b.rawKeys.size*3,U.STORAGE|U.COPY_SRC|U.COPY_DST);
      for(let i=0;i<2;i++)pool.push(alloc('work'+i,256,U.COPY_DST|U.MAP_READ));
      if(timing&&device.features.has('timestamp-query')){
        query=device.createQuerySet({type:'timestamp',count:12});
        resolve=alloc('resolve',256,U.QUERY_RESOLVE|U.COPY_SRC);
      }
    },
    begin(id,words,slot,write){
      record('uniform',{id,words:Array.from(words),slot,write});
      const target=pool.find(x=>!busy.has(x));
      if(!target){capture=null;record('missing',{id,key:'work'});return;}
      const full=detail&&!fullPending;
      if(detail&&!full)record('missing',{id,key:'detail'});
      busy.add(target);
      capture={id,target,full,parts:[{key:'work',target}]};
    },
    stamp,
    stampRadix(n){
      if(!query||!capture)return undefined;
      const indices={0:['beginningOfPassWriteIndex',2],2:['endOfPassWriteIndex',3],
        3:['beginningOfPassWriteIndex',4],15:['endOfPassWriteIndex',5]};
      const pair=indices[n];
      if(pair)return {querySet:query,[pair[0]]:pair[1]};
    },
    prefix(e){
      if(!capture?.full)return;
      for(const key of ['keys','values'])saveBuffer(e,'before-'+key,b[key]);
    },
    end(e,native,mid,canvas,width,height){
      if(!capture)return;
      const {target,full}=capture;
      let offset=0;
      for(const name of ['radix_compactCount','admitted','args','radix_sortIndirectArgs']){
        e.copyBufferToBuffer(b[name],0,target,offset,b[name].size);offset+=b[name].size;
      }
      if(query){e.resolveQuerySet(query,0,12,resolve,0);e.copyBufferToBuffer(resolve,0,target,64,96);}
      if(full){
        saveBuffer(e,'frame',b.frame);
        if(!coeffSent)saveBuffer(e,'coeff',b.coeff);
        for(const key of ['trace','rawKeys','projected','keys','values'])saveBuffer(e,key,b[key]);
        saveTexture(e,'mid',mid,width,height,8);
        saveTexture(e,'native',native,width,height,4);
        saveTexture(e,'canvas',canvas,1280,720,4);
      }
    },
    submitted(){
      if(!capture)return;
      const {id,parts,full}=capture;capture=null;
      if(full){coeffSent=true;fullPending=true;}
      const waits=parts.map(part=>pull(part,id));
      track(retain(Promise.allSettled(waits).then(()=>{if(full)fullPending=false;})));
    },
    close(){query?.destroy();record('retired',{scene,gaps});flush();}
  };
}

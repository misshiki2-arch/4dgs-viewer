function encode(pixels,{width,height}){
  const worker=new Worker(new URL('./png_worker.js',import.meta.url),{type:'module'});
  return new Promise((resolve,reject)=>{
    worker.onerror=e=>reject(Error(e.message));
    worker.onmessageerror=()=>reject(Error('PNG transfer'));
    worker.onmessage=e=>resolve(e.data);
    worker.postMessage({pixels,width,height},[pixels.buffer]);
  }).finally(()=>worker.terminate());
}

export async function saveDisplayed(display,backend,save,deliver,observer,
  {png=encode,json=JSON.stringify}={}){
  if(!display)throw Error('表示中の面がありません');
  const {out,request,confirmed}=display;
  const {state,id,epoch,preview}=request,{width,height}=state.render;
  const stem='scene'+out.scene+'-frame'+out.write+'-save'+save;
  const names={png:stem+'.png',json:stem+'.json'};
  const data={schema:'phase35-f-save-v1',save,names,state,id,epoch,preview,confirmed,
    scene:out.scene,device:out.scene,slot:out.slot,write:out.write,texture:out.texture.label,
    copy:{width,height,pitch:256*Math.ceil(width/64),origin:[0,0,0],topDown:true,alpha:'opaque-only'}};
  observer?.record('save-start',{id,save,confirmed,slot:out.slot,write:out.write});
  let copy;
  try{copy=backend.copy(out,state.render,save);}catch(e){copy=Promise.reject(e);}
  async function output(kind,generate,type){
    try{
      const bytes=await generate();
      const blob=new Blob([bytes],{type});
      observer?.record('generated',{id,kind,save,bytes:blob.size});
      observer?.file(names[kind],bytes);
      await deliver(names[kind],blob);
      return {kind,name:names[kind],bytes:blob.size};
    }catch(e){
      observer?.record('save-error',{id,kind,save,error:String(e)});
      return {kind,error:String(e)};
    }
  }
  const parts=await Promise.all([
    output('png',async()=>png(await copy,state.render),'image/png'),
    output('json',()=>new TextEncoder().encode(json(data)),'application/json')
  ]);
  observer?.record('save-end',{save,id,parts});
  return parts;
}

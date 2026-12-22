function encode(pixels,{width,height},signal){
  signal?.throwIfAborted();
  let cancel;
  const worker=new Worker(new URL('./png_worker.js',import.meta.url),{type:'module'});
  return new Promise((resolve,reject)=>{
    cancel=()=>reject(Error('画面終了。PNG生成中止'));
    signal?.addEventListener('abort',cancel,{once:true});
    worker.onerror=e=>reject(Error(e.message));
    worker.onmessageerror=()=>reject(Error('PNG transfer'));
    worker.onmessage=e=>resolve(e.data);
    worker.postMessage({pixels,width,height},[pixels.buffer]);
  }).finally(()=>{
    signal?.removeEventListener('abort',cancel);
    worker.terminate();
  });
}

let session;
export async function saveDisplayed(display,backend,save,deliver,
  {png=encode,json=JSON.stringify,signal,parent,label}={}){
  if(!display)throw Error('表示中の面がありません');
  const {out,request,confirmed}=display;
  const {state,id,epoch,preview}=request,{width,height}=state.render;
  session??=crypto.randomUUID();
  const stem=parent?session+'-scene'+out.scene+'-export'+save:session+'-scene'+out.scene+'-frame'+out.write+'-save'+save;
  const names={png:stem+'.png',json:stem+'.json'};
  const data={...(label?{label}:{}),schema:parent?'phase35-f-export-v3':'phase35-f-save-v6',encoding:'encoded RGB / opaque / untagged PNG',session,allocation:out.allocation,derived:out.derived,
    readId:out.readId,save,names,state,...(parent?{parent,outputId:save}:{id,epoch,preview,confirmed,
    pendingAtPress:!!display.pending,reason:request.reason,
    presented:{id,selected:state.selected,effective:state.effective,status:display.status,sequence:display.sequence}}),
    scene:out.scene,device:out.scene,slot:out.slot,write:out.write,texture:out.texture.label,
    copy:{width,height,pitch:256*Math.ceil(width/64),origin:[0,0,0],topDown:true,alpha:'opaque-only'}};
  let copy;
  try{copy=parent?out.pixels:backend.copy(out,state.render);}catch(e){copy=Promise.reject(e);}
  async function output(kind,generate,type){
    try{
      const bytes=await generate();
      const blob=new Blob([bytes],{type});
      await deliver(names[kind],blob);
      return {kind,name:names[kind],bytes:blob.size};
    }catch(e){
      return {kind,error:String(e)};
    }
  }
  const parts=await Promise.all([
    output('png',async()=>png(await copy,state.render,signal),'image/png'),
    output('json',()=>new TextEncoder().encode(json(data)),'application/json')
  ]);
  return parts;
}

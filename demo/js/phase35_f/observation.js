const prefix='/science/aso/';
const decoder=new TextDecoder('utf-8',{fatal:true});
export const fields=['pressure','vx','vy','vz'];
const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
function check(valid){if(!valid)throw Error('観察版・照会範囲の不一致');}

export async function asset(desc,signal,max=1048576){
  const {file,bytes,sha256}=desc;
  check(file==='manifest.json'||(/^(0|50)-((xyz|pressure|vx|vy|vz|page)-\d+\.bin|pages-\d+\.json)$/.test(file)&&hash(sha256)));
  const response=await fetch(prefix+file,{signal,mode:'same-origin',redirect:'error',cache:'no-store'});
  if(!response.ok)throw Error(file+' HTTP '+response.status);
  const size=Number(response.headers.get('content-length'));
  const expected=sha256??response.headers.get('X-Observation-SHA256');
  check(hash(expected)&&Number.isInteger(size)&&size>0&&size<=max&&size===(bytes??size));
  const data=new Uint8Array(size),reader=response.body.getReader();
  let used=0;
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      check(used+value.length<=size);
      data.set(value,used);used+=value.length;
    }
  }finally{if(used!==size)await reader.cancel();}
  check(used===size);
  const digest=await crypto.subtle.digest('SHA-256',data);
  check(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')===expected);
  return {data:data.buffer,ref:expected};
}
export async function observation(signal){
  const {data,ref}=await asset({file:'manifest.json'},signal);
  const m=JSON.parse(decoder.decode(data));
  check(m.schema==='aso-observation-v1'&&m.frames.length===2&&m.layout.endian==='LE'&&
    new Uint8Array(new Uint16Array([1]).buffer)[0]===1&&m.layout.window===32768&&m.layout.page===256&&m.layout.group===128&&
    [m.caseRef,m.representationRef,m.timeTableRef,m.dictionary,m.meaningRef].every(hash)&&
    Number.isFinite(m.transform.sigma)&&m.transform.sigma>0&&m.frames[0].frameRef!==m.frames[1].frameRef);
  m.frames.forEach((frame,i)=>{
    const {time,source,rows}=frame;
    frame.dataset=m.dataset;
    check(time.index===i&&time.ordinal===i*50&&time.label===String(time.ordinal)&&time.absolute===null&&time.relative===null&&
      JSON.stringify(time)===JSON.stringify(m.timeTable[i])&&source.ordinal===time.ordinal&&source.output_number===time.label&&
      source.file==='aso_'+time.label+'.csv'&&hash(source.sha256)&&hash(frame.frameRef)&&hash(frame.rowMapRef)&&
      rows===831348&&source.count===rows&&frame.rowMap==='identity-source-row-v1'&&frame.target==='point'&&frame.invalidPositions===0);
  });
  return {...m,observationRef:ref};
}
function column(frame,name,first){
  const part=first/32768,d=frame.columns[name]?.[part],n=Math.min(32768,frame.rows-first);
  check(Number.isInteger(part)&&first>=0&&n>0&&d?.first===first&&d.count===n&&
    d.bytes===n*(name==='xyz'?12:8)&&d.file===frame.time.label+'-'+name+'-'+part+'.bin');
  return d;
}
export function expand(first,xyz,sigma){
  const x=new Float32Array(xyz),a=new Float32Array(x.length*8),u=new Uint32Array(a.buffer);
  for(let i=0;i<x.length/3;i++){
    const k=i*24;
    a[k]=x[i*3];a[k+1]=x[i*3+1];a[k+2]=x[i*3+2];
    a[k+4]=a[k+8]=1;
    a[k+12]=a[k+13]=a[k+14]=a[k+21]=sigma;a[k+15]=1;
    u[k+20]=first+i;u[k+22]=1;
  }
  return a.buffer;
}
// A single transferable window. Termination also retires a fetch in progress.
export function windows(frame,name,sigma){
  let worker,pending;
  function close(){
    worker?.terminate();worker=null;
    pending?.reject(Error('列読込中止'));pending=null;
  }
  function read(first,xyz,attr,signal){
    signal.throwIfAborted();
    worker??=new Worker(new URL('./observation_worker.js',import.meta.url),{type:'module'});
    signal.addEventListener('abort',close,{once:true});
    return new Promise((resolve,reject)=>{
      pending={reject};
      worker.onmessage=({data})=>{
        if(data.error||first!==data.first)reject(Error(data.error||'異なる読込窓'));
        else resolve(data);
      };
      worker.onerror=worker.onmessageerror=e=>reject(Error(e.message||'転送失敗'));
      worker.postMessage({first,sigma,xyz:xyz?column(frame,'xyz',first):null,attribute:attr?column(frame,name,first):null});
    }).finally(()=>{pending=null;signal.removeEventListener('abort',close);});
  }
  return {read,close};
}
export function record(data,desc,row){
  const v=new DataView(data),u=i=>v.getUint32(i,true),start=4*(desc.count+1);
  const k=4*(row-desc.first),at=start+u(k),end=start+u(k+4);
  check(k>=0&&k<start-4&&u(0)===0&&start+u(start-4)===v.byteLength&&
    at+72<=end&&end<=v.byteLength&&u(at)===row&&u(at+12)===end-at-72);
  const strings=JSON.parse(decoder.decode(new Uint8Array(data,at+72,end-at-72)));
  check(strings.length===9&&strings.every(x=>typeof x==='string')&&/^\d+$/.test(strings[0])&&
    /^[+]?\d+$/.test(strings[1])&&BigInt(strings[1]).toString()===strings[0]);
  const states=[],values=[];
  for(let i=0;i<7;i++){
    const state=(u(at+8)>>(4*i))&15,x=v.getFloat64(at+16+8*i,true);
    if(!state)check(strings[i+2].trim()&&Number.isFinite(x)&&Object.is(x,Number(strings[i+2])));
    states.push(state);values.push(state?null:x);
  }
  return {row,slot:u(at+4),initialId:strings[0],strings,values,states};
}
export async function lookup(frame,row,signal){
  check(Number.isSafeInteger(row)&&row>=0&&row<frame.rows&&frame.pageSchema==='aso-row-v1');
  const page=Math.floor(row/256),index=Math.floor(page/128),d=frame.indices?.[index];
  const prefix=frame.time.label+'-';
  check(d?.file===prefix+'pages-'+index+'.json'&&d.first===index*128&&d.first+d.count>page&&d.count<=128);
  const group=JSON.parse(decoder.decode((await asset(d,signal,65536)).data));
  check(group.frameRef===frame.frameRef&&group.schema==='aso-pages-v1'&&group.pages.length===d.count);
  const part=group.pages[page%128];
  check(part.file===prefix+'page-'+page+'.bin'&&part.first===page*256&&part.count===Math.min(256,frame.rows-part.first));
  const {data}=await asset(part,signal,Math.min(262144,frame.pageMaxBytes));
  return {...record(data,part,row),indexRef:d.sha256,pageRef:part.sha256,
    sourceKey:[frame.time.label,frame.source.file,frame.target,row],
    sKey:[frame.dataset,frame.time.label,frame.source.file,row],frameRef:frame.frameRef};
}
export function pixel([x,y],box,{width,height,presentation:[w,h]}){
  const px=Math.floor((x-box.left)*w/box.width),py=Math.floor((y-box.top)*h/box.height);
  if(!(px>=0&&px<w&&py>=0&&py<h))return null;
  return [Math.floor((2*px+1)*width/(2*w)),Math.floor((2*py+1)*height/(2*h))];
}

export function inquiries(report,read=lookup){
  let ticket=0,controller;
  function cancel(){ticket++;controller?.abort();}
  async function select(display,at,query){
    cancel();controller=new AbortController();
    const current=ticket;
    const {frame,sequence}=display;
    let item={frameRef:frame.frameRef,sequence,query:ticket,mode:at?'last-valid-fragment':'explicit-row',pixel:at};
    const post=patch=>{
      if(current!==ticket)return;
      item={...item,...patch};report(item);
    };
    try{
      post({status:at?'pixel-only':'request'});
      const row=at?await query():query();
      if(current!==ticket)return;
      if(row===null)return post({status:'background'});
      check(Number.isInteger(row)&&row>=0&&row<frame.rows);
      post({status:'page-pending',row});
      const result=await read(frame,row,controller.signal);
      check(result.frameRef===frame.frameRef&&result.row===row);
      post({status:'record',record:result});
    }catch(e){post({status:'unavailable',reason:String(e)});}
  }
  return {cancel,select};
}

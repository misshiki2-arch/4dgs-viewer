// SPL4 adapter for the admitted true-4D, raw DC / logit profile.
export const windowRows=32768, rowBytes=96;
export const adopted={
  population:'/step21-validation3/publication/bundle/population.splat4d',
  camera:'/step21-validation3/publication/bundle/references/04/runtime.json'
};

export function layout(header) {
  const v=new DataView(header.buffer,header.byteOffset,128);
  const word=i=>v.getUint32(i*4,true);
  const dims=Array.from({length:9},(_,i)=>word(i+6));
  const flags=Array.from(header.subarray(20,24));
  if(word(0)!==0x344c5053 || word(1)!==2 || word(3)||word(4) ||
     flags[0]!==1 || flags[1]>1 || flags[2]!==1 || flags[3]!==1 ||
     dims.some((x,i)=>i!==5 && x!==[3,4,4,3,3,0,1,1,1][i]) ||
     ![0,9,24,45,93,141].includes(dims[5]) || header.subarray(60).some(Boolean))
    throw Error('SPL4 v2・4D回転・raw SH0/0・logitの入力が必要です');
  const N=word(2), stride=(20+dims[5])*4;
  return {format:'SPL4 v2',N,stride,flags,dims,expectedBytes:128+stride*N};
}

// Only the selected 20 source words enter the resident row. Padding never changes source identity.
function pack(bytes,off,meta,row,dst,k) {
  const src=new DataView(bytes.buffer,bytes.byteOffset+off,meta.stride);
  const f=i=>src.getFloat32(i*4,true), tail=meta.stride/4-3;
  const {floats:b,words}=dst;
  for(let j=0;j<3;j++)b[k+j]=f(j);
  b[k+3]=f(tail);
  for(let j=0;j<8;j++)b[k+4+j]=f(3+j);
  for(let j=0;j<4;j++){
    const x=f(j===3?tail+2:j+11);
    b[k+12+j]=meta.flags[1]?Math.exp(x):x;
  }
  for(let j=0;j<3;j++)b[k+16+j]=f(14+j);
  b[k+19]=f(tail+1);
  words[k+20]=row;
  b[k+21]=Math.max(1e-6,(b[k+12]+b[k+13]+b[k+14])/3);
  let valid=true;
  for(let j=0;j<20;j++){
    const x=b[k+j];
    if(!Number.isFinite(x) || (j>=12&&j<=15&&!(x>0)))valid=false;
  }
  // length(q) and scale squared must be representable before GPU normalization.
  for(const j of [k+4,k+8]){
    const norm2=b[j]**2+b[j+1]**2+b[j+2]**2+b[j+3]**2;
    if(!(norm2>0&&Number.isFinite(Math.fround(norm2))))valid=false;
  }
  for(let j=k+12;j<k+16;j++)if(!Number.isFinite(Math.fround(b[j]*b[j])))valid=false;
  if(!valid){b.fill(0,k,k+20);b[k+21]=1;}
  words[k+22]=Number(valid);words[k+23]=0;
  return valid;
}

// Layout describes on-disk words. Retained coefficients and active degrees
// are independent of the space reserved in the source.
export function sceneSpec(meta){
  const rest=meta.dims[5];
  return {...meta,layout:{endian:'little',header:128,words:meta.stride/4,
    offsets:{xyz:0,left:3,right:7,scale:11,dc:14,rest:17,logit:17+rest,time:18+rest,timeScale:19+rest},
    right:true,temporal:true,scale:meta.flags[1]?'log':'linear',opacity:'logit'},
    geometry:{formula:'cuda-conditional-4d-v1',g:1,h:1},
    color:{formula:'raw-dc-v1',declared:[0,0],physical:1+rest/3,retained:1,active:[0,0],period:null},
    time:{coordinate:'dataset',unit:'s',origin:0,divisor:1,range:[0,33],from:'runtime / B'},
    calibration:{worldUp:[0,0,1],dimensions:[1280,720],from:'runtime'},
    interpretation:'SPL4 header / B profile',identity:'source row'};
}

export async function decode(chunks,{header,acquire,send}) {
  let meta,carry=new Uint8Array(128),tail=0,total=0,row=0,first=0,count=0,dst,bad=0,badLight=0;
  async function flush(){
    if(!count)return;
    const win={first,count,buffer:dst.words.buffer};
    first+=count; count=0;dst=null;
    await send(win);
  }
  let failure=null;
  const iterator=chunks[Symbol.asyncIterator]();
  while(true){
    let item;
    try{item=await iterator.next();}catch(e){failure=String(e);break;}
    if(item.done)break;
    const bytes=item.value; total+=bytes.length;
    let offset=0;
    while(offset<bytes.length && (!meta||row<meta.N)){
      const width=carry.length;
      let data=bytes,start=offset;
      if(tail||bytes.length-offset<width){
        const n=Math.min(width-tail,bytes.length-offset);
        carry.set(bytes.subarray(offset,offset+n),tail);tail+=n;offset+=n;
        if(tail<width)break;
        data=carry;start=0;tail=0;
      }else offset+=width;
      if(!meta){
        meta=layout(data.subarray(start,start+128));carry=new Uint8Array(meta.stride);
        await header(meta);continue;
      }
      if(!dst){
        const buffer=await acquire();
        dst={floats:new Float32Array(buffer),words:new Uint32Array(buffer)};
      }
      if(!pack(data,start,meta,row,dst,count*24)){bad++;if(row%8===0)badLight++;}
      if(++count===windowRows)await flush();
      row++;
    }
  }
  if(!meta || (meta.N && !row))throw Error(failure||'読取可能なレコードがありません');
  await flush();
  return {...meta,rows:row,bytes:total,excess:Math.max(0,total-meta.expectedBytes),invalidSelected:bad,invalidLight:badLight,tail,
    partial:Boolean(failure||total!==meta.expectedBytes),failure};
}

export async function* chunksOf(source,opened,prefix){
  if(typeof source==='string'){
    const res=await fetch(source,{mode:'same-origin'});
    if(!res.ok||!res.body)throw Error('入力取得 '+res.status);
    const tag=res.headers.get('etag'),version=tag||res.headers.get('last-modified')||null;
    opened({name:source,version,versionKind:tag?'etag':version?'last-modified':null,origin:'response'});
    const reader=res.body.getReader();
    try{for(;;){const {value,done}=await reader.read();if(done)break;yield value;}}
    finally{reader.releaseLock();}
  }else{
    opened({name:source.name,version:null,modified:source.lastModified,origin:'file'});
    if(prefix)yield prefix;
    for(let i=prefix?.length??0;i<source.size;i+=1048576)yield new Uint8Array(await source.slice(i,i+1048576).arrayBuffer());
  }
}

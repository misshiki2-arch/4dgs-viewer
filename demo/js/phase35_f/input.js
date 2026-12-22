// SPL4 v2. File layout, interpretation and the per-frame color choice are independent.
export const windowRows=32768, rowBytes=96;
export const adopted={
  population:'/step21-validation3/publication/bundle/population.splat4d',
  camera:'/step21-validation3/publication/bundle/references/04/runtime.json'
};


export function layout(header,profile={}){
  if(header.byteLength<128)throw Error('SPL4ヘッダー不足');
  const view=new DataView(header.buffer,header.byteOffset,128);
  const word=i=>view.getUint32(4*i,true);
  const dims=Array.from({length:9},(_,i)=>word(6+i));
  const flags=Array.from(header.subarray(20,24));
  const [rot,log,raw,opacity]=flags, R=dims[2],F=dims[5],T=dims[7];
  const N=word(2),d=word(3),e=word(4),physical=1+F/3;
  if(word(0)!==0x344c5053||word(1)!==2||d>3||e>2||rot>1||log>1||raw!==1||opacity!==1||
    ![0,4].includes(R)||T>1||(rot&&(!R||!T))||![0,9,24,45,93,141].includes(F)||
    dims.some((x,i)=>x!==[3,4,R,3,3,F,1,T,T][i])||header.subarray(60).some(Boolean))
    throw Error('未対応のSPL4 v2列・宣言・raw SH／logitです');
  const geom=profile.geometry??'auto',choice=profile.color??'auto';
  if(!['auto','cuda','js','3d'].includes(geom)||!['auto','cpu','gpu','dc'].includes(choice)||
     (rot?geom==='3d':geom==='cuda'||geom==='js'||R&&geom!=='3d'))
    throw Error('形状指定と列が不一致です。提供元の入力設定JSON（input.geometry）を確認してください');
  const gpu2=rot&&d===2&&(e===0||e===2)&&physical===16;
  if(choice==='auto'&&gpu2)throw Error('色規約を特定できません。提供元の入力設定JSON（input.color）を追加してください');
  const colorKind=choice==='auto'?(d||e?'cpu':'dc'):choice;
  if(colorKind==='gpu'&&!gpu2||colorKind==='dc'&&(d||e))throw Error('入力と色規約が一致しません');
  const temporal=colorKind==='cpu'&&T&&d===3?e:0;
  const L=(d+1)**2*(1+temporal);
  if(L>physical)throw Error('SH係数不足 '+physical+' / '+L);
  const shape=rot?(geom==='js'?'js':'cuda'):T?'timed':'static';
  const stride=4*(14+R+F+2*T);
  return {format:'SPL4 v2',N,stride,flags,dims,declared:[d,e],shape,colorKind,L,temporal,
    expectedBytes:128+stride*N};
}

export function windowSize(meta){return windowRows*(rowBytes+12*(meta.L-1));}

function pack(bytes,off,m,row,dst,k,stats){
  const src=new DataView(bytes.buffer,bytes.byteOffset+off,m.stride);
  const f=i=>src.getFloat32(i*4,true);
  const R=m.dims[2],F=m.dims[5],time=m.dims[7],end=13+R+F;
  const {floats:b,words}=dst;
  for(let j=0;j<3;j++)b[k+j]=f(j);
  b[k+3]=f(end);
  for(let j=0;j<4;j++){
    b[k+4+j]=f(j+3);
    b[k+8+j]=m.flags[0]?f(j+7):Number(!j);
    if(j===3&&!time){b[k+15]=1;continue;}
    const x=f(j===3?end+2:7+R+j);
    b[k+12+j]=m.flags[1]?Math.exp(x):x;
  }
  for(let j=0;j<3;j++)b[k+16+j]=f(10+R+j);
  b[k+19]=time?f(end+1):0;
  words[k+20]=row;
  b[k+21]=Math.max(1e-6,(b[k+12]+b[k+13]+b[k+14])/3);
  let reason='';
  for(let j=0;j<20;j++)if(!Number.isFinite(b[k+j]))reason='nonfinite';
  for(const j of [k+4,k+8]){
    const norm=Math.fround(b[j]**2+b[j+1]**2+b[j+2]**2+b[j+3]**2);
    if(!(norm>0&&Number.isFinite(norm)))reason='rotation';
  }
  for(let j=k+12;j<k+16;j++)if(!(b[j]>0&&Number.isFinite(Math.fround(b[j]*b[j]))))reason='scale';
  let usable=m.L;
  const start=windowRows*24+(k/24)*3*(m.L-1);
  for(let j=0;j<3*(m.L-1);j++){
    const value=f(13+R+j);
    if(!Number.isFinite(value))usable=Math.min(usable,1+Math.floor(j/3));
    b[start+j]=Number.isFinite(value)?value:0;
  }
  if(usable<m.L)stats.colorShort++;
  words[k+23]=usable;
  words[k+22]=Number(!reason);
  if(reason){stats[reason]++;b.fill(0,k,k+20);b[k+21]=1;return false;}
  stats.valid++;
  for(let j=0;j<4;j++){
    const x=b[k+(j===3?19:j)];
    stats.min[j]=Math.min(stats.min[j]??x,x);stats.max[j]=Math.max(stats.max[j]??x,x);
  }
  stats.widthSum+=b[k+21];
  return true;
}

// Layout describes on-disk words. Retained coefficients and active degrees
// are independent of the space reserved in the source.
export function legacySpec(meta){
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


export function sceneSpec(meta){
  const R=meta.dims[2],F=meta.dims[5],end=13+R+F,T=!!meta.dims[7];
  const formula={js:'legacy-js-rot4d',cuda:'cuda-conditional-4d-v1',static:'legacy-js-3d',timed:'legacy-js-3d-with-temporal-marginal'}[meta.shape];
  return {...meta,layout:{endian:'little',header:128,words:meta.stride/4,
    offsets:{xyz:0,left:3,right:R?7:null,scale:7+R,dc:10+R,rest:13+R,logit:end,
      time:T?end+1:null,timeScale:T?end+2:null},right:!!R,temporal:T,scale:meta.flags[1]?'log':'linear',opacity:'logit'},
    geometry:{formula,g:1,h:1},
    color:{formula:{cpu:'legacy-cpu-sh',dc:'raw-dc-v1',gpu:'legacy-gpu-sh2'}[meta.colorKind],
      declared:meta.declared,physical:1+F/3,retained:meta.L,active:[meta.declared[0],meta.temporal],period:meta.temporal?33:null},
    identity:'source row'};
}

export async function decode(chunks,{header,acquire,send,profile}) {
  const stats={min:[],max:[],valid:0,widthSum:0,scale:0,rotation:0,nonfinite:0,colorShort:0};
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
        meta=layout(data.subarray(start,start+128),profile);carry=new Uint8Array(meta.stride);
        await header(meta);continue;
      }
      if(!dst){
        const buffer=await acquire(meta);
        if(buffer.byteLength<windowSize(meta))throw Error("窓の容量不足");
        dst={floats:new Float32Array(buffer),words:new Uint32Array(buffer)};
      }
      if(!pack(data,start,meta,row,dst,count*24,stats)){bad++;if(row%8===0)badLight++;}
      if(++count===windowRows)await flush();
      row++;
    }
  }
  if(!meta || (meta.N && !row))throw Error(failure||'読取可能なレコードがありません');
  await flush();
  return {...meta,stats,rows:row,bytes:total,excess:Math.max(0,total-meta.expectedBytes),invalidSelected:bad,invalidLight:badLight,tail,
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
    opened({name:source.name,version:null,modified:source.lastModified,size:source.size,origin:'file'});
    if(prefix)yield prefix;
    for(let i=prefix?.length??0;i<source.size;i+=1048576)yield new Uint8Array(await source.slice(i,i+1048576).arrayBuffer());
  }
}

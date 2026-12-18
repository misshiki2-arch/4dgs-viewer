// RGBA8, no colour transforms. One IDAT with stored deflate blocks.
const crcTable=Uint32Array.from({length:256},(_,k)=>{
  for(let i=0;i<8;i++)k=(k>>>1)^((k&1)?0xedb88320:0);
  return k;
});
export function encodePNG(pixels,width,height){
  if(pixels.length!==width*height*4)throw Error('RGBA length mismatch');
  const stride=width*4+1,n=stride*height;
  const len=n+6+5*Math.ceil(n/65535);
  const out=new Uint8Array(len+57),v=new DataView(out.buffer);
  out.set([137,80,78,71,13,10,26,10]);
  let pos=8;
  const u=x=>{v.setUint32(pos,x);pos+=4;};
  function chunk(type,size,body){
    u(size);const start=pos;
    for(const c of type)out[pos++]=c.charCodeAt(0);
    body();
    let crc=0xffffffff;
    for(let i=start;i<pos;i++)crc=(crc>>>8)^crcTable[(crc^out[i])&255];
    u(~crc);
  }
  chunk('IHDR',13,()=>{u(width);u(height);out.set([8,6,0,0,0],pos);pos+=5;});
  chunk('IDAT',len,()=>{
    out[pos++]=120;out[pos++]=1;
    let a=1,b=0,index=0;
    for(let offset=0;offset<n;){
      const count=Math.min(n-offset,65535);
      out[pos++]=Number(offset+count===n);
      v.setUint16(pos,count,true);v.setUint16(pos+2,~count,true);pos+=4;
      for(let j=0;j<count;j++){
        const k=offset++%stride;
        let x=0;
        if(k){x=k%4===0?255:pixels[index];index++;}
        out[pos++]=x;a=(a+x)%65521;b=(b+a)%65521;
      }
    }
    u(b*65536+a);
  });
  chunk('IEND',0,()=>{});
  return out;
}

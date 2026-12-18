import {frameTypes,projectionCode} from './phase35_projection.js';

const types={
  frame:'var<uniform> f:Frame', param:'var<uniform> op:vec4u',
  state:'var<storage,read_write> s:array<atomic<u32>>',
  projected:'var<storage,read> p:array<Projected>', rank:'var<storage,read_write> ranks:array<u32>',
  block:'var<storage,read_write> sums:array<u32>', depth:'var<storage,read_write> depth:array<vec2u>',
  offsets:'var<storage,read_write> offsets:array<u32>', pairs:'var<storage,read_write> pairs:array<u32>',
  hist:'var<storage,read_write> h:array<u32>', args:'var<storage,read_write> args:array<u32>',
  tiles:'var<storage,read_write> tiles:array<u32>', frontInfo:'var<storage,read> h:array<u32>',
  image:'var image:texture_storage_2d_array<rgba8unorm,write>'
};
export const kernels={evaluate:{code:projectionCode,bindings:['frame','bank','projected','rank','state']}};
function kernel(name,bindings,body,helpers='',size='256') {
  const declarations=bindings.map((key,i)=>'@group(0) @binding('+i+') '+(key==='frontInfo'&&name==='reserveLayer'?'var<storage,read_write> h:array<u32>':types[key])+';').join('\n');
  const code=frameTypes+declarations+'\n'+helpers+'\n@compute @workgroup_size('+size+') fn '+name+
    '(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3u){\n'+body+'\n}';
  kernels[name]={bindings,code};
}

// Header: retained layer, work layer, preceding pick, stop, last sequence.
// Per layer (1,2): generation, time bits, width, height, layer, scene, device, epoch.
function makeLayerChecks(compareWords) {
  return `
fn otherLayer(old:u32)->u32 {return select(1u,2u,old==1u);}
fn descriptorMatches(layer:u32)->bool {
  if(layer<1u || layer>2u){return false;}
  let j=layer*8u;
${compareWords}
}
fn writableLayer()->u32 {
  let old=h[0];let w=h[1];
  if(h[3]!=0u || old>2u || (h[2]!=0u && old!=h[2]) || w!=otherLayer(old) ||
     f.ids.z==0u || h[4]!=f.ids.z || any(f.dims.xy==vec2u(0)) ||
     any(f.dims.xy>vec2u(640,360)) || !descriptorMatches(w)){return 0u;}
  return w;
}
fn certificate(old:u32,w:u32,pick:u32,cleared:u32,composed:u32)->u32 {
  return old | (w<<2u) | (pick<<4u) | (cleared<<6u) | (composed<<8u);
}`;
}

export const layerChecks=makeLayerChecks(
`  return h[j]==f.ids.z && h[j+1u]==bitcast<u32>(f.values.x) &&
    h[j+2u]==f.dims.x && h[j+3u]==f.dims.y && h[j+4u]==layer &&
    h[j+5u]==f.ids.x && h[j+6u]==f.ids.y && h[j+7u]==f.ids.w;`);

// Keep the compose loads after the layer bounds check and before any short-circuit comparison.
const composeLayerChecks=makeLayerChecks(
`  let word0=h[j];
  let word1=h[j+1u];
  let word2=h[j+2u];
  let word3=h[j+3u];
  let word4=h[j+4u];
  let word5=h[j+5u];
  let word6=h[j+6u];
  let word7=h[j+7u];
  return word0==f.ids.z && word1==bitcast<u32>(f.values.x) &&
    word2==f.dims.x && word3==f.dims.y && word4==layer &&
    word5==f.ids.x && word6==f.ids.y && word7==f.ids.w;`);

kernel('reserveLayer',['frame','state','frontInfo'],`
  let pick=atomicLoad(&s[20]);let proof=atomicLoad(&s[14]);
  let old=h[0];var keep=old;
  if(h[3]!=0u || h[2]!=pick || old>2u || f.ids.z<=h[4]){h[3]=1u;return;}
  if(pick!=0u){
    if(pick!=otherLayer(old) || h[1]!=pick){h[3]=1u;return;}
    let j=pick*8u;
    let mask=select(0u,pick,atomicLoad(&s[8])>0u);
    if(proof!=certificate(old,pick,pick,pick,mask) || h[j]!=h[4] || h[j+4u]!=pick ||
       h[j+5u]!=f.ids.x || h[j+6u]!=f.ids.y){h[3]=1u;return;}
    keep=pick;
  }else if(proof!=0u){h[3]=1u;return;}
  let w=otherLayer(keep);let j=w*8u;
  h[0]=keep;h[1]=w;h[4]=f.ids.z;
  h[j]=f.ids.z;h[j+1u]=bitcast<u32>(f.values.x);h[j+2u]=f.dims.x;h[j+3u]=f.dims.y;
  h[j+4u]=w;h[j+5u]=f.ids.x;h[j+6u]=f.ids.y;h[j+7u]=f.ids.w;`,layerChecks,'1');

// Inclusive local prefix. All lanes, including tail padding, reach every barrier.
const scan=`
var<workgroup> prefix:array<u32,256>;
fn inclusive(lane:u32,x:u32)->u32 {
  prefix[lane]=x; workgroupBarrier();
  for(var span=1u;span<256u;span*=2u) {
    let prev=prefix[(lane+256u-span)%256u]; workgroupBarrier();
    if(lane>=span){prefix[lane]+=prev;} workgroupBarrier();
  }
  return prefix[lane];
}
var<workgroup> uniformCount:u32;
`;
for(const band of [false,true]) {
  const suffix=band?'Band':'Valid', array=band?'offsets':'ranks', field=band?'offsets':'rank';
  const count=band?'atomicLoad(&s[7])':'f.dims.z';
  kernel('scan'+suffix,band?['state',field,'block']:['frame',field,'block'],`
    let n=${count};var x=0u;if(id.x<n){x=${array}[id.x];}
    let sum=inclusive(lane,x);
    if(id.x<n){${array}[id.x]=sum-x;}
    if(lane==255u){sums[group.x]=sum;}`,scan);
  kernel('sum'+suffix,['frame','state','block','args'],`
    if(lane==0u){uniformCount=(${count}+255u)/256u;}
    let groups=workgroupUniformLoad(&uniformCount);var carry=0u;
    for(var start=0u;start<groups;start+=256u){
      let i=start+lane;var x=0u;if(i<groups){x=sums[i];}
      let sum=inclusive(lane,x);if(i<groups){sums[i]=sum-x+carry;}
      carry+=workgroupUniformLoad(&prefix[255]);
    }
    if(lane==0u){${band?`
      atomicStore(&s[16],carry);
      if(carry>atomicLoad(&s[7])*115u){atomicStore(&s[13],1u);carry=0u;}
      args[3]=(carry+255u)/256u;args[4]=1u;args[5]=1u;atomicAdd(&s[8],carry);`:`
      atomicStore(&s[6],carry);let accepted=min(carry,f.dims.w);atomicStore(&s[7],accepted);
      args[0]=(accepted+255u)/256u;args[1]=1u;args[2]=1u;`}}`,scan);
}
kernel('compact',['frame','state','projected','rank','block','depth'],`
  if(lane==0u){atomicStore(&written,0u);}workgroupBarrier();
  if(id.x<f.dims.z){
    let i=ranks[id.x]+sums[group.x];
    if(p[id.x].center.w>0 && i<atomicLoad(&s[7])){
      depth[i]=vec2u(bitcast<u32>(p[id.x].center.w),id.x);atomicAdd(&written,1u);
    }
  }
  workgroupBarrier();if(lane==0u){atomicAdd(&s[17],atomicLoad(&written));}
`,'var<workgroup> written:atomic<u32>;');

// Digit ordering is stable across groups (block index) and within a group
// (eight 32-lane masks in input order). No subgroup or floating-point key truncation.
for(const tile of [false,true]){
  const suffix=tile?'Tile':'Depth',type=tile?'u32':'vec2u',count=tile?'atomicLoad(&s[16])':'atomicLoad(&s[7])';
  types.src='var<storage,read> src:array<'+type+'>';
  types.dst='var<storage,read_write> dst:array<'+type+'>';
  const key='((src[id.x]'+(tile?'':'.x')+' >> op.y) & 15u)';
  const masks='var<workgroup> mask:array<atomic<u32>,128>;';
  const collect=`
    let n=${count};let groups=(n+255u)/256u;
    if(lane<128u){atomicStore(&mask[lane],0u);} workgroupBarrier();
    var digit=0u;let bit=1u<<(lane%32u);
    if(id.x<n){digit=${key};atomicOr(&mask[digit*8u+lane/32u],bit);}workgroupBarrier();
  `;
  kernel('hist'+suffix,['param','state','src','hist'],collect+`
    if(lane<16u){var total=0u;for(var w=0u;w<8u;w++){total+=countOneBits(atomicLoad(&mask[lane*8u+w]));}
      h[32u+lane*groups+group.x]=total;}`,masks);
  kernel('prefix'+suffix,['state','hist'],`
    if(lane==0u){uniformCount=(${count}+255u)/256u;}
    let groups=workgroupUniformLoad(&uniformCount);var carry=0u;
    for(var start=0u;start<groups;start+=256u){
      let i=start+lane;let addr=32u+group.x*groups+i;
      var x=0u;if(i<groups){x=h[addr];}let sum=inclusive(lane,x);
      if(i<groups){h[addr]=carry+sum-x;}carry+=workgroupUniformLoad(&prefix[255]);
    }
    if(lane==0u){h[group.x]=carry;}`,scan);
  kernel('scatter'+suffix,['param','state','src','dst','hist'],collect+`
    if(id.x>=n){return;}var rank=0u;
    for(var b=0u;b<digit;b++){rank+=h[b];}
    rank+=h[32u+digit*groups+group.x];
    for(var w=0u;w<lane/32u;w++){rank+=countOneBits(atomicLoad(&mask[digit*8u+w]));}
    rank+=countOneBits(atomicLoad(&mask[digit*8u+lane/32u])&(bit-1u));
    dst[rank]=src[id.x];`,masks);
}

const rectangle=`
fn intersection(rect:vec4u,band:u32)->vec4u {
  let x=max(rect.x,band*5u);
  return vec4u(x,rect.y,max(x,min(rect.z,band*5u+5u)),rect.w);
}`;
kernel('bandCount',['param','state','projected','depth','offsets'],`
  if(id.x>=atomicLoad(&s[7])){return;}
  if(op.x==0u && id.x>0u){
    let a=depth[id.x-1u];let b=depth[id.x];
    if(a.x>b.x || (a.x==b.x && a.y>=b.y)){atomicStore(&s[13],1u);}
  }
  let rect=intersection(p[depth[id.x].y].rect,op.x);
  offsets[id.x]=(rect.z-rect.x)*(rect.w-rect.y);`,rectangle);
kernel('bandOffsets',['state','offsets','block'],`
  if(id.x<atomicLoad(&s[7])){offsets[id.x]+=sums[group.x];}`);
kernel('emit',['param','state','projected','depth','offsets','pairs'],`
  let r=atomicLoad(&s[16]);if(id.x>=r){return;}
  var lo=0u;var hi=atomicLoad(&s[7]);
  while(lo<hi){let mid=(lo+hi)/2u;if(offsets[mid]<=id.x){lo=mid+1u;}else{hi=mid;}}
  let rank=lo-1u;let rect=intersection(p[depth[rank].y].rect,op.x);
  let offset=id.x-offsets[rank];let width=rect.z-rect.x;
  let local=(rect.y+offset/width)*5u+rect.x-op.x*5u+offset%width;
  pairs[id.x]=(local<<15u)|rank;
  if(lane==0u){atomicAdd(&s[11],min(256u,r-id.x));}`,rectangle);
kernel('ranges',['state','pairs','tiles'],`
  let n=atomicLoad(&s[16]);if(id.x>=n){return;}
  let key=pairs[id.x]>>15u;
  if(key>=115u){atomicStore(&s[13],1u);return;}
  if(id.x==0u || pairs[id.x-1u]>>15u!=key){tiles[key*3u]=id.x;}
  if(id.x+1u==n || pairs[id.x+1u]>>15u!=key){tiles[key*3u+1u]=id.x+1u;}
  if(id.x>0u && pairs[id.x-1u]>pairs[id.x]){atomicStore(&s[13],1u);}
`);
kernel('listTiles',['state','tiles','args'],`
  var length=0u;
  for(var tile=0u;tile<115u;tile++){
    let end=tiles[tile*3u+1u];
    if(end>0u){tiles[length*3u+2u]=tile;length++;atomicAdd(&s[12],end-tiles[tile*3u]);}
  }
  args[6]=length;args[7]=1u;args[8]=1u;atomicAdd(&s[9],1u);`,'','1');
kernel('clearImage',['frame','state','frontInfo','image'],`
  let w=writableLayer();
  if(w!=0u && all(id.xy<f.dims.xy)){
    textureStore(image,vec2i(id.xy),i32(w-1u),vec4f(0));
    if(all(id.xy==vec2u(0))){atomicStore(&s[18],w);}
  }`,layerChecks,'8,8');
kernel('compose',['frame','param','pairs','tiles','depth','projected','state','frontInfo','image'],`
  let w=writableLayer();
  let tile=tiles[group.x*3u+2u];
  let origin=16u*vec2u(op.x*5u+tile%5u,tile/5u);
  if(lane==0u){span=vec2u(tiles[tile*3u],tiles[tile*3u+1u]);}
  let range=workgroupUniformLoad(&span);let first=range.x;let end=range.y;
  var accum:array<vec4f,4>; var done:array<bool,4>;
  for(var j=0u;j<4u;j++){accum[j]=vec4f(0,0,0,1);}
  for(var base=first;base<end;base+=64u){
    let idx=base+lane;
    if(idx<end){batch[lane]=p[depth[pairs[idx]&32767u].y];}workgroupBarrier();
    for(var j=0u;j<4u;j++){
      let xy=origin+vec2u(lane%8u+(j%2u)*8u,lane/8u+(j/2u)*8u);
      if(done[j] || any(xy>=f.dims.xy)){continue;}
      for(var k=0u;k<min(64u,end-base);k++){
        let v=batch[k];let d=vec2f(xy)-v.center.xy;let c=v.conic.xyz;
        let power=c.x*d.x*d.x+2.0*c.y*d.x*d.y+c.z*d.y*d.y;
        let alpha=clamp(v.color.w*exp(-0.5*clamp(power,0.0,80.0)),0.0,0.99);
        if(alpha<1.0/255.0){continue;}let t=accum[j].w*(1.0-alpha);
        if(t<0.0001){done[j]=true;break;}
        accum[j]=vec4f(accum[j].xyz+(v.color.xyz*alpha)*accum[j].w,t);
      }
    }workgroupBarrier();
  }
  for(var j=0u;j<4u;j++){
    let xy=origin+vec2u(lane%8u+(j%2u)*8u,lane/8u+(j/2u)*8u);
    if(w!=0u && all(xy<f.dims.xy)){
      textureStore(image,vec2i(xy),i32(w-1u),vec4f(accum[j].xyz,1.0-accum[j].w));
      if(group.x==0u && lane==0u && j==0u){atomicOr(&s[19],w);}
    }
  }`,composeLayerChecks+'var<workgroup> batch:array<Projected,64>; var<workgroup> span:vec2u;','8,8');
kernel('terminal',['frame','state'],`
  let ok=atomicLoad(&s[13])==0u && atomicLoad(&s[9])==f.geom.w && atomicLoad(&s[10])==f.dims.z &&
    atomicLoad(&s[6])<=f.dims.z && atomicLoad(&s[7])==min(f.dims.w,atomicLoad(&s[6])) &&
    atomicLoad(&s[7])==atomicLoad(&s[17]) &&
    atomicLoad(&s[8])==atomicLoad(&s[11]) && atomicLoad(&s[8])==atomicLoad(&s[12]);
  atomicStore(&s[0],select(0u,1u,ok));atomicStore(&s[1],f.ids.x);atomicStore(&s[2],f.ids.y);
  atomicStore(&s[3],f.ids.z);atomicStore(&s[4],f.ids.w);atomicStore(&s[5],f.dims.z);
  atomicStore(&s[15],bitcast<u32>(f.values.x));`,'','1');

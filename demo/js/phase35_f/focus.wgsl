// Lower median over all pre-cap valid depths. Each pass narrows the prefix by one byte.
@group(0) @binding(0) var<uniform> frame:array<vec4u,16>;
@group(0) @binding(1) var<storage,read> keys:array<u32>;
@group(0) @binding(2) var<storage,read> total:array<u32>;
@group(0) @binding(3) var<storage,read_write> bins:array<atomic<u32>>;
@group(0) @binding(4) var<storage,read_write> cursor:array<u32>;
var<workgroup> localBins:array<atomic<u32>,256>;

@compute @workgroup_size(1)
fn init(){
  cursor[0]=0u;
  cursor[1]=(max(1u,total[0])-1u)/2u;
  cursor[2]=24u;
  cursor[3]=select(0u,1u,total[0]>0u);
}

@compute @workgroup_size(256)
fn countDepth(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_index) lane:u32){
  if(id.x<frame[11].z && cursor[3]!=0u){
    let key=keys[id.x];
    let shift=cursor[2];
    let mask=~(0xffffffffu>>(24u-shift));
    if(key!=0xffffffffu && (key&mask)==cursor[0]){
      atomicAdd(&localBins[(key>>shift)&255u],1u);
    }
  }
  workgroupBarrier();
  let n=atomicLoad(&localBins[lane]);
  if(n>0u){atomicAdd(&bins[lane],n);}
}

@compute @workgroup_size(1)
fn chooseDepth(){
  if(cursor[3]==0u){return;}
  var rank=cursor[1];
  for(var k=0u;k<256u;k++){
    let n=atomicLoad(&bins[k]);
    if(rank<n){
      cursor[0]|=k<<cursor[2];
      cursor[1]=rank;
      cursor[2]=max(8u,cursor[2])-8u;
      return;
    }
    rank-=n;
  }
  cursor[3]=0u;
}

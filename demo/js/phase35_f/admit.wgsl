@group(0) @binding(0) var<uniform> frame:array<vec4u,16>;
@group(0) @binding(1) var<storage,read> total:array<u32>;
@group(0) @binding(2) var<storage,read_write> admitted:array<u32>;
@group(0) @binding(3) var<storage,read_write> args:array<u32>;

@compute @workgroup_size(1)
fn admit(){
  let n=min(total[0],frame[11].w);
  admitted[0]=n;
  args[0]=6144u; args[1]=(n+1023u)/1024u;
  args[2]=0u; args[3]=0u; args[4]=0u;
}

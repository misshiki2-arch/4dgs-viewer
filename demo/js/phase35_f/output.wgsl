@group(0) @binding(0) var<uniform> frame:array<vec4u,16>;
@group(0) @binding(1) var image:texture_2d<f32>;
@group(0) @binding(2) var dest:texture_storage_2d<rgba8unorm,write>;

@compute @workgroup_size(8,8)
fn convert(@builtin(global_invocation_id) id:vec3u){
  if(any(id.xy>=frame[11].xy)){return;}
  textureStore(dest,id.xy,clamp(textureLoad(image,id.xy,0),vec4f(0),vec4f(1)));
}

@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(f32(i&1u)*4.0-1.0,f32(i>>1u)*4.0-1.0,0,1);
}

@fragment fn present(@builtin(position) pos:vec4f)->@location(0) vec4f{
  let size=frame[11].xy;
  let xy=min(vec2u(pos.xy*vec2f(size)/vec2f(frame[14].xy)),size-1u);
  return vec4f(textureLoad(image,xy,0).rgb,1);
}

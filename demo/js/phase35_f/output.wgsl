@group(0) @binding(0) var<uniform> frame:array<vec4u,16>;
@group(0) @binding(1) var image:texture_2d<f32>;
@group(0) @binding(2) var dest:texture_storage_2d<rgba8unorm,write>;

@compute @workgroup_size(8,8)
fn convert(@builtin(global_invocation_id) id:vec3u){
  if(any(id.xy>=frame[11].xy)){return;}
  let accum=textureLoad(image,id.xy,0);
  let bg=f32(frame[14].w)/255.0;
  let rgb=accum.rgb+vec3f((1.0-clamp(accum.a,0.0,1.0))*bg);
  textureStore(dest,id.xy,vec4f(clamp(rgb,vec3f(0),vec3f(1)),1));
}

@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(f32(i&1u)*4.0-1.0,f32(i>>1u)*4.0-1.0,0,1);
}

@fragment fn present(@builtin(position) pos:vec4f)->@location(0) vec4f{
  let size=frame[11].xy;
  let xy=min(vec2u(pos.xy*vec2f(size)/vec2f(frame[14].xy)),size-1u);
  return vec4f(textureLoad(image,xy,0).rgb,1);
}

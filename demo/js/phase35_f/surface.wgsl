struct Frame {
 projection:array<vec4f,11>, dims:vec4u, ids:vec4u, values:vec4f, geom:vec4u,
 side:vec4u
}
struct Splat { ctr:vec2f, rect:vec2u, ellipse:vec4f, color:vec3f, depth:f32 }

fn shade(p:Splat,xy:vec2u)->f32{
 let d=vec2f(xy)-p.ctr.xy;
 let v=p.ellipse.x*d.x*d.x+2.0*p.ellipse.y*d.x*d.y+p.ellipse.z*d.y*d.y;
 let a=clamp(p.ellipse.w*exp(-0.5*clamp(v,0.0,80.0)),0.0,0.99);
 return select(a,0.0,a<1.0/255.0);
}
fn outColor(v:vec4f)->vec4f{return clamp(v,vec4f(0),vec4f(1));}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> a:array<u32>;
@group(0) @binding(2) var<storage,read> order:array<u32>;
@group(0) @binding(3) var<storage,read> splats:array<Splat>;
fn bounds(r:vec2u)->vec4u{
 let x=r&vec2u(65535u);let y=r>>vec2u(16u);
 return vec4u(x.x,y.x,x.y,y.y);
}
struct V { @builtin(position) xy:vec4f, @location(0) @interpolate(flat) rank:u32,
 @location(1) @interpolate(flat) ctr:vec2f,@location(2) @interpolate(flat) ellipse:vec4f,
 @location(3) @interpolate(flat) rgb:vec3f,@location(4) @interpolate(flat) rect:vec2u }
@vertex fn quad(@builtin(vertex_index) vertex:u32,@builtin(instance_index) inst:u32)->V{
 var result:V;
 result.xy=vec4f(-2,-2,0,1);
 let slot=inst*1024u+(vertex>>2u);
 if(slot>=a[0]){return result;}
 let rank=a[0]-1u-slot;
 let p=splats[order[rank]];let b=bounds(p.rect);
 let point=select(b.xy,b.zw,vec2u(vertex&1u,vertex&2u)!=vec2u(0));
 let xy=vec2f(min(point*16u,f.dims.xy))/vec2f(f.dims.xy);
 result.xy=vec4f(2.0*xy.x-1.0,1.0-2.0*xy.y,0,1);
 result.rank=rank;result.ctr=p.ctr;result.ellipse=p.ellipse;result.rgb=p.color;result.rect=p.rect;
 return result;
}
@fragment fn blend(v:V)->@location(0) vec4f{
 let xy=vec2u(v.xy.xy);let b=bounds(v.rect);
 if(any(xy<b.xy*16u)||any(xy>=b.zw*16u)){return vec4f(0);}
 let alpha=shade(Splat(v.ctr,v.rect,v.ellipse,v.rgb,0.0),xy);
 return vec4f(v.rgb*alpha,alpha);
}

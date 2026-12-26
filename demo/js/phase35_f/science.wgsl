@group(0) @binding(5) var<storage,read> attributeData:array<vec2u>;
@group(0) @binding(7) var<uniform> tf:array<vec4f,8>;

// Range knots are finite even when a requested f64 endpoint is outside f32.
// Gain/offset per side also cover endpoints collapsed to one f32 value.
fn ramp(x:f32, k:vec4f, atKnot:f32)->f32{
 if(x<k.x){return k.z;}
 if(x>k.y){return k.w;}
 if(k.x==k.y){return atKnot;}
 var u:f32;
 if(k.x<0.0 && k.y>0.0){
   let m=max(-k.x,k.y);
   u=(x/m-k.x/m)/(k.y/m-k.x/m);
 }else{u=(x-k.x)/(k.y-k.x);}
 return mix(k.z,k.w,clamp(u,0.0,1.0));
}
fn attributeColor(i:u32)->vec3f{
 let v=attributeData[i];
 if(v.y!=0u){return tf[6].xyz;}
 let x=bitcast<f32>(v.x);
 var t=ramp(x,tf[0],tf[2].x);
 if(tf[2].z>0.0 && x>0.0){t=ramp(x,tf[1],tf[2].y);}
 if(t<=0.5){return mix(tf[3].xyz,tf[4].xyz,2.0*t);}
 return mix(tf[4].xyz,tf[5].xyz,2.0*t-1.0);
}

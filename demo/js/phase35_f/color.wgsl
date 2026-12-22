@group(0) @binding(5) var<storage,read> coefficients:array<f32>;
const REST=0u;
fn basis(i:u32,v:vec3f)->f32{
 let x=v.x;let y=v.y;let z=v.z;
 let a=x*x;let b=y*y;let c=z*z;
 let signXZ=select(-1.0,1.0,CPU_COLOR);
 switch i {
 case 0u:{return 0.28209479177387814;}
 case 1u:{return -0.4886025119029199*y;}
 case 2u:{return 0.4886025119029199*z;}
 case 3u:{return -0.4886025119029199*x;}
 case 4u:{return 1.0925484305920792*x*y;}
 case 5u:{return signXZ*1.0925484305920792*y*z;}
 case 6u:{return 0.31539156525252005*(2*c-a-b);}
 case 7u:{return signXZ*1.0925484305920792*x*z;}
 case 8u:{return 0.5462742152960396*(a-b);}
 case 9u:{return 0.5900435899266435*y*(3*a-b);}
 case 10u:{return 2.890611442640554*x*y*z;}
 case 11u:{return 0.4570457994644658*y*(4*c-a-b);}
 case 12u:{return 0.3731763325901154*z*(2*c-3*a-3*b);}
 case 13u:{return 0.4570457994644658*x*(4*c-a-b);}
 case 14u:{return 1.445305721320277*z*(a-b);}
 default:{return 0.5900435899266435*x*(a-3*b);}
 }
}
fn higher(local:u32,dir:vec3f,d:u32,e:u32,dt:f32,dc:vec3f)->vec3f{
 var sum=dc;
 for(var n=0u;n<=e;n++){
   var phase=1.0;
   if(n>0u){phase=cos(6.283185307179586*f32(n)*(-dt/bitcast<f32>(f.side.w)));}
   for(var i=select(0u,1u,n==0u);i<(d+1u)*(d+1u);i++){
     let j=3u*(local*REST+16u*n+i-1u);
     sum+=vec3f(coefficients[j],coefficients[j+1u],coefficients[j+2u])*(basis(i,dir)*phase);
   }
 }
 return sum;
}

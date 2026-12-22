const SHAPE=0u;
const CPU_COLOR=false;
struct Frame {
 projection:array<vec4f,11>, dims:vec4u, ids:vec4u, values:vec4f, geom:vec4u,
 side:vec4u
}
struct Splat { ctr:vec2f, rect:vec2u, ellipse:vec4f, color:vec3f, depth:f32 }
struct Particle { pos:vec4f, left:vec4f, right:vec4f, scales:vec4f, dcTime:vec4f, source:vec4u }
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> mother:array<Particle>;
@group(0) @binding(2) var<storage,read> derived:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> projected:array<Splat>;
@group(0) @binding(4) var<storage,read_write> raw:array<u32>;
// INTERVAL
// COLOR
struct ProductionInclusiveTileBounds {
  minInclusive: vec2u,
  maxInclusive: vec2u,
  maxExclusive: vec2u,
  nonEmpty: u32,
};

fn productionCudaAlignedInclusiveTileBounds(
  centerRadius: vec4f,
  tileSize: u32,
  tileCols: u32,
  tileRows: u32
) -> ProductionInclusiveTileBounds {
  let grid = vec2f(vec2u(tileCols,tileRows));
  let size = f32(tileSize);
  let lo = (centerRadius.xy-centerRadius.z)/size;
  let hi = (((centerRadius.xy+centerRadius.z)+size)-1.0)/size;
  let minInclusive = vec2u(clamp(lo,vec2f(0),grid));
  let maxExclusive = vec2u(clamp(hi,vec2f(0),grid));
  let nonEmpty = all(maxExclusive > minInclusive);
  var maxInclusive = minInclusive;
  if (nonEmpty) {
    maxInclusive = maxExclusive - vec2u(1u);
  }
  return ProductionInclusiveTileBounds(
    minInclusive,
    maxInclusive,
    maxExclusive,
    select(0u, 1u, nonEmpty)
  );
}
fn cov3Apply(
  v: vec3f,
  c00: f32,
  c01: f32,
  c02: f32,
  c11: f32,
  c12: f32,
  c22: f32
) -> vec3f {
  return vec3f(
    c00 * v.x + c01 * v.y + c02 * v.z,
    c01 * v.x + c11 * v.y + c12 * v.z,
    c02 * v.x + c12 * v.y + c22 * v.z
  );
}

fn cov3Bilinear(
  a: vec3f,
  b: vec3f,
  c00: f32,
  c01: f32,
  c02: f32,
  c11: f32,
  c12: f32,
  c22: f32
) -> f32 {
  return dot(a, cov3Apply(b, c00, c01, c02, c11, c12, c22));
}


@compute @workgroup_size(256)
fn project(@builtin(global_invocation_id) id:vec3u){
 let first=0u;let end=f.ids.y;
 let stride=f.ids.x;
 let begin=first/stride+u32(first%stride!=0u);
 let stop=end/stride+u32(end%stride!=0u);
 if(id.x>=stop-begin){return;}
 let i=begin+id.x;
 if(i>=f.dims.z){return;}
 raw[i]=0xffffffffu;
 let row=i*f.ids.x;
 if(row>=end){return;}
 let local=row-first;
 let p=mother[local];let k=3u*local;
 let off=derived[k+2u];
 if(p.source.z==0u || off.w<0.0){return;}
 let coupling=derived[k];let diag=derived[k+1u];
 var dt=0.0;var weight=1.0;var pos=p.pos.xyz;
 if((f.geom.z&32u)!=0u){
   dt=f.values.x-p.dcTime.w;
   let delta=abs(dt);let variance=max(coupling.w,1e-8);
   let denom=max(coupling.w+f.values.w,1e-8);
   if(delta>0x1.fffffep+63 || (denom<1.0 && (delta*0.5)*delta>denom*bitcast<f32>(0x7f7fffffu))){return;}
   weight=exp(((dt * -0.5)*dt)/denom);
   if(!(weight>0.05)){return;}
   if(SHAPE<2u){pos+=coupling.xyz*(dt/variance);}
 }
 let opacity=weight*off.w;
 if(!(opacity>0)){return;}
 let scaleT=max(p.scales.w*(f.values.y*f.values.z),1e-6);
 let scale=max(p.scales.xy*f.values.y,vec2f(1e-6));
 let cov00=diag.x;let cov01=off.x;let cov02=off.y;
 let cov11=diag.y;let cov12=off.z;let cov22=diag.z;
  let view0 = f.projection[3u].xyz;
  let view1 = f.projection[4u].xyz;
  let view2 = f.projection[5u].xyz;
  let mv = vec3f(
    dot(f.projection[3u], vec4f(pos, 1.0)),
    dot(f.projection[4u], vec4f(pos, 1.0)),
    dot(f.projection[5u], vec4f(pos, 1.0))
  );
  let covCam00 = cov3Bilinear(view0, view0, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam01 = cov3Bilinear(view0, view1, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam02 = cov3Bilinear(view0, view2, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam11 = cov3Bilinear(view1, view1, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam12 = cov3Bilinear(view1, view2, cov00, cov01, cov02, cov11, cov12, cov22);
  let covCam22 = cov3Bilinear(view2, view2, cov00, cov01, cov02, cov11, cov12, cov22);

  let fx = abs(f.projection[2u].x);
  let fy = abs(f.projection[2u].y);
  let renderW = max(abs(f.projection[0u].y), 1.0);
  let renderH = max(abs(f.projection[0u].z), 1.0);
  let depth=mv.z;
  if (!(depth>1e-6 && depth<=bitcast<f32>(0x7f7fffffu))) {return;}
  if(depth>0x1.fffffep+63){return;}
  let intr=f.projection[2];
  let px=(f.projection[1].z*intr.x*(mv.x/max(depth,1e-8))+intr.z)*f.projection[1].x;
  let py=(intr.y*(mv.y/max(depth,1e-8))+intr.w)*f.projection[1].y;
  if (!(px>=0 && py>=0 && px<renderW && py<renderH && opacity>0)) {return;}
  let zSafe = max(abs(mv.z), 1e-6);
  let tanFovX = renderW / max(2.0 * fx, 1e-6);
  let tanFovY = renderH / max(2.0 * fy, 1e-6);
  let shift=(vec2f(renderW,renderH)*0.5-(intr.zw+vec2f(0.5)))/vec2f(fx,fy);
  let clampedX = clamp(mv.x / zSafe, shift.x-1.3 * tanFovX, shift.x+1.3 * tanFovX) * zSafe;
  let clampedY = clamp(mv.y / zSafe, shift.y-1.3 * tanFovY, shift.y+1.3 * tanFovY) * zSafe;
  let jacobian0 = vec3f(fx / zSafe, 0.0, -(fx * clampedX) / (zSafe * zSafe));
  let jacobian1 = vec3f(0.0, fy / zSafe, -(fy * clampedY) / (zSafe * zSafe));
  let screenCovA = cov3Bilinear(
    jacobian0,
    jacobian0,
    covCam00,
    covCam01,
    covCam02,
    covCam11,
    covCam12,
    covCam22
  ) + 0.3;
  let screenCovB = cov3Bilinear(
    jacobian0,
    jacobian1,
    covCam00,
    covCam01,
    covCam02,
    covCam11,
    covCam12,
    covCam22
  );
  let screenCovC = cov3Bilinear(
    jacobian1,
    jacobian1,
    covCam00,
    covCam01,
    covCam02,
    covCam11,
    covCam12,
    covCam22
  ) + 0.3;
  // Reject an unrepresentable determinant before attempting the finite degeneracy fallback.
  if(any(abs(vec3f(screenCovA,screenCovB,screenCovC))>vec3f(0x1.fffffep+63))){return;}
  let det = screenCovA * screenCovC - screenCovB * screenCovB;
  let mid = 0.5 * (screenCovA + screenCovC);
  let eigenDisc = max(0.1, mid * mid - det);
  let lambda1 = mid + sqrt(eigenDisc);
  let lambda2 = mid - sqrt(eigenDisc);
  let maxLambda = max(lambda1, lambda2);
  let jacobianRadiusPx = ceil(3.0 * sqrt(max(maxLambda, 1e-6)));

  var radius=jacobianRadiusPx;
  var conic=vec3f(0);
  if (!(det>1e-8 && screenCovA>0 && screenCovC>0 && radius>0)) {
    let meanScale=diag.w;
    var fall=0.0;if((f.geom.z&32u)!=0u){fall=abs(clamp(dt/scaleT,-1.0,1.0))*2.0;}
    let base=clamp(meanScale*900.0+2.0+fall,3.0,14.0);
    let radii=max(base*clamp(scale.xy/meanScale,vec2f(0.35),vec2f(2.75)),vec2f(1));
    radius=max(base,max(radii.x,radii.y));
    let sigma=max(radii/3.0,vec2f(0.5));
    conic=vec3f(1.0/(sigma.x*sigma.x),0,1.0/(sigma.y*sigma.y));
  }
  else { conic=vec3f(screenCovC,-screenCovB,screenCovA)/det; }
  if(!all(abs(vec4f(conic,radius))<=vec4f(bitcast<f32>(0x7f7fffffu)))){return;}
  let center=vec4f(px,py,radius,depth);
  let rect=productionCudaAlignedInclusiveTileBounds(center,16u,f.ids.z,f.ids.w);
  if (rect.nonEmpty==0u) {return;}

 var rgb=p.dcTime.xyz*0.28209479177387814;
 if((f.geom.z&16u)!=0u){rgb=p.dcTime.xyz;}
 // EVALUATE
 rgb=max(rgb+vec3f(0.5),vec3f(0));
 if(CPU_COLOR){rgb=min(rgb,vec3f(1));}
 if(!all(rgb<=vec3f(65504))){return;}
 let r=vec4u(rect.minInclusive,rect.maxExclusive);
 let packed=r.xz|(r.yw<<vec2u(16u));
 projected[i]=Splat(center.xy,packed,vec4f(conic,opacity),rgb,depth);
 raw[i]=bitcast<u32>(depth);
}

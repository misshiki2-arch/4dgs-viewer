@group(0) @binding(4) var<storage,read_write> trace:array<atomic<u32>>;
struct Frame {
 projection:array<vec4f,11>, dims:vec4u, ids:vec4u, values:vec4f, geom:vec4u,
 side:vec4u
}
struct Splat { ctr:vec4f, ellipse:vec4f, color:vec3f, rect:u32 }
fn bounds(r:u32)->vec4u{return vec4u(r&63u,(r>>6u)&31u,(r>>11u)&63u,(r>>17u)&31u);}
fn shade(p:Splat,xy:vec2u)->f32{
 let d=vec2f(xy)-p.ctr.xy;
 let v=p.ellipse.x*d.x*d.x+2.0*p.ellipse.y*d.x*d.y+p.ellipse.z*d.y*d.y;
 let a=clamp(p.ellipse.w*exp(-0.5*clamp(v,0.0,80.0)),0.0,0.99);
 return select(a,0.0,a<1.0/255.0);
}
fn outColor(v:vec4f)->vec4f{return clamp(v,vec4f(0),vec4f(1));}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> coeff:array<vec4u>;
@group(0) @binding(2) var<storage,read_write> projected:array<Splat>;
@group(0) @binding(3) var<storage,read_write> raw:array<u32>;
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
  let tileGrid = vec2i(i32(tileCols), i32(tileRows));
  let minimum = vec2i(
    i32((centerRadius.x - centerRadius.z) / f32(tileSize)),
    i32((centerRadius.y - centerRadius.z) / f32(tileSize))
  );
  let maximumExclusive = vec2i(
    i32(
      (((centerRadius.x + centerRadius.z) + f32(tileSize)) - 1.0) /
        f32(tileSize)
    ),
    i32(
      (((centerRadius.y + centerRadius.z) + f32(tileSize)) - 1.0) /
        f32(tileSize)
    )
  );
  let minInclusive = vec2u(clamp(minimum, vec2i(0), tileGrid));
  let maxExclusive = vec2u(clamp(maximumExclusive, vec2i(0), tileGrid));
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


struct CovSplat {
	center : vec3<f32>,
	xxyyzz : vec3<f32>,
	xyxzyz : vec3<f32>,
	rgb : vec3<f32>,
	opacity : f32,
	normal : vec3<f32>,
	index : u32
};


fn generateCovSplat(instanceIndex:u32)->CovSplat {var nodeVar0:CovSplat; var nodeVar1:f32;
let nodeConst0 = ( instanceIndex * 6u );
	let nodeConst1 = ( f.values.x - bitcast<vec4f>(coeff[ ( nodeConst0 + 3u ) ]).w );
	let nodeConst2 = exp( ( ( ( nodeConst1 * -0.5 ) * nodeConst1 ) / bitcast<vec4f>(coeff[ ( nodeConst0 + 1u ) ]).w ) );

	if ( ( nodeConst2 > 0.05 ) ) {

		nodeVar1 = ( nodeConst2 * bitcast<vec4f>(coeff[ nodeConst0 ]).w );

	} else {

		nodeVar1 = 0.0;

	}

	nodeVar0 = CovSplat( ( bitcast<vec4f>(coeff[ nodeConst0 ]).xyz + ( bitcast<vec4f>(coeff[ ( nodeConst0 + 1u ) ]).xyz * vec3<f32>( ( nodeConst1 / bitcast<vec4f>(coeff[ ( nodeConst0 + 1u ) ]).w ) ) ) ), bitcast<vec4f>(coeff[ ( nodeConst0 + 2u ) ]).xyz, bitcast<vec4f>(coeff[ ( nodeConst0 + 3u ) ]).xyz, max( ( ( bitcast<vec4f>(coeff[ ( nodeConst0 + 4u ) ]).xyz * vec3<f32>( 0.28209479177387814 ) ) + vec3<f32>( 0.5 ) ), vec3<f32>( 0.0, 0.0, 0.0 ) ), nodeVar1, vec3<f32>( 0.0, 0.0, 0.0 ), instanceIndex );
	return nodeVar0;
}

@compute @workgroup_size(256)
fn project(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=f.dims.z){return;}
 raw[i]=0xffffffffu;
 atomicAdd(&trace[3u*i],1u);
 atomicStore(&trace[3u*i+1u],coeff[6u*i*f.ids.x+5u].z);

 let bankIndex=i*f.ids.x;
 let k=6u*bankIndex;let last=coeff[k+5u];
 if(last.w==0u){atomicStore(&trace[3u*i+2u],1u);return;}
 // Bound the temporal numerator before squaring. Rejected time tails never enter projection.
 let delta=abs(f.values.x-bitcast<f32>(coeff[k+3u].w));
 let variance=bitcast<f32>(coeff[k+1u].w);
 if(delta>0x1.fffffep+63 || (variance<1.0 && (delta*0.5)*delta>variance*bitcast<f32>(0x7f7fffffu))){atomicStore(&trace[3u*i+2u],5u);return;}
 let p=generateCovSplat(bankIndex);
 if(!(p.opacity>0)){atomicStore(&trace[3u*i+2u],2u);return;}
 let opacity=p.opacity;let pos=p.center;
 let dt=f.values.x-bitcast<f32>(coeff[k+3u].w);let scaleT=bitcast<f32>(coeff[k+4u].w);let scale=bitcast<vec2f>(last.xy);
 let cov00=p.xxyyzz.x;let cov01=p.xyxzyz.x;let cov02=p.xyxzyz.y;
 let cov11=p.xxyyzz.y;let cov12=p.xyxzyz.z;let cov22=p.xxyyzz.z;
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
  if (!(depth>1e-6 && depth<=bitcast<f32>(0x7f7fffffu))) {atomicStore(&trace[3u*i+2u],3u);return;}
  if(depth>0x1.fffffep+63){atomicStore(&trace[3u*i+2u],5u);return;}
  let intr=f.projection[2];
  let px=(f.projection[1].z*intr.x*(mv.x/max(depth,1e-8))+intr.z)*f.projection[1].x;
  let py=(intr.y*(mv.y/max(depth,1e-8))+intr.w)*f.projection[1].y;
  if (!(px>=0 && py>=0 && px<renderW && py<renderH && opacity>0)) {atomicStore(&trace[3u*i+2u],4u);return;}
  let zSafe = max(abs(mv.z), 1e-6);
  let tanFovX = renderW / max(2.0 * fx, 1e-6);
  let tanFovY = renderH / max(2.0 * fy, 1e-6);
  let clampedX = clamp(mv.x / zSafe, -1.3 * tanFovX, 1.3 * tanFovX) * zSafe;
  let clampedY = clamp(mv.y / zSafe, -1.3 * tanFovY, 1.3 * tanFovY) * zSafe;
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
  if(any(abs(vec3f(screenCovA,screenCovB,screenCovC))>vec3f(0x1.fffffep+63))){atomicStore(&trace[3u*i+2u],5u);return;}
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
    let meanScale=bitcast<f32>(coeff[k+2u].w);
    let base=clamp(meanScale*900.0+2.0+abs(clamp(dt/scaleT,-1.0,1.0))*2.0,3.0,14.0);
    let radii=max(base*clamp(scale.xy/meanScale,vec2f(0.35),vec2f(2.75)),vec2f(1));
    radius=max(base,max(radii.x,radii.y));
    let sigma=max(radii/3.0,vec2f(0.5));
    conic=vec3f(1.0/(sigma.x*sigma.x),0,1.0/(sigma.y*sigma.y));
  }
  else { conic=vec3f(screenCovC,-screenCovB,screenCovA)/det; }
  if(!all(abs(vec4f(conic,radius))<=vec4f(bitcast<f32>(0x7f7fffffu)))){atomicStore(&trace[3u*i+2u],5u);return;}
  let center=vec4f(px,py,radius,depth);
  let rect=productionCudaAlignedInclusiveTileBounds(center,16u,f.ids.z,f.ids.w);
  if (rect.nonEmpty==0u) {atomicStore(&trace[3u*i+2u],6u);return;}

 let r=vec4u(rect.minInclusive,rect.maxExclusive);
 let packed=r.x|(r.y<<6u)|(r.z<<11u)|(r.w<<17u);
 projected[i]=Splat(center,vec4f(conic,opacity),p.rgb,packed);
 raw[i]=bitcast<u32>(depth);
}

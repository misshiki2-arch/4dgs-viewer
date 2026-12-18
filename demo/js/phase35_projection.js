import {buildWebGpuProductionInclusiveBoundsWgslHelper} from './common_4dgs_bounds_contracts.js';

export const frameTypes = `
struct Frame {
  projection: array<vec4f,11>, dims: vec4u, ids: vec4u, values: vec4f, geom: vec4u
}
struct Projected { center:vec4f, conic:vec4f, color:vec4f, rect:vec4u }
`;

// Covariance and projected Jacobian follow the adopted f32 evaluator, including
// its conservative footprint when a Jacobian ellipse cannot be formed.
export const projectionCode = frameTypes + buildWebGpuProductionInclusiveBoundsWgslHelper() + `
struct Particle { pos:vec4f, left:vec4f, right:vec4f, scales:vec4f, dcTime:vec4f, source:vec4u }
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> bank:array<Particle>;
@group(0) @binding(2) var<storage,read_write> projected:array<Projected>;
@group(0) @binding(3) var<storage,read_write> valid:array<u32>;
@group(0) @binding(4) var<storage,read_write> state:array<atomic<u32>>;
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

fn rotation4dRowsCudaGlm(qLRaw: vec4f, qRRaw: vec4f) -> mat4x4f {
  let qL = qLRaw / max(length(qLRaw), 1e-6);
  let qR = qRRaw / max(length(qRRaw), 1e-6);
  let a = qL.x;
  let b = qL.y;
  let c = qL.z;
  let d = qL.w;
  let p = qR.x;
  let q = qR.y;
  let r = qR.z;
  let s = qR.w;
  let ml0 = vec4f(a, -b, c, -d);
  let ml1 = vec4f(b, a, -d, -c);
  let ml2 = vec4f(-c, d, a, -b);
  let ml3 = vec4f(d, c, b, a);
  let mr0 = vec4f(p, -q, r, s);
  let mr1 = vec4f(q, p, -s, r);
  let mr2 = vec4f(-r, s, p, q);
  let mr3 = vec4f(-s, -r, -q, p);
  let mlCol0 = vec4f(ml0.x, ml1.x, ml2.x, ml3.x);
  let mlCol1 = vec4f(ml0.y, ml1.y, ml2.y, ml3.y);
  let mlCol2 = vec4f(ml0.z, ml1.z, ml2.z, ml3.z);
  let mlCol3 = vec4f(ml0.w, ml1.w, ml2.w, ml3.w);
  return mat4x4f(
    vec4f(dot(mr0, mlCol0), dot(mr0, mlCol1), dot(mr0, mlCol2), dot(mr0, mlCol3)),
    vec4f(dot(mr1, mlCol0), dot(mr1, mlCol1), dot(mr1, mlCol2), dot(mr1, mlCol3)),
    vec4f(dot(mr2, mlCol0), dot(mr2, mlCol1), dot(mr2, mlCol2), dot(mr2, mlCol3)),
    vec4f(dot(mr3, mlCol0), dot(mr3, mlCol1), dot(mr3, mlCol2), dot(mr3, mlCol3))
  );
}

fn sigma4Component(scaleSq: vec4f, colA: vec4f, colB: vec4f) -> f32 {
  return dot(scaleSq * colA, colB);
}

struct CudaConditional4dCovariance {
  spatial0: vec3f,
  spatial1: vec3f,
  temporalCouplingAndVariance: vec4f,
};

fn cudaConditional4dCovariance(
  scaleXYZ: vec3f,
  scaleT: f32,
  qLRaw: vec4f,
  qRRaw: vec4f
) -> CudaConditional4dCovariance {
  let r4 = rotation4dRowsCudaGlm(qLRaw, qRRaw);
  let row0 = r4[0];
  let row1 = r4[1];
  let row2 = r4[2];
  let row3 = r4[3];
  let col0 = vec4f(row0.x, row1.x, row2.x, row3.x);
  let col1 = vec4f(row0.y, row1.y, row2.y, row3.y);
  let col2 = vec4f(row0.z, row1.z, row2.z, row3.z);
  let col3 = vec4f(row0.w, row1.w, row2.w, row3.w);
  let scaleSq = vec4f(
    scaleXYZ.x * scaleXYZ.x,
    scaleXYZ.y * scaleXYZ.y,
    scaleXYZ.z * scaleXYZ.z,
    scaleT * scaleT
  );
  let covT = max(sigma4Component(scaleSq, col3, col3), 1e-8);
  let spatialTemporal = vec3f(
    sigma4Component(scaleSq, col0, col3),
    sigma4Component(scaleSq, col1, col3),
    sigma4Component(scaleSq, col2, col3)
  );
  let invCovT = 1.0 / covT;
  let sigma00 = sigma4Component(scaleSq, col0, col0);
  let sigma01 = sigma4Component(scaleSq, col0, col1);
  let sigma02 = sigma4Component(scaleSq, col0, col2);
  let sigma11 = sigma4Component(scaleSq, col1, col1);
  let sigma12 = sigma4Component(scaleSq, col1, col2);
  let sigma22 = sigma4Component(scaleSq, col2, col2);
  return CudaConditional4dCovariance(
    vec3f(
      sigma00 - spatialTemporal.x * spatialTemporal.x * invCovT,
      sigma01 - spatialTemporal.x * spatialTemporal.y * invCovT,
      sigma02 - spatialTemporal.x * spatialTemporal.z * invCovT
    ),
    vec3f(
      sigma11 - spatialTemporal.y * spatialTemporal.y * invCovT,
      sigma12 - spatialTemporal.y * spatialTemporal.z * invCovT,
      sigma22 - spatialTemporal.z * spatialTemporal.z * invCovT
    ),
    vec4f(spatialTemporal, covT)
  );
}

fn cudaConditionalTemporalMeanOffset(
  dt: f32,
  covariance: CudaConditional4dCovariance
) -> vec4f {
  let temporal = covariance.temporalCouplingAndVariance;
  return vec4f(temporal.xyz * (dt / temporal.w), temporal.w);
}


@compute @workgroup_size(256)
fn evaluate(@builtin(global_invocation_id) id:vec3u) {
  let i=id.x;
  if (i>=f.dims.z) {return;}
  if(i%256u==0u){atomicAdd(&state[10],min(256u,f.dims.z-i));}
  valid[i]=0u;
  projected[i].center=vec4f(0);
  let p=bank[i*f.geom.x];
  if(p.source.x!=i*f.geom.x*8u){atomicStore(&state[13],1u);return;}
  let scale=max(p.scales.xyz*f.values.y,vec3f(1e-6));
  let scaleT=max(p.scales.w*f.values.y*f.values.z,1e-6);
  let dt=f.values.x-p.dcTime.w;
  let conditional4dCovariance=cudaConditional4dCovariance(scale,scaleT,p.left,p.right);
  let shift=cudaConditionalTemporalMeanOffset(dt,conditional4dCovariance);
  let weight=exp(-0.5*dt*dt/max(shift.w,1e-8));
  if (!(weight>0.05)) {return;}
  let pos=p.pos.xyz+shift.xyz;
  let opacity=weight*(1.0/(1.0+exp(-p.pos.w)));
  let cov00 = conditional4dCovariance.spatial0.x;
  let cov01 = conditional4dCovariance.spatial0.y;
  let cov02 = conditional4dCovariance.spatial0.z;
  let cov11 = conditional4dCovariance.spatial1.x;
  let cov12 = conditional4dCovariance.spatial1.y;
  let cov22 = conditional4dCovariance.spatial1.z;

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
  let det = screenCovA * screenCovC - screenCovB * screenCovB;
  let mid = 0.5 * (screenCovA + screenCovC);
  let eigenDisc = max(0.1, mid * mid - det);
  let lambda1 = mid + sqrt(eigenDisc);
  let lambda2 = mid - sqrt(eigenDisc);
  let maxLambda = max(lambda1, lambda2);
  let jacobianRadiusPx = ceil(3.0 * sqrt(max(maxLambda, 1e-6)));

  let depth=mv.z;
  if (!(depth>1e-6 && depth<=bitcast<f32>(0x7f7fffffu))) {return;}
  let intr=f.projection[2];
  let px=(f.projection[1].z*intr.x*(mv.x/max(depth,1e-8))+intr.z)*f.projection[1].x;
  let py=(intr.y*(mv.y/max(depth,1e-8))+intr.w)*f.projection[1].y;
  if (!(px>=0 && py>=0 && px<renderW && py<renderH && opacity>0)) {return;}
  var radius=jacobianRadiusPx;
  var conic=vec3f(screenCovC,-screenCovB,screenCovA)/det;
  if (!(det>1e-8 && screenCovA>0 && screenCovC>0 && radius>0)) {
    let meanScale=bitcast<f32>(p.source.y);
    let base=clamp(meanScale*900.0+2.0+abs(clamp(dt/scaleT,-1.0,1.0))*2.0,3.0,14.0);
    let radii=max(base*clamp(scale.xy/meanScale,vec2f(0.35),vec2f(2.75)),vec2f(1));
    radius=max(base,max(radii.x,radii.y));
    let sigma=max(radii/3.0,vec2f(0.5));
    conic=vec3f(1.0/(sigma.x*sigma.x),0,1.0/(sigma.y*sigma.y));
  }
  let center=vec4f(px,py,radius,depth);
  let rect=productionCudaAlignedInclusiveTileBounds(center,16u,f.geom.y,f.geom.z);
  if (rect.nonEmpty==0u) {return;}
  projected[i]=Projected(center,vec4f(conic,0),vec4f(max(0.28209479177387814*p.dcTime.xyz+vec3f(0.5),vec3f(0)),opacity),
                          vec4u(rect.minInclusive,rect.maxExclusive));
  valid[i]=1u;
}
`;

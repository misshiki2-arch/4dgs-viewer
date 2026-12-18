struct Particle { pos:vec4f, left:vec4f, right:vec4f, scales:vec4f, dcTime:vec4f, source:vec4u }
@group(0) @binding(0) var<storage,read> bank:array<Particle>;
@group(0) @binding(1) var<storage,read_write> coeff:array<vec4u>;
@group(0) @binding(2) var<uniform> window:vec4u;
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
  // The next three products square the space/time cross terms.
  if(any(abs(spatialTemporal)>vec3f(0x1.fffffep+63))){
    return CudaConditional4dCovariance(vec3f(),vec3f(),vec4f());
  }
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


@compute @workgroup_size(256)
fn prepare(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=window.y){return;}
 let p=bank[id.x]; let i=window.x+id.x; let k=i*6u;
 if(p.source.z==0u){coeff[k+5u]=vec4u(0u,0u,p.source.x,0u);return;}
 let sc=max(p.scales,vec4f(1e-6));
 let c=cudaConditional4dCovariance(sc.xyz,sc.w,p.left,p.right);
 if(c.temporalCouplingAndVariance.w==0){coeff[k+5u]=vec4u(0u,0u,p.source.x,0u);return;}
 var alpha=0.0;
 if(p.pos.w < -88.0){let x=exp(p.pos.w);alpha=x/(1.0+x);}
 else {alpha=1.0/(1.0+exp(-p.pos.w));}
 coeff[k]=bitcast<vec4u>(vec4f(p.pos.xyz,alpha));
 coeff[k+1u]=bitcast<vec4u>(c.temporalCouplingAndVariance);
 coeff[k+2u]=bitcast<vec4u>(vec4f(c.spatial0.x,c.spatial1.x,c.spatial1.z,bitcast<f32>(p.source.y)));
 coeff[k+3u]=bitcast<vec4u>(vec4f(c.spatial0.yz,c.spatial1.y,p.dcTime.w));
 coeff[k+4u]=bitcast<vec4u>(vec4f(p.dcTime.xyz,sc.w));
 coeff[k+5u]=vec4u(bitcast<vec2u>(sc.xy),p.source.x,1u);
}

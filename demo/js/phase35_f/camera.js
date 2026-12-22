import {applyDisplay,validateLens} from './display.js';
import {pixels} from './settings.js';
import {Vector3} from 'three';
import {buildWebGpuProjectionContract} from '../common_4dgs_projection_contracts.js';
import {effectiveQuality} from '../gpu_quality_override_utils.js';

const vec=a=>new Vector3().fromArray(a);
export function cameraInput({camera:c}){
  const v=c.values,m=v.world_view_transform;
  const view=m.map((_,i)=>m.map(row=>row[i]));
  const position=v.camera_center.slice(),forward=vec(view[2]).normalize().toArray();
  const {fx,fy,cx,cy,width,height}=v;
  validateLens({fx,fy,cx,cy,width,height});
  if(c.frame?.effective_time!=null&&!Number.isFinite(c.frame.effective_time)||
     (v.matrix_layout??c.matrix_layout)!=null&&(v.matrix_layout??c.matrix_layout)!=='row-major storage of transposed transforms')
    throw Error('未対応のカメラ・時刻規約です');
  validateView({position,view});
  return {position,forward,view,source:'attached-runtime',screenUp:view[1].slice(0,3).map(x=>-x),
    target:null,axis:[0,0,1],lens:{fx,fy,cx,cy,width,height},frame:c.frame};
}
export function validateView({position,view}){
  const rows=view.slice(0,3).map(vec);
  if(position.length!==3||view.length!==4||!view.every(r=>r.length===4)||
    ![...position,...view.flat()].every(Number.isFinite)||view[3].some((v,i)=>v!==Number(i===3))||
    rows.some((r,i)=>rows.some((s,j)=>Math.abs(r.dot(s)-Number(i===j))>1e-5)||
      Math.abs(r.dot(vec(position))+view[i][3])>1e-5*Math.max(1,Math.hypot(...position)))||
    rows[0].clone().cross(rows[1]).dot(rows[2])<.99997)throw Error('カメラの回転・中心が不整合です');
}
export function estimate({stats}){
  const T=stats.valid?stats.min.slice(0,3).map((x,i)=>(x+stats.max[i])/2):[0,0,0];
  const radius=stats.valid?Math.hypot(...T.map((x,i)=>x-stats.min[i]))||stats.widthSum/stats.valid:0;
  const d=radius?2.2*radius:1;
  const [x,y,z]=T,fx=360/Math.tan(Math.PI/6);
  return {position:[x,y-d,z],target:T,forward:[0,1,0],screenUp:[0,0,1],axis:[0,0,1],
    view:[[1,0,0,-x],[0,0,-1,z],[0,1,0,d-y],[0,0,0,1]],source:'estimated',
    lens:{width:1280,height:720,fx,fy:fx,cx:640,cy:360}};
}
export function centered(pose,distance){
  if(pose.target||!(distance>1e-6&&Number.isFinite(distance)))return pose;
  const target=vec(pose.position).addScaledVector(vec(pose.forward),distance).toArray();
  return {...pose,target};
}
export function move(pose,kind,dx,dy,cssHeight,cssWidth=cssHeight*pose.lens.width/pose.lens.height,lens=pose.lens){
  if(!(cssHeight>0)||(!dx&&!dy))return pose;
  const P=vec(pose.position),F=vec(pose.forward),Z=vec(pose.axis);
  const T=pose.target?vec(pose.target):null,d=T?P.distanceTo(T):1;
  const right=vec(pose.view[0]),down=vec(pose.view[1]);
  if(kind==='orbit'){
    const q=F.clone().negate(),k=2*Math.PI/cssHeight;
    const a=Math.atan2(q.y,q.x)-k*dx;
    const bound=Math.PI/2-1e-6;
    const e=Math.max(-bound,Math.min(bound,Math.asin(Math.max(-1,Math.min(1,q.z)))+k*dy));
    const before=F.clone(),axis=before.cross(Z);
    if(axis.lengthSq()<1e-12)axis.copy(right);
    const tilt=e-Math.asin(Math.max(-1,Math.min(1,q.z)));
    for(const basis of [right,down])basis.applyAxisAngle(axis.normalize(),-tilt).applyAxisAngle(Z,-k*dx);
    F.set(-Math.cos(e)*Math.cos(a),-Math.cos(e)*Math.sin(a),-Math.sin(e));
    if(T)P.copy(T).addScaledVector(F,-d);
  }else if(kind==='pan'){
    const change=right.clone().multiplyScalar(-dx*d*lens.width/(lens.fx*cssWidth))
      .addScaledVector(down,-dy*d*lens.height/(lens.fy*cssHeight));
    P.add(change);T?.add(change);
  }else if(kind==='zoom'){
    const next=Math.max(1e-5,d*Math.pow(.95,-Math.sign(dy)));
    if(T)P.copy(T).addScaledVector(F,-next);
    else P.addScaledVector(F,d-next);
  }else throw Error('unsupported gesture');
  if(P.equals(vec(pose.position))&&F.equals(vec(pose.forward)))return pose;
  right.addScaledVector(F,-F.dot(right)).normalize();down.copy(F).cross(right).normalize();
  const view=[right,down,F].map(v=>[...v.toArray(),-P.dot(v)]);
  view.push([0,0,0,1]);
  return {...pose,position:P.toArray(),forward:F.toArray(),target:T?.toArray()??null,
    screenUp:down.negate().toArray(),source:'free-three',view};
}

function immutable(value){
  if(value&&typeof value==='object'){
    for(const child of Object.values(value))immutable(child);
    Object.freeze(value);
  }
  return value;
}

export function snapshot(source,pose,selected,configured,interaction,playing,restore=null,options=null,output=null,resume=null){
  const quality=effectiveQuality(configured,interaction,playing);
  // A restored view is paused. Its original constraints describe the image,
  // while configured governs the next normal gesture.
  if(restore)quality.effectiveConfig=restore.image.effectiveConfig;
  const {stride,maxVisible:budget,renderScale}=quality.effectiveConfig;
  const K=Math.ceil(source.rows/stride),maxVisible=Math.min(K,budget??K);
  const exact=output?.size??(resume&&!restore?.image.legacyConfigured?
    pixels(resume.display,options.base,restore?.image.activity??quality.activity):undefined);
  const spec=options?applyDisplay(source,output?.lens??pose.lens,
    output?{...options,mode:'fixed',change:output.change,base:output.size}:options,renderScale,exact):null;
  const width=spec?.width??Math.round(1280*renderScale),height=spec?.height??Math.round(720*renderScale);
  const l=pose.lens;
  const intrinsics=spec?.lens??{fx:l.fx*width/1280,fy:l.fy*height/720,cx:l.cx*width/1280,cy:l.cy*height/720};
  const screenSpaceTransformOverride={mode:'cuda-aligned',viewMatrix:pose.view,intrinsics,pixelXSign:1,viewMatrixSource:pose.source};
  const {data}=buildWebGpuProjectionContract({camera:{},screenSpaceCamera:{screenSpaceTransformOverride},
    renderW:width,renderH:height,sx:1,sy:1});
  const {range:[low,high],origin,unit,divisor}=options?.timing??{range:[0,33],unit:'s',origin:0,divisor:1};
  const dataset=(selected-origin)/divisor,effective=Math.fround(dataset);
  if(!data.every(Number.isFinite)||!Number.isFinite(effective)||!(selected>=low&&selected<=high))throw Error('invalid view/time');
  // Pose and source are replaced as units. No mutable controls or UI elements cross this boundary.
  return immutable(structuredClone({source,pose,selected,restore,effective,coordinate:'dataset',unit,divisor,duration:high-low,
    ...(resume?{resume}:{}),...(options?{options,dataset,origin,output}:{} ),quality,projection:Array.from(data),
    projectionWords:Array.from(new Uint32Array(data.buffer,data.byteOffset,data.length)),
    render:{width,height,stride,maxVisible,renderScale,K,M:maxVisible,budget,n:source.rows,
      truncation:budget===null?'none':'visible-prefix',rect:'lo-hi-xy16',
      rowStart:0,rowRule:'j * stride',method:'F-v1',background:'black',sh:[0,0],sigmaScale:1,scalingModifier:1,prefilter:0,
      pixel:'top-left integer +z depth',order:'source prefix / stable positive f32 / reverse all',
      native:'rgba8unorm',intermediate:'rgba16float',presentation:[1280,720],filter:'nearest',...spec}}));
}

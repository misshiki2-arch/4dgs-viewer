import {PerspectiveCamera,Vector3} from 'three';
import {buildWebGpuProjectionContract,matrixToRows4} from '../common_4dgs_projection_contracts.js';
import {buildEffectiveGpuQualityConfig} from '../gpu_quality_override_utils.js';

const vec=a=>new Vector3().fromArray(a);
export function cameraInput({camera:c}){
  const v=c.values,m=v.world_view_transform;
  const view=m.map((_,i)=>m.map(row=>row[i]));
  const position=v.camera_center.slice(),forward=vec(view[2]).normalize().toArray();
  const {fx,fy,cx,cy,width,height}=v;
  if(position.length!==3||!Number.isFinite(c.frame?.effective_time)||c.frame.effective_time<0||c.frame.effective_time>33||
    c.time_divisor!==1||c.time_duration!==33||width!==1280||height!==720||
    !(fx>0&&fx===fy&&cx===640&&cy===360)||view.length!==4||view.flat().length!==16||
    ![...view.flat(),...position,fx,fy].every(Number.isFinite)||!vec(forward).length())
    throw Error('未対応のカメラ・時刻規約です');
  return {position,forward,view,source:'attached-runtime',screenUp:view[1].slice(0,3).map(x=>-x),
    target:null,axis:[0,0,1],lens:{fx,fy,cx,cy,width,height},frame:c.frame};
}
export function centered(pose,distance){
  if(pose.target||!(distance>1e-6&&Number.isFinite(distance)))return pose;
  const target=vec(pose.position).addScaledVector(vec(pose.forward),distance).toArray();
  return {...pose,target};
}
export function move(pose,kind,dx,dy,cssHeight){
  if(!(cssHeight>0)||(!dx&&!dy))return pose;
  const P=vec(pose.position),F=vec(pose.forward),Z=vec(pose.axis);
  const T=pose.target?vec(pose.target):null,d=T?P.distanceTo(T):1;
  if(kind==='orbit'){
    const q=F.clone().negate(),k=2*Math.PI/cssHeight;
    const a=Math.atan2(q.y,q.x)-k*dx;
    const bound=Math.PI/2-1e-6;
    const e=Math.max(-bound,Math.min(bound,Math.asin(Math.max(-1,Math.min(1,q.z)))+k*dy));
    F.set(-Math.cos(e)*Math.cos(a),-Math.cos(e)*Math.sin(a),-Math.sin(e));
    if(T)P.copy(T).addScaledVector(F,-d);
  }else if(kind==='pan'){
    const right=F.clone().cross(Z).normalize(),up=right.clone().cross(F);
    const unit=d*pose.lens.height/(pose.lens.fy*cssHeight);
    const change=right.multiplyScalar(-dx*unit).addScaledVector(up,dy*unit);
    P.add(change);T?.add(change);
  }else if(kind==='zoom'){
    const next=Math.max(1e-5,d*Math.pow(.95,-Math.sign(dy)));
    if(T)P.copy(T).addScaledVector(F,-next);
    else P.addScaledVector(F,d-next);
  }else throw Error('unsupported gesture');
  if(P.equals(vec(pose.position))&&F.equals(vec(pose.forward)))return pose;
  const cam=new PerspectiveCamera(2*Math.atan(360/pose.lens.fy)*180/Math.PI,16/9,.01,5000);
  cam.up.copy(Z);cam.position.copy(P);cam.lookAt(P.clone().add(F));cam.updateMatrixWorld(true);
  const rows=matrixToRows4(cam.matrixWorldInverse);
  const view=rows.map((row,i)=>row.map(x=>i===1||i===2?-x:x));
  return {...pose,position:P.toArray(),forward:F.toArray(),target:T?.toArray()??null,
    screenUp:rows[1].slice(0,3),source:'free-three',view};
}

export function snapshot(source,pose,selected,configured,ui,dragActive,isPlaying){
  // Do not consume a half-edited number while playback is sampling controls.
  if(configured.base){
    const fields={};
    for(const [key,q] of Object.entries(configured)){
      if(key==='base'){
        for(const k of ['stride','maxVisible','renderScale'])fields[k+'Slider']={value:q[k]};
      }else if(key==='interaction'||key==='playback'){
        for(const k of ['Stride','MaxVisible','RenderScale'])fields[key+k+'Input']={value:q[k[0].toLowerCase()+k.slice(1)]};
        fields['use'+key[0].toUpperCase()+key.slice(1)+'OverrideCheck']={checked:configured[key+'Enabled']};
      }
    }
    ui=fields;
  }
  const quality=buildEffectiveGpuQualityConfig({ui,interactionState:{dragActive},isPlaying});
  const {stride,maxVisible,renderScale}=quality.effectiveConfig;
  const width=Math.round(1280*renderScale),height=Math.round(720*renderScale);
  const l=pose.lens;
  const intrinsics={fx:l.fx*width/1280,fy:l.fy*height/720,cx:l.cx*width/1280,cy:l.cy*height/720};
  const screenSpaceTransformOverride={mode:'cuda-aligned',viewMatrix:pose.view,intrinsics,pixelXSign:1,viewMatrixSource:pose.source};
  const {data}=buildWebGpuProjectionContract({camera:{},screenSpaceCamera:{screenSpaceTransformOverride},
    renderW:width,renderH:height,sx:1,sy:1});
  if(!data.every(Number.isFinite)||!(selected>=0&&selected<=33))throw Error('invalid view/time');
  // Pose and source are replaced as units. No mutable controls or UI elements cross this boundary.
  return Object.freeze({source,pose,selected,effective:Math.fround(selected),coordinate:'dataset',unit:'s',
    divisor:1,duration:33,quality:{configured,...quality},projection:Array.from(data),
    projectionWords:Array.from(new Uint32Array(data.buffer,data.byteOffset,data.length)),
    render:{width,height,stride,maxVisible,renderScale,K:Math.ceil(source.rows/stride),
      rowStart:0,rowRule:'j * stride',method:'F-v1',background:'black',sh:[0,0],sigmaScale:1,scalingModifier:1,prefilter:0,
      pixel:'top-left integer +z depth',order:'source prefix / stable positive f32 / reverse all',
      native:'rgba8unorm',intermediate:'rgba16float',presentation:[1280,720],filter:'nearest'}});
}

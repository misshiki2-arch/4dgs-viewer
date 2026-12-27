import {fields} from './observation.js';
import {qualitySettings} from './quality.js';
import {estimate,snapshot,validateView} from './camera.js';
import {initial,dimensions} from './display.js';

export const policy='last-valid-fragment / explicit-source-row separately';
// JSON object order is irrelevant. Array order, field presence and scalar types are not.
function same(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
const finite=Number.isFinite;
const max=3.4028234663852886e38;
const f32=x=>Math.max(-max,Math.min(max,Math.fround(x)));
function segment(lo,hi,a,b){
  const l=f32(lo),h=f32(hi);
  const where=x=>x<=lo?a:x>=hi?b:a+(b-a)*((hi-lo===Infinity?
    (x/2-lo/2)/(hi/2-lo/2):(x-lo)/(hi-lo)));
  return {knots:[l,h,lo< -max?where(l):a,hi>max?where(h):b],at:where(l)};
}
export function transfer(range,m,alpha,palette){
  const [lo,hi]=range??[-m,m];
  if(![lo,hi,alpha].every(finite)||!(lo<hi||(!range&&m===0))||alpha<0||alpha>1||
     !['signed','continuous'].includes(palette))throw Error('範囲・配色・不透明度が不正です');
  const zero=palette==='signed'&&lo<0&&hi>0;
  const left=lo===hi?{knots:[0,0,.5,.5],at:.5}:zero?segment(lo,0,0,.5):segment(lo,hi,0,1);
  if(zero)left.at=.5;
  const right=zero?segment(0,hi,.5,1):left;
  const colors=palette==='signed'?[[40,88,190],[232,232,232],[186,40,52]]:[[58,16,100],[156,119,66],[254,222,32]];
  const missing=[0,255,82];
  const words=[...left.knots,...right.knots,left.at,right.at,+zero,alpha,
    ...[...colors,missing].flatMap(c=>[...c.map(v=>v/255),0]),0,0,0,0].map(Math.fround);
  return {version:1,range:[lo,hi],automatic:!range,alpha,palette,colors,missing,clamp:true,words,
    method:lo===hi?'neutral':zero?'zero-centered':'linear',effective:[words[0],words[5]],
    zeroPosition:zero||lo===hi?.5:lo>0||hi<0?null:(-lo)/(hi-lo)};
}
export function defaults(m){
  return {schema:'science-settings-v1',caseRef:m.caseRef,observationRef:m.observationRef,index:1,
    attribute:'pressure',unit:'Pa',ranges:{},palette:'signed',alpha:.5,g:1,rate:1,maxFps:'auto',
    clock:'output-order',quality:qualitySettings(),base:[1280,720]};
}
export function settings(m,c){
  if(c.schema!=='science-settings-v1'||c.caseRef!==m.caseRef||c.observationRef!==m.observationRef||
     !fields.includes(c.attribute)||c.unit!==m.fields[c.attribute].unit||![0,1].includes(c.index)||
     !finite(c.rate)||c.rate<1e-9||c.rate>1e6||c.clock!=='output-order'||!finite(c.g)||c.g<.25||c.g>5||
     !(c.maxFps==='auto'||Number.isInteger(c.maxFps)&&c.maxFps>0&&c.maxFps<=240)||
     !Array.isArray(c.base)||c.base.length!==2||!c.ranges||Array.isArray(c.ranges)||typeof c.ranges!=='object')
    throw Error('科学設定の版または指定範囲が異なります');
  dimensions(...c.base);
  for(const [name,r] of Object.entries(c.ranges)){
    if(!fields.includes(name)||!Array.isArray(r)||r.length!==2)throw Error('範囲指定');
    transfer(r,m.fields[name].maxAbs,c.alpha,c.palette);
  }
  transfer(c.ranges[c.attribute],m.fields[c.attribute].maxAbs,c.alpha,c.palette);
  const result=defaults(m);
  for(const k of Object.keys(result))result[k]=c[k];
  result.quality=qualitySettings(c.quality);
  return structuredClone(result);
}
export function reference({transform:t}){
  const point=a=>a.map((x,j)=>(x-t.origin[j])*t.scale);
  return estimate({stats:{valid:1,min:point(t.min),max:point(t.max),widthSum:t.sigma}});
}
export function makeState(m,control,pose,allocation,activity,child=null){
  const c=settings(m,control),{attribute,index}=c;
  const frame=m.frames[index],field=m.fields[attribute];
  const {dataset,caseRef,representationRef,profile,dictionary,observationRef,meaning,meaningRef,timeTableRef,transform}=m;
  const {frameRef,time,rowMap,rowMapRef,basis,target,rows}=frame;
  const source={dataset,caseRef,representationRef,profile,dictionary,observationRef,meaning,meaningRef,timeTableRef,
    transform,frameRef,time,rowMap,rowMapRef,basis,target,rows,attribute,field,shape:'static',file:frame.source.file,
    fileRef:frame.source.sha256,columns:['xyz',attribute],pages:frame.pageSchema??null,selectionPolicy:policy,...allocation};
  const timing={origin:0,divisor:1,unit:'output-index',range:[0,m.frames.length-1]};
  const opt={...initial(source,pose.lens),mode:'fixed',base:c.base,g:c.g,timing};
  const {interaction,playing,phase}=activity;
  if(!finite(phase)||Math.floor(phase)!==index||typeof interaction!=='boolean'||typeof playing!=='boolean')
    throw Error('送りの位相が不正です');
  validateView(pose);
  const output=child?{size:dimensions(...child),lens:pose.lens,change:false}:null;
  const state=snapshot(source,pose,index,c.quality,interaction,playing,null,opt,output);
  const tf=transfer(c.ranges[attribute],field.maxAbs,c.alpha,c.palette);
  return {...state,tf,control:c,activity:{interaction,playing,phase}};
}
function check(ok,part){
  if(!ok)throw Error('科学保存の不一致　'+part);
}
const positive=x=>Number.isSafeInteger(x)&&x>0;
const within=(x,n)=>Number.isSafeInteger(x)&&x>=0&&x<n;
const digest=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
function projection(base,words){
  // JSON can lose -0 in pose.view and projection, but not in the stored u32 words.
  check(Array.isArray(words)&&words.length===44&&words.every((x,i)=>
    x===base.projectionWords[i]||(base.projection[i]===0&&(x===0||x===0x80000000))),'投影語');
  return Object.freeze(words.slice());
}
function checkRecord(r,row,a,frame,bound){
  const group=frame.indices?.[Math.floor(row/32768)];
  check(r.row===row&&r.frameRef===a.frameRef&&within(r.slot,2**32-1)&&
    same(r.sourceKey,[a.time.label,a.file,a.target,row])&&
    ((!bound&&!Object.hasOwn(r,'sKey'))||same(r.sKey,[a.dataset,a.time.label,a.file,row]))&&
    digest(r.pageRef)&&digest(r.indexRef)&&(!group||group.sha256===r.indexRef),'照会元行');
  const {strings,initialId,states,values}=r;
  check(Array.isArray(strings)&&strings.length===9&&strings.every(x=>typeof x==='string')&&
    initialId===strings[0]&&/^[+]?\d+$/.test(strings[1])&&BigInt(strings[1]).toString()===initialId&&
    Array.isArray(values)&&values.length===7&&Array.isArray(states)&&states.length===7&&
    states.every((code,i)=>within(code,4)&&(code?values[i]===null:
      strings[i+2].trim()&&finite(values[i])&&values[i]===Number(strings[i+2]))),'照会原値');
}
export function displayKey(a,{id,epoch,slot,write,allocation,numberAllocation}){
  const {scene,readId,generations,attribute}=a;
  return {scene,readId,generations,attribute,id,epoch,slot,write,allocation,numberAllocation};
}
function checkSelection(item,display,key,state,frame){
  const {source:a,render}=state;
  const {status,row,pixel,mode}=item;
  const bound=Object.hasOwn(item,'display');
  check(item.sequence===display.sequence&&item.frameRef===a.frameRef&&
    (!bound||same(item.display,displayKey(a,key))),'選択の提示世代');
  const hasRow=Object.hasOwn(item,'row');
  check((status==='record')===Object.hasOwn(item,'record')&&
    (status==='unavailable'?typeof item.reason==='string':!Object.hasOwn(item,'reason')),'選択の状態');
  if(status==='none'){
    check(!hasRow&&pixel===undefined&&mode===undefined&&item.query===undefined,'未選択');
    return;
  }
  const click=mode==='last-valid-fragment';
  check(positive(item.query)&&(click?
    Array.isArray(pixel)&&pixel.length===2&&within(pixel[0],render.width)&&within(pixel[1],render.height):
    mode==='explicit-row'&&pixel===null),'照会位置');
  if(hasRow){
    check(['page-pending','record','unavailable'].includes(status)&&within(row,a.rows)&&
      (!click||row%render.stride===0),'照会行');
    if(status==='record')checkRecord(item.record,row,a,frame,bound);
  }else check(status==='unavailable'||(click?['background','pixel-only'].includes(status):status==='request'),'照会経過');
}
function surface(k){
  return positive(k.write)&&positive(k.allocation)&&within(k.slot,2);
}
export function reopenScience(m,doc){
  if(doc.schema==='science-settings-v1')return {next:settings(m,doc)};
  const exported=doc.schema==='science-export-v1';
  if(!exported&&doc.schema!=='science-save-v1')throw Error('科学用の設定・結果JSONを選択してください');
  const s=doc.state,a=s.source,{scene,readId,generations}=a;
  const rebuild=size=>makeState(m,s.control,s.pose,{scene,readId,generations},s.activity,size);
  const base=rebuild(s.output?.size);
  base.projectionWords=projection(base,s.projectionWords);
  check(same(base,s),'表示条件・版');
  const {width,height,scalingModifier:g,sigmaScale:h}=base.render;
  check(typeof scene==='string'&&scene.length&&doc.scene===scene&&doc.device===scene&&positive(readId)&&doc.readId===readId&&
    Array.isArray(generations)&&generations.length===3&&generations.every(positive)&&new Set(generations).size===3&&
    same(doc.derived,{scene,readId,generations,g,h}),'入力世代');
  check(surface(doc)&&doc.texture==='native'+doc.slot&&same(doc.copy,{width,height,origin:[0,0,0],topDown:true,
    pitch:256*Math.ceil(width/64),alpha:'opaque-only'}),'原寸面');
  const key=exported?doc.parent:doc,display=exported?key:doc.presented;
  const item=key.selection,restored=display.status==='restored';
  check(positive(key.id)&&positive(key.epoch)&&positive(display.sequence)&&display.sequence<=key.write&&
    (key.numberAllocation===null||positive(key.numberAllocation))&&
    (restored||['confirmed','intermediate'].includes(display.status)),'提示');
  let shown=base;
  if(exported){
    check(doc.presented===false&&positive(doc.save)&&doc.outputId===doc.save&&s.output&&
      surface(key)&&key.write<doc.write&&key.scene===scene&&key.readId===readId&&key.frameRef===a.frameRef,'親');
    // The parent may itself be the restored view of an exact-size export.
    shown=rebuild(key.output?.size);
    check((!key.output||restored)&&same(shown.output,key.output??null)&&same(shown.render,key.render)&&
      (!Object.hasOwn(key,'control')||same(key.control,s.control))&&
      (!Object.hasOwn(key,'activity')||same(key.activity,s.activity)),'親の表示条件');
    projection(shown,key.projectionWords);
  }else{
    check(!doc.parent&&display.id===doc.id&&display.selected===base.selected&&display.effective===base.effective&&
      (restored||!s.output)&&restored===(doc.reason==='restore')&&typeof doc.confirmed==='boolean'&&
      (restored||doc.confirmed===(display.status==='confirmed')),'実提示');
  }
  checkSelection(item,display,key,shown,m.frames[base.selected]);
  return {next:settings(m,doc.next),first:base,reference:{session:doc.session,save:doc.save,schema:doc.schema,
    historical:item}};
}
export function encodeMetadata(data,display,next,parent){
  const selection=parent?parent.selection:display.selection;
  const selected={...selection,display:displayKey(data.state.source,parent??{...data,numberAllocation:display.out.numberAllocation})};
  return JSON.stringify({...data,schema:parent?'science-export-v1':'science-save-v1',
    ...(parent?{presented:false,parent:{...parent,selection:selected}}:{selection:selected,numberAllocation:display.out.numberAllocation,
      pickReason:display.out.pickReason??null}),restoredFrom:display.restoredFrom??null,next});
}
export function legend({state:s},pickReason){
  const {source:a,tf:t,render:r}=s;
  const limits=t.effective.join(' … '),unit=a.field.unit,colors=t.colors.map(c=>'rgb('+c.join(',')+')');
  const note=t.method==='neutral'?'全て0':t.method==='zero-centered'?'零中心':t.zeroPosition==null?'線形・零は域外':'線形・零位置 '+t.zeroPosition;
  return {colors,text:'出力 '+a.time.label+'　物理秒不明　原属性 splat　'+a.attribute+' ('+unit+')　'+note+
    '　'+limits+'　域外は端色・欠測は緑　α '+t.alpha+'　'+r.width+'×'+r.height+'　間隔 '+r.stride+
    '　上限 '+r.maxVisible+(pickReason?'　画素照会不可 '+pickReason:'')};
}

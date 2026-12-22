// Only named interpretations can be selected. No paths are taken from a description.
import {adopted,layout,sceneSpec} from './input.js';
import {validateLens} from './display.js';
import {checkStructure,keys,requireValue as check,inRange} from './settings.js';

const geometry={'cuda-conditional-4d-v1':'cuda','legacy-js-rot4d':'js','legacy-js-3d':'3d','legacy-js-3d-with-temporal-marginal':'3d'};
const color={'raw-dc-v1':'dc','legacy-gpu-sh2':'gpu','legacy-cpu-sh':'cpu'};
const parts=['world','lengthUnit','geometry','color','baseColor','clock','shPeriod','lens'];
const label=x=>typeof x==='string'&&x.trim().length>0&&x!=='reset';
const integer=x=>Number.isSafeInteger(x)&&x>=0;
export function settingsFile(data){
  const modern=data?.version===2;
  keys(data,['kind','version','description','input','display',...(modern?['transport']:[])]);
  if('transport' in data)keys(data.transport,['rate','maxFps']);
  check(data.kind==='viewer-settings'&&(modern||data.version===1)&&('input' in data||'display' in data||'transport' in data)&&
    (!('description' in data)||typeof data.description==='string'),'viewer-settings v1 / v2');
  if('display' in data)checkStructure(data.display);
  if(!('input' in data))return data;
  const i=data.input;
  keys(i,['source','target','corrects',...parts]);
  check(parts.some(k=>k in i),'入力説明');
  if(!modern)check(label(i.source),'入力説明の出所');
  keys(i.target,['name','rows','bytes','sample']);
  const t=i.target;
  check('sample' in t?t.sample==='view04'&&Object.keys(t).length===1:
    label(t.name)&&integer(t.rows)&&integer(t.bytes),'対象データ');
  if('corrects' in i)check(Array.isArray(i.corrects)&&i.corrects.every(k=>parts.includes(k)&&k in i),'訂正箇所');
  for(const k of parts){
    const v=i[k];if(v===undefined||v==='reset')continue;
    if(k==='world')check(v==='source-z-up',k);
    if(k==='lengthUnit')check(label(v),k);
    if(k==='geometry'||k==='color')check(typeof v==='string'&&Object.hasOwn(k==='geometry'?geometry:color,v),k);
    if(k==='baseColor')check(['sh','legacy-off'].includes(v),k);
    if(k==='shPeriod')check(inRange(v,1,100),k);
    if(k==='lens'){
      keys(v,['width','height','fx','fy','cx','cy']);validateLens(v);
    }
    if(k==='clock'){
      if(v&&typeof v==='object'&&Object.keys(v).length)
        keys(v,['origin','divisor','unit','range','initialDataset',...(modern?['secondsPerUnit']:[])]);
      try{
        check(v&&typeof v==='object'&&!Array.isArray(v),'clock');
        if(modern)check(label(v.unit)&&validSeconds(v),'clock.secondsPerUnit と unit');
        check(Number.isFinite(v.origin)&&Number.isFinite(v.divisor)&&v.divisor>0&&
          Array.isArray(v.range)&&v.range.length===2&&v.range.every(n=>Number.isFinite(n)&&Number.isFinite(Math.fround((n-v.origin)/v.divisor)))&&
          v.range[0]<=v.range[1]&&Number.isFinite(v.range[1]-v.range[0])&&(!('unit' in v)||label(v.unit))&&
          (!('initialDataset' in v)||inRange(v.origin+v.divisor*v.initialDataset,...v.range)&&Number.isFinite(v.initialDataset)),k);
      }catch(e){
        if(!modern)throw e;
        const clean=withoutClockValue(data);
        const rest=parts.some(p=>p in clean.input)?settingsFile(clean):clean;
        return {...rest,clockWarning:'入力の時間説明は未適用 '+e.message};
      }
    }
  }
  if(!label(i.source))return {...data,input:{target:i.target},clockWarning:'出所がないため入力説明は未適用'};
  return data;
}
export function validSeconds({secondsPerUnit:q,unit}){
  return q===null||Number.isFinite(q)&&q>0&&Number.isFinite(1/q)&&
    (unit!=='s'||q===1)&&(unit!=='ms'||q===.001);
}
function withoutClockValue(data){
  const input={...data.input};
  delete input.clock;
  if(input.corrects)input.corrects=input.corrects.filter(k=>k!=='clock');
  // Keep the target until selection has checked it, even if clock was its only part.
  return {...data,input};
}
export function timeScale(raw,time,record){
  if(raw.shape==='static')return {kind:'static',secondsPerUnit:null,source:'static'};
  if(record&&Object.hasOwn(record.value,'secondsPerUnit')){
    const q=record.value.secondsPerUnit;
    return {kind:q===null?'unknown':'declared',secondsPerUnit:q,source:record.source};
  }
  if(targetOf(raw).sample==='view04'&&time.origin===0&&time.divisor===1&&time.unit==='s')
    return {kind:'adopted',secondsPerUnit:1,source:'view04'};
  return {kind:'unknown',secondsPerUnit:null,source:record?.source??raw.time.from};
}
export function targetOf(src){
  return src.origin==='response'&&src.name===adopted.population&&src.camera===adopted.camera?
    {sample:'view04'}:{name:src.name,rows:src.N,bytes:src.size??src.bytes};
}
export function adjustments(input,src,prior={}){
  if(!input)return prior;
  const t=targetOf(src);
  check(Object.keys(t).every(k=>input.target[k]===t[k]),'対象不一致 '+JSON.stringify(t));
  const next={...prior};
  for(const k of parts)if(k in input){
    if(input[k]==='reset')delete next[k];
    else next[k]={value:input[k],source:input.source,corrected:!!input.corrects?.includes(k)};
  }
  return next;
}
export function profileFor(a){
  return {geometry:geometry[a.geometry?.value]??'auto',color:color[a.color?.value]??'auto'};
}
export function checkColumns(src,a){
  if(a.geometry)check(a.geometry.value===src.geometry.formula,'形状と時間列');
  if(a.color)check(a.color.value===src.color.formula,'色規約と列');
  check(!a.clock||src.shape!=='static','静的入力に時計はありません');
  check(!a.shPeriod||src.temporal,'時間色と周期');
  check(a.baseColor?.value!=='legacy-off'||src.colorKind==='cpu','旧基底色の規約');
}
export function inspect(prefix,a){
  const meta=sceneSpec(layout(prefix,profileFor(a)));
  checkColumns(meta,a);return meta;
}
export function conflicts(a,pose,clock,period,previous={}){
  const same=(x,y)=>x===y||Array.isArray(x)&&x.length===y?.length&&x.every((v,i)=>v===y[i]);
  const known={lens:pose?.lens,clock,shPeriod:period};
  for(const [k,record] of Object.entries(a)){
    if(record.corrected||record===previous[k])continue;
    const value=record.value;
    if(k==='clock'&&clock?.secondsPerUnit===1&&value.secondsPerUnit===null)
      check(false,'秒換算の解除は input.corrects に clock を明記');
    for(const before of [previous[k]?.value,known[k]]){
      if(before==null)continue;
      const ok=typeof value==='object'?Object.keys(before).every(j=>(before[j]==null&&j!=='secondsPerUnit')||
        (j==='initialDataset'&&!(j in value)&&inRange(value.origin+value.divisor*before[j],...value.range))||
        same(before[j],value[j])):same(before,value);
      check(ok,k+' が提供値と競合。input.corrects に訂正する組を明記');
    }
  }
}
export function explain(raw,a){
  checkColumns(raw,a);
  const {time,calibration,color}=raw;
  const v=a.clock?.value;
  let clock=time;
  if(v){
    const {range,origin,divisor,unit='単位不明',initialDataset=raw.providedTime??(time.initial-time.origin)/time.divisor}=v;
    const initial=Math.min(range[1],Math.max(range[0],origin+divisor*initialDataset));
    clock={range,origin,divisor,unit,initial,from:a.clock.source};
  }
  return {...raw,time:clock,timeScale:timeScale(raw,clock,a.clock),baseColor:a.baseColor?.value??'sh',
    color:{...color,period:a.shPeriod?.value??color.period},
    calibration:a.lens?{...calibration,lens:a.lens.value,from:a.lens.source}:calibration,
    original:{time,calibration,period:color.period},adjustments:a};
}

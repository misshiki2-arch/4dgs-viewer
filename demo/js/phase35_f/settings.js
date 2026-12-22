// Display preferences never own a camera, a clock or a GPU resource.
import {qualitySettings,restoreQuality} from './quality.js';
import {dimensions,initial,fit,applyDisplay} from './display.js';

export const defaultsKey='phase35-display-defaults-v2';
export const factoryTransport=Object.freeze({rate:1,maxFps:'auto'});

export function mergeTransport(base,patch,src,reset=true){
  const value={...base},errors=[],accepted=[];
  const q=src.timeScale?.secondsPerUnit??1;
  if(src.shape==='static')delete value.rate;
  else if(!Number.isFinite(value.rate/q)||!(value.rate/q>0)){
    if(value.rate!==undefined)errors.push('倍率と秒換算の組合せが範囲外のため1×に戻しました');
    value.rate=1;
  }
  if(!obj(patch))return {value,errors:['再生設定の形式を確認してください'],accepted};
  for(const [key,raw] of Object.entries(patch)){
    const v=reset&&raw==='reset'?factoryTransport[key]:raw;
    if(key==='rate'&&src.shape==='static'){errors.push('静的入力では速度は対象外です');continue;}
    const valid=key==='rate'?inRange(v,1e-9,1e6)&&v/q>0&&Number.isFinite(v/q):
      key==='maxFps'&&['auto',30,60].includes(v);
    if(valid){value[key]=v;accepted.push(key);}
    else errors.push(key+' '+JSON.stringify(raw)+' 未適用（維持 '+value[key]+'）');
  }
  return {value,errors,accepted};
}

// A saved choice is a complete next-use value, never an instruction to reset.
export function resumedTransport(src,record,modern){
  const errors=[];
  const valid=modern&&obj(record)&&Object.keys(record).every(k=>Object.hasOwn(factoryTransport,k));
  const patch={maxFps:valid?record.maxFps:undefined};
  if(src.shape!=='static')patch.rate=valid?record.rate:undefined;
  const result=mergeTransport(factoryTransport,patch,src,false);
  if(modern&&valid&&src.shape==='static'&&'rate' in record)errors.push('静的入力では記録中の速度は対象外です');
  if(!modern)errors.push(src.shape==='static'?'表示上限の記録なし　自動':'再生条件の記録なし　次回は1×・自動');
  else if(result.errors.length)errors.push('再開設定に欠落・不備　'+result.errors.join(' / '));
  return {transport:result.value,errors};
}
export const transient=['interaction','playback'];
export const persistent=['sampling','resolution',...transient,'backgroundGray','shDegree'];
const fields={
  sampling:['stride','maxVisible'],resolution:['mode','width','height','linearScale','framing','rounding'],
  interaction:['enabled','stride','maxVisible','normalRatio'],playback:['enabled','stride','maxVisible','normalRatio'],
  shape:['g'],timeShape:['h','p'],timeColor:['degree','period'],backgroundGray:[],shDegree:[]
};
export const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
export const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function requireValue(ok,what){
  if(!ok)throw Error(what+' を確認してください');
}
export function keys(v,allowed){
  requireValue(obj(v)&&Object.keys(v).length&&Object.keys(v).every(k=>allowed.includes(k)),'設定の項目 '+Object.keys(v??{}).join(' / '));
}
export function checkStructure(display){
  keys(display,Object.keys(fields));
  for(const [k,v] of Object.entries(display)){
    if(obj(v)&&Object.keys(v).length)keys(v,fields[k]);
  }
  const t=display.resolution?.rounding;
  if(obj(t)){
    if(Object.keys(t).length)keys(t,['basis','normalScale','minimumOne','legacyCaps']);
    if(obj(t.legacyCaps)&&Object.keys(t.legacyCaps).length)keys(t.legacyCaps,transient);
  }
}
export function defaults(src){
  const motion=()=>({enabled:true,stride:8,maxVisible:30000,normalRatio:1});
  return {sampling:{stride:8,maxVisible:30000},resolution:{mode:'fit',linearScale:.5,framing:'input'},
    interaction:motion(),backgroundGray:0,shDegree:'input',shape:{g:1},
    ...(src.shape==='static'?{}:{playback:motion(),timeShape:{h:1,p:0}}),
    ...(src.temporal?{timeColor:{degree:src.temporal,period:src.color.period}}:{})};
}
export function normalized(d){
  const q={base:{...d.sampling,renderScale:1}};
  for(const k of transient){
    const v=d[k]??{enabled:false,stride:'inherit',maxVisible:'inherit',normalRatio:'inherit'};
    q[k]={stride:v.stride,maxVisible:v.maxVisible,renderScale:v.normalRatio};
    q[k+'Enabled']=v.enabled;
  }
  return qualitySettings(q);
}
const scale=(pair,b,one)=>pair.map(n=>Math.max(one?1:0,Math.round(n*b)));
export function pixels(d,B,activity={}){
  const r=d.resolution,t=r.rounding,auto=r.mode==='fit';
  const b=auto?r.linearScale:t?.normalScale;
  const N=auto?scale(B,b,true):[r.width,r.height];
  let result=N;
  for(const k of transient){
    const a=d[k];
    if(!activity[k]||!a?.enabled||a.normalRatio==='inherit')continue;
    const u=t?.legacyCaps?.[k];
    const candidate=u===undefined?scale(N,a.normalRatio,auto):scale(B,Math.min(b,u),auto||t.minimumOne);
    result=result.map((n,i)=>Math.min(n,candidate[i]));
  }
  return dimensions(...result);
}
export function freezeSize(d,B){
  const r=d.resolution;
  if(r.mode==='fixed')return structuredClone(r);
  const [width,height]=pixels(d,B);
  const result={mode:'fixed',width,height,framing:r.framing==='input'?'input':'vertical'};
  if(r.rounding||width*B[1]!==height*B[0]){
    result.rounding={basis:B,normalScale:r.linearScale,minimumOne:true,...r.rounding};
  }
  return result;
}
export function forgetCap(r,k){
  if(!r.rounding?.legacyCaps)return;
  delete r.rounding.legacyCaps[k];
  if(!Object.keys(r.rounding.legacyCaps).length){
    delete r.rounding.legacyCaps;
    if(r.mode==='fit')delete r.rounding;
  }
}

function resolution(r,lens){
  const t=r.rounding,auto=r.mode==='fit';
  requireValue(obj(r)&&['fit','fixed'].includes(r.mode),'描画寸法');
  if(auto){
    requireValue(['input','screen'].includes(r.framing)&&inRange(r.linearScale,.1,1)&&
      !('width' in r||'height' in r),'自動の各辺10〜100%と構図');
    if(t!==undefined)requireValue(obj(t)&&Object.keys(t).length===1&&t.legacyCaps,'自動の旧上限');
  }else{
    requireValue(['input','vertical'].includes(r.framing)&&!('linearScale' in r),'固定の実寸と構図');
    const n=dimensions(r.width,r.height);
    if(t!==undefined){
      requireValue(obj(t)&&Array.isArray(t.basis)&&t.basis.length===2&&inRange(t.normalScale,.1,1)&&
        typeof t.minimumOne==='boolean'&&scale(dimensions(...t.basis),t.normalScale,t.minimumOne)
          .every((x,i)=>x===n[i]),'旧基準と通常実寸');
    }
    const [w,h]=t?.basis??n;
    if(lens&&r.framing==='input')requireValue(Math.max(1,Math.round(w*lens.height/lens.width))===h||
      Math.max(1,Math.round(h*lens.width/lens.height))===w,'入力比を保持できる辺または縦画角維持');
  }
  if(t&&'legacyCaps' in t)keys(t.legacyCaps,transient);
}
function group(k,v,src,lens){
  requireValue(Object.hasOwn(defaults(src),k),'この入力の対応範囲');
  const uint=x=>Number.isSafeInteger(x)&&x>=1&&x<=0xffffffff;
  const allow=x=>x==='inherit'||uint(x);
  if(k==='resolution')return resolution(v,lens);
  if(k==='sampling')return requireValue(uint(v.stride)&&(v.maxVisible===null||uint(v.maxVisible)),'間隔と上限（正整数）');
  if(transient.includes(k))return requireValue(typeof v.enabled==='boolean'&&allow(v.stride)&&allow(v.maxVisible)&&
    (v.normalRatio==='inherit'||inRange(v.normalRatio,.05,1)),'有効指定・間隔・上限・通常比5〜100%');
  if(k==='backgroundGray')return requireValue(Number.isInteger(v)&&inRange(v,0,255),'灰色 0〜255');
  if(k==='shDegree')return requireValue(v==='input'||Number.isInteger(v)&&inRange(v,0,src.color.active[0]),'使用できるSH 0〜'+src.color.active[0]);
  if(k==='shape')return requireValue(inRange(v.g,.25,5),'大きさ 0.25〜5');
  if(k==='timeShape')return requireValue(inRange(v.h,.1,5)&&inRange(v.p,0,2),'時間幅 0.1〜5・補正 0〜2');
  requireValue(Number.isInteger(v.degree)&&inRange(v.degree,0,src.temporal)&&inRange(v.period,1,100),'時間色の次数と周期');
}
export function options(src,lens,d,graph,area,timing){
  const r=d.resolution,auto=r.mode==='fit',change=r.framing!=='input',follow=d.shDegree==='input';
  const edge=graph.edge??65535,native=graph.nativeLimit??edge;
  const limit=auto?Math.min(edge,Math.floor(native/r.linearScale)):edge;
  const ratio=change?area:[lens.width,lens.height];
  const base=auto?(area?fit(ratio,area,limit):[1,1]):r.rounding?.basis??[r.width,r.height];
  dimensions(...base,edge);
  const exact=pixels(d,base);
  dimensions(...exact,native);
  const o={...initial(src,lens),mode:auto?'auto':'fixed',base,change,follow,
    ...d.shape,...d.timeShape,gray:d.backgroundGray,d:follow?src.color.active[0]:d.shDegree,
    off:src.baseColor==='legacy-off',...(d.timeColor?{e:d.timeColor.degree,period:d.timeColor.period}:{}),
    ...(timing?{timing}:{})};
  applyDisplay(src,lens,o,1,exact);
  return o;
}
// Validate dependent rounding and its paired caps together, retaining unrelated groups.
export function mergeDisplay(c,base,patch,area,gui=false){
  checkStructure(patch);
  const d=structuredClone(base),factory=defaults(c.source),good={},errors=[];
  const reject=(k,e)=>errors.push(k+' '+JSON.stringify(patch[k])+' 未適用 '+e+'（維持 '+JSON.stringify(base[k]??'対象外')+'）');
  for(const [k,v] of Object.entries(patch)){
    try{
      const value=v==='reset'?factory[k]:v;
      group(k,value,c.source,c.pose.lens);good[k]=structuredClone(value);
    }catch(e){reject(k,e.message);}
  }
  const pair=patch.resolution?.rounding?.legacyCaps;
  if(obj(pair)){
    try{
      const r=good.resolution,b=r?.linearScale??r?.rounding?.normalScale;
      for(const [k,u] of Object.entries(pair))
        requireValue(inRange(u,.05,1)&&(good[k]??(gui?base[k]:null))?.normalRatio===Math.min(1,u/b),'旧上限と同じ文書の通常比');
    }catch(e){
      for(const k of ['resolution',...Object.keys(pair)]){delete good[k];reject(k,e.message);}
    }
  }
  const valid=next=>{
    if(c.graph.maxP&&Math.ceil(c.source.rows/next.sampling.stride)>c.graph.maxP)
      throw Error('投影容量不足。間隔 '+Math.ceil(c.source.rows/c.graph.maxP)+' 以上');
    const o=options(c.source,c.pose.lens,next,c.graph,area,c.options?.timing);
    for(const k of transient)pixels(next,o.base,{[k]:true});
  };
  function accept(names){
    const next=structuredClone(d);
    for(const k of names){
      if(transient.includes(k)&&!names.includes('resolution')&&
        (!gui||patch[k]==='reset'||good[k].normalRatio!==d[k]?.normalRatio))forgetCap(next.resolution,k);
      next[k]=good[k];
    }
    valid(next);Object.assign(d,next);
    for(const k of names)delete good[k];
  }
  try{accept(Object.keys(good));}
  catch{
    for(const k of Object.keys(good)){
      if(!(k in good))continue;
      const names=k==='resolution'||Object.hasOwn(pair??{},k)?
        ['resolution',...Object.keys(pair??{})].filter(x=>x in good):[k];
      try{accept(names);}catch(e){for(const x of names){reject(x,e.message);delete good[x];}}
    }
  }
  return {display:d,errors};
}

// For a saved scene the projection is checked against its own pose. The
// portability check for an input aspect ratio applies only to preference files.
export function checkResume(pref,src){
  checkStructure(pref);
  for(const [k,v] of Object.entries(pref))group(k,v,src,null);
  const r=pref.resolution,b=r.linearScale??r.rounding?.normalScale;
  for(const [k,u] of Object.entries(r.rounding?.legacyCaps??{}))
    requireValue(inRange(u,.05,1)&&pref[k]?.normalRatio===Math.min(1,u/b),'復元する通常比');
}
function migrate(q,src,o){
  const b=q.base.renderScale,caps={},d=defaults(src);
  d.sampling={stride:q.base.stride,maxVisible:q.base.maxVisible};
  for(const k of transient){
    if(!d[k])continue;
    const {stride,maxVisible,renderScale:u}=q[k];
    d[k]={enabled:q[k+'Enabled'],stride,maxVisible,normalRatio:u==='inherit'?u:Math.min(1,u/b)};
    if(u!=='inherit')caps[k]=u;
  }
  const extra=Object.keys(caps).length?{legacyCaps:caps}:{};
  if(!o){
    d.resolution={mode:'fit',linearScale:b,framing:'input',...(extra.legacyCaps?{rounding:extra}:{})};
    return d;
  }
  const minimumOne=o.mode==='auto',[width,height]=scale(o.base,b,minimumOne);
  d.resolution={mode:'fixed',width,height,framing:o.change?'vertical':'input',
    rounding:{basis:o.base,normalScale:b,minimumOne,...extra}};
  d.shDegree=o.follow===false||o.d!==src.color.active[0]?o.d:'input';
  d.backgroundGray=o.gray;d.shape={g:o.g};
  if(d.timeShape)d.timeShape={h:o.h,p:o.p};
  if(d.timeColor)d.timeColor={degree:o.e,period:o.period};
  return d;
}
export function fromLegacy(s,initialPose,initialTime){
  const display=migrate(s.quality.configured,s.source,s.options);
  return {display,basis:s.options.base,initial:initialPose,initialTime};
}
export function terminal(storage,src,notify=()=>{}){
  const current=storage.getItem(defaultsKey);
  if(current!==null){
    const record=JSON.parse(current);
    if(obj(record)&&!Object.keys(record).length)return {};
    keys(record,['display','transport']);
    const result={};
    if('display' in record){
      try{keys(record.display,persistent);checkStructure(record.display);result.display=record.display;}
      catch(e){notify(e.message);}
    }
    if('transport' in record)result.transport=record.transport;
    return result;
  }
  const text=storage.getItem('phase35-display-defaults-v1');
  if(text!==null){
    const values=JSON.parse(text);
    if(obj(values)&&!Object.keys(values).length)return {};
    keys(values,persistent);
    return {display:values};
  }
  const old=restoreQuality(storage);
  if(!['phase35-continuous-quality-v2','phase35-continuous-quality-v1','gpuViewerUiStateStep29']
    .some(k=>storage.getItem(k)!==null))return {};
  notify('以前の品質設定を使用中');
  return {display:subset(migrate(old,src),persistent)};
}
export function subset(display,names){
  const values={};
  for(const k of persistent)if(names.includes(k)&&display[k]!==undefined)values[k]=structuredClone(display[k]);
  if(values.resolution)for(const k of transient)if(!values[k])forgetCap(values.resolution,k);
  return values;
}

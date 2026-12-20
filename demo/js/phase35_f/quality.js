// Keep the three configured sets distinct from the effective settings of a frame.
const key='phase35-continuous-quality-v2';
const fields=[
  ['base','strideSlider','maxVisibleSlider','renderScaleSlider'],
  ['interaction','interactionStrideInput','interactionMaxVisibleInput','interactionRenderScaleInput'],
  ['playback','playbackStrideInput','playbackMaxVisibleInput','playbackRenderScaleInput']
];
const defaults={stride:8,maxVisible:30000,renderScale:0.5};
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const positive=x=>Number.isSafeInteger(x)&&x>=1&&x<=0xffffffff;

export function qualitySettings(input={},legacy=false){
  if(!object(input))throw Error('品質設定の形式が不正です');
  const result={};
  for(const [name] of fields){
    const base=name==='base';
    const set=Object.hasOwn(input,name)?input[name]:defaults;
    if(!object(set))throw Error(name+' の設定形式が不正です');
    const {stride,renderScale}=set;
    let {maxVisible}=set;
    if(!base&&legacy&&maxVisible===0)maxVisible=1;
    const inherits=x=>!base&&x==='inherit';
    if(!(positive(stride)||inherits(stride))||
       !(positive(maxVisible)||(base?maxVisible===null:inherits(maxVisible)))||
       !(inherits(renderScale)||(Number.isFinite(renderScale)&&renderScale>=(base?0.1:0.05)&&renderScale<=1)))
      throw Error(name+' の間隔・予算は正の整数、倍率は '+(base?'0.1':'0.05')+'〜1 です');
    result[name]={stride,maxVisible,renderScale};
    if(!base){
      const prop=name+'Enabled';
      const enabled=Object.hasOwn(input,prop)?input[prop]:true;
      if(typeof enabled!=='boolean')throw Error(name+' の有効指定が不正です');
      result[prop]=enabled;
      if(maxVisible===1&&(legacy&&set.maxVisible===0||set.legacyBudget===0))result[name].legacyBudget=0;
    }
  }
  return result;
}

export function restoreQuality(storage){
  for(const id of [key,'phase35-continuous-quality-v1','gpuViewerUiStateStep29']){
    const text=storage.getItem(id);
    if(text===null)continue;
    const data=JSON.parse(text);
    if(!object(data))throw Error('設定の形式が不正です');
    if(id!=='gpuViewerUiStateStep29')return qualitySettings(data,id!==key);
    const old={};
    for(const name of ['interaction','playback']){
      old[name]={...defaults};
      for(const k in defaults){
        const prop=name+k[0].toUpperCase()+k.slice(1);
        if(Object.hasOwn(data,prop))old[name][k]=data[prop];
      }
      const enabled='use'+name[0].toUpperCase()+name.slice(1)+'Override';
      if(Object.hasOwn(data,enabled))old[name+'Enabled']=data[enabled];
    }
    return qualitySettings(old,true);
  }
  return qualitySettings();
}

function toggle(ui,id){return id==='maxVisibleSlider'?ui.noBudget:ui[id+'Inherit'];}

export function showQuality(ui,settings){
  for(const [name,...ids] of fields){
    ids.forEach((id,i)=>{
      const field=Object.keys(defaults)[i],value=settings[name][field];
      const inherited=value==='inherit'||value===null;
      const flag=toggle(ui,id);
      if(flag)flag.checked=inherited;
      ui[id].disabled=inherited;
      ui[id].value=String(inherited?defaults[field]:value);
    });
  }
  ui.useInteractionOverrideCheck.checked=settings.interactionEnabled;
  ui.usePlaybackOverrideCheck.checked=settings.playbackEnabled;
}

export function readQuality(ui,previous){
  const next={interactionEnabled:ui.useInteractionOverrideCheck.checked,
    playbackEnabled:ui.usePlaybackOverrideCheck.checked};
  for(const [name,...ids] of fields){
    const set=next[name]={};
    ids.forEach((id,i)=>{
      const flagged=!!toggle(ui,id)?.checked;
      ui[id].disabled=flagged;
      set[Object.keys(defaults)[i]]=flagged?(name==='base'?null:'inherit'):
        ui[id].value.trim()===''?NaN:Number(ui[id].value);
    });
    if(previous?.[name].legacyBudget===0&&set.maxVisible===1)set.legacyBudget=0;
  }
  return qualitySettings(next);
}
export function persistQuality(settings,storage){
  storage.setItem(key,JSON.stringify(settings));
}

// Keep the three configured sets distinct from the effective settings of a frame.
const key='phase35-continuous-quality-v1';
const fields=[
  ['base','strideSlider','maxVisibleSlider','renderScaleSlider'],
  ['interaction','interactionStrideInput','interactionMaxVisibleInput','interactionRenderScaleInput'],
  ['playback','playbackStrideInput','playbackMaxVisibleInput','playbackRenderScaleInput']
];
const defaults={stride:8,maxVisible:30000,renderScale:0.5};
const grid=x=>Math.abs(x*20-Math.round(x*20))<=1e-8;
const object=v=>v!==null && typeof v==='object' && !Array.isArray(v);

export function qualitySettings(input={},legacy=false){
  if(!object(input)) throw Error('品質設定の形式が不正です');
  const result={};
  for(const [name] of fields){
    const base=name==='base';
    let set;
    if(legacy){
      // The old UI stored only overrides.
      set={...defaults};
      if(!base)for(const k of Object.keys(defaults)){
        const prop=name+k[0].toUpperCase()+k.slice(1);
        if(Object.hasOwn(input,prop))set[k]=input[prop];
      }
    }else set=Object.hasOwn(input,name)?input[name]:defaults;
    if(!object(set))throw Error(name+' の設定形式が不正です');
    const {stride,maxVisible,renderScale}=set;
    if(!Number.isSafeInteger(stride)||stride<8||stride%8||stride>(base?256:9992)||
       !Number.isSafeInteger(maxVisible)||maxVisible<(base?1000:0)||maxVisible>30000||(base&&maxVisible%1000)||
       !Number.isFinite(renderScale)||renderScale<(base?0.1:0.05)||renderScale>0.5||(base&&!grid(renderScale)))
      throw Error(name+' の品質が範囲外です（間隔 '+stride+'、上限 '+maxVisible+'、倍率 '+renderScale+'）');
    result[name]={stride,maxVisible,renderScale};
    if(!base){
      const prop=legacy?'use'+name[0].toUpperCase()+name.slice(1)+'Override':name+'Enabled';
      const enabled=Object.hasOwn(input,prop)?input[prop]:true;
      if(typeof enabled!=='boolean')throw Error(name+' の有効指定が不正です');
      result[name+'Enabled']=enabled;
    }
  }
  return result;
}

export function restoreQuality(storage){
  const text=storage.getItem(key);
  if(text!==null)return qualitySettings(JSON.parse(text));
  const legacy=storage.getItem('gpuViewerUiStateStep29');
  return legacy===null?qualitySettings():qualitySettings(JSON.parse(legacy),true);
}

export function showQuality(ui,settings){
  for(const [name,stride,max,scale] of fields){
    ui[stride].min='8';ui[stride].step='8';ui[max].max='30000';ui[scale].max='0.5';
    for(const [id,k] of [[stride,'stride'],[max,'maxVisible'],[scale,'renderScale']]){
      const value=settings[name][k];
      ui[id].value=String(value);
      if(Number(ui[id].value)!==value)throw Error(name+' の設定を表示できません');
    }
  }
  ui.useInteractionOverrideCheck.checked=settings.interactionEnabled;
  ui.usePlaybackOverrideCheck.checked=settings.playbackEnabled;
}

export function readQuality(ui,previous){
  const next={interactionEnabled:ui.useInteractionOverrideCheck.checked,
    playbackEnabled:ui.usePlaybackOverrideCheck.checked};
  for(const [name,stride,max,scale] of fields){
    const value=id=>ui[id].value.trim()===''?NaN:Number(ui[id].value);
    const renderScale=value(scale);
    // Existing saved overrides can have finer precision than the manual step.
    if(!grid(renderScale)&&previous?.[name].renderScale!==renderScale)
      throw Error(name+' の倍率は0.05刻みで指定してください');
    next[name]={stride:value(stride),maxVisible:value(max),renderScale};
  }
  return qualitySettings(next);
}
export function persistQuality(settings,storage){
  storage.setItem(key,JSON.stringify(settings));
}

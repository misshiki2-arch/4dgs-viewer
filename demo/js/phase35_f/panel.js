import {defaults,defaultsKey,persistent,transient,options,pixels,freezeSize,mergeDisplay,subset} from './settings.js';
import {fit,dimensions} from './display.js';

const pages={display:'表示',size:'描画寸法',motion:'一時軽量化',shape:'表現・時間色',
  settings:'観察設定',input:'入力情報',proposal:'変更を確認'};
const groups={size:['resolution'],motion:transient,shape:['shape','timeShape','timeColor']};
const cap=k=>k[0].toUpperCase()+k.slice(1);
const dim=pair=>pair.join('×');
const fields={stride:'Stride',maxVisible:'MaxVisible',normalRatio:'RenderScale'};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const percent=x=>x*100;
export function panel({el,live,set,number,note,area,commit,reset,undo,hideImage,cancelChoice,refresh}){
  let page,returnTo,settingsURL,sizeMode,from,stale=false,changed=false,lock,propose;
  const error=msg=>{el('localError').textContent=msg?'未反映 '+msg:'';};
  function action(fn){
    return ()=>{
      const c=live();
      if(!c?.source||c.lost)return;
      error('');
      try{return fn(c);}catch(e){error(e.message);}
    };
  }
  function close(){
    if(page==='proposal')cancelChoice();
    page=null;el('drawer').hidden=true;returnTo?.focus?.();changed=stale=false;
  }
  function show(id,button){
    if(page==='proposal'&&id!=='proposal')cancelChoice();
    hideImage();page=id;
    if(button)returnTo=el(button);
    el('drawer').hidden=false;el('drawer').scrollTop=0;
    for(const k in pages)el(k+'Panel').hidden=k!==page;
    el('panelTitle').textContent=pages[page];
    el('editButtons').hidden=!groups[page];
    for(const k in groups)el('apply'+cap(k)).hidden=k!==page;
    error('');sync(live(),true);refresh();el('closePanel').focus?.();
  }
  for(const k of ['display','settings','input']){
    const id='show'+cap(k==='input'?'info':k);
    el(id).onclick=action(()=>page===k?close():show(k,id));
  }
  for(const k in groups)el('edit'+cap(k)).onclick=action(()=>show(k));
  el('closePanel').onclick=close;
  el('back').onclick=()=>show('display');
  el('undoInput').onclick=action(undo);
  el('cancelProposal').onclick=close;
  el('acceptProposal').onclick=()=>{
    if(page!=='proposal')return;
    page=null;close();return propose();
  };
  function confirm(text,fn){
    show('proposal');el('proposal').textContent=text;propose=fn;
  }
  function summary(d,B){
    const line=(key,name)=>name+dim(pixels(d,B,key==='both'?{interaction:true,playback:true}:{[key]:true}));
    return [line('','通常 '),line('interaction','操作 '),...(d.playback?[line('playback','再生 '),line('both','同時 ')]:[])].join(' ／ ');
  }
  function describe(c,d){
    const r=d.resolution;
    if(r.mode==='fit'&&!area())return '領域の確定待ち';
    const o=options(c.source,c.pose.lens,d,c.graph,area(),c.options.timing);
    return (r.mode==='fit'?'自動 '+percent(r.linearScale)+'%':'固定')+
      (o.change?'・縦画角維持 ':'・提供比 ')+summary(d,o.base)+(r.rounding?.legacyCaps?'（旧丸め保持）':'');
  }
  function fill(c,d){
    sizeMode=d.resolution.mode;
    from=structuredClone(d);changed=stale=false;
    const n=pixels(d,c.options.base);
    lock=n;
    set('viewW',n[0]);set('viewH',n[1]);set('viewSize','custom');el('viewLock').checked=true;
    for(const k of transient){
      if(!d[k])continue;
      el('use'+cap(k)+'Override').checked=d[k].enabled;
      for(const [field,suffix] of Object.entries(fields)){
        const id=k+suffix,value=d[k][field],inherit=value==='inherit';
        el(id+'Inherit').checked=el(id).disabled=inherit;
        set(id,inherit?field==='normalRatio'?100:d.sampling[field]??30000:field==='normalRatio'?percent(value):value);
      }
    }
    const fitSpec=sizeMode==='fit'?d.resolution:c.auto??defaults(c.source).resolution;
    set('fitPercent',percent(fitSpec.linearScale));el('wide').checked=fitSpec.framing==='screen';
    for(const [k,v] of Object.entries({...d.shape,...d.timeShape,period:d.timeColor?.period??33})){
      set(k,v);set(k+'Bar',v);
    }
    set('temporal',d.timeColor?.degree??0);
    el('timeShape').hidden=!d.timeShape;el('timeColor').hidden=!d.timeColor;
    el('shapeDefaults').textContent='入力値　大きさ1'+(d.timeShape?'・時間幅1・補正0':'')+
      (d.timeColor?'・時間色'+c.source.temporal+'・周期'+c.source.color.period:'');
    el('playbackGroup').hidden=el('playbackKeepRow').hidden=!d.playback;
    preview(c);
  }
  function sync(c,force=false){
    if(!c?.prefs)return;
    const d=c.prefs,r=d.resolution;
    for(const k of ['stride','maxVisible'])set(k,d.sampling[k]??30000);
    el('noBudget').checked=el('maxVisible').disabled=d.sampling.maxVisible===null;
    set('gray',d.backgroundGray);set('grayBar',d.backgroundGray);
    set('degree',d.shDegree);
    const [D,E]=c.source.color.active;
    for(const [id,v] of [['degree',D],['temporal',E]])for(const opt of el(id).options??[])opt.hidden=Number(opt.value)>v;
    el('degreeRow').hidden=!D||c.options.off;
    el('colorInfo').textContent=c.options.off?'旧基底色指定のため次数は無効です':D?'使用上限 SH'+D:'このデータはSH0のみ';
    el('autoScale').hidden=r.mode!=='fit';
    if(r.mode==='fit')for(const k of ['renderScale','scaleBar'])set(k,percent(r.linearScale));
    el('undoInput').hidden=!Object.keys(c.source.adjustments??{}).length;
    el('normalSize').textContent=describe(c,d);
    if(!force&&groups[page]&&changed){
      if(groups[page].some(k=>!same(from[k],d[k]))){
        stale=true;error('この組が更新されました。変更を戻して編集し直してください');
      }
    }else fill(c,d);
  }
  function apply(c,patch){
    const {errors,display}=mergeDisplay(c,c.prefs,patch,area(),true);
    if(errors.length)throw Error(errors.join('\n'));
    changed=false;commit(c,display,Object.keys(patch));error('');
  }
  function motion(c){
    const result={};
    for(const k of transient){
      if(!c.prefs[k])continue;
      const v=result[k]={enabled:el('use'+cap(k)+'Override').checked};
      for(const [field,suffix] of Object.entries(fields)){
        const id=k+suffix;
        if(el(id+'Inherit').checked){v[field]='inherit';continue;}
        const x=number(id),prior=from[k][field];
        v[field]=field!=='normalRatio'?x:percent(prior)===x?prior:x/100;
      }
    }
    return result;
  }
  function size(c){
    const r=c.prefs.resolution;
    if(sizeMode==='fit'){
      const old=r.mode==='fit'?r:c.auto;
      const n=number('fitPercent'),framing=el('wide').checked?'screen':'input';
      if(old&&percent(old.linearScale)===n&&old.framing===framing)return {resolution:old};
      return {resolution:{mode:'fit',linearScale:n/100,framing}};
    }
    const [width,height]=dimensions(number('viewW'),number('viewH'));
    const keep=el('viewLock').checked,current=freezeSize(c.prefs,c.options.base);
    if(keep&&sizeMode!=='fresh'&&width===current.width&&height===current.height)return {resolution:current};
    const framing=keep&&(el('viewSize').value==='input'||r.framing==='input')?'input':'vertical';
    return {resolution:{mode:'fixed',width,height,framing}};
  }
  function shape(c){
    return {shape:{g:number('g')},...(c.prefs.timeShape?{timeShape:{h:number('h'),p:number('p')}}:{}),
      ...(c.prefs.timeColor?{timeColor:{degree:number('temporal'),period:number('period')}}:{})};
  }
  function preview(c){
    el('fixedEdit').hidden=sizeMode==='fit';el('autoEdit').hidden=sizeMode!=='fit';
    for(const k of ['autoSize','fixedSize'])el(k).setAttribute('aria-pressed',String((k==='autoSize')===(sizeMode==='fit')));
    if(!groups[page]||stale)return;
    try{
      const patch={motion,size,shape}[page](c);
      const {display,errors}=mergeDisplay(c,c.prefs,patch,area(),true);
      if(errors.length)throw Error(errors.join('\n'));
      error('');
      const plan=(changed?'編集中　':'適用中　')+describe(c,c.prefs)+(changed?'\n→ '+describe(c,display):'');
      el('sizePlan').textContent=el('bothPlan').textContent=plan;
      for(const k of transient)if(display[k])el(k+'Plan').textContent=dim(pixels(display,c.options.base,{[k]:true}));
      el('panelTitle').textContent=pages[page]+(changed?'（編集中）':'');
    }catch(e){error(e.message);}
  }
  function edit(c){changed=true;preview(c);}
  for(const [k,fn] of Object.entries({motion,size,shape})){
    el('apply'+cap(k)).onclick=action(c=>{
      if(stale)throw Error('変更を戻して再編集してください');
      apply(c,fn(c));show('display');
    });
  }
  el('undoEdit').onclick=action(c=>sync(c,true));
  el('resetGroup').onclick=action(c=>{
    const keys=groups[page].filter(k=>k in c.prefs);
    apply(c,Object.fromEntries(keys.map(k=>[k,'reset'])));
  });
  for(const k of transient){
    el('use'+cap(k)+'Override').onchange=action(edit);
    for(const suffix of Object.values(fields)){
      const id=k+suffix;
      el(id+'Inherit').onchange=action(c=>{el(id).disabled=el(id+'Inherit').checked;edit(c);});
      el(id).onchange=el(id).oninput=action(edit);
    }
  }
  for(const k of ['g','h','p','period']){
    el(k+'Bar').oninput=action(c=>{set(k,number(k+'Bar'));edit(c);});
    el(k).oninput=action(c=>{set(k+'Bar',number(k));edit(c);});
  }
  for(const k of ['temporal','wide','fitPercent','viewLock'])el(k).onchange=action(edit);
  for(const [id,mode] of [['fixedSize','fixed'],['autoSize','fit'],['freshSize','fresh']])
    el(id).onclick=action(c=>{sizeMode=mode;edit(c);});
  el('fitPercent').oninput=action(edit);
  el('viewSize').onchange=action(c=>{
    const mode=el('viewSize').value;
    if(mode==='custom')return;
    const l=c.pose.lens;
    lock=mode==='input'?[l.width,l.height]:pixels(c.prefs,c.options.base);
    const [w,h]=mode==='input'?lock:fit(lock,[+mode,+mode]);
    set('viewW',w);set('viewH',h);el('viewLock').checked=true;edit(c);
  });
  for(const axis of ['W','H'])el('view'+axis).oninput=action(c=>{
    const w=axis==='W',n=number('view'+axis);set('viewSize','custom');
    if(el('viewLock').checked)set(w?'viewH':'viewW',Math.max(1,Math.round(n*lock[w?1:0]/lock[w?0:1])));
    edit(c);
  });
  for(const k of ['stride','maxVisible','noBudget'])el(k).onchange=action(c=>{
    const v={...c.prefs.sampling};
    if(k==='stride')v.stride=number(k);
    else v.maxVisible=el('noBudget').checked?null:number('maxVisible');
    apply(c,{sampling:v});
  });
  // The adopted camera can arrive before its last input window.
  const readyStride=el('stride').onchange;
  el('stride').onchange=()=>{
    const c=live();
    if(!c||c.source)return readyStride();
    const n=Number(el('stride').value);
    if(Number.isSafeInteger(n)&&n>0&&n<=0xffffffff)c.earlyStride=n;
  };
  el('degree').onchange=action(c=>apply(c,{shDegree:el('degree').value==='input'?'input':number('degree')}));
  el('gray').onchange=action(c=>apply(c,{backgroundGray:number('gray')}));
  el('grayBar').oninput=()=>set('gray',number('grayBar'));el('grayBar').onchange=()=>el('gray').onchange();
  for(const [k,n] of [['black',0],['middle',128],['white',255]])el(k).onclick=action(c=>apply(c,{backgroundGray:n}));
  el('fullMode').onclick=action(c=>apply(c,{sampling:{stride:1,maxVisible:null}}));
  function scale(c,b){
    const r=c.prefs.resolution;
    if(r.mode!=='fit'||percent(r.linearScale)===b)return;
    const resolution={mode:'fit',linearScale:b/100,framing:r.framing};
    if(r.rounding&&b>=10&&b<=100){
      const next={...c.prefs,resolution};
      confirm('通常割合と丸めの変更案\n'+describe(c,c.prefs)+'\n→ '+describe(c,next),()=>apply(c,{resolution}));
    }else apply(c,{resolution});
  }
  el('scaleBar').oninput=()=>set('renderScale',number('scaleBar'));
  el('scaleBar').onchange=el('renderScale').onchange=action(c=>scale(c,number('renderScale')));
  for(const [id,b] of [['quarter',25],['half',50],['threeQuarter',75],['nativeSize',100]])
    el(id).onclick=action(c=>scale(c,b));
  el('lightMode').onclick=action(c=>{
    const fn=()=>apply(c,{sampling:'reset',resolution:'reset'});
    if(c.prefs.resolution.mode==='fixed')confirm('固定を解除し、提供比の自動50%・8個に1個、上限30,000へ戻します。',fn);
    else fn();
  });
  el('resetAll').onclick=action(c=>reset(c,true));
  function clear(){
    if(settingsURL)URL.revokeObjectURL(settingsURL);
    settingsURL=null;el('settingLink').replaceChildren();
  }
  el('exportSettings').onclick=action(c=>{
    clear();
    const blob=new Blob([JSON.stringify({kind:'viewer-settings',version:2,display:c.prefs,transport:c.transport},null,2)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=settingsURL=URL.createObjectURL(blob);a.download='viewer-settings.json';a.textContent=a.download;
    el('settingLink').append(a);a.click();
    note('受理済みの観察条件を書き出しました'+(c.last!==c.display?.request.id?'（画面へ反映待ち）':''));
  });
  function store(data){
    try{localStorage.setItem(defaultsKey,JSON.stringify(data));note('端末の既定を更新しました');}
    catch(e){note('端末に保存できません '+e.message);}
  }
  el('remember').onclick=action(c=>{
    const selected=subset(c.prefs,persistent.filter(k=>el(k+'Keep').checked));
    const transport=Object.fromEntries(Object.entries(c.transport).filter(([k])=>el(k+'Keep').checked));
    const record={};
    if(Object.keys(selected).length)record.display=selected;
    if(Object.keys(transport).length)record.transport=transport;
    if(!Object.keys(record).length)throw Error('保持する組を選択してください');
    const next=record.display?mergeDisplay(c,defaults(c.source),selected,area()).display:defaults(c.source);
    confirm('選択した組のみ保持。単独指定には旧上限を移しません。\n'+describe(c,c.prefs)+'\n→ '+describe(c,next)+
      (c.source.shape==='static'?'':'\n再生速度 '+(transport.rate??1)+'×')+
      '　表示上限 '+(typeof transport.maxFps==='number'?transport.maxFps+'fps':'自動'),()=>store(record));
  });
  el('forget').onclick=()=>store({});
  return {sync,close,confirm,describe,clear,error,
    escape(){
      if(page&&(changed||el('localError').textContent)){error('');sync(live(),true);return true;}
      if(page){close();return true;}
      return false;
    }};
}

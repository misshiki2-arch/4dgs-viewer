import {ensureQualityOverrideControls} from '../viewer_quality_controls.js';
import {qualitySettings,showQuality,readQuality,restoreQuality,persistQuality} from './quality.js';
import {selection,restoredSettings} from './selection.js';
import {adopted} from './input.js';
import {centered,move,snapshot} from './camera.js';
import {timeline,scheduler} from './operations.js';
import {loadScene} from './loader.js';
import {saveDisplayed} from './save.js';

export function mount({open=loadScene}={}){
  const el=id=>document.getElementById(id);
  const ui={info:el('info'),strideSlider:el('stride'),maxVisibleSlider:el('maxVisible'),renderScaleSlider:el('renderScale')};
  const panel=el('continuousPanel'),status=el('continuousStatus'),save=el('continuousSave');
  const listeners=new AbortController();
  const buttons=[];
  const links=el('saveLinks');
  let choice=0,closing,failed=false,storageNotice='';
  ensureQualityOverrideControls(ui);
  const button=(text,handler)=>{
    const b=document.createElement('button');b.textContent=text;b.onclick=handler;panel.append(b);buttons.push(b);return b;
  };
  const note=message=>{ui.info.textContent=String(message);};
  button('通常品質に戻す',()=>applyQuality(qualitySettings()));
  const area=el('wrap'),first=el('glCanvas'),second=document.createElement('canvas');
  const input=document.createElement('div');
  const canvases=[first,second];area.append(second,input);
  for(const c of [...canvases,input])Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
  for(const c of canvases){c.width=1280;c.height=720;c.style.pointerEvents='none';}
  Object.assign(input.style,{zIndex:'3',touchAction:'none',cursor:'grab'});
  save.textContent='表示中の原寸と状態を保存';
  const adoptedScene=el('adoptedScene');
  adoptedScene.onclick=()=>{
    if(!configured)return note('品質を指定するか通常品質に戻してください');
    return replace(adopted);
  };
  const picker=el('file');picker.multiple=true;picker.accept='.splat4d,.json';
  picker.parentElement.title='別場面は SPL4 と runtime.json を一緒に選択。保存状態JSONも追加できます';
  let previousScene=null,current=null,serial=0,retiring=Promise.resolve(),saving=false,saveId=0,closed=false;
  let configured,drag=null,wheel=null,editing=false;
  const urls=[];
  function clearLinks(){
    for(const url of urls)URL.revokeObjectURL(url);
    urls.length=0;links.replaceChildren();
  }
  function deliver(name,blob){
    const link=document.createElement('a');link.href=URL.createObjectURL(blob);
    urls.push(link.href);link.download=name;link.textContent=name;link.style.display='block';
    links.append(link);link.click();
  }
  function refresh(){
    const c=current,d=c?.display;
    save.disabled=saving||!d||!!c?.lost;
    el('play').textContent=c?.clock.playing&&!c.lost?'停止':'再生';
    for(const key of ['stride','maxVisible','renderScale'])el(key+'Val').textContent=el(key).value;
    el('timeVal').textContent=Number(el('time').value).toFixed(2);
    const condition=[c?.source.partial?'部分表示 '+c.source.rows+'/'+c.source.N+' '+(c.source.failure||''):'',
      c?.source.invalidSelected?'無効候補 '+c.source.invalidSelected:''].filter(Boolean).join(' ');
    const r=d?.request.state.render;
    const quality=d?.request.state.quality.effectiveConfig;
    status.textContent=[storageNotice,condition,closed?'終了':
      failed?'開始できません。保存不可。設定・入力・WebGPU対応環境を確認して開き直してください':
      c?.lost?'GPU停止・保存不可。場面を開き直してください（'+c.lost+'）':!c?(previousScene?'読込み中 / 前の場面 '+previousScene+' は保存対象外':'読込み中'):!d?'描画中':
      '提示 '+d.request.state.selected.toFixed(2)+' 秒 / 世代 '+d.out.write+
      ' / '+(c.last!==d.request.id?'反映待ち':d.confirmed?'確定':'途中')+
      ' / 原寸 '+r.width+'×'+r.height+' / stride '+r.stride+' 上限 '+r.maxVisible+' scale '+r.renderScale+
      (quality.qualityOverrideActive?' / '+quality.qualityOverrideReason:''),saving?'保存中':''].filter(Boolean).join(' ');
  }
  function clearEdit(){
    if(drag&&input.hasPointerCapture?.(drag.id))input.releasePointerCapture(drag.id);
    clearTimeout(wheel);wheel=null;editing=false;drag=null;
  }
  function issue(reason,barrier=false,at=performance.now()){
    const c=current;if(!c||c.lost)return;
    const time=Math.round(c.clock.value(at)*100)/100;
    el('time').value=String(time);
    const moving=!!(drag||wheel);
    const restored=reason==='initial'?c.restored:null;
    const state=snapshot(c.source,c.pose,time,configured,ui,
      restored?.interactionActive??moving,restored?.playbackActive??c.clock.playing);
    c.last=c.ops.offer(state,reason,moving||editing||c.clock.playing||!!restored?.qualityOverrideActive,barrier);
    refresh();
  }
  function applyQuality(settings){
    const initial=!configured;
    showQuality(ui,settings);
    configured=settings;
    try{persistQuality(settings,localStorage);storageNotice='';}
    catch{storageNotice='設定はこの画面だけに適用（未保存）';}
    if(current&&!current.lost){
      current.touched=true;issue('quality',true);
    }else if(initial&&!loading)replace(adopted);
    refresh();
  }
  function qualityChange(){
    try{applyQuality(readQuality(ui,configured));}
    catch(e){note(e);if(configured)showQuality(ui,configured);refresh();}
  }
  for(const control of Object.values(ui))if(['number','range','checkbox'].includes(control?.type))
    control.addEventListener('change',qualityChange,{signal:listeners.signal});

  function cancel(){
    const c=current;if(!c||c.lost)return;
    clearEdit();c.touched=true;c.pose=c.committed.pose;c.clock.select(c.committed.time);issue('cancel',true);
  }
  button('操作取消',cancel);
  el('resetCam').onclick=()=>{
    if(!current||current.lost)return;
    clearEdit();current.touched=true;current.clock.stop(performance.now());current.pose=current.initial;issue('reset',true);
  };
  el('renderBtn').onclick=()=>issue('redraw',true);
  el('play').onclick=()=>{
    const c=current;if(!c||c.lost)return;
    const now=performance.now();c.touched=true;
    if(c.clock.playing){clearEdit();c.clock.stop(now);issue('stop',true,now);}
    else{c.clock.play(now);issue('play',true,now);}
  };
  function seek(final){
    const c=current;if(!c||c.lost)return;
    const start=!editing;c.touched=true;editing=!final;
    c.clock.select(Number(el('time').value));issue(final?'seek':'scrub',start||final);
  }
  el('time').oninput=()=>seek(false);el('time').onchange=()=>seek(true);
  el('time').onblur=()=>{if(editing)cancel();};
  input.oncontextmenu=e=>e.preventDefault();
  input.onpointerdown=e=>{
    if(!current||current.lost||drag)return;
    current.touched=true;input.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,kind:e.button===0&&!e.ctrlKey?'orbit':'pan'};
  };
  input.onpointermove=e=>{
    if(!current||!drag||e.pointerId!==drag.id)return;
    const next=move(current.pose,drag.kind,e.clientX-drag.x,e.clientY-drag.y,input.clientHeight);
    drag.x=e.clientX;drag.y=e.clientY;
    if(next!==current.pose){current.pose=next;issue('move');}
  };
  input.onpointerup=e=>{
    if(drag?.id===e.pointerId){drag=null;issue('move-end',!current.clock.playing);}
  };
  input.onpointercancel=()=>{if(drag)cancel();};
  input.addEventListener('wheel',e=>{
    if(!current||current.lost)return;
    e.preventDefault();current.touched=true;
    current.pose=move(current.pose,'zoom',0,e.deltaY,input.clientHeight);
    clearTimeout(wheel);
    wheel=setTimeout(()=>{wheel=null;if(current)issue('wheel-end',!current.clock.playing);},150);
    issue('wheel');
  },{passive:false,signal:listeners.signal});
  const keydown=e=>{if(e.key==='Escape')cancel();};
  window.addEventListener('keydown',keydown);
  let saveTask;
  save.onclick=async()=>{
    const c=current;if(saving||!c?.display||c.lost)return;
    clearLinks();saving=true;refresh();
    try{
      const parts=await (saveTask=saveDisplayed(c.display,c.graph,++saveId,deliver));
      const result=parts.map(x=>x.error?x.kind+' '+x.error:x.name).join(' / ');
      if(current===c&&!c.lost)note(result);
      else if(parts.some(p=>p.error))links.append('場面 '+c.source.scene+' の保存 '+result);
    }catch(e){note(e);}finally{saving=false;refresh();}
  };

  let loading=null;
  function retire(){
    clearEdit();
    const old=loading;
    if(current?.display)previousScene=current.source.scene;
    loading=null;current?.ops.close();current=null;
    if(old)retiring=old.close();
    refresh();return retiring;
  }
  async function replace({population,camera,restore}){
    if(closed)return;
    choice++;failed=false;
    const scene=++serial;
    await retire();if(closed||scene!==serial)return;
    let fault;
    function onError(e){
      fault=e;
      if(scene!==serial)return;
      if(current){clearEdit();current.lost=String(e);current.ops.close();}
      note(e);refresh();
    }
    try{
      note('別場面は SPL4 ＋ runtime.json を選択。保存状態JSONも追加できます。上書き上限 0 は発動時に 1 として扱います');
      if(open===loadScene&&!navigator.gpu)throw Error('WebGPUが利用できません。WebGPU対応環境で開いてください');
      const handle=loading=open({source:population,camera,canvases,scene,onError});
      const {graph,reference,time,source}=await handle.ready;
      if(closed||scene!==serial)return;
      if(fault)throw fault;
      const pose=restore?.pose||reference,selected=restore?.selected??time;
      if(restore){
        const settings=restoredSettings(restore,source,reference);
        showQuality(ui,settings);configured=settings;
      }
      const clock=timeline(selected);
      const c=current={pose,initial:reference,clock,source,graph,restored:restore?.quality.effectiveConfig,committed:{pose,time:selected},touched:!!restore};
      c.ops=scheduler({
        error:onError,
        draw:request=>graph.draw(request,c.touched||c.pose.target?null:depth=>{
          if(current!==c||c.touched||!depth||c.lost)return;
          c.pose=c.initial=centered(c.pose,depth);
          c.committed={pose:c.pose,time:selected};
        }),
        publish(out,request,confirmed){
          if(current!==c)return;
          graph.publish(out);c.display={out,request,confirmed};
          if(confirmed)c.committed={pose:c.touched?request.state.pose:c.pose,time:request.state.selected};
          refresh();
        }
      });
      issue('initial',true);
    }catch(e){
      if(scene!==serial)return;
      failed=true;await retire();if(scene===serial)note(e);
    }
  }
  picker.onchange=async()=>{
    const ticket=++choice,files=Array.from(picker.files);
    picker.value='';
    const active=()=>!closed&&ticket===choice;
    try{
      if(!files.length)return;
      const next=await selection(files,active);
      if(!active())return;
      if(!configured&&!next.restore)throw Error('品質を設定するか通常品質に戻してください');
      await replace(next);
    }catch(e){if(active())note(e);}
  };
  let raf;
  function tick(){
    if(current?.clock.playing&&!current.lost&&current.clock.value(performance.now())!==Number(el('time').value))issue('playback');
    if(!closed)raf=requestAnimationFrame(tick);
  }
  function close(){
    if(closing)return closing;
    closed=true;serial++;choice++;cancelAnimationFrame(raf);
    window.removeEventListener('keydown',keydown);
    window.removeEventListener('pagehide',close);
    listeners.abort();
    el('controls').disabled=true;
    for(const b of [...buttons,adoptedScene,save,el('resetCam'),el('renderBtn'),el('play')])b.onclick=null;
    picker.onchange=el('time').oninput=el('time').onchange=el('time').onblur=null;
    input.onpointerdown=input.onpointermove=input.onpointerup=input.onpointercancel=input.oncontextmenu=null;
    closing=Promise.allSettled([retire(),saveTask]).then(results=>{
      clearLinks();
      const error=results.find(r=>r.status==='rejected');
      if(error)throw error.reason;
    });
    return closing;
  }
  window.addEventListener('pagehide',close,{once:true});
  window.addEventListener('pageshow',event=>{
    if(closed&&event.persisted)note('終了した画面です。再読込みしてください。');
  });
  showQuality(ui,qualitySettings());
  refresh();tick();
  let ready;
  try{
    const settings=restoreQuality(localStorage);
    showQuality(ui,settings);configured=settings;ready=replace(adopted);
  }catch(e){
    failed=true;refresh();note(String(e)+' / 設定を変更するか、通常品質に戻してください');
  }
  return {close,ready,replace,get session(){return current;}};
}

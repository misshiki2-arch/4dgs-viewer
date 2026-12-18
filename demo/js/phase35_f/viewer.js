import {ensureQualityOverrideControls} from '../viewer_ui_controls.js';
import {storeDefaultQuality,readQuality,restoreQuality,persistQuality} from '../phase35_scene.js';
import {adopted} from './input.js';
import {centered,move,snapshot} from './camera.js';
import {timeline,scheduler} from './operations.js';
import {loadScene} from './loader.js';
import {saveDisplayed} from './save.js';

export function mount({observe,timing=false,detail=false,open=loadScene}={}){
  const el=id=>document.getElementById(id);
  const ui={info:el('info'),strideSlider:el('stride'),maxVisibleSlider:el('maxVisible'),renderScaleSlider:el('renderScale')};
  const panel=el('continuousPanel'),status=el('continuousStatus'),save=el('continuousSave');
  panel.hidden=false;ui.info.textContent='';
  for(const id of ['splatScale','sigmaScale','prefilterVar','bgGray','useSH','useRot4d',
    'useNativeRot4d','useNativeMarginal','forceSh3d','timeDuration','continuousRun','continuousWork'])
    el(id).parentElement.style.display='none';
  ensureQualityOverrideControls(ui);
  const button=(text,handler)=>{
    const b=document.createElement('button');b.textContent=text;b.onclick=handler;panel.append(b);return b;
  };
  const note=message=>{ui.info.textContent=String(message);};
  const resetQuality=button('通常品質に戻す',()=>{
    storeDefaultQuality(localStorage);restoreQuality(ui,localStorage);configured=readQuality(ui);
    if(current)qualityChange();else replace(adopted);
  });
  const exact=new URL(location.href);
  exact.searchParams.set('adoptedProfile','adopted-b-manual-full');exact.hash='';
  el('continuousExact').href=exact.href;
  const area=el('wrap'),first=el('glCanvas'),second=document.createElement('canvas');
  const input=document.createElement('div'),links=document.createElement('div');
  const canvases=[first,second];area.append(second,input);panel.append(links);
  for(const c of [...canvases,input])Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
  for(const c of canvases){c.width=1280;c.height=720;c.style.pointerEvents='none';}
  Object.assign(input.style,{zIndex:'3',touchAction:'none',cursor:'grab'});
  save.textContent='表示中の原寸と状態を保存';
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
    el('play').textContent=c?.clock.playing?'停止':'再生';
    for(const key of ['stride','maxVisible','renderScale'])el(key+'Val').textContent=el(key).value;
    el('timeVal').textContent=Number(el('time').value).toFixed(2);
    const condition=c?.source.partial?'部分表示 '+c.source.rows+'/'+c.source.N:
      c?.source.invalidSelected?'無効候補 '+c.source.invalidSelected:'';
    const r=d?.request.state.render;
    status.textContent=[condition,c?.lost?'GPU停止':!c?(previousScene?'読込み中 / 前の場面 '+previousScene+' は保存対象外':'読込み中'):!d?'描画中':
      '提示 '+d.request.state.selected.toFixed(2)+' 秒 / 世代 '+d.out.write+
      ' / '+(c.last!==d.request.id?'反映待ち':d.confirmed?'確定':'途中')+
      ' / stride '+r.stride+' 上限 '+r.maxVisible+' scale '+r.renderScale,saving?'保存中':''].filter(Boolean).join(' ');
  }
  function clearEdit(){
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
    c.obs?.record('sample',{reason,at,editing,moving,playing:c.clock.playing,hidden:document.hidden,time});
    c.last=c.ops.offer(state,reason,moving||editing||c.clock.playing||!!restored?.qualityOverrideActive,barrier,at);
    refresh();
  }
  function qualityChange(){
    try{
      for(const input of Object.values(ui))if(input?.type==='number'&&!input.validity.valid)throw Error('品質設定が範囲外です');
      configured=persistQuality(ui,localStorage);
      if(current){current.touched=true;issue('quality',true);}
    }catch(e){note(e);restoreQuality(ui,localStorage);refresh();}
  }
  for(const control of Object.values(ui))if(['number','range','checkbox'].includes(control?.type))
    control.addEventListener('change',qualityChange);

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
    else{c.clock.play(now);c.obs?.record('clock-start',{now,selected:c.clock.value(now),rate:2});issue('play',true,now);}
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
    if(!current)return;
    e.preventDefault();current.touched=true;
    current.pose=move(current.pose,'zoom',0,e.deltaY,input.clientHeight);
    clearTimeout(wheel);
    wheel=setTimeout(()=>{wheel=null;if(current)issue('wheel-end',!current.clock.playing);},150);
    issue('wheel');
  },{passive:false});
  const keydown=e=>{if(e.key==='Escape')cancel();};
  window.addEventListener('keydown',keydown);
  let saveTask;
  save.onclick=async()=>{
    const c=current;if(saving||!c?.display||c.lost)return;
    clearLinks();saving=true;refresh();
    try{
      const parts=await (saveTask=saveDisplayed(c.display,c.graph,++saveId,deliver,c.obs));
      note(parts.map(x=>x.name||x.error).join(' / '));
    }catch(e){note(e);}finally{saving=false;refresh();}
  };

  let loading=null;
  const observations=[];
  function screenState(){
    return {scene:serial,id:current?.display?.request.id,slot:current?.display?.out.slot,
      active:current?.ops.busy,at:performance.now(),dpr:devicePixelRatio,rect:first.getBoundingClientRect().toJSON()};
  }
  function retire(){
    clearEdit();
    const old=loading;
    if(current?.display)previousScene=current.source.scene;
    loading=null;current?.ops.close();current=null;
    if(old)retiring=old.close();
    refresh();return retiring;
  }
  async function replace({population,camera,restore}){
    const scene=++serial;
    await retire();if(closed||scene!==serial)return;
    const obs=observe?.({scene,timing,detail});
    if(obs)observations.push(obs);
    let fault;
    function onError(e){
      fault=e;
      if(scene!==serial)return;
      if(current){clearEdit();current.lost=true;current.ops.close();}
      note(e);refresh();
      obs?.screen({reason:'error',message:String(e)});
    }
    try{
      note('SPL4 ＋ runtime.json で別場面を開けます。上書き上限 0 は発動時に 1 として扱います');
      const handle=loading=open({source:population,camera,canvases,scene,observer:obs,onError});
      const {graph,reference,time,source}=await handle.ready;
      if(closed||scene!==serial)return;
      if(fault)throw fault;
      const pose=restore?.pose||reference,selected=restore?.selected??time;
      if(restore&&(restore.source.name!==source.name||restore.source.N!==source.N||
        restore.source.version!==source.version||restore.source.camera!==source.camera||
        restore.source.modified!==source.modified||restore.source.rows!==source.rows||
        restore.source.stride!==source.stride||restore.source.partial!==source.partial))throw Error('復元元の場面が一致しません');
      if(restore){
        if(!Number.isFinite(selected)||selected<0||selected>33||
          ![pose.position,pose.forward,pose.axis,pose.screenUp,pose.target??[0,0,0]].every(v=>
            v.length===3&&v.every(Number.isFinite))||pose.view.length!==4||!pose.view.every(r=>r.length===4&&r.every(Number.isFinite))||
          !Object.keys(reference.lens).every(k=>pose.lens[k]===reference.lens[k]))throw Error('保存姿勢・時刻が不正です');
        restoreQuality(ui,{getItem:()=>JSON.stringify(restore.quality.configured)});
        configured=readQuality(ui);
        obs?.record('restore',{pose,selected,configured});
      }
      const clock=timeline(selected);
      const c=current={pose,initial:reference,clock,source,graph,obs,restored:restore?.quality.effectiveConfig,committed:{pose,time:selected},touched:!!restore};
      c.ops=scheduler({
        record:obs?.record,error:onError,
        draw:request=>graph.draw(request,c.touched||c.pose.target?null:depth=>{
          obs?.record('focus',{depth,applied:!!depth&&current===c&&!c.touched});
          if(current!==c||c.touched||!depth||c.lost)return;
          c.pose=c.initial=centered(c.pose,depth);
          c.committed={pose:c.pose,time:selected};
        }),
        publish(out,request,confirmed){
          if(current!==c)return;
          graph.publish(out);c.display={out,request,confirmed};
          if(confirmed)c.committed={pose:c.touched?request.state.pose:c.pose,time:request.state.selected};
          if(confirmed&&obs)obs.screen({reason:request.reason,id:request.id,slot:out.slot,at:performance.now()});
          refresh();
        }
      });
      issue('initial',true);
    }catch(e){
      if(scene!==serial)return;
      obs?.record('load-error',{message:String(e)});await retire();if(scene===serial)note(e);
    }
  }
  picker.onchange=async()=>{
    try{
      const files=Array.from(picker.files),population=files.find(f=>f.name.endsWith('.splat4d'));
      let camera,restore;
      for(const f of files.filter(f=>f.name.endsWith('.json'))){
        const data=JSON.parse(await f.text());
        if(data.schema==='phase35-f-save-v1')restore=data.state;
        else if(data.camera)camera=f;
      }
      if(!population&&!camera&&restore)await replace({...adopted,restore});
      else if(population&&camera)await replace({population,camera,restore});
      else throw Error('SPL4 と runtime.json を一緒に選択してください');
    }catch(e){note(e);}
  };
  let raf;
  function tick(){
    if(current?.clock.playing&&!current.lost&&current.clock.value(performance.now())!==Number(el('time').value))issue('playback');
    if(!closed)raf=requestAnimationFrame(tick);
  }
  async function close(){
    closed=true;serial++;cancelAnimationFrame(raf);window.removeEventListener('keydown',keydown);
    await retire();await saveTask;clearLinks();
  }
  window.addEventListener('pagehide',close,{once:true});
  if(observe)globalThis.phase35Observation={
    drain:()=>Promise.all(observations.map(o=>o.drain())),snapshot:screenState,
    close
  };
  refresh();tick();
  let ready;
  try{restoreQuality(ui,localStorage);configured=readQuality(ui);ready=replace(adopted);}
  catch(e){note(String(e)+' / '+localStorage.getItem('phase35-continuous-quality-v1')+' / 通常品質に戻せます');resetQuality.disabled=false;}
  return {close,ready,replace,get session(){return current;}};
}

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
  const exiting=new AbortController();
  const buttons=[];
  const links=el('saveLinks');
  let choice=0,closing,failed=false,aborted=false,storageNotice='',draft='',intent=0;
  ensureQualityOverrideControls(ui);
  const button=(text,handler)=>{
    const b=document.createElement('button');b.textContent=text;b.onclick=handler;panel.append(b);buttons.push(b);return b;
  };
  const note=message=>{ui.info.textContent=String(message);};
  button('全設定を初期化',()=>applyQuality(qualitySettings()));
  const area=el('wrap'),first=el('glCanvas'),second=document.createElement('canvas');
  const input=document.createElement('div');
  const canvases=[first,second];area.append(second,input);
  for(const c of [...canvases,input])Object.assign(c.style,{position:'absolute',inset:'0',margin:'auto',width:'min(100vw, 177.7777778vh)',height:'min(100vh, 56.25vw)'});
  for(const c of canvases){c.width=1280;c.height=720;c.style.pointerEvents='none';}
  Object.assign(input.style,{zIndex:'3',touchAction:'none',cursor:'grab'});
  save.textContent='表示中の原寸と状態を保存';
  const fullButton=el('fullMode'),lightButton=el('lightMode'),native=el('nativeSize'),abort=el('abortRead');
  const adoptedScene=el('adoptedScene');
  adoptedScene.onclick=()=>replace(adopted);
  abort.onclick=()=>{
    if(!current?.source){
      serial++;choice++;aborted=true;retire(true);note('読込みを中止しました。場面を選択してください');
    }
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
    abort.disabled=closed||aborted||failed||!!c?.source;
    el('timeVal').textContent=Number(el('time').value).toFixed(2);
    const shown=d?.request.state,r=shown?.render,src=c?.source;
    const quality=q=>'間隔 '+q.stride+' / 予算 '+(q.maxVisible??'なし')+' / 倍率 '+q.renderScale;
    const display=d?.status==='restored'?'復元像'+(shown.restore.identity==='unverified'?'（入力の版は未確認）':''):
      d?.confirmed?'確定':'途中';
    status.textContent=[storageNotice,draft,configured?'基本 '+quality(configured.base):'',
      c?.requested?'指定 '+c.requested.selected.toFixed(2)+' 秒 / '+quality(c.requested.quality.effectiveConfig):'',
      c?.problem,src?.partial?'部分入力 '+src.rows+'/'+src.N+' '+(src.failure||''):'',
      src?.invalidSelected?'無効行 '+src.invalidSelected:'',
      closed?'終了':aborted?'読込み中止':failed?'開始できません。入力と環境を確認して開き直してください':
      c?.lost?'入力・GPU停止。保存不可。開き直してください '+c.lost:
      !src?'読込み中'+(!c?'（視点待ち）':'')+(previousScene?' / 前の場面は保存対象外':''):
      !d?'未提示':'提示 '+shown.selected.toFixed(2)+' 秒 / 世代 '+d.out.write+' '+display+
        ' / '+r.width+'×'+r.height+' / '+quality(shown.quality.effectiveConfig)+
        (shown.quality.effectiveConfig.qualityOverrideActive?' / '+shown.quality.effectiveConfig.qualityOverrideReason:'')+
        (unapplied(c)?' / 反映待ち':''),saving?'保存中':''].filter(Boolean).join('\n');
  }
  function unapplied(c){return c.last!==c.display.request.id||!!c.problem;}
  const interacting=()=>!!(drag||wheel||editing);
  function clearEdit(){
    const id=drag?.id;
    drag=null;editing=false;clearTimeout(wheel?.timer);wheel=null;
    if(id!==undefined&&input.hasPointerCapture?.(id))input.releasePointerCapture(id);
  }
  function issue(reason,barrier=false,at=performance.now()){
    const c=current;if(!c||c.lost)return;
    if(reason!=='initial')c.touched=true;
    const time=Math.round(c.clock.value(at)*100)/100;
    el('time').value=String(time);
    if(!c.source){refresh();return;}
    c.problem='';
    try{
      const state=snapshot(c.source,c.pose,time,configured,interacting(),c.clock.playing);
      c.requested=state;
      c.last=c.ops.offer(state,reason,interacting()||c.clock.playing,barrier||!!c.restoring);
      c.restoring=false;
    }catch(e){
      c.clock.stop(at);c.ops.invalidate();c.problem='要求未反映 '+e;
    }
    refresh();
  }
  function applyQuality(settings){
    intent++;draft='';configured=settings;showQuality(ui,settings);
    try{persistQuality(settings,localStorage);storageNotice='';}
    catch{storageNotice='設定はこの画面だけに適用（未保存）';}
    issue('quality',true);refresh();
  }
  function qualityChange(){
    try{applyQuality(readQuality(ui,configured));}
    catch(e){draft='未反映 '+e;refresh();}
  }
  for(const control of Object.values(ui))if(['number','checkbox'].includes(control?.type))
    control.addEventListener('change',qualityChange,{signal:listeners.signal});
  const preset=base=>applyQuality({...configured,base:{...configured.base,...base}});
  fullButton.onclick=()=>preset({stride:1,maxVisible:null});
  native.onclick=()=>preset({renderScale:1});
  lightButton.onclick=()=>preset(qualitySettings().base);
  function cancel(){
    draft='';showQuality(ui,configured);
    const c=current;if(!c||c.lost){refresh();return;}
    clearEdit();c.pose=c.committed.pose;c.clock.select(c.committed.time);issue('cancel',true);
  }
  button('操作取消',cancel);
  el('resetCam').onclick=()=>{
    if(!current||current.lost)return;
    clearEdit();current.touched=true;current.clock.stop(performance.now());current.pose=current.initial;issue('reset',true);
  };
  el('renderBtn').onclick=()=>issue('redraw');
  el('play').onclick=()=>{
    const c=current;if(!c||c.lost)return;
    const now=performance.now();c.touched=true;
    if(c.clock.playing){c.clock.stop(now);issue('stop',true,now);}
    else{editing=false;c.clock.play(now);issue('play',true,now);}
  };
  function seek(final){
    const c=current;if(!c||c.lost)return;
    const start=!editing;c.touched=true;editing=!final;
    c.clock.select(Number(el('time').value));issue(final?'seek':'scrub',start||final);
  }
  el('time').oninput=()=>seek(false);el('time').onchange=()=>seek(true);
  el('time').onblur=()=>{if(editing)seek(true);};
  input.oncontextmenu=e=>e.preventDefault();
  input.onpointerdown=e=>{
    if(!current||current.lost||drag)return;
    current.touched=true;input.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,kind:e.button===0&&!e.ctrlKey?'orbit':'pan'};
    issue('drag');
  };
  input.onpointermove=e=>{
    if(!current||!drag||e.pointerId!==drag.id)return;
    const next=move(current.pose,drag.kind,e.clientX-drag.x,e.clientY-drag.y,input.getBoundingClientRect().height||input.clientHeight);
    drag.x=e.clientX;drag.y=e.clientY;
    if(next!==current.pose){current.pose=next;issue('move');}
  };
  function endGesture(reason){
    if(current)issue(reason,!interacting()&&!current.clock.playing);
  }
  input.onpointerup=input.onlostpointercapture=input.onpointercancel=e=>{
    if(drag&&drag.id===e.pointerId){drag=null;endGesture('move-end');}
  };
  input.addEventListener('wheel',e=>{
    const c=current;if(!c||c.lost)return;
    e.preventDefault();
    c.pose=move(c.pose,'zoom',0,e.deltaY,input.getBoundingClientRect().height||input.clientHeight);
    clearTimeout(wheel?.timer);
    const token=wheel={};
    token.timer=setTimeout(()=>{
      if(wheel===token&&current===c){wheel=null;endGesture('wheel-end');}
    },150);
    issue('wheel');
  },{passive:false,signal:listeners.signal});
  const keydown=e=>{if(e.key==='Escape')cancel();};
  window.addEventListener('keydown',keydown);
  let saveTask;
  save.onclick=async()=>{
    const c=current;if(saving||!c?.display||c.lost)return;
    clearLinks();saving=true;refresh();
    try{
      const parts=await (saveTask=saveDisplayed({...c.display,pending:unapplied(c)},c.graph,++saveId,deliver,{signal:exiting.signal}));
      const result=parts.map(x=>x.error?x.kind+' '+x.error:x.name).join(' / ');
      if(current===c&&!c.lost)note(result);
      else if(parts.some(p=>p.error))links.append('場面 '+c.source.scene+' の保存 '+result);
    }catch(e){note(e);}finally{saving=false;refresh();}
  };

  let loading=null;
  function retire(force=false){
    clearEdit();
    const old=loading;
    if(current?.display)previousScene=current.source.scene;
    loading=null;current?.ops?.close();current=null;
    if(old)retiring=old.close(force);
    refresh();return retiring;
  }
  function restoreView(c,data){
    const state=restoredSettings(data,c.source,c.reference);
    clearEdit();c.touched=true;c.clock.stop(performance.now());
    c.restoring=true;c.problem='';c.requested=state;
    c.last=c.ops.offer(state,'restore',false,true);refresh();
  }
  async function replace({population,camera,restore,prefix}){
    if(closed)return;
    if(restore&&current?.source&&!current.lost&&population===current.population&&camera===current.camera)
      return restoreView(current,restore);
    choice++;failed=false;aborted=false;
    const scene=++serial,prior=intent;
    await retire();if(closed||scene!==serial)return;
    let fault;
    function onError(e){
      fault=e;
      if(scene!==serial)return;
      if(current){
        clearEdit();current.lost=String(e);current.ops?.close();
        loading?.close();
      }
      note(e);refresh();
    }
    try{
      note('場面はSPL4とruntime.jsonを一緒に選択。保存状態JSONも追加できます。');
      if(open===loadScene&&!navigator.gpu)throw Error('WebGPUが利用できません。WebGPU対応環境で開いてください');
      const handle=loading=open({source:population,camera,prefix,canvases,scene,onError});
      const setup=({reference,time})=>{
        if(closed||scene!==serial)return;
        const clock=timeline(time);
        current={reference,pose:reference,initial:reference,clock,population,camera,
          committed:{pose:reference,time},touched:prior!==intent,sequence:0};
        el('time').value=String(time);refresh();
      };
      // Pose can become usable before the last input window is submitted.
      handle.pose?.then(setup,()=>{});
      const result=await handle.ready;
      if(closed||scene!==serial)return;
      if(fault)throw fault;
      if(!current)setup(result);
      const {graph,source}=result,c=current;
      Object.assign(c,{graph,source});
      c.ops=scheduler({
        ensure:r=>graph.ensure(r),
        error(e,request){
          if(current!==c||c.lost)return;
          if(request.id!==c.last&&!c.clock.playing)return;
          c.clock.stop(performance.now());c.ops.invalidate();c.restoring=false;
          c.problem='描画未成立 '+String(e);refresh();
        },
        draw(request){
          return graph.draw(request,c.touched||c.pose.target?null:depth=>{
            if(current!==c||c.touched||!depth||c.lost)return;
            c.pose=c.initial=centered(c.pose,depth);
            c.committed={pose:c.pose,time:c.committed.time};
          });
        },
        publish(out,request,confirmed){
          if(current!==c||c.lost)return;
          const {state}=request;
          graph.publish(out);
          c.display={out,request,confirmed,sequence:++c.sequence,
            status:state.restore?'restored':confirmed?'confirmed':'intermediate'};
          if(state.restore){
            c.restoring=false;configured=state.quality.configured;draft='';showQuality(ui,configured);
            c.pose=state.pose;c.clock.select(state.selected);el('time').value=String(state.selected);
          }
          if(confirmed||state.restore)c.committed={pose:c.touched?state.pose:c.pose,time:state.selected};
          refresh();
        }
      });
      if(restore&&!c.touched)restoreView(c,restore);
      else issue('initial',true);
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
      const next=await selection(files,active,current);
      if(!active())return;
      await replace(next);
    }catch(e){if(active())note(e);}
  };
  let raf;
  function tick(){
    const now=performance.now();
    if(current?.clock.playing&&!current.lost&&current.clock.value(now)!==Number(el('time').value))issue('playback',false,now);
    if(!closed)raf=requestAnimationFrame(tick);
  }
  function close(event){
    const force=event?.type==='pagehide';
    if(force)exiting.abort();
    if(closing)return closing;
    closed=true;serial++;choice++;cancelAnimationFrame(raf);
    window.removeEventListener('keydown',keydown);
    window.removeEventListener('pagehide',close);
    listeners.abort();
    el('controls').disabled=true;
    for(const b of [...buttons,adoptedScene,fullButton,lightButton,native,abort,save,el('resetCam'),el('renderBtn'),el('play')])b.onclick=null;
    picker.onchange=el('time').oninput=el('time').onchange=el('time').onblur=null;
    input.onpointerdown=input.onpointermove=input.onpointerup=input.onpointercancel=input.onlostpointercapture=input.oncontextmenu=null;
    closing=Promise.allSettled([retire(force),saveTask]).then(results=>{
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
  try{
    configured=restoreQuality(localStorage);
    if(localStorage.getItem('phase35-continuous-quality-v2')===null&&
       (localStorage.getItem('phase35-continuous-quality-v1')!==null||localStorage.getItem('gpuViewerUiStateStep29')!==null)){
      try{persistQuality(configured,localStorage);}catch{storageNotice='旧設定はこの画面だけに適用（未保存）';}
    }
  }
  catch(e){storageNotice='保存設定を使用できません。初期値を一時使用 '+e;configured=qualitySettings();}
  showQuality(ui,configured);refresh();tick();
  const ready=replace(adopted);
  return {close,ready,replace,get session(){return current;}};
}

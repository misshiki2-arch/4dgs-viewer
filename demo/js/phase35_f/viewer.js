import {panel} from './panel.js';
import {selection,reopen,hasTransport,suppliedClock,poseForControls} from './selection.js';
import {adopted} from './input.js';
import {centered,move,snapshot} from './camera.js';
import {dimensions,fit,observe} from './display.js';
import {timeline,scheduler} from './operations.js';
import {loadScene} from './loader.js';
import {saveDisplayed} from './save.js';
import {defaults,options,freezeSize,mergeDisplay,normalized,terminal,factoryTransport,mergeTransport,resumedTransport,forgetCap,pixels} from './settings.js';
import {adjustments,inspect,profileFor,conflicts,explain,targetOf} from './description.js';

export function mount({open=loadScene}={}){
  const el=id=>document.getElementById(id);
  const status=el('continuousStatus'),save=el('continuousSave'),abort=el('abortRead');
  const listeners=new AbortController(),exiting=new AbortController(),links=el('saveLinks');
  let choice=0,closing,failed=false,aborted=false,storageNotice='',pending,adding=false;
  const note=message=>{el('info').textContent=String(message);};
  const area=el('wrap'),first=el('glCanvas'),second=document.createElement('canvas');
  const input=document.createElement('div');
  const canvases=[first,second];area.append(second,input);
  for(const c of [...canvases,input])Object.assign(c.style,{position:'absolute',inset:'0',margin:'auto',width:'100%',height:'100%'});
  for(const c of canvases){c.width=1280;c.height=720;c.style.pointerEvents='none';}
  Object.assign(input.style,{zIndex:'3',touchAction:'none',cursor:'grab'});
  const adoptedScene=el('adoptedScene');
  adoptedScene.onclick=()=>replace(adopted);
  abort.onclick=()=>{
    if(!current?.source){
      serial++;cancelChoice();aborted=true;retire(true);note('読込みを中止しました。場面を選択してください');
    }
  };
  const picker=el('file');picker.multiple=true;picker.accept='.splat4d,.json';
  let previousScene=null,current=null,serial=0,retiring=Promise.resolve(),saving=false,saveId=0,closed=false;
  let drag=null,wheel=null,editing=false,target=null;
  const urls=[];
  const number=id=>{
    const value=String(el(id).value??'').trim();
    if(!value||!Number.isFinite(Number(value)))throw Error('数値を入力してください '+id);
    return Number(value);
  };
  const set=(id,v)=>{el(id).value=String(v);};
  const valid=fn=>()=>{
    if(!current?.source||current.lost||closed)return;
    try{return fn(current);}catch(e){note('未反映 '+e.message);}
  };
  const measure=()=>monitor.measure()?.pixels;
  const controls=panel({el,live:()=>current,set,number,note,area:measure,commit,reset,hideImage:hideOutput,cancelChoice,refresh,
    undo:c=>{
      const input={source:'元資料',target:targetOf(c.raw)};
      for(const k of Object.keys(c.source.adjustments))input[k]='reset';
      return proposeChange(c,{settings:{input}},++choice,{});
    }});
  const monitor=observe(area,()=>{
    const c=current;
    if(!c?.source||closed||c.lost)return;
    if(c.display)position(c.display);
    if(!c.restoring&&c.options.mode==='auto')issue('resize');
  });
  function position(display){
    const css=monitor.measure()?.css;
    if(!css)return;
    const [w,h]=display.request.state.render.presentation,k=Math.min(css[0]/w,css[1]/h);
    for(const x of [canvases[display.out.slot],input])if(x){
      x.style.width=w*k+'px';x.style.height=h*k+'px';
    }
  }
  function writeTime(time){
    if(document.activeElement!==el('instant'))set('instant',Number(time.toPrecision(8)));
    set('time',time);
  }
  function showSpeed(c,custom=false){
    const {rate}=c.transport;
    const preset=!custom&&[.1,.25,.5,1,2,4].includes(rate);
    set('rate',preset?rate:'custom');
    set('rateInput',rate??1);
    el('rateInput').style.visibility=preset?'hidden':'visible';
  }
  function acceptTransport(c,{value,accepted,errors},at){
    if(accepted.includes('rate'))c.clock.speed(value.rate,at);
    c.transport=value;
    for(const k of accepted)c.revisions[k]=(c.revisions[k]??0)+1;
    if(accepted.includes('rate'))showSpeed(c);
    if(accepted.includes('maxFps')){set('maxFps',value.maxFps);c.ops?.limit(value.maxFps);}
    if(errors.length)note(errors.join(' / '));
  }
  function applyTransport(patch){
    const c=current;if(!c||c.lost||c.waitClock)return;
    const result=mergeTransport(c.transport,patch,c.source??{});
    try{acceptTransport(c,result,performance.now());}
    catch(e){showSpeed(c);stopClock(c,e);return;}
    if(result.errors.length&&'rate' in patch)note('倍率は 1e-9〜1e6 の数値。現用 '+c.transport.rate+'×　'+result.errors.join(' / '));
  }
  el('rate').onchange=()=>{
    if(el('rate').value!=='custom')return applyTransport({rate:Number(el('rate').value)});
    if(current){showSpeed(current,true);el('rateInput').focus?.();}
  };
  el('rateInput').onchange=()=>applyTransport({rate:Number(el('rateInput').value)});
  el('maxFps').onchange=()=>{
    const value=el('maxFps').value;
    applyTransport({maxFps:value==='auto'?value:Number(value)});
  };
  function clockFor(c,time,keep=false){
    const t=c.options.timing,[a,b]=t.range,scale=c.source.timeScale;
    if(!keep)c.clock=timeline(time,b,c.transport.rate,a,scale.secondsPerUnit);
    Object.assign(el('time'),{min:String(a),max:String(b),step:'any',disabled:a===b});
    const fixed=c.source.shape==='static';
    el('timeRow').hidden=el('timeOptions').hidden=el('rateKeepRow').hidden=fixed;
    el('play').hidden=el('rateField').hidden=a===b||fixed;
    el('play').disabled=el('instant').disabled=el('rate').disabled=el('rateInput').disabled=fixed;
    el('speedHint').textContent=scale.secondsPerUnit===null?'単位不明・実時間換算なし　1×で毎秒1単位':
      '1×で毎秒'+Number((1/scale.secondsPerUnit).toPrecision(7))+' '+t.unit;
    writeTime(time);
    el('staticHint').hidden=!fixed;
    [a,b].forEach((v,i)=>set('time'+i,v));
    showSpeed(c);set('maxFps',c.transport.maxFps);c.ops?.limit(c.transport.maxFps);
  }
  function updateOptions(c,timing=c.options?.timing){
    c.options=options(c.source,c.pose.lens,c.prefs,c.graph,measure(),timing);
    c.configured=normalized(c.prefs);
  }
  function commit(c,d,keys,reason='settings'){
    const o=options(c.source,c.pose.lens,d,c.graph,measure(),c.options.timing);
    const old=c.prefs.resolution,r=d.resolution;
    if(old.mode==='fit')c.auto=structuredClone(old);
    if(r.mode==='fit')c.auto=structuredClone(r);
    else if(c.auto){
      if(keys.includes('resolution')&&!r.rounding)delete c.auto.rounding;
      for(const k of ['interaction','playback'])if(!r.rounding?.legacyCaps?.[k])forgetCap(c.auto,k);
    }
    c.prefs=d;c.options=o;c.configured=normalized(d);
    for(const k of keys)c.revisions[k]=(c.revisions[k]??0)+1;
    controls.sync(c);issue(reason,true);
  }
  function reset(c,all){
    clearEdit();c.clock.stop(performance.now());c.pose=c.initial;
    if(all){
      acceptTransport(c,mergeTransport(factoryTransport,{maxFps:'auto',...(c.source.shape==='static'?{}:{rate:1})},c.source),performance.now());
      c.options={...c.options,timing:c.source.time};
      clockFor(c,c.initialTime);
      const d=defaults(c.source);
      commit(c,d,Object.keys(d),'reset');
    }else{
      const d=structuredClone(c.prefs),r=d.resolution,l=c.pose.lens;
      if(r.framing!=='input'){
        if(r.mode==='fixed'){
          const edge=Math.max(r.width,r.height);
          [r.width,r.height]=fit([l.width,l.height],[edge,edge]);
        }
        r.framing='input';delete r.rounding;
      }
      commit(c,d,['resolution'],'reset');
    }
  }
  const instant=el('instant');
  let tabEntry;
  function clearTabEntry(){
    tabEntry?.abort();tabEntry=null;
  }
  instant.onfocus=()=>{
    const select=!!tabEntry;
    clearTabEntry();
    if(!current||current.waitClock)return;
    set('instant',current.clock.value(performance.now()));
    if(select)instant.select();
  };
  el('instant').onblur=()=>{
    if(current&&!current.waitClock)writeTime(current.clock.value(performance.now()));
  };
  el('instant').onchange=valid(c=>{
    c.clock.select(number('instant'));editing=false;issue('seek',true);
  });
  el('initialTime').onclick=valid(c=>{
    const [lo,hi]=c.options.timing.range;
    c.clock.select(Math.min(hi,Math.max(lo,c.initialTime)));
    issue('seek',true);
  });
  el('setTime').onclick=valid(c=>{
    const a=number('time0'),b=number('time1'),t=c.options.timing;
    if(a>b||!Number.isFinite(b-a)||![a,b].every(x=>Number.isFinite(Math.fround((x-t.origin)/t.divisor))))
      throw Error('時刻区間を確認してください');
    const old=c.clock.stop(performance.now()),v=Math.max(a,Math.min(b,old));
    c.options={...c.options,timing:{...t,range:[a,b],from:'interval'}};
    clockFor(c,v);issue('time-range',true);
    if(v!==old)note('区間端へ移動 '+v);
  });
  function outputDiagram(){
    if(!target)return;
    try{
      const [w,h]=dimensions(number('outW'),number('outH'));
      const r=target.request.state.render,a=r.width/r.height,b=w/h;
      el('parentFrame').style.width=100*a/Math.max(a,b)+'%';
      el('childFrame').style.width=100*b/Math.max(a,b)+'%';
      el('frames').style.width='min(100%, '+6*Math.max(a,b)+'rem)';
      el('outputPlan').textContent=w+'×'+h+(el('outLock').checked||a===b?' 同じ構図':b>a?' 左右を追加':' 左右を切り取り');
    }catch(e){el('outputPlan').textContent=e.message;}
  }
  el('outLock').onchange=outputDiagram;
  el('outSize').onchange=valid(()=>{
    if(!target)return;
    const r=target.request.state.render,mode=el('outSize').value;
    if(mode==='custom')return;
    const pair=[r.width,r.height],[w,h]=mode==='input'?pair:fit(pair,[+mode,+mode]);
    set('outW',w);set('outH',h);el('outLock').checked=true;outputDiagram();
  });
  for(const axis of ['W','H'])el('out'+axis).oninput=valid(()=>{
    if(!target)return;
    const r=target.request.state.render,w=axis==='W',n=number('out'+axis);
    set('outSize','custom');
    if(el('outLock').checked)set(w?'outH':'outW',Math.max(1,Math.round(n*(w?r.height/r.width:r.width/r.height))));
    outputDiagram();
  });
  // Capture the displayed generation, then attach the choices at the press.
  function captureRequest(c){
    const request=c.display.request,s=request.state;
    const resume=Object.freeze({...s.resume,transport:Object.freeze({...c.transport})});
    return Object.freeze({...request,state:Object.freeze({...s,resume})});
  }
  function hideOutput(){target=null;el('imagePanel').hidden=true;}
  el('cancelImage').onclick=()=>{hideOutput();el('openImage').focus?.();};
  el('openImage').onclick=valid(c=>{
    if(!c.display||saving)return;
    controls.close();
    const {texture,...origin}=c.display.out;
    target={request:captureRequest(c),out:origin,sequence:c.display.sequence,status:c.display.status};
    const {request:{state},sequence}=target,r=state.render;
    el('imagePanel').hidden=false;
    el('parentInfo').textContent='開いた時の視点　'+state.selected+' '+state.unit+' / '+r.width+'×'+r.height+
      ' / SH '+r.sh+' / 間隔 '+r.stride+' / 予算 '+(r.budget??'なし');
    set('outW',r.width);set('outH',r.height);set('outSize','input');el('outLock').checked=true;
    set('workLabel','');outputDiagram();el('outW').focus?.();
    if(c.clock.playing){c.clock.stop(performance.now());issue('stop',true);}
    refresh();
  });
  let exporting;
  el('cancelOutput').onclick=()=>{
    if(exporting)note(exporting.ops.cancelOutput()?'未提出の出力を取消':'提出済み・回収中');
  };
  el('makeImage').onclick=async()=>{
    const c=current,d=target;
    if(!d||!c||saving||c.lost)return;
    try{
      const s=d.request.state,{lens}=s.render;
      const size=dimensions(number('outW'),number('outH'));
      dimensions(...size,c.graph.nativeLimit);
      c.graph.checkCopy?.(...size);
      if(el('outLock').checked&&Math.max(1,Math.round(size[0]*lens.height/lens.width))!==size[1]&&
        Math.max(1,Math.round(size[1]*lens.width/lens.height))!==size[0])throw Error('原寸比を確認してください');
      const output={lens,size,change:!el('outLock').checked};
      const {interaction,playback}=s.quality.activity;
      const state=snapshot(s.source,s.pose,s.selected,s.quality.configured,interaction,playback,s.restore,s.options,output,s.resume);
      const parent={scene:d.out.scene,readId:d.out.readId,id:d.request.id,epoch:d.request.epoch,write:d.out.write,
        slot:d.out.slot,allocation:d.out.allocation,sequence:d.sequence,selected:s.selected,effective:s.effective,
        status:d.status,size:[s.render.width,s.render.height],output:s.output,lens,projectionWords:s.projectionWords,effectiveConfig:s.quality.effectiveConfig};
      const id=++saveId,label=el('workLabel').value.trim();
      saving=true;exporting=c;hideOutput();refresh();
      let attempt;
      const progress=(stage,{slot,allocation,write})=>{
        if(!attempt)clearLinks();
        attempt={stage,slot,allocation,write};
      };
      saveTask=c.ops.exportFrame(state,id,progress).then(out=>{
        return saveDisplayed({out,request:{state}},c.graph,id,deliver,{parent,label,signal:exiting.signal});
      },e=>{
        if(attempt&&!closed){
          const failure={schema:'phase35-f-export-failure-v1',parent,state,attempt,error:String(e)};
          deliver(crypto.randomUUID()+'-export-failure-'+id+'.json',new Blob([JSON.stringify(failure)],{type:'application/json'}));
        }
        throw e;
      });
      const parts=await saveTask;
      note(parts.map(p=>p.error??p.name).join(' / '));
    }catch(e){note('一枚出力未成立 '+e);}
    finally{saving=false;exporting=null;refresh();}
  };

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
    el('openImage').disabled=save.disabled;
    el('cancelOutput').hidden=!exporting;
    el('makeImage').disabled=saving||!target||!!c?.lost;
    el('timeVal').textContent=c?.options?.timing.unit??(c?.waitClock?'':'s');
    el('openImage').textContent=c?.clock.playing?'停止して画像を書き出す…':'画像を書き出す…';
    const shown=d?.request.state,r=shown?.render,src=c?.source;
    const display=d?.status==='restored'?'復元像'+(shown.restore.identity==='unverified'?'（版未確認）':''):
      d?.confirmed?'確定':'途中';
    const normal=src?pixels(c.prefs,c.options.base).join('×'):'';
    if(src){
      el('sceneName').textContent=src.name===adopted.population?'4Dサンプル・視点04':src.name;
      const t=src.time;
      if(!el('drawer').hidden&&!el('inputPanel').hidden)el('detailsText').textContent=[src.name,src.geometry.formula,src.color.formula,
        '入力規約 '+JSON.stringify(src.interpretation)+'　'+(src.baseColor==='legacy-off'?'旧基底色':'SH'),
        '時間色 '+(src.temporal?'最大 '+src.temporal+'　提供周期 '+src.color.period:'なし'),
        '元行 '+src.rows+'/'+src.N+'　有効 '+src.stats?.valid+'　無効 '+src.invalidSelected,
        'SH 宣言 '+src.declared+'　保持 '+src.L+'　使用 '+r?.sh+(src.temporal?'':'　時間色なし'),
        '長さ '+(src.adjustments?.lengthUnit?.value??'単位不明')+'　撮影ワールド＋Z',
        '元時刻 '+(src.providedTime??'未提供')+'　現在 '+shown?.selected+' → '+shown?.dataset+' → '+shown?.effective,
        '秒換算 '+(src.timeScale.secondsPerUnit??'なし')+'　根拠 '+src.timeScale.source+'　現在区間 '+c.options.timing.range.join('〜'),
        '時間 '+t.from+' '+t.range.join('〜')+' '+t.unit+'　原点 '+t.origin+'　除数 '+t.divisor,
        '初期姿勢 '+c.initial.source+'　校正 '+src.calibration.from,
        '現在のレンズ '+JSON.stringify(c.pose.lens),'元資料 '+JSON.stringify(src.original),
        '入力説明 '+JSON.stringify(src.adjustments),'表示色のみ・物理量の照会には未対応'].join('\n');
      const a=shown?.quality.activity;
      el('displayInfo').textContent=(c.held?'次の操作から　':'')+'通常 '+normal+
        (r?'　表示中 '+r.width+'×'+r.height+'　'+r.stride+'個に1個　上限 '+(r.budget??'なし')+'　SH'+r.sh:'')+
        (a?.interaction?' 操作中':'')+(a?.playback?' 再生中':'')+
        (c.options.g!==1||c.options.h!==1||c.options.p!==0||c.options.e!==src.temporal||
          c.options.period!==(src.color.period??33)?' 表現の調整あり':'');
    }
    status.textContent=[storageNotice,c?.problem,c?.limited,src?.stats?.colorShort?'高次色不足 '+src.stats.colorShort:'',
      src?.stats?.valid===0?(src.N?'有効行なし':'空入力'):'',src?.partial?'部分入力 '+src.rows+'/'+src.N+' '+(src.failure||''):'',
      src?.invalidSelected?'無効行 '+src.invalidSelected:'',
      closed?'終了':aborted?'読込み中止':failed?'開始できません。入力と環境を確認して開き直してください':
      c?.lost?'入力・GPU停止。保存不可。開き直してください '+c.lost:
      !src?'読込み中'+(!c?'（視点待ち）':'')+(previousScene?' / 前の場面は保存対象外':''):
      !d?'未提示':'通常 '+normal+' ／ 表示中 '+r.width+'×'+r.height+'　'+display+
        (shown.quality.activity.interaction?' 操作中':'')+(shown.quality.activity.playback?' 再生中':'')+
        (src.shape==='static'?'':'　'+Number(shown.selected.toPrecision(7))+' '+shown.unit)+
        (c.restoring?'　復元中':unapplied(c)?'　指定・反映待ち':''),
        saving?'保存中':''].filter(Boolean).join('　');
  }
  function unapplied(c){return c.last!==c.display.request.id||!!c.problem;}
  const interacting=()=>!!(drag||wheel||editing);
  function clearEdit(){
    const id=drag?.id;
    drag=null;editing=false;clearTimeout(wheel?.timer);wheel=null;
    if(id!==undefined&&input.hasPointerCapture?.(id))input.releasePointerCapture(id);
  }
  function stopClock(c,e){
    c.ops?.invalidate();c.problem=e.message;
    writeTime(c.clock.value(performance.now()));refresh();
  }
  function issue(reason,barrier=false,at=performance.now()){
    const c=current;if(!c||c.lost)return;
    if(reason!=='initial'&&reason!=='resize')c.touched=true;
    let time;
    try{time=c.clock.value(at);}catch(e){stopClock(c,e);return;}
    c.lastTick=time;
    writeTime(time);
    if(!c.source){refresh();return;}
    const wasWaiting=!!c.problem;c.problem='';
    try{
      if(c.prefs.resolution.mode==='fit'){
        const area=measure();
        if(!area){
          if(barrier||c.restoring)c.waitFinal=true;
          c.ops.invalidate();c.restoring=false;
          c.problem='表示領域待ち';refresh();return;
        }
        const old=c.options.base;
        if(reason==='resize'||wasWaiting)updateOptions(c);
        const base=c.options.base;
        if(reason==='resize'&&old.every((v,i)=>base[i]===v)&&c.requested&&!wasWaiting)return;
        const l=c.pose.lens;
        c.limited=Math.max(...fit(c.options.change?area:[l.width,l.height],area))>Math.max(...base)?'自動寸法を制限':'';
        if(reason==='resize')controls.sync(c);
      }else c.limited='';
      const preview=interacting()||c.clock.playing;
      const continuous=['play','playback','scrub','drag','move','wheel'].includes(reason)||
        reason.endsWith('-end')&&preview||reason==='resize'&&!c.waitFinal;
      c.waitFinal=false;
      // A drag at rest need not clone the same pose twice. New input
      // replaces the whole sampler, and a running clock is always resampled.
      let prepared;
      const sample=()=>{
        if(prepared&&!c.clock.playing)return prepared;
        const selected=continuous||c.clock.playing?c.clock.value(performance.now()):time;
        const resume={display:c.prefs,basis:c.options.base,initial:c.initial,initialTime:c.initialTime,transport:c.transport};
        return prepared=c.requested=snapshot(c.source,c.pose,selected,c.configured,interacting(),c.clock.playing,null,c.options,null,resume);
      };
      if(reason!=='resize')c.held=false;
      c.last=c.ops.offer(continuous||c.clock.playing?sample:sample(),reason,preview,barrier||!!c.restoring,continuous);
      c.restoring=false;
    }catch(e){
      c.clock.stop(at);c.ops.invalidate();c.problem='要求未反映 '+e;
    }
    refresh();
  }

  function cancel(){
    const c=current;if(!c?.source||c.lost)return;
    clearEdit();c.pose=c.committed.pose;
    const [lo,hi]=c.options.timing.range;
    c.clock.select(Math.min(hi,Math.max(lo,c.committed.time)));issue('cancel',true);
  }
  el('undoPose').onclick=cancel;
  el('resetCam').onclick=valid(c=>reset(c,false));
  el('renderBtn').onclick=()=>issue('redraw');
  el('play').onclick=()=>{
    const c=current;if(!c||c.lost)return;
    if(c.waitClock)return;
    const now=performance.now();c.touched=true;
    if(c.clock.playing){
      try{c.clock.stop(now);}catch(e){stopClock(c,e);return;}
      issue('stop',true,now);
    }
    else{editing=false;c.clock.play(now);issue('play',true,now);}
  };
  function seek(final){
    const c=current;if(!c||c.lost)return;
    if(c.waitClock)return;
    const start=!editing;c.touched=true;editing=!final;
    c.clock.select(Number(el('time').value));issue(final?'seek':'scrub',start||final);
  }
  // Some controls commit before blur, others send change after blur.
  let blurred=null;
  el('time').oninput=()=>{blurred=null;seek(false);};
  el('time').onchange=()=>{
    const done=blurred;blurred=null;
    if(done&&done.scene===serial&&done.id===current?.last&&done.value===el('time').value)return;
    seek(true);
  };
  el('time').onblur=()=>{
    if(!editing)return;
    seek(true);blurred={scene:serial,id:current?.last,value:el('time').value};
  };
  input.oncontextmenu=e=>e.preventDefault();
  input.onpointerdown=e=>{
    if(!current||current.lost||drag)return;
    const rect=input.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>=rect.right||e.clientY<rect.top||e.clientY>=rect.bottom)return;
    current.touched=true;input.setPointerCapture(e.pointerId);
    drag={rect,id:e.pointerId,x:e.clientX,y:e.clientY,kind:e.button===0&&!e.ctrlKey?'orbit':'pan'};
    issue('drag');
  };
  input.onpointermove=e=>{
    if(!current||!drag||e.pointerId!==drag.id)return;
    const rect=input.getBoundingClientRect();
    const changed=['width','height','left','top'].some(k=>rect[k]!==drag.rect[k]);
    const next=changed?current.pose:move(current.pose,drag.kind,e.clientX-drag.x,e.clientY-drag.y,
      rect.height||input.clientHeight,rect.width,current.display?.request.state.render.lens);
    drag.rect=rect;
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
  const keydown=e=>{
    clearTabEntry();
    if(e.key==='Tab'&&!e.defaultPrevented&&!e.isComposing&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      // Only the next focus can use this Tab. Blur of the previous field is normal.
      tabEntry=new AbortController();
      const capture={capture:true,signal:tabEntry.signal};
      window.addEventListener('focus',event=>{if(event.target!==instant)clearTabEntry();},capture);
      window.addEventListener('pointerdown',clearTabEntry,capture);
      window.addEventListener('keyup',clearTabEntry,capture);
      window.addEventListener('blur',clearTabEntry,{signal:tabEntry.signal});
    }
    if(e.key==='Enter'&&e.target?.type==='number'){e.preventDefault?.();e.target.blur();}
    if(e.key!=='Escape')return;
    if(e.target===el('rateInput')&&current){
      e.preventDefault?.();showSpeed(current);e.target.blur?.();return;
    }
    if(e.target===el('instant')&&current?.clock){
      set('instant',current.clock.value(performance.now()));return;
    }
    if(target)el('cancelImage').onclick();
    else if(!controls.escape())cancel();
  };
  window.addEventListener('keydown',keydown);
  let saveTask;
  save.onclick=async()=>{
    const c=current;if(saving||!c?.display||c.lost)return;
    clearLinks();saving=true;refresh();
    try{
      const parts=await (saveTask=saveDisplayed({...c.display,request:captureRequest(c),pending:unapplied(c)},c.graph,++saveId,deliver,{signal:exiting.signal}));
      const result=parts.map(x=>x.error?x.kind+' '+x.error:x.name).join(' / ');
      if(current===c&&!c.lost)note(result);
      else if(parts.some(p=>p.error))links.append('場面 '+c.source.scene+' の保存 '+result);
    }catch(e){note(e);}finally{saving=false;refresh();}
  };

  let loading=null;
  function retire(force=false){
    clearEdit();
    hideOutput();controls.close();controls.clear();
    const old=loading;
    if(current?.display)previousScene=current.source.scene;
    loading=null;current?.ops?.close();current=null;
    if(old)retiring=old.close(force);
    refresh();return retiring;
  }
  function applyShown(c,state,held){
    const m=state.resume;
    c.source=state.source;c.initial=m.initial;c.initialTime=m.initialTime;
    c.pose=held?poseForControls(state):state.pose;c.held=held;c.prefs=structuredClone(m.display);
    c.options=state.options;
    if(held){
      const r=c.prefs.resolution,t=r.rounding;
      c.auto=r.mode==='fit'?structuredClone(r):t?{mode:'fit',linearScale:t.normalScale,
        framing:r.framing==='input'?'input':'screen',...(t.legacyCaps?{rounding:{legacyCaps:t.legacyCaps}}:{})}:null;
      c.prefs.resolution=freezeSize(c.prefs,m.basis);
      updateOptions(c);
    }else c.configured=state.quality.configured;
    clockFor(c,state.selected);controls.sync(c,true);
  }
  function restoreView(c,data){
    const messages=[];
    const state=reopen(data,c.raw,c.reference,message=>messages.push(message));
    const {transport,errors}=resumedTransport(state.source,state.resume.transport,hasTransport(data.schema));
    c.resumePlan={transport,revisions:{...c.revisions},messages:[...messages,...errors]};
    clearEdit();c.touched=true;c.clock.stop(performance.now());
    c.restoring=true;c.problem='';c.requested=state;
    c.last=c.ops.offer(state,'restore',false,true);refresh();
  }
  function layers(c,settings,carry){
    let d=carry?.display??defaults(c.source);
    const messages=[];
    storageNotice='';
    if(carry)c.transport=carry.transport;
    else{
      let transport=factoryTransport;
      try{
        const values=terminal(localStorage,c.source,message=>{storageNotice=message;});
        if(values.transport!==undefined){
          const result=mergeTransport(transport,values.transport,c.source,false);
          transport=result.value;messages.push(...result.errors);
        }
        if(values.display){
          const result=mergeDisplay(c,d,values.display,measure());
          d=result.display;messages.push(...result.errors);
        }
      }catch(e){storageNotice='端末の既定を使えません '+e.message;}
      const result=mergeTransport(transport,settings?.transport??{},c.source);
      messages.push(...result.errors);
      for(const k of ['rate','maxFps'])if(c.revisions[k])result.value[k]=c.transport[k];
      c.transport=result.value;
    }
    if(settings?.clockWarning)messages.push(settings.clockWarning);
    if(settings?.display){
      const result=mergeDisplay(c,d,settings.display,measure());
      d=result.display;messages.push(...result.errors);
    }
    if(messages.length)note(messages.join('\n'));
    return d;
  }
  async function replace({population,camera,restore,prefix,parsed,profile,settings,adjustments:a={},carry}){
    if(closed)return;
    cancelChoice();
    if(restore&&current?.source&&!current.lost&&population===current.population&&camera===current.camera&&
       (!profile||['geometry','color'].every(k=>(current.raw.interpretation?.[k]??'auto')===(profile[k]??'auto'))))
      return restoreView(current,restore);
    failed=false;aborted=false;
    const scene=++serial;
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
      note('SPL4を開きます。左ドラッグで回転、右で移動、ホイールでズーム。');
      if(open===loadScene&&!navigator.gpu)throw Error('WebGPUが利用できません。WebGPU対応環境で開いてください');
      const handle=loading=open({source:population,camera,prefix,parsed,profile,canvases,scene,onError});
      const setup=({reference,time})=>{
        if(closed||scene!==serial)return;
        const waitClock=!!restore||!!a.clock||population!==adopted.population||camera!==adopted.camera;
        let transport=factoryTransport;
        if(!waitClock){
          try{transport=mergeTransport(transport,terminal(localStorage,{}).transport??{},{},false).value;}catch{}
          transport=mergeTransport(transport,settings?.transport??{},{}).value;
        }
        const clock=timeline(time,33,transport.rate,0,1);
        current={reference,pose:reference,initial:reference,clock,population,camera,transport,waitClock,
          committed:{pose:reference,time},parsed,prefix,touched:false,revisions:{},sequence:0};
        el('play').disabled=el('time').disabled=el('instant').disabled=el('rate').disabled=el('rateInput').disabled=waitClock;
        el('speedHint').textContent=waitClock?'時刻の規約を確認中':'1×で毎秒1 s';
        el('play').hidden=el('rateField').hidden=el('timeRow').hidden=false;
        Object.assign(el('time'),{min:'0',max:'33'});
        showSpeed(current);set('maxFps',transport.maxFps);
        if(!waitClock)writeTime(time);
        refresh();
      };
      // Pose can become usable before the last input window is submitted.
      handle.pose?.then(setup,()=>{});
      const result=await handle.ready;
      if(closed||scene!==serial)return;
      if(fault)throw fault;
      if(!current)setup(result);
      const {graph,source:raw}=result,c=current;
      const source=explain(raw,a),initial={...result.reference,lens:source.calibration.lens};
      Object.assign(c,{graph,raw,source,initial,initialTime:source.time.initial,providedPeriod:result.providedPeriod});
      if(!c.touched)c.pose=initial;
      if(carry){
        c.touched=true;c.pose=carry.pose;c.initial=carry.initial;
        c.options={timing:carry.timing};c.auto=carry.auto;
      }
      c.prefs=restore&&!c.touched?defaults(source):layers(c,settings,carry);
      if(c.earlyStride)c.prefs.sampling.stride=c.earlyStride;
      updateOptions(c);
      const early=c.touched&&!c.waitClock&&!carry;
      c.waitClock=false;
      if(early)c.clock.speed(c.transport.rate,performance.now());
      clockFor(c,carry?.time??(early?c.clock.value(performance.now()):source.time.initial),early);
      if(restore&&c.touched)note('準備中の操作により復元を取り消しました');
      controls.sync(c,true);
      c.ops=scheduler({
        ensure:(r,output,obsolete)=>graph.ensure(r,output,obsolete),
        releaseOutput:()=>graph.releaseOutput?.(),
        visible:()=>!document.hidden,
        error(e,request,pending){
          if(current!==c||c.lost)return;
          if(request.id!==c.last&&pending?.reason!=='playback')return;
          c.clock.stop(performance.now());c.ops.invalidate();c.restoring=false;
          if(c.display){
            const shown=c.display.request.state;
            applyShown(c,shown,!!shown.restore);
          }
          c.problem='描画未成立 '+String(e);refresh();
        },
        draw(request){
          return graph.draw(request,request.output||c.touched||c.pose.target?null:depth=>{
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
          position(c.display);
          if(state.restore){
            const plan=c.resumePlan,patch={...plan.transport};
            for(const k of Object.keys(patch))if(plan.revisions[k]!==c.revisions[k])patch[k]=c.transport[k];
            c.transport=mergeTransport(factoryTransport,patch,state.source,false).value;
            c.restoring=false;c.resumePlan=null;applyShown(c,state,true);
            if(plan.messages.length)note(plan.messages.join(' / '));
          }
          if(confirmed||state.restore)c.committed={pose:state.restore||!c.touched?c.pose:state.pose,time:state.selected};
          refresh();
        }
      });
      c.ops.limit(c.transport.maxFps);
      if(restore&&!c.touched)restoreView(c,restore);
      else issue('initial',true);
    }catch(e){
      if(scene!==serial)return;
      failed=true;await retire();if(scene===serial)note(e);
    }
  }
  function cancelChoice(){
    choice++;pending=null;adding=false;
    el('addFiles').hidden=el('cancelFiles').hidden=true;
  }
  function resolveChange(c,next,rev){
    const patch={...next.settings?.display},messages=[];
    for(const k of Object.keys(patch))if(c.revisions[k]!==rev[k]){
      delete patch[k];messages.push(k+' は読取り中に変更されたため維持');
    }
    const settings=next.settings,transport={...settings?.transport};
    if(settings?.clockWarning)messages.push(settings.clockWarning);
    for(const k of Object.keys(transport))if(c.revisions[k]!==rev[k]){
      delete transport[k];messages.push(k+' は読取り中に変更されたため維持');
    }
    let i=settings?.input;
    const prior=c.source.adjustments;
    let a=adjustments(i,c.raw,prior);
    const supplied=targetOf(c.raw).sample?{origin:0,divisor:1,unit:'s',range:[0,33],initialDataset:c.raw.providedTime,
      ...(settings?.version===2?{secondsPerUnit:1}:{})}:suppliedClock(c.parsed?.data.camera);
    if(settings?.version===2&&i?.clock&&i.clock!=='reset'){
      try{
        if(c.raw.shape==='static')throw Error('静的入力では時計は対象外です');
        conflicts({clock:a.clock},null,supplied,null,prior);
      }catch(e){
        messages.push('時間説明は未適用 '+e.message);
        i={...i};delete i.clock;a=adjustments(i,c.raw,prior);
      }
    }
    if(i&&!Object.keys(i).some(k=>!['source','target','corrects'].includes(k)))i=null;
    const lensChanged=i&&'lens' in i;
    const clockChanged=i&&'clock' in i;
    if(i)conflicts(a,next.reference??(c.camera?c.reference:null),supplied,c.providedPeriod,prior);
    const profile=profileFor(a);
    const interpret=i&&('geometry' in i||'color' in i);
    const candidate=interpret&&c.prefix?inspect(c.prefix,a):c.raw;
    const reprepare=candidate.shape!==c.raw.shape||candidate.colorKind!==c.raw.colorKind;
    const raw=reprepare?{...c.raw,...candidate,interpretation:profile}:c.raw;
    const src=i?explain(raw,a):c.source;
    const basePose=next.reference??c.pose;
    const pose=lensChanged?{...basePose,lens:src.calibration.lens}:basePose;
    const initial=lensChanged?{...c.initial,lens:src.calibration.lens}:c.initial;
    const old=c.options.timing,timing=clockChanged?src.time:old;
    const at=performance.now(),now=c.clock.value(at);
    const remap=clockChanged&&(timing.origin!==old.origin||timing.divisor!==old.divisor);
    const desired=remap?timing.origin+timing.divisor*((now-old.origin)/old.divisor):now;
    const time=Math.max(timing.range[0],Math.min(timing.range[1],desired));
    const context={...c,source:src,pose,options:{timing}};
    const d=structuredClone(c.prefs);
    if(i&&i.shPeriod!==undefined&&d.timeColor&&d.timeColor.period===c.source.color.period)d.timeColor.period=src.color.period;
    if((lensChanged||next.reference)&&d.resolution.mode==='fixed'&&d.resolution.framing==='input'){
      const l=pose.lens,r=d.resolution,edge=Math.max(r.width,r.height);
      const [w,h]=r.rounding?.basis??[r.width,r.height];
      if(Math.round(w*l.height/l.width)!==h&&Math.round(h*l.width/l.height)!==w){
        [r.width,r.height]=fit([l.width,l.height],[edge,edge]);delete r.rounding;
        messages.push('校正比の変更に合わせて固定寸法を変更');
      }
    }
    const result=Object.keys(patch).length?mergeDisplay(context,d,patch,measure()):{display:d,errors:[]};
    const display=result.display;
    const movement=mergeTransport(c.transport,transport,src);
    messages.push(...movement.errors);
    const info=[...messages,...result.errors,time!==desired?'区間端へ移動 '+time:''].filter(Boolean).join('\n');
    return {at,movement,transport:movement.value,input:i,a,src,profile,reprepare,display,pose,initial,timing,time,keys:Object.keys(patch),info,
      summary:i||next.reference||Object.keys(patch).length?controls.describe(context,display):''};
  }
  function proposeChange(c,next,ticket,rev){
    const {settings,reference}=next;
    const action=async()=>{
      if(ticket!==choice||liveChanged(c))return;
      try{
        const v=resolveChange(c,next,rev);
        if(v.reprepare){
          return await replace({...c,settings:null,profile:v.profile,adjustments:v.a,carry:{...v,auto:c.auto}});
        }
        acceptTransport(c,v.movement,v.at);
        if(v.input||reference){
          clearEdit();c.clock.stop(v.at);c.pose=v.pose;c.initial=v.initial;
          c.source=v.src;c.initialTime=v.src.time.initial;c.options={...c.options,timing:v.timing};clockFor(c,v.time);
        }
        if(v.input||reference||v.keys.length&&JSON.stringify(c.prefs)!==JSON.stringify(v.display))commit(c,v.display,v.keys);
        note(v.info||'適用しました');
      }catch(e){note('未適用 '+e.message);}
    };
    const v=resolveChange(c,next,rev);
    if(!v.input&&!reference){
      if(c.prefs.resolution.rounding&&settings?.display?.resolution&&v.summary!==controls.describe(c,c.prefs)){
        controls.confirm('実寸と丸めの変更案\n'+controls.describe(c,c.prefs)+'\n→ '+v.summary+'\n'+v.info,action);
        return;
      }
      return action();
    }
    controls.confirm(['元の資料 '+JSON.stringify(c.source.original),'適用中 '+JSON.stringify(c.source.adjustments),
      '現在 '+controls.describe(c,c.prefs),'表示変更 '+JSON.stringify(settings?.display??{}),
      '再生条件 '+JSON.stringify(v.transport),'変更 '+JSON.stringify(v.input??reference),v.reprepare?'データを再準備します':'同じデータで停止して適用します',
      '時刻 '+v.time+' '+v.timing.unit,v.summary,v.info].join('\n'),action);
  }
  function liveChanged(c){return closed||current!==c||c.lost;}
  el('openFiles').onclick=()=>{adding=false;picker.click();};
  el('addFiles').onclick=()=>{adding=true;picker.click();};
  el('cancelFiles').onclick=()=>{cancelChoice();note('選択を取り消しました');};
  el('loadSettings').onclick=()=>el('settingsFile').click();
  el('settingsFile').onchange=()=>{
    const f=el('settingsFile'),files=Array.from(f.files);f.value='';
    return choose(files,true);
  };
  picker.onchange=()=>choose(Array.from(picker.files),false,adding?pending:undefined);
  window.addEventListener('dragover',e=>e.preventDefault(),{signal:listeners.signal});
  window.addEventListener('drop',e=>{e.preventDefault();return choose(Array.from(e.dataTransfer.files));},{signal:listeners.signal});
  async function choose(files,onlySettings=false,prior){
    if(!files.length)return;
    cancelChoice();picker.value='';el('cancelFiles').hidden=false;
    const ticket=choice,c=current,rev={...c?.revisions};
    const active=()=>!closed&&ticket===choice;
    try{
      const next=await selection(files,active,c,prior);
      if(!active())return;
      el('cancelFiles').hidden=true;
      if(onlySettings&&!(next.settings??next.pending?.settings))throw Error('設定専用です。保存結果は「開く」で再開してください');
      if(next.pending){
        pending=next.pending;
        el('addFiles').hidden=el('cancelFiles').hidden=false;
        const src=pending.restore?.state.source;
        note('元データを追加してください '+(src?[src.name,src.camera].join(' '):JSON.stringify(pending.settings?.input?.target??'')));
        return;
      }
      if(next.modify){
        if(!liveChanged(c))await proposeChange(c,next,ticket,rev);
        return;
      }
      if(next.settings?.input?.corrects?.length){
        controls.confirm('元のカメラ '+JSON.stringify(next.parsed?.data.camera)+'\n変更 '+JSON.stringify(next.settings)+
          '\nこの入力を新しく準備します',()=>active()&&replace(next));
        return;
      }
      await replace(next);
    }catch(e){
      if(active()){el('cancelFiles').hidden=true;note('未適用 '+e.message);}
    }
  }
  let raf;
  function tick(){
    const now=performance.now();
    const c=current;
    if(c&&!c.lost){
      try{
        if(c.clock.playing&&c.clock.value(now)!==c.lastTick)issue('playback',false,now);
        c.ops?.frame();
      }catch(e){stopClock(c,e);}
    }
    if(!closed)raf=requestAnimationFrame(tick);
  }
  function close(event){
    const force=event?.type==='pagehide';
    if(force)exiting.abort();
    if(closing)return closing;
    closed=true;serial++;choice++;cancelAnimationFrame(raf);
    clearTabEntry();
    window.removeEventListener('keydown',keydown);
    window.removeEventListener('pagehide',close);
    monitor.close();listeners.abort();
    el('controls').disabled=true;
    for(const b of [adoptedScene,abort,save,el('resetCam'),el('renderBtn'),el('play')])b.onclick=null;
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
  refresh();tick();
  const ready=replace(adopted);
  return {close,ready,replace,get session(){return current;}};
}

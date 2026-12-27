import {observation,windows,inquiries,pixel} from './observation.js';
import {defaults,reference,makeState,settings,legend,encodeMetadata} from './science_state.js';
import {wrap,reopenField,historyText} from './field_state.js';
import {move} from './camera.js';
import {terminal,normalized,defaults as displayDefaults,mergeTransport} from './settings.js';
import {qualitySettings} from './quality.js';
import {dimensions} from './display.js';
import {openDevice,backend} from './gpu.js';
import {shader} from './pipelines.js';
import {timeline,scheduler} from './operations.js';
import {saveDisplayed} from './save.js';

const el=id=>document.getElementById(id);
const say=s=>{el('scienceMessage').textContent=String(s);};
const number=id=>{
  const v=el(id).value;
  if(!v.trim()||!Number.isFinite(+v))throw Error('数値を確認してください');
  return +v;
};
function preset(mode){
  const full={stride:1,maxVisible:null,renderScale:1};
  return mode==='light'?qualitySettings():qualitySettings({base:full,
    interactionEnabled:mode==='stop',playbackEnabled:mode==='stop'});
}
function deviceSettings(m){
  const c=defaults(m);
  try{
    const profile={shape:'observed'};
    const saved=terminal(localStorage,profile,say);
    Object.assign(c,mergeTransport({rate:1,maxFps:'auto'},saved.transport??{},profile).value);
    if(saved.display){
      const d={...displayDefaults(profile),...saved.display};
      const q=normalized(d),k=d.resolution.linearScale;
      if(Number.isFinite(k)&&k>=.1&&k<=1)q.base.renderScale=k;
      c.quality=q;
    }
  }catch(e){say(e);}
  return settings(m,c);
}
function recordText(frame,item){
  const r=item.record;
  const head='出力 '+frame.time.label+'　'+(item.pixel?'画素 '+item.pixel:'行指定')+
    (item.row!=null?'　元行 '+item.row:'');
  if(!r)return head+'　'+({background:'背景','pixel-only':'番号転送中','page-pending':'原情報待ち',
    unavailable:'照会不足　'+item.reason}[item.status]??'');
  const tokens=r.strings.slice(2).map((x,j)=>r.states[j]?'不明('+r.states[j]+')':x);
  return [head,frame.source.file+'　point　辞書slot '+r.slot,
    'Initial ID '+r.initialId+'　原欄 '+r.strings[1]+'（永続性不明）',
    'XYZ '+tokens.slice(0,3).join(' / ')+'　単位未確定',
    '圧力 '+tokens[3]+' Pa　基準不明','原系速度 '+tokens.slice(4).join(' / ')+' m/s',
    '分類・Surface の対応は未確定。監査済みSの21列から取得。','出典 '+r.frameRef].join('\n');
}
export async function observeAso(){
  const lifetime=new AbortController(),{signal}=lifetime;
  const area=el('scope'),canvases=[...area.querySelectorAll('canvas')],urls=[];
  let graph,ops,raf,stopped=false,parent,front,input,loading,serial=0,saveId=0,presentation=0;
  let requested,scheduled,reading=false,child,saving=false,drag,restore,fileTicket=0,nextQuery=null;
  const query=inquiries(item=>{
    front.selection=item;
    el('record').textContent=recordText(front.frame,item);
  });
  function dropParent(){parent?.release();parent=null;el('childPanel').hidden=true;}
  function close(force){
    if(stopped)return;
    stopped=true;cancelAnimationFrame(raf);
    signal.aborted||lifetime.abort();loading?.abort();query.cancel();ops?.close();
    dropParent();front?.release();input?.release();
    front=restore=nextQuery=null;
    graph?.close(force);
    for(const url of urls)URL.revokeObjectURL(url);
  }
  window.addEventListener('pagehide',()=>close(true),{once:true});
  function fail(e){say(e);close(false);}
  try{
    say('阿蘇の収録版を確認中');
    const m=await observation(signal);
    let c=deviceSettings(m),pose=reference(m);
    const scene=crypto.randomUUID(),spec={science:true,N:m.frames[0].rows,L:1,shape:'static'};
    const gpu=navigator.gpu;
    const adapter=await gpu.requestAdapter({powerPreference:'high-performance'});
    signal.throwIfAborted();
    const device=await openDevice(adapter,spec);
    if(stopped){device.destroy();return;}
    try{
      graph=backend({device,canvases,scene,onError:fail,format:gpu.getPreferredCanvasFormat(),load:key=>shader(key,signal)});
    }catch(e){device.destroy();throw e;}
    await graph.initialize(spec);
    signal.throwIfAborted();
    const clock=timeline(c.index,2,c.rate);
    function resize(){
      if(!front)return;
      const [w,h]=front.request.state.render.presentation;
      const k=Math.min(area.clientWidth/w,area.clientHeight/h);
      const s=canvases[front.out.slot].style;
      s.width=k*w+'px';s.height=k*h+'px';
    }
    window.addEventListener('resize',resize,{signal});
    function renderControls(){
      const name=c.attribute,range=c.ranges[name],max=m.fields[name].maxAbs;
      for(const [key,value] of Object.entries({attribute:name,palette:c.palette,observationIndex:c.index,low:range?.[0]??-max,
        high:range?.[1]??max,alpha:c.alpha,spread:c.g,speed:c.rate,cap:c.maxFps,
        workload:['light','stop','all'].find(mode=>JSON.stringify(preset(mode))===JSON.stringify(c.quality))??'custom'}))
        el(key).value=String(value);
      el('common').checked=!range;
      el('low').disabled=el('high').disabled=!range;
      el('advance').textContent=clock.playing?'停止':'再生';
    }
    function abandonRestore(){
      if(!restore)return;
      restore=null;
      ops.invalidate();
      say('復元未提示。現在の画面には読込み中の履歴を付けません。');
    }
    function publish(out,request,confirmed){
      const s=request.state,frame=m.frames[s.selected],restoring=request.reason==='restore';
      const {text,colors}=legend(request,out.pickReason);
      // The latest settings can change before this surface becomes visible.
      const opening=restoring&&restore?.id===request.id?restore:null;
      if(restoring&&!opening)return;
      const archive=opening?opening.archive:front?.archive;
      graph.publish(out);
      query.cancel();front?.release();
      const sequence=++presentation;
      front={out,request,confirmed,frame,sequence,input,release:input.pin(),
        status:restoring?'restored':confirmed?'confirmed':'intermediate',
        archive,restoredFrom:opening?.reference??null,selection:{status:'none',sequence,frameRef:frame.frameRef}};
      if(opening){
        el('historical').textContent=JSON.stringify(opening.reference.historical,null,2);
        el('savedHistory').textContent=archive?.text??'';
        el('savedHistory').hidden=!archive;
      }
      el('record').textContent='';
      el('shown').textContent=text;
      el('scienceRamp').style.background='linear-gradient(90deg,'+colors.join(',')+')';
      el('intent').textContent=restoring?'復元初像・停止　操作欄は次回設定':'提示 '+sequence+'　'+front.status;
      if(restoring)restore=null;
      resize();
    }
    ops=scheduler({ensure:graph.ensure,releaseOutput:graph.releaseOutput,publish,
      draw:r=>graph.draw(r,null,r.output?child.input:input),
      error:(e,r)=>{if(restore?.id===r.id)abandonRestore();say(e);clock.stop(performance.now());renderControls();}});
    function issue(){
      const {control,activity,pose:position,reason,childSize,projectionWords}=requested;
      const state=makeState(m,control,position,{scene,readId:input.readId,generations:input.ids},activity,childSize);
      if(projectionWords)state.projectionWords=projectionWords;
      const moving=reason!=='restore'&&(activity.playing||activity.interaction);
      const id=ops.offer(state,reason,moving,!moving,moving);
      if(reason==='restore')restore.id=id;
    }
    // Single producer outside scheduler. A newer pose shares a load, a different input cancels it.
    async function prepareLatest(){
      if(reading)return;
      reading=true;
      try{
        while(!stopped&&requested&&input?.key!==requested.key){
          const {key,control:{index,attribute,g}}=requested;
          input?.release();input=null;
          const frame=m.frames[index],reader=windows(frame,attribute,m.transform.sigma);
          const task=loading=new AbortController();
          scheduled=key;
          try{
            const candidate=await graph.acquireScience(frame,attribute,g,reader.read,task.signal);
            if(stopped||task.signal.aborted||key!==requested?.key){candidate.release();continue;}
            input={...candidate,key,readId:++serial};
          }catch(e){
            if(!task.signal.aborted){
              requested=null;abandonRestore();clock.stop(performance.now());renderControls();say(e);return;
            }
          }finally{reader.close();loading=null;}
        }
        if(!stopped&&requested)issue();
      }catch(e){abandonRestore();say(e);}
      finally{reading=false;}
    }
    function request(reason,interaction=false){
      if(stopped)return;
      const first=reason==='restore'?restore.first:null;
      if(!first)abandonRestore();
      const control=first?.control??c;
      const {index,attribute,g}=control;
      const key=[index,attribute,g].join('/');
      const phase=clock.value(performance.now())%2;
      const activity=first?.activity??{interaction,playing:clock.playing,phase:Math.floor(phase)===index?phase:index};
      if(reason!=='playback'&&!interaction||requested?.key!==key)ops.invalidate();
      requested={key,control:structuredClone(control),activity,pose:first?.pose??pose,reason,
        childSize:first?.output?.size,projectionWords:first?.projectionWords};
      el('intent').textContent='反映待ち　出力 '+m.timeTable[index].label+'　'+attribute;
      if(loading&&scheduled!==key)loading.abort();
      ops.limit(control.maxFps);
      void prepareLatest();
    }
    function step(index){
      clock.select(index);c={...c,index};renderControls();request('stop');
    }
    function on(id,fn,event='onclick'){
      el(id)[event]=()=>{
        if(stopped)return;
        try{return fn();}catch(e){say(e);}
      };
    }
    on('stepBack',()=>step(Math.max(0,c.index-1)));
    on('stepForward',()=>step(Math.min(1,c.index+1)));
    on('observationIndex',()=>step(number('observationIndex')),'onchange');
    on('advance',()=>{
      const now=performance.now();
      if(clock.playing)return step(Math.floor(clock.stop(now)%2));
      clock.play(now);renderControls();request('start');
    });
    function speed(){
      const cap=el('cap').value;
      c=settings(m,{...c,rate:number('speed'),maxFps:cap==='auto'?cap:+cap});
      clock.speed(c.rate,performance.now());request('speed');
    }
    on('speed',speed,'onchange');on('cap',speed,'onchange');
    on('common',()=>{el('low').disabled=el('high').disabled=el('common').checked;},'onchange');
    on('attribute',()=>{
      const attribute=el('attribute').value;
      c=settings(m,{...c,attribute,unit:m.fields[attribute].unit});
      renderControls();request('attribute');
    },'onchange');
    on('scienceApply',()=>{
      const ranges={...c.ranges};
      if(el('common').checked)delete ranges[c.attribute];
      else ranges[c.attribute]=[number('low'),number('high')];
      c=settings(m,{...c,ranges,palette:el('palette').value,alpha:number('alpha'),g:number('spread')});
      request('color');
    });
    on('workload',()=>{c={...c,quality:preset(el('workload').value)};request('quality');},'onchange');
    on('homePose',()=>{pose=reference(m);request('home');});
    on('inspectRow',()=>{if(front)query.select(front,null,()=>number('sourceRow'));});
    function tick(){
      if(stopped)return;
      if(clock.playing&&!reading&&!ops.busy){
        const index=Math.floor(clock.value(performance.now())%2);
        if(index!==c.index){c={...c,index};el('observationIndex').value=String(index);request('playback');}
      }
      ops.frame();raf=requestAnimationFrame(tick);
    }
    const box=()=>canvases[front.out.slot].getBoundingClientRect();
    area.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
    area.addEventListener('pointerdown',e=>{
      if(!front||drag||!pixel([e.clientX,e.clientY],box(),front.request.state.render))return;
      area.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId,mode:e.button===2?'pan':'orbit',moved:false};
    },{signal});
    area.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!dx&&!dy)return;
      drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;
      const r=box();
      pose=move(pose,drag.mode,dx,dy,r.height,r.width);request('move',true);
    },{signal});
    function end(e){
      if(drag?.id!==e.pointerId)return;
      const last=drag;drag=null;
      if(last.moved)return request('end');
      if(e.type!=='pointerup'||last.mode!=='orbit')return;
      const at=pixel([e.clientX,e.clientY],box(),front.request.state.render);
      if(at)query.select(front,at,()=>graph.pick(front.out,...at));
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(name,end,{signal});
    area.addEventListener('wheel',e=>{
      if(!front)return;
      e.preventDefault();pose=move(pose,'zoom',0,e.deltaY,box().height);request('wheel');
    },{signal,passive:false});
    function deliver(name,blob){
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);urls.push(link.href);
      link.download=name;link.textContent=name;link.style.display='block';
      el('scienceLinks').append(link);link.click();
    }
    function clear(){
      for(const url of urls)URL.revokeObjectURL(url);
      urls.length=0;el('scienceLinks').replaceChildren();
    }
    function freeze(display){
      return {...display,selection:structuredClone(display.selection),pending:reading||ops.busy,
        field:{query:{status:'none'},historyRef:display.archive?.inputRef??null}};
    }
    function save(display,id,next,origin,future=nextQuery){
      return saveDisplayed(display,graph,id,deliver,{signal,parent:origin,
        json:data=>wrap(JSON.parse(encodeMetadata(data,display,next,origin)),display.field,future)}).then(parts=>{
          say(parts.map(p=>p.name??p.kind+' '+p.error).join(' / ')+
            (display.archive?'　以前の記録を読むには保存原本一式が必要です。':''));
        });
    }
    on('sciencePrefs',()=>{
      if(!saving)try{deliver('aso-settings.json',new Blob([wrap(c,null,nextQuery)],{type:'application/json'}));}
      catch(e){say(e);}
    });
    on('scienceSave',async()=>{
      if(saving||!front)return;
      try{
        saving=true;clear();
        await save(freeze(front),++saveId,structuredClone(c));
      }catch(e){say(e);}finally{saving=false;}
    });
    on('sciencePanel',()=>{
      if(!front||parent||saving)return;
      parent={...freeze(front),release:front.input.pin()};
      const s=parent.request.state;
      el('childPanel').hidden=false;
      el('parentLabel').textContent='提示 '+parent.sequence+'　出力 '+s.source.time.label+'　'+s.source.attribute;
      el('childWidth').value=s.render.width;el('childHeight').value=s.render.height;
      if(clock.playing)step(Math.floor(clock.stop(performance.now())%2));
    });
    on('releaseParent',dropParent);
    on('stopChild',()=>say(ops.cancelOutput()?'提出前の取消':'提出済み'));
    on('writeChild',async()=>{
      if(!parent||saving)return;
      let held;
      try{
        const size=dimensions(number('childWidth'),number('childHeight'),graph.nativeLimit);
        graph.checkCopy(...size);
        const {request:{state:s,id,epoch},selection,out,sequence,status}=parent;
        const {scene,readId,generations,frameRef}=s.source;
        const state=makeState(m,s.control,s.pose,{scene,readId,generations},s.activity,size);
        const origin={sequence,status,selection,id,epoch,scene,readId,frameRef,write:out.write,slot:out.slot,
          allocation:out.allocation,numberAllocation:out.numberAllocation,projectionWords:s.projectionWords,render:s.render,
          output:s.output,control:s.control,activity:s.activity};
        const next=structuredClone(c),future=nextQuery,n=++saveId;
        saving=true;clear();child=held=parent;
        const output=ops.exportFrame(state,n);
        parent=null;el('childPanel').hidden=true;el('stopChild').hidden=false;
        const result=await output.finally(()=>{
          held.release();child=null;el('stopChild').hidden=true;
        });
        await save({...held,out:result,request:{state}},n,next,origin,future);
      }catch(e){say(e);}finally{saving=false;}
    });
    on('scienceOpen',()=>el('scienceFile').click());
    on('scienceFile',async()=>{
      const picker=el('scienceFile'),file=picker.files[0],ticket=++fileTicket;
      picker.value='';
      if(!file)return;
      try{
        if(file.size>1048576)throw Error('科学設定・保存JSONの上限は1 MiBです');
        const opened=reopenField(m,JSON.parse(await file.text())),result=opened.image;
        if(stopped||ticket!==fileTicket)return;
        const text=historyText(opened,file.name??'JSON');
        const removed=nextQuery&&!opened.next;
        nextQuery=opened.next;
        c=result.next;
        clock.select(c.index);clock.speed(c.rate,performance.now());
        if(result.first){
          pose=result.first.pose;
          // Keep plain history off the GPU state and commit only on a matching publish.
          const {history,priorRef,inputRef}=opened;
          const archive=text?{file,text,history,priorRef,inputRef}:null;
          restore={...result,archive};
        }
        renderControls();request(result.first?'restore':'settings');
        if(!result.first)say(text||'観察設定を読み込みました。');
        else if(opened.warnings?.length)say(opened.warnings.join(' '));
        if(removed)say((opened.warnings??[]).join(' ')+' 次回研究条件を外しました。');
      }catch(e){if(!stopped&&ticket===fileTicket)say(e);}
    },'onchange');
    say('観察版を固定しました。科学設定・結果はこの画面で開けます。');
    renderControls();request('initial');tick();
    return {close,get display(){return front;}};
  }catch(e){fail(e);}
}

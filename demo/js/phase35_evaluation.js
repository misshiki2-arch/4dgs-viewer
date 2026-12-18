import {downloadJsonDebug} from './debug_download_utils.js';

// Only the explicit evaluation fragment imports this module. Each page records one series.
const capacity=1024, stride=256;
const now=()=>performance.now();
export async function createEvaluation({document,onNear,timestampRequested}) {
  const url=new URL('./phase35-candidate.json',document.location.href);
  const response=await fetch(url);
  if(!response.ok)throw Error('phase35-evaluation:candidate');
  const bytes=await response.arrayBuffer(),candidate=JSON.parse(new TextDecoder().decode(bytes));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const candidateSha256=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  const rows=[],expected=[],issues=[],events=[],saves=[],pending=new Set();
  let state='prepared',gpu=null,environment=null,beginAt=null,endAt=null,naming=null,published=null,save=null,limit=0;
  const panel=document.createElement('fieldset'),message=document.createElement('div');
  document.getElementById('ui').appendChild(panel);
  const direct=candidate.initialSeries==='phase35-direct' && !timestampRequested;
  document.getElementById('continuousWork').value=direct?candidate.initialSeries:'phase35-first';
  const terminals=[];
  let geometry=null, badge=null;
  if(direct)Object.defineProperty(document,'phase35Direct',{
    value:Object.freeze({
      evidence:()=>structuredClone({terminals,geometry,copy:save?.source??null}),
      position(generation){
        if(!badge || geometry?.generation===generation || terminals.at(-1)?.ids[2]!==generation)
          throw Error('phase35:badge-placement');
        const box=()=>{const r=badge.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
        badge.style.position='relative';badge.style.left='0px';badge.style.top='0px';
        const original=box(),offset=original.slice(0,2).map(v=>Math.round(v)-v);
        badge.style.left=offset[0]+'px';badge.style.top=offset[1]+'px';
        geometry={generation,original,offset,placed:box()};
      }
    })
  });
  const readyAt=now();let firstConfirmed=null,startupFailure=null;
  function issue(reason){if(issues.length<16&&!issues.includes(reason))issues.push(reason);}
  function button(id,label,action){
    const b=document.createElement('button');b.id=id;b.textContent=label;panel.appendChild(b);
    b.addEventListener('click',async()=>{try{await action();}catch(e){message.textContent=String(e);}});return b;
  }
  const currentName=()=>({work:document.getElementById('continuousWork').value,run:Number(document.getElementById('continuousRun').value)});
  const note=()=>{if(state==='active'&&document.visibilityState==='hidden')issue('visibility-hidden');};
  document.addEventListener('visibilitychange',note);
  function event(type,value){
    if(state!=='active')return;
    if(events.length>=4096){issue('input-event-overflow');return;}
    events.push({type,at:now(),value});
  }
  for(const [id,kind,type] of [['play','click','play-toggle'],['time','input','time-input'],['time','change','time-commit'],
    ['glCanvas','pointerdown','orbit-start'],['glCanvas','pointerup','orbit-end'],['glCanvas','wheel','zoom']]){
    const el=document.getElementById(id);
    el.addEventListener(kind,()=>event(type,id==='time'?Number(el.value):null));
  }
  function start(){
    const next=currentName();
    const consecutive=state==='finished'&&naming.work==='phase35-q0'&&next.work===naming.work&&next.run===naming.run+1;
    if(state!=='prepared'&&!consecutive)throw Error('同じQ0系列の次run、または新しいページで開始してください');
    const spec=candidate.series[next.work];
    if(!spec?.limit||!Number.isSafeInteger(next.run)||next.run<1||next.run>spec.runs)
      throw Error('候補で定めたwork名とrun番号を指定してください');
    if(timestampRequested&&next.work!=='phase35-q0')throw Error('timestamp観測はQ0限定です');
    if(consecutive){rows.length=expected.length=issues.length=events.length=saves.length=0;save=null;published=null;}
    naming=next;limit=spec.limit;
    beginAt=now();state='active';note();message.textContent='取得中 '+naming.work;
  }
  async function finish(){
    if(state==='finished'&&published){emit();return;}
    if(state!=='active')throw Error('取得開始後に終了してください');
    endAt=now();state='closing';
    await Promise.allSettled([...pending]);
    try{if(rows.length&&gpu)await gpu.read(rows);}catch(e){issue('history-read: '+e);}
    if(startupFailure)issue(startupFailure);
    if(!gpu)issue('device-unavailable');
    if(!rows.length)issue('no-request');
    published={schema:'phase35-evaluation-v1',candidateSha256,naming,environment,
      timestampRequested,readyAt,firstConfirmed,beginAt,endAt,endedAt:now(),events,issues,save,saves,rows,accepted:false};
    state='finished';emit();message.textContent=issues.length?'欠測または停止。記録を書き出しました':'評価記録を書き出しました';
  }
  function emit(){
    const stem=naming.work+'-run'+naming.run+'-phase35';
    downloadJsonDebug({schema:'phase35-pre-submit-v1',candidateSha256,naming,executionKind:environment?.kind,requests:expected},stem+'-expected.json');
    downloadJsonDebug(published,stem+'-series.json');
  }
  button('phase35EvalNear','近接候補の視点を設定',()=>{if(state!=='prepared')throw Error('準備中に設定してください');onNear(candidate.near);});
  button('phase35EvalStart','評価開始',start);
  button('phase35EvalFinish','取得終了・評価記録を保存',finish);
  panel.appendChild(message);message.textContent='評価準備。通常保存後に取得を終了してください';
  return {timestampRequested,
    bindBadge(value){badge=value;},
    terminal(token,ids,data){
      if(!direct || terminals.length>=2)return;
      const entry={at:now(),request:token.requestIdentity,ids:[...ids],words:Array.from(data),
        dimensions:[token.binding.output.width,token.binding.output.height]};
      terminals.push(entry);
      if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('phase35-terminal',{detail:entry}));
    },
    bind({device,own,track,adapter,kind,plan,scene,deviceId,uploadBytes,initAt}){
      const buffer=own(device.createBuffer({label:'phase35-evaluation-history',size:stride*capacity,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}));
      const timed=timestampRequested&&device.features?.has('timestamp-query')===true;
      const query=timed?own(device.createQuerySet({type:'timestamp',count:18})):null;
      const resolve=timed?own(device.createBuffer({label:'phase35-evaluation-resolve',size:256,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})):null;
      environment={kind,scene,deviceId,agent:navigator.userAgent??null,adapter:{vendor:adapter.info?.vendor??null,
        architecture:adapter.info?.architecture??null,device:adapter.info?.device??null,description:adapter.info?.description??null},
        features:Array.from(device.features??[]),limits:Object.fromEntries(Object.keys(candidate.limitNames).map(k=>[k,device.limits[k]])),
        timestampAvailable:timed,timestampMissing:timestampRequested&&!timed?'timestamp-query-unavailable':null,
        uploadBytes,ownedBytes:plan.normal,saveOverlapBytes:plan.saveOverlap,historyBytes:stride*capacity,initAt,deviceReadyAt:now()};
      gpu={buffer,query,resolve,read:items=>track((async()=>{
        let mapped=false;
        try{await buffer.mapAsync(GPUMapMode.READ);mapped=true;
          const data=buffer.getMappedRange();
          for(const [i,row] of items.entries()){
            if(!row.publishSubmitted)continue;
            const u=new Uint32Array(data,stride*i,28),f=new Float32Array(data,stride*i,28);
            const pick=u[27],kept=u[26],ok=!!u[14] && (pick===1 || pick===2);
            const selected=ok?pick:kept,base=selected===1?16:21;
            row.layers={records:[Array.from(u.slice(16,21)),Array.from(u.slice(21,26))],kept,pick,proof:u[14]};
            row.gate={ok:u[0],scene:u[1],device:u[2],generation:u[3],epoch:u[4],K:u[5],V:u[6],A:u[7],R:u[8],
              bands:u[9],coveredK:u[10],emitted:u[11],coveredR:u[12],error:u[13],time:f[15],
              frontOk:Number(ok),frontGeneration:selected?u[base]:0,frontTime:selected?f[base+1]:0,
              width:selected?u[base+2]:0,height:selected?u[base+3]:0};
            if(row.timed){
              const stamps=new BigUint64Array(data,stride*i+112,2+2*row.gate.bands);
              row.timestampNs=Array.from(stamps,String);
            }
          }
        }finally{if(mapped)buffer.unmap();}
      })())};
    },
    retire(reason){if(state==='active'||state==='closing')issue(reason);gpu=null;},
    admit(op,requestIdentity){
      if(state!=='active')return null;
      if(rows.length>=limit){issue('request-overflow');return null;}
      const slot=rows.length,binding={...op.snapshot,preview:op.preview,epoch:op.epoch};
      expected.push({generation:op.sequence,requestIdentity,binding:structuredClone(binding)});
      const row={generation:op.sequence,requestIdentity,reason:op.reason,sample:op.sampledAtMs,stopAt:op.stopAtMs,admitted:now(),
        timed:!!gpu?.query&&!op.preview&&naming.work==='phase35-q0'&&[2,3].includes(naming.run)};
      rows.push(row);
      let done;const wait=new Promise(r=>{done=r;});pending.add(wait);
      const allocated=gpu;
      return {row,mark(key){row[key]=now();},
        timestamp(name,band,digit){
          if(!row.timed)return;
          if(name==='histDepth'&&digit===0)return {querySet:allocated.query,beginningOfPassWriteIndex:0};
          if(name==='scatterDepth'&&digit===7)return {querySet:allocated.query,endOfPassWriteIndex:1};
          if(name==='compose')return {querySet:allocated.query,beginningOfPassWriteIndex:2+2*band,endOfPassWriteIndex:3+2*band};
        },
        copy(cmd,buffers,bands){
          if(!allocated)return;
          const at=slot*stride;
          cmd.copyBufferToBuffer(buffers.state,0,allocated.buffer,at,64);
          cmd.copyBufferToBuffer(buffers.frontInfo,32,allocated.buffer,at+64,20);
          cmd.copyBufferToBuffer(buffers.frontInfo,64,allocated.buffer,at+84,20);
          cmd.copyBufferToBuffer(buffers.frontInfo,0,allocated.buffer,at+104,4);
          cmd.copyBufferToBuffer(buffers.state,80,allocated.buffer,at+108,4);
          if(row.timed){const count=2+2*bands;cmd.resolveQuerySet(allocated.query,0,count,allocated.resolve,0);
            cmd.copyBufferToBuffer(allocated.resolve,0,allocated.buffer,at+112,count*8);}
        },
        settle(error){if(error)row.error=String(error);row.settled=now();done();pending.delete(wait);}
      };
    },
    confirmed(receipt){firstConfirmed??={at:now(),generation:receipt.generation,time:receipt.presentedTime,scene:receipt.scene};},
    capture(event,receipt,details){
      if(state!=='active')return;
      if(event==='start'){
        if(saves.length>=8){issue('save-overflow');return;}
        save={generation:receipt.generation,start:now(),naming:details};saves.push(save);
      }
      if(save && event==='copy')save.source=details;
      if(save){save[event+'At']=now();if(event==='failure')save.failure=String(details);}
    },
    failure(reason){if(!firstConfirmed)startupFailure=String(reason);if(state==='active'||state==='closing')issue(String(reason));}
  };
}

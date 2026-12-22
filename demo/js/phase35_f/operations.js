// The display clock has no dependency on draw count or frame rate.
export function timeline(time=16.6,high=33,rate=1,low=0,secondsPerUnit=null){
  let start=null,base=time,last=time;
  const q=secondsPerUnit??1;
  function value(now){
    if(start===null)return base;
    const delta=(now-start)/1000*rate/q;
    const next=delta<=high-base?base+delta:low+(base-low+delta)%(high-low);
    if(!Number.isFinite(next)){start=null;base=last;throw Error('再生時刻が数値範囲外です');}
    last=Math.max(low,Math.min(high,next));
    return last;
  }
  return {value,get playing(){return start!==null;},
    play(now){if(start===null&&high>low)start=now;},
    stop(now){base=value(now);start=null;return base;},
    speed(next,now){
      if(rate===next)return;
      if(start!==null){base=value(now);start=now;}
      rate=next;
    },
    select(t){if(!Number.isFinite(t)||t<low||t>high)throw Error('時刻範囲外');start=null;base=last=t;}
  };
}

// Keep fractional refresh phase but never accumulate unused dispatches.
function cadence(){
  let fps='auto',last=null,anchor=0,index=1;
  const deadline=()=>anchor+1000*index/fps;
  function restart(now){anchor=now;index=1;}
  return {
    set(next){if(next!==fps){fps=next;restart(last??0);}},
    due(now){return fps==='auto'||last===null||now>=deadline();},
    start(now,continuous){
      if(!continuous||fps==='auto'||last===null||now-deadline()>=1000/fps)restart(now);
      else{
        index++;
        if(deadline()<now+500/fps){anchor=now+500/fps;index=0;}
      }
      last=now;
    }
  };
}

const sameSize=(a,b)=>['K','maxVisible','width','height','sigmaScale','scalingModifier'].every(k=>a[k]===b[k])&&
  (!a.presentation||a.presentation.every((v,i)=>b.presentation?.[i]===v));

// A continuous offer is a lazy scene-local intent. Only a frame can admit it.
// After encoding, its snapshot is immutable and newer movement cannot revoke it.
export function scheduler({ensure,draw,publish,error,releaseOutput,now=()=>performance.now(),visible=()=>true}){
  let sequence=0,epoch=0,pending=null,active=null,closed=false,work=null;
  let reserved=null,notifyIdle,idle;
  const cap=cadence();
  const busy=()=>!!(active||pending||reserved);
  function settled(){
    if(!busy()&&notifyIdle){notifyIdle();idle=notifyIdle=null;}
  }
  const ready=()=>visible()&&cap.due(now());
  function pump(frame=false){
    if(closed||active||(!pending&&!reserved))return;
    if(!reserved&&pending.continuous&&(!frame||!ready()))return;
    let request=active=reserved??pending;
    if(reserved)reserved=null;else pending=null;
    work=(async()=>{
      try{
        if(request.output){
          await ensure(request.state.render,true,()=>closed||request.cancelled);
          if(closed||request.cancelled)throw Error('出力前に場面終了');
          request.submitted=true;
          request.resolve(await draw(request));
          return;
        }
        // No await between the final sample, dispatch decision and draw.
        let state=request.sample?request.sample():request.state;
        while(true){
          const r=state.render;
          const preparingEpoch=request.epoch;
          let interrupted=false;
          await ensure(r,false,()=>{
            interrupted=closed||!!reserved||preparingEpoch!==epoch;
            return interrupted;
          });
          if(closed)return;
          if(reserved){
            if(request.epoch===epoch)pending??=request;
            return;
          }
          if(pending){
            if(pending.continuous&&!request.continuous)return;
            request=active=pending;pending=null;
          }
          if(request.epoch!==epoch)return;
          if(request.continuous&&!ready()){pending=request;return;}
          state=request.sample?request.sample():request.state;
          if(!interrupted&&sameSize(state.render,r))break;
        }
        const {sample,...metadata}=request;
        request=active=Object.freeze({...metadata,state});
        cap.start(now(),request.continuous);
        const out=await draw(request);
        if(!closed&&request.epoch===epoch){
          const confirmed=!request.preview&&!request.state.restore&&!pending;
          publish(out,request,confirmed);
        }
      }catch(e){
        if(request.output)request.reject(e);
        else if(!closed&&request.epoch===epoch)error(e,request,pending);
      }finally{
        if(request.output)releaseOutput?.();
        active=null;pump();settled();
      }
    })();
  }
  return {
    frame(){pump(true);},
    limit:cap.set,
    cancelOutput(){
      if(reserved){reserved.reject(Error('予約取消'));reserved=null;queueMicrotask(pump);settled();return true;}
      if(active?.output&&!active.submitted){active.cancelled=true;return true;}
      return false;
    },
    exportFrame(state,id,progress){
      return new Promise((resolve,reject)=>{
        if(closed||reserved||active?.output)throw Error('出力受付不可');
        reserved={state,id,output:true,resolve,reject,progress};
        queueMicrotask(pump);
      });
    },
    offer(state,reason,preview=false,barrier=!preview,continuous=false){
      if(closed)return;
      if(reason==='playback'&&pending)return pending.id;
      if(barrier)epoch++;
      const payload=typeof state==='function'?{sample:state}:{state};
      pending={...payload,id:++sequence,epoch,reason,preview,continuous};
      if(!continuous)queueMicrotask(pump);
      return pending.id;
    },
    invalidate(){epoch++;pending=null;settled();},
    get busy(){return busy();},
    idle(){
      if(!busy())return Promise.resolve();
      return idle??=new Promise(resolve=>{notifyIdle=resolve;});
    },
    close(){
      if(!closed){closed=true;epoch++;pending=null;reserved?.reject(Error("出力取消"));reserved=null;settled();}
      return work;
    }
  };
}

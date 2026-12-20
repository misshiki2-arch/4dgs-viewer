// One active submission and one replaceable snapshot. Completion and publication are separate.
export function timeline(time=16.6,duration=33,rate=2){
  let start=null,base=time;
  const value=now=>{
    if(start===null)return base;
    let t=base+(now-start)*rate/1000;
    if(t>duration)t%=duration;
    return Math.round(t*100)/100;
  };
  return {value,get playing(){return start!==null;},
    play(now){if(start===null)start=now;},
    stop(now){base=value(now);start=null;},
    select(t){if(!Number.isFinite(t)||t<0||t>duration)throw Error('時刻範囲外');start=null;base=t;}
  };
}

export function scheduler({ensure,draw,publish,error}){
  let sequence=0,epoch=0,pending=null,active=null,closed=false,work=null;
  function pump(){
    if(closed||active||!pending)return;
    let request=active=pending;pending=null;
    work=(async()=>{
      try{
        while(true){
          await ensure(request.state.render);
          if(closed)return;
          if(!pending)break;
          request=active=pending;pending=null;
        }
        if(request.epoch!==epoch)return;
        const out=await draw(request);
        if(!closed&&request.epoch===epoch){
          const confirmed=!request.preview&&!request.state.restore&&!pending;
          publish(out,request,confirmed);
        }
      }catch(e){
        if(!closed&&request.epoch===epoch)error(e,request);
      }finally{
        active=null;pump();
      }
    })();
  }
  return {
    offer(state,reason,preview=false,barrier=!preview){
      if(closed)return;
      if(barrier)epoch++;
      const request=Object.freeze({state,id:++sequence,epoch,reason,preview});
      pending=request;queueMicrotask(pump);return request.id;
    },
    invalidate(){epoch++;pending=null;},
    get busy(){return Boolean(active||pending);},
    async idle(){while(active||pending)await (work??Promise.resolve());},
    close(){
      if(!closed){closed=true;epoch++;pending=null;}
      return work;
    }
  };
}

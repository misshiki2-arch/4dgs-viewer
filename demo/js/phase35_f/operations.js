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

export function scheduler({draw,publish,error,record,now=()=>performance.now()}){
  let sequence=0,epoch=0,pending=null,active=null,closed=false,work=null;
  function pump(){
    if(closed||active||!pending)return;
    const request=active=pending;pending=null;
    work=(async()=>{
      try{
        const out=await draw(request);
        if(!closed&&request.epoch===epoch){
          const confirmed=!request.preview&&!pending;
          publish(out,request,confirmed);
          record?.('publish',{id:request.id,slot:out.slot,confirmed,completed:out.completed});
        }else record?.('expired',{id:request.id});
      }catch(e){
        record?.('failed',{id:request.id,error:String(e)});
        if(!closed)error(e);
      }finally{
        active=null;pump();
      }
    })();
  }
  return {
    offer(state,reason,preview=false,barrier=!preview,sampled=now()){
      if(closed)return;
      if(barrier)epoch++;
      const request=Object.freeze({state,id:++sequence,epoch,sampled,reason,preview});
      record?.('request',{...request,replaces:pending?.id??null});
      pending=request;pump();return request.id;
    },
    get busy(){return Boolean(active||pending);},
    async idle(){while(active)await work;},
    close(){
      if(!closed){closed=true;epoch++;record?.('close',{pending:pending?.id,active:active?.id});pending=null;}
      return work;
    }
  };
}

// One producer at a time. Acquire the whole tuple or sleep without a reservation.
export function sciencePool(dispose){
  const slots=[[],[],[]];
  let generation=0,waiting,closed=false;
  function wake(){const f=waiting;waiting=null;f?.();}
  function remove(i,item){
    slots[i].splice(slots[i].indexOf(item),1);
    dispose(item.value);
  }
  async function acquire([geometry,scale,field],fill,signal){
    const keys=[geometry,geometry+'@'+scale,geometry+'#'+field];
    while(true){
      signal.throwIfAborted();
      if(closed)throw Error('終了済み');
      const found=slots.map((list,i)=>list.find(item=>item.key===keys[i]));
      const evict=slots.map((list,i)=>!found[i]&&list.length>=2?list.find(item=>!item.refs):null);
      if(evict.includes(undefined)){
        if(waiting)throw Error('overlapping input');
        await new Promise(resolve=>{
          waiting=resolve;
          signal.addEventListener('abort',wake,{once:true});
        });
        signal.removeEventListener('abort',wake);
        continue;
      }
      const tuple=found.map((hit,i)=>{
        if(evict[i])remove(i,evict[i]);
        if(hit)return hit;
        const entry={key:keys[i],refs:0,value:[],id:++generation};
        slots[i].push(entry);
        return entry;
      });
      function pin(){
        if(closed)throw Error('終了済み');
        for(const x of tuple)x.refs++;
        let held=true;
        return ()=>{
          if(!held)return;
          held=false;
          tuple.forEach((x,i)=>{if(!--x.refs&&closed)remove(i,x);});
          wake();
        };
      }
      const release=pin();
      try{
        const arrays=tuple.map(t=>t.value);
        await fill(arrays,found.map(x=>!x));
        signal.throwIfAborted();
        if(closed)throw Error('終了済み');
        return {arrays,keys,ids:tuple.map(t=>t.id),pin,release};
      }catch(e){
        release();
        if(!closed)tuple.forEach((x,i)=>{if(!found[i])remove(i,x);});
        throw e;
      }
    }
  }
  return {acquire,close(){
    closed=true;wake();
    slots.forEach((list,i)=>{for(const x of [...list])if(!x.refs)remove(i,x);});
  }};
}

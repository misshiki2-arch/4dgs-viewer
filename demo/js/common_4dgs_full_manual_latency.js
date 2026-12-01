// Host wall brackets, including all chunks. No counters/timers control rendering.
export const FULL_MANUAL_LATENCY='adopted-full-manual-latency-v1';
const spans=['allChunksHost','globalLayoutHost','globalCompositeAndPresentationHost'];
const copy=x=>structuredClone(x);
export function createFullManualLatency(operation,frame,now=()=>performance.now()) {
  const s={schema:FULL_MANUAL_LATENCY,clockDomain:'page-performance-now',status:'incomplete',
    operationSequence:operation.sequence,requestIdentity:frame.requestIdentity,inputIdentity:null,
    marks:{inputEndAtMs:operation.inputEndAtMs,committedAtMs:operation.committedAtMs,
      requestIssuedAtMs:frame.requestIssuedAtMs,frameStartedAtMs:frame.frameStartedAtMs,
      nativeEnteredAtMs:null,terminalAtMs:null,presentedAtMs:null,settledAtMs:null},
    spans:Object.fromEntries(spans.map(k=>[k,null])),allocation:null,productionGeneration:null,
    observationFailure:null,renderFailure:null};
  let closed=false;
  const check=(ok,why)=>{if(!ok)throw Error(why);};
  const guarded=fn=>{try{check(!closed,'closed');fn();}catch(e){s.observationFailure??=String(e?.message??e).slice(0,240);}};
  const time=value=>{check(Number.isFinite(value)&&value>=0,'invalid-clock');return value;};
  for(const key of ['inputEndAtMs','committedAtMs','requestIssuedAtMs','frameStartedAtMs']) {
    const value=s.marks[key];s.marks[key]=null;
    if(key==='inputEndAtMs'&&value==null)continue;
    guarded(()=>{s.marks[key]=time(value);});
  }
  return {
    matches(op,id){return op?.sequence===operation.sequence&&id===s.requestIdentity;},
    bind(token){guarded(()=>{check(token.requestIdentity===s.requestIdentity,'request');s.inputIdentity=token.inputIdentity;});},
    mark(key,value){const supplied=arguments.length>1;guarded(()=>{check(Object.hasOwn(s.marks,key)&&s.marks[key]===null,'mark');
      s.marks[key]=time(supplied?value:now());});},
    start(key){guarded(()=>{check(spans.includes(key)&&s.spans[key]===null,'span-start');s.spans[key]={startMs:time(now()),endMs:null};});},
    end(key){guarded(()=>{check(s.spans[key]&&s.spans[key].endMs===null,'span-end');s.spans[key].endMs=time(now());});},
    presented(r){guarded(()=>{check(r.request?.inputIdentity===s.inputIdentity,'receipt');s.allocation=copy(r.allocation);
      s.productionGeneration=r.productionIdentity.productionGeneration;
      s.marks.terminalAtMs=time(r.terminalAtMs);s.marks.presentedAtMs=time(r.presentedAtMs);});},
    finish(last,error){
      s.renderFailure=error?String(error.message).slice(0,240):null;
      guarded(()=>{
      check(last?.sequence===operation.sequence,'operation');s.marks.settledAtMs=time(last.settledAtMs);
      s.status=error?last.status:s.observationFailure?'invalid':'complete';
      if(s.status==='complete')verifyFullManualLatency(s);});closed=true;
      if(s.observationFailure&&!s.renderFailure)s.status='invalid';return copy(s);},
    snapshot:()=>copy(s)
  };
}
export function verifyFullManualLatency(s,expected=null,receipt=null) {
  const check=(ok,why)=>{if(!ok)throw Error('manual-latency:'+why);};
  check(s?.schema===FULL_MANUAL_LATENCY&&s.status==='complete'&&!s.observationFailure&&!s.renderFailure,'schema');
  const m=s.marks,keys=['committedAtMs','requestIssuedAtMs','frameStartedAtMs','nativeEnteredAtMs','terminalAtMs','presentedAtMs','settledAtMs'];
  check(keys.every((k,i)=>Number.isFinite(m[k])&&m[k]>=0&&(!i||m[k]>=m[keys[i-1]])),'marks');
  check(m.inputEndAtMs===null||(Number.isFinite(m.inputEndAtMs)&&m.inputEndAtMs>=0&&m.inputEndAtMs<=m.committedAtMs),'input-end');
  let previous=m.nativeEnteredAtMs;
  for(const key of spans){const v=s.spans[key];check(v&&Number.isFinite(v.startMs)&&Number.isFinite(v.endMs)&&
    v.startMs>=previous&&v.endMs>=v.startMs&&v.endMs<=m.settledAtMs,'span');previous=v.endMs;}
  check(s.inputIdentity&&s.productionGeneration>0&&s.allocation?.chunkCount>0,'binding');
  if(expected||receipt)check(s.requestIdentity===expected?.requestIdentity&&s.inputIdentity===expected?.inputIdentity&&
    receipt?.request?.inputIdentity===s.inputIdentity&&receipt?.request?.requestIdentity===s.requestIdentity&&
    s.productionGeneration===receipt.productionIdentity.productionGeneration&&
    s.productionGeneration===receipt.productionIdentity.presentedGeneration&&
    JSON.stringify(s.allocation)===JSON.stringify(receipt.allocation)&&
    m.terminalAtMs===receipt.terminalAtMs&&m.presentedAtMs===receipt.presentedAtMs,'external-binding');
  return s;
}

// Only the new manual profile's optional host observations use this boundary.
// A bad clock is missing evidence, never a render/capture failure or zero time.
export function manualHostSpan(now=()=>performance.now()) {
  let failure=null;
  const sample=()=>{try {
    const value=now();
    if(!Number.isFinite(value)||value<0)throw Error('invalid-clock');
    return value;
  }catch(error){failure??=String(error?.message??error).slice(0,240);return null;}};
  const startedAtMs=sample();
  return {finish(){
    const endedAtMs=sample();let durationMs=null;
    if(startedAtMs!==null&&endedAtMs!==null) {
      if(endedAtMs>=startedAtMs)durationMs=endedAtMs-startedAtMs;
      else failure??='clock-order';
    }
    return {clockDomain:'page-performance-now',startedAtMs,endedAtMs,durationMs,observationFailure:failure};
  }};
}

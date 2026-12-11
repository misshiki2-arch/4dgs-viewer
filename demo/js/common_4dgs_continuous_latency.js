import {takeContinuousDetail,publishContinuousDetail} from './common_4dgs_continuous_detail.js';
import {createFullManualLatency} from './common_4dgs_full_manual_latency.js';
// Reuse guarded host brackets. Observations never decide admission/completion.
export function createContinuousLatency(operation,frame,now) {
  const core=createFullManualLatency({...operation,inputEndAtMs:null,committedAtMs:operation.sampledAtMs},frame,now);
  const detail=takeContinuousDetail(operation,frame,now);
  return {...core,detail,bind(token){core.bind(token);detail?.bind(token);},
    presented(r){core.presented(r);detail?.presented(r);},finish(last,error){const host=core.finish(last,error),m=host.marks;
    const result={schema:'adopted-continuous-latency-v1',clockDomain:host.clockDomain,host,
      inputSampleToPresentedMs:m.presentedAtMs===null?null:m.presentedAtMs-operation.sampledAtMs,
      admissionToPresentedMs:m.presentedAtMs===null?null:m.presentedAtMs-m.frameStartedAtMs,
      stopToConfirmedMs:!operation.preview&&operation.stopAtMs!==null&&m.presentedAtMs!==null?m.presentedAtMs-operation.stopAtMs:null};
    if(detail)publishContinuousDetail(detail.finish(result,error));return result;}};
}

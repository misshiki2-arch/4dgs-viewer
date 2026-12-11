// Observation-only sidecar. No rendering decisions or host/GPU clock subtraction.
import {equalInteractive as equal} from './common_4dgs_interactive_camera.js';
import {detailTerminal,verifyContinuousDetail} from './common_4dgs_continuous_detail.js';
export const GPU_BOUNDARIES_SCHEMA='continuous-gpu-boundaries-v1';
export const GPU_BOUNDARIES=Object.freeze(['sort-first-seed-begin','sort-last-validate-end',
  'composite-clear-begin','composite-finalize-end']);
export const gpuObservationCheck=(ok,reason)=>{if(!ok)throw Error('gpu-boundaries:'+reason);};
const need=gpuObservationCheck;
const keys=(v,w)=>v&&Object.keys(v).sort().join()===w.slice().sort().join();
export function gpuDurations(values) {
  need(Array.isArray(values)&&values.length===4,'four-values');
  const n=values.map(v=>{need(typeof v==='string'&&/^(0|[1-9][0-9]{0,19})$/.test(v),'uint64');
    const x=BigInt(v);need(x<=0xffffffffffffffffn,'uint64-range');return x;});
  need(n.every((v,i)=>!i||v>=n[i-1]),'reverse-clock');
  return {sort:(n[1]-n[0]).toString(),gap:(n[2]-n[1]).toString(),
    composite:(n[3]-n[2]).toString(),envelope:(n[3]-n[0]).toString()};
}
export function verifyGpuBoundaries(s,{captured,metadata,capability,request,receipt,host,detail}) {
  need(keys(s,['schema','accepted','mode','status','captured','metadata','capability','request','terminal','work',
    'host','slots','durationNs','lifecycle','marks','renderFailure','observationFailure']),'fields');
  need(s.schema===GPU_BOUNDARIES_SCHEMA&&s.accepted===false&&['off','on'].includes(s.mode),'schema');
  need(['off','complete','resolution-limited','unavailable','invalid','failed','skipped'].includes(s.status),'status');
  need(equal(s.captured,captured)&&equal(s.metadata,metadata)&&equal(s.capability,capability),'pre-input');
  need(keys(s.capability,['requested','adapterSupported','deviceEnabled','deviceIdentity','sessionIdentity','status'])&&
    ['requested','adapterSupported','deviceEnabled'].every(k=>typeof s.capability[k]==='boolean')&&
    ['deviceIdentity','sessionIdentity','status'].every(k=>typeof s.capability[k]==='string'),'capability');
  need(captured?.binding?.preview===false&&captured.boundary?.renderPending===true&&
    captured.boundary.requestAnimationFrameCallbackEntered===false&&captured.boundary.renderFrameInvoked===false,'pre-dispatch');
  need(keys(s.lifecycle,['prepared','armed','terminalCompleted','appSettled','schedulerSettled','resolveSubmitted',
    'mapCompleted','overlap','retirement'])&&Object.entries(s.lifecycle).every(([k,v])=>k==='retirement'?
    ['unused','held','released','unknown'].includes(v):typeof v==='boolean'),'lifecycle');
  const markNames=['preparedAtMs','armedAtMs','appSettledAtMs','schedulerSettledAtMs','resolveAtMs','mapAtMs','finishedAtMs'];
  need(keys(s.marks,markNames)&&Object.values(s.marks).every(v=>v===null||Number.isFinite(v)&&v>=0),'marks');
  let last=-1;for(const k of markNames){const v=s.marks[k];if(v!==null){need(v>=last,'mark-order');last=v;}}
  need(Array.isArray(s.slots)&&s.slots.length===4,'slots');
  for(let i=0;i<4;i++){const v=s.slots[i];need(keys(v,['index','boundary','declared','encoded','submitted','value'])&&
    v.index===i&&v.boundary===GPU_BOUNDARIES[i]&&['declared','encoded','submitted'].every(k=>[0,1].includes(v[k]))&&
    v.submitted<=v.encoded&&v.encoded<=v.declared,'slot');}
  for(const k of ['renderFailure','observationFailure'])need(s[k]===null||typeof s[k]==='string'&&s[k].length>0&&s[k].length<=300,'failure');
  const good=['off','complete','resolution-limited'].includes(s.status);
  if(good){
    need(equal(s.request,request)&&equal(receipt?.request,request)&&equal(request?.binding,captured.binding)&&
      request.requestIdentity===captured.requestIdentity,'request');
    verifyContinuousDetail(detail,{captured,metadata,request,receipt,host});
    need(equal(s.terminal,detailTerminal(receipt))&&equal(s.work,detail.work)&&equal(s.host,host),'terminal-host-work');
    need(s.renderFailure===null&&s.observationFailure===null&&s.lifecycle.armed&&s.lifecycle.appSettled&&
      s.lifecycle.schedulerSettled&&s.marks.appSettledAtMs>=host.host.marks.settledAtMs,'settled');
  }
  if(['complete','resolution-limited'].includes(s.status)){
    need(s.mode==='on'&&s.capability.requested&&s.capability.adapterSupported&&s.capability.deviceEnabled&&
      s.capability.status==='enabled'&&s.lifecycle.prepared&&s.lifecycle.terminalCompleted&&
      s.lifecycle.resolveSubmitted&&s.lifecycle.mapCompleted&&s.lifecycle.retirement==='released'&&!s.lifecycle.overlap,'measured');
    need(s.slots.every(v=>v.declared===1&&v.encoded===1&&v.submitted===1),'reached');
    const durations=gpuDurations(s.slots.map(v=>v.value));need(equal(s.durationNs,durations),'durations');
    need((Object.values(durations).includes('0')?'resolution-limited':'complete')===s.status,'resolution');
    need(s.marks.resolveAtMs!==null&&s.marks.mapAtMs!==null,'readback-marks');
  }else{
    need(s.durationNs===null&&s.slots.every(v=>v.value===null),'no-fabricated-time');
    if(s.status==='off')need(s.mode==='off'&&!s.lifecycle.resolveSubmitted&&!s.lifecycle.mapCompleted&&
      s.slots.every(v=>v.declared+v.encoded+v.submitted===0),'off');
    else need(s.observationFailure!==null||s.renderFailure!==null,'failure-reason');
    if(s.request!==null)need(equal(s.request,request)&&s.request.requestIdentity===captured.requestIdentity,'failed-request');
  }
  return s;
}

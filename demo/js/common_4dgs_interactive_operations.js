// Finite operation-end admission. The existing scheduler owns the only RAF.
export const INTERACTIVE_INPUT_POLICY = 'interactive-operation-end-v1';
export class InteractiveSuperseded extends Error {
  constructor(stage) { super(`interactive:superseded:${stage}`); this.name='InteractiveSuperseded'; }
}
export function createInteractiveOperations({ invalidate, snapshot, schedule, isBusy, restore=null, committed=null,
  now = () => performance.now(), setTimer = setTimeout, clearTimer = clearTimeout }) {
  let pointer=false, wheel=false, time=false, timer=null, pending=null, active=null, primary=null, disposed=false;
  let commits=0, admitted=0, cancelled=0, last=null;
  let inputChangeSequence=0, lastInputChange=null, inputEndAtMs=null;
  const clear = () => { if(timer!==null)clearTimer(timer); timer=null; };
  const editing = () => pointer||wheel||time;
  function invalidateFor(kind,event=null) {
    lastInputChange=Object.freeze({sequence:++inputChangeSequence,kind,event,atMs:now()});
    invalidate();
  }
  const generations = value => value ? {
    revision:value.revision??null,controlsGeneration:value.controlsGeneration??null,
    inputGeneration:value.inputGeneration??null
  } : null;
  function fail(error) {
    if(!primary)primary={name:String(error?.name??'Error').slice(0,80),message:String(error?.message??error).slice(0,800)};
    clear();pending=null;invalidateFor('failure');
  }
  function flush() {
    if(disposed||primary||editing()||active||isBusy()||!pending)return;
    active=pending;pending=null;
    // A snapshot is passed intact, not replaced by mutable latest camera at RAF.
    schedule(active);
  }
  function commit(reason) {
    if(disposed||primary||editing())return;
    try { pending=Object.freeze({policy:INTERACTIVE_INPUT_POLICY, snapshot:snapshot(),reason,committedAtMs:now(),sequence:++commits,inputChangeSequence,
      inputEndAtMs:['pointer-end','wheel-end','time-end'].includes(reason)?inputEndAtMs:null});
      committed?.(pending.snapshot); }
    catch(error){fail(error);throw error;}
    flush();
  }
  function begin(kind) {
    if(disposed||primary)return;
    invalidateFor(kind==='wheel'?'wheel-start':kind==='time'?'time-start':'pointer-start');pending=null;
    if(kind==='wheel'){wheel=true;clear();}else if(kind==='time')time=true;else pointer=true;
  }
  function end(kind) {
    if(disposed||primary)return;
    inputEndAtMs=now();
    if(kind==='wheel') {
      clear();timer=setTimer(()=>{timer=null;wheel=false;if(!editing())commit('wheel-end');},150);
    } else if(kind==='time'){time=false;if(!editing())commit('time-end');}
    else {pointer=false;if(!editing())commit('pointer-end');}
  }
  function cancel(kind='explicit-cancel',event=null) {clear();pointer=false;wheel=false;time=false;pending=null;invalidateFor(kind,event);}
  function cancelInput(event=null) {
    // An idle focus notification is not an unfinished input operation. In
    // particular, wheel remains editing while its quiet-period timer is pending.
    if(!editing())return;
    cancel('input-cancel',['blur','pointercancel','lostpointercapture'].includes(event)?event:null);
    if(restore){try{restore();commit('cancel-restore');}catch(error){fail(error);throw error;}}
  }
  return {
    begin,end,cancel,cancelInput,commit,flush,fail,
    reset() {cancel('reset');commit('reset');},
    admit(request) {
      // Preserve short-circuit order and the single snapshot evaluation. Keep
      // only this terminal's first rejection, not an input/frame event trace.
      let condition=disposed?'disposed':primary?'primary':editing()?'editing':active!==request?'active-request':null;
      let current=null;
      if(!condition) {current=snapshot();if(request.snapshot!==current)condition='snapshot';}
      if(condition) {
        const error=new InteractiveSuperseded('admission');
        error.admissionFailure={condition,committed:generations(request?.snapshot),current:generations(current),
          lastInputChange,inputChangedSinceCommit:request?.inputChangeSequence!==undefined && inputChangeSequence>request.inputChangeSequence};
        throw error;
      }
      admitted++;return request.snapshot;
    },
    settled(request,error=null) {
      if(active!==request)return;
      if(error instanceof InteractiveSuperseded)cancelled++;
      else if(error)fail(error);
      last={sequence:request.sequence,reason:request.reason,status:error?(error instanceof InteractiveSuperseded?'superseded':'error'):'completed',
        committedAtMs:request.committedAtMs,settledAtMs:now(),
        ...(error?.admissionFailure?{admissionFailure:structuredClone(error.admissionFailure)}:{})};
      active=null;flush();
    },
    state() {return {schema:INTERACTIVE_INPUT_POLICY,phase:primary?'failed':editing()?'editing':active||pending?'processing':'idle',
      commits,admitted,cancelled,primary,last,active:active?{sequence:active.sequence,committedAtMs:active.committedAtMs}:null,
      pending:pending?{sequence:pending.sequence,committedAtMs:pending.committedAtMs}:null};},
    dispose() {cancel('dispose');disposed=true;},
  };
}

export function bindInteractiveOperations(controls, operations) {
  const start=e=>operations.begin(e.inputKind??'pointer');
  const end=e=>{if(e.cancelled)operations.cancelInput(e.cancelReason);else if(!e.remainingPointers)operations.end(e.inputKind??'pointer');};
  controls.addEventListener('start',start);controls.addEventListener('end',end);
  return ()=>{controls.removeEventListener('start',start);controls.removeEventListener('end',end);};
}

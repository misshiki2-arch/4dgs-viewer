import {InteractiveSuperseded} from './common_4dgs_interactive_operations.js';

// One admitted frame and one replaceable input. The existing animation loop
// drains this owner; the legacy scheduler's coalescing policy is unchanged.
export function createContinuousOperations({snapshot,remember,restore,schedule,isBusy,
  stopPlayback=()=>{},now=()=>performance.now(),setTimer=setTimeout,clearTimer=clearTimeout}) {
  let pointer=false,wheel=false,time=false,playing=false,timer=null,disposed=false;
  let epoch=0,sequence=0,active=null,pending=null,lastInput=null,lastPreview=null,primary=null;
  let admitted=0,coalesced=0,presentations=0,last=null,stopAt=null;
  const editing=()=>pointer||wheel||time;
  const stamp=()=>{try{const n=now();return Number.isFinite(n)?n:null;}catch{return null;}};
  const clear=()=>{if(timer!==null)clearTimer(timer);timer=null;};
  function sample(reason,force=false) {
    if(disposed||primary)return;
    const value=snapshot({dragActive:pointer||wheel,isPlaying:playing});
    const preview=editing()||playing;
    if(!force&&value===lastInput&&preview===lastPreview)return;
    if(pending)coalesced++;
    lastInput=value;lastPreview=preview;
    pending=Object.freeze({snapshot:value,epoch,sequence:++sequence,preview,reason,sampledAtMs:stamp(),stopAtMs:stopAt});
  }
  function barrier(reason) {epoch++;pending=null;stopAt=stamp();sample(reason,true);}
  function fail(error) {
    if(!primary)primary={name:String(error?.name??'Error').slice(0,80),message:String(error?.message??error).slice(0,512)};
    epoch++;clear();pending=null;
  }
  const owner={
    sample,
    begin(kind) {
      if(disposed||primary)return;
      if(!editing())remember();
      if(kind==='wheel'){wheel=true;clear();}else if(kind==='time')time=true;else pointer=true;
      sample('input-start');
    },
    end(kind) {
      if(disposed||primary)return;
      const finish=()=>{if(!editing()&&!playing)barrier('input-end');else sample('input-end');};
      if(kind==='wheel'){clear();timer=setTimer(()=>{timer=null;wheel=false;finish();},150);}
      else {if(kind==='time')time=false;else pointer=false;finish();}
    },
    setPlaying(value) {
      if(disposed||primary||playing===!!value)return;
      playing=!!value;
      if(playing)sample('play');else barrier('stop');
    },
    cancelInput() {
      // Playback ticks and an idle blur are not unfinished manual edits.
      if(disposed||primary||!editing())return false;
      clear();pointer=false;wheel=false;time=false;playing=false;stopPlayback();
      try{restore();barrier('cancel-restore');}catch(error){fail(error);throw error;}
      return true;
    },
    reset(resetInput) {
      clear();pointer=false;wheel=false;time=false;playing=false;stopPlayback();
      try{resetInput();barrier('reset');}catch(error){fail(error);throw error;}
    },
    commit(reason='commit'){if(disposed||primary)return;barrier(reason);},
    tick(){if(disposed||primary)return;try{sample('tick');owner.flush();}catch(error){fail(error);throw error;}},
    flush() {
      if(disposed||primary||active||!pending||isBusy())return;
      active=pending;pending=null;admitted++;
      try{schedule(active);}catch(error){fail(error);active=null;throw error;}
    },
    admit(operation) {
      if(!owner.current(operation)||operation!==active)throw new InteractiveSuperseded('continuous-admission');
      return operation.snapshot;
    },
    current(operation){return !!operation&&!disposed&&!primary&&operation.epoch===epoch;},
    confirmed(operation){return owner.current(operation)&&!editing()&&!playing&&!pending&&
      operation.snapshot===lastInput&&!operation.preview;},
    presented(operation) {
      owner.admit(operation);presentations++;
      return owner.confirmed(operation);
    },
    settled(operation,error=null) {
      if(active!==operation)return;
      if(error&&!(error instanceof InteractiveSuperseded))fail(error);
      last={sequence:operation.sequence,status:error?(error instanceof InteractiveSuperseded?'superseded':'failed'):'completed',
        sampledAtMs:operation.sampledAtMs,settledAtMs:stamp(),stopAtMs:stopAt};
      active=null;
    },
    fail,
    state(){return {schema:'continuous-operations-v1',epoch,sequence,editing:editing(),dragActive:pointer||wheel,playing,
      phase:primary?'failed':editing()?'editing':playing?'playing':active||pending?'processing':'idle',primary,
      active:active?{sequence:active.sequence}:null,pending:pending?{sequence:pending.sequence}:null,
      admitted,coalesced,presentations,last};},
    dispose(){clear();disposed=true;epoch++;pending=null;}
  };
  return owner;
}

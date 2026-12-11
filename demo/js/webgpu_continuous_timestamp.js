// One optional acquisition, separate from normal execution resource ownership.
import {createFrameResourceOwner} from './webgpu_submission_cleanup.js';
import {deviceLifetime} from './webgpu_device_lifetime.js';
import {equalInteractive as equal} from './common_4dgs_interactive_camera.js';
import {detailTerminal,verifyContinuousDetail} from './common_4dgs_continuous_detail.js';
import {GPU_BOUNDARIES_SCHEMA,GPU_BOUNDARIES,gpuDurations,gpuObservationCheck as need} from './common_4dgs_gpu_boundaries.js';
const handles=new WeakMap();
const clone=structuredClone;
const reason=e=>String(e?.message??e).slice(0,300);
export function timestampHandle(handle,device) {
  const record=handle&&handles.get(handle);
  if(!record)return null;
  if(record.device!==device){record.fail('device-mismatch');return null;}
  return record.valid()?handle:null;
}
export const gpuObservationIdle=s=>s?.readOnlySnapshot===true&&!s.productionFrameInFlight&&!s.renderPending&&
  !s.queuedRequest&&!s.needsRenderAgain&&s.pendingRequestCount===0;

// Pop scopes synchronously, before yielding. These scopes must not surround a
// frame's awaits or overlap its resource owner's scope stack.
function scoped(device,fn) {
  const pending=[];let count=0,result,error;
  try {for(const filter of ['out-of-memory','validation']){device.pushErrorScope(filter);count++;}result=fn();}
  catch(e){error=e;}
  finally {while(count--){try{pending.push(Promise.resolve(device.popErrorScope()));}catch(e){pending.push(Promise.reject(e));}}}
  return Promise.allSettled(pending).then(rows=>{
    if(error)throw error;
    need(rows.every(r=>r.status==='fulfilled'&&!r.value),'gpu-scope');return result;
  });
}
export function createContinuousGpuObservation({session,getResource,snapshot,now=()=>performance.now()}) {
  let current=null,newest=null,latest=null,job=Promise.resolve(null),preparing=false;
  const discard=s=>{s.durationNs=null;s.slots.forEach(v=>v.value=null);};
  const fail=(s,e)=>{s.observationFailure??=reason(e);s.status='invalid';discard(s);};
  const mark=(s,k)=>{const v=now();need(Number.isFinite(v)&&v>=0,'clock');s.marks[k]=v;};
  const safe=(r,fn)=>{try{return fn();}catch(e){fail(r.s,e);return null;}};
  const publish=r=>{if(newest!==r||!r.finished)return;try{latest=clone(r.s);}catch(e){fail(r.s,e);latest=null;}};
  function retire(r) {
    if(r.retirement)return r.retirement;
    r.retirement=(async()=>{
    try {await r.owner?.release();r.s.lifecycle.retirement=r.owner?'released':'unused';}
    catch(e){r.s.lifecycle.retirement=deviceLifetime(r.device).queueUnknown?'unknown':'released';fail(r.s,e);}
    if(r.device&&deviceLifetime(r.device).queueUnknown&&!deviceLifetime(r.device).lost){
      r.s.lifecycle.retirement='unknown';
      deviceLifetime(r.device).subscribe(()=>{r.s.lifecycle.retirement='released';if(r.finished&&current===r)current=null;publish(r);});
    }
    r.released=true;
    })();return r.retirement;
  }
  function handleFor(r) {
    const s=r.s;
    const active=()=>current===r&&!r.recovery&&!r.released;
    const handle={
      writes(index){if(!active())return {};return safe(r,()=>{need(!s.observationFailure&&s.request&&r.query,'not-bound');
        const slot=s.slots[index];need(slot&&slot.declared===0,'duplicate-slot');slot.declared=1;
        return {timestampWrites:{querySet:r.query,[index===0||index===2?'beginningOfPassWriteIndex':'endOfPassWriteIndex']:index}};
      })??{};},
      encoded(index){if(!active())return;safe(r,()=>{const slot=s.slots[index];need(slot.declared===1&&slot.encoded===0,'encode-slot');slot.encoded=1;});},
      submitted(index){if(!active())return;safe(r,()=>{const slot=s.slots[index];need(slot.encoded===1&&slot.submitted===0,'submit-slot');
        slot.submitted=1;r.owner.submitted([r.query]);});},
      terminalCompleted(){if(!active()||s.lifecycle.terminalCompleted)return;safe(r,()=>{s.lifecycle.terminalCompleted=true;r.owner.completed([r.query]);});}
    };
    handles.set(handle,{device:r.device,fail:e=>{if(active())fail(s,e);},valid:()=>active()&&!s.observationFailure&&s.request!==null});
    return Object.freeze(handle);
  }
  function recover(r) {
    if(r.recovery)return r.recovery;
    r.recovery=(async()=>{
    await retire(r);
    if((r.cancelled||r.s.observationFailure||r.s.renderFailure)&&['off','complete','resolution-limited'].includes(r.s.status))r.s.status='invalid';
    if(!['complete','resolution-limited'].includes(r.s.status))discard(r.s);
    safe(r,()=>mark(r.s,'finishedAtMs'));r.finished=true;publish(r);
    if(current===r&&r.s.lifecycle.retirement!=='unknown')current=null;
    return newest===r?latest:null;
    })();return r.recovery;
  }
  async function collect(r) {
    const s=r.s;
    try {
      need(current===r&&!r.cancelled&&!s.observationFailure&&!s.renderFailure,'not-observable');
      if(!gpuObservationIdle(snapshot())){s.status='skipped';s.observationFailure='scheduler-busy';return;}
      const resource=getResource();need(resource?.device===r.device&&resource.session===session,'device-session');
      if(s.mode==='off'){s.status='off';return;}
      need(s.lifecycle.terminalCompleted&&s.slots.every(v=>v.declared===1&&v.encoded===1&&v.submitted===1),'four-submitted');
      need(!deviceLifetime(r.device).lost&&!deviceLifetime(r.device).queueUnknown,'device-unavailable');
      // All GPU calls and their scope pops happen before the first await here.
      await scoped(r.device,()=>{
        const encoder=r.device.createCommandEncoder({label:'continuous-gpu-observation'});
        encoder.resolveQuerySet(r.query,0,4,r.resolve,0);
        encoder.copyBufferToBuffer(r.resolve,0,r.map,0,32);
        const commands=encoder.finish();r.owner.submitted();s.lifecycle.resolveSubmitted=true;mark(s,'resolveAtMs');
        r.device.queue.submit([commands]);
      });
      await r.map.mapAsync(GPUMapMode.READ,0,32);
      let values;
      try {values=Array.from(new BigUint64Array(r.map.getMappedRange(0,32).slice(0)),v=>v.toString());}
      finally {r.map.unmap();}
      s.lifecycle.mapCompleted=true;r.owner.completed();mark(s,'mapAtMs');
      need(current===r&&!r.cancelled&&!s.observationFailure&&!s.renderFailure,'observation-invalidated');
      need(!s.lifecycle.overlap&&!deviceLifetime(r.device).lost,'overlap-or-loss');
      const durations=gpuDurations(values);
      s.slots.forEach((slot,i)=>slot.value=values[i]);s.durationNs=durations;
      s.status=Object.values(durations).includes('0')?'resolution-limited':'complete';
    }catch(e){if(!s.observationFailure)fail(s,e);}
    finally {
      if(!['complete','resolution-limited'].includes(s.status))discard(s);
      await recover(r);
    }
    return latest;
  }
  const api={
    async prepare(mode,metadata){
      need(!current&&!preparing,'observation-busy');need(['off','on'].includes(mode),'mode');
      need(gpuObservationIdle(snapshot()),'prepare-idle');
      need(typeof metadata?.acquisition==='string'&&['cpu-transport','webgpu'].includes(metadata.executionKind)&&
        typeof metadata.sourceAuthority==='string'&&typeof metadata.deliveryIdentity==='string'&&JSON.stringify(metadata).length<=4096,'metadata');
      const resource=getResource();need(resource&&resource.session===session,'production-session');
      const s={schema:GPU_BOUNDARIES_SCHEMA,accepted:false,mode,status:'unavailable',captured:null,metadata:clone(metadata),
        capability:clone(resource.capability),request:null,terminal:null,work:null,host:null,
        slots:GPU_BOUNDARIES.map((boundary,index)=>({index,boundary,declared:0,encoded:0,submitted:0,value:null})),durationNs:null,
        lifecycle:{prepared:false,armed:false,terminalCompleted:false,appSettled:false,schedulerSettled:false,
          resolveSubmitted:false,mapCompleted:false,overlap:false,retirement:'unused'},
        marks:Object.fromEntries(['preparedAtMs','armedAtMs','appSettledAtMs','schedulerSettledAtMs','resolveAtMs','mapAtMs','finishedAtMs'].map(k=>[k,null])),
        renderFailure:null,observationFailure:null};
      const r={s,device:resource.device,owner:null,query:null,resolve:null,map:null,handle:null,released:false,
        cancelled:false,finished:false,retirement:null,recovery:null};
      current=r;newest=r;latest=null;preparing=true;
      try {
        need(resource.device&&!deviceLifetime(resource.device).lost&&!deviceLifetime(resource.device).queueUnknown,'device-unavailable');
        need(s.capability.status==='enabled'&&s.capability.deviceEnabled,'feature-not-enabled');
        if(mode==='on'){
          r.owner=createFrameResourceOwner(r.device);s.lifecycle.retirement='held';
          await scoped(r.device,()=>{
            r.query=r.device.createQuerySet({type:'timestamp',count:4,label:'continuous-gpu-boundaries'});r.owner.adopt([r.query]);
            r.resolve=r.owner.createBuffer({label:'continuous-gpu-resolve',size:32,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});
            r.map=r.owner.createBuffer({label:'continuous-gpu-map',size:32,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
          });
        }
        need(!r.cancelled&&!s.observationFailure&&gpuObservationIdle(snapshot())&&!s.lifecycle.overlap,'prepare-interrupted');
        s.lifecycle.prepared=true;mark(s,'preparedAtMs');s.status=mode==='off'?'off':'invalid';
        r.handle=mode==='on'?handleFor(r):null;
      }catch(e){
        if(!s.observationFailure){s.status=s.capability.status==='enabled'?'failed':'unavailable';s.observationFailure=reason(e);}
        await retire(r);if(r.cancelled)job=recover(r);
      }
      finally{preparing=false;}
      return clone(s.capability);
    },
    arm(captured){
      const r=current;need(r&&!preparing&&!r.cancelled&&!r.recovery&&!r.s.lifecycle.armed,'arm-state');
      try{
        const b=captured?.boundary,s=snapshot();
        need(captured?.binding?.profile==='adopted-b-continuous'&&!captured.binding.preview&&
          b?.renderPending===true&&!b.requestAnimationFrameCallbackEntered&&!b.renderFrameInvoked&&
          s.renderPending===true&&!s.productionFrameInFlight&&s.pendingRequestCount===1&&!s.queuedRequest&&
          s.activeRequest?.requestIdentity===captured.requestIdentity,'arm-pre-dispatch');
        need(JSON.stringify(captured).length<=65536,'capture-bound');r.s.captured=clone(captured);r.s.lifecycle.armed=true;mark(r.s,'armedAtMs');
      }catch(e){fail(r.s,e);job=recover(r);throw e;}
    },
    bind(token){
      const r=current;if(!r?.s.lifecycle.armed||r.recovery||r.s.request)return null;
      return safe(r,()=>{need(token.requestIdentity===r.s.captured.requestIdentity&&equal(token.binding,r.s.captured.binding)&&
        token.operation.sequence===r.s.captured.admittedSequence,'latch');r.s.request=clone(token.request);
        return r.s.observationFailure?null:r.handle;});
    },
    appSettled({requestIdentity,receipt,host,detail,error}){
      const r=current;if(!r?.s.lifecycle.armed||r.recovery||r.s.captured.requestIdentity!==requestIdentity||r.s.lifecycle.appSettled)return;
      safe(r,()=>{
        r.s.lifecycle.appSettled=true;mark(r.s,'appSettledAtMs');
        r.s.renderFailure=error?reason(error):null;r.s.host=clone(host);
        if(error){r.s.status='failed';return;}
        if(typeof detail==='function')detail=detail();
        verifyContinuousDetail(detail,{captured:r.s.captured,metadata:r.s.metadata,request:r.s.request,receipt,host});
        r.s.terminal=detailTerminal(receipt);r.s.work=clone(detail.work);
      });
    },
    schedulerSettled(requestIdentity){
      const r=current;if(!r?.s.lifecycle.armed||r.recovery||r.s.captured.requestIdentity!==requestIdentity||r.s.lifecycle.schedulerSettled)return;
      safe(r,()=>{need(r.s.lifecycle.appSettled,'app-not-settled');r.s.lifecycle.schedulerSettled=true;mark(r.s,'schedulerSettledAtMs');});
      // Microtask runs after scheduler finishes its synchronous pending handling.
      job=Promise.resolve().then(()=>collect(r)).catch(e=>{fail(r.s,e);return recover(r);});
    },
    input(){if(current&&(preparing||current.s.lifecycle.resolveSubmitted&&!current.s.lifecycle.mapCompleted))current.s.lifecycle.overlap=true;},
    cancel(){const r=current;if(!r||r.finished||r.cancelled)return;r.cancelled=true;
      if(!r.s.observationFailure)fail(r.s,'cancelled');else discard(r.s);
      // Preparation still owns its scope/allocation continuation. Let it retire
      // after that continuation; an armed frame owns its existing settle path.
      if(!preparing&&!r.s.lifecycle.armed)job=recover(r);
    },
    read:()=>latest===null?null:clone(latest),
    wait:async()=>{await job;return api.read();},
    busy:()=>current!==null
  };
  return Object.freeze(api);
}

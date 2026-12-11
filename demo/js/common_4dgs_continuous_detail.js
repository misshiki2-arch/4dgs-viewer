// Optional request-local host evidence. No GPU handles, history, scheduling or
// rendering decisions. The external arm is observation authorization only.
import {equalInteractive as equal} from './common_4dgs_interactive_camera.js';
import {verifyFullManualLatency} from './common_4dgs_full_manual_latency.js';
export const DETAIL_SCHEMA='continuous-host-detail-v1';
export const DETAIL_SPANS=Object.freeze(['capHost','layoutIssue','layoutWait','layoutFinish',
  'sortHost','sortPrepare','sortIssue','compositeHost','compositePrepare','compositeIssue',
  'terminalQueueWait','terminalErrors','terminalReadback','sharedRelease','terminalCheck',
  'presentationHost','presentationWait','normalRelease','frameRelease']);
export const DETAIL_SUMS=Object.freeze(['sortPipeline','sortFinish','sortSubmit',
  'compositePipeline','compositeFinish','compositeSubmit']);
const WORK=['recordCount','tileCount','referenceCapacity','limitingReferenceBytes','maxComputeWorkgroupsPerDimension',
  'requiredReferenceCount','requiredPaddedReferenceCapacity','maxReferencesPerTile','maxReferenceChunksPerTile',
  'sortCapacityLimit','sortSeedSubmissionCount','sortCompareSubmissionCount','sortValidationSubmissionCount',
  'indirectDispatchCount','chunkQueueSubmitCount'];
const PLAN=['recordCount','tileCount','referenceCapacity','requiredReferenceCount','requiredPaddedReferenceCapacity',
  'maxReferencesPerTile','maxReferenceChunksPerTile','scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount'];
const need=(ok,why)=>{if(!ok)throw Error('continuous-detail:'+why);};
const keys=(v,ks)=>v&&Object.keys(v).sort().join() === [...ks].sort().join();
const time=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const copy=structuredClone;
const select=(v,ks)=>Object.fromEntries(ks.map(k=>[k,v[k]]));
const branded=new WeakSet();
export const continuousDetailSink=value=>branded.has(value)?value:null;
export function detailTerminal(r){
  return copy({generation:r.productionIdentity.productionGeneration,presentedGeneration:r.productionIdentity.presentedGeneration,
    terminalAtMs:r.terminalAtMs,presentedAtMs:r.presentedAtMs,terminalVerified:r.terminalVerified,
    plan:select(r.executionPlan,PLAN),completion:r.executionPlan.executionCompletionContract.executionCompletionReady,
    coverage:select(r.fullCoverage,['evaluatedRecords','duplicateRows','missingRows','outOfRangeRows','verified']),
    allocation:r.allocation,capAllocation:r.capAllocation,hostChunkCount:r.hostChunkCount});
}

// Reader validation is never a render gate. Expected is captured BEFORE latch;
// receipt is the independently saved same-request terminal, not the latest frame.
export function verifyContinuousDetail(s,{captured,metadata,request,receipt,host}) {
  need(keys(s,['schema','clockDomain','status','captured','metadata','request','host','spans','sums','work',
    'layoutWork','terminal','renderFailure','observationFailure']),'fields');
  need(s.schema===DETAIL_SCHEMA&&s.clockDomain==='page-performance-now'&&s.status==='complete'&&
    s.renderFailure===null&&s.observationFailure===null,'complete');
  need(equal(s.captured,captured)&&equal(s.metadata,metadata)&&equal(s.request,request)&&
    equal(s.host,host)&&equal(receipt.request,request)&&equal(request.binding,captured.binding)&&
    request.requestIdentity===captured.requestIdentity,'request');
  need(captured.boundary?.renderPending===true&&captured.boundary.requestAnimationFrameCallbackEntered===false&&
    captured.boundary.renderFrameInvoked===false,'pre-render');
  verifyFullManualLatency(host.host,request,receipt);
  const h=host.host,m=h.marks,t=s.terminal;
  need(host.schema==='adopted-continuous-latency-v1'&&h.operationSequence===captured.admittedSequence&&
    m.committedAtMs===captured.sampledAtMs&&host.inputSampleToPresentedMs===m.presentedAtMs-captured.sampledAtMs&&
    host.admissionToPresentedMs===m.presentedAtMs-m.frameStartedAtMs&&
    host.stopToConfirmedMs===(!request.binding.preview&&captured.stopAtMs!==null?m.presentedAtMs-captured.stopAtMs:null),'outer');
  need(equal(t,detailTerminal(receipt))&&t.generation===captured.expectedGeneration&&t.generation===t.presentedGeneration&&
    t.terminalVerified===true&&t.completion===true,'terminal');
  need(keys(s.spans,DETAIL_SPANS)&&keys(s.sums,DETAIL_SUMS),'timing-fields');
  for(const k of DETAIL_SPANS){const v=s.spans[k];
    if(k==='capHost'&&!t.capAllocation.enabled){need(equal(v,{status:'not-applicable',startMs:null,endMs:null}),'cap-na');continue;}
    need(keys(v,['status','startMs','endMs'])&&v.status==='complete'&&time(v.startMs)&&time(v.endMs)&&
      v.startMs>=m.nativeEnteredAtMs&&v.endMs>=v.startMs&&v.endMs<=m.settledAtMs,'span:'+k);
  }
  const chain=names=>{let prev=m.nativeEnteredAtMs;for(const k of names){const v=s.spans[k];
    if(v.status==='not-applicable')continue;need(v.startMs>=prev,'order:'+k);prev=v.endMs;}};
  chain(['capHost','layoutIssue','layoutWait','layoutFinish','sortHost','compositeHost','terminalQueueWait',
    'terminalErrors','terminalReadback','sharedRelease','terminalCheck','presentationHost','normalRelease','frameRelease']);
  const inside=(child,parent)=>{const a=s.spans[child],b=parent;
    need(a.startMs>=b.startMs&&a.endMs<=b.endMs,'containment:'+child);};
  for(const group of [['sortHost','sortPrepare','sortIssue'],['compositeHost','compositePrepare','compositeIssue']]){
    inside(group[1],s.spans[group[0]]);inside(group[2],s.spans[group[0]]);chain(group.slice(1));
  }
  inside('presentationWait',s.spans.presentationHost);
  for(const k of ['layoutIssue','layoutWait','layoutFinish'])inside(k,h.spans.globalLayoutHost);
  for(const k of ['sortHost','compositeHost','terminalQueueWait','terminalErrors','terminalReadback',
    'sharedRelease','terminalCheck','presentationHost','normalRelease'])inside(k,h.spans.globalCompositeAndPresentationHost);
  need(s.spans.terminalCheck.startMs>=m.terminalAtMs&&s.spans.presentationHost.endMs<=m.presentedAtMs&&
    s.spans.normalRelease.startMs>=m.presentedAtMs,'presentation-marks');
  for(const prefix of ['sort','composite']){let total=0;for(const suffix of ['Pipeline','Finish','Submit']){
    const v=s.sums[prefix+suffix];need(keys(v,['count','totalMs'])&&Number.isSafeInteger(v.count)&&v.count>0&&time(v.totalMs),'sum');total+=v.totalMs;}
    const v=s.spans[prefix+'Issue'];need(total<=v.endMs-v.startMs,'negative-residual');
  }
  const w=s.work,b=request.binding,K=Math.ceil(b.selection.sourceRecords/b.config.stride),M=Math.min(K,b.config.maxVisible);
  need(keys(w,WORK)&&WORK.every(k=>Number.isSafeInteger(w[k])&&w[k]>=0),'work');
  const C=w.referenceCapacity,T=Math.ceil(b.output.width/16)*Math.ceil(b.output.height/16),W=w.maxComputeWorkgroupsPerDimension;
  need(w.recordCount===K&&b.selection.candidateCount===K&&b.selection.visibleLimit===M&&W>0&&w.tileCount===T&&
    C===Math.max(1,Math.min(Math.floor(w.limitingReferenceBytes/16),K*T)),'capacity');
  const levels=Math.ceil(Math.log2(C)),batches=Math.ceil(C/(64*W)),chunks=Math.ceil(Math.min(K,C)/64),per=Math.max(1,Math.floor(W/(4*T)));
  need(w.sortCapacityLimit===2**levels&&w.sortSeedSubmissionCount===batches&&w.sortValidationSubmissionCount===batches&&
    w.sortCompareSubmissionCount===batches*levels*(levels+1)/2&&w.indirectDispatchCount===chunks&&
    w.chunkQueueSubmitCount===Math.ceil(chunks/per)&&t.hostChunkCount===chunks,'issued');
  need(keys(s.layoutWork,['countSubmissionCount','scatterSubmissionCount'])&&
    Object.values(s.layoutWork).every(n=>n===Math.ceil(K/Math.max(1,Math.floor(64*W/T)))),'layout-work');
  need(PLAN.every(k=>Number.isSafeInteger(t.plan[k])&&t.plan[k]>=0)&&
    [...WORK.filter(k=>PLAN.includes(k))].every(k=>t.plan[k]===w[k]),'plan-work');
  const R=w.requiredReferenceCount,P=w.requiredPaddedReferenceCapacity;
  need(R<=P&&P<=C&&w.maxReferencesPerTile<=Math.min(R,M,C)&&
    w.maxReferenceChunksPerTile===Math.ceil(w.maxReferencesPerTile/64)&&
    (R!==0||P===0&&w.maxReferencesPerTile===0)&&
    ['scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount'].every(k=>t.plan[k]===R),'effective-work');
  need(t.coverage.verified===true&&t.coverage.evaluatedRecords===K&&
    ['duplicateRows','missingRows','outOfRangeRows'].every(k=>t.coverage[k]===0),'coverage');
  const sortCount=batches*(levels*(levels+1)/2+2),compositeCount=w.chunkQueueSubmitCount+3;
  for(const [p,n]of [['sort',sortCount],['composite',compositeCount]]){
    need(s.sums[p+'Finish'].count===n&&s.sums[p+'Submit'].count===n,'submit-count');
  }
  need(s.sums.sortPipeline.count===(levels?3:2)&&s.sums.compositePipeline.count===4,'pipeline-count');
  return s;
}

export function createContinuousDetail(captured,metadata,now=()=>performance.now()) {
  const s={schema:DETAIL_SCHEMA,clockDomain:'page-performance-now',status:'incomplete',captured:null,metadata:null,
    request:null,host:null,spans:Object.fromEntries(DETAIL_SPANS.map(k=>[k,{status:'not-reached',startMs:null,endMs:null}])),
    sums:Object.fromEntries(DETAIL_SUMS.map(k=>[k,{count:0,totalMs:0}])),work:null,layoutWork:null,terminal:null,
    renderFailure:null,observationFailure:null};
  let closed=false,lastClock=-1,receipt=null;const running={};
  const guard=fn=>{try{need(!closed,'closed');fn();}catch(e){s.observationFailure??=String(e?.message??e).slice(0,240);s.status='invalid';}};
  const clock=()=>{const n=now();need(time(n)&&n>=lastClock,'clock');lastClock=n;return n;};
  guard(()=>{s.captured=copy(captured);s.metadata=copy(metadata);});
  const sink={
    start(k){guard(()=>{need(DETAIL_SPANS.includes(k)&&s.spans[k].status==='not-reached','start');s.spans[k]={status:'incomplete',startMs:clock(),endMs:null};});},
    end(k){guard(()=>{need(s.spans[k]?.status==='incomplete','end');s.spans[k].endMs=clock();s.spans[k].status='complete';});},
    skip(k){guard(()=>{need(k==='capHost'&&s.spans[k].status==='not-reached','skip');s.spans[k].status='not-applicable';});},
    beginSum(k){guard(()=>{need(DETAIL_SUMS.includes(k)&&running[k]===undefined,'sum-start');running[k]=clock();});},
    endSum(k){guard(()=>{need(running[k]!==undefined,'sum-end');s.sums[k].totalMs+=clock()-running[k];s.sums[k].count++;delete running[k];});},
    work(w){guard(()=>{need(s.work===null,'duplicate-work');s.work=copy(w);});},
    layout(w){guard(()=>{need(s.layoutWork===null,'duplicate-layout');s.layoutWork=copy(select(w,['countSubmissionCount','scatterSubmissionCount']));});},
    bind(token){guard(()=>{need(!s.request&&token.requestIdentity===s.captured.requestIdentity&&
      equal(token.binding,s.captured.binding)&&token.operation.sequence===s.captured.admittedSequence,'bind');s.request=copy(token.request);});},
    presented(r){guard(()=>{need(!receipt&&equal(r.request,s.request),'receipt');s.terminal=detailTerminal(r);receipt=r;});},
    finish(host,error){guard(()=>{s.host=copy(host);s.renderFailure=error?{name:String(error.name).slice(0,80),message:String(error.message).slice(0,240)}:null;
      if(error){s.status='failed';return;}need(!Object.keys(running).length,'unfinished-sum');need(!s.observationFailure,'observation-failed');
      s.status='complete';verifyContinuousDetail(s,{captured:s.captured,metadata:s.metadata,request:s.request,receipt,host});});
      closed=true;receipt=null;return sink.snapshot();},
    snapshot(){try{return copy(s);}catch{ return {schema:DETAIL_SCHEMA,status:'invalid',observationFailure:'snapshot'};}}
  };branded.add(sink);return Object.freeze(sink);
}

let armed=null,latest=null;
export function armContinuousDetail(captured,metadata){
  need(!armed,'already-armed');need(captured?.binding?.profile==='adopted-b-continuous'&&
    typeof captured.requestIdentity==='string'&&Number.isSafeInteger(captured.expectedGeneration)&&captured.expectedGeneration>0&&
    Number.isSafeInteger(captured.admittedSequence)&&typeof metadata?.acquisition==='string'&&metadata.acquisition.length<=120&&
    ['cpu-transport','webgpu'].includes(metadata.executionKind)&&typeof metadata.sourceAuthority==='string'&&
    typeof metadata.deliveryIdentity==='string','arm');
  need(JSON.stringify({captured,metadata}).length<=65536,'bound');armed=copy({captured,metadata});latest=null;
}
export function takeContinuousDetail(operation,frame,now){
  if(!armed||armed.captured.requestIdentity!==frame.requestIdentity)return null;
  const a=armed;armed=null;return createContinuousDetail(a.captured,a.metadata,now);
}
export function publishContinuousDetail(value){latest=value;}
export function readContinuousDetail(){return latest===null?null:structuredClone(latest);}
export function resetContinuousDetail(){armed=null;latest=null;}

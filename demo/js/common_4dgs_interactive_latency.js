// Host wall clocks only. No GPU work, timers, semantic input or render decision.
export const INTERACTIVE_LATENCY_SCHEMA = 'interactive-operation-latency-v2';
export const LATENCY_SPANS = Object.freeze(['stateHost','stateQueueWait','tileHost','tileQueueWait',
  'layoutHost','sortHost','compositeHost','terminalQueueWait','terminalReadback']);
const MARKS = ['inputEndAtMs','committedAtMs','requestIssuedAtMs','frameStartedAtMs',
  'nativeEnteredAtMs','terminalAtMs','presentedAtMs','settledAtMs'];
const WORK = ['recordCount','tileCount','referenceCapacity','limitingReferenceBytes',
  'maxComputeWorkgroupsPerDimension','requiredReferenceCount','requiredPaddedReferenceCapacity',
  'maxReferencesPerTile','maxReferenceChunksPerTile','sortCapacityLimit',
  'sortSeedSubmissionCount','sortCompareSubmissionCount','sortValidationSubmissionCount',
  'indirectDispatchCount','chunkQueueSubmitCount'];
const check=(ok,why)=>{if(!ok)throw Error('interactive-latency:'+why);};
const time=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const copy=v=>JSON.parse(JSON.stringify(v));
const exactKeys=(v,keys)=>v&&Object.keys(v).sort().join() === [...keys].sort().join();

// Independent saved-record validation. Rendering never depends on this result.
export function verifyInteractiveLatency(value, {operation,expected,receipt}) {
  check(value?.schema===INTERACTIVE_LATENCY_SCHEMA&&value.status==='complete'&&
    value.renderStatus==='completed'&&value.clockDomain==='page-performance-now'&&value.failure===null,'schema');
  check(value.operationSequence===operation.sequence&&value.reason===operation.reason&&
    value.requestIdentity===expected.requestIdentity&&value.cameraIdentity===expected.cameraIdentity&&
    receipt.requestIdentity===value.requestIdentity&&receipt.cameraIdentity===value.cameraIdentity&&
    value.productionGeneration===receipt.productionIdentity.productionGeneration&&
    value.presentedGeneration===value.productionGeneration&&
    value.presentedGeneration===receipt.productionIdentity.presentedGeneration,'binding');
  for(const frame of [receipt.productionIdentity.productionFrameIdentity,receipt.productionIdentity.presentedFrameIdentity])
    check(frame.generation===value.productionGeneration&&frame.compositingRequestIdentity===value.requestIdentity&&
      frame.cameraIdentity===value.cameraIdentity,'frame-generation');
  const m=value.marks;
  check(exactKeys(m,MARKS)&&exactKeys(value.spans,LATENCY_SPANS)&&exactKeys(value.work,WORK),'fields');
  check(m.committedAtMs===operation.committedAtMs&&m.settledAtMs===operation.settledAtMs&&
    m.terminalAtMs===receipt.terminalAtMs&&m.presentedAtMs===receipt.presentedAtMs,'existing-clocks');
  const ordered=MARKS.slice(1).map(k=>m[k]);
  check(ordered.every(time)&&ordered.every((v,i)=>!i||v>=ordered[i-1]),'mark-order');
  if(['pointer-end','wheel-end'].includes(value.reason))
    check(time(m.inputEndAtMs)&&m.inputEndAtMs<=m.committedAtMs,'input-end');
  else check(m.inputEndAtMs===null,'unexpected-input-end');
  let previous=m.nativeEnteredAtMs;
  for(const key of LATENCY_SPANS){const span=value.spans[key];
    check(exactKeys(span,['startMs','endMs'])&&time(span.startMs)&&time(span.endMs)&&
      span.startMs>=previous&&span.endMs>=span.startMs&&span.endMs<=m.terminalAtMs,'span:'+key);
    previous=span.endMs;
  }
  const w=value.work;
  check(WORK.every(k=>Number.isSafeInteger(w[k])&&w[k]>=0),'work-integer');
  // The caller supplies the independently verified pre-render request (the saved
  // consumer also binds it to its candidate). Do not derive N from work itself:
  // adjacent counts can produce the same chunk count and allocation capacity.
  const selection=expected.binding?.provenance?.selection;
  check(Number.isSafeInteger(selection?.start)&&selection.start>=0&&
    Number.isSafeInteger(selection?.count)&&selection.count>0&&
    Number.isSafeInteger(selection.start+selection.count)&&w.recordCount===selection.count&&
    receipt.input?.provenance?.selection?.start===selection.start&&
    receipt.input?.provenance?.selection?.count===selection.count,'input-record-count');
  const C=w.referenceCapacity,R=w.requiredReferenceCount,P=w.requiredPaddedReferenceCapacity,
    W=w.maxComputeWorkgroupsPerDimension,T=w.tileCount;
  check(C>0&&W>0&&T>0&&w.recordCount>0&&R<=P&&P<=C&&
    C===Math.max(1,Math.min(Math.floor(w.limitingReferenceBytes/16),w.recordCount*T))&&
    R===receipt.requiredReferenceCount&&w.maxReferencesPerTile<=Math.min(R,w.recordCount,C)&&
    w.maxReferenceChunksPerTile===Math.ceil(w.maxReferencesPerTile/64)&&
    (R!==0||P===0&&w.maxReferencesPerTile===0),'work-capacity');
  const levels=Math.ceil(Math.log2(C)),batches=Math.ceil(C/(64*W));
  // This finite profile uses 16x16 tiles, four 8x8 workgroups per tile.
  const chunks=Math.ceil(Math.min(selection.count,C)/64),perSubmit=Math.max(1,Math.floor(W/(4*T)));
  check(w.sortCapacityLimit===2**levels&&w.sortSeedSubmissionCount===batches&&
    w.sortValidationSubmissionCount===batches&&w.sortCompareSubmissionCount===batches*levels*(levels+1)/2&&
    w.indirectDispatchCount===chunks&&w.chunkQueueSubmitCount===Math.ceil(chunks/perSubmit),'work-issued');
  return value;
}

export function createInteractiveLatency(operation, frame, now=()=>performance.now()) {
  const state={schema:INTERACTIVE_LATENCY_SCHEMA,status:'incomplete',renderStatus:null,
    operationSequence:operation.sequence,reason:operation.reason,requestIdentity:frame.requestIdentity,
    cameraIdentity:null,productionGeneration:null,presentedGeneration:null,clockDomain:'page-performance-now',
    marks:Object.fromEntries(MARKS.map(k=>[k,null])),
    spans:Object.fromEntries(LATENCY_SPANS.map(k=>[k,null])),work:null,lastStage:'frame-start',failure:null};
  let finalized=false,expected=null,receipt=null;
  // A faulty/missing observation never changes a successful render or its primary error.
  function guarded(action){try{action();}catch(error){state.status='invalid';state.failure??=String(error.message).slice(0,240);}}
  function open(){check(!finalized,'double-finalization');}
  function mark(key,value){open();check(MARKS.includes(key)&&state.marks[key]===null&&time(value),'mark:'+key);state.marks[key]=value;}
  guarded(()=>{
    state.marks.inputEndAtMs=operation.inputEndAtMs??null;
    mark('committedAtMs',operation.committedAtMs);mark('requestIssuedAtMs',frame.requestIssuedAtMs);
    mark('frameStartedAtMs',frame.frameStartedAtMs);
  });
  return Object.freeze({
    matches(op,requestIdentity){return op?.sequence===state.operationSequence&&requestIdentity===state.requestIdentity;},
    bind(token){guarded(()=>{open();check(!expected&&token.requestIdentity===state.requestIdentity,'token');
      expected=copy(token.request);check(expected?.requestIdentity===token.requestIdentity&&
        expected.cameraIdentity===token.cameraIdentity,'token-request');state.cameraIdentity=token.cameraIdentity;});},
    mark(key,value){guarded(()=>mark(key,value===undefined?now():value));},
    start(key){guarded(()=>{open();check(LATENCY_SPANS.includes(key)&&state.spans[key]===null,'start:'+key);
      const at=now();check(time(at),'clock');state.spans[key]={startMs:at,endMs:null};state.lastStage=key;});},
    end(key){guarded(()=>{open();const s=state.spans[key];check(s&&s.endMs===null,'end:'+key);
      const at=now();check(time(at)&&at>=s.startMs,'clock');s.endMs=at;});},
    work(values){guarded(()=>{open();check(state.work===null,'duplicate-work');state.work=copy(values);});},
    presented(normalReceipt){guarded(()=>{open();check(!receipt&&expected&&
      normalReceipt.requestIdentity===expected.requestIdentity&&normalReceipt.cameraIdentity===expected.cameraIdentity,'receipt');
      receipt=copy(normalReceipt);state.productionGeneration=receipt.productionIdentity.productionGeneration;
      state.presentedGeneration=receipt.productionIdentity.presentedGeneration;
      mark('terminalAtMs',receipt.terminalAtMs);mark('presentedAtMs',receipt.presentedAtMs);});},
    finish(last,error=null){guarded(()=>{open();finalized=true;
      check(last?.sequence===state.operationSequence&&last.reason===state.reason,'settled-operation');
      state.marks.settledAtMs=last.settledAtMs;state.renderStatus=last.status;
      if(state.failure)return;
      if(error||last.status!=='completed'){
        state.status=last.status==='superseded'?'superseded':'failed';
        state.failure=String(error?.message??last.status).slice(0,240);return;
      }
      state.status='complete';verifyInteractiveLatency(state,{operation:last,expected,receipt});
    });return copy(state);},
    snapshot(){return copy(state);}
  });
}

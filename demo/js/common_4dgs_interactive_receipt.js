import { buildProductionTileReferenceCapacityContract } from './common_4dgs_production_tile_reference_contracts.js';
const terminalFailures=new WeakMap();
export const interactiveTerminalFailureReason=error=>terminalFailures.get(error)??null;
const check=(ok,reason)=>{if(!ok){const error=Error('interactive:'+reason);terminalFailures.set(error,reason);throw error;}};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const INTERACTIVE_NORMAL_RECEIPT = 'interactive-normal-display-v1';

// Pixel/persistence observations deliberately do not participate in this contract.
export function requireInteractiveTerminal(execution, resources, summary, ordering) {
  const p=execution.executionPlanObserver;
  check(p&&Array.from(execution.compositorSummary).every(Number.isFinite)&&
    Array.from(execution.orderingSummaryRaw).every(Number.isFinite),'terminal-schema');
  const capacity=buildProductionTileReferenceCapacityContract({
    recordCount:resources.recordCount,tileCount:resources.tileCount,allocatedReferenceCapacity:resources.referenceCapacity,
    requiredReferenceCount:p.requiredReferenceCount,requiredPaddedReferenceCapacity:p.requiredPaddedReferenceCapacity,
    writtenReferenceCount:p.scatteredReferenceCount,maxReferencesPerTile:p.maxReferencesPerTile,
    compactOffsetsGenerated:p.compactOffsetTableReady===true,
    executionPlanCompletionReady:p.executionCompletionContract?.executionCompletionReady===true,
    recordAndReferenceCapacitySeparated:true,capacityOverflowDetected:p.capacityOverflowDetected===true,
    capacityOverflowFailClosed:p.capacityOverflowFailClosed===true,silentDropAllowed:false,
    allocationPolicy:'gpu-execution-plan-device-capacity-bounded-reference-allocation'});
  const n=p.requiredReferenceCount;
  check(Number.isSafeInteger(n)&&n>=0&&capacity.tileReferenceCapacityReady===true&&
    execution.boundedExecutionContract?.boundedExecutionReady===true&&
    p.executionCompletionContract?.executionCompletionReady===true&&
    [p.scatteredReferenceCount,p.sortedReferenceCount,p.compositedReferenceCount].every(v=>v===n), 'terminal-completion');
  check(execution.outputPassSubmitted===true&&execution.outputTextureWriteCompleted===true&&
    summary.readOffsetCountTable&& (summary.traversedReferenceList||n===0)&&summary.processedTileCount===resources.tileCount&&
    summary.compositedReferenceCount===n&&summary.overflowCount===0,'terminal-output');
  check(ordering.sortOrderViolationCount===0&&ordering.droppedReferenceCount===0&&
    ordering.overflowReferenceCount===0&&ordering.overflowTileCount===0&&ordering.unsortedFallbackTileCount===0&&
    ordering.sortedReferenceCount===n&&ordering.sourceReferenceCount===n&&
    (n===0||summary.orderAwareCompositorUsed&&summary.depthKeyConsumed&&summary.sortKeyConsumed&&
      summary.orderedReferenceCountMatchesSource&&summary.orderedReferenceCount===n),'terminal-ordering');
  return {capacity,requiredReferenceCount:n,classification:n===0?'zero-reference':'nonzero-reference'};
}

export function verifyInteractiveNormalReceipt(receipt, token) {
  check(receipt?.schema===INTERACTIVE_NORMAL_RECEIPT&&receipt.status==='presented'&&
    receipt.requestIdentity===token.requestIdentity&&receipt.cameraIdentity===token.cameraIdentity&&
    equal(receipt.input,token.binding)&&receipt.pixelObservation==='unobserved'&&receipt.persistenceObservation==='unobserved'&&
    receipt.terminalVerified===true&&receipt.presentation?.queueCompleted===true&&
    receipt.presentation?.validationError===false,'normal-receipt');
  const p=receipt.productionIdentity;
  check(p?.productionGeneration>0&&p.productionGeneration===p.presentedGeneration,'normal-generation');
  for(const f of [p.productionFrameIdentity,p.presentedFrameIdentity])check(f?.cameraIdentity===token.cameraIdentity&&
    f.cameraRevision===token.binding.revision&&f.controlsGeneration===token.binding.controlsGeneration&&
    f.compositingRequestIdentity===token.requestIdentity,'normal-endpoint');
  return receipt;
}

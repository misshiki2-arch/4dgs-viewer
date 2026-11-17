// Fixed full-population scope. Reuse the accepted publication, not a second
// copy of its machine identities or a visibility-derived selection.
import { NORMAL_ADOPTED_SCOPE, NORMAL_SCOPE_IDENTITY } from './common_4dgs_normal_adopted_scope.js';

export const FULL_PROFILE = 'adopted-b-fixed-full';
export const FULL_RECEIPT = 'adopted-full-normal-receipt-v1';
export const FULL_SCOPE_IDENTITY = `${NORMAL_SCOPE_IDENTITY}:fixed-full-v1`;
export const FULL_SCOPE = Object.freeze({...NORMAL_ADOPTED_SCOPE, id:FULL_PROFILE,
  input:Object.freeze({...NORMAL_ADOPTED_SCOPE.input, selection:Object.freeze({
    ...NORMAL_ADOPTED_SCOPE.input.selection, start:0, count:NORMAL_ADOPTED_SCOPE.rows})})});
export const fullCheck = (ok, reason) => {if (!ok) throw Error('full-scene:'+reason);};
const uint = n => Number.isSafeInteger(n) && n > 0 && n <= 0xffffffff;

export function fullScenePlan(recordCount, limits) {
  fullCheck(uint(recordCount) && recordCount < 2**24, 'source-row-precision');
  for (const key of ['maxStorageBufferBindingSize','maxBufferSize','maxComputeWorkgroupsPerDimension',
    'maxTextureDimension2D','maxStorageBuffersPerShaderStage','maxStorageTexturesPerShaderStage','maxSampledTexturesPerShaderStage'])
    fullCheck(uint(limits?.[key]), 'missing-limit:'+key);
  fullCheck(limits.maxStorageBuffersPerShaderStage >= 8, 'storage-bindings');
  const bytes = Math.min(limits.maxStorageBufferBindingSize, limits.maxBufferSize);
  const chunkCapacity = Math.min(Math.floor(bytes/256), 64*limits.maxComputeWorkgroupsPerDimension);
  const texels = recordCount*3, dimension = limits.maxTextureDimension2D;
  // Near-square power-of-two rows simplify addresses; dimensions still derive
  // solely from N and effective limits. A legal non-power-of-two limit works.
  const width = Math.min(dimension, 2**Math.ceil(Math.log2(Math.ceil(Math.sqrt(texels)))));
  const height = Math.ceil(texels/width);
  fullCheck(chunkCapacity > 0 && height <= dimension, 'capacity');
  const peak = Math.min(recordCount,chunkCapacity), coverageWords = Math.ceil(recordCount/32);
  fullCheck(Math.ceil(coverageWords/64)<=limits.maxComputeWorkgroupsPerDimension,'coverage-dispatch-capacity');
  for (const size of [peak*128,peak*48+1024,(coverageWords+4)*4])
    fullCheck(size <= bytes, 'buffer-capacity');
  return Object.freeze({schema:'full-scene-plan-v1',recordCount,chunkCapacity,
    chunkCount:Math.ceil(recordCount/chunkCapacity),peakResidentRecords:peak,
    width,height,texels,textureBytes:width*height*16,coverageWords,
    limits:Object.freeze(Object.fromEntries(['maxStorageBufferBindingSize','maxBufferSize','maxComputeWorkgroupsPerDimension',
      'maxTextureDimension2D','maxStorageBuffersPerShaderStage','maxStorageTexturesPerShaderStage','maxSampledTexturesPerShaderStage']
      .map(k=>[k,limits[k]])))});
}

export function fullChunkRange(plan, ordinal) {
  fullCheck(Number.isInteger(ordinal) && ordinal >= 0 && ordinal < plan.chunkCount, 'chunk-ordinal');
  const start=ordinal*plan.chunkCapacity, count=Math.min(plan.chunkCapacity,plan.recordCount-start);
  return Object.freeze({ordinal,start,count,end:start+count});
}

export function requireFullCoverage(words, plan) {
  fullCheck(words?.length === 4 && words[0] === plan.recordCount && words[1] === 0 &&
    words[2] === 0 && words[3] === 0, 'coverage-terminal');
  return Object.freeze({evaluatedRecords:words[0],duplicateRows:words[1],missingRows:words[2],outOfRangeRows:words[3]});
}

export const FULL_COMPARISON = Object.freeze({width:1280,height:720,orientation:'top-down',
  encoding:'decoded-rgb8-no-gamma-no-resize',maxAbsoluteError:1,pixelsOver1:0,
  regions:Object.freeze({object:[430,190,890,480],overlap:[475,270,815,410],lower:[550,380,735,475]})});

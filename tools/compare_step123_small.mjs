// Finite saved-observation consumer. No GPU or production control path.
import {verifyInteractiveSmallDiagnosticRecord} from '../demo/js/webgpu_interactive_small_diagnostic.js';
import {comparePopulationAlignedSemanticChunkEvidence} from '../demo/js/webgpu_population_aligned_semantic_comparison.js';
import {buildContributionSummaryAtPixel} from '../demo/js/gpu_tile_accumulation_executor.js';
import {PRODUCTION_TILE_EXECUTION_PLAN_WORD as WORD} from '../demo/js/common_4dgs_production_tile_execution_plan_contracts.js';
import {POPULATION_SEMANTIC_STAGE_CONTRACTS,
  POPULATION_SEMANTIC_EVIDENCE_FLOAT_STRIDE as SEMANTIC_STRIDE,
  POPULATION_RASTER_SEMANTIC_COMPANION_FLOAT_STRIDE as RASTER_STRIDE}
  from '../demo/js/common_4dgs_population_semantic_comparison_contracts.js';
const need=(ok,why)=>{if(!ok)throw Error('interactive-small-compare:'+why);};
const tolerance=key=>POPULATION_SEMANTIC_STAGE_CONTRACTS.find(s=>s.key===key).tolerance;
const finiteF32=x=>Number.isFinite(x)&&Math.fround(x)===x;
const auxiliaryScale=Math.fround(.0001);
// Positive, normal f32 operands only. For p=k*d, s=d+p and u=2^-23,
// |fl(p)-p| <= u*p; |fl(d+fl(p))-s| <= u*p + u*(s+u*p).
// One-ULP per-operation enclosure covers separate multiply/add and contraction
// (which omits the product rounding). It is not a single predicted GPU bitstring.
// The tiny double-evaluation guard bounds host arithmetic, not GPU residuals.
// No underflow/overflow, arbitrary reassociation or all-device guarantee is made.
function auxiliaryMatches(z,d) {
  const p=auxiliaryScale*d,s=d+p,u=2**-23;
  const error=u*p+u*(s+u*p)+8*Number.EPSILON*s;
  need(d>1e-6&&p>=2**-126&&finiteF32(d)&&finiteF32(z)&&
    Number.isFinite(error)&&Number.isFinite(Math.fround(s+error)),'auxiliary-domain');
  return Math.abs(z-s)<=error;
}
function compareReferences(o,prepared,e) {
  const refs=o.orderedReferences,n=prepared.indices.length;
  const capacity=o.executionPlan?.[WORD.referenceCapacity];
  need(Number.isSafeInteger(capacity)&&capacity>=Math.max(1,e.refs.length/4)&&capacity<=n*80*45&&
    refs?.length===capacity*4,'reference-capacity');
  const rowValues=new Map();
  for(let tile=0;tile<e.table.length;tile+=4){
    const [offset,count,padded]=e.table.slice(tile,tile+3);
    for(let slot=0;slot<padded;slot++){
      const i=4*(offset+slot),[row,y,z,w]=refs.slice(i,i+4);
      need([row,y,z,w].every(finiteF32),'reference-finite-f32');
      if(slot>=count){need(row===-1&&y===0&&z===0&&w===0,'reference-padding');continue;}
      // Independent row order fixes source mapping, membership and strict ties.
      need(Number.isSafeInteger(row)&&row===e.refs[i],'reference-row-order');
      const expected=prepared.expectedRows[row].expected;
      const depth=expected.stages.cameraDepth.values[0],conic=expected.stages.conic.values[0];
      need(o.raster[row*RASTER_STRIDE]===1&&w===o.raster[row*RASTER_STRIDE+3],'reference-raster-depth');
      need(Math.abs(w-depth)<=tolerance('cameraDepth'),'reference-depth');
      // Semantic conic is a different evaluator dispatch, not the same storage
      // load. Both must pass their independent conic gate; do not demand bits
      // equal across dispatches or widen the shared tolerance to compare them.
      need(o.semantic[row*SEMANTIC_STRIDE]===row&&Math.abs(y-conic)<=tolerance('conic'),'reference-conic');
      need(auxiliaryMatches(z,w),'reference-auxiliary');
      const prior=rowValues.get(row);
      need(!prior||prior.every((v,j)=>v===[y,z,w][j]),'reference-row-consistency');
      rowValues.set(row,[y,z,w]);
      if(slot>0){
        const previous=refs[i-4],previousDepth=prepared.expectedRows[previous].expected.stages.cameraDepth.values[0];
        const relation=Math.sign(previousDepth-depth);
        // No epsilon tie. Reject tie creation/loss/reversal, including CPU f32
        // collapse of a non-tie. Never reorder/recompute the image from actual.
        need(relation===Math.sign(Math.fround(previousDepth)-Math.fround(depth))&&
          relation===Math.sign(refs[i-1]-w),'reference-depth-relation');
        need(refs[i-1]<w||(refs[i-1]===w&&previous<row),'reference-observed-order');
      }
    }
  }
  // Fresh ordered buffer capacity beyond the padded table remains zero-filled.
  for(let i=e.refs.length;i<refs.length;i++)need(refs[i]===0,'reference-unused-capacity');
}
// Reuse the existing independent CPU accumulation, not WGSL or observed rows.
// Positive-definite conics and nonnegative RGB make its unclamped exponential
// equivalent to native clamp(power,0,80): the high-power tail is below alpha skip.
export function expectedSmallImage(prepared) {
  const [width,height]=prepared.viewport,cols=width/16,rows=height/16;
  need(width===1280&&height===720&&prepared.expectedRows.length<=16,'finite-view');
  const tiles=Array.from({length:cols*rows},()=>[]),records=prepared.expectedRows.map(({expected:e},row)=>{
    if(!e.rasterEligible)return null;
    const v=k=>e.stages[k].values,[cx,cy]=v('projectedCenter'),[a,b,c]=v('conic');
    need(a>0&&c>0&&a*c>b*b&&v('productionTileInputRgb').every(x=>x>=0),'positive-conic-rgb');
    const bounds=v('normalizedInclusiveTileBounds'),depth=Math.fround(v('cameraDepth')[0]);
    for(let y=bounds[1];y<=bounds[3];y++)for(let x=bounds[0];x<=bounds[2];x++)tiles[y*cols+x].push(row);
    return {depth,packed:[cx,cy,v('radius')[0],depth,...v('productionTileInputRgb'),v('productionTileInputAlpha')[0],
      a,b,c,0,0,0,width-1,height-1]};
  });
  const table=[],refs=[];let offset=0,count=0;
  for(const ids of tiles){
    ids.sort((a,b)=>records[a].depth-records[b].depth||a-b); // local rows preserve explicit source order for ties
    const padded=ids.length?2**Math.ceil(Math.log2(ids.length)):0;table.push(offset,ids.length,padded,84);
    // Representative source-shaped refs; only discrete rows/padding are exact
    // oracle values. Numeric components are checked separately below.
    for(const id of ids){const d=records[id].depth;
      refs.push(id,Math.fround(records[id].packed[8]),Math.fround(d+Math.fround(auxiliaryScale*d)),d);}
    for(let i=ids.length;i<padded;i++)refs.push(-1,0,0,0);
    offset+=padded;count+=ids.length;
  }
  const accumulation=new Float64Array(width*height*4),done=new Uint32Array(width*height),rgba=new Uint8Array(width*height*4);
  const batches=tiles.map(ids=>({packedCount:ids.length,floatsPerItem:16,
    packed:new Float32Array(ids.flatMap(id=>records[id].packed))}));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const batch=batches[Math.floor(y/16)*cols+Math.floor(x/16)],i=y*width+x;
    const result=batch.packedCount?buildContributionSummaryAtPixel(batch,0,[x,y]):null;
    const C=result?.representativeSampleAccumColor??[0,0,0],T=result?.representativeSampleFinalT??1;
    accumulation.set([...C,T],i*4);done[i]=Number(result?.representativeSampleEarlyOutTriggered??false);
    rgba.set([...C,1-T].map(v=>Math.round(255*Math.min(1,Math.max(0,v)))),i*4);
  }
  return {table,refs,count,accumulation,done,rgba};
}
export function compareInteractiveSmall(saved,prepared) {
  verifyInteractiveSmallDiagnosticRecord(saved,prepared);
  return compareSmallEvidence(saved.observed,prepared);
}
// Pure numeric seam also accepts explicitly synthetic CPU inputs; it grants no
// adopted-scene identity. The adopted entry above verifies the saved binding.
export function compareSmallEvidence(o,prepared) {
  const n=prepared.indices.length,pixels=1280*720;
  need(o.accumulation?.length===pixels*4&&o.done?.length===pixels&&o.bytesPerRow===5120&&
    o.rgbaPadded?.length===pixels*4&&o.rgbaPadded.every(v=>Number.isInteger(v)&&v>=0&&v<=255),'state-image-layout');
  const semantic=comparePopulationAlignedSemanticChunkEvidence({inputContract:prepared.inputContract,
    candidateIndices:prepared.indices,actualPackedEvidence:o.semantic,actualRasterCompanionEvidence:o.raster,
    actualRasterCompanionContract:o.rasterContract,expectedRecordForRow:i=>prepared.expectedRows[i].expected});
  need(semantic.match,'semantic:'+semantic.reason);
  need(o.rasterContract.canvasWidth===1280&&o.rasterContract.canvasHeight===720&&o.rasterContract.tileSize===16,'viewport');
  const e=expectedSmallImage(prepared);
  need(JSON.stringify(o.tileTable)===JSON.stringify(e.table),'tile-table');
  compareReferences(o,prepared,e);
  need(o.orderingSummary?.length===28&&o.orderingSummary[20]===0&&o.orderingSummary[0]===e.count,'ordering-summary');
  need(o.executionPlan?.length===16&&o.executionPlan[WORD.recordCount]===n&&
    [WORD.requiredReferenceCount,WORD.scatteredReferenceCount,WORD.sortedReferenceCount,WORD.compositedReferenceCount]
    .every(k=>o.executionPlan[k]===e.count),'plan-count');
  need(o.compositorSummary?.length===44&&[2,3,10,11].every(k=>o.compositorSummary[k]===e.count)&&
    o.compositorSummary[40]===e.done.reduce((s,v)=>s+v,0),'compositor-summary');
  let maxC=0,maxT=0,maxRgba=0;
  o.accumulation.forEach((v,i)=>{const d=Math.abs(v-e.accumulation[i]);
    need(Number.isFinite(v)&&d<=(i%4===3?1e-5:2e-5),'C-T');if(i%4===3)maxT=Math.max(maxT,d);else maxC=Math.max(maxC,d);});
  need(o.done.every((v,i)=>v===e.done[i]),'termination');
  for(let i=0;i<e.rgba.length;i++){const d=Math.abs(o.rgbaPadded[i]-e.rgba[i]);need(d<=1,'RGBA-orientation');maxRgba=Math.max(maxRgba,d);}
  return {status:'numerically-compared-requires-review',semantic,maxC,maxT,maxRgba,
    orientation:'top-left-integer-pixel-no-flip',expectedFromObserved:false,accepted:false};
}

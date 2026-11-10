import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PerspectiveCamera,Vector3} from 'three';
import {canonicalInteractiveCamera} from '../demo/js/common_4dgs_interactive_camera.js';
import {load,root,setup,copy} from './step123_interactive_fixture.mjs';
import {compareSmallEvidence,expectedSmallImage} from './compare_step123_small.mjs';
import {buildPopulationSemanticComparisonInputContract as contract,buildPopulationSemanticCoverageContract as coverage,
 buildPopulationSemanticDiagnosticWorksetResourceIdentity as workset,buildPopulationRasterSemanticCompanionLayoutContract as layout,
 POPULATION_SEMANTIC_STAGE_CONTRACTS}
 from '../demo/js/common_4dgs_population_semantic_comparison_contracts.js';
import {buildPopulationAlignedSemanticExpectedRecord as expectedRecord}
 from '../demo/js/webgpu_population_aligned_semantic_comparison.js';
import {PRODUCTION_TILE_EXECUTION_PLAN_WORD as WORD} from '../demo/js/common_4dgs_production_tile_execution_plan_contracts.js';
const x=await setup(),t=await x.s.latch('CPU-mapping',x.input),api=await load(root+'/webgpu_interactive_small_diagnostic.js');
const verified=api.prepareInteractiveSmallDiagnostic(t,[0,2]);
assert.equal(coverage({inputContract:verified.inputContract,candidateIndices:[0,2],actualRecordCount:2,actualRows:[0,1]}).coverageComplete,true);
assert.equal(workset(verified.inputContract),verified.sourceWorksetResourceIdentity);
for(const ids of [[2,0],[0,0],[0],[0,1,2]]){
 assert.equal(coverage({inputContract:verified.inputContract,candidateIndices:ids,actualRecordCount:ids.length,actualRows:ids.map((_,i)=>i)}).coverageComplete,false);
}
for(const ids of [[2,0],Array.from({length:17},(_,i)=>i),[3]])assert.throws(()=>api.prepareInteractiveSmallDiagnostic(t,ids));
// These synthetic numerical cases retain their own forward-Z/down projection;
// the interactive fixture's new orbit axis is not their numerical authority.
const b=t.binding,syntheticCamera=new PerspectiveCamera(b.camera.fov,b.camera.aspect,.01,5000);
syntheticCamera.up.set(0,-1,0);syntheticCamera.lookAt(new Vector3(0,0,1));
const syntheticProjection=canonicalInteractiveCamera(syntheticCamera,new Vector3(0,0,1),b.camera).projectionValues;
const identity={sceneInputIdentity:'explicitly-synthetic',spl4InputIdentity:'synthetic-array-not-adopted',
 populationContractIdentity:'cpu-test',buildConfig:b.config,cameraIdentity:'cpu-camera',projectionIdentity:syntheticProjection,timeIdentity:b.provenance.time};
// Pure synthetic scene. Never passed to adopted activation or given a token.
const points=[[0,0,4],[0,0,2],[.12,.08,3],[0,0,-2],[20,0,3],[.12,.08,3],[0,0,1],[0,0,1]];
const raw={N:8,xyzDim:3,opacityDim:1,scaleXYZDim:3,scaleTDim:1,rotationDim:4,rotationRDim:4,tDim:1,fdcDim:3,frestDim:45,
 shDegree:0,shDegreeT:0,activeShDegree:0,activeShDegreeT:0};
for(const [key,values] of Object.entries({xyz:points.flat(),opacity:Array(8).fill(0),scale_xyz:Array.from({length:8},()=>[.02,.04,.03]).flat(),
 scale_t:Array(8).fill(1),rotation:Array.from({length:8},()=>[1,0,0,0]).flat(),rotation_r:Array.from({length:8},()=>[1,0,0,0]).flat(),
 t:Array(8).fill(.5),f_dc:Array.from({length:8},(_,i)=>[i%2,0,.5]).flat(),f_rest:Array(8*45).fill(0)}))raw[key]=new Float32Array(values);
const selection={start:0,count:8};
function prepare(ids){const inputContract=contract({...identity,rangeStart:0,rangeCount:ids.length,sourceIndices:ids,selection});
 assert.equal(inputContract.status,'ready');return {indices:ids,viewport:[1280,720],inputContract,
 expectedRows:ids.map(srcIndex=>({srcIndex,expected:expectedRecord({raw,srcIndex,buildConfig:b.config,
 projectionParams:new Float32Array(syntheticProjection),rasterConvention:'native-center-depth'})}))};}
// A separate CPU storage/scatter model. Never copies expectedSmallImage.refs or
// its table/order. Raster observations select tiles; x/y/z/w use producer roles.
// This is simulated data, not a shader execution or an independent image oracle.
function scatterModel(o){
 const bins=Array.from({length:80*45},()=>[]),refs=[],table=[];
 for(let row=0;row<o.raster.length/16;row++)if(o.raster[row*16]===1){
  const [x0,y0,x1,y1]=o.raster.slice(row*16+8,row*16+12);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)bins[y*80+x].push(row);
 }
 let count=0;
 for(const rows of bins){
  rows.sort((a,b)=>o.raster[a*16+3]-o.raster[b*16+3]||a-b);
  const padded=rows.length?2**Math.ceil(Math.log2(rows.length)):0;
  table.push(refs.length/4,rows.length,padded,84);count+=rows.length;
  for(const row of rows){const d=o.raster[row*16+3];
   refs.push(row,o.semantic[row*32+26],Math.fround(d+Math.fround(Math.fround(.0001)*d)),d);}
  for(let slot=rows.length;slot<padded;slot++)refs.push(-1,0,0,0);
 }
 return {refs:refs.length?refs:[0,0,0,0],table,count};
}
function observation(p){const image=expectedSmallImage(p),semantic=[],raster=[];
 for(const [i,{expected:e}] of p.expectedRows.entries()){
  const v=k=>e.stages[k].values;
  semantic.push(i,Number(e.temporalEligible),...v('conditionalStatePosition'),...v('conditionalWorldCovariance'),
   ...v('cameraSpaceCovariance'),...v('projectionJacobian'),...v('screenCovariance'),...v('conic'),...v('radius'),113,0);
  raster.push(...(e.rasterEligible?[1,...v('projectedCenter'),...v('cameraDepth'),...v('webgpuInclusivePixelBounds'),
   ...v('normalizedInclusiveTileBounds'),...v('productionTileInputRgb'),...v('productionTileInputAlpha')]:Array(16).fill(0)));
 }
 const rasterContract=layout({recordCount:p.indices.length,evidenceFloatCount:raster.length,sourceWorksetResourceIdentity:workset(p.inputContract),
 sourceStateResourceIdentity:'cpu-observation',sourceTileInputResourceIdentity:'cpu-observation',canvasWidth:1280,canvasHeight:720,
 tileSize:16,tileCols:80,tileRows:45,observerDispatchSubmitted:true,observerReadbackCompleted:true,observerOwnedBuffersDestroyed:true});
 const packed={semantic:Array.from(Float32Array.from(semantic)),raster:Array.from(Float32Array.from(raster))};
 const model=scatterModel(packed);
 const executionPlan=Array(16).fill(0),orderingSummary=Array(28).fill(0),compositorSummary=Array(44).fill(0);
 executionPlan[WORD.recordCount]=p.indices.length;executionPlan[WORD.referenceCapacity]=model.refs.length/4;
 for(const k of [WORD.requiredReferenceCount,WORD.scatteredReferenceCount,WORD.sortedReferenceCount,WORD.compositedReferenceCount])executionPlan[k]=model.count;
 orderingSummary[0]=model.count;for(const k of [2,3,10,11])compositorSummary[k]=model.count;
 compositorSummary[40]=image.done.reduce((s,x)=>s+x,0);
 return {...packed,rasterContract,
 accumulation:image.accumulation,done:image.done,rgbaPadded:image.rgba,bytesPerRow:5120,
 tileTable:model.table,orderedReferences:model.refs,orderingSummary,executionPlan,compositorSummary};
}
const p=prepare([0,1,2,3,4,5]),o=observation(p);
assert.equal(p.expectedRows[3].expected.rasterEligible,false);assert.equal(p.expectedRows[4].expected.rasterEligible,false);
assert.notEqual(p.expectedRows[2].expected.stages.screenCovariance.values[0],p.expectedRows[2].expected.stages.screenCovariance.values[2]);
assert.equal(compareSmallEvidence(o,p).status,'numerically-compared-requires-review');
for(const [name,mutate] of Object.entries({semantic:a=>a.semantic[2]++,raster:a=>a.raster[1]++,identity:a=>a.rasterContract.sourceWorksetResourceIdentity+='wrong',
 row:a=>a.semantic[32]=0,order:a=>{const i=a.orderedReferences.findIndex(v=>v>0);a.orderedReferences[i]+=1;},
 length:a=>a.accumulation=new Float32Array(0),extra:a=>a.orderedReferences.push(0,0,0,0),
 count:a=>a.executionPlan[WORD.compositedReferenceCount]++,C:a=>a.accumulation[0]=.1,T:a=>a.accumulation[3]=.5,
 done:a=>a.done[0]=1,rgba:a=>a.rgbaPadded[0]=127,orientation:a=>{const width=1280*4,h=720;
 const old=a.rgbaPadded.slice();for(let y=0;y<h;y++)a.rgbaPadded.set(old.subarray(y*width,(y+1)*width),(h-1-y)*width);}})){
 const bad=copy(o);mutate(bad);assert.throws(()=>compareSmallEvidence(bad,p),undefined,name);
}
// Exact same consumer, with independently loader-verified fixture input and
// noncontiguous actual source rows. Move the verified camera; never fake a token.
const actual=await setup();actual.camera.position.set(-60,0,-80);actual.controls.target.set(0,0,0);actual.camera.lookAt(actual.controls.target);
actual.s.observe(actual.camera,actual.controls);
const token=await actual.s.latch('verified-small-numeric',actual.input);
const bound=api.prepareInteractiveSmallDiagnostic(token,[0,2]);
const nativePolicy=await load(root+'/common_4dgs_compositing_policy.js');
const policy=nativePolicy.resolveCompositingPolicy({interactiveScope:token,requestIdentity:token.requestIdentity});
const simulated={...copy(bound),status:'observed-requires-independent-comparison',cleanupCompleted:true,
 observed:{...observation(bound),compositingPolicy:copy(nativePolicy.compositingExecutionEvidence(policy,true,0,1280*720))}};
// Arrays are JSON saved observations of a CPU model, never advertised as shader output.
for(const k of ['accumulation','done','rgbaPadded'])simulated.observed[k]=Array.from(simulated.observed[k]);
const {compareInteractiveSmall}=await import('./compare_step123_small.mjs');
assert.equal(compareInteractiveSmall(JSON.parse(JSON.stringify(simulated)),bound).status,'numerically-compared-requires-review');
const empty=prepare([3,4]);assert.equal(compareSmallEvidence(observation(empty),empty).maxC,0);
console.log(JSON.stringify({status:'pass',verifiedNoncontiguousMapping:true,syntheticNumeric:true,
 cases:['front-back-depth','off-axis','asymmetric-covariance','outside','exact-tie','zero-visible'],
 negativeCases:13,gpuExecuted:false,adoptedRealNumericAcceptance:false}));

// Full saved-consumer regression. Keep the immutable expectation and image;
// alter simulated observations only. No comparison function is stubbed.
const results=[],bounds=[];
const f32next=(value,step=1)=>{const f=new Float32Array([value]);const u=new Uint32Array(f.buffer);u[0]+=step;return f[0];};
const floorF32=value=>{const f=Math.fround(value);return f>value?f32next(f,-1):f;};
function cloneSaved(s){return {...copy({...s,observed:null}),observed:{...s.observed,
 semantic:[...s.observed.semantic],raster:[...s.observed.raster],rasterContract:copy(s.observed.rasterContract),
 orderedReferences:[...s.observed.orderedReferences],tileTable:[...s.observed.tileTable],
 executionPlan:[...s.observed.executionPlan],orderingSummary:[...s.observed.orderingSummary],compositorSummary:[...s.observed.compositorSummary]}};}
function rowRefs(a,row,fn){for(let i=0;i<a.orderedReferences.length;i+=4)if(a.orderedReferences[i]===row)fn(a.orderedReferences,i);}
function depthObservation(a,row,value){a.raster[row*16+3]=value;rowRefs(a,row,(r,i)=>{
 r[i+3]=value;r[i+2]=Math.fround(value+Math.fround(Math.fround(.0001)*value));});}
function check(name,base,prepared,mutate=()=>{},failure=null){
 const saved=cloneSaved(base);mutate(saved.observed,saved);
 if(failure)assert.throws(()=>compareInteractiveSmall(saved,prepared),failure,name);
 else assert.equal(compareInteractiveSmall(saved,prepared).status,'numerically-compared-requires-review',name);
 results.push({name,expected:failure?'reject':'pass',matched:true,fullSavedConsumer:true});return saved;
}
const good=check('producer-format',simulated,bound);
const shifted=check('nonidentical-f32-depth',simulated,bound,a=>{
 for(let row=0;row<bound.indices.length;row++)depthObservation(a,row,f32next(a.raster[row*16+3]));});
const depthExpected=bound.expectedRows[0].expected.stages.cameraDepth.values[0];
const depthTolerance=POPULATION_SEMANTIC_STAGE_CONTRACTS.find(s=>s.key==='cameraDepth').tolerance;
const depthInside=floorF32(depthExpected+depthTolerance),depthOutside=f32next(depthInside);
assert.ok(depthInside-depthExpected<=depthTolerance&&depthOutside-depthExpected>depthTolerance);
check('depth-last-f32-inside',simulated,bound,a=>depthObservation(a,0,depthInside));
check('depth-first-f32-outside',simulated,bound,a=>depthObservation(a,0,depthOutside),/semantic:|reference-depth/);
bounds.push({field:'cameraDepth',expected:depthExpected,tolerance:depthTolerance,inside:depthInside,outside:depthOutside,
 exactBoundaryRepresentable:Math.fround(depthExpected+depthTolerance)===depthExpected+depthTolerance});
const conicExpected=bound.expectedRows[0].expected.stages.conic.values[0];
const conicTolerance=POPULATION_SEMANTIC_STAGE_CONTRACTS.find(s=>s.key==='conic').tolerance;
const conicInside=floorF32(conicExpected+conicTolerance),conicOutside=f32next(conicInside);
assert.ok(conicInside-conicExpected<=conicTolerance&&conicOutside-conicExpected>conicTolerance);
check('conic-last-f32-inside',simulated,bound,a=>rowRefs(a,0,(r,i)=>r[i+1]=conicInside));
check('conic-first-f32-outside',simulated,bound,a=>rowRefs(a,0,(r,i)=>r[i+1]=conicOutside),/reference-conic/);
bounds.push({field:'conic-x',expected:conicExpected,tolerance:conicTolerance,inside:conicInside,outside:conicOutside,
 exactBoundaryRepresentable:Math.fround(conicExpected+conicTolerance)===conicExpected+conicTolerance});
check('auxiliary-fused-model',simulated,bound,a=>{
 for(let row=0;row<bound.indices.length;row++)rowRefs(a,row,(r,i)=>r[i+2]=Math.fround(r[i+3]+Math.fround(.0001)*r[i+3]));});
// Analytic upper enclosure at the fixture's exact 100 depth. Select the last
// representable value in that enclosure and its neighbor, not a GPU-fitted bound.
assert.equal(depthExpected,100);
const k=Math.fround(.0001),u=2**-23,center=100+100*k;
const auxiliaryUpper=center+100*k*u*(1+u)+center*u+8*Number.EPSILON*center;
const auxiliaryInside=floorF32(auxiliaryUpper),auxiliaryOutside=f32next(auxiliaryInside);
check('auxiliary-last-f32-inside',simulated,bound,a=>rowRefs(a,0,(r,i)=>r[i+2]=auxiliaryInside));
check('auxiliary-first-f32-outside',simulated,bound,a=>rowRefs(a,0,(r,i)=>r[i+2]=auxiliaryOutside),/reference-auxiliary/);
bounds.push({field:'auxiliary-z',center,upper:auxiliaryUpper,inside:auxiliaryInside,outside:auxiliaryOutside});
const legacy=check('old-reference-format',simulated,bound,a=>{
 for(let row=0;row<bound.indices.length;row++)rowRefs(a,row,(r,i)=>{r[i+1]=0;r[i+2]=r[i+3];});},/reference-conic|reference-auxiliary/);
assert.ok(Math.abs(conicExpected)>conicTolerance&&Math.abs(center-100)>depthTolerance,'distinguishable old-format fixture');
for(const [name,mutate,reason] of [
 ['component-swap',a=>rowRefs(a,0,(r,i)=>[r[i+1],r[i+2]]=[r[i+2],r[i+1]]),/reference-conic/],
 ['other-row-components',a=>rowRefs(a,0,(r,i)=>{const other=a.orderedReferences.findIndex((v,j)=>j%4===0&&v===1);r[i+2]=a.orderedReferences[other+2];r[i+3]=a.orderedReferences[other+3];}),/reference-raster-depth/],
 ['wrong-auxiliary',a=>rowRefs(a,0,(r,i)=>r[i+2]=r[i+3]),/reference-auxiliary/],
 ['depth-without-raster',a=>rowRefs(a,0,(r,i)=>r[i+3]=f32next(r[i+3])),/reference-raster-depth/],
 ['conic-differs-across-tiles',a=>{const i=a.orderedReferences.findIndex((v,j)=>j%4===0&&v===0);a.orderedReferences[i+1]=f32next(a.orderedReferences[i+1]);},/reference-row-consistency/],
 ['reverse-order',a=>{for(let i=0;i<a.tileTable.length;i+=4)if(a.tileTable[i+1]>1){const j=a.tileTable[i]*4,r=a.orderedReferences;[r[j],r[j+4]]=[r[j+4],r[j]];break;}},/reference-row-order/],
 ['duplicate-row',a=>rowRefs(a,1,(r,i)=>r[i]=0),/reference-row-order/],
 ['fractional-row',a=>rowRefs(a,0,(r,i)=>r[i]=.5),/reference-row-order/],
 ['missing-reference',a=>a.orderedReferences.pop(),/order-layout|reference-capacity/],
 ['wrong-tile-membership',a=>a.tileTable[1]++,/tile-table/],
 ['capacity-too-small',a=>a.executionPlan[WORD.referenceCapacity]--,/reference-capacity/],
 ['capacity-too-large',a=>a.executionPlan[WORD.referenceCapacity]=bound.indices.length*80*45+1,/reference-capacity/],
 ['bad-count',a=>a.executionPlan[WORD.sortedReferenceCount]++,/plan-count/],
 ['ordering-summary',a=>a.orderingSummary[20]=1,/ordering-summary/],
 ['compositor-summary',a=>a.compositorSummary[10]++,/compositor-summary/],
 ['workset-identity',a=>a.rasterContract.sourceWorksetResourceIdentity+='wrong',/semantic:/],
 ['request-identity',(_a,s)=>s.request.requestIdentity+='wrong',/binding:request/],
 ['cleanup',(_a,s)=>s.cleanupCompleted=false,/completion/],
 ['policy',a=>a.compositingPolicy={...a.compositingPolicy,appliedMode:'NEW-OFF'},/policy/],
 ['C',a=>{a.accumulation=[...a.accumulation];a.accumulation[0]=.1;},/C-T/],
 ['T',a=>{a.accumulation=[...a.accumulation];a.accumulation[3]=.5;},/C-T/],
 ['done',a=>{a.done=[...a.done];a.done[0]=1;},/termination/],
 ['RGBA',a=>{a.rgbaPadded=[...a.rgbaPadded];a.rgbaPadded[0]=127;},/RGBA-orientation/],
 ])check(name,simulated,bound,mutate,reason);
for(let component=0;component<4;component++)for(const v of [NaN,Infinity])
 check('nonfinite-'+component+'-'+String(v),simulated,bound,a=>rowRefs(a,0,(r,i)=>r[i+component]=v),/order-layout/);
check('non-f32-component',simulated,bound,a=>rowRefs(a,0,(r,i)=>r[i+1]+=Number.EPSILON),/reference-finite-f32/);
const slack=check('zero-unused-capacity',simulated,bound,a=>{a.executionPlan[WORD.referenceCapacity]++;a.orderedReferences.push(0,0,0,0);});
check('dirty-unused-capacity',slack,bound,a=>a.orderedReferences[a.orderedReferences.length-1]=1,/reference-unused-capacity/);

async function savedFor(token,ids){
 const prepared=api.prepareInteractiveSmallDiagnostic(token,ids),pol=nativePolicy.resolveCompositingPolicy({interactiveScope:token,requestIdentity:token.requestIdentity});
 const saved={...copy(prepared),status:'observed-requires-independent-comparison',cleanupCompleted:true,
 observed:{...observation(prepared),compositingPolicy:copy(nativePolicy.compositingExecutionEvidence(pol,true,0,1280*720))}};
 for(const key of ['accumulation','done','rgbaPadded'])saved.observed[key]=Array.from(saved.observed[key]);
 return {prepared,saved};
}
const threeRows=await savedFor(token,[0,1,2]);
check('three-rows-padding',threeRows.saved,threeRows.prepared);
check('corrupt-padding',threeRows.saved,threeRows.prepared,a=>{
 const i=a.orderedReferences.findIndex((v,j)=>j%4===0&&v===-1);assert.ok(i>=0);a.orderedReferences[i+1]=1;},/reference-padding/);
async function sideView(targetZ,name){
 const view=await setup();view.camera.position.set(-100,0,0);view.controls.target.set(0,0,targetZ);view.camera.lookAt(view.controls.target);
 view.s.observe(view.camera,view.controls);const t=await view.s.latch(name,view.input);return savedFor(t,[0,2]);
}
const tie=await sideView(0,'cpu-exact-tie');
assert.equal(tie.prepared.expectedRows[0].expected.stages.cameraDepth.values[0],tie.prepared.expectedRows[1].expected.stages.cameraDepth.values[0]);
check('strict-tie-normal',tie.saved,tie.prepared);
check('strict-tie-reversed',tie.saved,tie.prepared,a=>{for(let j=0;j<a.tileTable.length;j+=4)if(a.tileTable[j+1]===2){const i=4*a.tileTable[j];[a.orderedReferences[i],a.orderedReferences[i+4]]=[a.orderedReferences[i+4],a.orderedReferences[i]];break;}},/reference-row-order/);
check('strict-tie-split',tie.saved,tie.prepared,a=>depthObservation(a,1,f32next(a.raster[19])),/reference-depth-relation/);
const near=await sideView(.001,'cpu-close-nontie');
const depths=near.prepared.expectedRows.map(r=>r.expected.stages.cameraDepth.values[0]);
assert.ok(depths[0]<depths[1]&&depths[1]-depths[0]<depthTolerance);
check('near-nontie-preserved',near.saved,near.prepared);
check('near-nontie-collapsed',near.saved,near.prepared,a=>depthObservation(a,1,a.raster[3]),/reference-depth-relation/);
check('near-nontie-reversed-values',near.saved,near.prepared,a=>{const d0=a.raster[3],d1=a.raster[19];depthObservation(a,0,d1);depthObservation(a,1,d0);},/reference-depth-relation/);
const collapsed=await sideView(.00001,'cpu-f32-collapsed-nontie');
assert.notEqual(collapsed.prepared.expectedRows[0].expected.stages.cameraDepth.values[0],collapsed.prepared.expectedRows[1].expected.stages.cameraDepth.values[0]);
assert.equal(collapsed.saved.observed.raster[3],collapsed.saved.observed.raster[19]);
check('independent-depth-rounded-tie-uncertain',collapsed.saved,collapsed.prepared,()=>{},/reference-depth-relation/);

// Optional report directory and unchanged pre-Fix consumer for task-local A/B.
// No old source is written back to the research tree.
const outputDir=process.argv[2],oldConsumerPath=process.argv[3];
let oldControl=null;
if(oldConsumerPath){
 const {pathToFileURL}=await import('node:url');const old=await import(pathToFileURL(resolve(oldConsumerPath)));
 assert.equal(old.compareInteractiveSmall(legacy,bound).status,'numerically-compared-requires-review');
 assert.throws(()=>old.compareInteractiveSmall(good,bound),/order-tie/);
 assert.throws(()=>old.compareInteractiveSmall(shifted,bound),/order-tie/);
 oldControl={oldFormatAcceptedByOld:true,producerRejectedByOld:true,withinDepthRejectedByOld:true};
}
let diskReadback=false;
if(outputDir){
 await mkdir(outputDir,{recursive:true});
 for(const [name,saved,fail] of [['producer-within-depth',shifted,false],['old-format',legacy,true]]){
  const path=resolve(outputDir,name+'.json');await writeFile(path,JSON.stringify(saved)+'\n',{flag:'wx'});
  const readback=JSON.parse(await readFile(path,'utf8'));
  if(fail)assert.throws(()=>compareInteractiveSmall(readback,bound),/reference-conic|reference-auxiliary/);
  else assert.equal(compareInteractiveSmall(readback,bound).status,'numerically-compared-requires-review');
 }
 diskReadback=true;
}
const report={status:'pass',cpuSimulationOnly:true,gpuExecuted:false,accepted:false,results,bounds,
 nearDepths:depths,oldControl,diskReadback,sharedImageOracle:true,
 referenceObservation:'separate-storage-scatter-model-from-raster-not-expected-refs'};
if(outputDir)await writeFile(resolve(outputDir,'numeric-results.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:report.status,fullSavedConsumerCases:results.length,positive:results.filter(x=>x.expected==='pass').length,
 negative:results.filter(x=>x.expected==='reject').length,bounds,oldControl,diskReadback,gpuExecuted:false,accepted:false}));

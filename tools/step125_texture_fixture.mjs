// Independent bounded expectations and saved-result reader. No GPU dependency.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {compareSortedDiagnosticFrames} from './step122_sort_fixture.mjs';
const need=(ok,why)=>{if(!ok)throw Error('texture-fixture:'+why);};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const row=(depth,rgb,alpha)=>[3,3,1,depth,80,0,depth,80,...rgb,alpha];

export function textureFixtures() {
  const fixture=(name,records,order)=>({name,order:[order],input:{
    schema:'small-compositing-diagnostic-v3',executionAuthorized:false,
    width:16,height:16,records,tiles:[records.map((_,i)=>records.length-1-i)],
    tileCols:1,tileRows:1,chunkSize:64,modes:['NEW-ON'],textureWidth:4,inputChunkSize:2}});
  const crossed=fixture('cross-interval-depth',[
    row(1,[1,0,0],.5),row(4,[0,1,0],.5),row(2,[0,0,1],.5),row(3,[1,1,0],.5)],[0,2,3,1]);
  const tied=fixture('cross-interval-tie',[
    row(2,[1,0,0],.5),row(2,[0,1,0],.25),row(2,[0,0,1],.75),row(2,[1,1,1],.5)],[0,1,2,3]);
  const boundary=(name,first)=>{
    const records=Array.from({length:66},(_,i)=>row(i+1,[.25,.5,.75],1/256));
    records[first]=row(first+1,[1,0,0],1);records[first+1]=row(first+2,[0,1,0],1);
    records[65]=row(66,[0,0,1],.5);
    const test=fixture(name,records,records.map((_,i)=>i));test.input.inputChunkSize=33;
    return test;
  };
  return [crossed,tied,boundary('terminate-after-64',63),boundary('done-before-64',62)];
}

export function compareTextureDiagnostic(raw,fixture,executionKind='webgpu') {
  need(['webgpu','cpu-transport'].includes(executionKind),'expected-kind');
  need(raw?.schema==='small-compositing-diagnostic-result-v3'&&
    raw.status==='observed-requires-independent-comparison'&&!raw.failure,'result-kind');
  need(raw.executionKind===executionKind,'execution-kind');
  const spec={...fixture.input,executionAuthorized:true};
  need(same(raw.input,spec),'external-input');
  const ranges=[];
  for(let start=0;start<spec.records.length;start+=spec.inputChunkSize)
    ranges.push({start,count:Math.min(spec.inputChunkSize,spec.records.length-start)});
  need(same(raw.inputStorage,{kind:'rgba32float-texture',format:'rgba32float',width:spec.textureWidth,
    height:Math.ceil(spec.records.length*3/spec.textureWidth),ranges}),'storage');
  // Rebuild expected slot rows from immutable CPU inputs, never GPU observations.
  const expected=[];
  for(const tile of spec.tiles) {
    for(const row of tile)expected.push(...spec.records[row].map(Math.fround));
    const padded=tile.length?2**Math.ceil(Math.log2(tile.length)):0;
    for(let i=tile.length;i<padded;i++)expected.push(...Array(12).fill(0));
  }
  need(same(raw.observedReferenceInputs,expected.length?expected:Array(12).fill(0)),'texture-readback-rows');
  const comparison=compareSortedDiagnosticFrames(raw,fixture);
  return {...comparison,inputKind:'rgba32float-texture',executionKind,
    gpuNumericalValidation:executionKind==='webgpu',accepted:false};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [recordPath,fixturePath,kind,outputPath]=process.argv.slice(2);
  const record=JSON.parse(await readFile(recordPath,'utf8'));
  const fixture=JSON.parse(await readFile(fixturePath,'utf8'));
  const result=compareTextureDiagnostic(record,fixture,kind);
  await writeFile(outputPath,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(result));
}

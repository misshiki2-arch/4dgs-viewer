// CPU-only: real probe owner/judgment/PNG consumers, modeled GPU transport.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setup,load,root} from './step123_interactive_fixture.mjs';
import {normalOutputTransport} from './step123_normal_output_fixture.mjs';
const runtime=await load(root+'/webgpu_production_frame_data_path.js');
const small=await load(root+'/webgpu_interactive_small_diagnostic.js');
const judge=await load(root+'/common_4dgs_normal_probe_judgment.js');
const out=process.argv[2];
const clone=x=>JSON.parse(JSON.stringify(x));
const json=async(path,value)=>{if(out){await mkdir(out+'/'+path.substring(0,path.lastIndexOf('/')),{recursive:true});
  await writeFile(out+'/'+path,JSON.stringify(value,null,2)+'\n',{flag:'wx'});}};
async function start(){const x=await setup(),t=normalOutputTransport(),token=await x.s.latch('CPU-judgment',x.input);
  t.control.probeFixtures=true;
  const prepared=small.prepareInteractiveSmallDiagnostic(token,[0,1,2]);
  return {t,owner:await runtime.createNormalOutputDiagnostic({token,prepared,canvas:t.canvas,executionAuthorized:true})};}
function bounded(result){return {...result,seed:result.seed?{record:result.seed.record}:null,
  ...(result.result?{result:{record:result.result.record}}:{})};}
async function saveCase(path,result){
  const saved=bounded(result);saved.executionKind='cpu-transport';
  if(out)for(const [label,item]of [['seed',result.seed],['result',result.result]])if(item){
    const refs={};for(const [key,data]of Object.entries(item.members)){
      const bytes=data instanceof Blob?Buffer.from(await data.arrayBuffer()):Buffer.from(data);
      const name=`${label}-${key}.${key==='png'?'png':'bin'}`;
      await mkdir(out+'/'+path,{recursive:true});await writeFile(out+'/'+path+'/'+name,bytes,{flag:'wx'});
      refs[key]={name,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
    }saved[label].members=refs;
  }
  await json(path+'/case.json',saved);
}
test('Z: actual owner binds zero terminal, new output, first presentation and decoded opaque PNG',async()=>{
  const {t,owner}=await start(),result=await owner.run('Z');await saveCase('positive/Z',result);
  assert.equal(result.status,'observed-requires-independent-comparison',result.reason);
  assert.equal(judge.judgeNormalZero(result.seed,result.result).status,result.status);
  const negative=[];
  const edits=[
    ['missing-terminal',['terminal']],['missing-write',['terminal','observations','outputTextureWriteCompleted']],
    ['missing-drop',['terminal','observations','droppedReferenceCount']],['missing-png',['zeroEvidence']],
    ['nonzero-sort',['terminal','executionPlan','sortedReferenceCount'],1],
    ['drop',['terminal','observations','droppedReferenceCount'],1],
    ['overflow',['terminal','executionPlan','capacityOverflowDetected'],true],
    ['write-incomplete',['terminal','observations','outputTextureWriteCompleted'],false],
    ['other-request',['terminal','observations','requestIdentity'],'other'],
    ['other-generation',['capture','generation'],999],['same-output',['outputId'],result.seed.record.outputId],
    ['png-transparent',['zeroEvidence','alphaOpaquePixelCount'],0],['png-decode-missing',['zeroEvidence','pngDecoded'],false]
  ];
  for(const [name,path,value]of edits){const r={record:clone(result.result.record),members:result.result.members};
    let d=r.record;for(const k of path.slice(0,-1))d=d[k];
    if(value===undefined)delete d[path.at(-1)];else d[path.at(-1)]=value;
    const judgment=judge.judgeNormalZero(result.seed,r);
    assert.notEqual(judgment.status,result.status,name);
    negative.push({name,path,...(value===undefined?{delete:true}:{value}),judgment});
  }
  await json('negative/Z-mutations.json',{executionKind:'cpu-transport',base:'positive/Z/case.json',cases:negative});
  await owner.close();assert.equal(t.downloads.length,0);
});
test('Z: identical transparent-black pixels with a real nonzero terminal are rejected by run()',async()=>{
  const {t,owner}=await start();t.control.zeroTerminalReferences=1;
  const result=await owner.run('Z');await saveCase('negative/Z-nonzero-terminal',result);
  assert.equal(result.status,'unexpected-failure');assert.equal(result.reason,'zero-classification');
  assert.equal(result.result.record.terminal.requiredReferenceCount,1);
  assert.ok(result.result.members.output.every(v=>v===0)&&result.result.members.present.every(v=>v===0));
  await assert.rejects(owner.captureLatest());await owner.close();
});
for(const caseName of ['C','E','L'])test(caseName+': actual rejection and shared judgment refuses missing/contradictory evidence',async()=>{
  const {owner}=await start(),result=await owner.run(caseName);await saveCase('positive/'+caseName,result);
  assert.equal(result.status,'expected-rejection-verified',result.reason);
  assert.equal(judge.judgeNormalRejection(result.evidence).status,result.status);
  await assert.rejects(owner.captureLatest(),/latest-save-admission/);
  const edits=[['missing-adoption',['adoption']],['adopted',['adoption','adopted'],true],
    ['other-adoption-request',['adoption','requestIdentity'],'other'],['missing-cache',['cache']],
    ['contradictory-cache',['cache','after','valid'],caseName==='L'],['missing-save',['save']],
    ['save-succeeded',['save','outcome'],'saved'],['save-not-attempted',['save','attempted'],false],
    ['other-save-request',['save','requestIdentity'],'other'],['other-save-reason',['save','reason'],'owner-unavailable'],
    ['missing-cause',['cause']],['other-cause-request',['cause','requestIdentity'],'other'],['other-stage',['stage'],'setup']];
  if(caseName==='E')edits.push(['missing-terminal',['terminal']],['terminal-incomplete',['terminal','observations','outputTextureWriteCompleted'],false],
    ['missing-action',['cause','action']],['other-output',['cause','action','sameOutput'],false],
    ['not-destroyed',['cause','action','returned'],false],['unknown-native-message',['cause','message'],'validation: destroyed / Invalid CommandBuffer'],
    ['other-resource',['cause','message'],'[Texture "another-texture"] is destroyed.']);
  if(caseName==='L')edits.push(['loss-unobserved',['loss','observed'],false],['other-loss-reason',['loss','reason'],'unknown']);
  if(caseName==='C')edits.push(['other-capacity',['allocation','referenceCapacity'],14400]);
  const negative=[];
  for(const [name,path,value]of edits){const evidence=clone(result.evidence);let d=evidence;
    for(const k of path.slice(0,-1))d=d[k];if(value===undefined)delete d[path.at(-1)];else d[path.at(-1)]=value;
    const judgment=judge.judgeNormalRejection(evidence);assert.notEqual(judgment.status,'expected-rejection-verified',name);
    negative.push({name,evidence,judgment});
  }
  await json('negative/'+caseName+'-mutations.json',{executionKind:'cpu-transport',cases:negative});await owner.close();
});
test('E: GPU validation delivered by popErrorScope is bound to the destroyed candidate',async()=>{
  const {owner,t}=await start();t.control.scopedValidation=true;
  const result=await owner.run('E');await saveCase('positive/E-scoped',result);
  assert.equal(result.status,'expected-rejection-verified',result.reason);
  assert.equal(result.evidence.cause.origin,'validation-scope');
  await assert.rejects(owner.captureLatest());await owner.close();
});
for(const kind of ['other-exception','other-resource','unknown-native-cause','native-secondary-only'])test('E: '+kind+' at presentation cannot count as planned rejection',async()=>{
  const {owner,t}=await start();t.hooks.candidateView=(texture,GpuError)=>{
    if(kind==='other-exception')throw new TypeError(`[Texture "${texture.label}"] is destroyed.`);
    if(kind==='other-resource')throw new GpuError('[Texture "unrelated-output"] is destroyed.');
    if(kind==='native-secondary-only')throw new GpuError(`Other validation failure.\n[Texture "${texture.label}"] is destroyed.`);
    throw new GpuError('validation: destroyed / Invalid CommandBuffer');
  };
  const result=await owner.run('E');await saveCase('negative/E-'+kind,result);
  assert.equal(result.stage,'presentation');assert.notEqual(result.status,'expected-rejection-verified');
  assert.equal(result.status,kind==='other-exception'?'unexpected-failure':'inconclusive');
  assert.equal(result.previousCacheAvailable,true);assert.equal(result.latestSaveRefused,true);
  await assert.rejects(owner.captureLatest());await owner.close();
});

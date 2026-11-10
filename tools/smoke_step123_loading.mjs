import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root,context,load,linker,setup,snapshot,consumer,copy,profile,adopted} from './step123_interactive_fixture.mjs';
const fixture=await load(resolve('tools/step21_adopted_bundle_fixture.mjs'));
const parser=await load(root+'/splat4d_parser_v2.js');
const f=fixture.bundleFixture(),reads=[];
const read=async(path)=>{reads.push(path);const b=f.files.get(path);return b.slice(0);};
const raw=await adopted.loadVerifiedAdoptedBundle({authority:f.authority,selection:f.selection,readResource:read,
  parseArrayBuffer:parser.parseSplat4DV2,coverage:'runtime-required'});
assert.equal(adopted.getAdoptedBundleContext(raw).coverage,'runtime-required');
assert.ok(reads.includes('bundle/population.splat4d'));assert.equal(reads.some(x=>/\.(npy|png)$/.test(x)),false);
const image='references/00/render.npy',original=f.files.get('bundle/'+image);const corrupt=original.slice(0);
new Uint8Array(corrupt)[0]^=1;f.files.set('bundle/'+image,corrupt);
await assert.rejects(adopted.readVerifiedAdoptedMember(raw,image),/member-hash/);
await assert.rejects(adopted.auditVerifiedAdoptedBundle(raw),/member-hash/);
assert.equal(adopted.getAdoptedBundleContext(raw).coverage,'runtime-required');
await assert.rejects(adopted.loadVerifiedAdoptedBundle({authority:f.authority,selection:f.selection,readResource:read,
  parseArrayBuffer:parser.parseSplat4DV2}),/member-hash/);
f.files.set('bundle/'+image,original);
const audit=await adopted.auditVerifiedAdoptedBundle(raw);assert.equal(audit.coverage,'all-indexed-members');
assert.equal(adopted.getAdoptedBundleContext(raw).coverage,'runtime-required');
const pop=f.files.get('bundle/population.splat4d');new Uint8Array(pop)[128]^=1;
await assert.rejects(adopted.loadVerifiedAdoptedBundle({authority:f.authority,selection:f.selection,readResource:read,
  parseArrayBuffer:parser.parseSplat4DV2,coverage:'runtime-required'}),/member-hash/);
const {s,input,raw:scene,camera,controls}=await setup();const committed=s.observe(camera,controls);
const pending=s.latch('digest-race',input,committed);s.invalidateInput();await assert.rejects(pending,/superseded/);
const next=s.observe(camera,controls);assert.equal(next.inputGeneration,committed.inputGeneration+1);
assert.deepEqual(copy(next.camera),copy(committed.camera));
const token=await s.latch('saved-fixture',input,next),expected=copy(token.request),snap=snapshot(scene,token);
assert.equal(s.completed(token,snap),true);const a=s.capture(snap,{},input),frame=snap.productionIdentity.productionFrameIdentity;
const saved={schema:consumer.INTERACTIVE_CAPTURE_SCHEMA,request:a.expected,snapshot:snap,capture:{status:'success',captureFreshnessKnown:true,
 capturedOutputGeneration:7,presentedOutputGeneration:7,requestedStateIdentity:copy(frame),capturedFrameIdentity:copy(frame),presentedFrameIdentity:copy(frame)}};
assert.equal((await consumer.verifyInteractiveCapture(scene,saved,expected)).status,'verified');
for(const change of [x=>x.capture.capturedFrameIdentity.cameraRevision++,x=>x.request.binding.inputGeneration++,x=>x.snapshot.status='normal-presented']){
 const bad=copy(saved);change(bad);await assert.rejects(consumer.verifyInteractiveCapture(scene,bad,expected));}
s.fail();s.invalidateInput();s.observe(camera,controls,true);await assert.rejects(s.latch('after-failure',input),/failed-input/);
if(process.env.STEP123_SAVED_FIXTURE)await writeFile(process.env.STEP123_SAVED_FIXTURE,JSON.stringify({schema:'cpu-synthetic-capture-fixture-v1',expected,saved},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:'pass',coverage:'runtime-required',auditSeparate:true,consumedCorruptionRejected:true,
 defaultFullAudit:true,stickyFailure:true,savedConsumer:true,gpuExecuted:false}));

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setup,load,root} from './step123_interactive_fixture.mjs';
import {normalOutputTransport} from './step123_normal_output_fixture.mjs';
import {sortFixtures} from './step122_sort_fixture.mjs';
const runtime=await load(root+'/webgpu_production_frame_data_path.js');
const small=await load(root+'/webgpu_interactive_small_diagnostic.js');
const packaging=await load(root+'/common_4dgs_normal_output_probe_record.js');
const finite=await load(root+'/webgpu_normal_output_diagnostic.js');
const out=process.argv[2];
test('normal seed preserves the existing two-overlap records',()=>{
 const rows=finite.normalProbeFixture('seed').map(s=>[s.samplePx.x,s.samplePx.y,s.footprintPayload.radiusPx,s.depth,
   s.conic[0],s.conic[1],s.sortKey,s.conic[2],...s.colorAlpha]);
 assert.deepEqual(JSON.parse(JSON.stringify(rows)),sortFixtures().find(f=>f.name==='two-overlap').input.records);
});
async function start(){const x=await setup(),t=normalOutputTransport(),token=await x.s.latch('CPU-probe',x.input);
 // The transport computes modeled layout counts from the real finite fixtures.
 t.control.probeFixtures=true;
 const prepared=small.prepareInteractiveSmallDiagnostic(token,[0,1,2]);
 const owner=await runtime.createNormalOutputDiagnostic({token,prepared,canvas:t.canvas,executionAuthorized:true});
 return {x,t,token,prepared,owner};}
test('probe admission refuses unapproved input and reuse of its claimed context',async()=>{
 const {owner,t,token,prepared}=await start();
 await assert.rejects(runtime.createNormalOutputDiagnostic({token,prepared,canvas:t.canvas,executionAuthorized:true}),/admission/);
 await assert.rejects(runtime.createNormalOutputDiagnostic({token,prepared,canvas:{width:1280,height:720}}),/admission/);
 await owner.close();
 await assert.rejects(runtime.createNormalOutputDiagnostic({token,prepared,canvas:t.canvas,executionAuthorized:true}),/admission/);
});
test('normal N/O: actual production owner, independent textures, first-present copy, unchanged draw order',async()=>{
 const {owner,t,prepared}=await start();const n=await owner.run('N');assert.equal(n.status,'observed-requires-independent-comparison',JSON.stringify(n.primary));
 const count=t.counts();const o=await owner.run('O');assert.equal(o.status,'observed-requires-independent-comparison',JSON.stringify(o.primary));
 assert.equal(t.counts().draws-count.draws,count.draws);assert.equal(t.counts().dispatches-count.dispatches,count.dispatches);
 assert.equal(t.counts().copies-count.copies,count.copies+2,'only optional output and presentation readbacks differ');
 assert.notEqual(n.result.record.outputId,o.result.record.outputId);assert.equal(n.result.record.deviceId,o.result.record.deviceId);
 assert.deepEqual(n.result.members.output,o.result.members.output);assert.deepEqual(n.result.members.present,o.result.members.present);
 assert.equal(n.result.record.receipt.pixelObservation,'unobserved');assert.equal(o.result.record.receipt.pixelObservation,'observed');
 await assert.rejects(owner.run('O'),/request/);
 if(out){const source={};for(const name of (await readdir(root)).filter(n=>n.endsWith('.js')).sort()){
   const b=await readFile(root+'/'+name);source[name]={size:b.length,sha256:createHash('sha256').update(b).digest('hex')};}
  const binding={executionKind:'cpu-transport',candidate:'CPU-fixture-3-rows-not-Prepare9-or-execution-grant',source};
  const pkg=await packaging.packageNormalOutputComparison(n,o,binding);await mkdir(out,{recursive:true});await mkdir(out+'/pair');
  for(const [name,data]of Object.entries(pkg.files))await writeFile(out+'/pair/'+name,data,{flag:'wx'});
  await writeFile(out+'/pair/manifest.json',JSON.stringify(pkg.manifest,null,2)+'\n',{flag:'wx'});
  await writeFile(out+'/expected.json',JSON.stringify({binding,semantic:{prepared,viewport:[1280,720],mathVersion:'cuda-aligned-composite-v1',mode:'NEW-ON'}},null,2)+'\n',{flag:'wx'});
 }
 await owner.close();assert.equal(owner.state().live,false);
});
for(const name of ['Z','C','E','L'])test('finite '+name+' through actual normal owner',async()=>{
 const {owner,t}=await start();const result=await owner.run(name);
 assert.equal(result.status,name==='Z'?'observed-requires-independent-comparison':'expected-rejection-verified',JSON.stringify(result.primary));
 if(name==='Z') {assert.ok(result.result.members.output.every(v=>v===0));assert.ok(result.result.members.present.every(v=>v===0));}
 else {assert.equal(result.adopted,false);assert.equal(result.latestSaveRefused,true);assert.equal(result.owner.live,false);
   await assert.rejects(owner.captureLatest(),/latest-save-admission/);}
 if(out)await writeFile(out+'/'+name+'-result.json',JSON.stringify({...result,seed:result.seed?{record:result.seed.record}:null,
   ...(result.result?{result:{record:result.result.record}}:{})},null,2)+'\n',{flag:'wx'});
 await owner.close();assert.ok(t.textures.some(x=>x.destroyCount>0));
});
test('loss during optional observer retirement releases the first-present witness and refuses publication',async()=>{
 const {owner,t}=await start();assert.equal((await owner.run('N')).status,'observed-requires-independent-comparison');
 let pops=0;t.hooks.pop=()=>{pops++;return null;};
 t.hooks.queue=()=>{if(pops===2)t.loss.resolve({reason:'destroyed'});};
 const result=await owner.run('O');assert.equal(result.status,'unexpected-failure');
 assert.match(result.primary.message,/device-lost/);assert.equal(result.adopted,false);
 await assert.rejects(owner.captureLatest());
 assert.ok(t.buffers.filter(b=>b.d.size===1280*720*4&&b.d.usage===24).every(b=>b.destroyCount===1));
 await owner.close();
});

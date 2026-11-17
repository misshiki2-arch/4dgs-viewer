import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {textureTransport} from './step125_texture_transport.mjs';
import {textureFixtures,compareTextureDiagnostic} from './step125_texture_fixture.mjs';
import {runCompositingDiagnostic} from '../demo/js/webgpu_compositing_diagnostic.js';
import {tileInputTextureStoreWgsl} from '../demo/js/webgpu_tile_input_storage.js';
const out=process.argv[2];assert.ok(out);await mkdir(out,{recursive:false});
const put=(name,value)=>writeFile(join(out,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
const result={schema:'step125-texture-cpu-validation-v1',status:'running',cpuOnly:true,
  gpuExecuted:false,shaderExecuted:false,positive:[],negative:[],reader:[]};
try {
  for(const fixture of textureFixtures()) {
    const mock=textureTransport();
    const input={...fixture.input,executionAuthorized:true};
    const record=await runCompositingDiagnostic({input,requestAdapter:mock.requestAdapter});
    await put(fixture.name+'-record.json',record);await put(fixture.name+'-expected.json',fixture);
    assert.equal(record.status,'observed-requires-independent-comparison',JSON.stringify(record.failure));
    const compared=compareTextureDiagnostic(record,fixture,'cpu-transport');
    assert.ok(mock.transport.destroyed&&mock.transport.objects.every(o=>o.destroyed));
    const events=mock.events.map(e=>e.entry),write=mock.events.filter(e=>e.entry==='writeDiagnosticRows');
    assert.equal(write.length,2);
    assert.ok(events.lastIndexOf('writeDiagnosticRows')<events.indexOf('readDiagnosticReferences'));
    assert.ok(events.indexOf('readDiagnosticReferences')<events.indexOf('seedOrderedReferences'));
    assert.ok(events.indexOf('validateOrderedReferences')<events.indexOf('compositeReferenceChunk'));
    assert.ok(mock.transport.shaders.some(s=>s.includes(tileInputTextureStoreWgsl())));
    // The 3 texels of row 1 occupy x=3 on y=0, then x=0,1 on y=1.
    assert.deepEqual(Array.from(mock.texture.values.slice(12,24)),input.records[1].map(Math.fround));
    if(input.records.length===66) {
      assert.deepEqual(mock.chunks.map(c=>c.start),[0,64]);
      assert.equal(mock.chunks[0].done,fixture.name==='done-before-64'?1:0);
      assert.equal(mock.chunks[1].done,1);
      assert.deepEqual(mock.chunks[1].center,mock.chunks[0].center);
    }
    await put(fixture.name+'-transport.json',{events:mock.events.map(({entry,grid,start,count,texture})=>({entry,grid,start,count,texture})),chunks:mock.chunks,
      resourcesDestroyed:mock.transport.objects.every(o=>o.destroyed),textureRowCrossing:true});
    result.positive.push({name:fixture.name,...compared,chunkCount:write.length,resourcesDestroyed:true});
    const args=[join(dirname(fileURLToPath(import.meta.url)),'step125_texture_fixture.mjs'),
      join(out,fixture.name+'-record.json'),join(out,fixture.name+'-expected.json'),'cpu-transport',join(out,fixture.name+'-independent.json')];
    const child=spawnSync(process.execPath,args,{encoding:'utf8'});
    await writeFile(join(out,fixture.name+'-reader.log'),child.stdout+child.stderr,{flag:'wx'});
    assert.equal(child.status,0,child.stderr);
    assert.deepEqual(JSON.parse(await readFile(args.at(-1),'utf8')),compared);
    result.reader.push({name:fixture.name,separateProcess:true,exitCode:child.status});
    // Same saved CPU file with real-GPU admission must fail, not be upgraded.
    const realArgs=[...args];realArgs[3]='webgpu';realArgs[4]=join(out,fixture.name+'-must-not-exist.json');
    const rejected=spawnSync(process.execPath,realArgs,{encoding:'utf8'});
    await writeFile(join(out,fixture.name+'-real-admission-rejected.log'),rejected.stdout+rejected.stderr,{flag:'wx'});
    assert.equal(rejected.status,1);assert.match(rejected.stderr,/texture-fixture:execution-kind/);
    result.negative.push({name:fixture.name+':cpu-as-real',rejected:true,separateProcess:true});
  }
  const fixture=textureFixtures()[0];
  for(const fault of ['wrong-write-target','row-address','reference-key']) {
    const mock=textureTransport(fault),record=await runCompositingDiagnostic({
      input:{...fixture.input,executionAuthorized:true},requestAdapter:mock.requestAdapter});
    await put(fault+'-record.json',record);
    // Original CPU input and independent expected remain unchanged.
    assert.deepEqual(record.input,{...fixture.input,executionAuthorized:true});
    let failure;try{compareTextureDiagnostic(record,fixture,'cpu-transport');}catch(e){failure=e.message;}
    assert.ok(failure,'fault must fail independent reader');
    assert.ok(mock.transport.objects.every(o=>o.destroyed));
    result.negative.push({name:fault,rejected:true,reason:failure});
  }
  const valid=JSON.parse(await readFile(join(out,fixture.name+'-record.json'),'utf8'));
  for(const [name,alter] of [
    ['buffer-schema',r=>{r.schema='small-compositing-diagnostic-result-v2';}],
    ['buffer-storage',r=>{r.inputStorage.kind='buffer';}],
    ['missing-observation',r=>{delete r.observedReferenceInputs;}],
    ['wrong-chunk-binding',r=>{r.inputStorage.ranges[1].start=1;}],
  ]) {
    const changed=structuredClone(valid);alter(changed);
    assert.throws(()=>compareTextureDiagnostic(changed,fixture,'cpu-transport'),/texture-fixture:/);
    result.negative.push({name,rejected:true});
  }
  for(const [name,changes] of [['invalid-texture-width',{textureWidth:1}],['invalid-input-chunk',{inputChunkSize:0}],
    ['unknown-field',{inputBuffer:{}}]]) {
    let calls=0;
    await assert.rejects(runCompositingDiagnostic({input:{...fixture.input,...changes,executionAuthorized:true},
      requestAdapter:async()=>{calls++;throw Error('adapter must not be called');}}),/compositing-diagnostic:/);
    assert.equal(calls,0);result.negative.push({name,rejected:true,beforeAdapter:true});
  }
  result.status='pass';
} catch(error) {
  result.status='failed';result.failure={name:error.name,message:error.message,stack:error.stack};process.exitCode=1;
} finally {
  await put('result.json',result);
  console.log(JSON.stringify({status:result.status,positive:result.positive.length,negative:result.negative.length,
    independentReaders:result.reader.length,failure:result.failure??null,evidence:join(out,'result.json')}));
}

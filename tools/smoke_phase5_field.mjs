// Read the old snapshots with the built decoder. No field publication or Worker.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {wrap,reopenField,historyText} from '../build/viewer/js/phase35_f/field_state.js';

const [view,saved,v1,cpu,pending]=process.argv.slice(2);
const bytes=await readFile(view+'/manifest.json');
const m={...JSON.parse(bytes),observationRef:createHash('sha256').update(bytes).digest('hex')};
const read=async dir=>Promise.all((await readdir(dir)).filter(n=>n.endsWith('.json'))
  .map(async n=>JSON.parse(await readFile(dir+'/'+n))));
const legacy=(await read(v1)).filter(d=>d.schema.startsWith('science-'));
for(const d of legacy){
  const item=reopenField(m,d);
  assert.equal(!!item.image.first,d.schema!=='science-settings-v1');
  assert.equal(item.next,null);
}
assert.equal(legacy.length,7);
for(const [dir,expected] of [[cpu,'complete'],[pending,'running']]){
  const docs=(await read(dir)).filter(d=>d.query);
  assert.equal(docs.length,2);
  for(const d of docs){
    const result=reopenField(m,d);
    assert.deepEqual(result.warnings,[]);
    assert.equal(result.history.status,expected);
    assert.deepEqual(result.next,d.nextQuery);
    if(dir===cpu)assert.equal(result.history.key.engine,'saved-cpu');
  }
}
const docs=(await read(saved)).sort((a,b)=>a.image.save-b.image.save);
assert.equal(docs.length,7);
const [one,loading,done,parent,line,zero,seven]=docs;
for(const d of docs){
  const result=reopenField(m,d);
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(result.image.first.projectionWords,d.image.state.projectionWords);
  assert.deepEqual(result.image.next,d.image.next);
  assert.deepEqual(result.next,d.nextQuery);
  assert.deepEqual(result.history,d.query);
  const snapshot={query:{status:'none'},historyRef:result.inputRef};
  const again=JSON.parse(wrap(d.image,snapshot,result.next));
  assert.deepEqual(again.query,{status:'none'});
  assert.equal(again.historyRef.save,d.image.save);
  assert.equal(again.historyRef.kind,d.image.parent?'parent':'display');
  assert(!again.historyRef.query);
}
assert.equal(loading.query.status,'loading');assert.equal(done.query.status,'complete');
assert.notEqual(parent.query.key.method,parent.nextQuery.key.method);
assert.equal(zero.query.key.label,'0');
assert.deepEqual(reopenField(m,seven).priorRef,reopenField(m,one).inputRef);
assert.match(historyText(reopenField(m,line),'sample'),/点/);
const pref=JSON.parse(wrap(one.image.next,null,done.nextQuery));
assert.equal(pref.schema,'science-settings-v2');
assert.deepEqual(reopenField(m,pref).next,done.nextQuery);
assert.equal(JSON.parse(wrap(one.image.next,null,null)).schema,'science-settings-v1');
assert.throws(()=>wrap({...one.image,padding:'x'.repeat(1048576)},{query:{status:'none'}},null));
for(const mutate of [d=>d.query.owner.allocation++,d=>d.query.key.frameRef=m.frames[0].frameRef,
  d=>d.query.key.quantity='velocity',d=>d.query.key.points.pop(),d=>d.query.status='running',
  d=>d.query.key.endpoints[0].record.strings[2]='99999',d=>d.query.results[0].delta[0]='invalid']){
  const d=structuredClone(one);mutate(d);
  d.historyRef=reopenField(m,seven).inputRef;
  const result=reopenField(m,d);
  assert(result.image.first&&result.warnings.length&&!result.history);
  assert.deepEqual(result.next,d.nextQuery);
  assert.equal(result.priorRef.save,7);
}
for(const mutate of [d=>d.nextQuery.autoRun=true,d=>delete d.nextQuery]){
  const d=structuredClone(one);mutate(d);
  const result=reopenField(m,d);
  assert(result.image.first&&result.warnings.length&&!result.next);
  assert.deepEqual(result.history,one.query);
}
const circular=reopenField(m,{...one,historyRef:seven.historyRef});
assert(!circular.priorRef&&circular.warnings.length&&circular.history);
assert.throws(()=>reopenField(m,{...parent,image:one.image}));
for(const status of ['cancelled','unavailable']){
  const d=structuredClone(loading);d.query.status=status;
  assert.equal(reopenField(m,d).history.status,status);
}
const partial=structuredClone(line);
partial.query.status='partial';
for(const key of ['W','delta']){
  partial.query.results[0][key][0]=null;
  partial.query.results[0].errors[key][0]='missing';
}
assert.deepEqual(reopenField(m,partial).history,partial.query);
console.log('v1 settings and six images; two saved-cpu, two running, seven V1; isolated invalid branches, pending, cancelled, partial, unavailable and one-hop references');

"""Negatives against the independent reader; no rendering or credential access."""
from copy import deepcopy
from pathlib import Path
import json
import sys
import tempfile
from adopted_range_contract import read_json
import verify_full_manual_capture as reader

root=Path(sys.argv[1]);model=root/(sys.argv[3] if len(sys.argv)>3 else 'manual-pair-v2');expected=read_json(model/'0-expected.json')
ns=reader.names(expected['naming']);saved=read_json(model/ns['record']);cases=[]
reader.validate_record(saved,expected)
changes={
 'unknown-schema':lambda e:e.update(schema='unknown'),
 'extra-member':lambda e:e.update(extra=True),
 'CPU-as-webgpu':lambda e:e.update(executionKind='webgpu'),
 'wrong-run':lambda e:e['naming'].update(run=2),
 'wrong-request':lambda e:e['record']['request'].update(requestIdentity='other'),
 'wrong-camera':lambda e:e['record']['request']['binding']['camera']['position'].__setitem__(0,0),
 'wrong-time':lambda e:e['record']['request']['binding']['time'].update(selected=33),
 'wrong-config':lambda e:e['record']['request']['binding']['config'].update(stride=2),
 'wrong-selection':lambda e:e['record']['snapshot']['fullReceipt']['selection'].update(count=2),
 'wrong-generation':lambda e:e['record']['capture'].update(capturedOutputGeneration=2),
 'missing-input-digest':lambda e:e['record']['snapshot']['productionIdentity']['productionFrameIdentity'].pop('manualInputIdentity'),
 'wrong-output':lambda e:e['record']['capture'].update(outputTextureIdentity='other'),
 'fixed-frame-fiction':lambda e:e['record']['snapshot']['fullReceipt'].update(frame=['train',2588,'reference',16.6]),
 'coverage-hole':lambda e:e['record']['snapshot']['fullReceipt']['fullCoverage'].update(missingRows=1),
 'capacity-overflow':lambda e:e['record']['snapshot']['fullReceipt']['executionPlan'].update(capacityOverflowDetected=True),
 'not-presented':lambda e:e['record']['snapshot']['fullReceipt'].update(status='failed'),
}
for name,change in changes.items():
 altered=deepcopy(saved);change(altered)
 try:reader.validate_record(altered,expected)
 except (ValueError,KeyError,TypeError):cases.append(name)
 else:raise AssertionError('accepted '+name)
for name,change in [('source-omission',lambda e:e['sourceDelivery'].pop(next(iter(e['sourceDelivery'])))),
                    ('source-hash',lambda e:e['sourceDelivery']['/4dgs_gpu_viewer.html'].update(size=1))]:
 altered=deepcopy(expected);change(altered)
 try:reader.sources(altered)
 except ValueError:cases.append(name)
 else:raise AssertionError('accepted '+name)
with tempfile.TemporaryDirectory(prefix='step126-reader-') as tmp:
 d=Path(tmp);(d/ns['record']).write_bytes((model/ns['record']).read_bytes())
 try:reader.verify(d,expected)
 except ValueError as e:assert str(e)=='incomplete-or-extra-members';cases.append('missing-PNG')
 else:raise AssertionError('missing PNG accepted')
 (d/ns['png']).write_bytes((model/ns['png']).read_bytes()+b'corruption')
 try:reader.verify(d,expected)
 except ValueError as e:assert str(e)=='png-identity';cases.append('PNG-tamper')
 else:raise AssertionError('corrupted PNG accepted')
 (d/'extra.json').write_text('{}')
 try:reader.verify(d,expected)
 except ValueError as e:assert str(e)=='incomplete-or-extra-members';cases.append('extra-pair-member')
 else:raise AssertionError('extra member accepted')
 (d/'duplicate.json').write_text('{"schema":1,"schema":2}')
 try:read_json(d/'duplicate.json')
 except ValueError:cases.append('duplicate-JSON-key')
 else:raise AssertionError('duplicate key accepted')
# Preserve v1's original duration acceptance exactly.
legacy=deepcopy(saved);legacy['schema']='adopted-full-manual-pair-v1';legacy['observation']={'schema':'manual-capture-host-v1','durationMs':1}
reader.validate_record(legacy,expected);assert reader.timing_result(legacy,expected)['status']=='missing'
legacy['observation']['durationMs']=float('nan')
try:reader.validate_record(legacy,expected)
except ValueError:cases.append('legacy-v1-nonfinite-duration-rejected')
else:raise AssertionError('legacy contract weakened')
assert reader.timing_result(saved,expected)['status']=='valid'
timing_cases=[]
mutations={
 'foreign-request':lambda e:e['observation'].update(requestIdentity='other'),
 'foreign-input':lambda e:e['observation'].update(inputIdentity='other'),
 'foreign-load':lambda e:e['observation'].update(loadGeneration=999),
 'production-generation':lambda e:e['observation'].update(productionGeneration=999),
 'presented-generation':lambda e:e['observation'].update(presentedGeneration=999),
 'capture-generation':lambda e:e['observation'].update(captureGeneration=999),
 'boolean-generation':lambda e:e['observation'].update(productionGeneration=True),
 'oversize-clock-number':lambda e:e['observation']['capture'].update(startedAtMs=10**400),
 'output-texture':lambda e:e['observation'].update(outputTextureIdentity='other'),
 'render-request':lambda e:e['observation']['render'].update(requestIdentity='other'),
 'render-input':lambda e:e['observation']['render'].update(inputIdentity='other'),
 'render-generation':lambda e:e['observation']['render'].update(productionGeneration=999),
 'receipt-clock':lambda e:e['observation']['render']['marks'].update(presentedAtMs=0),
 'span-order':lambda e:e['observation']['render']['spans']['allChunksHost'].update(endMs=-1),
 'missing-span':lambda e:e['observation']['render']['spans'].update(allChunksHost=None),
 'invalid-clock':lambda e:e['observation']['render'].update(status='invalid',observationFailure='clock'),
 'missing-render':lambda e:e['observation'].update(render=None),
 'missing-capture-clock':lambda e:e['observation']['capture'].update(durationMs=None,observationFailure='clock'),
 'focus-bad-duration':lambda e:e['observation']['initialization']['focus'].update(durationMs=None),
 'initialization-foreign-load':lambda e:e['observation']['initialization'].update(loadGeneration=999),
 'extra-observation':lambda e:e['observation'].update(extra=1),
 'missing-observation':lambda e:e.pop('observation'),
}
import subprocess
with tempfile.TemporaryDirectory(prefix='step126-timing-') as tmp:
 d=Path(tmp);original=d/'original';original.mkdir();(original/ns['png']).write_bytes((model/ns['png']).read_bytes())
 for name,change in mutations.items():
  altered=deepcopy(saved);change(altered)
  (original/ns['record']).write_text(json.dumps(altered,allow_nan=False))
  out=d/(name+'.json')
  rc=subprocess.run([sys.executable,'-B',str(Path(reader.__file__)),'readback','--directory',str(original),
      '--expected',str(model/'0-expected.json'),'--output',str(out)],capture_output=True,text=True)
  outcome=read_json(out);assert rc.returncode==0,(name,rc.stderr,outcome)
  assert outcome['status']=='saved-pair-verified' and outcome['timing']['status']!='valid',(name,outcome)
  timing_cases.append(dict(case=name,status=outcome['status'],timing=outcome['timing']))
result=dict(status='pass',cases=cases,timingCases=timing_cases,python=sys.executable,gpuExecuted=False)
reader.save(Path(sys.argv[2]) if len(sys.argv)>2 else root/'reader-negatives.json',result)
print(json.dumps(dict(status='pass',cases=len(cases),timingCases=len(timing_cases))))

"""4dgs310 independent file reader and fixed comparison negative controls."""
import copy
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from adopted_range_contract import canonical, read_json, file_id
import verify_full_scene_capture as v

directory=Path(sys.argv[1]);output=Path(sys.argv[2]);expected=read_json(directory/'expected.json')
report=dict(python=sys.executable,status='running',gpuExecuted=False,checks=[])
try:
    checked,image=v.verify(directory,expected)
    want=np.zeros((720,1280,3),dtype=np.uint8)
    for x in range(4):want[0,x]=[23+x*17,51,91]
    assert np.array_equal(image,want), 'independent transport pixels'
    report['checks'].append('real-PNG-independent-Pillow-readback-and-transport-pattern')
    envelope=read_json(directory/'record.json')
    mutations={
        'missing-coverage':lambda e:e['record']['snapshot']['fullReceipt']['fullCoverage'].update(missingRows=1),
        'duplicate-coverage':lambda e:e['record']['snapshot']['fullReceipt']['fullCoverage'].update(duplicateRows=1),
        'wrong-N':lambda e:e['record']['snapshot']['fullReceipt']['allocation'].update(recordCount=1),
        'P-exceeds-C':lambda e:e['record']['snapshot']['fullReceipt']['executionPlan'].update(requiredPaddedReferenceCapacity=2**31),
        'sort-violation':lambda e:e['record']['snapshot']['fullReceipt']['ordering'].update(sortOrderViolationCount=1),
        'wrong-fixed-input':lambda e:e['record']['snapshot']['fullReceipt']['config'].update(timestamp=99),
        'old-generation':lambda e:e['record']['capture'].update(capturedOutputGeneration=999),
        'flipped':lambda e:e['record']['capture']['orientationEvidence'].update(captureVerticalFlipApplied=True),
        'source-omission':lambda e:e['sourceDelivery'].pop(next(iter(e['sourceDelivery']))),
    }
    for name,mutate in mutations.items():
        bad=copy.deepcopy(envelope);mutate(bad)
        try:v.validate_record(bad,expected)
        except ValueError:report['checks'].append('reject-'+name)
        else:raise AssertionError('accepted '+name)
    exact=v.compare_images(image,want);assert exact['status']=='candidate-within-1LSB' and not exact['accepted']
    one=want.copy();one[300,500,0]+=1
    assert v.compare_images(one,want)['status']=='candidate-within-1LSB'
    two=want.copy();two[300,500,0]+=2
    checked=v.compare_images(two,want)
    assert checked['status']=='inconclusive' and checked['regions']['overlap']['pixelsOver1LSB']==1
    background=want.copy();background[0,100,0]=2
    assert v.compare_images(background,want)['regions']['background']['pixelsOver1LSB']==1
    report['checks'].append('fixed-ROI-and-exact-1LSB-2LSB-background-boundaries')
    cli=output.with_suffix('.reader.json')
    process=subprocess.run([sys.executable,'-B',str(Path(v.__file__)),'--directory',str(directory),
        '--expected',str(directory/'expected.json'),'--output',str(cli)],capture_output=True,text=True)
    report['reader_process']=dict(returncode=process.returncode,stdout=process.stdout,stderr=process.stderr)
    assert process.returncode==0, process.stderr
    assert read_json(cli)['status']=='saved-frame-verified'
    report['checks'].append('independent-process-saved-reader')
    # Separate synthetic file set exercises the full optional reference CLI.
    # It is not a prepared real-data candidate and never replaces the capture.
    synthetic=output.with_suffix('.reference-fixture');synthetic.mkdir()
    bundle=synthetic/'bundle';view=bundle/'references/04';view.mkdir(parents=True)
    Image.fromarray(want,'RGB').save(view/'render.png')
    # Integer colours plus .25 LSB avoid binary rounding at truncate boundaries.
    with (view/'render.npy').open('xb') as stream:
        np.save(stream,((want.astype(np.float32)+np.float32(.25))/np.float32(255)).transpose(2,0,1),allow_pickle=False)
    f=expected['fixed']['frame']
    (view/'runtime.json').write_bytes(canonical({'camera':{'frame':dict(split=f[0],index=f[1],file_path=f[2],effective_time=f[3])}}))
    members={str(p.relative_to(bundle)):file_id(p) for p in view.iterdir()}
    (bundle/'index.json').write_bytes(canonical(dict(schema='adopted-bundle-index-v1',members=members)))
    reference_binding=dict(index=file_id(bundle/'index.json'),members=members)
    (synthetic/'reference-identity.json').write_bytes(canonical(reference_binding))
    synthetic_expected=copy.deepcopy(expected);synthetic_record=copy.deepcopy(envelope)
    synthetic_expected['fixed']['asset']['index']=reference_binding['index']
    synthetic_record['record']['snapshot']['fullReceipt']['asset']['index']=reference_binding['index']
    (synthetic/'expected.json').write_bytes(canonical(synthetic_expected))
    (synthetic/'record.json').write_bytes(canonical(synthetic_record))
    (synthetic/'capture.png').write_bytes((directory/'capture.png').read_bytes())
    command=[sys.executable,'-B',str(Path(v.__file__)),'--directory',str(synthetic),
        '--expected',str(synthetic/'expected.json'),'--reference',str(bundle),
        '--reference-identity',str(synthetic/'reference-identity.json')]
    compared=subprocess.run(command+['--output',str(synthetic/'comparison.json'),'--visuals',str(synthetic/'visuals')],capture_output=True,text=True)
    assert compared.returncode==0,compared.stderr
    assert read_json(synthetic/'comparison.json')['comparison']['status']=='candidate-within-1LSB'
    assert len(read_json(synthetic/'comparison.json')['visuals']['members'])==6
    wrong=copy.deepcopy(reference_binding);wrong['members']['references/04/render.png']['size']+=1
    (synthetic/'wrong-reference.json').write_bytes(canonical(wrong))
    bad=subprocess.run(command[:-1]+[str(synthetic/'wrong-reference.json'),'--output',str(synthetic/'must-not-exist.json')],capture_output=True,text=True)
    assert bad.returncode!=0 and not (synthetic/'must-not-exist.json').exists()
    report['checks'].append('separate-synthetic-index-runtime-raw-PNG-CLI-and-wrong-member-rejection')
    report['status']='pass'
except Exception as error:
    report.update(status='failed',failure=dict(type=type(error).__name__,message=str(error)))
    raise
finally:
    with output.open('xb') as stream:stream.write(canonical(report)+b'\n')
    print(json.dumps(report,ensure_ascii=False))

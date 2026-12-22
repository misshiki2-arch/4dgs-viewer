"""Cross-check ordinary output from the built-page CPU harness with a separate SPL4 reader."""
import json, sys
from pathlib import Path
import numpy as np
from read_phase35_f import image, inspect_pair, blend, difference
from phase35_f_reference import reference_v3

root=Path(sys.argv[1])
reports=[]
for path in sorted(root.glob('*-scene*.json'), key=lambda path: json.loads(path.read_bytes())['save']):
    png=path.with_suffix('.png')
    report=inspect_pair(path,png)
    reports.append(report)
    alone=inspect_pair(path,root/'absent.png')
    assert alone['metadata']==report['metadata'] and set(alone['errors'])=={'png'} and alone['paired'] is None
    alone=inspect_pair(root/'absent.json',png)
    assert alone['image']==report['image'] and set(alone['errors'])=={'json'} and alone['paired'] is None
    assert report['paired'] and not report['errors'],report
    info=report['metadata']
    assert all(info[k] for k in ('inputComplete','settingsMatch','projectionMatch','timeMatch')),info
    if info['transportSchema']:
        assert info['timeScaleMatch'] and info['resumeRateValid'] and info['resumeMaxFpsValid'],info
    assert not report['gpuCoverageProven']
    state=json.loads(path.read_bytes())['state']
    w,h=info['width'],info['height']
    stats,ids,values,bounds,order=reference_v3(root/'full.splat4d',state)
    assert stats['projectionFromPose'] and stats['K']==info['K']
    assert stats['A']==min(info['M'],stats['V'])
    saved=image(png)
    native=np.fromfile(str(png)+'.rgba','u1').reshape(h,w,4)
    assert np.array_equal(native[:,:,:3],saved[:,:,:3]) and (saved[:,:,3]==255).all()
    # Decode the two u32 words independently of both shader and JS packing.
    table=np.fromfile(str(png)+'.projected','<f4').reshape(stats['K'],12)
    rows=table[ids//state['render']['stride']]
    lo,hi=rows.view('<u4')[:,2:4].T
    decoded=np.column_stack((lo%65536,lo//65536,hi%65536,hi//65536))
    assert np.array_equal(bounds,decoded)
    assert np.array_equal(rows[:,11],values[:,9])
    if (w,h)==(1280,720):
        assert ids[order].tolist()==[1,2,3,4,5,7,15,31]
        assert saved[0,0,0] and saved[-1,-1,1] and saved[0,-1,2] and saved[-1,0,0] and saved[-1,0,1]
        assert not saved[0,0,1] and not saved[-1,-1,0] and not saved[0,-1,0] and not saved[-1,0,2]
        assert (bounds[:,2:].max(0)==[80,45]).all()
    if info['status'] in ('restored','intermediate'):
        assert ids.tolist()==[3] and state['render']['stride']==3
    ref=blend(values,order,w,h,bounds=bounds)
    report.update(stats=stats,sourceOrder=ids[order].tolist(),nativeRGBExact=True,missingEachHalfPreserved=True,
                  boundsEqual=True,float64RGB=difference(saved[:,:,:3],ref[:,:,:3]))
assert [r['metadata']['status'] for r in reports]==['confirmed','confirmed','intermediate','restored']
assert reports[-1]['image']==reports[-2]['image']
print(json.dumps(reports))

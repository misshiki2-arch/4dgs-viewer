"""Focused Step2 offline regression. Requires the frozen release, writes only to a new directory."""
import json
import math
from pathlib import Path
import sys

from science.spatial_query import show, show_result, resolve_points, evaluate

root, out = map(Path, sys.argv[1:])
out.mkdir()
main = show(root,'50',{'group':'main'})
assert len(main['ids']) == 64 and main['metrics']['I1']['pressure']['point_id']==11
assert show(root,'0',{'group':'zero'})['metrics']['I1']['vector']['nrmse'] is None
assert show(root,'50',{'id':67})['points'][0]['rawReason']=='NO_BOUND_ROW'
assert show(root,'50',{'id':6})['points'][0]['W'][0]==7801.475530269508
assert show(root,'50',{'xyz':[0.,-123.5,-55.]})['status']=='not-computed'
line=show(root,'50',{'group':'line'},quantity='velocity')
assert line['points'][8]['id']==80 and len(line['points'])==17
assert 'h5py' not in sys.modules and 'numpy' not in sys.modules
print('read only: main, zero, derived point, known, absent, representative line; no scientific imports')
import h5py
import numpy as np
from science.spatial_evaluate import calculate,scalar_products
from science.spatial_check import covariance,independent

def rejects(action):
    try:
        action()
    except (ValueError,FileExistsError):
        return
    raise AssertionError('invalid request accepted')

def read(p):
    return json.loads(p.read_bytes())

a=read(root/'50/archive.json')
fit=read(root/'fit.json')
x=np.array([[0.,0.,0.],[1.,0.,0.]])
b=np.array([[0.,0.,0.,0.],[0.,1.,-1.,2.]])
q=[dict(xyz=[0.,0.,0.],supportRows=[0,1])]
args=(x,b,np.zeros_like(x),q,a['methods'])
mask=a['zeroElisionEligible']
old,_=calculate(*args,mask)
assert old[0]['support']==[0,1] and old[0]['supportDiff']==[]
for name,k in [('I1',1),('M2',2),('M3',3),('D1',1)]:
    full=old[0]['fields'][name]
    assert scalar_products(full,k)==[0,k,k,k]
    assert scalar_products(dict(products=[0,1,1,1]),k)==[0,k,k,k]
    for flags,exps in [(mask,0),({},2*k)]:
        r,_=calculate(*args,flags,selected=(name,(0,)))
        assert r[0]['supportCount']==2 and r[0]['supportDiff'] is None
        assert r[0]['fields'][name]['exp']==exps and r[0]['fields'][name]['value']==[0.]
    r,_=calculate(*args,mask,selected=(name,(1,2,3)))
    assert r[0]['fields'][name]['value']==full['value'][1:]
print('default API and 4 selected paths; proven/unproven zero, support, scalar counts')
pa=show(root,'50',{'row':417118},'I1','pressure',raw=True)['points'][0]
assert pa['id']==11 and pa['raw']['row']==417118
start=[906.27,1290.2,444.22]
segment=dict(a=dict(xyz=start),b=dict(xyz=[908.27,1290.2,444.22]),count=9)
for count in (9,17,33):
    pts=resolve_points(dict(line=dict(segment,count=count)),None,None)
    assert len(pts)==count and pts[-1]['distance']==2. and pts[0]['xyz']==start
rejects(lambda:resolve_points(dict(line=dict(segment,b=segment['a'])),None,None))
rejects(lambda:resolve_points(dict(point=dict(xyz=[0,0,math.inf])),None,None))

def run(name,quantity,**pos):
    request=out/(name+'.json')
    request.write_text(json.dumps(dict(label='50',condition='A0',method=name,quantity=quantity,**pos)))
    result=out/name
    evaluate(root,request,result)
    doc=show_result(result/'result.json')
    assert set(doc['result']['work']['secondsWallCPU'])=={'common','W',name}
    assert doc['request']['refs']['selectionRef']!=doc['result']['additionalQRef']
    assert all(set(p['fields'])=={'W',name} for p in doc['points'])
    return doc['points']

single=run('I1','pressure',point=dict(row=417118))
assert single[0]['fields']['I1']['value']==pa['methods']['I1']['G']
assert single[0]['fields']['W']['value']==pa['W']
assert single[0]['position']['raw']==pa['raw']
rejects(lambda:evaluate(root,out/'I1.json',out/'I1'))
rejects(lambda:evaluate(root,out/'I1.json',root/'50'))
bad=read(out/'I1/request.json')
bad['refs']['PRef']=None
(out/'bad.json').write_text(json.dumps(bad))
rejects(lambda:evaluate(root,out/'bad.json',out/'wrong-version'))
assert not (out/'wrong-version').exists()
velocity=run('D1','velocity',line=segment)
assert len(velocity)==9 and all(p['position']['raw'] is None for p in velocity)
assert all(p['position']['distance']==i/4 for i,p in enumerate(velocity))
print('explicit data/row, no overwrite, version mismatch, fixed endpoints and new Q')
with h5py.File(root/'50'/a['hdf5']['file'],'r') as f:
    x=f['source/xyz'][:]
    raw=f['source/value'][:]
    matrix=covariance(f['model/D1/u'][:])
for name,points,cols in [('I1',single,slice(0,1)),('D1',velocity,slice(1,4))]:
    errors=[]
    for p in points:
        pos=p['position']['xyz']
        ids=np.flatnonzero(np.sum((x-pos)**2,axis=1)<7.2**2)
        assert len(ids)==p['supportCount']
        # Independent implementation uses raw A, cubic difference form, cofactors, math.fsum.
        check=independent(dict(p,support=ids),x,raw[:,cols],[name],fit,matrix)
        assert not check['supportDifference']
        for key,stats in [('W',check['W']),(name,check['G'][name])]:
            assert all(math.isfinite(v) for v in stats['difference'])
            errors.append(dict(id=p['id'],field=key,difference=stats['difference'],sumAbs=stats['sumAbs']))
        g=p['fields'][name]
        assert g['delta']==[v-w for v,w in zip(g['value'],p['fields']['W']['value'])]
        if name=='D1':
            v=p['velocity']
            assert v['vector_error']==math.hypot(*g['delta'])
            assert v['speed_difference']==math.hypot(*g['value'])-math.hypot(*p['fields']['W']['value'])
    print(json.dumps(dict(method=name,independent=errors,maxAbs=max(abs(v) for e in errors for v in e['difference']))))

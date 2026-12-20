"""Independent SPL4-to-coefficient comparison, bounded one upload window at a time."""
import json, sys
from pathlib import Path
import numpy as np
from phase35_f_reference import read_rows, cov, reference_v3

population, directory = map(Path, sys.argv[1:])
record = json.loads((directory/'full-state.json').read_bytes())
state = record['state']
n = 3248901
assert state['render']['K'] == state['source']['rows'] == n
assert state['render']['budget'] is None and state['render']['stride'] == 1
def mapped(name, cols=24):
    path = directory/name
    assert path.stat().st_size == n*cols*4
    return np.memmap(path, mode='r', dtype='<f4').reshape(n,cols)
packed = mapped('full-packed.bin')
coeff = mapped('full-coeff.bin',12)
end = 0
peak = np.zeros(12)
different = np.zeros(12, dtype=np.int64)

for first, count in record['windows']:
    assert first == end and count == min(32768,n-first)
    end += count
    data = read_rows(population, count, 1, first)
    rows, valid, (c,v,C) = data
    a, b = packed[first:end],coeff[first:end]
    assert valid.all() and np.array_equal(rows[:,:20],a[:,:20])
    assert np.array_equal(rows[:,21],a[:,21])
    assert np.array_equal(rows[:,20],a.view('<u4')[:,20])
    assert np.array_equal(valid,a.view('<u4')[:,22]) and (b[:,11]>=0).all()
    _,v0,_ = cov(rows,raw_variance=True)
    expected = np.column_stack([c,v0,C[:,0,0],C[:,1,1],C[:,2,2],rows[:,21],
                                 C[:,0,1],C[:,0,2],C[:,1,2],1/(1+np.exp(-rows[:,3]))])
    assert np.isfinite(expected).all() and np.isfinite(b).all()
    peak = np.maximum(peak, np.abs(expected-b).max(0))
    different += (expected.astype('<f4')!=b).sum(0)
    np.testing.assert_allclose(b,expected,rtol=2.e-6,atol=1.e-8)
assert end == n
tested = []
for stride,cap in [(1,None),(3,30001),(8,30000)]:
    render=dict(state['render'],stride=stride,budget=cap)
    stats,order,values,bounds,ids=reference_v3(population,dict(state,render=render))
    z=values[:,9]
    assert stats['projectionFromPose'] and stats['K']==(n+stride-1)//stride
    assert stats['A']==min(stats['V'],cap or n)
    assert (z>0).all() and (np.diff(order)>0).all() and (order%stride==0).all()
    assert (np.diff(order[ids])[np.diff(z[ids])==0]>0).all()
    tested.append(dict(stats,stride=stride,orderEnds=order[ids][[0,-1]].tolist()))
print(json.dumps(dict(offlineOnly=True, rows=n, windows=len(record["windows"]), originalWordsAndRowIds=True,
    invalid=0, maxAbs=peak.tolist(), f32Different=different.tolist(), reference=tested,positiveAndStable=True)))

"""Read closed Aso releases, verify raw columns, recount work. Never evaluate G."""
from itertools import product
import math
from pathlib import Path
import struct
import sys
import time

import h5py
import numpy as np

from .contract import checked,digest,emit,load_json,N
from .spatial_archive import reopen,desc,valid_zero
from .spatial_points import reference
from .spatial_evaluate import scalar_products


def controls():
    # Eight zero rows occupy eight octants. A duplicate remains a separate source.
    x=np.array(list(product((-1.,1.),repeat=3))+[(1.,1.,1.)])
    a=reference(x,np.zeros((9,4)),np.zeros(3),np.arange(9))
    assert a['interior'] and a['octants']==8 and a['n']==9 and a['bias']>0 and a['W']==[0.]*4
    assert valid_zero('-0.000e-5',-0.) and not valid_zero('-0',0.) and not valid_zero('1e-400',0.)
    assert not valid_zero('',0.) and not valid_zero('Infinity',math.inf)
    return a


def f64(words):
    return bytes.fromhex(''.join(words))


def product_counts(values,K,nz):
    # Only the untagged Implement1 records counted active rows instead of terms.
    units={v.get('productUnit','legacy-row') for v in values}
    if units not in ({'legacy-row'},{'scalar'}):
        raise ValueError('mixed or unknown product units')
    unit=units.pop()
    expected=[int(n)*K for n in nz]
    if any(scalar_products(v,K)!=expected for v in values):
        raise ValueError('unexpected product count per position')
    raw=[sum(v['products'][i] for v in values) for i in range(4)]
    rows=[int(n)*len(values) for n in nz]
    actual=[n*K for n in rows]
    return dict(productUnit=unit,products=raw,scalarProductsByColumn=actual,
                rawProductsMatchScalarCount=raw==actual,rawProductsMatchRowCount=raw==rows)


def audit(data,field,label,view):
    folder=data/label
    meta,case,selection,path=reopen(data,label)
    reg=load_json(field/'registration.json')
    def read(d):
        assert reg['files'][d['file']]==[d['bytes'],d['sha256']]
        return checked(field,d).read_bytes()
    release=load_json(data/'index.json')
    assert release['registrationRef']==digest(field/'registration.json')
    manifest=load_json(checked(field,release['manifest']))
    pub=manifest['frames'][label]
    assert case['observationRef']==reg['observationRef']==manifest['observationRef']==digest(view/'manifest.json')
    ev=load_json(folder/'evaluation.json')
    assert pub['archiveRef']==ev['archiveRef']==digest(folder/'archive.json')
    assert pub['evaluationRef']==digest(folder/'evaluation.json')
    assert ev['methods']==meta['methodRefs']==pub['methodRefs']
    assert ev['QRef']==meta['QRef']==pub['QRef']
    assert pub['zeroElisionEligible']==meta['zeroElisionEligible']
    for d in ev['files']:checked(folder,d)
    index=load_json(checked(field,pub['blocks']))
    assert index['PRef']==meta['membershipRef']==ev['PRef']==pub['PRef']
    assert index['caseRef']==pub['fieldCaseRef']==meta['caseRef']
    assert index['frameRef']==pub['frameRef']==meta['frameRef']
    sizes={k:0 for k in 'xpvu'}
    neg=np.zeros(7,'i8')
    nz=np.zeros(4,'i8')
    velocity=allcols=first=nonidentity=0
    with h5py.File(path,'r') as f:
        assert np.array_equal(np.sort(f['source/slot'][:]),np.arange(N))
        for i,b in enumerate(index['blocks']):
            n=b['count']
            assert b['first']==first and n==min(N-first,8192)
            sl=slice(first,first+n)
            nonidentity+=int(np.count_nonzero(f['source/slot'][sl]!=f['source/row'][sl]))
            v=f['source/value'][sl]
            x=f['source/xyz'][sl]
            u=f['model/D1/u'][sl]
            assert np.all(f['source/state'][sl]==0) and np.all(np.isfinite(u))
            assert [f64(w) for w in b['bounds']]==[x.min(0).tobytes(),x.max(0).tobytes()]
            a=np.hstack([x,v])
            neg+=np.count_nonzero((a==0)&np.signbit(a),axis=0)
            nz+=np.count_nonzero(v,axis=0)
            velocity+=int(np.any(v[:,1:]!=0,axis=1).sum())
            allcols+=int(np.any(v!=0,axis=1).sum())
            for k,expected in [('x',x.tobytes()),('p',v[:,0].tobytes()+bytes(n)),
                               ('v',v[:,1:].tobytes()+bytes(3*n)),('u',u.tobytes())]:
                d=b['files'][k]
                assert d['file']==f'{label}-{k}-{i}.bin' and read(d)==expected
                sizes[k]+=len(expected)
            first+=n
    assert first==N and nz.tolist()==meta['nonzero']
    samples=load_json(checked(field,pub['samples']))
    assert samples['methodRefs']==ev['methods'] and samples['QRef']==ev['QRef']
    rows=load_json(folder/'points.json')
    assert len(rows)==len(samples['points'])==len(selection['points'])
    for i,(r,p,q) in enumerate(zip(rows,samples['points'],selection['points'])):
        assert i==r['id']==p['id'] and not r['supportDiff'] and not any(r['selectionWDiff'])
        assert f64(p['xyz'])==struct.pack('<3d',*q['xyz']) and len(set(r['support']))==len(r['support'])
        assert f64(p['W'])==struct.pack('<4d',*r['fields']['W']['value']) and not any(p['status'])
        for m,y in p['methods'].items():
            z=r['fields'][m]
            assert not any(y['status']) and f64(y['G'])==struct.pack('<4d',*z['value'])
            assert f64(y['delta'])==struct.pack('<4d',*z['delta'])
            assert y['reason']==z['direction_reason']
            for key,w in y['derived'].items():
                assert (w is None and z[key] is None) or bytes.fromhex(w)==struct.pack('<d',z[key])
    out={}
    for m,params in meta['methods'].items():
        K=len(params.get('alpha',[1]))
        assert all(meta['zeroElisionEligible'][m])
        values=[r['fields'][m] for r in rows]
        counts={k:sum(g[k] for g in values) for k in ('exp','expZero','subnormal')}
        assert counts['exp']==len(rows)*K*allcols
        for k in ('adds','termRoundZero','ampRoundZero','coefficientRoundZero'):
            counts[k]=[sum(g[k][j] for g in values) for j in range(4)]
        counts.update(product_counts(values,K,nz))
        if not counts['rawProductsMatchScalarCount']:
            print('COUNTER MISMATCH retained',label,m,counts['products'],counts['scalarProductsByColumn'])
        out[m]=dict(K=K,actualB=counts,expPerPosition=dict(pressure=int(nz[0])*K,velocity=velocity*K,
            simultaneous=allcols*K),bytesPerWorker={q:sizes['x']+sizes[q]+(sizes['u'] if m=='D1' else 0) for q in 'pv'})
    totals={k:[sum(r['fields']['W'][k][j] for r in rows) for j in range(4)] for k in ('products','adds')}
    summaries=load_json(folder/'independent.json')
    error={}
    for name in ('W',*out):
        diff=[(p['W'] if name=='W' else p['G'][name])['difference'] for p in summaries['points']]
        error[name]=np.max(np.abs(diff),axis=0).tolist()
    assert all(not p['supportDifference'] for p in summaries['points'])
    return dict(N=first,Q=len(rows),blocks=len(index['blocks']),nonIdentity=nonidentity,
        signedNegativeZero=neg.tolist(),nonzero=nz.tolist(),sourceColumnBytes=sizes,methods=out,
        W=dict(support=sum(len(r['support']) for r in rows),**totals),independent=dict(
        maxAbsoluteResidual=error,ids=[p['id'] for p in summaries['points']],exp=summaries['exp'],
        maxDirection=float(np.max(np.abs([r['difference'] for r in summaries['direction']]))),
        maxMetricDifference=max(abs(x[-1]) for x in summaries['recount'])))


def close(data,field,view):
    t,c=time.monotonic(),time.process_time()
    proof=controls()
    labels={s:audit(data,field,s,view) for s in ('50','0')}
    sel=load_json(data/'50/selection.json')
    subset=sel['points'][8:]
    assert len(set(tuple(p['xyz']) for p in subset))==len(subset)
    assert len(sel['trials'])<=16 and sel['line']==17
    mid=sel['points'][-9]
    center=next(p for p in sel['candidates'] if p['rank']==mid['center'])
    assert struct.pack('<3d',*mid['xyz'])==struct.pack('<3d',*center['xyz']) and 'group' not in center
    exp=sum(v['actualB']['exp'] for item in labels.values() for v in item['methods'].values())
    sep=sum(item['independent']['exp'] for item in labels.values())
    cause=load_json(data/'50/summation.json')['totalExp']
    assert exp<=679*N and sep<=56*N and cause<=14*N
    small={}
    for name in ('single','plane'):
        a=load_json(data/(name+'.json'))
        assert len(a['rows'])==29
        small[name]=[sum(f['exp'] for r in part for f in r['fields'].values())
                     for part in (a['rows'][:17],a['rows'][17:])]
    assert all(sum(x[i] for x in small.values())<=(7+405*8)*n for i,n in enumerate((17,12)))
    result=dict(schema='field-audit/1.0',labels=labels,proof=proof,exp=exp,independent=sep,cause=cause,small=small,
                wall=time.monotonic()-t,cpu=time.process_time()-c,
                files=[dict(**desc(p),path=str(p.relative_to(data))) for p in sorted(data.rglob('*')) if p.is_file()])
    emit(data/'audit.json',result)
    print({k:result[k] for k in ('exp','independent','cause','small','wall','cpu')})


if __name__=='__main__':close(*(Path(s) for s in sys.argv[1:]))

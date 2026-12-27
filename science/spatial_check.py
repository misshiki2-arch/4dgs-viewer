"""Independent read-only checks. Never import the producer's grid or evaluation kernel."""
import json
import math
from pathlib import Path
import resource
import sys
import time

import h5py
import numpy as np
from .contract import checked,digest,emit,load_json,N


def covariance(u):
    # Direct cofactors of the six stored-model matrix elements, not a rank-one solve.
    a,b,c=u.T
    z=.3*3.6**2
    v=z*(1+.25*(a*a+b*b+c*c))
    k=.75*z
    xx,yy,zz=v-k*a*a,v-k*b*b,v-k*c*c
    xy,xz,yz=-k*a*b,-k*a*c,-k*b*c
    A,B,C=yy*zz-yz*yz,xx*zz-xz*xz,xx*yy-xy*xy
    D,E,F=xz*yz-xy*zz,xy*yz-xz*yy,xy*xz-xx*yz
    det=xx*A+xy*D+xz*E
    assert np.all((xx>0)&(C>0)&(det>0))
    return (A,B,C,D,E,F),det,float(np.max(abs(xx+yy+zz-3*z)))


def stats(v,reference):
    values=[];absolute=[];largest=[]
    for column in v.T:
        terms=column[column!=0]
        values.append(math.fsum(terms))
        absolute.append(math.fsum(abs(terms)))
        largest.append(float(np.max(abs(terms),initial=0.)))
    return dict(value=values,sumAbs=absolute,maximum=largest,
                difference=[x-y for x,y in zip(reference,values)],terms=len(v))


def independent(point,x,raw,methods,fit,matrix):
    d=point['position']['xyz']-x
    a,b,c=d.T
    rr=(a*a+b*b)+c*c
    idx=np.flatnonzero(rr<7.2**2)
    r=np.sqrt(rr[idx])/3.6
    weight=((2-r)**3-4*np.maximum(0,1-r)**3)/(4*math.pi*3.6**3)
    W=stats(raw[idx]*(27*weight[:,None]),point['fields']['W']['value'])
    results={}
    for name in methods:
        values=[];rounded=0
        if name=='D1':
            (xx,yy,zz,xy,xz,yz),det,_=matrix
            z=(xx*a*a+yy*b*b+zz*c*c+2*(xy*a*b+xz*a*c+yz*b*c))/det
            params=[(1.,z,(2*math.pi)**1.5*np.sqrt(det))]
        else:
            winner=fit['ranking'][name][0]
            params=[]
            for s,m in zip(winner['s'],winner['m']):
                variance=.3*3.6**2*(s/20)
                params.append((m/16,rr/variance,(2*math.pi*variance)**1.5))
        for alpha,z,norm in params:
            exponential=np.exp(-.5*z)
            rounded+=int((exponential==0).sum())
            values.append((27*raw*alpha)*(exponential/norm)[:,None])
        q=point['fields'][name]
        g=stats(np.vstack(values),q['value'])
        g.update(expZero=rounded,deltaDifference=[d-(v-w) for d,v,w in zip(q['delta'],g['value'],W['value'])])
        results[name]=g
    return dict(id=point['id'],supportDifference=sorted(set(map(int,idx))^set(point['support'])),
                W=W,G=results)


def check(root,label,old):
    start=time.monotonic();cpu=time.process_time()
    folder=root/label
    archive=load_json(folder/'archive.json')
    evaluation=load_json(folder/'evaluation.json')
    assert evaluation['archiveRef']==digest(folder/'archive.json') and evaluation['QRef']==digest(folder/'selection.json')
    for f in evaluation['files']:checked(folder,f)
    rows=load_json(folder/'points.json')
    metrics=load_json(folder/'metrics.json')
    fit=load_json(root/'fit.json')
    with h5py.File(checked(folder,archive['hdf5']),'r') as f:
        x=f['source/xyz'][:]
        raw=f['source/value'][:]
        assert (raw*27).tobytes()==f['model/b0'][:].tobytes()
        u=f['model/D1/u'][:] if 'D1' in archive['methods'] else None
    matrix=covariance(u) if u is not None else None
    refit={}
    for name,params in archive['methods'].items():
        if name=='D1':continue
        m=fit['ranking'][name][0]
        assert sum(m['m'])==16 and sum(i*j for i,j in zip(m['s'],m['m']))==320
        refit[name]=[v-(.3*3.6**2)*(s/20) for v,s in zip(params['variance'],m['s'])]
    legacy=[]
    if label=='50':
        known={r['point_id']:r for r in map(json.loads,(old/'evaluation2/results.jsonl').read_text().splitlines())}
        for row in rows[:8]:
            k=row['position']['knownId']
            item=known[k]
            assert row['position']['xyz']==item['xyz']
            oracle=load_json(old/'evaluation2'/('oracle-%d.json'%k))
            for name,field in [('W','W'),('I1','G')]:
                for j,v in enumerate(row['fields'][name]['value']):
                    desc=next(c for c in oracle['comparisons'] if c['field']==field and c['component']==j)
                    legacy.append(dict(point=k,method=name,j=j,step1Difference=v-item[field][j],
                        oracleDifference=v-desc['oracle'],insideStep1Bound=abs(v-desc['oracle'])<=desc['bound']))
        points=[next(r for r in rows if r['position'].get('knownId')==129)]
        for key in ('change','edge','interior','sparse'):
            hit=[r for r in rows if r['position']['group']==key]
            if hit:points.append(hit[0])
        line=[r for r in rows if r['position']['group']=='line']
        if line:points.extend((line[0],line[-1]))
    else:points=rows[:1]
    assert len(points)<=(7 if label=='50' else 1)
    separate=[]
    for p in points:
        entry=independent(p,x,raw,archive['methods'],fit,matrix)
        separate.append(entry)
        emit(folder/('independent-%d.json'%p['id']),entry)
    direction=[]
    if u is not None:
        for i in (0,255,256,8191,8192,N-1):
            dif=x-x[i]
            r2=dif[:,0]**2+dif[:,1]**2+dif[:,2]**2
            z=dif[(r2<7.2**2)&(np.arange(N)!=i)]/7.2
            norm=np.sqrt((z*z).sum(axis=1))
            t=1-norm*norm
            den=math.fsum(t*norm)
            vec=np.array([math.fsum(col*t)/den if den else 0. for col in z.T])
            direction.append(dict(row=i,neighbors=len(z),difference=(vec-u[i]).tolist()))
    recount=[]
    with h5py.File(folder/'evaluation.h5','r') as f:
        w=f['q/W'][:]
        assert w.shape==(len(rows),4)
        for name in archive['methods']:
            g=f['q/'+name+'/G'][:]
            assert np.array_equal(g-w,f['q/'+name+'/delta'][:])
            assert np.array_equal(g,np.array([p['fields'][name]['value'] for p in rows]))
            for group,tab in metrics.items():
                ids=tab['ids']
                if not ids:continue
                for key,cols in [('pressure',[0]),('vector',[1,2,3])]:
                    e=(g-w)[ids][:,cols]
                    diff=math.sqrt(math.fsum(e.ravel()**2)/len(ids))-tab['methods'][name][key]['rmse']
                    recount.append([group,name,key,diff])
    emit(folder/'independent.json',dict(points=separate,legacy=legacy,direction=direction,recount=recount,
        varianceDifference=refit,traceError=matrix[2] if matrix is not None else None,
        exp=sum(g['terms'] for p in separate for g in p['G'].values()),
        wall=time.monotonic()-start,cpu=time.process_time()-cpu,
        peakKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss))


if __name__=='__main__':
    check(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]))

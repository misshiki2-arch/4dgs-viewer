"""Bounded CPU evaluation, one output at a time, with persistent row-order sums."""
import collections
import itertools
import math
from pathlib import Path
import sys
import time

import h5py
import numpy as np

from .contract import digest,emit,load_json,require
from .metrics import row_metrics,scalar
from .spatial_model import BLOCK,ETA,H,R,VAR,WN,ORDER,norm2
from .spatial_archive import desc,measure,reopen
from .spatial_points import STRATA


class Ordered:
    """Two serial prefix scans implement Neumaier without blockwise reassociation."""
    def __init__(self):
        self.hi=self.lo=0.

    def add(self,terms):
        if not len(terms):return
        scan=np.add.accumulate(np.r_[self.hi,terms])
        before,after=scan[:-1],scan[1:]
        error=np.where(abs(before)>=abs(terms),(before-after)+terms,(terms-after)+before)
        self.hi=float(after[-1])
        self.lo=float(np.add.accumulate(np.r_[self.lo,error])[-1])

    def value(self):
        return self.hi+self.lo


def scalar_products(record,K):
    if 'productUnit' not in record:  # Implement1 counted rows, including K=1 for W.
        return [n*K for n in record['products']]
    if record['productUnit']!='scalar':
        raise ValueError('unknown product unit')
    return record['products']


class Cell:
    def __init__(self):
        self.sums=[Ordered() for _ in range(7)]
        self.absolute=[Ordered() for _ in range(4)]
        self.counters={k:[0]*4 for k in ('products','adds','termRoundZero','ampRoundZero','coefficientRoundZero')}
        self.exps=self.zero=self.subnormal=0

    def consume(self,j,v,rounds):
        self.counters['products'][j]+=v.size
        self.counters['termRoundZero'][j]+=int(rounds)
        values=v[v!=0]
        self.counters['adds'][j]+=len(values)
        self.sums[j].add(values)
        self.absolute[j].add(abs(values))

    def record(self,grad):
        return dict(value=[s.value() for s in self.sums[:4]],absolute=[s.value() for s in self.absolute],
                    gradient=[s.value() for s in self.sums[4:]] if grad else None,
                    exp=self.exps,expZero=self.zero,subnormal=self.subnormal,
                    productUnit='scalar',**self.counters)


def evaluate_w(state,d,r2,b,active,gradient):
    idx=np.flatnonzero(r2<R*R)
    r=np.sqrt(r2[idx])
    q=r/H
    weight=np.where(q<=1,1-1.5*q*q+.75*q*q*q,.25*(2-q)**3)*WN
    for j in range(4):
        take=active[idx,j]
        coef=b[idx[take],j]
        w=weight[take]
        terms=coef*w
        state.consume(j,terms,np.count_nonzero((terms==0)&(coef!=0)&(w!=0)))
    if gradient:
        take=active[idx,0]&(r!=0)
        t=q[take]
        fp=np.where(t<=1,-3*t+2.25*t*t,-.75*(2-t)**2)
        for k in range(3):
            state.sums[k+4].add(b[idx[take],0]*(fp*d[idx[take],k]/(math.pi*H**4*r[take])))
    return idx


def gaussian(cells,d,r2,b,active,direction,params,gradients):
    """Validate geometry even for proven zeros. Evaluate exp only on the required union."""
    use=np.flatnonzero(active.any(axis=1))
    K=len(params.get('alpha',[1]))
    shape=(len(use),K,len(cells))
    exp=np.empty(shape)
    normals=[]
    inverse=[]
    for k in range(K):
        if direction is None:
            v=params['variance'][k]
            exponent=-r2/(2*v)
            normals.append(params['normalizationParameters'][k])
            inverse.append(v)
        else:
            s=norm2(direction)
            a=VAR*(1+ETA*s/2)
            parallel=VAR*(1-ETA*s)
            c=3*ETA*VAR/2
            dot=sum(d[:,:,j]*direction[:,j,None] for j in range(3))
            second=c*dot/(a*parallel)[:,None]
            quad=sum(d[:,:,j]*(d[:,:,j]/a[:,None]+direction[:,j,None]*second) for j in range(3))
            exponent=np.where(s[:,None]==0,-r2/(2*VAR),-.5*quad)
            normals.append(np.where(s==0,params['i1'],1/((2*math.pi)**1.5*np.sqrt(a*a*parallel)))[use])
            inverse.append((a,second))
        if not np.isfinite(exponent).all():raise ArithmeticError('nonfinite exponent')
        exp[:,k,:]=np.exp(exponent[use])
    for col,cell in enumerate(cells):
        e=exp[:,:,col]
        cell.exps+=e.size
        cell.zero+=int(np.count_nonzero(e==0))
        cell.subnormal+=int(np.count_nonzero((e!=0)&(e<sys.float_info.min)))
    for j in range(4):
        keep=active[use,j]
        ids=use[keep]
        if not len(ids):continue
        coef=b[ids,j,None]*np.asarray(params.get('alpha',[1.]))
        amp=coef*(np.asarray(normals) if direction is None else normals[0][keep,None])
        coefficient_zero=int(np.count_nonzero((coef==0)&(b[ids,j,None]!=0)))
        amp_zero=int(np.count_nonzero((amp==0)&(coef!=0)))
        for col,cell in enumerate(cells):
            e=exp[keep,:,col]
            v=amp*e
            cell.counters['coefficientRoundZero'][j]+=coefficient_zero
            cell.counters['ampRoundZero'][j]+=amp_zero
            cell.consume(j,v,np.count_nonzero((v==0)&(amp!=0)&(e!=0)))
            if j==0 and gradients[col]:
                for ax in range(3):
                    if direction is None:
                        inv=d[ids,col,ax,None]/np.asarray(inverse)
                    else:
                        a,second=inverse[0]
                        inv=(d[ids,col,ax]/a[ids]+direction[ids,ax]*second[ids,col])[:,None]
                    cell.sums[4+ax].add((-v*inv).ravel())


def calculate(x,b,u,points,methods,eligibility,normal=None,*,selected=None):
    """selected=(method,column indices) evaluates only that slice for a new Q.
    Keep the full definitions: W uses the I1 mask and D1 uses its normalizer.
    """
    targets=methods
    requested=np.ones(4,dtype=bool)
    if selected is not None:
        name,cols=selected
        require(name in ORDER and tuple(cols) in ((0,),(1,2,3)), 'REQUEST_ERROR','method or columns')
        targets={name:methods[name]}
        requested=np.isin(np.arange(4),cols)
    n=len(x)
    q=np.asarray([p['xyz'] for p in points],dtype='f8')
    gradients=[p.get('gradient',False) for p in points]
    states={k:[Cell() for _ in q] for k in ('W',*targets)}
    support=[[] if selected is None else 0 for _ in q]
    clocks={k:[0.,0.] for k in ('common',*states)}
    def tick(name):
        nonlocal wall,cpu
        t,c=time.monotonic(),time.process_time()
        clocks[name][0]+=t-wall
        clocks[name][1]+=c-cpu
        wall,cpu=t,c
    start=wall=time.monotonic()
    cpu=time.process_time()
    flags={m:np.asarray(eligibility.get(m,[False]*4),bool) for m in ('I1',*targets)}
    first=None
    with np.errstate(over='raise',invalid='raise',divide='raise',under='ignore'):
        for base in range(0,n,BLOCK):
            rows=slice(base,base+BLOCK)
            coef=b[rows]
            xyz=x[rows]  # Add the broadcast axis only after reading an HDF5 slice.
            act={k:requested & ((coef!=0)|~ok) for k,ok in flags.items()}
            for qi in range(0,len(q),8):
                pt=slice(qi,qi+8)
                d=q[None,pt,:]-xyz[:,None,:]
                r2=norm2(d)
                if not np.isfinite(r2).all():raise ArithmeticError('distance')
                tick('common')
                for j,cell in enumerate(states['W'][pt]):
                    hits=evaluate_w(cell,d[:,j],r2[:,j],coef,act['I1'],gradients[qi+j])
                    if selected is None:
                        support[qi+j].extend((hits+base).tolist())
                    else:
                        support[qi+j]+=len(hits)
                tick('W')
                for name,v in targets.items():
                    directions=None
                    if name in ('D1','D1n'):
                        directions=(u if name=='D1' else normal)[rows]
                        v=dict(v,i1=methods['I1']['normalizationParameters'][0])
                    gaussian(states[name][pt],d,r2,coef,act[name],directions,v,gradients[pt])
                    tick(name)
                if first is None:
                    first=dict(seconds=wall-start,rows=len(coef),points=len(q[pt]),
                               remainingEstimate=(wall-start)*(n*len(q)/(len(coef)*len(q[pt]))-1))
                    if selected is None:
                        print('evaluation estimate',first,flush=True)
    result=[]
    for i,p in enumerate(points):
        rec={k:s[i].record(gradients[i]) for k,s in states.items()}
        w=rec['W']
        for name in targets:
            g=rec[name]
            g['delta']=[a-b for a,b in zip(g['value'],w['value'])]
            if gradients[i]:
                g['gradientDiff']=[a-b for a,b in zip(g['gradient'],w['gradient'])]
                g['gradientError']=math.hypot(*g['gradientDiff'])
        if selected is not None:
            for record in rec.values():
                for key,values in record.items():
                    if isinstance(values,list) and len(values)==4:
                        record[key]=[values[j] for j in cols]
            result.append(dict(id=i,position=p,fields=rec,supportCount=support[i],
                               supportDiff=None,selectionWDiff=None,comparison='NO_INDEPENDENT_SELECTION'))
            continue
        support_diff=sorted(set(support[i])^set(p.get('supportRows',support[i])))
        result.append(dict(id=i,position=p,fields=rec,support=support[i],supportDiff=support_diff,
                           selectionWDiff=[a-b for a,b in zip(w['value'],p.get('W',w['value']))]))
    return result,dict(first=first,secondsWallCPU=clocks,distances=n*len(q),N=n,Q=len(q))


def describe(ids,vs,refs,tau):
    v=scalar(vs,ids,refs,tau)
    ordered=sorted(map(abs,vs))
    for k,p in [('median',.5),('p95',.95)]:
        v[k]=ordered[math.ceil(p*len(vs))-1] if vs else None
    return v


def summarize(rows,methods,scales):
    for row in rows:
        fields=row['fields']
        for name in methods:
            g=fields[name]
            g.update(row_metrics(fields['W']['value'],g['value'],scales))
    output={}
    for group in (*STRATA,'main','known','zero','line','synthetic'):
        subset=[r for r in rows if (r['position']['group'] in STRATA if group=='main'
                                    else r['position']['group']==group)]
        ids=[r['id'] for r in subset]
        results={};pairs={}
        for name in methods:
            gg=[r['fields'][name] for r in subset]
            ww=[r['fields']['W']['value'] for r in subset]
            result={}
            for j,field in enumerate(('pressure','vx','vy','vz','speed','vector')):
                values=[g['delta'][j] if j<4 else g['speed_difference' if j==4 else 'vector_error'] for g in gg]
                refs=[w[j] for w in ww] if j<4 else [g['speed_W'] for g in gg]
                result[field]=describe(ids,values,refs,1e-12*scales['velocity' if j else 'pressure'])
            reasons=collections.Counter(g['direction_reason'] for g in gg if g['direction_reason'])
            angles=[g['direction_degrees'] for g in gg if g['direction_reason'] is None]
            result['direction']=dict(undefined=dict(reasons),valid=len(angles),
                mean=math.fsum(angles)/len(angles) if angles else None,max=max(angles,default=None))
            if group in ('line','synthetic') and subset:
                result['extrema']=extrema(ww,gg,subset)
            results[name]=result
        for a,b in itertools.combinations(methods,2):
            tab={}
            for field in ('pressure_residual','vector_error'):
                diffs=[abs(r['fields'][b][field])-abs(r['fields'][a][field]) for r in subset]
                tab[field]=dict(better=sum(v<0 for v in diffs),worse=sum(v>0 for v in diffs),
                                equal=diffs.count(0),worstIncrease=max(diffs,default=None),
                                worstId=ids[diffs.index(max(diffs))] if diffs else None)
            pairs[a+'-'+b]=dict(common=ids,missingLeft=[],missingRight=[],**tab)
        output[group]=dict(ids=ids,methods=results,pairs=pairs)
    return output


def extrema(ww,gg,rows):
    def stats(v):
        return {name:dict(value=f(v),at=[i for i,a in enumerate(v) if a==f(v)])
                for name,f in [('min',min),('max',max)]}
    out=[]
    for j in range(4):
        w,g=[v[j] for v in ww],[v['value'][j] for v in gg]
        a,b=w.index(max(w)),g.index(max(g))
        out.append(dict(W=stats(w),G=stats(g),GatWmax=g[a],WatGmax=w[b],difference=g[b]-w[a],
                        arcDifference=rows[b]['position']['s']-rows[a]['position']['s']))
    return out


def sidecar(path,rows,methods):
    data={}
    loc=[r['position'] for r in rows]
    data['q/xyz']=np.asarray([p['xyz'] for p in loc],'<f8')
    data['q/sourceRow']=np.asarray([p.get('row') if p.get('row') is not None else -1 for p in loc],'<i8')
    data['q/support']=np.asarray([len(r['support']) for r in rows],'<u4')
    data['q/flags']=np.asarray([sum((1<<i) for i,k in enumerate(('interior','sparse','empty','edge','change','surface'))
                                    if p.get(k)) for p in loc],'<u4')
    idx=[r['id'] for r in rows if r['fields']['W']['gradient'] is not None]
    data['gradient/index']=np.asarray(idx,'<u4')
    for name in ['W',*methods]:
        def values(col):
            return np.asarray([r['fields'][name][col] for r in rows],'<f8')
        if name=='W':
            data['q/W']=values('value')
            data['q/Wstate']=np.zeros((len(rows),4),'u1')
        else:
            for col,k in [('G','value'),('delta','delta')]:
                data['q/'+name+'/'+col]=values(k)
                data['q/'+name+'/'+('state' if col=='G' else 'deltaState')]=np.zeros((len(rows),4),'u1')
        data['gradient/'+name+'/pressure']=np.array([rows[i]['fields'][name]['gradient'] for i in idx],'<f8').reshape(-1,3)
        data['gradient/'+name+'/state']=np.zeros((len(idx),3),'u1')
    with h5py.File(path,'x') as f:
        f.attrs['schema']='field-evaluation/1.0'
        for k,v in data.items():f.create_dataset(k,data=v)
    with h5py.File(path,'r') as f:
        for k,v in data.items():assert f[k][:].tobytes()==v.tobytes()


def run(root,label):
    folder=root/label
    cost={}
    with measure(cost,'read'):
        meta,case,selection,path=reopen(root,label)
        methods=meta['methods']
        with h5py.File(path,'r') as f:
            x=f['source/xyz'][:]
            b=f['model/b0'][:]
            u=f['model/D1/u'][:] if 'D1' in methods else None
    with measure(cost,'evaluate'):
        rows,work=calculate(x,b,u,selection['points'],methods,meta['zeroElisionEligible'])
        emit(folder/'rows.json',rows)
    with measure(cost,'metrics'):
        metrics=summarize(rows,methods,case['scales'])
        emit(folder/'metrics.json',metrics)
        emit(folder/'points.json',rows)
        sidecar(folder/'evaluation.h5',rows,methods)
    emit(folder/'evaluation.json',dict(schema='field-evaluation/1.0',archiveRef=digest(folder/'archive.json'),
        PRef=meta['membershipRef'],QRef=meta['QRef'],methods=meta['methodRefs'],arithmetic=case['arithmetic'],
        work=work,cost=cost,files=[desc(folder/k) for k in ('points.json','metrics.json','evaluation.h5')],
        statusCodes=['valid','missing','invalid','unrepresentable','not evaluated','undefined']))


if __name__=='__main__':
    run(Path(sys.argv[1]),sys.argv[2])

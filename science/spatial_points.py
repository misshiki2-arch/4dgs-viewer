"""Freeze stratified comparison positions using geometry and W only."""
import math
import numpy as np
from .contract import CHECK_POINTS
from .field import Sum
from .spatial_model import R,H,WN,norm2,direction,shape

STRATA=('change','edge','interior','sparse')


def ranks(n,m):
    m=min(n,m)
    return [((2*j+1)*n)//(2*m) for j in range(m)]


def reference(x,b,q,ids):
    d=q-x[ids]
    octants={tuple(v>0) for v in d if all(v!=0)}
    w=[Sum() for _ in range(4)]
    grad=[Sum() for _ in range(3)]
    for row,v,r2 in zip(ids,d,norm2(d)):
        r=math.sqrt(r2)
        t=r/H
        wt=shape(t)*WN
        for a,c in zip(w,b[row]):
            if c:a.add(float(c)*wt)
        if r and b[row,0]:
            f=-3*t+2.25*t*t if t<=1 else -.75*(2-t)**2
            for a,c in zip(grad,v):
                a.add(float(b[row,0])*(f*float(c)/(math.pi*H**4*r)))
    u,_=direction(-d)
    interior=len(ids)>=8 and len(octants)==8
    return dict(n=len(ids),octants=len(octants),interior=interior,sparse=not interior,
                empty=not len(ids),bias=math.hypot(*u),grad=[a.value() for a in grad],
                W=[a.value() for a in w],edge=False,change=False)


def line_candidates(pool,excluded):
    eligible=[p for p in pool if tuple(p['xyz']) not in excluded
              and 0<p['slope']<math.inf]
    eligible.sort(key=lambda p:(-p['slope'],p['rank']))
    trials=[]
    for p in eligible[:16]:
        c=np.array(p['xyz'])
        e=np.array(p['grad'])/p['slope']
        a,b=c-R*e,c+R*e
        line=[a if i==0 else b if i==16 else c if i==8 else
              (1-i/16)*a+(i/16)*b for i in range(17)]
        reason=None
        if not np.isfinite(line).all():reason='nonfinite'
        elif any(tuple(v) in excluded for v in line):reason='known/used/main'
        elif len(set(map(tuple,line)))!=17:reason='duplicate'
        trials.append(dict(center=p['rank'],reason=reason))
        if reason is None:
            return [dict(xyz=v.tolist(),group='line',s=math.dist(a,b)*(i/16),
                         center=p['rank'],gradient=True) for i,v in enumerate(line)],trials
    return [],trials


def freeze(grid,b,profile,label,used=()):
    x=grid.x
    if label=='0':
        return dict(points=[dict(group='zero',row=i,xyz=x[i].tolist()) for i in ranks(len(x),8)])
    known=profile['Q']['points']
    previous={tuple(p['xyz']) for p in known}|set(map(tuple,used))
    seen=set(previous)
    pool=[]; dropped=[]
    lists=(np.arange(len(x)),np.flatnonzero(b[:,0]))
    for which,rows in enumerate(lists):
        for j,rank in enumerate(ranks(len(rows),512)):
            row=int(rows[rank])
            for shifted in (0,1):
                q=x[row].copy()
                if shifted:q[(j%6)//2]+=1.5*(-1 if j%2 else 1)
                key=[which,j,shifted]
                if tuple(q) in seen:
                    dropped.append(dict(rank=key,xyz=q.tolist(),origin=row,
                                        reason='known/used' if tuple(q) in previous else 'duplicate'))
                    continue
                seen.add(tuple(q))
                ids=grid.neighbors(q)
                p=reference(x,b,q,ids)
                p.update(xyz=q.tolist(),rank=key,origin=row,row=None if shifted else row,
                         slope=math.hypot(*p['grad']),supportRows=list(map(int,ids)))
                pool.append(p)
    for field,group in [('bias','edge'),('slope','change')]:
        candidates=sorted((p for p in pool if p[field]>0 and (group!='edge' or p['n']>=8)),
                          key=lambda p:(-p[field],p['rank']))
        for p in candidates[:(len(candidates)+3)//4]:
            p[group]=True
    primary=[]
    for group in STRATA:
        for shifted in (0,1):
            available=[p for p in pool if p[group] and 'group' not in p and p['rank'][2]==shifted]
            for i in ranks(len(available),8):
                entry=available[i]
                entry.update(group=group,gradient=group=='change' and len(primary)<4)
                primary.append(entry)
    line,trials=line_candidates(pool,previous|{tuple(p['xyz']) for p in primary})
    control=[dict(group='known',xyz=known[k]['xyz'],knownId=k) for k in CHECK_POINTS]
    return dict(points=control+primary+line,candidates=pool,dropped=dropped,knownQ=profile['Q_sha256'],
                previousQueries=list(used),trials=trials,main=len(primary),line=len(line))

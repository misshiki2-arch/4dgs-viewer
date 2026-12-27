"""Step 2, A0 only. No sampling or display threshold belongs to these kernels."""
import itertools
import math
import time
import numpy as np

H = 3.6
R = H * 2
V = 27.
VAR = 3.888
ETA = .5
WN = 1 / (math.pi * H**3)
BLOCK = 8192
PAIR = 65536
ORDER = ('I1','M2','M3','D1')
MULT = (10,13,16,18,20,22,25,30,40)


def shape(q):
    return 1-1.5*q*q+.75*q*q*q if q <= 1 else .25*(2-q)**3


def fit(a0):
    """Enumerate the integer lattice once. The fine grid cannot rerank the fit."""
    def integrate(n):
        q = [(j+.5)/n for j in range(2*n)]
        w = [shape(r)/math.pi for r in q]
        def integral(g):
            return math.fsum(4*math.pi*r*r*f*y/n for r,f,y in zip(q,w,g))
        def kernel(r,v):
            return math.exp(-r*r/(2*v))/(2*math.pi*v)**1.5
        return dict(C=integral(w), B={k:integral(kernel(r,.3*(k/20)) for r in q) for k in MULT})
    def score(table,k,m):
        cross = math.fsum(a/16*table['B'][s] for a,s in zip(m,k))
        same = math.fsum((a*b/256)/(2*math.pi*.3*(s/20+t/20))**1.5
                         for a,s in zip(m,k) for b,t in zip(m,k))
        return table['C'] - 2*cross + same
    coarse, fine = integrate(256),integrate(512)
    result = dict(grid=MULT,denominators=[20,16],moments=[16,320],midpoint=[256,512],
                  integrals=[coarse,fine],objective='L2 squared, whole 3D space, unit h',
                  tie='J then scale numerators then weight numerators',methods={},ranking={})
    for name,count in zip(ORDER,(1,2,3)):
        valid = []
        for k in itertools.combinations(MULT,count):
            for breaks in itertools.combinations(range(1,16),count-1):
                m = tuple(b-a for a,b in zip((0,)+breaks,breaks+(16,)))
                if sum(x*y for x,y in zip(k,m))==320:
                    valid.append((score(coarse,k,m),k,m))
        valid.sort()
        result['ranking'][name]=[dict(J=j,s=k,m=m,J512=score(fine,k,m) if i<2 else None,
                                      selected=i==0) for i,(j,k,m) in enumerate(valid)]
        _,k,m=valid[0]
        variance=[VAR*(s/20) for s in k]
        norm=[(2*math.pi*v)**-1.5 for v in variance]
        if count==1:
            assert variance==[a0['variance']]
            norm=[a0['normalizer']]
        result['methods'][name]=dict(alpha=[a/16 for a in m],variance=variance,
                                     normalizationParameters=norm)
    result['methods']['D1']=dict(variance0=[VAR],eta=[ETA])
    return result


def norm2(d):
    return (d[...,0]*d[...,0]+d[...,1]*d[...,1])+d[...,2]*d[...,2]


def direction(d):
    z=d/R
    r2=norm2(z)
    weight=1-r2
    denominator=math.fsum(weight*np.sqrt(r2))
    if not denominator:
        return [0.,0.,0.],1
    u=np.array([math.fsum(weight*axis) for axis in z.T])/denominator
    length=math.hypot(*u)
    if not math.isfinite(length):
        raise ArithmeticError('D1 direction')
    return (u/length,2) if length>1 else (u,0)


class Grid:
    """Lexicographic integer cells. Only W extraction and D1 geometry use this index."""
    def __init__(self,x):
        self.x=x
        cells=np.floor(x/R).astype(np.int64)
        self.low=cells.min(axis=0)-3
        self.dims=cells.max(axis=0)-self.low+4
        if math.prod(map(int,self.dims))>16*len(x)+4096:
            raise ValueError('outside Aso index extent')
        ids=np.ravel_multi_index((cells-self.low).T,self.dims)
        self.rows=np.argsort(ids,kind='stable').astype('u4')
        self.offset=np.empty(math.prod(self.dims)+1,dtype='u4')
        self.offset[0]=0
        np.cumsum(np.bincount(ids,minlength=len(self.offset)-1),out=self.offset[1:])
        self.pairs=0
        self.cells=0

    def spans(self,q):
        # Outward-rounded cell bounds; a floor tie near either edge includes its neighbor.
        def bound(sign):
            z=np.nextafter(q+sign*R,sign*np.inf)
            return np.floor(np.nextafter(z/R,sign*np.inf)).astype('i8')-self.low
        lo,hi=bound(-1),bound(1)
        size=hi-lo+1
        width=np.prod(size,axis=1)
        if np.any(lo<0) or np.any(hi>=self.dims):
            raise ValueError('grid query outside design')
        i=np.repeat(np.arange(len(q)),width)
        k=np.arange(len(i))-(width.cumsum()-width)[i]
        a,rem=np.divmod(k,(size[:,1]*size[:,2])[i])
        b,c=np.divmod(rem,size[i,2])
        key=np.ravel_multi_index(lo[i].T+np.array([a,b,c]),self.dims)
        return width,self.offset[key].astype('i8'),np.diff(self.offset[key[:,None]+[0,1]],axis=1).ravel().astype('i8')

    def neighbors(self,q):
        width,start,count=self.spans(q[None,:])
        self.pairs+=int(count.sum())
        self.cells+=int(width[0])
        if count.sum()>PAIR:
            raise ValueError('single selection center exceeds rectangle')
        ids=np.concatenate([self.rows[a:a+b] for a,b in zip(start,count)])
        ids.sort()
        return ids[norm2(q-self.x[ids])<R*R]

    def directions(self):
        n=len(self.x)
        # Count every candidate before computing a direction. Rebuild ranges in small batches.
        costs=np.empty(n,'i8')
        for base in range(0,n,BLOCK):
            width,_,count=self.spans(self.x[base:base+BLOCK])
            costs[base:base+BLOCK]=np.add.reduceat(count,width.cumsum()-width)
            self.cells+=int(width.sum())
        total=self.pairs+int(costs.sum())
        stats=dict(candidates=total,cells=self.cells,selectionPairs=self.pairs,limit=n*1024,
                   maxCenter=int(costs.max()),indexBytes=self.rows.nbytes+self.offset.nbytes)
        if total>n*1024 or costs.max()>PAIR:
            return None,None,dict(stats,reason='neighbor budget')
        u=np.zeros_like(self.x)
        flags=np.zeros(n,'u1')
        sums=costs.cumsum()
        support=0
        t=time.monotonic()
        for base in range(0,n,BLOCK):
            width,start,count=self.spans(self.x[base:base+BLOCK])
            off=np.r_[0,width.cumsum()]
            left=base
            while left<base+len(width):
                stop=min(base+len(width),int(np.searchsorted(sums,sums[left]-costs[left]+PAIR,side='right')))
                sl=slice(off[left-base],off[stop-base])
                st,sz=start[sl],count[sl]
                idx=np.repeat(st-(sz.cumsum()-sz),sz)
                rows=self.rows[idx+np.arange(len(idx))]
                center=np.repeat(np.arange(left,stop),costs[left:stop])
                d=self.x[rows]-self.x[center]
                hit=(norm2(d)<R*R)&(rows!=center)
                # Stable merge in source order after exact support filtering.
                order=np.lexsort((rows[hit],center[hit]))
                z=d[hit][order]/R
                group=center[hit][order]-left
                support+=len(group)
                ends=np.r_[0,np.bincount(group,minlength=stop-left).cumsum()]
                r2=norm2(z)
                w=1-r2
                vals=np.column_stack((z*w[:,None],w*np.sqrt(r2)))
                # fsum is compensated and consumes each segment in row order.
                sums4=np.array([[math.fsum(col[a:b]) for a,b in zip(ends,ends[1:])]
                                for col in vals.T]).T
                den=sums4[:,3]
                flags[left:stop]=(den==0)
                np.divide(sums4[:,:3],den[:,None],where=den[:,None]!=0,out=u[left:stop])
                left=stop
            if base==0:
                dt=time.monotonic()-t
                stats.update(firstBlockSeconds=dt,remainingEstimate=dt*(sums[-1]/sums[BLOCK-1]-1) if n>BLOCK else 0.)
                print('geometry estimate',stats,flush=True)
        length=np.sqrt(norm2(u))
        high=length>1
        flags[high]|=2
        u[high]/=length[high,None]
        if not np.isfinite(u).all():
            raise ArithmeticError('nonfinite geometry')
        return u,flags,dict(stats,neighbors=support,seconds=time.monotonic()-t,
                            zeroDen=int((flags==1).sum()),projected=int(high.sum()))

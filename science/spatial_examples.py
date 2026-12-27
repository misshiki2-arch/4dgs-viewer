"""Analytic controls and the prescribed two-step difference checks."""
import contextlib
import io
import math
from pathlib import Path
import sys
import numpy as np
from .spatial_archive import emit,load_json,valid_zero
from .spatial_model import H,R,VAR,Grid,direction,norm2,V
from .spatial_evaluate import Ordered,calculate,summarize
from .spatial_points import line_candidates
from .field import Sum


def controls():
    s=Ordered()
    t=Sum()
    for v in ([1.e17,1.,-1.e17],[1.e17,3.,-1.e17,-2.]):
        s.add(np.array(v))
        for k in v:t.add(k)
    assert s.value()==t.value()==2.
    assert valid_zero('-0.0e5',-0.) and not valid_zero('-0',0.) and not valid_zero('1e-999',0.)
    assert not valid_zero('NaN',math.nan) and not valid_zero('',0.)
    assert float('+9007199254740993')!=int('+9007199254740993')
    for r in (0.,H,R):
        for v in np.nextafter(r,[-np.inf,np.inf]):
            assert (v*v<R*R)==(abs(v)<R)
    pool=[dict(xyz=[float(i*20),0.,0.],rank=[0,i,0],grad=[1.,0.,0.],
               slope=1.) for i in range(18)]
    main=tuple(pool[0]['xyz'])
    pool[0].update(grad=[2.,0.,0.],slope=2.)
    line,trials=line_candidates(pool,{main,(20.-R,0.,0.)})
    assert len(trials)==2 and line[8]['xyz']==pool[2]['xyz']
    line,trials=line_candidates(pool,{main}|{(i*20.-R,0.,0.) for i in range(1,17)})
    assert not line and len(trials)==16


def scene(root,grid):
    methods=load_json(root/'fit.json')['methods']
    if grid:
        indices=np.array([(i,j,k) for i in range(-4,5) for j in range(-4,5) for k in range(-4,1)],float)
        x=indices*3
        i,j,k=indices.T
        values=np.stack((1+k/4,i/4,j/4,-np.ones(len(k))),axis=1)
        axis=2
        methods['D1n']=methods['D1']
        normal=np.zeros_like(x)
        normal[k==0,2]=1
    else:
        x=np.zeros((1,3))
        values=np.array([[1.,-1.,2.,0.]])
        axis=0
        normal=None
    g=Grid(x)
    u,flags,budget=g.directions()
    for row in range(len(x)):
        d=x-x[row]
        v,flag=direction(d[(norm2(d)<R*R)&(np.arange(len(x))!=row)])
        assert np.array_equal(u[row],v) and flags[row]==flag
    assert np.max(norm2(u))<=1+np.spacing(1.)
    def point(s):
        xyz=[0.,0.,0.]
        xyz[axis]=s
        return dict(xyz=xyz,s=s+R,gradient=True,group='synthetic')
    points=[point((i-8)*H/4) for i in range(17)]
    for r in (0.,H,R):
        for h in (H/256,H/512):
            points.extend([point(r-h),point(r+h)])
    rows,cost=calculate(x,values*V,u,points,methods,{m:[True]*4 for m in methods},normal)
    scales=dict(pressure=1.,velocity=max(math.hypot(*v[1:]) for v in values))
    metrics=summarize(rows[:17],methods,scales)['synthetic']
    fd=[]
    for j,index in enumerate((8,12,16)):
        for k,h in enumerate((H/256,H/512)):
            left=17+4*j+2*k
            for m in ('W',*methods):
                a,b,c=[rows[i]['fields'][m] for i in (left,index,left+1)]
                lo,mid,hi=[entry['value'][0] for entry in (a,b,c)]
                grad=b['gradient'][axis]
                fd.append(dict(x=index,field=m,h=h,analytic=grad,central=(hi-lo)/(2*h),
                               forward=(hi-mid)/h,backward=(mid-lo)/h,error=(hi-lo)/(2*h)-grad))
    emit(root/('plane.json' if grid else 'single.json'),dict(rows=rows,metrics=metrics,fd=fd,
         geometry=budget,cost=cost,normalRows=81 if grid else 0))
    if not grid:
        assert rows[0]['fields']['W']['value']==[0.]*4 and rows[0]['fields']['I1']['value'][0]>0
        assert all(r['fields']['I1']['value']==r['fields']['D1']['value'] for r in rows)
    else:
        assert any(u[n].any() for n in range(len(x)) if values[n,0]==0)
        assert rows[8]['fields']['W']['value'][1:3]==[0.,0.]
    print('scene',grid,'max central error',max(abs(t['error']) for t in fd))


if __name__=='__main__':
    controls()
    for grid in (False,True):scene(Path(sys.argv[1]),grid)

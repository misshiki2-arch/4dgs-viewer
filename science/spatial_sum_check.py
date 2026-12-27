"""One comparison of summation alone at the first two independent differences."""
import math
from pathlib import Path
import sys

import h5py
import numpy as np

from .contract import emit,load_json,require
from .spatial_archive import measure,reopen
from .spatial_evaluate import Cell,evaluate_w,gaussian,scalar_products
from .spatial_model import BLOCK,norm2


class Expansion:
    def __init__(self):
        self.parts=[]

    def add(self,v):
        if len(v):self.parts.append(v.copy())

    def value(self):
        return math.fsum(x for a in reversed(self.parts) for x in a[::-1])


def check(root):
    meta,_,_,path=reopen(root,'50')
    folder=root/'50'
    points=load_json(folder/'points.json')
    independent=load_json(folder/'independent.json')
    ids=[r['id'] for r in independent['points'] if any(any(x['difference']) for x in [r['W'],*r['G'].values()])][:2]
    require(ids and all(all(x) for x in meta['zeroElisionEligible'].values()),'CHECK','setup')
    q=np.asarray([points[i]['position']['xyz'] for i in ids])
    methods=meta['methods']
    states={name:[Cell() for i in ids] for name in ('W',*methods)}
    for group in states.values():
        for s in group:s.sums=[Expansion() for _ in range(4)]
    costs={}
    with measure(costs,'reverse-fsum'),h5py.File(path,'r') as f:
        n=len(f['source/row'])
        for first in range(0,n,BLOCK):
            sl=slice(first,first+BLOCK)
            d=q[None,:,:]-f['source/xyz'][sl][:,None,:]
            r2=norm2(d)
            b=f['model/b0'][sl]
            for j,state in enumerate(states['W']):evaluate_w(state,d[:,j],r2[:,j],b,b!=0,False)
            for k,p in methods.items():
                u=None
                if k=='D1':
                    u=f['model/D1/u'][sl]
                    p=dict(p,i1=methods['I1']['normalizationParameters'][0])
                gaussian(states[k],d,r2,b,b!=0,u,p,[False]*len(ids))
        result=[]
        for j,i in enumerate(ids):
            for k,group in states.items():
                original=points[i]['fields'][k]
                changed=group[j].record(False)
                K=len(methods.get(k,{}).get('alpha',[1]))
                assert scalar_products(changed,K)==scalar_products(original,K)
                assert all(changed[key]==original[key] for key in ('absolute','exp','expZero','adds'))
                result.append(dict(id=i,method=k,reverseFsum=changed['value'],exp=changed['exp'],
                    difference=[a-b for a,b in zip(original['value'],changed['value'])]))
    total=sum(r['exp'] for r in result)
    assert total<=14*n
    emit(folder/'summation.json',dict(ids=ids,change='reverse terms, math.fsum only',
        result=result,totalExp=total,cost=costs))


if __name__=='__main__':check(Path(sys.argv[1]))

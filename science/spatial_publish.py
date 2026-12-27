"""Publish a closed, optional A0 derivative. No new kernel evaluations."""
import argparse
import math
from pathlib import Path
import struct

import h5py
import numpy as np

from .contract import checked,digest,emit,load_json,N,require
from .spatial_archive import ARITHMETIC,desc,identity,measure,reopen
from .spatial_model import BLOCK,H,V,WN


def word(v):
    if v is None:return None
    require(math.isfinite(v),'FIELD','nonfinite')
    return struct.pack('<d',v).hex()


def words(row):
    return list(map(word,row))


def samples(folder,meta,selection,archive_ref):
    ev=load_json(folder/'evaluation.json')
    require(ev['archiveRef']==archive_ref and ev['QRef']==meta['QRef'] and
            ev['PRef']==meta['membershipRef'] and ev['arithmetic']==ARITHMETIC,'FIELD','evaluation')
    rows=load_json(checked(folder,next(d for d in ev['files'] if d['file']=='points.json')))
    points=[]
    for i,(r,p) in enumerate(zip(rows,selection['points'],strict=True)):
        require(i==r['id'] and p==r['position'],'FIELD','position')
        fields=r['fields']
        data={}
        for name in meta['methods']:
            g=fields[name]
            data[name]=dict(G=words(g['value']),delta=words(g['delta']),status=[0]*4,
                derived={k:word(g[k]) for k in ('speed_W','speed_G','speed_difference','vector_error','direction_degrees')},
                reason=g['direction_reason'])
        points.append(dict(id=i,group=p['group'],knownId=p.get('knownId'),xyz=words(p['xyz']),
            distance=word(p.get('s')),W=words(fields['W']['value']),status=[0]*4,methods=data))
    return dict(schema='field-samples/1.0',evaluationRef=digest(folder/'evaluation.json'),QRef=meta['QRef'],
        methodRefs=meta['methodRefs'],points=points,line=[p['id'] for p in points if p['group']=='line'])


def publish(root,observation,target):
    view=load_json(observation/'manifest.json')
    target.mkdir()
    files={}
    cost={}
    def register(name,payload):
        path=target/name
        if isinstance(payload,bytes):
            with path.open('xb') as stream:stream.write(payload)
            require(path.read_bytes()==payload,'FIELD','readback')
        else:emit(path,payload)
        d=desc(path)
        require(0<d['bytes']<=1048576 and name not in files,'FIELD','block')
        files[name]=[d['bytes'],d['sha256']]
        return d

    obs=digest(observation/'manifest.json')
    frames={}
    for frame in view['frames']:
        label=frame['time']['label']
        folder=root/label
        with measure(cost,'publish-'+label):
            meta,case,selection,path=reopen(root,label)
            archive_ref=digest(folder/'archive.json')
            require(label in {'50','0'} and obs==case['observationRef'] and case['output']==frame['time']
                    and case['frameRef']==frame['frameRef']==meta['frameRef'] and case['caseSourceRef']==view['caseRef']
                    and case['P']['N']==frame['rows']==N and case['P']['partition']==frame['source'],'FIELD','frame')
            blocks=[]
            with h5py.File(path,'r') as f:
                for i,first in enumerate(range(0,N,BLOCK)):
                    stop=min(N,first+BLOCK)
                    sl=slice(first,stop)
                    x,v,flags,b=[f[k][sl] for k in ('source/xyz','source/value','source/state','model/b0')]
                    require(np.array_equal(f['source/row'][sl],np.arange(first,stop)) and
                            (v*V).tobytes()==b.tobytes(),'FIELD','coefficient')
                    for m,params in meta['methods'].items():
                        require(identity([m,params,meta['fitRef'],ARITHMETIC])==meta['methodRefs'][m],'FIELD','method')
                        for alpha in params.get('alpha',[1]):
                            require(((v*V)*alpha).tobytes()==(b*alpha).tobytes(),'FIELD','component')
                    state=((flags[:,None]>>np.arange(12,28,4))&15).astype('u1')
                    cols=dict(x=x.tobytes(),p=v[:,0].tobytes()+state[:,0].tobytes(),
                              v=v[:,1:].tobytes()+state[:,1:].tobytes())
                    if 'D1' in meta['methods']:cols['u']=f['model/D1/u'][sl].tobytes()
                    blocks.append(dict(first=first,count=stop-first,bounds=[words(x.min(0)),words(x.max(0))],
                        files={key:register(f'{label}-{key}-{i}.bin',raw) for key,raw in cols.items()}))
            index=register(label+'-blocks.json',dict(schema='field-blocks/1.0',frameRef=frame['frameRef'],
                    caseRef=meta['caseRef'],PRef=meta['membershipRef'],blocks=blocks))
            sample=None
            if (folder/'evaluation.json').exists():
                sample=register(label+'-samples.json',samples(folder,meta,selection,archive_ref))
            frames[label]=dict(label=label,ordinal=frame['time']['ordinal'],frameRef=frame['frameRef'],
                source=frame['source'],rowMapRef=frame['rowMapRef'],N=N,fieldCaseRef=meta['caseRef'],
                archiveRef=archive_ref,PRef=meta['membershipRef'],fitRef=meta['fitRef'],representationRef=meta['hdf5']['sha256'],
                methodRefs=meta['methodRefs'],methods={k:{n:words(a) for n,a in params.items()}
                    for k,params in meta['methods'].items()},zeroElisionEligible=meta['zeroElisionEligible'],
                tau=word(1.e-12*case['scales']['velocity']),blocks=index,samples=sample,
                evaluationRef=digest(folder/'evaluation.json') if sample else None,QRef=meta['QRef'])
    manifest=dict(schema='field-query/1.0',observationRef=obs,caseSourceRef=view['caseRef'],
        dictionary=view['dictionary'],timeTableRef=view['timeTableRef'],transform=view['transform'],
        units=view['fields'],unitRef=identity(view['fields']),transformRef=identity(view['transform']),
        arithmetic=ARITHMETIC,profile='A0',blockSize=BLOCK,h=word(H),volume=word(V),wnorm=word(WN),
        dnorm=word((2*math.pi)**1.5),frames=frames)
    manifest_ref=register('manifest.json',manifest)
    reg=emit(target/'registration.json',dict(schema='field-registration/1.0',observationRef=obs,files=files))
    with measure(cost,'verify'):
        for name,(size,ref) in files.items():checked(target,dict(file=name,bytes=size,sha256=ref))
    emit(root/'index.json',dict(schema='field-release/1.0',manifest=manifest_ref,registrationRef=reg,
        observationRef=obs,entries=len(files),bytes=sum(x[0] for x in files.values()),cost=cost,
        archives={k:v['archiveRef'] for k,v in frames.items()},evaluations={k:v['evaluationRef'] for k,v in frames.items()}))


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for key in ('root','observation','target'):ap.add_argument(key,type=Path)
    publish(**vars(ap.parse_args()))

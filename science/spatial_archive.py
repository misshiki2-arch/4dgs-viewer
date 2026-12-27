"""One-way Aso adapter. Each acquisition is closed before any field evaluation."""
import argparse
import contextlib
import hashlib
import json
import math
from pathlib import Path
import re
import resource
import struct
import sys
import time

import h5py
import numpy as np

from .archive import open_profile,source_rows,basis_values
from .contract import checked,digest,emit,load_json,N,pack,require
from .spatial_model import fit,Grid,BLOCK,V,ORDER
from .spatial_points import freeze

ARITHMETIC='A0-f64-row-component-neumaier-proven-zero-1'


def identity(obj):
    return hashlib.sha256(pack(obj)).hexdigest()


def desc(path):
    return dict(file=path.name,bytes=path.stat().st_size,sha256=digest(path))


@contextlib.contextmanager
def measure(cost,name):
    wall,cpu=time.monotonic(),time.process_time()
    try:
        yield
    finally:
        cost[name]=dict(wall=time.monotonic()-wall,cpu=time.process_time()-cpu,
                        peakKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)
        print(name,cost[name],flush=True)


def valid_zero(s,v):
    return (v==0 and re.fullmatch(r'[+-]?(?:0+(?:\.0*)?|\.0+)(?:[Ee][+-]?[0-9]+)?',s) is not None
            and s.startswith('-')==(math.copysign(1,v)<0))


def source(f,series,profile,rec,basis):
    src=f.create_group('source')
    model=f.create_group('model')
    for key,ty,shape in [('row','<u4',()),('slot','<u4',()),('state','<u4',()),
                         ('xyz','<f8',(3,)),('value','<f8',(4,))]:
        src.create_dataset(key,(N,*shape),dtype=ty,chunks=(BLOCK,*shape))
    model.create_dataset('b0',(N,4),dtype='<f8',chunks=(BLOCK,4))
    # Determine exact byte count without holding N Python strings.
    offsets=np.zeros(N+1,'<u8')
    longest=0
    digestText=hashlib.sha256()
    mapped=None
    checks=hashlib.sha256()
    with (Path(f.filename).parent/'text.partial').open('x+b') as pool,basis.open('rb') as legacy:
        rows=source_rows(series,profile,rec)
        for base in range(0,N,BLOCK):
            last=min(base+BLOCK,N)
            buf=[]
            for i in range(base,last):
                row,slot,vals,words=next(rows)
                require(i==row,'SOURCE','order')
                prior=basis_values(legacy,row,slot,vals)
                raw=pack(words)
                longest=max(longest,len(raw))
                digestText.update(raw)
                pool.write(raw)
                offsets[i+1]=pool.tell()
                flags=0
                for j,v in enumerate(vals):
                    if not v and not valid_zero(words[j+2],v):
                        flags|=3<<(4*j)
                buf.append((row,slot,flags,vals[:3],vals[3:],prior[3:]))
                checks.update(struct.pack('<III7d4d',row,slot,flags,*vals,*prior[3:]))
            for name,values in zip(('source/row','source/slot','source/state','source/xyz',
                                    'source/value','model/b0'),zip(*buf)):
                f[name][base:last]=values
            if not base:
                mapped=[s.strip() for s in Path('/proc/self/status').read_text().splitlines()
                        if s.startswith(('VmSize:','VmRSS:','RssFile:','VmHWM:'))]
        require(next(rows,None) is None and not legacy.read(1),'SOURCE','length')
        src.create_dataset('textOffsets',data=offsets,chunks=(BLOCK,))
        pool.seek(0)
        block=1<<18
        data=src.create_dataset('text',(int(offsets[-1]),),chunks=(block,),dtype='u1')
        for k in range(0,len(data),block):
            data[k:k+block]=np.frombuffer(pool.read(block),'u1')
    Path(pool.name).unlink()
    return dict(maxRowBytes=longest,text=digestText.hexdigest(),raw=checks.hexdigest(),adapterMemory=mapped)


def readback(f,original,methods):
    src=f['source']
    off=src['textOffsets'][:]
    require(not off[0] and off[-1]==len(src['text']) and np.all(off[1:]>off[:-1]),'SOURCE','offset')
    checks=hashlib.sha256()
    text=hashlib.sha256()
    eligible={m:[True]*4 for m in methods}
    nonzero=np.zeros(4,'i8')
    boundary=[]
    for first in range(0,N,BLOCK):
        stop=min(N,first+BLOCK)
        sl=slice(first,stop)
        tab=np.empty(stop-first,dtype=[('r','<u4'),('s','<u4'),('f','<u4'),
                     ('x','<f8',3),('v','<f8',4),('b','<f8',4)])
        for k,col in zip(tab.dtype.names,['source/row','source/slot','source/state','source/xyz','source/value','model/b0']):
            tab[k]=f[col][sl]
        checks.update(tab.tobytes())
        raw=src['text'][int(off[first]):int(off[stop])].tobytes()
        text.update(raw)
        require(not tab['f'].any(),'SOURCE','unrepresentable',first=first)
        require(np.array_equal(tab['r'],np.arange(first,stop)) and
                (V*tab['v']).tobytes()==tab['b'].tobytes(),'SOURCE','row/coefficient')
        nonzero+=np.count_nonzero(tab['v'],axis=0)
        for m,constants in methods.items():
            alpha=constants.get('alpha',[1.])
            ids=np.arange(first*len(alpha),stop*len(alpha)).reshape(-1,len(alpha))
            for j,w in enumerate(alpha):
                scaled=tab['b']*w
                require(np.all(ids[:,j]//len(alpha)==tab['r']) and np.all(ids[:,j]%len(alpha)==j) and
                        w>0 and np.isfinite(scaled).all(),'MODEL','coefficient/row')
                bad=(tab['v']==0)&((scaled!=0)|(np.signbit(tab['v'])!=np.signbit(scaled)))
                eligible[m]=[bool(a and not b) for a,b in zip(eligible[m],bad.any(axis=0))]
        if first in (0,BLOCK) or stop==N:
            for i in sorted({first,stop-1}|({255,256} if not first else set())):
                words=json.loads(raw[int(off[i]-off[first]):int(off[i+1]-off[first])])
                boundary.append(dict(row=i,slot=int(tab['s'][i-first]),words=words))
    require(checks.hexdigest()==original['raw'] and text.hexdigest()==original['text'],'SOURCE','closure')
    return dict(nonzero=nonzero.tolist(),zeroElisionEligible=eligible,boundary=boundary)


def create(root,old,series,trial):
    root.mkdir()
    profile=open_profile(series,trial,old/'archive')
    observation=old/'view/manifest.json'
    view=load_json(observation)
    inputs=load_json(old/'evaluation2/inputs.json')
    require(view['caseRef']==profile['caseRef']==inputs['case'] and
            digest(old/'archive/representation.json')==view['representationRef']==inputs['representation']
            and inputs['Q']==profile['Q_sha256'] and inputs['A0']==profile['condition']
            and inputs['scales']==profile['scales'],'PROFILE','version')
    plan=fit(profile['condition'])
    fitref=emit(root/'fit.json',plan)
    producer=dict(python=sys.version,numpy=np.__version__,h5py=h5py.__version__,HDF5=h5py.version.hdf5_version,
                  files={p.name:digest(p) for p in Path(__file__).parent.glob('*.py')})
    for index in (1,0):
        rec=profile['records'][index]
        label=rec['output_number']
        frame=view['frames'][index]
        assert frame['time']['label']==label and frame['source']==rec['input']
        folder=root/label
        folder.mkdir()
        membership=dict(N=N,policy='every-recorded-row-once',source=rec['series_references'],partition=rec['input'])
        case=dict(schema='field-case/1.0',source=profile['case'],sourceSchema=profile['schema'],
                  observationRef=digest(observation),basisSource=profile['basis'][index],
                  caseSourceRef=profile['caseRef'],dictionaryRef=view['dictionary'],frameRef=frame['frameRef'],
                  seriesMatrix=profile['matrix'],output=frame['time'],seriesCount=profile['outputCount'],
                  timeTable=view['timeTable'],gap='1..49 not selected; recorded order only',
                  owner='unknown',ghost='unknown',run=None,physicalTime=None,boundary='no correction',
                  space=dict(axes=['X','Y','Z'],lengthUnit=None,handedness=None,transform=view['transform']),
                  physicalFields=view['fields'],scales=profile['scales'],P=membership,
                  methodAssumption=profile['condition'],gaussianCutoff=None,normalization='3D full space',
                  fitRef=fitref,points='Design1 4.1 + addendum 3; no other known evaluation queries',
                  secondPhenomenon=dict(evaluated=False,reason='Bunny / Hourglass run not identified',handoff='Step6'),
                  arithmetic=ARITHMETIC)
        cref=emit(folder/'case.json',case)
        cost={}
        partial=folder/'field.partial'
        with h5py.File(partial,'x') as f:
            f.attrs.update(schema='field-archive/1.0',caseRef=cref,label=label,N=N,order='source row',
                           unitRef=identity(view['fields']))
            with measure(cost,'ingest'):
                origin=source(f,series,profile,rec,checked(old/'archive' if index else trial,profile['basis'][index]))
            with measure(cost,'index'):
                grid=Grid(f['source/xyz'][:])
            with measure(cost,'select'):
                selection=freeze(grid,f['model/b0'][:],profile,label)
                qref=emit(folder/'selection.json',selection)
                print('frozen',label,len(selection['points']),flush=True)
            with measure(cost,'directions'):
                u,flags,stats=grid.directions()
                del grid
                methods=dict(plan['methods'])
                if u is None:methods.pop('D1')
                else:
                    f.create_dataset('model/D1/u',data=u,chunks=(BLOCK,3))
                    f.create_dataset('model/D1/flags',data=flags,chunks=(BLOCK,))
                    del u,flags
                for m,values in methods.items():
                    for col,v in values.items():f.create_dataset('model/'+m+'/'+col,data=v,dtype='<f8')
        with measure(cost,'closure'):
            with h5py.File(partial,'r') as f:
                assert f.attrs['caseRef']==cref and f.attrs['label']==label and f.attrs['N']==N
                layout={}
                def inspect(k,v):
                    if isinstance(v,h5py.Dataset):
                        layout[k]=[v.dtype.str,v.shape,v.chunks]
                f.visititems(inspect)
                result=readback(f,origin,methods)
                for m,values in methods.items():
                    for col,v in values.items():
                        assert f['model/'+m+'/'+col][:].tolist()==v
                if 'D1' in methods:
                    assert np.all(np.isfinite(f['model/D1/u'][:])) and not (f['model/D1/flags'][:]>2).any()
            final=folder/('field-'+label+'.h5')
            partial.rename(final)
            data=desc(final)
        emit(folder/'archive.json',dict(schema='field-archive/1.0',caseRef=cref,frameRef=frame['frameRef'],
            membershipRef=identity(membership),QRef=qref,fitRef=fitref,methods=methods,layout=layout,
            methodRefs={k:identity([k,v,fitref,ARITHMETIC]) for k,v in methods.items()},
            evaluationSlot=identity([qref,cref,fitref,ARITHMETIC]),hdf5=data,producer=producer,
            origin=origin,geometry=stats,cost=cost,**result))


def reopen(root,label):
    folder=root/label
    meta=load_json(folder/'archive.json')
    for file,ref in ((folder/'case.json','caseRef'),(root/'fit.json','fitRef'),(folder/'selection.json','QRef')):
        require(digest(file)==meta[ref],'VERSION',ref)
    case=load_json(folder/'case.json')
    require(meta['schema']=='field-archive/1.0' and case['schema']=='field-case/1.0'
            and case['output']['label']==label and identity(case['P'])==meta['membershipRef']
            and case['arithmetic']==ARITHMETIC,'VERSION','case')
    return meta,case,load_json(folder/'selection.json'),checked(folder,meta['hdf5'])


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    for key in ('root','old','series','trial'):ap.add_argument(key,type=Path)
    create(**vars(ap.parse_args()))

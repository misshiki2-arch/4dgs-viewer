"""Make immutable, directly servable observation slices. No evaluation dependency."""
from hashlib import sha256
from pathlib import Path
import math
import struct
import sys

from .archive import open_profile, source_rows, basis_values
from .contract import FIELDS, N, checked, digest, emit, load_json, pack, require

WINDOW, PAGE, GROUP = 32768,256,128
XYZ = struct.Struct('<3f')
VALUE = struct.Struct('<fI')
FIXED = struct.Struct('<IIII7d')


def ref(x):
    return sha256(pack(x)).hexdigest()


def publish(series,trial,archive,out):
    p=open_profile(series,trial,archive)
    stats=[load_json(archive/f'readback{x}.json') for x in ('0','50')]
    low=[min(s['minimum'][j] for s in stats) for j in range(7)]
    high=[max(s['maximum'][j] for s in stats) for j in range(7)]
    center=[(a+b)/2 for a,b in zip(low[:3],high)]
    scale=2/(max(high[j]-low[j] for j in range(3)) or math.sqrt(3.888))
    transform=dict(origin=center,scale=scale,rotation='identity',sigma=scale*math.sqrt(3.888),
                   min=low[:3],max=high[:3],units=None)
    fields={name:dict(header=p['records'][0]['input']['header'][i],unit='Pa' if j==0 else 'm/s',
                      sourceType='decimal to binary64',axis=None if j==0 else name[1],reference=None,
                      maxAbs=max(abs(low[j+3]),abs(high[j+3]))) for j,(name,i) in enumerate(zip(FIELDS,[4,0,1,2]))}
    meaning=dict(evidence=p['case']['evidence'],id='Initial ID',permanence=None,slot='S dictionary only',
                 classification=None,surface=None,reason='mapping unresolved',physicalRun=None,
                 kind='observed raw attribute splats',target='point',source=p['case']['source'])
    times=[dict(index=i,ordinal=r['ordinal'],label=r['output_number'],observed=True,
                raw=None,cycle=None,interval=None,anchor=None,relative=None,absolute=None,
                reason='no physical time evidence',role='order only') for i,r in enumerate(p['records'])]
    manifest=dict(schema='aso-observation-v1',dataset=p['case']['dataset'],caseRef=p['caseRef'],
        representationRef=digest(archive/'representation.json'),profile=p['schema'],dictionary=p['ids']['sha256'],
        transform=transform,fields=fields,meaning=meaning,meaningRef=ref([fields,meaning]),
        timeTable=times,timeTableRef=ref(times),frames=[],states=['valid','missing','invalid','unrepresentable'],
        layout=dict(endian='LE',xyz='3f',scalar='fI',record='IIII7d + JSON',window=WINDOW,page=PAGE,group=GROUP))
    out.mkdir()
    registration={}

    def write(name,blob,first,count):
        with (out/name).open('xb') as f:
            f.write(blob)
        h=sha256(blob).hexdigest()
        require(digest(out/name)==h,'PUBLISH',name)
        registration[name]=[len(blob),h]
        return dict(file=name,bytes=len(blob),sha256=h,first=first,count=count)

    for i,record in enumerate(p['records']):
        label=times[i]['label']
        columns={name:[] for name in ('xyz',*FIELDS)}
        data={name:bytearray() for name in columns}
        rounded=[0]*7
        failed=[0]*4
        seen=set()
        entries,indices=[],[]
        body=bytearray()
        offsets=[0]
        rowmap='identity-source-row-v1'
        source=record['input']
        meta=dict(time=times[i],source=source,rows=N,rowMap=rowmap,rowMapRef=ref([rowmap,source]),
                  basis=p['basis'][i]['sha256'],target='point',pageSchema='aso-row-v1',pageMaxBytes=262144)
        key=meta['frameRef']=ref([meta,manifest['representationRef'],manifest['meaningRef'],transform])
        with checked(archive if i else trial,p['basis'][i]).open('rb') as f:
            for row,slot,values,strings in source_rows(series,p,record):
                basis_values(f,row,slot,values)
                pos=[scale*(values[j]-center[j]) for j in range(3)]
                xyz=XYZ.pack(*pos)
                seen.add(xyz)
                data['xyz']+=xyz
                for j,v in enumerate(XYZ.unpack(xyz)):
                    require(math.isfinite(v),'POSITION',str(row))
                    rounded[j]+=pos[j]!=v
                for j,name in enumerate(FIELDS):
                    x=values[3+j]
                    try:
                        b=VALUE.pack(x,0)
                        rounded[3+j]+=VALUE.unpack(b)[0]!=x
                    except OverflowError:
                        b=VALUE.pack(0,3)
                        failed[j]+=1
                    data[name]+=b
                text=pack(strings)
                body+=FIXED.pack(row,slot,0,len(text),*values)+text
                offsets.append(len(body))
                end=row+1
                if end%WINDOW==0 or end==N:
                    for name,block in data.items():
                        start=row//WINDOW*WINDOW
                        columns[name].append(write(f'{label}-{name}-{row//WINDOW}.bin',block,start,end-start))
                        block.clear()
                if end%PAGE==0 or end==N:
                    page=row//PAGE
                    start=page*PAGE
                    block=struct.pack(f'<{len(offsets)}I',*offsets)+body
                    require(len(block)<=meta['pageMaxBytes'],'PAGE','too long')
                    entries.append(write(f'{label}-page-{page}.bin',block,start,end-start))
                    body.clear()
                    offsets=[0]
                    if len(entries)==GROUP or end==N:
                        index=dict(schema='aso-pages-v1',frameRef=key,pages=entries)
                        indices.append(write(f'{label}-pages-{page//GROUP}.json',pack(index),page+1-len(entries),len(entries)))
                        entries=[]
            require(end==N and not f.read(1),'PUBLISH','coverage')
        del data
        meta.update(columns=columns,indices=indices,rounded=rounded,invalidPositions=0,
                    duplicateDisplayPositions=N-len(seen),unrepresentable=failed,missing=[0]*4,
                    nonzero=stats[i]['nonzero'])
        manifest['frames'].append(meta)
        print(label,meta['duplicateDisplayPositions'],rounded,failed,flush=True)
    write('manifest.json',pack(manifest),0,2)
    emit(out/'registration.json',dict(schema='aso-registration-v1',files=registration))
    print(len(registration),sum(v[0] for v in registration.values()))


if __name__=='__main__':
    publish(*map(Path,sys.argv[1:]))

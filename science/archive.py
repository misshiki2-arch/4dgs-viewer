"""Resolve the pinned S/U profile. Never infer an ID from a row or slot."""
from array import array
from pathlib import Path
import json
import math
import mmap
import platform
import struct
import sys

from .contract import N, CHECK_POINTS, checked, digest, emit, load_json, require
from .numeric import coefficient, environment_checks, parameter_checks

ROW = struct.Struct('<II7d')
SAMPLE = struct.Struct('<7d')
CASE = Path(__file__).with_name('aso.json')


def resolve(series, trial):
    case = load_json(CASE)
    sm = series/'series-manifest.json'
    um = trial/'manifest.json'
    require((digest(sm),digest(um)) == (case['series'],case['trial']), 'INPUT','S/U version')
    s,u = load_json(sm),load_json(um)
    require(s['dataset_id']==case['dataset'] and u['series_manifest_sha256']==case['series']
            and u['layout']==ROW.format and not (s['fixture'] or u['fixture']), 'INPUT','profile')
    cond, = [c for c in u['conditions'] if c['condition_id']==case['condition']=='A0']
    policy = load_json(checked(trial,u['files']['numerical-policy.json']))
    qfile = checked(trial,u['files']['evaluation-points.json'])
    require(policy['version']=='aso-four-field-numerical-v2' and u['points_sha256']==digest(qfile)
            and tuple(case['checkPoints'])==CHECK_POINTS, 'INPUT','v2/Q')
    q, = [x for x in load_json(qfile)['outputs'] if x['output']==50]
    require([p['point_id'] for p in q['points']]==list(range(134)), 'INPUT','Q ids')
    records = []
    for label in case['labels']:
        pos, = [j for j,t in enumerate(s['outputs']) if str(t)==label]
        rec, = [r for r in u['records'] if r['output_number']==label]
        descriptor = s['output_manifests'][pos]
        manifest = load_json(checked(series/descriptor['directory'],descriptor))
        require(rec['input']==s['inputs'][pos] and rec['input']['count']==N and
                rec['series_output']==descriptor and rec['ordinal']==pos==manifest['ordinal'] and
                all(manifest[k]==d for k,d in rec['series_references'].items()), 'INPUT', label)
        records.append(rec)
    return dict(schema='aso-reference/1.0', case=case, caseRef=digest(CASE), condition=cond,
                profile='observed-only', records=records, ids=s['ids'], matrix=s['observations'],
                outputCount=len(s['outputs']), policy=policy, scales=u['scales'],
                Q=q, Q_sha256=u['points_sha256'], csvAudit='prior only')


def source_rows(series, profile, rec):
    folder = series/rec['series_output']['directory']
    src = {k:checked(folder,v) for k,v in rec['series_references'].items()}
    ids = []
    with checked(series,profile['ids']).open('rb') as fd:
        for j,line in enumerate(fd):
            obj=json.loads(line)
            require(obj['slot']==j and str(int(obj['id']))==obj['id'], 'S','dictionary',slot=j)
            ids.append(obj['id'])
    n, width = rec['input']['count'],profile['outputCount']
    require(len(ids)==profile['ids']['count'] and len(set(ids))==len(ids),'S','dictionary size')
    slots = src['row_slots'].read_bytes()
    offsets = src['offsets'].read_bytes()
    require(len(slots)==4*n and len(offsets)==8*(n+1) and offsets[:8]==bytes(8),'S','index')
    key = [profile['case']['dataset'],rec['output_number'],rec['input']['file']]
    with checked(series,profile['matrix']).open('rb') as mf, \
         mmap.mmap(mf.fileno(),0,access=mmap.ACCESS_READ) as mat, src['source'].open('rb') as f:
        require(len(mat)==4*len(ids)*width,'S','matrix')
        for row in range(n):
            line=f.readline()
            require(line.endswith(b'\n') and f.tell()==struct.unpack_from('<Q',offsets,8*(row+1))[0],
                    'S','offset',row=row)
            item=json.loads(line)
            slot, = struct.unpack_from('<I',slots,4*row)
            number=str(int(item['initial_id_lexeme']))
            require(slot<len(ids) and number==ids[slot]==str(item['initial_id'])
                    and item['source_key']==key+[row]
                    and struct.unpack_from('<I',mat,4*(slot*width+rec['ordinal']))[0]==row,
                    'S','source/ID/slot/reverse',row=row)
            lex=item['source_lexemes']
            tokens=[*lex['position'],lex['pressure'],*lex['velocity']]
            values=tuple(map(float,tokens))
            stored=(*item['source_position'],item['source_pressure_pa'],*item['source_velocity_m_s'])
            require(all(map(math.isfinite,values)) and SAMPLE.pack(*values)==SAMPLE.pack(*stored),
                    'S','lexeme bits',row=row)
            yield row,slot,values,[number,item['initial_id_lexeme'],*tokens]
        require(not f.read(1),'S','trailing data')


def generate(series, profile, path):
    rec = profile['records'][1]
    V = profile['condition']['V']
    with path.open('xb') as f:
        for row,slot,values,_ in source_rows(series,profile,rec):
            f.write(ROW.pack(row,slot,*values[:3],*(V*x for x in values[3:])))


def basis_values(f, row, slot, values):
    b=f.read(64)
    require(len(b)==64,'BASIS','truncated',row=row)
    i,j,*seven=struct.unpack('<II7d',b)
    require((i,j)==(row,slot) and b[8:32]==struct.pack('<3d',*values[:3]),'BASIS','row/XYZ',row=row)
    for k,(raw,actual) in enumerate(zip(values[3:],seven[3:],strict=True)):
        # Bit equality with the rounded product suffices except in the subnormal range.
        if not (abs(actual)>=sys.float_info.min and actual==raw*27.0 and math.isfinite(actual)):
            require(coefficient(actual,raw),'BASIS','coefficient',row=row,component=k)
    return seven


def read_pair(series, trial, root, profile, index, collect=False):
    record = profile['records'][index]
    basis = checked(root if index else trial,profile['basis'][index])
    require(basis.stat().st_size==64*N,'BASIS','length')
    raw,saved = array('d'),array('d')
    lo,hi=[math.inf]*7,[-math.inf]*7
    nonzero=[0]*4
    vectors=0
    samples=[]
    with basis.open('rb') as f:
        for row,slot,values,strings in source_rows(series,profile,record):
            seven=basis_values(f,row,slot,values)
            if collect:
                raw.extend(values)
                saved.extend(seven)
            for j,x in enumerate(values):
                if x<lo[j]:lo[j]=x
                if x>hi[j]:hi[j]=x
                if j>=3:nonzero[j-3]+=x!=0
            vectors+=any(values[3:])
            if row in (0,9,255,256,32767,32768,N-1) or strings[0] in ('21871','669090'):
                samples.append(dict(row=row,slot=slot,strings=strings,values=values,b=seven[3:]))
        require(not f.read(1) and row+1==N,'BASIS','coverage')
    return dict(output=record['output_number'],rows=N,minimum=lo,maximum=hi,
                nonzero=nonzero,nonzeroVectors=vectors,samples=samples),raw,saved


def build(series,trial,root):
    root.mkdir()
    profile=resolve(series,trial)
    env=dict(python=sys.version,platform=platform.platform(),executable=sys.executable,
             checks=environment_checks(),parameters=parameter_checks([profile['condition']]))
    emit(root/'environment.json',env)
    f=root/'basis50.bin'
    generate(series,profile,f)
    profile['basis']=[profile['records'][0]['scientific'],
                      dict(file=f.name,bytes=f.stat().st_size,sha256=digest(f),count=N)]
    profile['producer']={p.name:digest(p) for p in Path(__file__).parent.glob('*.py')}
    emit(root/'representation.json',profile)
    profile=load_json(root/'representation.json')
    parameter_checks([profile['condition']])
    for index in (0,1):
        stats,_,_=read_pair(series,trial,root,profile,index)
        emit(root/('readback'+stats['output']+'.json'),stats)
        print('read back',stats['output'],stats['rows'],stats['nonzero'],flush=True)
    legacy=checked(trial,profile['records'][1]['scientific'])
    emit(root/'migration-basis.json',dict(rows=N,bitExact=digest(legacy)==digest(f),
                                         prior=digest(legacy),generated=digest(f)))


def open_profile(series,trial,root):
    p=load_json(root/'representation.json')
    expected=resolve(series,trial)
    require(all(p[k]==v for k,v in expected.items()) and p['basis'][0]==p['records'][0]['scientific']
            and p['basis'][1]['file']=='basis50.bin','PROFILE','source or basis mismatch')
    return p

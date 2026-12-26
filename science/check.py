"""Offline conformance and counterexamples against closed files (not an HTTP or GPU test)."""
import io
import json
import math
import struct
import sys
from pathlib import Path
from .archive import basis_values,open_profile
from .contract import CHECK_POINTS,FIELDS,N,checked,digest,emit,load_json
from .metrics import scalar
from .recount import validate_evaluation
from .semantics import association,component,held_at,observe_id,source_key,time_axis


def rejects(fn):
    try:fn()
    except ValueError as e:return str(e.args[0])
    raise AssertionError('accepted mismatch')


def examples():
    initial=dict(role='initial',value='1',namespace='r0')
    assert association(initial,None)=='ID_UNPROVIDED'
    assert association(initial,dict(initial,namespace='r1'))=='DISTINCT_NAMESPACES'
    for role in ['current','rank','material','unknown']:
        assert association(initial,dict(initial,role=role))=='AMBIGUOUS'
    assert association(initial,dict(initial,type='f32',value='16777216'))=='AMBIGUOUS'
    assert source_key('x','v','0','a','node',1)!=source_key('x','v','0','a','cell',1)
    mapping={'pressure':0,'Nbmat':1}
    assert component(mapping,[-2,6],'vz')['value'] is None
    assert component(mapping,[-2,6],'pressure')['value']==-2
    assert component({'vz':0},[0],'vz')==dict(value=0,state='valid')
    assert scalar([],[],[],0)['reason']=='NO_POINTS'
    assert scalar([0],[0],[0],0)['nrmse'] is None
    a,b=[dict(label=label,use='dummy',raw=0.1) for label in ['009','011']]
    unknown=time_axis([a,b])
    assert all(x['absolute'] is x['relative'] is None for x in unknown)
    b.update(interval=.02,steps=2)
    relative=time_axis([a,b])
    assert relative[1]['relative']==.04 and held_at(relative,.02)['gap']
    assert held_at(relative,.02)['observation']['record']['label']=='009'
    anchored=time_axis([dict(a,raw=1,use='seconds'),b])
    assert anchored[1]['absolute']==1.04 and relative[1]['absolute'] is None
    mixed=time_axis([a,b,dict(label='012',steps=1,interval=.05),dict(label='014')])
    assert mixed[2]['relative']==.09 and mixed[3]['relative'] is None
    assert rejects(lambda:held_at(mixed,.04))=='TIME'
    assert time_axis([dict(a,raw=1,use='seconds'),dict(b,raw=2,use='seconds')])[1]['conflict']
    return dict(relative=relative,anchored=anchored,mixed=mixed,dummy=unknown)


def verify_frame(series,trial,path,manifest,p,index):
    frame=manifest['frames'][index]
    rec=p['records'][index]
    stats=load_json(path/'archive'/('readback'+rec['output_number']+'.json'))
    assert frame['source']==rec['input'] and frame['time']['ordinal']==rec['ordinal']
    assert frame['basis']==p['basis'][index]['sha256'] and frame['rows']==N
    folder=series/rec['series_output']['directory']
    refs=rec['series_references']
    basis=checked(path/'archive' if index else trial,p['basis'][index])
    slots=checked(folder,refs['row_slots']).read_bytes()
    out=path/'view'
    transform=manifest['transform']
    columns={k:b''.join(checked(out,d).read_bytes() for d in frame['columns'][k]) for k in ('xyz',*FIELDS)}
    assert [len(c) for c in columns.values()]==[N*12]+[N*8]*4
    row=0
    with checked(folder,refs['source']).open('rb') as stream,basis.open('rb') as b:
        for desc in frame['indices']:
            group=load_json(checked(out,desc))
            assert group['frameRef']==frame['frameRef']
            for page in group['pages']:
                data=checked(out,page).read_bytes()
                assert row==page['first'] and page['count']==min(N-row,256)
                n=page['count']+1
                offsets=struct.unpack_from(f'<{n}I',data)
                assert offsets[0]==0 and offsets[-1]==len(data)-4*n
                for start,end in zip(offsets,offsets[1:]):
                    source=json.loads(stream.readline())
                    payload=data[4*n+start:4*n+end]
                    j,slot,status,size=struct.unpack_from('<4I',payload)
                    assert row==j==source['source_key'][-1] and status==0 and size+72==len(payload)
                    assert struct.unpack_from('<I',slots,row*4)==(slot,)
                    strings=json.loads(payload[72:])
                    lex=source['source_lexemes']
                    assert strings==[str(source['initial_id']),source['initial_id_lexeme'],*lex['position'],lex['pressure'],*lex['velocity']]
                    values=list(map(float,strings[2:]))
                    assert payload[16:72]==struct.pack('<7d',*values)
                    record=b.read(64)
                    assert record[:8]==payload[:8] and record[8:32]==payload[16:40]
                    xyz=[(x-c)*transform['scale'] for x,c in zip(values,transform['origin'])]
                    assert columns['xyz'][12*row:12*row+12]==struct.pack('<3f',*xyz)
                    for k,x in zip(FIELDS,values[3:]):
                        assert columns[k][8*row:8*row+8]==struct.pack('<fI',x,0)
                    row+=1
        assert row==N and not stream.read(1) and not b.read(1)
    assert stats['nonzero']==frame['nonzero']
    damaged=bytearray(record)
    damaged[:4]=bytes(4)
    assert rejects(lambda:basis_values(io.BytesIO(damaged),j,slot,values))=='BASIS'
    assert rejects(lambda:basis_values(io.BytesIO(record[:-1]),j,slot,values))=='BASIS'
    damaged=record[:-8]+struct.pack('<d',24.0)
    assert rejects(lambda:basis_values(io.BytesIO(damaged),j,slot,values))=='BASIS'
    return dict(rows=row,label=frame['time']['label'],row0=stats['samples'][0],nonzero=stats['nonzero'],
                wrongLastRow=True,truncated=True,wrongCoefficient=True)


def main(series,trial,path):
    assert __debug__
    p=open_profile(series,trial,path/'archive')
    demo=examples()
    ids=[observe_id(series,p,'21871',label) for label in ('0','50','100')]
    assert [x.get('row') for x in ids]==[21870,22907,None] and ids[2]['status']=='OUTSIDE_PROFILE'
    m=load_json(path/'view/manifest.json')
    assert m['representationRef']==digest(path/'archive/representation.json')
    assert m['meaning']['surface'] is None and m['meaning']['permanence'] is None
    assert all(x['absolute'] is None and x['relative'] is None for x in m['timeTable'])
    checks=[]
    for i in range(2):
        checks.append(verify_frame(series,trial,path,m,p,i))
        print(checks[-1],flush=True)
    assert checks[0]['nonzero']==[0]*4 and checks[1]['nonzero']==[16982,N,N,N]
    evaluation=path/'evaluation2'
    manifest=load_json(evaluation/'manifest.json')
    for name,value in manifest['files'].items():assert digest(evaluation/name)==value
    assert manifest['representation']==m['representationRef']
    migration=load_json(evaluation/'migration.json')
    assert len(migration)==134 and all(x['exact'] for x in migration)
    comparisons=[x for pid in CHECK_POINTS for x in load_json(evaluation/f'oracle-{pid}.json')['comparisons']]
    assert len(comparisons)==96 and all(x['pass_numeric'] for x in comparisons)
    q=json.loads(json.dumps(p['Q']))
    q['points'][0]['point_id']=1
    info=dict(result_rows=134,conditions=[p['condition']],scales=p['scales'],points_sha256=p['Q_sha256'])
    assert rejects(lambda:validate_evaluation(evaluation,info,{'outputs':[q]}))=='BINDING_ERROR'
    rows=[json.loads(x) for x in (evaluation/'results.jsonl').read_text().splitlines()]
    assert all(r['diagnostics']['contributor_count']==N for r in rows)
    other=p['records'][1]['scientific']
    # Matching old bytes alone cannot establish generation or producer identity.
    assert other['sha256']==p['basis'][1]['sha256'] and other['file']!=p['basis'][1]['file']
    assert p['basis'][0]['sha256']!=p['basis'][1]['sha256']
    emit(path/'science-check.json',dict(axis=demo,ids=ids,frames=checks,representation=m['representationRef'],
         observation=digest(path/'view/manifest.json'),oldProducerExact=len(migration),oracle=len(comparisons),
         maxFraction=max(x['difference_to_bound'] for x in comparisons),rowPointMismatchRejected=True,
         point129=rows[129],nonzeroGOutsideW=sum(not any(x['W']) and any(x['G']) for x in rows),
         statistics=load_json(evaluation/'summary.json')['groups'][0]))


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))

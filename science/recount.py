# Adapted from the frozen SPH Step 3 aso_science_metrics_check.py for the A0 profile.
"""Independent Decimal norms/RMS and exact rational means of saved Q values."""
from collections import Counter
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from pathlib import Path
import math
from .contract import require,load_json,loads
from .numeric import metric_limit

def num(actual,expected,n=1,scale=None,angle=False):
    require(type(actual) in (int,float) and math.isfinite(actual),'NUMERICAL_ERROR','nonfinite metric')
    bound=1e-10 if angle else metric_limit(n,abs(expected) if scale is None else scale)
    require(abs(F(actual)-F(expected))<=F(bound),'METRIC_MISMATCH','independent metric differs',actual=actual,expected=expected,bound=bound)

def rms(values):
    with localcontext() as c:
        c.prec=120
        return float((sum((D.from_float(float(v))**2 for v in values),D(0))/len(values)).sqrt())

def norm(values):
    with localcontext() as c:
        c.prec=120
        return float(sum((D.from_float(float(v))**2 for v in values),D(0)).sqrt())

def average(values):
    """Average finite binary64 inputs exactly, rounding only the final result."""
    require(len(values)>0,'NUMERICAL_ERROR','mean requires a nonempty group')
    total=F(0)
    for value in values:
        value=float(value)
        require(math.isfinite(value),'NUMERICAL_ERROR','nonfinite mean input')
        total+=F(value)
    return float(total/len(values))

def scalar(values,ids,reference,tau):
    n=len(values)
    if not n:return dict(N=0,mean=None,mae=None,reference_rms=None,rmse=None,max_abs=None,point_id=None,nrmse=None,reason='NO_POINTS')
    r=rms(values);d=rms(reference);best=sorted(range(n),key=lambda i:(-abs(values[i]),ids[i]))[0]
    return dict(N=n,mae=average(list(map(abs,values))),mean=average(values),rmse=r,max_abs=abs(values[best]),point_id=ids[best],reference_rms=d,
                nrmse=None if d<=tau else r/d,reason='REFERENCE_RMS_TOO_SMALL' if d<=tau else None)

def structure(actual,expected,n,angle=False):
    if isinstance(expected,dict):
        require(type(actual) is dict and set(actual)==set(expected),'METRIC_MISMATCH','metric keys')
        for k,v in expected.items():structure(actual[k],v,n,angle or k=='direction')
    elif isinstance(expected,list):
        require(type(actual) is list and len(actual)==len(expected),'METRIC_MISMATCH','metric list')
        for a,b in zip(actual,expected):structure(a,b,n,angle)
    elif type(expected) is float:num(actual,expected,max(1,n),angle=angle)
    else:require(type(actual) is type(expected) and actual==expected,'METRIC_MISMATCH','metric identity/null/count',actual=actual,expected=expected)

def validate_evaluation(evaluation,m,q):
    rows=[loads(line) for line in (evaluation/'results.jsonl').read_text().splitlines()]
    expected=[(str(o['output']),p,c['condition_id']) for o in q['outputs'] for p in o['points'] for c in m['conditions']]
    require(len(rows)==len(expected)==m['result_rows'],'INCOMPLETE','evaluation result coverage')
    scales=m['scales'];tv=1e-12*scales['velocity'];tp=1e-12*scales['pressure']
    for r,(t,p,c) in zip(rows,expected):
        require(type(r['point_id']) is int and (r['output_number'],r['point_id'],r['condition_id'])==(t,p['point_id'],c) and
                r['xyz']==p['xyz'] and r['layers']==p['layers'] and r['Q_sha256']==m['points_sha256'],'BINDING_ERROR','row point/condition/Q')
        for f in ('W','G','sum_abs_W','sum_abs_G'):
            require(type(r[f]) is list and len(r[f])==4 and all(type(v) in (int,float) and math.isfinite(v) for v in r[f]),'NUMERICAL_ERROR','field values')
        for a in range(4):
            require(r['sum_abs_W'][a]>=abs(r['W'][a])*(1-1e-12) and r['sum_abs_G'][a]>=abs(r['G'][a])*(1-1e-12),'SEMANTIC_MISMATCH','absolute sum smaller than field')
        delta=[float(F(b)-F(a)) for a,b in zip(r['W'],r['G'])]
        require(r['pressure_residual']==delta[0] and r['velocity_residual']==delta[1:],'METRIC_MISMATCH','residual relation')
        sw=norm(r['W'][1:]);sg=norm(r['G'][1:]);err=norm(delta[1:])
        num(r['speed_W'],sw);num(r['speed_G'],sg);num(r['vector_error'],err)
        num(r['speed_difference'],sg-sw,scale=sg+sw)
        reason=None;angle=None
        if sw<=tv or sg<=tv:reason='BOTH_SMALL' if sw<=tv and sg<=tv else ('W_SMALL' if sw<=tv else 'G_SMALL')
        else:
            a=[x/sw for x in r['W'][1:]];b=[x/sg for x in r['G'][1:]]
            cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
            dot=float(sum((F(x)*F(y) for x,y in zip(a,b)),F(0)))
            angle=math.atan2(norm(cross),dot)*180/math.pi
        require(r['direction_reason']==reason,'METRIC_MISMATCH','direction reason')
        if angle is None:require(r['direction_degrees'] is None,'METRIC_MISMATCH','undefined direction')
        else:num(r['direction_degrees'],angle,angle=True)
        d=r['diagnostics'];n=next(e['input']['count'] for e in m['records'] if e['output_number']==t)
        require(d['contributor_count']==n and all(type(d[k]) is int and 0<=d[k]<=n for k in ('support','pressure_sources','velocity_sources','coincident_source_rows','exp_zero','exp_subnormal')),
                'SEMANTIC_MISMATCH','diagnostic counts')
        require(type(d['octants']) is list and len(d['octants'])==8 and sum(d['octants'])<=d['support'] and
                d['sparse_support']==(d['support']<8 or not all(d['octants'])),'SEMANTIC_MISMATCH','support diagnostics')
        if not m['fixture'] and t=='0':require(not any(r['W']+r['G']),'SEMANTIC_MISMATCH','zero control')
    saved=load_json(evaluation/'summary.json');groups=[];nontrivial=[]
    for o in q['outputs']:
        t=str(o['output']);rr=[r for r in rows if r['output_number']==t]
        layers=sorted({l for p in o['points'] for l in p['layers']})
        for c in ('A0',):
            for layer in ['all',*layers]:
                rs=[r for r in rr if r['condition_id']==c and (layer=='all' or layer in r['layers'])];ids=[r['point_id'] for r in rs]
                valid=[r for r in rs if r['direction_degrees'] is not None];angles=[r['direction_degrees'] for r in valid]
                direction=dict(valid=len(valid),undefined=len(rs)-len(valid),reasons=dict(sorted(Counter(r['direction_reason'] for r in rs if r['direction_reason']).items())),
                    mean=average(angles) if angles else None,rms=rms(angles) if angles else None,max=max(angles) if angles else None,
                    point_id=min((r['point_id'] for r in valid if r['direction_degrees']==max(angles)),default=None))
                groups.append(dict(output_number=t,condition_id=c,layer=layer,N=len(rs),point_ids=ids,
                    pressure=scalar([r['pressure_residual'] for r in rs],ids,[r['W'][0] for r in rs],tp),
                    velocity_components=[scalar([r['velocity_residual'][a] for r in rs],ids,[r['W'][a+1] for r in rs],tv) for a in range(3)],
                    velocity_vector=scalar([r['vector_error'] for r in rs],ids,[r['speed_W'] for r in rs],tv),
                    speed=scalar([r['speed_difference'] for r in rs],ids,[r['speed_W'] for r in rs],tv),direction=direction,
                    sparse_support=sum(r['diagnostics']['sparse_support'] for r in rs),exp_zero=sum(r['diagnostics']['exp_zero'] for r in rs),
                    complete_zero_fields=sum(not any(r['W']+r['G']) for r in rs)))
        base=[r for r in rr if r['condition_id']=='A0']
        counts=dict(pressure=sum(abs(r['W'][0])>tp for r in base),velocity=sum(r['speed_W']>tv for r in base),
            multi_component=sum(sum(abs(x)>tv for x in r['W'][1:])>=2 for r in base),
            pressure_between=sum(r['diagnostics']['coincident_source_rows']==0 and abs(r['W'][0])>tp for r in base),
            velocity_between=sum(r['diagnostics']['coincident_source_rows']==0 and r['speed_W']>tv for r in base))
        status='ZERO_CONTROL' if t=='0' and not m['fixture'] else ('PASS' if counts['pressure']>=8 and counts['velocity']>=8 and min(counts['multi_component'],counts['pressure_between'],counts['velocity_between'])>=1 else 'INCONCLUSIVE')
        nontrivial.append(dict(output_number=t,status=status,counts=counts,fixture=m['fixture']))
    require(saved['status']=='COMPLETE_UNVERIFIED' and saved['result_rows']==len(rows) and saved['scales']==scales,'METRIC_MISMATCH','summary contract')
    require(len(saved['groups'])==len(groups),'METRIC_MISMATCH','group coverage')
    for actual,want in zip(saved['groups'],groups):structure(actual,want,want['N'])
    require(saved['nontriviality']==nontrivial,'METRIC_MISMATCH','nontriviality/sensitivity')
    require(load_json(evaluation/'state.json')==dict(status='COMPLETE_UNVERIFIED',completed_rows=len(rows)),'INCOMPLETE','evaluation state')
    return rows,dict(status='PASS',rows_checked=len(rows),groups_checked=len(groups),independent='Decimal.from_float norms/RMS; Fraction exact means',
        nontriviality=nontrivial,nontriviality_satisfied=m['fixture'] or all(r['status'] in ('ZERO_CONTROL','PASS') for r in nontrivial))

# Adapted from the frozen SPH Step 3 aso_science_metrics.py for the A0 profile.
"""Producer metrics from saved field values; no oracle implementation."""
from collections import Counter
import math
from .contract import finite,require

def rms(values):
    """sqrt(mean(v**2)) without first squaring values in their original scale.

    For nonzero finite inputs the normalized terms are in [0, 1], and at
    least one equals 1. The final multiplication restores the original
    scale; there is no tiny-value cutoff or change to the metric definition.
    Empty metric groups are handled by the callers' existing null contract.
    """
    require(len(values)>0,'NUMERICAL_ERROR','RMS requires a nonempty group')
    scale=max(abs(finite(v,'RMS input')) for v in values)
    if scale==0:return 0.
    squares=((v/scale)**2 for v in values)
    return finite(scale*math.sqrt(math.fsum(squares)/len(values)),'RMS final')

def row_metrics(w,g,scales):
    residual=[finite(b-a,'field residual') for a,b in zip(w,g)]
    return dict(pressure_residual=residual[0],velocity_residual=residual[1:],
                **velocity_metrics(w[1:],g[1:],residual[1:],scales))


def velocity_metrics(w,g,residual,scales):
    sw=finite(math.hypot(*w),'W speed');sg=finite(math.hypot(*g),'G speed')
    vector=finite(math.hypot(*residual),'vector residual');speed=finite(sg-sw,'speed residual')
    tau=1e-12*scales['velocity'];reason=None;angle=None
    if sw<=tau or sg<=tau:reason='BOTH_SMALL' if sw<=tau and sg<=tau else ('W_SMALL' if sw<=tau else 'G_SMALL')
    else:
        a=[v/sw for v in w];b=[v/sg for v in g]
        cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
        angle=finite(math.degrees(math.atan2(math.hypot(*cross),math.fsum(x*y for x,y in zip(a,b)))),'direction')
    return dict(speed_W=sw,speed_G=sg,
                vector_error=vector,speed_difference=speed,direction_degrees=angle,direction_reason=reason)

def scalar(values,points,reference,tau):
    n=len(values)
    if not n:return dict(N=0,mean=None,mae=None,reference_rms=None,rmse=None,max_abs=None,point_id=None,nrmse=None,reason='NO_POINTS')
    root_mean_square=rms(values)
    denom=rms(reference)
    index=max(range(n),key=lambda i:(abs(values[i]),-points[i]))
    return dict(N=n,mae=math.fsum(map(abs,values))/n,mean=finite(math.fsum(values)/n,'mean'),rmse=root_mean_square,max_abs=abs(values[index]),point_id=points[index],
                reference_rms=denom,nrmse=None if denom<=tau else finite(root_mean_square/denom,'NRMSE'),
                reason='REFERENCE_RMS_TOO_SMALL' if denom<=tau else None)

def aggregate(rows,scales):
    ids=[r['point_id'] for r in rows];p=scalar([r['pressure_residual'] for r in rows],ids,[r['W'][0] for r in rows],1e-12*scales['pressure'])
    components=[scalar([r['velocity_residual'][a] for r in rows],ids,[r['W'][a+1] for r in rows],1e-12*scales['velocity']) for a in range(3)]
    vector=scalar([r['vector_error'] for r in rows],ids,[r['speed_W'] for r in rows],1e-12*scales['velocity'])
    speed=scalar([r['speed_difference'] for r in rows],ids,[r['speed_W'] for r in rows],1e-12*scales['velocity'])
    valid=[r for r in rows if r['direction_degrees'] is not None];angles=[r['direction_degrees'] for r in valid]
    direction=dict(valid=len(valid),undefined=len(rows)-len(valid),reasons=dict(sorted(Counter(r['direction_reason'] for r in rows if r['direction_reason']).items())),
        mean=math.fsum(angles)/len(angles) if angles else None,rms=rms(angles) if angles else None,
        max=max(angles) if angles else None,point_id=min((r['point_id'] for r in valid if r['direction_degrees']==max(angles)),default=None))
    return dict(N=len(rows),point_ids=ids,pressure=p,velocity_components=components,velocity_vector=vector,speed=speed,direction=direction,
        sparse_support=sum(r['diagnostics']['sparse_support'] for r in rows),exp_zero=sum(r['diagnostics']['exp_zero'] for r in rows),
        complete_zero_fields=sum(not any(r['W']+r['G']) for r in rows))

def summarize(rows,q,scales,*,fixture=False):
    groups=[];nontrivial=[]
    for out in q['outputs']:
        t=str(out['output']);rr=[r for r in rows if r['output_number']==t]
        layers=sorted({l for p in out['points'] for l in p['layers']})
        for condition in ('A0',):
            for layer in ['all',*layers]:
                selected=[r for r in rr if r['condition_id']==condition and (layer=='all' or layer in r['layers'])]
                groups.append(dict(output_number=t,condition_id=condition,layer=layer,**aggregate(selected,scales)))
        base=[r for r in rr if r['condition_id']=='A0'];tp=1e-12*scales['pressure'];tv=1e-12*scales['velocity']
        checks=dict(pressure=sum(abs(r['W'][0])>tp for r in base),velocity=sum(r['speed_W']>tv for r in base),
            multi_component=sum(sum(abs(v)>tv for v in r['W'][1:])>=2 for r in base),
            pressure_between=sum(r['diagnostics']['coincident_source_rows']==0 and abs(r['W'][0])>tp for r in base),
            velocity_between=sum(r['diagnostics']['coincident_source_rows']==0 and r['speed_W']>tv for r in base))
        status='ZERO_CONTROL' if t=='0' and not fixture else ('PASS' if checks['pressure']>=8 and checks['velocity']>=8 and min(checks['multi_component'],checks['pressure_between'],checks['velocity_between'])>=1 else 'INCONCLUSIVE')
        if status=='ZERO_CONTROL':require(all(not any(r['W']+r['G']) for r in rr),'SEMANTIC_MISMATCH','zero control differs')
        nontrivial.append(dict(output_number=t,status=status,counts=checks,fixture=fixture))
    return dict(status='COMPLETE_UNVERIFIED',result_rows=len(rows),scales=scales,groups=groups,nontriviality=nontrivial)

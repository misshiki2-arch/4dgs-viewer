"""Evidence-limited operations on records. Nothing here imputes an observation."""
from bisect import bisect_right
from decimal import Decimal
import math
import struct

from .contract import checked, require


def source_key(dataset, version, output, source, target, row, part=None):
    require(type(row) is int and row>=0 and all((version,dataset,output,source,target)),'KEY','source')
    return dataset,version,output,part,source,target,row


def association(a,b):
    """Observed equality is not evidence for a persistent physical trajectory."""
    if not a or not b:
        return 'ID_UNPROVIDED'
    if any(x.get('role')!='initial' or x.get('type')=='f32' and abs(int(x['value']))>=2**24
           for x in (a,b)):
        return 'AMBIGUOUS'
    if not a.get('namespace') or a['namespace']!=b.get('namespace'):
        return 'DISTINCT_NAMESPACES'
    return 'OBSERVED_MATCH' if a['value']==b['value'] else 'DIFFERENT'


def observe_id(series,p,identifier,label):
    records={r['output_number']:r for r in p['records']}
    if label not in records:return {'status':'OUTSIDE_PROFILE'}
    if identifier is None:return {'status':'ID_UNPROVIDED'}
    rec=records[label]
    import json
    with checked(series,p['ids']).open('rb') as d:
        for j,line in enumerate(d):
            item=json.loads(line)
            if item['id']==identifier:
                require(item['slot']==j,'S','dictionary')
                break
        else:return {'status':'UNREGISTERED'}
    with checked(series,p['matrix']).open('rb') as f:
        f.seek((p['outputCount']*j+rec['ordinal'])*4)
        row,=struct.unpack('<I',f.read(4))
    if row==0xffffffff:return {'status':'UNOBSERVED'}
    refs=rec['series_references']
    folder=series/rec['series_output']['directory']
    with checked(folder,refs['row_slots']).open('rb') as f:
        f.seek(4*row)
        require(struct.unpack('<I',f.read(4))==(j,),'S','inverse')
    return dict(status='OBSERVED',row=row,slot=j,label=label,initial=identifier,physical=None)


def component(mapping,values,key):
    """Use a confirmed column mapping. Never use a trailing classification as Vz."""
    index=mapping.get(key)
    if index is None or index>=len(values) or values[index] is None:
        return dict(value=None,state='missing')
    v=values[index]
    if not math.isfinite(v):return dict(value=None,state='invalid')
    return dict(value=v,state='valid')


def time_axis(records):
    """Each record may specify evidence for the interval from its predecessor.
    Calls never mutate a previously saved relative axis. Breaks prevent interpolation.
    """
    result=[]
    previous=None
    for r in records:
        raw=r.get('raw')
        physical=Decimal(str(raw)) if r.get('use')=='seconds' and raw is not None else None
        interval=r.get('interval')
        count=r.get('steps')
        delta=None
        if interval is not None and type(count) is int and count>=0:
            delta=Decimal(str(interval))*count
        conflict=False
        if previous and physical is not None and previous['absolute'] is not None:
            observed=physical-previous['absolute']
            conflict=delta is not None and delta!=observed
            delta=observed
        if not previous or r.get('restart') or conflict or delta is None or delta<0:
            anchor=r['label']
            relative=Decimal(0)
            origin=physical
            segment=[]
        else:
            relative=previous['relative']+delta
            if origin is None and physical is not None:
                origin=physical-relative
                for old in segment:old['absolute']=origin+old['relative']
        item=dict(record=dict(r),anchor=anchor,relative=relative,conflict=conflict,
                  absolute=None if origin is None else origin+relative)
        segment.append(item)
        result.append(item)
        previous=item
    # A singleton with no scale has no basis even for relative seconds.
    counts={}
    for item in result:counts[item['anchor']]=counts.get(item['anchor'],0)+1
    for item in result:
        if counts[item['anchor']]==1:item['relative']=None
        for k in ('relative','absolute'):
            if item[k] is not None:item[k]=float(item[k])
    return result


def held_at(axis,seconds):
    require(axis and all(x['relative'] is not None and x['anchor']==axis[0]['anchor'] for x in axis),
            'TIME','unknown boundary')
    index=bisect_right([x['relative'] for x in axis],seconds)-1
    if index<0 or seconds>axis[-1]['relative']:return None
    while index>=0 and not axis[index]['record'].get('observed',True):index-=1
    if index<0:return None
    return dict(observation=axis[index],gap=index+1<len(axis) and
                (axis[index+1]['record'].get('steps',1)>1 or not axis[index+1]['record'].get('observed',True))
                and seconds>axis[index]['relative'])

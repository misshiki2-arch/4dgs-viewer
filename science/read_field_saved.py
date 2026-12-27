"""Independent inspection of normal image pairs, query provenance and saved CPU samples."""
import json
import re
import math
from pathlib import Path
import struct
import sys

from .read_saved import check,image,read_save,sha


def number(w):
    check(re.fullmatch('[0-9a-f]{16}',w),'f64 word')
    x=struct.unpack('<d',bytes.fromhex(w))[0]
    check(math.isfinite(x),'non-finite')
    return x


def content(root,d):
    check(Path(d['file']).name==d['file'],'relative name')
    raw=(root/d['file']).read_bytes()
    check(len(raw)==d['bytes'] and sha(raw)==d['sha256'],'content')
    return raw


def endpoints(root,f,key):
    ends=key['endpoints']
    check(key['division']=='inclusive-linear-v1' and len(ends) in (1,2),'division')
    for e in ends:
        r=e.get('record')
        if r is None:continue
        row=r['row']
        idx=f['indices'][row//32768]
        page=json.loads(content(root,idx))['pages'][(row//256)%128]
        b=content(root,page)
        lo,hi=struct.unpack_from('<II',b,4*(row%256))
        start=4*(page['count']+1)
        item=b[start+lo:start+hi]
        i,slot,state,n=struct.unpack_from('<IIII',item)
        check(i==row and slot==r['slot'] and n==len(item)-72 and json.loads(item[72:])==r['strings']
            and r['initialId']==r['strings'][0] and r['states']==[(state>>(4*k))&15 for k in range(7)]
            and r['frameRef']==f['frameRef'] and idx['sha256']==r['indexRef'] and page['sha256']==r['pageRef']
            and e['xyz']==[item[k:k+8].hex() for k in (16,24,32)],'endpoint row')
    q=key['points']
    if len(ends)==1:
        check(len(q)==1 and q[0]['xyz']==ends[0]['xyz'] and number(q[0]['distance'])==0,'point')
    else:
        check(len(q) in (9,17,33) and q[0]['xyz']==ends[0]['xyz'] and q[-1]['xyz']==ends[1]['xyz'],'line')
        a,b=[[number(v) for v in e['xyz']] for e in ends]
        check(a!=b,'equal endpoints')
        for i,p in enumerate(q[1:-1],1):
            t=i/(len(q)-1)
            check(p['xyz']==[struct.pack('<d',(1-t)*x+t*y).hex() for x,y in zip(a,b)],'interior XYZ')


def inspect_key(view,m,field,k):
    raw=(field/'manifest.json').read_bytes()
    doc=json.loads(raw)
    f=m['frames'][int(k['label']=='50')]
    frame=doc['frames'][k['label']]
    check(sha(raw)==k['fieldRef'] and k['observationRef']==doc['observationRef']==sha((view/'manifest.json').read_bytes())
        and doc['schema']=='field-query/1.0' and doc['caseSourceRef']==m['caseRef'] and
        all(doc[j]==k[j] for j in ('arithmetic','unitRef','transformRef','timeTableRef','caseSourceRef','dictionary'))
        and k['frameRef']==f['frameRef'] and k['fileRef']==f['source']['sha256'] and k['file']==f['source']['file']
        and all(k[j]==frame[j] for j in ('frameRef','N','PRef','ordinal',
            'label','rowMapRef','fieldCaseRef','representationRef','archiveRef','fitRef'))
        and frame['blocks']['sha256']==k['blocksRef'] and k['methodRef']==frame['methodRefs'][k['method']],'field binding')
    check((k['quantity'],k['columns'],k['unit']) in [('pressure',['pressure'],'Pa'),('velocity',['vx','vy','vz'],'m/s')],'units')
    if k['engine']=='worker':
        endpoints(view,f,k)
        return
    s=json.loads(content(field,frame['samples']))
    check(k['engine']=='saved-cpu' and k['QRef']==s['QRef']==frame['QRef'] and
        k['evaluationRef']==s['evaluationRef']==frame['evaluationRef'] and k['sampleRef']==frame['samples']['sha256']
        and len(k['points']) in (1,17) and (len(k['points'])==1 or k['ids']==s['line']),'saved sample')
    points=[s['points'][i] for i in k['ids']]
    check(k['points']==[dict(xyz=p['xyz'],distance=p['distance']) for p in points],'sample locations')
    return points


def inspect_query(view,m,field,doc):
    d=doc['image']
    q=doc['query']
    if q['status']=='none':
        check(q=={'status':'none'},'unexpected values for none')
        return {'status':'none'}
    a=d['state']['source']
    surface=d.get('parent',d)
    shown=d.get('parent',d.get('presented'))
    owner={k:surface[k] for k in ('id','epoch','slot','write','allocation','numberAllocation')}
    owner.update({k:a[k] for k in ('scene','readId','generations','attribute','frameRef')})
    owner.update(sequence=shown['sequence'],status=shown['status'])
    k=q['key']
    check(owner==q['owner'] and k['frameRef']==a['frameRef']==q['origin']['frameRef'] and
          owner['scene']==q['origin']['scene'] and 0<q['origin']['sequence']<=owner['sequence'] and
          (q['origin']['sequence']!=owner['sequence'] or q['origin']==owner) and
          all(type(q[k]) is int and q[k]>0 for k in ('request','generation','subscription')),'query owner')
    local_key(view,m,k)
    samples=inspect_key(view,m,field,k) if field else None
    check(type(q['done']) is int and 0<=q['done']<=q['total']==(1 if k['engine']=='saved-cpu' else math.ceil(k['N']/8192)),'progress')
    rows=q.get('results')
    if rows is None:
        check(q['status'] in ('loading','running','unavailable','cancelled'),'unfinished')
    else:
        check(len(rows)==len(k['points']) and q['done']==q['total'],'final rows')
        valid=[]
        for i,(row,p) in enumerate(zip(rows,k['points'])):
            check(row['xyz']==p['xyz'] and row['distance']==p['distance'],'XYZ')
            for name in ('W','G','delta'):
                check(len(row[name])==len(k['columns']),'columns')
                for v,reason in zip(row[name],row['errors'][name],strict=True):
                    check(isinstance(reason,str) and reason if v is None else reason is None,'missing')
                    valid.append(v is not None)
                    if v is not None:number(v)
                if samples:
                    stored=samples[i] if name=='W' else samples[i]['methods'][k['method']]
                    check(row[name]==(stored[name][:1] if k['quantity']=='pressure' else stored[name][1:]),'CPU value')
            for w,g,diff in zip(row['W'],row['G'],row['delta']):
                if w is not None and g is not None:
                    z=number(g)-number(w)
                    check(diff==(struct.pack('<d',z).hex() if math.isfinite(z) else None),'residual')
                else:check(diff is None,'missing residual')
            if k['quantity']=='velocity':
                check((row['derived']['direction_degrees'] is None)==bool(row['reason']),'angle state')
                for key in ('speed_W','speed_G','speed_difference','vector_error','direction_degrees'):
                    if row['derived'][key] is None:check(bool(row['reason']),'missing derived')
                    else:number(row['derived'][key])
                if samples:
                    ref=samples[i]['methods'][k['method']]
                    check(row['derived']==ref['derived'] and row['reason']==ref['reason'],'CPU derived')
        check(q['status']==('complete' if all(valid) else 'partial' if any(valid) else 'unavailable'),'status')
    return dict(status=q['status'],engine=k['engine'],method=k['method'],quantity=k['quantity'],
                count=len(k['points']),progress=[q['done'],q['total']],owner=owner,origin=q['origin'])


def local_key(view,m,k):
    f=next(f for f in m['frames'] if f['time']['label']==k['label'])
    check(k['observationRef']==sha((view/'manifest.json').read_bytes())
          and k['dictionary']==m['dictionary'] and k['timeTableRef']==m['timeTableRef']
          and k['caseSourceRef']==m['caseRef'] and k['frameRef']==f['frameRef']
          and k['ordinal']==f['time']['ordinal'] and k['file']==f['source']['file']
          and k['fileRef']==f['source']['sha256'] and k['rowMapRef']==f['rowMapRef']
          and k['N']==f['rows'] and k['method'] in ('I1','M2','M3','D1')
          and k['arithmetic']=='A0-f64-row-component-neumaier-proven-zero-1','observation binding')
    refs=['fieldRef','fieldCaseRef','archiveRef','representationRef','fitRef','methodRef',
          'PRef','unitRef','transformRef','blocksRef']
    check((k['quantity'],k['columns'],k['unit']) in
          [('pressure',['pressure'],'Pa'),('velocity',['vx','vy','vz'],'m/s')],'units')
    for p in k['points']:
        check(len(p['xyz'])==3 and all(math.isfinite(number(w)) for w in p['xyz']),'coordinates')
        if p['distance'] is not None:check(number(p['distance'])>=0,'distance')
    if k['engine']=='worker':
        endpoints(view,f,k)
        for end in k['endpoints']:
            r=end.get('record')
            if r:
                check(0<=r['row']<f['rows'] and r['sourceKey']==[k['label'],k['file'],f['target'],r['row']]
                      and r['sKey']==[m['dataset'],k['label'],k['file'],r['row']],'source keys')
    else:
        ids=k['ids']
        check(k['engine']=='saved-cpu' and len(ids)==len(k['points']) and
              (len(ids)==1 or k['label']=='50' and ids==list(range(72,89))) and
              all(type(i) is int and 0<=i<(89 if k['label']=='50' else 8) for i in ids),'sample ids')
        refs.extend(['QRef','evaluationRef','sampleRef'])
    check(all(re.fullmatch('[0-9a-f]{64}',k[key]) for key in refs),'version references')


def inspect_next(view,m,field,doc):
    n=doc['nextQuery']
    if n is None:
        check(doc['schema']!='science-settings-v2','missing setting')
        return None
    k=n['key']
    check(n['autoRun'] is False and n['component'] in
          (['pressure'] if k['quantity']=='pressure' else ['vx','vy','vz','speed','vector']),'next condition')
    local_key(view,m,k)
    if field is not None:inspect_key(view,m,field,k)
    return n


def ref_key(ref):
    check(set(ref)=={'session','save','kind','schema'} and isinstance(ref['session'],str)
          and ref['session'].strip() and type(ref['save']) is int and ref['save']>0
          and (ref['schema'],ref['kind']) in [('science-save-v2','display'),('science-export-v2','parent')],
          'history reference')
    return tuple(ref[k] for k in ('schema','session','save','kind'))


def inspect_settings(m,identity,d):
    fields=('pressure','vx','vy','vz')
    def bounded(x,lo,hi):
        return type(x) in (float,int) and lo<=x<=hi
    check(d['schema']=='science-settings-v1' and d['caseRef']==m['caseRef'] and d['observationRef']==identity
          and d['attribute'] in fields and d['unit']==m['fields'][d['attribute']]['unit']
          and type(d['index']) is int and d['index'] in (0,1) and d['clock']=='output-order'
          and bounded(d['rate'],1e-9,1e6) and bounded(d['g'],.25,5) and bounded(d['alpha'],0,1)
          and (d['maxFps']=='auto' or type(d['maxFps']) is int and 0<d['maxFps']<=240)
          and d['palette'] in ('signed','continuous') and len(d['base'])==2
          and all(type(s) is int and 0<s<=65535*16 for s in d['base']),'settings')
    for name,(low,high) in d['ranges'].items():
        check(name in fields and math.isfinite(low) and math.isfinite(high) and low<high,'range')
    quality=d.get('quality',{})
    check(isinstance(quality,dict),'quality')
    for key in ('base','interaction','playback'):
        base=key=='base'
        if not base:check(type(quality.get(key+'Enabled',True)) is bool,'quality enabled')
        if key not in quality:continue
        for name in ('stride','maxVisible','renderScale'):
            v=quality[key][name]
            if not base and v=='inherit':continue
            if base and name=='maxVisible' and v is None:continue
            check(bounded(v,.1 if base else .05,1) if name=='renderScale'
                  else type(v) is int and 1<=v<=0xffffffff,'quality range')
    return dict(label=m['timeTable'][d['index']]['label'],attribute=d['attribute'])


def inspect(view,field,folder,*prior):
    """Use '-' for local history only. Resolve links only within explicitly supplied sets."""
    if field==Path('-'):field=None
    raw=(view/'manifest.json').read_bytes()
    m=json.loads(raw)
    result={}
    index={}
    links={}
    for directory in (folder,*prior):
        for path in sorted(directory.iterdir()):
            if path.suffix not in ('.json','.png'):continue
            name=path.name if directory==folder else str(path)
            entry=result[name]={}
            def attempt(branch,fun):
                try:
                    entry[branch]=fun()
                    return entry[branch]
                except Exception as exc:
                    entry.setdefault('errors',{})[branch]=repr(exc)
            try:
                b=path.read_bytes()
                entry.update(bytes=len(b),sha256=sha(b))
                if path.suffix=='.png':
                    entry.update(image(b))
                    continue
                check(len(b)<=1048576,'size')
                doc=json.loads(b)
                schema=doc['schema']
                d=doc.get('image',doc)
                v2=d is not doc
                check(d['schema'] in ('science-settings-v1','science-save-v1','science-export-v1')
                      and (not v2 or schema==d['schema'].replace('-v1','-v2')),'wrapper')
                entry['schema']=schema
                if v2:
                    attempt('nextQuery',lambda:inspect_next(view,m,None,doc))
                    if doc.get('nextQuery') and 'nextQuery' in entry:
                        if field is None:entry['nextExternal']='unchecked'
                        else:attempt('nextExternal',lambda:bool(inspect_next(view,m,field,doc)))
                if d['schema']=='science-settings-v1':
                    attempt('settings',lambda:inspect_settings(m,sha(raw),d))
                    check('query' not in doc and 'historyRef' not in doc,'history in settings')
                    continue
                attempt('next',lambda:inspect_settings(m,sha(raw),d['next']))
                saved=attempt('image',lambda:read_save(view,m,sha(raw),d))
                if saved:entry.update(saved,schema=schema)
                if v2:
                    own=attempt('inputRef',lambda:ref_key(dict(schema=schema,session=d['session'],
                        save=d['save'],kind='parent' if d['schema']=='science-export-v1' else 'display')))
                    if own:index.setdefault(own,[]).append(name)
                    link=attempt('historyRef',lambda:None if doc['historyRef'] is None else ref_key(doc['historyRef']))
                    if link:links[name]=link
                    local=attempt('query',lambda:inspect_query(view,m,None,doc))
                    if local and local['status']!='none':
                        if field is None:entry['queryExternal']='unchecked'
                        else:attempt('queryExternal',lambda:inspect_query(view,m,field,doc)==local)
                check(path.name==d['names']['json'] and Path(d['names']['png']).name==d['names']['png'],'name')
                entry['png']=d['names']['png'] if directory==folder else str(directory/d['names']['png'])
            except Exception as exc:
                entry.setdefault('errors',{})['file']=repr(exc)
    for name,entry in result.items():
        if 'png' in entry:
            entry['matched']='image' in entry and all(
                entry[k]==result.get(entry['png'],{}).get(k) for k in ('width','height'))
        if name in links:
            chain=entry['chain']=[]
            seen={name}
            current=name
            while current in links:
                targets=index.get(links[current],[])
                if len(targets)!=1 or targets[0] in seen:
                    entry['unresolved']='missing' if not targets else 'ambiguous' if len(targets)>1 else 'cycle'
                    break
                current=targets[0]
                seen.add(current)
                item=result[current]
                chain.append(dict(file=current,status=item.get('query',{}).get('status')))
                if 'image' not in item or 'query' not in item or 'historyRef' not in item:
                    entry['unresolved']='invalid source'
                    break
        if 'errors' in entry:entry['error']=str(entry['errors'])
    return result


if __name__=='__main__':
    report=inspect(*(Path(p) for p in sys.argv[1:]))
    print(json.dumps(report,ensure_ascii=False))
    if not report or any('error' in x or 'unresolved' in x or not x.get('matched',True) for x in report.values()):sys.exit(1)

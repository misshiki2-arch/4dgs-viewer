"""Read the frozen Aso comparison or evaluate one additional point / short line."""
import argparse
import json
import math
from pathlib import Path
import struct
import sys
import time

from .contract import checked, digest, emit, FIELDS, load_json, N, pack, require, xyz

METHODS = ('I1', 'M2', 'M3', 'D1')
COLUMNS = {'pressure': (0,), 'velocity': (1, 2, 3)}
GROUPS = ('main', 'edge', 'interior', 'sparse', 'change', 'known', 'line', 'zero')


def valid(ok, reason):
    require(ok, 'REQUEST_ERROR', reason)


def words(values):
    return [struct.pack('<d', x).hex() for x in values]


def release(root, label, method=None):
    valid(label in ('0', '50'), 'output label must be a string')
    index = load_json(root / 'index.json')
    folder = root / label
    a = load_json(folder / 'archive.json')
    c = load_json(folder / 'case.json')
    ref = index['archives'][label]
    require(index['schema'] == 'field-release/1.0' and ref == digest(folder / 'archive.json')
            and a['schema'] == 'field-archive/1.0' and a['caseRef'] == digest(folder / 'case.json')
            and c['output']['label'] == label and c['P']['N'] == N
            and c['observationRef'] == index['observationRef'] and c['frameRef'] == a['frameRef']
            and c['fitRef'] == a['fitRef'] and c['methodAssumption']['condition_id'] == 'A0',
            'VERSION', 'archive / case / output')
    partition = c['P']['partition']
    refs = dict(indexRef=digest(root / 'index.json'), archiveRef=ref, caseRef=a['caseRef'],
                caseSourceRef=c['caseSourceRef'], observationRef=c['observationRef'],
                frameRef=c['frameRef'], dictionaryRef=c['dictionaryRef'],
                file=partition['file'], fileRef=partition['sha256'], dataset=c['source']['dataset'],
                fitRef=a['fitRef'], PRef=a['membershipRef'], representation=a['hdf5'],
                methodRefs=a['methodRefs'], selectionRef=a['QRef'])
    if method:
        refs['methodRef'] = a['methodRefs'][method]
    return index, a, c, refs


def source_row(f, c, row):
    valid(type(row) is int and 0 <= row < c['P']['N'], 'source row')
    g = f['source']
    start, end = map(int, g['textOffsets'][row:row+2])
    tokens = json.loads(g['text'][start:end].tobytes())
    values = g['xyz'][row].tolist() + g['value'][row].tolist()
    bits = int(g['state'][row])
    states = [(bits >> (4*j)) & 15 for j in range(7)]
    require(int(g['row'][row]) == row and len(tokens) == 9
            and str(int(tokens[1])) == tokens[0] and
            all(code or words([float(tokens[j+2])]) == words([values[j]])
                for j, code in enumerate(states)), 'SOURCE', 'row or token')
    label, file = c['output']['label'], c['P']['partition']['file']
    return dict(row=row, slot=int(g['slot'][row]), initialId=tokens[0], strings=tokens,
                states=states, values=[None if code else v for code,v in zip(states,values)],
                sourceKey=[label,file,'point',row], sKey=[c['source']['dataset'],label,file,row])


def context(c):
    return dict(output=c['output'], space=c['space'], quantities=c['physicalFields'],
                condition=c['methodAssumption'], boundary=c['boundary'], arithmetic=c['arithmetic'],
                membership=c['P']['policy'], N=c['P']['N'], gaussianCutoff=c['gaussianCutoff'],
                comparison='A0 reference W, approximation G, signed delta G-W, original coordinates')


def show(root, label, selector, method=None, quantity=None, raw=False):
    """Read only the requested tables. Even a miss never invokes the evaluator."""
    valid(method is None or method in METHODS, 'method')
    valid(quantity is None or quantity in COLUMNS, 'quantity')
    index, a, c, refs = release(root, label, method)
    d = root / label
    e = load_json(d / 'evaluation.json')
    refs['evaluationRef'] = index['evaluations'][label]
    require(digest(d / 'evaluation.json') == refs['evaluationRef']
            and e['schema'] == 'field-evaluation/1.0' and e['archiveRef'] == refs['archiveRef']
            and e['methods'] == a['methodRefs'] and e['PRef'] == refs['PRef']
            and e['QRef'] == a['QRef'] and e['arithmetic'] == c['arithmetic'], 'VERSION','evaluation')
    files = {r['file']: r for r in e['files']}
    def table(name):
        return load_json(checked(d, files[name]))
    names = [method] if method else list(METHODS)
    cols = COLUMNS[quantity] if quantity else range(4)
    output = dict(context=context(c), refs=refs, selector=selector,
                  columns=[FIELDS[j] for j in cols], methods=names,
                  batchWork=e['work'], status='recorded')
    valid(len(selector) == 1, 'one selector')
    kind, key = next(iter(selector.items()))
    if kind == 'group':
        valid(key in GROUPS, 'group')
        group = table('metrics.json')[key]
        if not group['ids']:
            return dict(output, status='not-evaluated')
        output.update(ids=group['ids'], metrics={name:{
            k:v for k,v in group['methods'][name].items()
            if not quantity or k=='extrema' or (k=='pressure') == (quantity=='pressure')}
            for name in names})
        if key != 'line' and not raw:
            return output
    elif kind == 'xyz':
        key = words(xyz(key))
    else:
        valid(kind in ('id','row') and type(key) is int and 0 <= key < (N if kind=='row' else e['work']['Q']),
              'sample id or source row')
    points = table('points.json')
    valid([p['id'] for p in points] == list(range(e['work']['Q'])), 'point ids')
    def matches(p):
        pos = p['position']
        if kind == 'group':
            return p['id'] in output['ids']
        if kind == 'xyz':
            return words(pos['xyz']) == key
        return (p['id'] if kind=='id' else pos.get('row')) == key
    rows = []
    for p in filter(matches,points):
        pos = p['position']
        fields = p['fields']
        row = dict(id=p['id'], position={k:v for k,v in pos.items()
                   if k in ('group','row','origin','xyz','knownId','center','s','rank')},
                   W=[fields['W']['value'][j] for j in cols], methods={},
                   raw=None, rawReason='NO_BOUND_ROW' if pos.get('row') is None else 'NOT_REQUESTED')
        for name in names:
            g = fields[name]
            values = dict(G=[g['value'][j] for j in cols],delta=[g['delta'][j] for j in cols])
            if quantity != 'pressure':
                values.update({k:g[k] for k in ('speed_W','speed_G','vector_error',
                              'speed_difference','direction_degrees','direction_reason')})
            row['methods'][name] = values
        rows.append(row)
    if raw and any(p['position'].get('row') is not None for p in rows):
        try:
            import h5py
            with h5py.File(checked(d,a['hdf5']),'r') as f:
                for p in rows:
                    i = p['position'].get('row')
                    if i is not None:
                        record = source_row(f,c,i)
                        require(words(record['values'][:3]) == words(p['position']['xyz']), 'SOURCE','XYZ')
                        p.update(raw=record,rawReason=None)
        except (ImportError, OSError, ValueError, KeyError, TypeError) as error:
            for p in rows:
                if p['rawReason']=='NOT_REQUESTED':
                    p['rawReason']=str(error)
    return dict(output, points=rows, status='recorded' if rows else 'not-computed')


def resolve_points(req,f,c):
    def endpoint(item):
        if set(item)=={'row'}:
            record=source_row(f,c,item['row'])
            return xyz(record['values'][:3]), record
        valid(set(item)=={'xyz'}, 'use either row or original xyz')
        return xyz(item['xyz']), None

    valid(('point' in req) != ('line' in req), 'point or line')
    if 'point' in req:
        a,first=endpoint(req['point'])
        b,last,count,length=a,first,1,0.
    else:
        line=req['line']
        valid(set(line)=={'a','b','count'} and type(line['count']) is int
              and line['count'] in (9,17,33), 'inclusive line division')
        a,first=endpoint(line['a'])
        b,last=endpoint(line['b'])
        count=line['count']
        length=math.dist(a,b)
        valid(0 < length < math.inf, 'finite nonzero line length')
    points=[]
    for i in range(count):
        t=i/(count-1) if count>1 else 0.
        pos=a if i==0 else b if i==count-1 else xyz([(1-t)*x+t*y for x,y in zip(a,b)])
        record=first if i==0 else last if i==count-1 else None
        points.append(dict(xyz=list(pos), xyzWords=words(pos), distance=length*t,
                           distanceWord=words([length*t])[0],raw=record,
                           rawReason=None if record else 'NO_BOUND_ROW'))
    valid(len({tuple(p['xyz']) for p in points})==count, 'rounded duplicate')
    return points

def evaluate(root, request, out):
    """Exclusive new directory. Only result.json certifies a complete publication."""
    from .spatial_archive import identity, reopen
    from .spatial_evaluate import calculate
    from .metrics import velocity_metrics
    import numpy as np
    import h5py

    raw=Path(request).read_bytes()
    req=json.loads(raw)
    spec=req.get('request',req)
    valid(set(spec) <= {'label','method','quantity','condition','point','line'}
          and spec['condition']=='A0' and spec['method'] in METHODS and spec['quantity'] in COLUMNS,
          'A0 method, quantity and location required')
    label,method=spec['label'],spec['method']
    cols=COLUMNS[spec['quantity']]
    root=Path(root).resolve(strict=True)
    out=Path(out)
    target=out.resolve()
    valid(not out.is_symlink() and not target.is_relative_to(root)
          and not target.is_relative_to(root.parent/'field')
          and not any((target.parent/name).exists() for name in ('result.json','request.json','registration.json')),
          'separate output directory required')
    _,a,c,refs=release(root,label,method)
    meta,case,_,path=reopen(root,label)
    fit=load_json(root/'fit.json')
    require(a==meta and case==c and c['methodAssumption']['h']==3.6
            and c['methodAssumption']['V']==27 and c['gaussianCutoff'] is None
            and c['P']['policy']=='every-recorded-row-once','VERSION','A0')
    for name in {'I1',method}:
        params=a['methods'][name]
        require(params==fit['methods'][name] and
                a['methodRefs'][name]==identity([name,params,a['fitRef'],c['arithmetic']]),
                'VERSION','method')
    if 'refs' in req:
        require(req['refs']==refs,'VERSION','requested input')
    start=time.monotonic()
    with h5py.File(path,'r') as f:
        require(f.attrs['label']==label and f.attrs['caseRef']==a['caseRef']
                and f.attrs['N']==N,'VERSION','field source')
        for name in ['source/xyz','model/b0']+(['model/D1/u','model/D1/flags'] if method=='D1' else []):
            ds=f[name]
            require([ds.dtype.str,list(ds.shape),list(ds.chunks)]==a['layout'][name],'VERSION',name)
        if method=='D1':
            require(not (f['model/D1/flags'][:]>2).any(),'VERSION','direction state')
        points=resolve_points(spec,f,c)
        settings=dict(request=spec,refs=refs,context=context(c),points=points,
                      additionalQRef=identity([refs['frameRef'],spec.get('point',spec.get('line')),points]),
                      columns=[FIELDS[j] for j in cols],unit='Pa' if cols==(0,) else 'm/s',
                      producer={k:digest(Path(__file__).with_name(k+'.py'))
                                for k in ('spatial_query','spatial_evaluate','spatial_model','metrics','spatial_archive','contract')})
        if 'request' in req:
            require(req==settings,'VERSION','resolved settings')
        else:
            valid(spec==req,'request fields')
        target.mkdir()
        with (target/'input.json').open('xb') as stream:
            stream.write(raw)
        require((target/'input.json').read_bytes()==raw,'READBACK','input')
        emit(target/'request.json',settings)
        rows,work=calculate(f['source/xyz'],f['model/b0'],f['model/D1/u'] if method=='D1' else None,
                            points,a['methods'],a['zeroElisionEligible'],selected=(method,cols))
    for row in rows:
        fields=row['fields']
        w,g=fields['W']['value'],fields[method]['value']
        delta=fields[method]['delta']
        if cols==(1,2,3):
            row['velocity']=velocity_metrics(w,g,delta,c['scales'])
        for item in fields.values():
            item['valueWords']=words(item['value'])
        fields[method]['deltaWords']=words(delta)
    emit(target/'points.json',rows)
    result=dict(status='complete',additionalQRef=settings['additionalQRef'],work=work,
                secondsBeforeManifest=time.monotonic()-start,
                files=[dict(file=p.name,bytes=p.stat().st_size,sha256=digest(p))
                       for p in (target/'input.json',target/'request.json',target/'points.json')])
    emit(target/'result.json',result)
    return result


def show_result(path):
    result=load_json(path)
    files=result['files']
    valid(result['status']=='complete' and [d['file'] for d in files]==['input.json','request.json','points.json'],
          'incomplete result')
    _,settings,points=[load_json(checked(path.parent,d)) for d in files]
    valid(settings['additionalQRef']==result['additionalQRef'] and
          [p['position'] for p in points]==settings['points'],'additional Q')
    return dict(request=settings,points=points,result=result)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    commands=parser.add_subparsers(dest='action',required=True)
    read=commands.add_parser('show',help='read existing tables only')
    roots=read.add_mutually_exclusive_group(required=True)
    roots.add_argument('--data',type=Path)
    roots.add_argument('--result',type=Path)
    read.add_argument('--label',choices=('0','50'))
    sel=read.add_mutually_exclusive_group()
    sel.add_argument('--group',choices=GROUPS)
    sel.add_argument('--id',type=int)
    sel.add_argument('--row',type=int)
    sel.add_argument('--xyz',nargs=3,type=float)
    read.add_argument('--quantity',choices=COLUMNS)
    read.add_argument('--method',choices=METHODS)
    read.add_argument('--raw',action='store_true',help='also load bound source rows from HDF5')
    run=commands.add_parser('evaluate',help='new A0 request, e.g. {"label":"50","condition":"A0",'
                            '"method":"I1","quantity":"pressure","point":{"row":22907}}')
    for arg in ('data','request','out'):
        run.add_argument('--'+arg,type=Path,required=True)
    args=parser.parse_args()
    if args.action=='evaluate':
        return evaluate(args.data,args.request,args.out)
    selector={k:getattr(args,k) for k in ('group','id','row','xyz') if getattr(args,k) is not None}
    if args.result:
        valid(not (selector or args.method or args.quantity or args.label or args.raw),'use --result alone')
        return show_result(args.result)
    return show(args.data,args.label,selector,args.method,args.quantity,args.raw)


if __name__=='__main__':
    try:
        print(pack(main()).decode())
    except (ValueError,ArithmeticError,KeyError,OSError,TypeError,ImportError,AttributeError) as error:
        print(pack(dict(status='incomplete',reason=str(error))).decode(),file=sys.stderr)
        sys.exit(1)

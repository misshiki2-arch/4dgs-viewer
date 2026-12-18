"""Offline, independent analysis of F files. The historical banded reader is unchanged."""
from pathlib import Path
import argparse, hashlib, json
from phase35_f_reference import read_rows, coefficients, reference
import numpy as np
from PIL import Image


def image(path):
    with Image.open(path) as im:
        if im.mode != 'RGBA':
            raise ValueError('expected RGBA')
        return np.array(im)


def difference(actual, reference):
    if actual.shape != reference.shape:
        return dict(shapes=[actual.shape, reference.shape])
    diff = np.abs(actual.astype(int)-reference.astype(int))
    peak = np.unravel_index(diff.argmax(), diff.shape)
    return dict(max=int(diff.max()), changed=int(np.any(diff, axis=2).sum()),
                histogram=np.bincount(diff.ravel()).tolist(), locationYXC=list(map(int, peak)))


def blend(projected, order, w, h):
    # Float64 full-layer reference from captured projection, not an end-to-end oracle.
    out = np.zeros((h, w, 4))
    for idx in order[::-1]:
        row = projected[idx]
        x, y, _, _, a, b, c, opacity, red, green, blue = map(float, row[:11])
        word = int(row.view('<u4')[11])
        x0, y0 = 16*(word & 63), 16*((word >> 6) & 31)
        x1, y1 = min(w, 16*((word >> 11) & 63)), min(h, 16*((word >> 17) & 31))
        dy, dx = np.ogrid[y0:y1, x0:x1]
        dx, dy = dx-x, dy-y
        q = a*dx*dx+2*b*dx*dy+c*dy*dy
        alpha = np.clip(opacity*np.exp(-.5*np.clip(q, 0, 80)), 0, .99)
        alpha[alpha < np.float32(1/255)] = 0
        block = out[y0:y1, x0:x1]
        block[:] = block*(1-alpha[..., None])+alpha[..., None]*[red,green,blue,1]
    return np.rint(np.clip(out,0,1)*255).astype('u1')


def texture(path, w, h, bpp=4):
    pitch = ((w*bpp+255)//256)*256
    return np.fromfile(path, 'u1').reshape(h,pitch)[:, :w*bpp].reshape(h,w,bpp)


def word_check(state, words):
    r = state['render']
    p = np.asarray(state['projection'], '<f4').view('<u4')
    return (len(words)==64 and np.array_equal(p.view('<f4'),words[:44].view('<f4')) and
            np.array_equal(state['projectionWords'],words[:44]) and
            words[49:52].tolist()==[(state['source']['rows']+7)//8,(r['width']+15)//16,(r['height']+15)//16] and
            words[53:].tolist()==[0x3f800000,0x3f800000]+[0]*9 and
            words[44:49].tolist()==[r['width'],r['height'],r['K'],r['maxVisible'],r['stride']//8] and
            float(words[52:53].view('<f4')[0])==state['effective']==float(np.float32(state['selected'])))


def inspect(root, planned=None, population=None):
    root = Path(root)
    files = sorted(x for x in root.iterdir() if x.is_file() and not x.is_symlink())
    result = dict(accepted=False,files={},missingOrErrors={},requests={},saves={},screens={},observations={})
    errors = result['missingOrErrors']

    def attempt(name, fn):
        try:
            return fn()
        except Exception as exc:
            errors[name] = str(exc)
            return None

    events = []
    sources = {}
    result['sourceComparisons']={}
    result['orphanPieces']=[x.name for x in files if x.name.endswith('.part') and
                            not (root/x.name.rsplit('.',3)[0]).is_file()]
    for path in files:
        name = path.name
        meta = attempt(name, lambda:dict(bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
        result['files'][name] = meta
        if '-events-' in name and name.endswith('.json'):
            def parse():
                batch = json.loads(path.read_bytes())
                scene = batch['scene']
                if name!=f"s{scene}-events-{batch['seq']}.json" or type(scene)!=int or type(batch['seq'])!=int:
                    raise ValueError('event batch identity')
                for e in batch['events']:
                    if (not isinstance(e,dict) or not isinstance(e.get('data'),dict) or
                        not isinstance(e.get('at'),(int,float)) or not isinstance(e.get('kind'),str)):
                        errors[name+' event']='invalid event'
                        continue
                    events.append((scene,{**e,'batch':batch['seq']}))
                result['observations'][name] = dict(seq=batch['seq'],gaps=batch['gaps'])
            attempt(name+' events',parse)
        if name.endswith('.png'):
            def png():
                with Image.open(path) as im:
                    im.load()
                    return dict(size=im.size,mode=im.mode)
            result['screens'][name] = attempt(name+' decode',png)

    # Sequence within one clock tick is significant for publication followed by a save.
    events.sort(key=lambda x:(x[1]['at'],x[1]['batch']))
    result['gaps']=[e for scene,e in events if e['kind'] in ('missing','screen-error','failed','save-error','uncaptured','device-lost')]
    result['commands']={}
    result['unlinkedImages']=[x.name for x in files if x.suffix=='.png' and not x.with_suffix('.json').is_file()]
    for scene in sorted(set(s for s,_ in events)):
        stream=[e for s,e in events if s==scene]
        result['commands'][scene]=[e for e in stream if e['kind'] in ('bindings','device','allocate','release','destroy')]
        totals={}
        for e in stream:
            if e['kind']=='allocate':
                totals[e['data'].get('label')]=e['data'].get('bytes')
            if e['kind']=='release':
                totals.pop(e['data'].get('label'),None)
        result.setdefault('outstandingAtEnd',{})[scene]=totals
        idx=root/f's{scene}-indices.bin'
        if idx.is_file():
            result.setdefault('indices',{})[scene]=attempt(idx.name,lambda:np.array_equal(np.fromfile(idx,'<u2'),
                (4*np.arange(1024)[:,None]+[0,1,2,2,1,3]).ravel()))

    def matches(scene, event_type, **fields):
        return [e for s,e in events if s==scene and e['kind']==event_type and
                all(e['data'].get(k)==v for k,v in fields.items())]

    for scene,event in events:
        if event['kind']!='request':
            continue
        request=event['data']
        try:
            rid=request['id']
            check=request['state']['render']
            for k in ('width','height','K','stride','maxVisible'):
                if type(check[k])!=int or check[k]<0 or (k in ('width','height') and not 0<check[k]<=640):
                    raise ValueError(k)
            float(request['state']['selected'])
        except Exception as exc:
            errors[f"scene{scene} request {event['at']}"]=str(exc)
            continue
        if type(rid)!=int or f's{scene}-r{rid}' in result['requests']:
            errors[f"scene{scene} request {event['at']}"]='ambiguous id'
            continue
        name=f's{scene}-r{rid}'
        def file(suffix):
            return root/(name+'-'+suffix+'.bin')
        info=result['requests'][name]={}
        state=request['state']
        render=state['render']
        w,h,K=render['width'],render['height'],render['K']
        info['selected']=state['selected']
        info['plannedEqual']=None if not planned or name not in planned else state==planned[name]
        info['replacedBy']=[e['data'].get('id') for e in matches(scene,'request',replaces=rid)]
        rows={key:matches(scene,key,id=rid) for key in ('uniform','submitted','terminal','publish','expired','failed')}
        info['events']={k:len(v) for k,v in rows.items()}
        if rows['uniform']:
            info['uniform']=attempt(name+' uniform',lambda:bool(word_check(state,np.array(rows['uniform'][0]['data']['words'],'<u4'))))
        if len(rows['uniform'])==1 and len(rows['submitted'])==1:
            commands=[e['data'].get('label') for s,e in events if s==scene and
                      rows['uniform'][0]['at']<=e['at']<=rows['submitted'][0]['at'] and e['kind'] in ('dispatch','render')]
            expected=(['project','fixed0','fixed1','fixed2'] if K else [])+['admit']+['fixed'+str(i) for i in range(3,16)]+['blend','convert','present']
            info['commands']=dict(labels=commands,order=commands==expected)
        if rows['publish']:
            def generation():
                u,sub,terminal,pub=[rows[k][0]['data'] for k in ('uniform','submitted','terminal','publish')]
                return dict(consistent=all(len(rows[k])==1 for k in ('uniform','submitted','terminal','publish')) and all(x['slot']==u['slot'] for x in [sub,terminal,pub]) and
                            u['write']==sub['write']==terminal['write'] and terminal['at']==pub['completed'],
                            slot=u['slot'],write=u['write'],confirmed=pub['confirmed'],
                            sampleToQueue=terminal['at']-request['sampled'],queueToDisplay=rows['publish'][0]['at']-terminal['at'])
            info['generation']=attempt(name+' generation',generation)
        if not rows['submitted'] and not file('work').exists():
            continue
        def work():
            words=np.fromfile(file('work'),'<u4')
            V,A=map(int,words[:2])
            args=words[2:7].tolist()
            return dict(V=V,A=A,draw=args,sort=words[7:10].tolist(),
                valid=bool(len(words)==64 and V<=K and A==min(V,render['maxVisible']) and
                    args==[6144,(A+1023)//1024,0,0,0] and words[7:10].tolist()==[max(1,(A+2047)//2048),1,1]),
                tail=args[1]*1024-A,gpuWords=words[16:40].tolist())
        info['work']=attempt(name+' work',work)
        if info['work']:
            def timestamps():
                dev=matches(scene,'device')[0]['data']
                if not dev['timing'] or 'timestamp-query' not in dev['features']:
                    return None
                times=np.fromfile(file('work'),'<u8')[8:20]
                return {key:(int(b)-int(a) if b>=a and b!=0 else None)
                        for key,a,b in zip(('project','compact','sort','blend','convert','present'),times[::2],times[1::2])}
            info['gpuIntervalsNs']=attempt(name+' timestamps',timestamps)
        if not file('frame').exists() and not any(file(k).exists() for k in ['projected','trace','native','canvas']):
            continue
        if population:
            if scene not in sources:
                sources[scene]=attempt(name+' source',lambda:read_rows(population,state['source']['rows']))
                result['sourceComparisons'][scene]=attempt(name+' coefficients',lambda:coefficients(sources[scene],file('coeff')))
            ref=attempt(name+' source projection',lambda:reference(sources[scene],state))
            if ref is not None:
                stats,ids,rank,proj=ref
                info['fromSource']=stats
                def compare():
                    raw=np.fromfile(file('rawKeys'),'<u4')[:K]
                    good=np.flatnonzero(raw!=0xffffffff)
                    seen=np.fromfile(file('projected'),'<f4').reshape(-1,12)[:K]
                    both=np.intersect1d(ids,good)
                    return dict(onlySource=len(ids)-len(both),onlyCaptured=len(good)-len(both),
                        maxAbsPerWord=np.abs(seen[both,:11]-proj[both,:11]).max(0,initial=0).tolist(),
                        differentRects=int((seen[both,11]!=proj[both,11]).sum()),
                        rank=np.array_equal(np.fromfile(file('values'),'<u4')[:len(rank)],rank))
                stats['comparison']=attempt(name+' source difference',compare)
                stats['F']=attempt(name+' source image',lambda:difference(texture(file('native'),w,h)[:,:,:3],blend(proj,rank,w,h)[:,:,:3]))
        info['frame']=attempt(name+' frame',lambda:bool(word_check(state,np.fromfile(file('frame'),'<u4'))))
        def coverage():
            trace=np.fromfile(file('trace'),'<u4').reshape(-1,3)[:K]
            raw=np.fromfile(file('rawKeys'),'<u4')[:K]
            return dict(once=len(trace)==K and bool(np.all(trace[:,0]==1)),
                        sourceRows=np.array_equal(trace[:,1],np.arange(K)*render['stride']),
                        reasons=np.bincount(np.minimum(trace[:,2],7)).tolist(),
                        invalid=np.array_equal(trace[:,2]!=0,raw==0xffffffff))
        info['coverage']=attempt(name+' coverage',coverage)
        def order():
            raw=np.fromfile(file('rawKeys'),'<u4')[:K]
            valid=np.flatnonzero(raw!=0xffffffff)
            ids=valid[:render['maxVisible']]
            rank=ids[np.argsort(raw[ids],kind='stable')]
            proj=np.fromfile(file('projected'),'<f4').reshape(-1,12)
            checks={k:np.array_equal(np.fromfile(file(k),'<u4')[:len(v)],v)
                    for k,v in [('before-values',ids),('before-keys',raw[ids]),('values',rank),('keys',raw[rank])]}
            checks.update(depth=np.array_equal(proj[valid,3].view('<u4'),raw[valid]),
                          positive=bool(np.all(proj[valid,3]>0)),V=len(valid),A=len(rank))
            if info['work']:
                checks['counts']=len(valid)==info['work']['V'] and len(rank)==info['work']['A']
            return checks
        info['order']=attempt(name+' order',order)
        native=attempt(name+' native',lambda:texture(file('native'),w,h))
        if native is not None:
            def half():
                mid=texture(file('mid'),w,h,8).copy().view('<f2').reshape(h,w,4)
                if not np.isfinite(mid).all():
                    raise ValueError('nonfinite mid')
                return difference(native,np.rint(np.clip(mid.astype(float),0,1)*255).astype('u1'))
            info['fromHalf']=attempt(name+' half',half)
            def composite():
                proj=np.fromfile(file('projected'),'<f4').reshape(-1,12)
                rank=np.fromfile(file('values'),'<u4')[:info['work']['A']]
                expected=blend(proj,rank,w,h)
                return difference(native[:,:,:3],expected[:,:,:3])
            info['sharedProjectionF']=attempt(name+' F',composite)
            def canvas():
                pixels=texture(file('canvas'),1280,720)
                if rows['submitted'][0]['data']['canvasFormat'].startswith('bgra'):
                    pixels=pixels[:,:,[2,1,0,3]]
                y=((np.arange(720)+.5)*h/720).astype(int)
                x=((np.arange(1280)+.5)*w/1280).astype(int)
                return difference(pixels[:,:,:3],native[y[:,None],x,:3])
            info['canvasRGB']=attempt(name+' canvas',canvas)

    for path in files:
        if not path.name.startswith('scene') or path.suffix!='.json':
            continue
        row=attempt(path.name+' parse',lambda:json.loads(path.read_bytes()))
        if not isinstance(row,dict) or row.get('schema')!='phase35-f-save-v1':
            continue
        try:
            for key in ('scene','id','save'):
                if type(row[key])!=int:
                    raise ValueError(key)
            for key in ('width','height'):
                if type(row['state']['render'][key])!=int:
                    raise ValueError(key)
            if not isinstance(row.get('names'),dict):
                raise ValueError('missing names')
        except Exception as exc:
            errors[path.name+' metadata']=str(exc)
            continue
        out=result['saves'][path.name]={}
        scene,rid,save=row['scene'],row['id'],row['save']
        r=row['state']['render']
        w,h=r['width'],r['height']
        def binding():
            req=matches(scene,'request',id=rid)[0]['data']
            pub=matches(scene,'publish',id=rid)[0]
            copy=matches(scene,'copy',save=save)[0]
            sub=matches(scene,'submitted',id=rid)[0]['data']
            actual=copy['data']
            start=matches(scene,'save-start',save=save,id=rid)[0]
            mapped=matches(scene,'mapped',save=save,id=rid)
            generated=matches(scene,'generated',kind='png',save=save,id=rid)
            terminal=matches(scene,'terminal',id=rid)[0]['data']
            previous=[e for e in matches(scene,'publish') if e['at']<=copy['at']]
            return dict(mapToPng=bool(len(mapped)==len(generated)==1 and
                        start['at']<=copy['at']<=mapped[0]['at']<=generated[0]['at']),
                request=req['state']==row['state'] and req['epoch']==row['epoch'] and
                        req['preview']==row['preview'] and pub['data']['confirmed']==row['confirmed'] and
                        row['device']==scene and path.stem==f"scene{scene}-frame{row['write']}-save{save}",
                latestAtCopy=bool(previous and previous[-1]['data']['id']==rid),
                terminal=terminal['at']==pub['data']['completed'] and terminal['slot']==row['slot'],
                surface=actual['id']==rid and actual['slot']==sub['slot']==pub['data']['slot']==row['slot'] and
                        actual['write']==sub['write']==terminal['write']==row['write'] and
                        actual['source']==sub['texture']==row['texture'] and
                        actual['pitch']==row['copy']['pitch']==256*((w+63)//64) and
                        [actual['width'],actual['height']]==[w,h],
                advancedDuringSave=any(copy['at']<x['at']<e['at'] and x['data']['id']!=rid
                    for x in matches(scene,'publish') for e in matches(scene,'generated',kind='png',save=save)))
        out['binding']=attempt(path.name+' binding',binding)
        png=attempt(path.name+' png',lambda:image(path.with_suffix('.png')))
        if png is not None:
            out['opaque']=bool(np.all(png[:,:,3]==255))
            out['size']=list(png.shape[:2])==[h,w]
            out['pairName']=row['names']=={'png':path.with_suffix('.png').name,'json':path.name}
            for key,src in [('copy',root/f's{scene}-save{save}-raw.bin'),('native',root/f's{scene}-r{rid}-native.bin')]:
                out[key]=attempt(path.name+' '+key,lambda:difference(png[:,:,:3],texture(src,w,h)[:,:,:3]
                    if key=='native' else np.fromfile(src,'u1').reshape(h,w,4)[:,:,:3]))
    return result


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('originals',type=Path)
    parser.add_argument('result',type=Path)
    parser.add_argument('--planned',type=Path)
    parser.add_argument('--population',type=Path)
    args=parser.parse_args()
    report=inspect(args.originals,json.loads(args.planned.read_bytes()) if args.planned else None,args.population)
    with args.result.open('x') as f:
        json.dump(report,f,ensure_ascii=False,indent=2)
        f.write('\n')

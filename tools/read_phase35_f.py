"""Offline, independent analysis of F files. The historical banded reader is unchanged."""
from pathlib import Path
import argparse, hashlib, json, math, sys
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


def blend(projected, order, w, h, wide=False, *, bounds=None):
    # Float64 full-layer reference from captured projection, not an end-to-end oracle.
    out = np.zeros((h, w, 4))
    for idx in order[::-1]:
        row = projected[idx]
        if bounds is not None:
            x,y,a,b,c,opacity,red,green,blue,_ = map(float,row)
            x0,y0,x1,y1 = bounds[idx]*16
        else:
            x, y, _, _, a, b, c, opacity, red, green, blue = map(float, row[:11])
            word = int(row.view('<u4')[11])
            if wide:
                x0,y0,x1,y1=[16*((word>>shift)&255) for shift in (0,8,16,24)]
            else:
                x0, y0 = 16*(word & 63), 16*((word >> 6) & 31)
                x1, y1 = 16*((word >> 11) & 63), 16*((word >> 17) & 31)
        x1,y1=min(w,x1),min(h,y1)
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


def saved_modern(d, filename):
    """Independent interpretation of a single displayed frame, with no GPU observations."""
    s, scene = d['state'], d['scene']
    src, r, q = s['source'], s['render'], s['quality']
    new = d['schema'] in ('phase35-f-save-v5','phase35-f-export-v2',*TIMED)
    export = d['schema'] in ('phase35-f-export-v1','phase35-f-export-v2','phase35-f-export-v3')
    current = new or export or d['schema']=='phase35-f-save-v4'
    pose, p = s['pose'], d['parent' if export else 'presented']
    conf, active = q['configured'], q['activity']
    restore = s['restore']
    image_origin = restore['image'] if restore else None
    original = image_origin['activity'] if restore else active
    version = image_origin['schema'] if restore else d['schema']
    legacy = (image_origin or {}).get('legacyConfigured') if new else None
    display_conf=conf
    if legacy:
        conf=legacy
        version=image_origin.get('legacySchema',version)
    fields = ('stride','maxVisible','renderScale')
    effective = {k:conf['base'][k] for k in fields}
    reasons = []
    valid = version in ('phase35-f-save-v1','phase35-f-save-v2','phase35-f-save-v3','phase35-f-save-v4','phase35-f-export-v1','phase35-f-save-v5','phase35-f-export-v2',*TIMED)
    for kind in ('base','interaction','playback'):
        for field in fields:
            value = conf[kind][field]
            if kind!='base' and value=='inherit':
                continue
            if field=='renderScale':
                valid &= type(value) in (int,float) and (.1 if kind=='base' else .05)<=value<=1
            elif kind!='base' or field!='maxVisible' or value is not None:
                valid &= type(value) is int and 1<=value<=4294967295
    if version=='phase35-f-save-v2':
        effective=dict(stride=1,maxVisible=None,renderScale=1)
    else:
        for kind in ('playback','interaction'):
            if original[kind] and conf[kind+'Enabled']:
                reasons.append(kind)
                for field in fields:
                    v = conf[kind][field]
                    if v=='inherit':
                        continue
                    x = effective[field]
                    effective[field] = v if x is None else (max if field=='stride' else min)(v,x)
    effective.update(qualityOverrideActive=bool(reasons),qualityOverrideReasons=reasons,
                     qualityOverrideReason='+'.join(reasons) or 'none',
                     playbackActive='playback' in reasons,interactionActive='interaction' in reasons)
    n, total, stride, budget = src['rows'], src['N'], effective['stride'], effective['maxVisible']
    k = (n+stride-1)//stride
    limit = min(k,k if budget is None else budget)
    scale = effective['renderScale']
    w, h = (int(scale*x+.5) for x in (1280,720))
    lens = pose['lens']
    projection = np.array([1,w,h,0,1,1,1,0,lens['fx']*w/1280,lens['fy']*h/720,
        lens['cx']*w/1280-.5,lens['cy']*h/720-.5,*np.ravel(pose['view']),*np.eye(4).ravel()],'<f4')
    bits = np.array(s['projectionWords'],'<u4')
    full = stride==1 and budget is None
    stem = f"{d['session']}-scene{scene}-frame{d['write']}-save{d['save']}"
    geom = dict(formula='cuda-conditional-4d-v1',g=1,h=1)
    status = 'export' if export else 'restored' if restore else 'confirmed' if d['confirmed'] else 'intermediate'
    if current:
        o, target = s['options'], s.get('output')
        calibration = target['lens'] if target else lens
        x,y = target['size'] if target else o['base']
        a,b = calibration['width'],calibration['height']
        w,h = (x,y) if target else (max(1,int(x*scale+.5)),max(1,int(y*scale+.5)))
        if new:
            resume=s['resume']
            disp=resume['display']
            rr=disp['resolution']
            auto=rr['mode']=='fit'
            proof=rr.get('rounding',{})
            caps=proof.get('legacyCaps',{})
            B=resume['basis']
            normal_scale=rr['linearScale'] if auto else proof.get('normalScale',1)
            minimum=auto or proof.get('minimumOne',False)
            # Positive JS round, including the predecessor of a half integer.
            def rounded(factor,one):
                return [max(int(one),int(n*factor)+int(n*factor-int(n*factor)>=.5)) for n in B]
            N=rounded(normal_scale,minimum)
            valid &= (o['base']==B and (legacy is not None or auto==(o['mode']=='auto')) and o['change']==(rr['framing']!='input')
                      and (auto or (B==proof.get('basis',[rr['width'],rr['height']]) and N==[rr['width'],rr['height']]))
                      and display_conf['base']==dict(**disp['sampling'],renderScale=1)
                      and o['g']==disp['shape']['g'] and o['gray']==disp['backgroundGray']
                      and o['d']==(src['color']['active'][0] if disp['shDegree']=='input' else disp['shDegree'])
                      and (o['h'],o['p'])==(disp.get('timeShape',{}).get('h',1),disp.get('timeShape',{}).get('p',0))
                      and (o['e'],o['period'])==(disp.get('timeColor',{}).get('degree',0),disp.get('timeColor',{}).get('period',33)))
            size=N[:]
            for kind in ('interaction','playback'):
                motion=disp.get(kind,dict(enabled=False,stride='inherit',maxVisible='inherit',normalRatio='inherit'))
                ratio=motion['normalRatio']
                valid &= (display_conf[kind+'Enabled']==motion['enabled'] and
                          display_conf[kind]==dict(stride=motion['stride'],maxVisible=motion['maxVisible'],renderScale=ratio))
                if kind in caps:
                    valid &= ratio==min(1,caps[kind]/normal_scale)
                if original[kind] and motion['enabled'] and ratio!='inherit':
                    candidate=rounded(min(normal_scale,caps[kind]),minimum) if kind in caps else [max(int(auto),int(n*ratio+.5)) for n in N]
                    size=list(map(min,size,candidate))
            if legacy:
                size=rounded(scale,o['mode']=='auto')
            if not target:
                w,h=size
        changed = (target or o)['change']
        kx = (w/x)*(y/b) if changed else w/a
        fx,fy = calibration['fx']*kx,calibration['fy']*h/b
        cx,cy = w/2+(calibration['cx']-a/2)*kx,calibration['cy']*h/b
        intr = [fx,fy,cx,cy]
        projection[1:3]=[w,h]
        projection[8:12]=[fx,fy,cx-.5,cy-.5]
        valid &= (r['lens']['width']==w and r['lens']['height']==h and
                  np.allclose(intr,[r['lens'][j] for j in ('fx','fy','cx','cy')],atol=1e-8,rtol=1e-12))
        geom = dict(formula=src['geometry']['formula'],g=o['g'],h=o['h'])
        if export:
            stem = f"{d['session']}-scene{scene}-export{d['save']}"
    owned = (src['scene']==scene==d['device'] and d['readId']==src['readId'] and
             d['derived']==dict(scene=scene,readId=d['readId'],**geom) and d['slot'] in (0,1) and
             d['texture']=='native'+str(d['slot']))
    parent_match=None
    if export:
        if new:
            prior=p.get('output')
            base=prior['lens'] if prior else lens
            X,Y=prior['size'] if prior else B
            W,H=prior['size'] if prior else size
            sx=(Y/base['height'])*W/X if (prior or o)['change'] else W/base['width']
            sy=H/base['height']
            values=[base['fx']*sx,base['fy']*sy,W/2+(base['cx']-base['width']/2)*sx-.5,base['cy']*sy-.5]
            parent=np.array([1,W,H,0,1,1,1,0,*values,*np.ravel(pose['view']),*np.eye(4).ravel()],'<f4')
            parent_match=bool(p['size']==[W,H] and (p['lens']['width'],p['lens']['height'])==(W,H) and
                             np.array_equal(np.asarray(p['projectionWords'],'<u4').view('<f4'),parent))
            owned &= parent_match and p['slot'] in (0,1)
        owned &= (not any(f in d for f in ('presented','confirmed','preview')) and d['outputId']==d['save'] and
                  p['scene']==scene and p['readId']==src['readId'] and 0<p['write']<d['write'] and
                  p['sequence']>0 and p['id']>0 and p['allocation']>0 and p['lens']==target['lens'] and
                  p['effectiveConfig']==effective and p['projectionWords'][8:12]==np.asarray([
                     calibration['fx'],calibration['fy'],calibration['cx']-.5,calibration['cy']-.5],'<f4').view('<u4').tolist())
    else:
        owned &= (p['id']==d['id'] and p['status']==status and
             p['sequence']>0 and type(d['epoch']) is int and d['epoch']>=0 and
             all(type(d[key]) is int and d[key]>0 for key in ('id','scene','allocation','write','save','readId')) and
             type(d['pendingAtPress']) is bool and d['preview']==(active['interaction'] or active['playback']) and
             not (d['preview'] and d['confirmed']) and not (restore and (d['preview'] or d['confirmed'])))
    origin = (src['format']=='SPL4 v2' and src['stride']==4*(20+src['dims'][5]) and 0<=n<=total and
              src['expectedBytes']==128+total*src['stride'] and src['geometry']==geom and
              src['color']==dict(formula='raw-dc-v1',physical=1+src['dims'][5]//3,retained=1,
                                 active=[0,0],declared=[0,0],period=None))
    matches = (valid and origin and effective==q['effectiveConfig'] and
               (not restore or image_origin['effectiveConfig']==effective) and
               [r[key] for key in ('n','K','M','maxVisible','stride','budget','renderScale','width','height')]==
               [n,k,limit,limit,stride,budget,scale,w,h] and r['rowStart']==0 and r['rowRule']=='j * stride' and
               r['rect']=='lo-hi-xy16' and r['presentation']==[1280,720] and r['filter']=='nearest' and
               r['method']=='F-v1' and r['background']=='black' and r['sh']==[0,0] and r['prefilter']==0 and
               r['sigmaScale']==r['scalingModifier']==1 and r['order']=='source prefix / stable positive f32 / reverse all')
    time_ok = (0<=s['selected']==p['selected']<=33 and s['effective']==p['effective']==float(np.float32(s['selected']))
               and (s['unit'],s['coordinate'],s['divisor'],s['duration'])==('s','dataset',1,33))
    if current:
        cols = src['dims']
        R,F,T = cols[2],cols[5],cols[7]
        D,E = src['declared']
        temporal = E if src['colorKind']=='cpu' and D==3 and T else 0
        count = (D+1)**2*(1+temporal)
        degree = 0 if o['off'] else o['d']
        phase = o['e'] if degree==3 else 0
        origin = (cols==[3,4,R,3,3,F,1,T,T] and src['format']=='SPL4 v2' and 0<=n<=total and
                  src['stride']==4*(14+R+F+2*T) and src['expectedBytes']==128+total*src['stride'] and
                  src['L']==src['color']['retained']==count<=1+F//3 and src['color']['active']==[D,temporal] and
                  src['layout']['offsets']['logit']==13+R+F and src['identity']=='source row' and
                  src['color']['formula']=={'gpu':'legacy-gpu-sh2','cpu':'legacy-cpu-sh','dc':'raw-dc-v1'}[src['colorKind']] and
                  geom['formula']=={'js':'legacy-js-rot4d','cuda':'cuda-conditional-4d-v1','static':'legacy-js-3d',
                        'timed':'legacy-js-3d-with-temporal-marginal'}[src['shape']])
        matches = (valid and origin and effective==q['effectiveConfig'] and
                   (not restore or image_origin['effectiveConfig']==effective) and
                   [r[key] for key in ('n','K','M','maxVisible','stride','budget','renderScale','width','height')]==
                   [n,k,limit,limit,stride,budget,scale,w,h] and r['rowStart']==0 and r['rowRule']=='j * stride' and
                   r['rect']=='lo-hi-xy16' and r['presentation']==[x,y] and r['filter']=='nearest' and
                   r['method']=='F-v1' and r['gray']==o['gray'] and r['sh']==[degree,phase] and 0<=degree<=D and
                   0<=phase<=temporal and r['prefilter']==o['p'] and r['period']==o['period'] and
                   r['sigmaScale']==o['h'] and r['scalingModifier']==o['g'] and
                   r['order']=='source prefix / stable positive f32 / reverse all')
        clock=o['timing']
        lo,hi=clock['range']
        same_axis = d['schema'] not in TIMED or all(src['time'][field]==clock[field] for field in ('origin','divisor','unit'))
        time_ok=(same_axis and lo<=s['selected']==p['selected']<=hi and s['unit']==clock['unit'] and s['duration']==hi-lo and
                 s['origin']==clock['origin'] and s['divisor']==clock['divisor']>0 and
                 s['dataset']==(s['selected']-clock['origin'])/clock['divisor'] and
                 s['effective']==p['effective']==float(np.float32(s['dataset'])))
    return dict(schema=d['schema'],rows=n,fullSpecified=full,fullConditions=bool(matches and full),
                inputComplete=origin and n==total and not src['partial'] and src['bytes']==src['expectedBytes'],
                settingsMatch=bool(matches),parentProjectionMatch=parent_match,ownerMatch=bool(owned),namesMatch=filename.stem==stem and
                d['names']=={k:stem+'.'+k for k in ('png','json')},
                copyMatch=d['copy']==dict(width=w,height=h,pitch=256*((w+63)//64),origin=[0,0,0],topDown=True,alpha='opaque-only'),
                projectionMatch=bool(projection.shape==(44,) and np.isfinite(projection).all() and
                    np.array_equal(s['projection'],projection.astype(float)) and np.array_equal(projection,bits.view('<f4'))),
                timeMatch=bool(time_ok),
                selected=s['selected'],write=d['write'],readId=d['readId'],version=src['version'],inputName=src['name'],
                camera=src['camera'],width=w,height=h,confirmed=d.get('confirmed'),preview=d.get('preview'),status=status,
                pendingAtPress=d.get('pendingAtPress'),K=k,M=limit)


TIMED = ('phase35-f-save-v6', 'phase35-f-export-v3')


def playback_metadata(record):
    """Declared units and next-use settings. None means not recorded or not applicable."""
    s = record['state']
    src = s['source']
    modern = record['schema'] in TIMED
    static = src.get('shape') == 'static'
    defaults = {'maxFps': 'auto'}
    if not static:
        defaults['rate'] = 1
    result = dict(transportSchema=modern, rateApplicable=not static, timeScaleMatch=None,
                  resumeRateValid=None, resumeMaxFpsValid=None, nextTransport=defaults)
    if not modern:
        return result

    def finite(x):
        return type(x) in (int, float) and abs(x) <= sys.float_info.max and math.isfinite(x)

    scale = src.get('timeScale')
    t = src['time']
    correction = src['adjustments'].get('clock', {})
    v = correction.get('value', {})
    axis = ('origin', 'divisor', 'unit')
    expected_axis = v or src['original']['time']
    valid = all(t[k] == expected_axis.get(k, '単位不明') for k in axis)
    valid &= t['range'] == expected_axis['range']
    if correction:
        valid &= (isinstance(correction.get('source'), str) and bool(correction['source'].strip())
                  and correction['source'] == t['from'] and type(correction.get('corrected')) is bool)
    b = (src['origin'] == 'response' and src['name'] == '/step21-validation3/publication/bundle/population.splat4d'
         and src['camera'] == '/step21-validation3/publication/bundle/references/04/runtime.json'
         and [t[k] for k in axis] == [0, 1, 's'])
    seconds = None
    if static:
        kind, source = 'static', 'static'
        valid &= not correction
    elif 'secondsPerUnit' in v:
        seconds = v['secondsPerUnit']
        source = correction.get('source')
        kind = 'unknown' if seconds is None else 'declared'
        if b and seconds is None:
            valid &= correction.get('corrected') is True
        if seconds is not None:
            valid &= (finite(seconds) and seconds > 0 and math.isfinite(1 / seconds)
                      and seconds == {'s': 1, 'ms': .001}.get(t['unit'], seconds))
    elif b:
        kind, source, seconds = 'adopted', 'view04', 1
    else:
        kind, source = 'unknown', correction.get('source', src['original']['time']['from'])
    expected = dict(kind=kind, secondsPerUnit=seconds, source=source)
    result['timeScaleMatch'] = bool(valid and scale == expected and type(scale['secondsPerUnit']) is not bool)
    result['derivedScale'] = expected if valid else None
    q = seconds if valid and (scale is None or result['timeScaleMatch']) and seconds else 1
    values = s['resume'].get('transport')
    if not isinstance(values, dict) or not set(values) <= {'rate','maxFps'}:
        values = {}
    fps = values.get('maxFps')
    result['resumeMaxFpsValid'] = fps == 'auto' or finite(fps) and fps in (30, 60)
    if static and 'rate' in values:
        result['resumeRateValid'] = False
    if result['resumeMaxFpsValid']:
        defaults['maxFps'] = fps
    if not static:
        rate = values.get('rate')
        result['resumeRateValid'] = finite(rate) and 1e-9 <= rate <= 1e6 and 0 < rate/q < math.inf
        if result['resumeRateValid']:
            defaults['rate'] = rate
    return result


def saved_state(record, filename):
    result = image_metadata(record, filename)
    result.update(playback_metadata(record))
    return result


def image_metadata(record, filename):
    """Check declared lineage and effective settings without requiring any event files."""
    if record['schema'] in ('phase35-f-save-v3','phase35-f-save-v4','phase35-f-export-v1','phase35-f-save-v5','phase35-f-export-v2',*TIMED):
        return saved_modern(record,filename)
    if record['schema'] not in ('phase35-f-save-v1','phase35-f-save-v2'):
        raise ValueError('unknown save schema')
    s = record['state']
    src, r, q = s['source'], s['render'], s['quality']
    e = q['effectiveConfig']
    rows, n, stride = src['rows'], src['N'], r['stride']
    w, h = r['width'], r['height']
    v2 = record['schema'] == 'phase35-f-save-v2'
    stem = f"scene{record['scene']}-frame{record['write']}-save{record['save']}"
    fields = ['stride','maxVisible','renderScale']
    configured = q['configured']
    effective = {k:configured['base'][k] for k in fields}
    if v2:
        effective = dict(stride=1, maxVisible=rows, renderScale=1)
    else:
        for kind in ['interaction','playback']:
            if e[kind+'Active'] and configured[kind+'Enabled']:
                override = configured[kind]
                effective['stride'] = max(effective['stride'],override['stride'])
                effective['maxVisible'] = min(effective['maxVisible'],max(1,override['maxVisible']))
                effective['renderScale'] = min(effective['renderScale'],override['renderScale'])
    full = v2 and s.get('mode') == record.get('mode') == 'full'
    mode_ok = (full and src.get('base') == 1 and r.get('rect') == 'u8x4' and
               'budget' in r and r['budget'] is None and r.get('truncation') == 'none' and
               not e['qualityOverrideActive'] and [w,h] == [1280,720] and
               not q['interactionOverride']['active'] and not q['playbackOverride']['active']) if v2 else (
               record['schema']=='phase35-f-save-v1' and s.get('mode','light')=='light' and
               record.get('mode','light')=='light' and src.get('base',8)==8 and stride>=8 and stride%8==0
               and 0<w<=640 and 0<h<=360 and 0<r['maxVisible']<=30000)
    scale = effective['renderScale']
    params = np.array(s['projection'],dtype='<f4')
    pose = s['pose']
    lens = pose['lens']
    projection = np.array([1,w,h,0,1,1,1,0,lens['fx']*w/1280,lens['fy']*h/720,
        lens['cx']*w/1280-.5,lens['cy']*h/720-.5,*np.ravel(pose['view']),*np.eye(4).ravel()],'<f4')
    bits = np.array(s.get('projectionWords', []),dtype='<u4')
    layout = src['stride']==4*(20+src['dims'][5]) and 0<=rows<=n and src['expectedBytes']==128+n*src['stride']
    named = filename.stem == stem and record['names']=={k:stem+'.'+k for k in ('png','json')}
    owners = (src['scene']==record['scene']==record['device'] and record['slot'] in [0,1] and
              record['texture']=='native'+str(record['slot']) and
              all(type(record[k]) is int and record[k]>0 for k in ('scene','id','write','save')) and
              not (record['preview'] and record['confirmed']))
    if v2 or 'readId' in src:
        owners = owners and record.get('readId')==src.get('readId') and record['readId']>0 and record['setId']>0
    return dict(schema=record['schema'], inputComplete=layout and rows==n and not src['partial']
                and src['bytes']==src['expectedBytes'], rows=rows,fullSpecified=full,
                fullConditions=bool(full and mode_ok and r['K']==rows and r['stride']==1 and r['maxVisible']==rows),
                settingsMatch=bool(mode_ok and all(e[k]==r[k]==effective[k] for k in fields) and
                    [w,h]==[int(scale*1280+.5),int(scale*720+.5)] and r['K']==(rows+stride-1)//stride and
                    r.get('rowStart',0)==0 and r.get('rowRule','j * stride')=='j * stride' and
                    r['method']=='F-v1' and r.get('sh',[0,0])==[0,0] and r.get('background','black')=='black'),
                projectionMatch=bool(params.shape==(44,) and np.isfinite(params).all() and
                    np.array_equal(params,projection) and (np.array_equal(params,bits.view('<f4')) or
                    (not v2 and 'projectionWords' not in s))),
                timeMatch=0<=s['selected']<=33 and s['effective']==float(np.float32(s['selected'])) and
                    (s['unit'],s['coordinate'],s['divisor'],s['duration'])==('s','dataset',1,33),
                copyMatch=record['copy']==dict(width=w,height=h,pitch=256*((w+63)//64),
                    origin=[0,0,0],topDown=True,alpha='opaque-only'),
                ownerMatch=owners, namesMatch=named, selected=s['selected'],write=record['write'],
                readId=src.get('readId'),version=src.get('version'),inputName=src['name'],
                camera=src['camera'], width=w,height=h, confirmed=record['confirmed'], preview=record['preview'])


def inspect_pair(json_path, png_path):
    """Read either half independently. A matched pair does not prove the GPU's internal work."""
    result = dict(errors={},metadata=None,image=None,paired=None,gpuCoverageProven=False)
    try:
        record = json.loads(json_path.read_bytes())
        result['metadata'] = saved_state(record,json_path)
    except Exception as error:
        result['errors']['json'] = str(error)
    try:
        with Image.open(png_path) as im:
            if im.format!='PNG':
                raise ValueError('expected PNG')
            im.verify()
        pixels = image(png_path)
        h,w = pixels.shape[:2]
        result['image'] = dict(width=w,height=h,opaque=bool((pixels[:,:,3]==255).all()),
            nonblack=int(pixels[:,:,:3].any(axis=2).sum()),rgba=hashlib.sha256(pixels.tobytes()).hexdigest())
    except Exception as error:
        result['errors']['png'] = str(error)
    m = result['metadata']
    if m and result['image']:
        result['paired'] = bool(m['namesMatch'] and m['ownerMatch'] and m['copyMatch'] and
            all(m.get(k,True) for k in ('settingsMatch','projectionMatch','timeMatch')) and
            png_path.name == record['names']['png'] and (w,h)==(m['width'],m['height']))
    return result


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('originals',type=Path)
    parser.add_argument('result',type=Path)
    parser.add_argument('--planned',type=Path)
    parser.add_argument('--population',type=Path)
    parser.add_argument('--pair',action='store_true',help='ordinary save stem or either named file')
    args=parser.parse_args()
    if args.pair:
        report=inspect_pair(args.originals.with_suffix('.json'),args.originals.with_suffix('.png'))
    else:
        report=inspect(args.originals,json.loads(args.planned.read_bytes()) if args.planned else None,args.population)
    with args.result.open('x') as f:
        json.dump(report,f,ensure_ascii=False,indent=2)
        f.write('\n')

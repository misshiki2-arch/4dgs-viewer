"""Independent offline checks for a Phase 3.5 evaluation and its ordinary save."""
import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image
# Pixel checksum retained from the full-scene reader for archived banded captures.

NODE = '/home/demo/.nvm/versions/node/v20.20.1/bin/node'


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class Mismatch(Exception):
    def __init__(self, field, expected, actual):
        self.detail = dict(field=field, expected=expected, actual=actual)
        super().__init__(field)


def check(field, expected, actual):
    if isinstance(expected, dict) and isinstance(actual, dict):
        check(field+'.keys', sorted(expected), sorted(actual))
        for key, value in expected.items():
            check(field+'.'+key, value, actual[key])
    elif isinstance(expected, list) and isinstance(actual, list):
        check(field+'.length', len(expected), len(actual))
        for i, value in enumerate(expected):
            check(f'{field}[{i}]', value, actual[i])
    elif expected != actual or isinstance(expected, bool) != isinstance(actual, bool):
        raise Mismatch(field, expected, actual)


def reference(authority, name):
    item = authority[name]
    path = Path(item['path'])
    check(name+'.size', item['size'], path.stat().st_size)
    check(name+'.sha256', item['sha256'], sha(path))
    return path


def png(path, size):
    with Image.open(path) as im:
        check('PNG', ['PNG', 'RGBA', size, False], [im.format, im.mode, list(im.size), bool(im.info.get('icc_profile') or im.info.get('gamma'))])
        return np.asarray(im).copy()


def numeric_sequence(row, fields):
    times = [row.get(k) for k in fields]
    check('monotonic '+','.join(fields), True, all(type(x) in (int, float) and math.isfinite(x) for x in times) and times == sorted(times))


def digest_binding(binding):
    # JSON numeric spelling follows the browser, including signed zero and exponents.
    code = """const {createHash}=require('node:crypto'),fs=require('node:fs');
      const sort=x=>Array.isArray(x)?x.map(sort):x&&typeof x==='object'?
        Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])])):x;
      const hash=x=>createHash('sha256').update(JSON.stringify(sort(x))).digest('hex');
      const b=JSON.parse(fs.readFileSync(0));console.log(JSON.stringify([hash(b.camera),hash(b)]));"""
    child = subprocess.run([NODE, '-e', code], input=json.dumps(binding).encode(), cwd=Path(__file__).parent,
                           capture_output=True, check=True)
    return json.loads(child.stdout)


def distribution(values):
    if not values:
        return dict(n=0, p95=None, maximum=None)
    ordered = sorted(values)
    return dict(n=len(values), p95=ordered[math.ceil(.95*len(values))-1], maximum=ordered[-1])


def validate(bundle, original, work, run, session, cpu, trace):
    authority = read(bundle/'candidate-identity.json')
    candidate_path = reference(authority, 'candidate')
    candidate = read(candidate_path)
    check('manifest', candidate['manifestSha256'], sha(reference(authority, 'manifest')))
    kind = 'cpu-transport' if cpu else 'webgpu'
    stem = f'{work}-run{run}-phase35'
    naming = {'work':work, 'run':run}
    spec = candidate['series'][work]
    check('run', True, 1 <= run <= spec['runs'])
    series_path=original/(stem+'-series.json')
    if series_path.is_file():
        partial=read(series_path)
        trace['observedIssues']=partial.get('issues')
        trace['observedRows']=len(partial.get('rows',[]))
        if partial.get('rows'):
            trace['request']=partial['rows'][-1].get('requestIdentity')
    required=sorted(stem+'-'+x for x in ('series.json','expected.json','record.json','native.png'))
    found=sorted(p.name for p in original.iterdir())
    if required!=found:raise Mismatch('members',required,found)
    series, pre, pair = [read(original/(stem+'-'+x+'.json')) for x in ('series','expected','record')]
    image_path = original/(stem+'-native.png')
    check('schemas', ['phase35-evaluation-v1','phase35-pre-submit-v1','phase35-banded-save-v1'],
          [x['schema'] for x in (series,pre,pair)])
    for record in (series,pre,pair):
        check('naming', naming, record['naming'])
    for record in (series,pre):
        check('candidate', authority['candidate']['sha256'], record['candidateSha256'])
    env = series['environment'] or {}
    check('series.executionKind', kind, env.get('kind'))
    check('expected.executionKind', kind, pre['executionKind'])
    check('pair.executionKind', kind, pair['executionKind'])
    check('accepted', [False,False], [series['accepted'],pair['accepted']])
    if not cpu:
        declaration = read(session)
        for k,v in [('executionKind',kind),('candidateSha256',authority['candidate']['sha256']),('naming',naming),
                    ('userAgent',env['agent'])]:
            check('external-session.'+k,v,declaration.get(k))
        for k in ('machine','driver','power','userAgent','authorizationReference'):
            check('external-session.'+k,True,isinstance(declaration.get(k),str) and bool(declaration[k].strip()))
        check('device feature facts',True,isinstance(env.get('features'),list) and isinstance(env.get('limits'),dict))
        check('external-session.features',sorted(env['features']),sorted(declaration['features']))
    frame = pair['frame']
    check('frame', ['phase35-banded-frame-v1','confirmed'],[frame['schema'],frame['status']])
    rows, requests = series['rows'], pre['requests']
    check('row count',len(rows),len(requests))
    check('bounded requests',True,0<len(rows)<=spec['limit'])
    numeric_sequence(series,['readyAt','beginAt','endAt','endedAt'])
    matching = None
    displayed, timed = [], []
    last_gen = -1
    cpu_ref = read(reference(authority,'cpuOrigin'))['binding'] if cpu else None
    for row, requested in zip(rows,requests):
        trace.update(stage='requested / GPU gate',request=requested['requestIdentity'])
        gen = row['generation']
        check('pre-submit identity',[requested['generation'],requested['requestIdentity']],[gen,row['requestIdentity']])
        check('generation increasing',True,gen>last_gen)
        last_gen=gen
        b=requested['binding']
        check('asset',cpu_ref['provenance']['asset'] if cpu else candidate['asset'],b['provenance']['asset'])
        check('profile','adopted-b-continuous',b['profile'])
        if not cpu:
            defaults=candidate['q0']['quality']['baseConfig']
            check('configured evaluation quality',dict(base=defaults,interaction=defaults,playback=defaults,interactionEnabled=True,playbackEnabled=True),b['quality']['configured'])
            for k in defaults:
                check('effective quality.'+k,defaults[k],b['quality']['effectiveConfig'][k])
            for k in ('output','presentation','selection'):
                check('run condition.'+k,candidate['q0'][k],b[k])
            for k in ('timeDuration','scalingModifier','sigmaScale','useSH','useRot4d','useNativeRot4d','forceSh3d'):
                check('run config.'+k,candidate['q0']['config'][k],b['config'][k])
            check('time divisor',1,b['time']['divisor'])
        check('sample finite',True,type(row['sample']) in (int,float) and math.isfinite(row['sample']))
        check('admission in window',True,series['beginAt']<=row['admitted']<=series['endAt'])
        if 'gate' not in row:
            check('missing gate disposition',True,bool(row.get('error')))
            continue
        g=row['gate']
        numeric_sequence(row,['sample','admitted','encodeStart','computeSubmit','computeDone','publishSubmitted','presentComplete','settled'])
        check('terminal owner',[env['scene'],env['deviceId'],gen,b['epoch']],[g['scene'],g['device'],g['generation'],g['epoch']])
        check('gate/front decision',g['ok'],g['frontOk'])
        if not g['ok']:
            continue
        size=b['output']
        check('front',[gen,g['time'],size['width'],size['height']],[g['frontGeneration'],g['frontTime'],g['width'],g['height']])
        check('presented time',float(np.float32(b['time']['effective'])),g['time'])
        check('coverage',[b['selection']['candidateCount'],g['K'],min(g['V'],b['selection']['visibleLimit']),g['R'],g['R'],math.ceil(size['width']/80),0],
              [g['K'],g['coveredK'],g['A'],g['emitted'],g['coveredR'],g['bands'],g['error']])
        check('counts within capacity',True,0<=g['A']<=g['V']<=g['K'] and 0<=g['R']<=g['A']*115*g['bands'])
        displayed.append(row)
        if gen==frame['generation']:
            matching=(row,requested)
        if row['timed']:
            check('explicit timing session',True,series['timestampRequested'] and env['timestampAvailable'] and work=='phase35-q0' and run in (2,3))
            ticks=list(map(int,row['timestampNs']))
            check('timestamp count',2+2*g['bands'],len(ticks))
            check('timestamp ordering',True,ticks==sorted(ticks))
            timed.append(dict(generation=gen,globalDepthNs=ticks[1]-ticks[0],bandComposeNs=sum(ticks[i+1]-ticks[i] for i in range(2,len(ticks),2))))
    check('capture from recorded gate',True,matching is not None)
    row, req = matching
    trace.update(stage='ordinary save',request=req['requestIdentity'])
    b=req['binding'];g=row['gate']
    check('request before GPU',b,frame['request']['binding'])
    check('requestIdentity',req['requestIdentity'],frame['request']['requestIdentity'])
    check('binding digests',digest_binding(b),[frame['request']['cameraIdentity'],frame['request']['inputIdentity']])
    check('captured generation / owner',[g['generation'],g['scene'],g['device'],g['epoch'],False,g['time']],
          [pair['capturedGeneration'],frame['scene'],frame['deviceId'],frame['epoch'],b['preview'],frame['presentedTime']])
    texture=f"phase35-front/{g['scene']}/{g['device']}/{g['generation']}"
    check('texture',[texture,texture],[frame['textureIdentity'],pair['capturedTextureIdentity']])
    check('native',b['output'],frame['native'])
    check('presentation',{'width':1280,'height':720,'filter':'nearest'},frame['presentation'])
    check('request presentation',frame['presentation'],b['presentation'])
    for fk,gk in [('K','K'),('V','V'),('A','A'),('R','R'),('coveredCandidates','coveredK'),('coveredReferences','coveredR'),('emittedReferences','emitted'),('completedBands','bands')]:
        check('frame.'+fk,g[gk],frame[fk])
    check('source rows',{'first':0,'stride':b['selection']['stride'],'physicalIdentity':'not-provided'},frame['sourceRowMapping'])
    good_saves=[s for s in series['saves'] if s.get('generation')==g['generation'] and 'completeAt' in s]
    check('same generation save',1,len(good_saves)); saved=good_saves[0]
    check('save naming',naming,saved['naming'])
    numeric_sequence(saved,['start','copyAt','completeAt'])
    check('save after confirmed',True,row['confirmed']<=saved['start']<=saved['completeAt']<=series['endAt'])
    trace.update(stage='independent PNG decode')
    size=[g['width'],g['height']];pixels=png(image_path,size);rgb=pixels[:,:,:3];alpha=pixels[:,:,3]
    check('PNG identity',[image_path.name,image_path.stat().st_size,sha(image_path),'image/png'],
          [pair['png'][k] for k in ('fileName','sizeBytes','sha256','mimeType')])
    check('opaque alpha',True,bool((alpha==255).all()))
    check('decoded pixels',[fnv(rgb.tobytes()),fnv(alpha.tobytes()),int(alpha.size),True,*size],
          [pair['pixels'][k] for k in ('rgbHash','alphaHash','alphaOpaquePixelCount','decodeCompleted','width','height')])
    check('alpha normalization',['alpha-only',True,True,pair['pixels']['rgbHash']],
          [pair['normalization'][k] for k in ('normalizedChannel','rgbInvariant','alphaOnlyChanged')]+[pair['normalization']['sourceRgb']['rgbHash']])
    trace.update(stage='independent image / conditions')
    image_result=None
    if cpu or work=='phase35-q0':
        ref=cpu_ref if cpu else candidate['q0']
        for field in ('profile','sourceCamera','camera','time','config','selection','output','presentation'):
            check('comparison.'+field,ref[field],b[field])
        quality=dict(b['quality']);configured=quality.pop('configured')
        wanted=dict(ref['quality']);wanted.pop('configured',None)
        check('comparison.quality',wanted,quality)
        if cpu:check('comparison.configured',cpu_ref['quality']['configured'],configured)
        else:
            check('comparison.configured',dict(base=wanted['baseConfig'],interaction=wanted['baseConfig'],playback=wanted['baseConfig'],interactionEnabled=True,playbackEnabled=True),configured)
        ref_path=reference(authority,'cpuOracle' if cpu else 'oldPng')
        other=png(ref_path,size)[:,:,:3]
        diff=np.abs(rgb.astype(np.int16)-other.astype(np.int16))
        delta=int(diff.max())
        black=np.all(other==0,axis=2)
        check('reference background exact',0,int(np.count_nonzero(np.any(rgb[black]!=0,axis=-1))))
        allowed=0 if cpu else 1
        if delta>allowed:raise Mismatch('max RGB difference limit',allowed,delta)
        image_result=dict(reference=str(ref_path),maxRgbDifference=delta,backgroundPixels=int(black.sum()))
    trace.update(stage='series qualification')
    check('series issues',[],series['issues'])
    if work=='phase35-q0' and not cpu:
        check('single Q0 request',1,len(rows))
        if run in (2,3):check('explicit ON attempt',True,series['timestampRequested'])
        if series['timestampRequested'] and run in (2,3) and env['timestampAvailable']:check('ON timestamp record',1,len(timed))
    usage=None
    if work in ('phase35-use','phase35-near'):
        events=series['events']
        toggles=[e['at'] for e in events if e['type']=='play-toggle']
        check('play and stop',2,len(toggles));start,stop=toggles
        check('play duration >=10s',True,stop-start>=10000)
        for action in ('orbit-start','orbit-end','zoom'):
            check('during playback '+action,True,any(e['type']==action and start<=e['at']<=stop for e in events))
        last_seek=[e for e in events if e['type']=='time-commit' and e['at']>=stop][-1]
        target=cpu_ref['time']['selected'] if cpu else 16.6 if work=='phase35-near' else 18.89
        check('seek target',[target,target],[last_seek['value'],b['time']['selected']])
        if work=='phase35-near':
            first=requests[0]['binding']
            check('near time',16.6,first['time']['selected'])
            for k in ('position','target','up'):
                check('near pose f32 '+k,np.asarray(candidate['near'][k],dtype='float32').tolist(),np.asarray(first['sourceCamera'][k],dtype='float32').tolist())
        during=[r for r in displayed if start<=r['presentComplete']<=stop]
        clocks=[start]+[r['presentComplete'] for r in during]+[stop]
        stops=[r for r in displayed if r['reason']=='stop' and r.get('confirmed',0)>=stop]
        check('stop confirmation',True,bool(stops))
        played={r['gate']['frontTime'] for r in during}
        check('playback time progresses',True,len(played)>1)
        seeks=[r for r in displayed if r['reason']=='input-end' and r.get('confirmed',0)>=last_seek['at'] and r['gate']['frontTime']==g['frontTime']]
        check('seek confirmation',True,bool(seeks))
        usage=dict(actualPresentations=len(during),playMs=stop-start,firstGapMs=clocks[1]-start,lastGapMs=stop-clocks[-2],
          gaps=distribution([b-a for a,b in zip(clocks[1:-2],clocks[2:-1])]),longestIncludingEdgesMs=max(b-a for a,b in zip(clocks,clocks[1:])),
          inputAge=distribution([r['presentComplete']-r['sample'] for r in during]),stopMs=stops[0]['confirmed']-stop,seekMs=seeks[0]['confirmed']-last_seek['at'])
    if work=='phase35-overlap':
        refused=[s for s in series['saves'] if 'failureAt' in s and 'copyAt' in s]
        check('old save rejected while next frame advances',True,any(s['copyAt']<=r['presentComplete']<=s['failureAt'] and r['generation']!=s['generation'] for s in refused for r in displayed))
    return dict(status='cpu-control-verified' if cpu else 'collected-requires-review',kind=kind,accepted=False,performanceEligible=False,
                image=image_result,usage=usage,requestCount=len(rows),gatePresentations=len(displayed),gpuIntervals=timed,missingGpuReason=env['timestampMissing'],
                sampleToPresentMs=[r['presentComplete']-r['sample'] for r in displayed],saveMs=saved['completeAt']-saved['start'])


def main():
    p=argparse.ArgumentParser()
    for name in ('bundle','original','work','run','result'):p.add_argument(name)
    p.add_argument('--session',type=Path);p.add_argument('--cpu',action='store_true');a=p.parse_args()
    trace={'stage':'originals and candidate','request':None}
    try:
        result=validate(Path(a.bundle),Path(a.original),a.work,int(a.run),a.session,a.cpu,trace)
    except Exception as err:
        result=dict(status='incomplete-requires-review',accepted=False,performanceEligible=False,**trace,
                    mismatch=err.detail if isinstance(err,Mismatch) else dict(error=type(err).__name__,message=str(err)))
    with Path(a.result).open('x') as f:json.dump(result,f,indent=2,ensure_ascii=False);f.write('\n')
    print(json.dumps(result,ensure_ascii=False))
    return 2 if result['status']=='incomplete-requires-review' else 0


def fnv(data):
    value=2166136261
    for byte in data: value=((value^byte)*16777619)&0xffffffff
    return format(value,'08x')

if __name__=='__main__':raise SystemExit(main())

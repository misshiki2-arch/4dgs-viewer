"""Independent CPU evidence reader: no JS, browser, GPU or rendering import."""
import copy, hashlib, io, json, sys
from pathlib import Path
from PIL import Image

# Keep the archived probe reader independent of the old JS source set.
def require(ok, reason):
    if not ok: raise ValueError(reason)

def unique(pairs):
    d={}
    for k,v in pairs:
        require(k not in d,'duplicate-key'); d[k]=v
    return d

def read_json(path):
    require(path.stat().st_size <= 2*1024*1024,'json-bound')
    return json.loads(path.read_text(encoding='utf-8'),object_pairs_hook=unique)

def pixels(data,stride,fmt,w,h):
    require(fmt in ('rgba8unorm','bgra8unorm') and stride>=w*4 and stride%256==0 and len(data)==stride*h,'raw-layout')
    b=bytearray().join(data[y*stride:y*stride+w*4] for y in range(h))
    if fmt=='bgra8unorm': b[0::4],b[2::4]=b[2::4],b[0::4]
    return bytes(b)

def terminal(t, request, n):
    p, o = t['executionPlan'], t['observations']
    assert type(n) is int and n >= 0 and t['requiredReferenceCount'] == n
    assert t['classification'] == ('zero-reference' if n == 0 else 'nonzero-reference')
    assert t['capacity']['tileReferenceCapacityReady'] is True
    assert all(p[k] == n for k in ('requiredReferenceCount','scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount'))
    assert p['capacityOverflowDetected'] is False and p['overflowReferenceCount']==0 and p['executionCompletionContract']['executionCompletionReady'] is True
    assert o['requestIdentity'] == request and o['outputPassSubmitted'] is True and o['outputTextureWriteCompleted'] is True
    assert all(o[k] == n for k in ('compositedReferenceCount','sortedReferenceCount','sourceReferenceCount'))
    assert all(o[k] == 0 for k in ('overflowCount','sortOrderViolationCount','droppedReferenceCount','overflowReferenceCount','overflowTileCount','unsortedFallbackTileCount'))

def zero(seed, r):
    assert r['caseName'] == 'Z' and r['receipt']['classification'] == 'zero-reference' and r['receipt']['requiredReferenceCount'] == 0
    terminal(r['terminal'], r['requestIdentity'], 0)
    receipt=r['receipt'];p=receipt['productionIdentity'];g=p['productionGeneration']
    assert receipt['terminalVerified'] is True and receipt['presentation'] == dict(queueCompleted=True,validationError=False)
    assert g == seed['receipt']['productionIdentity']['productionGeneration']+1 == p['presentedGeneration']
    assert seed['receipt']['classification']=='nonzero-reference'
    assert all(seed[k]==r[k] for k in ('contextId','deviceId')) and all(seed[k]!=r[k] for k in ('outputId','requestIdentity'))
    assert all(f['generation']==g and f['compositingRequestIdentity']==r['requestIdentity'] for f in (p['productionFrameIdentity'],p['presentedFrameIdentity']))
    assert r['capture']==dict(generation=g,requestIdentity=r['requestIdentity'],checkedBeforeAndAfter=True)
    z=r['zeroEvidence'];assert z['requestIdentity']==r['requestIdentity'] and z['generation']==g
    assert z['pngStatus']=='success' and z['pngFresh'] is True and z['pngSize']>0 and z['pngDecoded'] is True
    assert (z['pngWidth'],z['pngHeight'])==(1280,720) and z['rgbNonzeroPixelCount']==z['alphaZeroPixelCount']==0 and z['alphaOpaquePixelCount']==1280*720

def rejection(e):
    assert e['schema']=='normal-probe-rejection-evidence-v1'
    kind=e['caseName'];request=e['requestIdentity'];s=e['seed'];c=e['cache'];a=e['adoption'];v=e['save'];cause=e['cause']
    assert request and request!=s['requestIdentity'] and e['deviceId']==s['deviceId']
    assert a['requestIdentity']==request and a['adopted'] is False
    assert v['requestIdentity']==request and v['attempted'] is True and v['outcome']=='refused' and v['published'] is False
    assert v['reason']==('device-lost' if kind=='L' else 'request-not-current')
    assert c['requestIdentity']==request and c['deviceId']==e['deviceId']
    assert c['before']['valid'] is True and c['before']['deviceMatches'] is True
    assert c['before']['requestIdentity']==s['requestIdentity'] and c['before']['generation']==s['generation']
    assert cause['requestIdentity']==request
    if kind=='L':
        assert c['after']['present'] is False and c['after']['valid'] is False
        assert c['capture']['status']=='unavailable' and c['capture']['reason']=='last-valid-webgpu-tile-compositor-output-unavailable'
        assert e['loss']==dict(requestIdentity=request,destroyReturned=True,observed=True,reason='destroyed')
        assert e['stage']=='device-loss' and cause['origin']=='device-lost-promise' and cause['reason']=='destroyed'
    else:
        assert c['after']['valid'] is True and c['after']['deviceMatches'] is True
        assert c['after']['requestIdentity']==s['requestIdentity'] and c['after']['generation']==s['generation']
        assert c['capture']['status']=='success' and c['capture']['requestIdentity']==s['requestIdentity']
        assert c['capture']['generation']==s['generation'] and c['capture']['fresh'] is True
        if kind=='C':
            assert e['stage']=='terminal-check' and cause['origin']=='terminal-validator' and cause['reason']=='terminal-completion'
            assert e['allocation']==dict(recordCount=3,tileCount=3600,referenceCapacity=10800)
            p=e['plan'];assert p['capacityOverflowDetected'] is True and p['requiredReferenceCount']==3*3600 and p['requiredPaddedReferenceCapacity']==4*3600
            assert p['executionCompletionContract']['terminalObserverCompleted'] is True and p['executionCompletionContract']['staticPlanShapeMatches'] is True
        else:
            assert kind=='E' and e['stage']=='presentation';terminal(e['terminal'],request,e['terminal']['requiredReferenceCount'])
            a=cause['action'];assert a['operation']=='destroy-candidate-texture' and a['returned'] is True and a['sameOutput'] is True
            assert a['requestIdentity']==request and a['generation']==s['generation']+1==cause['generation']
            assert a['outputTextureIdentity']==cause['outputTextureIdentity'] and cause['kind']=='gpu-validation'
            assert cause['origin'] in ('validation-scope','candidate-view','candidate-bind')
            label=a['label'];assert label.startswith('normal-probe-candidate-') and label.rsplit('-',1)[1].isdigit()
            first=next(line.strip() for line in cause['message'].splitlines() if line.strip())
            assert first in (f'[Texture "{label}"] is destroyed.', f'Destroyed texture [Texture "{label}"] used in a submit.')

def passes(fn,*args):
    try:fn(*args);return True
    except (AssertionError,KeyError,TypeError,AttributeError):return False

def read_case(directory):
    v=read_json(directory/'case.json');assert v['executionKind']=='cpu-transport' and v['accepted'] is False
    names={'case.json'};decoded={}
    for key in ('seed','result'):
        if not v.get(key):continue
        item=v[key];members={};assert set(item['members'])=={'output','present','png'}
        for name,ref in item['members'].items():
            filename=f'{key}-{name}.'+('png' if name=='png' else 'bin');assert ref['name']==filename
            p=directory/filename;assert p.is_file() and not p.is_symlink() and 0<p.stat().st_size<=8*1024*1024
            b=p.read_bytes();assert len(b)==ref['size'] and hashlib.sha256(b).hexdigest()==ref['sha256'];members[name]=b;names.add(filename)
        r=item['record'];f=r['format'];assert (f['width'],f['height'])==(1280,720) and f['orientation']=='top-left'
        raw=pixels(members['output'],f['outputStride'],'rgba8unorm',1280,720)
        present=pixels(members['present'],f['presentStride'],f['presentFormat'],1280,720)
        im=Image.open(io.BytesIO(members['png']));assert im.format=='PNG' and im.size==(1280,720)
        png=im.convert('RGBA').tobytes();opaque=bytearray(raw);opaque[3::4]=bytes([255])*(1280*720)
        assert raw==present and bytes(opaque)==png
        if key=='seed':assert any(raw[i] for i in range(len(raw)) if i%4!=3)
        else:assert not any(raw) and png==bytes([0,0,0,255])*(1280*720)
        decoded[key]=raw
    assert names=={p.name for p in directory.iterdir()}
    return v,decoded

def verify(root):
    checks=[];z,zpixels=read_case(root/'positive/Z');assert passes(zero,z['seed']['record'],z['result']['record'])
    nz,npixels=read_case(root/'negative/Z-nonzero-terminal');assert zpixels==npixels
    assert not passes(zero,nz['seed']['record'],nz['result']['record']) and nz['status']=='unexpected-failure'
    checks.extend(['Z-positive-decoded','Z-identical-black-nonzero-rejected'])
    for m in read_json(root/'negative/Z-mutations.json')['cases']:
        r=copy.deepcopy(z['result']['record']);d=r
        for k in m['path'][:-1]:d=d[k]
        if m.get('delete'):del d[m['path'][-1]]
        else:d[m['path'][-1]]=m['value']
        assert not passes(zero,z['seed']['record'],r) and m['judgment']['status']=='unexpected-failure';checks.append('Z-'+m['name'])
    for kind in ('C','E','L'):
        c,_=read_case(root/('positive/'+kind));assert passes(rejection,c['evidence']) and c['status']=='expected-rejection-verified';checks.append(kind+'-positive')
        for m in read_json(root/f'negative/{kind}-mutations.json')['cases']:
            assert not passes(rejection,m['evidence']) and m['judgment']['status']!='expected-rejection-verified';checks.append(kind+'-'+m['name'])
    for name in ('other-exception','other-resource','unknown-native-cause','native-secondary-only'):
        c,_=read_case(root/('negative/E-'+name));assert not passes(rejection,c['evidence']) and c['status']!='expected-rejection-verified';checks.append('E-'+name)
    c,_=read_case(root/'positive/E-scoped');assert passes(rejection,c['evidence']) and c['evidence']['cause']['origin']=='validation-scope';checks.append('E-scoped-positive')
    return dict(status='pass',checks=checks,count=len(checks),executionKind='cpu-transport',decodedPixelsIndependent=True,accepted=False)

if __name__=='__main__':
    result=verify(Path(sys.argv[1]));output=Path(sys.argv[2])
    with output.open('x',encoding='utf-8') as f:json.dump(result,f,indent=2);f.write('\n')
    print(json.dumps(result))

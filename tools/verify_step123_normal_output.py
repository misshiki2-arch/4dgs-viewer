"""Independent saved-file reader. No JS/GPU consumer import or execution."""
import argparse, hashlib, io, json
from pathlib import Path
from PIL import Image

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

def keys(d, expected): require(isinstance(d,dict) and set(d)==set(expected.split()),'schema-fields')
def pixels(data,stride,fmt,w,h):
    require(fmt in ('rgba8unorm','bgra8unorm') and stride>=w*4 and stride%256==0 and len(data)==stride*h,'raw-layout')
    b=bytearray().join(data[y*stride:y*stride+w*4] for y in range(h))
    if fmt=='bgra8unorm': b[0::4],b[2::4]=b[2::4],b[0::4]
    return bytes(b)

def verify(directory, expected):
    manifest=read_json(directory/'manifest.json');keys(manifest,'schema binding records accepted')
    require(manifest['schema']=='normal-output-comparison-v1' and manifest['accepted'] is False,'schema')
    require(manifest['binding']==expected['binding'],'binding')
    keys(expected['binding'],'executionKind candidate source')
    sources=expected['binding']['source'];root=Path(__file__).resolve().parents[1]/'demo/js'
    require(set(sources)=={p.name for p in root.glob('*.js')},'source-members')
    for name,item in sources.items():
        keys(item,'size sha256');p=root/name
        require(p.stat().st_size==item['size'] and hashlib.sha256(p.read_bytes()).hexdigest()==item['sha256'],'source-identity')
    require(manifest['binding']['executionKind'] in ('cpu-transport','webgpu'),'execution-kind')
    require(len(manifest['records'])==2,'record-count');decoded=[];seen=set();identities=[];seeds=[]
    def read_record(entry,case,kind):
        keys(entry,'record members');r=entry['record']
        keys(r,'schema caseName contextId deviceId outputId requestIdentity semantic receipt terminal format capture accepted')
        require(r['schema']=='normal-output-record-v1' and r['caseName']==kind and r['accepted'] is False,'record')
        require(r['semantic']==expected['semantic'],'semantic')
        f=r['format'];keys(f,'width height outputStride presentStride presentFormat orientation pngAlpha')
        require((f['width'],f['height'])==(1280,720) and f['orientation']=='top-left' and f['pngAlpha']=='opaque','format')
        receipt=r['receipt'];require(receipt['schema']=='normal-output-probe-receipt-v1' and receipt['status']=='presented' and
            receipt['terminalVerified'] is True and receipt['pixelObservation']==('observed' if kind=='O' else 'unobserved') and
            receipt['presentation']=={'queueCompleted':True,'validationError':False},'normal-terminal')
        require(receipt['persistenceObservation']=='unobserved' and receipt['requiredReferenceCount']>0 and receipt['classification']=='nonzero-reference','receipt-fields')
        request=expected['semantic']['prepared']['request']
        require(r['requestIdentity']==request['requestIdentity']+':probe:'+case,'request')
        for k in ('contextId','deviceId','outputId'):require(type(r[k]) is int and r[k]>0,'owner-identity')
        p=receipt['productionIdentity'];g=p['productionGeneration']
        require(type(g) is int and g>0 and p['presentedGeneration']==g,'generation')
        cap=r['capture'];keys(cap,'generation requestIdentity checkedBeforeAndAfter')
        require(cap=={'generation':g,'requestIdentity':r['requestIdentity'],'checkedBeforeAndAfter':True},'capture')
        for frame in (p['productionFrameIdentity'],p['presentedFrameIdentity']):
            require(frame['generation']==g and frame['compositingRequestIdentity']==r['requestIdentity'],'endpoint')
            require(frame['cameraIdentity']==request['cameraIdentity'] and frame['cameraRevision']==request['binding']['revision'] and frame['controlsGeneration']==request['binding']['controlsGeneration'],'camera')
            require(frame['compositingMode']=='NEW-ON' and frame['compositingMathVersion']=='cuda-aligned-composite-v1','math')
        t=r['terminal'];n=t['requiredReferenceCount'];plan=t['executionPlan']
        require(n>0 and t['classification']=='nonzero-reference' and t['capacity']['tileReferenceCapacityReady'] is True,'terminal')
        require(all(plan[k]==n for k in ('requiredReferenceCount','scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount')) and
            plan['capacityOverflowDetected'] is False and plan['executionCompletionContract']['executionCompletionReady'] is True,'terminal-counts')
        require(set(entry['members'])==({'output','present','png'} if kind!='O' else {'output','present','png','inlineOutput','inlinePresent'}),'member-fields')
        members={}
        for name,item in entry['members'].items():
            keys(item,'name size sha256');fn=item['name'];require(fn==f'{case}-{name}.'+('png' if name=='png' else 'bin') and fn not in seen,'member-name')
            seen.add(fn);path=directory/fn;require(path.is_file() and not path.is_symlink() and 0<path.stat().st_size<=8*1024*1024,'member-file');data=path.read_bytes()
            require(0<len(data)<=8*1024*1024 and len(data)==item['size'] and hashlib.sha256(data).hexdigest()==item['sha256'],'member-identity')
            members[name]=data
        raw=pixels(members['output'],f['outputStride'],'rgba8unorm',1280,720)
        present=pixels(members['present'],f['presentStride'],f['presentFormat'],1280,720)
        im=Image.open(io.BytesIO(members['png']));require(im.format=='PNG' and im.size==(1280,720),'png');png=im.convert('RGBA').tobytes()
        opaque=bytearray(raw);opaque[3::4]=bytes([255])*(1280*720)
        require(raw==present,'output-present-difference');require(bytes(opaque)==png,'png-difference')
        if kind=='O':
            require(raw==pixels(members['inlineOutput'],f['outputStride'],'rgba8unorm',1280,720),'inline-output-difference')
            require(present==pixels(members['inlinePresent'],f['presentStride'],f['presentFormat'],1280,720),'inline-present-difference')
        require(any(raw[i] for i in range(len(raw)) if i%4!=3),'nonblack-seed-or-input')
        return ((r['contextId'],r['deviceId'],r['outputId'],r['requestIdentity'],g),(raw,present,png))
    for entry,case in zip(manifest['records'],('N','O')):
        keys(entry,'record members seed')
        seed_id,seed_pixels=read_record(entry['seed'],case+'-seed','seed')
        ident,pix=read_record({k:entry[k] for k in ('record','members')},case,case)
        require(seed_id[:2]==ident[:2] and seed_id[2]!=ident[2] and seed_id[3]!=ident[3] and seed_id[4]+1==ident[4],'seed-owner')
        identities.append(ident);decoded.append(pix);seeds.append(seed_pixels)
    a,b=identities;require(a[:2]==b[:2] and all(a[i]!=b[i] for i in (2,3,4)),'self-or-other-owner-comparison')
    require(seeds[0]==seeds[1],'seed-difference');require(decoded[0]==decoded[1],'N-O-pixel-difference')
    require(set(p.name for p in directory.iterdir())==seen|{'manifest.json'},'unexpected-members')
    return {'status':'pass','executionKind':expected['binding']['executionKind'],'rawEqual':True,'firstPresentationEqual':True,
            'decodedPngEqual':True,'inlineObservationEqual':True,'accepted':False}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('directory',type=Path);p.add_argument('expected',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    result=verify(a.directory,read_json(a.expected))
    with a.output.open('x',encoding='utf-8') as f:json.dump(result,f,indent=2);f.write('\n')
    print(json.dumps(result))

"""Offline full-frame reader/comparison. No rendering or automatic acceptance."""
import argparse
import math
from pathlib import Path

import numpy as np
from PIL import Image
from adopted_range_contract import require, keys, read_json, file_id, canonical
from compare_adopted_range_capture import metrics, save_visuals

COMPARISON = dict(width=1280, height=720, orientation='top-down',
    encoding='decoded-rgb8-no-gamma-no-resize', maxAbsoluteError=1, pixelsOver1=0,
    regions=dict(object=[430,190,890,480], overlap=[475,270,815,410], lower=[550,380,735,475]))

def integer(v, minimum=0):
    require(type(v) is int and minimum <= v <= 0xffffffff, 'integer')
    return v

def allocation(a, n):
    keys(a, 'schema recordCount chunkCapacity chunkCount peakResidentRecords width height texels textureBytes coverageWords limits')
    require(a['schema']=='full-scene-plan-v1' and a['recordCount']==n and 0<n<2**24, 'allocation-N')
    limits=a['limits']
    keys(limits, 'maxStorageBufferBindingSize maxBufferSize maxComputeWorkgroupsPerDimension maxTextureDimension2D maxStorageBuffersPerShaderStage maxStorageTexturesPerShaderStage maxSampledTexturesPerShaderStage')
    for v in limits.values(): integer(v,1)
    require(limits['maxStorageBuffersPerShaderStage']>=8, 'allocation-bindings')
    cap=min(limits['maxStorageBufferBindingSize'],limits['maxBufferSize'])
    q=min(cap//256,64*limits['maxComputeWorkgroupsPerDimension'])
    require(q>0, 'allocation-empty')
    w=min(limits['maxTextureDimension2D'],2**math.ceil(math.log2(math.ceil(math.sqrt(3*n)))))
    h=(3*n+w-1)//w; peak=min(n,q); words=(n+31)//32
    require(math.ceil(words/64)<=limits['maxComputeWorkgroupsPerDimension'],'coverage-dispatch-limit')
    require(h<=limits['maxTextureDimension2D'] and max(128*peak,48*peak+1024,4*(words+4))<=cap,'allocation-limit')
    want=dict(recordCount=n,chunkCapacity=q,chunkCount=(n+q-1)//q,peakResidentRecords=peak,
        width=w,height=h,texels=3*n,textureBytes=w*h*16,coverageWords=words)
    require(all(type(a[k]) is int and a[k]==v for k,v in want.items()),'allocation-plan')

def validate_record(envelope, expected):
    keys(expected, 'schema executionKind sourceDelivery fixed comparison')
    require(expected['schema']=='full-frame-expected-v1' and expected['executionKind'] in ('webgpu','cpu-transport'), 'expected-schema')
    require(expected['comparison']==COMPARISON, 'comparison-contract')
    sources=expected['sourceDelivery']; require(type(sources) is dict and len(sources)>0,'source-members')
    root=Path(__file__).resolve().parents[1]/'demo/js'
    require(set(sources)=={'/js/'+p.name for p in root.glob('*.js')},'source-members')
    for name,item in sources.items():
        require(name.startswith('/js/') and '/' not in name[4:] and name.endswith('.js'),'source-name')
        keys(item,'size sha256'); integer(item['size'],1)
        require(type(item['sha256']) is str and len(item['sha256'])==64 and all(c in '0123456789abcdef' for c in item['sha256']),'source-hash')
        require(file_id(root/name[4:])==item,'source-identity')
    keys(envelope,'schema executionKind sourceDelivery record accepted')
    require(envelope['schema']=='full-frame-saved-envelope-v1' and envelope['accepted'] is False and
        envelope['executionKind']==expected['executionKind'] and envelope['sourceDelivery']==sources,'source-delivery-binding')
    record=envelope['record']; keys(record,'schema snapshot capture imageAgreementVerified accepted')
    require(record['schema']=='adopted-full-saved-frame-v1' and record['accepted'] is False and record['imageAgreementVerified'] is False,'record-schema')
    s=record['snapshot'];keys(s,'schema status fullReceipt compositingPolicy productionIdentity')
    require(s['schema']=='adopted-full-capture-snapshot-v1' and s['status']=='ready','snapshot')
    r=s['fullReceipt'];f=expected['fixed'];keys(f,'asset selection frame rows config projection')
    n=integer(f['rows'],1);require(f['selection']['start']==0 and f['selection']['count']==n,'full-selection')
    if expected['executionKind']=='webgpu':
        require(n==3248901 and f['frame']==['train',2588,'images/000118_v16.png',16.6],'adopted-full-scope')
    require(r['schema']=='adopted-full-normal-receipt-v1' and r['profile']=='adopted-b-fixed-full' and
        r['status']=='presented' and r['terminalVerified'] is True and r['fullPopulationEvaluated'] is True and
        r['sceneFullyResident'] is False and r['assetCoverage']=='all-indexed-members','receipt')
    for k in ('asset','selection','frame','config','projection'):require(r[k]==f[k], 'fixed:'+k)
    allocation(r['allocation'],n);require(r['peakResidentRecords']==r['allocation']['peakResidentRecords'],'peak')
    require(r['fullCoverage']==dict(evaluatedRecords=n,duplicateRows=0,missingRows=0,outOfRangeRows=0,verified=True),'coverage')
    p=r['executionPlan']; count=integer(p['requiredReferenceCount']); padded=integer(p['requiredPaddedReferenceCapacity']);capacity=integer(p['referenceCapacity'],1)
    require(p['recordCount']==n and p['statusCode']==1 and p['capacityOverflowDetected'] is False and count<=padded<=capacity and
        p['executionCompletionContract']['executionCompletionReady'] is True and
        p['executionCompletionContract']['terminalObserverCompleted'] is True,'terminal')
    require(all(p[k]==count for k in ('scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount')) and
        r['hostChunkCount']==math.ceil(min(n,capacity)/64),'terminal-counts')
    require(all(r['ordering'][k]==0 for k in ('sortOrderViolationCount','droppedReferenceCount','overflowReferenceCount',
        'overflowTileCount','unsortedFallbackTileCount')) and r['ordering']['sortedReferenceCount']==count and
        r['ordering']['sourceReferenceCount']==count and r['summary']['compositedReferenceCount']==count and r['summary']['overflowCount']==0,'ordering')
    require(r['presentation']['queueCompleted'] is True and r['presentation']['validationError'] is False,'presentation')
    identity=r['productionIdentity'];g=integer(identity['productionGeneration'],1)
    require(identity['presentedGeneration']==g and s['productionIdentity']==identity,'generation')
    policy=r['compositingPolicy'];require(s['compositingPolicy']==policy and policy['executed'] is True and
        policy['purpose']=='normal' and policy['appliedMode']=='NEW-ON' and policy['profile']==r['profile'] and
        policy['requestIdentity']==r['requestIdentity'] and policy['scopeIdentity']==r['scopeIdentity'],'policy')
    c=record['capture'];require(c['status']=='success' and c['captureFreshnessKnown'] is True and
        c['capturedOutputGeneration']==c['presentedOutputGeneration']==g and c['outputTextureIdentity']==r['outputTextureIdentity'],'capture-generation')
    require(c['capturedFrameIdentity']==identity['productionFrameIdentity'] and c['presentedFrameIdentity']==identity['presentedFrameIdentity'],'capture-endpoint')
    # The requested state precedes generation assignment; compare its actual
    # fixed request fields, not a fabricated post-production frame object.
    request_keys=('compositingMathVersion','compositingMode','compositingRequestIdentity','compositingPurpose',
        'compositingScopeIdentity','datasetCameraLabel','datasetFrameNumber','datasetTime','referenceCameraLabel','outputWidth','outputHeight')
    require(all(c['requestedStateIdentity'].get(k)==identity['productionFrameIdentity'][k] for k in request_keys),'capture-request')
    for frame in (identity['productionFrameIdentity'],identity['presentedFrameIdentity']):
        require(frame['generation']==g and frame['compositingRequestIdentity']==r['requestIdentity'] and
            frame['compositingScopeIdentity']==r['scopeIdentity'] and frame['compositingPurpose']=='normal' and
            frame['compositingMode']=='NEW-ON' and frame['compositingMathVersion']=='cuda-aligned-composite-v1','frame-policy')
        require([frame['datasetFrameNumber'],frame['datasetCameraLabel'],frame['datasetTime'],frame['referenceCameraLabel'],
            frame['outputWidth'],frame['outputHeight']]==[f['frame'][1],f['frame'][2],f['frame'][3],f['frame'][2],1280,720],'frame-input')
    o=c['orientationEvidence'];require(o['savedPngOrientation']=='production-texture-top-left-y-down' and
        o['captureVerticalFlipApplied'] is False and o['presentationVerticalFlipApplied'] is False and o['orientationMismatchClassification']=='none','orientation')
    return c

def decode(path, mode):
    require(0<path.stat().st_size<=16*1024**2 and not path.is_symlink(),'png-file')
    with Image.open(path) as im:
        require(im.format=='PNG' and im.size==(1280,720) and im.mode==mode and not im.info.get('icc_profile') and not im.info.get('gamma'),'png-format')
        return np.asarray(im).copy()

def fnv(data):
    value=2166136261
    for byte in data: value=((value^byte)*16777619)&0xffffffff
    return format(value,'08x')

def verify(directory, expected):
    directory=Path(directory); paths=[directory/'record.json',directory/'capture.png']; before=[file_id(p) for p in paths]
    c=validate_record(read_json(paths[0]),expected);blob=c['captureBlobIdentity']
    require(dict(size=blob['sizeBytes'],sha256=blob['sha256'])==before[1] and blob['mimeType']=='image/png','png-identity')
    image=decode(paths[1],'RGBA'); require(bool((image[:,:,3]==255).all()),'png-alpha')
    rgb=image[:,:,:3];pixel=c['encodedPngPixelEvidence'];a=c['alphaNormalizationEvidence']
    require(pixel['decodeCompleted'] is True and (pixel['width'],pixel['height'])==(1280,720) and
        pixel['rgbHash']==fnv(rgb.tobytes()) and pixel['alphaHash']==fnv(image[:,:,3].tobytes()),'png-pixels')
    require(a['rgbInvariant'] is True and a['alphaOnlyChanged'] is True and a['normalizedChannel']=='alpha-only' and
        a['preNormalizationPixelEvidence']['rgbHash']==pixel['rgbHash'] and
        a['postNormalizationBlobIdentity']==blob and a['preNormalizationSourceIdentity']['outputTextureIdentity']==c['outputTextureIdentity'],'normalization')
    require(before==[file_id(p) for p in paths],'capture-changed')
    return dict(status='saved-frame-verified',executionKind=expected['executionKind'],members=before,accepted=False),rgb

def compare_images(actual, reference):
    require(actual.shape==reference.shape==(720,1280,3) and actual.dtype==reference.dtype==np.uint8,'comparison-shape')
    whole=metrics(actual,reference);regions={}
    for name,(x0,y0,x1,y1) in COMPARISON['regions'].items():regions[name]=metrics(actual[y0:y1,x0:x1],reference[y0:y1,x0:x1])
    mask=np.ones((720,1280),dtype=bool);x0,y0,x1,y1=COMPARISON['regions']['object'];mask[y0:y1,x0:x1]=False
    regions['background']=metrics(actual[mask].reshape(1,-1,3),reference[mask].reshape(1,-1,3))
    return dict(status='candidate-within-1LSB' if whole['maxAbsError']<=1 and whole['pixelsOver1LSB']==0 else 'inconclusive',
        whole=whole,regions=regions,accepted=False,visualReviewRequired=True,rawEquivalenceClaimed=False)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for key in ('directory','expected','output'):p.add_argument('--'+key,required=True)
    p.add_argument('--reference',help='Optional bundle; independently pinned member map required.')
    p.add_argument('--reference-identity',help='External {index, members}; includes references/04/runtime.json and render.png/npy.')
    p.add_argument('--visuals',help='Optional exclusive directory for native-scale side-by-side and signed/absolute differences.')
    args=p.parse_args();expected_path=Path(args.expected);expected_id=file_id(expected_path);expected=read_json(expected_path)
    result,actual=verify(args.directory,expected)
    require(bool(args.reference)==bool(args.reference_identity),'reference-arguments')
    require(not args.visuals or args.reference,'visuals-require-reference')
    if args.reference:
        binding=read_json(Path(args.reference_identity));keys(binding,'index members');base=Path(args.reference)
        require(binding['index']==expected['fixed']['asset']['index']==file_id(base/'index.json'),'reference-index')
        index=read_json(base/'index.json');members=binding['members']
        require({'references/04/runtime.json','references/04/render.png','references/04/render.npy'}<=set(members),'reference-members')
        for name,item in members.items():
            require('..' not in Path(name).parts and not Path(name).is_absolute(),'reference-name')
            require(file_id(base/name)==item,'reference-identity')
        # Index schema is owned by the existing producer. All selected identities
        # must appear in its member map, not merely in caller-supplied bytes.
        require(index['schema']=='adopted-bundle-index-v1' and all(index['members'].get(k)==v for k,v in members.items()),'indexed-reference')
        runtime=read_json(base/'references/04/runtime.json');frame=runtime['camera']['frame'];f=expected['fixed']['frame']
        require([frame['split'],frame['index'],frame['file_path'],frame['effective_time']]==f,'reference-frame')
        reference=decode(base/'references/04/render.png','RGB')
        raw=np.load(base/'references/04/render.npy',allow_pickle=False)
        require(raw.shape==(3,720,1280) and raw.dtype==np.float32 and bool(np.isfinite(raw).all()) and
            np.array_equal((np.clip(raw,0,1).transpose(1,2,0)*255).astype(np.uint8),reference),'reference-encoding')
        result['comparison']=compare_images(actual,reference)
        result['referenceBinding']=binding
        if args.visuals:
            result['visuals']=save_visuals(args.visuals,actual,reference,
                [dict(region=k,bounds=b) for k,b in COMPARISON['regions'].items()])
        require(file_id(base/'index.json')==binding['index'] and all(file_id(base/k)==v for k,v in members.items()),'reference-changed')
    require(expected_id==file_id(expected_path),'expected-changed')
    result['expectedIdentity']=expected_id
    with Path(args.output).open('xb') as stream:stream.write(canonical(result)+b'\n')
    require(read_json(Path(args.output))==result,'result-readback')
    print(result['status'])

if __name__=='__main__':main()

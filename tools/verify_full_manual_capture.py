"""Independent CPU intake of ordinary full-manual JSON/PNG; no renderer imports.

Expected request is recorded before dispatch. Source/delivery is an external
preparation measurement, never inferred from the browser's saved record.
"""
import argparse
import math
import re
import subprocess
import sys
from pathlib import Path
import numpy as np
from adopted_range_contract import require, keys, read_json, file_id, canonical, safe_path
from verify_full_scene_capture import allocation, decode, fnv, integer

PROFILE = 'adopted-b-manual-full'
ROOT = Path(__file__).resolve().parents[1]
PURPOSES = ('freepose', 'initialcamera-time0', 'initialcamera-time33', 'initialcamera-time16_6')

def names(n):
    keys(n, 'work run purpose')
    require(type(n['work']) is str and re.fullmatch('[a-z][a-z0-9-]{0,99}', n['work']) and
            type(n['run']) is int and n['run'] > 0 and n['purpose'] in PURPOSES, 'names')
    base = f"{n['work']}-run{n['run']}-{n['purpose']}"
    return dict(record=base+'-record.json', png=base+'-canvas.png', failure=base+'-failure.json')

def sources(expected):
    keys(expected, 'schema executionKind request expectedGeneration naming sourceDelivery deliveryDirectory'+
         (' comparisonReference' if expected.get('schema')=='full-manual-independent-expected-v2' else ''))
    require(expected['schema'] in ('full-manual-independent-expected-v1','full-manual-independent-expected-v2') and
            expected['executionKind'] in ('webgpu','cpu-transport'), 'expected-schema')
    m = expected['sourceDelivery']
    wanted = {'/js/'+p.name for p in (ROOT/'demo/js').glob('*.js')} | {'/4dgs_gpu_viewer.html'}
    require(type(m) is dict and set(m)==wanted, 'source-members')
    delivery = expected['deliveryDirectory']
    if expected['executionKind']=='webgpu':
        require(type(delivery) is str, 'delivery-required')
        delivery = safe_path(delivery)
    else:
        require(delivery is None, 'cpu-delivery')
    for name, value in m.items():
        keys(value, 'size sha256')
        require(file_id(ROOT/'demo'/name.lstrip('/'))==value, 'source-identity')
        if delivery: require(file_id(delivery/name.lstrip('/'))==value, 'delivery-identity')
    names(expected['naming'])

def frame_fields(q):
    b = q['binding'];p=b['provenance'];t=b['time']
    return dict(frameIdentitySchema='adopted-full-manual-frame-v1',manualInputIdentity=q['inputIdentity'],
        cameraIdentity=q['cameraIdentity'],selectedTime=t['selected'],effectiveTime=t['effective'],
        inputGeneration=b['inputGeneration'],cameraRevision=b['revision'],controlsGeneration=b['controlsGeneration'],
        compositingMathVersion='cuda-aligned-composite-v1',compositingMode='NEW-ON',compositingPurpose='manual-full',
        compositingScopeIdentity=p['scopeIdentity'],compositingRequestIdentity=q['requestIdentity'],outputWidth=1280,outputHeight=720)

def request_contract(q, purpose, kind):
    keys(q, 'schema requestIdentity cameraIdentity inputIdentity binding')
    require(q['schema']=='adopted-full-manual-request-v1' and type(q['requestIdentity']) is str and
        0<len(q['requestIdentity'])<=512, 'request-schema')
    for k in ('inputIdentity','cameraIdentity'): require(re.fullmatch('[a-f0-9]{64}',q[k]) is not None,'request-digest')
    b=q['binding']; keys(b,'schema profile inputMode revision controlsGeneration inputGeneration provenance camera time config')
    require(b['schema'] in ('adopted-full-manual-input-v1','adopted-full-manual-input-v2') and b['profile']==PROFILE and b['inputMode']=='manual-full','input-schema')
    integer(b['revision'],1);integer(b['controlsGeneration']);integer(b['inputGeneration'])
    t=b['time'];keys(t,'selected effective coordinate divisor')
    require(type(t['selected']) in (int,float) and math.isfinite(t['selected']) and 0<=t['selected']<=33 and
        t['effective']==float(np.float32(t['selected'])) and t['coordinate']=='dataset' and t['divisor']==1,'time-contract')
    require(b['config']['timestamp']==t['selected'] and b['camera']['up']==[0,0,1],'input-time-up')
    p=b['provenance'];keys(p,'schema scopeIdentity profile loadGeneration asset selection initialReference initial')
    require(p['schema']=='adopted-full-manual-initial-v1' and p['profile']==PROFILE and
        p['selection']['start']==0 and type(p['selection']['count']) is int and p['selection']['count']>0,'provenance')
    if kind=='webgpu':require(p['selection']['count']==3248901 and p['initialReference']['frame']==
        ['train',2588,'images/000118_v16.png',16.6],'adopted-full-scope')
    if b['schema']=='adopted-full-manual-input-v2':
        camera=b['camera']
        require(camera['gpuInputSource'] in ('verified-adopted-runtime','interactive-threejs-canonical-basis'),'camera-origin')
        for field,n in [('position',3),('target',3),('forward',3),('up',3),('projectionValues',44)]:
            require(type(camera[field]) is list and len(camera[field])==n and
                all(type(x) in (int,float) and math.isfinite(x) for x in camera[field]),'camera-values')
        o=camera['screenSpaceCamera']['screenSpaceTransformOverride']
        require(o['mode']=='cuda-aligned' and o['pixelXSign']==1 and o['viewMatrixSource']==camera['gpuInputSource'], 'camera-origin-input')
        require(camera['projectionValues']==pack_projection(o['viewMatrix'],o['intrinsics']),'camera-packed-input')
    elif purpose!='freepose':
        # Historical input-v1 retains its original meaning and strict predicate.
        require(t['selected']==dict(zip(PURPOSES[1:],(0,33,16.6)))[purpose],'purpose-time')
        # Geometry is independent of target distance: +Z initial image plane.
        for field in ('position','forward','up'):
            require(b['camera'][field]==p['initialReference']['camera'][field],'purpose-initial-camera')
    return b

def pack_projection(rows, intrinsics):
    """Independent fixed 44-float layout, no JS/product-helper execution."""
    require(type(rows) is list and len(rows)==4 and all(type(row) is list and len(row)==4 for row in rows),'reference-matrix')
    values=[1,1280,720,0,1,1,1,0,intrinsics['fx'],intrinsics['fy'],intrinsics['cx']-.5,intrinsics['cy']-.5]
    values += [x for row in rows for x in row]+[int(i==j) for i in range(4) for j in range(4)]
    require(all(type(x) in (float,int) and math.isfinite(x) for x in values),'reference-finite')
    out=np.asarray(values,dtype=np.float32)
    require(bool(np.isfinite(out).all()),'reference-float32')
    return out.astype(float).tolist()

def comparison_eligibility(expected):
    """Called after saved-pair binding; ineligibility never rewrites that result.

    Reference paths/identities are external preparation inputs. Even when all
    recorded fields agree, a label alone cannot establish CUDA compatibility.
    """
    if expected['naming']['purpose']=='freepose':return dict(status='not-applicable',reason='freepose')
    if expected['request']['binding']['schema']=='adopted-full-manual-input-v1':
        return dict(status='not-evaluated',reason='historical-input-v1')
    try:
        spec=expected.get('comparisonReference');keys(spec,'directory index runtime focusPath focusIdentity')
        directory=safe_path(spec['directory']);require(file_id(directory/'index.json')==spec['index'],'reference-index')
        index=read_json(directory/'index.json');require(index['schema']=='adopted-bundle-index-v1','reference-index-schema')
        require(re.fullmatch(r'references/(01|04|07)/runtime.json',spec['runtime']) is not None,'reference-member')
        def member(name):
            path=directory/name;require(file_id(path)==index['members'][name],'reference-member-identity');return read_json(path)
        runtime=member(spec['runtime']);population=member('population.json');c=runtime['camera']['values']
        focus_path=safe_path(spec['focusPath']);require(file_id(focus_path)==spec['focusIdentity'],'focus-identity')
        focus=read_json(focus_path)['initial'];b=expected['request']['binding'];p=b['provenance'];a=b['camera'];t=b['time']
        require(p['asset']['index']==spec['index'] and p['asset']['spl4']==population['identity'] and
            p['selection']['start']==0 and p['selection']['count']==population['rows']==runtime['native']['population_rows'] and
            population['active_sh']==[0,0] and population['physical_sh']==16,'reference-population')
        wanted=dict(zip(PURPOSES[1:],(0,33,16.6)))[expected['naming']['purpose']]
        require(t['selected']==wanted==runtime['frame'][3]==c['timestamp'] and
            runtime['camera']['time_divisor']==1 and runtime['camera']['time_duration']==33,'comparison-time')
        require(c['width']==1280 and c['height']==720 and c['fx']==c['fy'] and c['fx']>0 and
            c['cx']==640 and c['cy']==360 and runtime['camera']['matrix_layout']=='row-major storage of transposed transforms','reference-camera')
        cfg=b['config']
        for k,val in dict(timestamp=wanted,timeDuration=33,scalingModifier=1,sigmaScale=1,prefilterVar=0,
            renderScale=1,stride=1,useSH=True,useRot4d=True,useNativeRot4d=True,useNativeMarginal=True,forceSh3d=False).items():
            require(cfg[k]==val,'comparison-config:'+k)
        native=runtime['native'];require(native['call_count']==1 and
            all(native['scalars'][k]==val for k,val in {'10':1,'17':720,'18':1280,'20':0,'21':0,'23':wanted,'24':33}.items()),'reference-native')
        rows=[list(x) for x in zip(*c['world_view_transform'])]
        f=np.asarray(rows[2][:3],dtype=float);require(np.linalg.norm(f)>0,'reference-forward');f=f/np.linalg.norm(f)
        position=np.asarray(c['camera_center'],dtype=float);target=position+focus['focus']['median']*f
        require(a['up']==[0,0,1] and focus['up']==[0,0,1],'comparison-axis')
        # Existing applied-position/direction geometry budget, not a GPU epsilon.
        require(np.all(np.abs(np.asarray(a['position'])-position)<=1e-10*np.maximum(1,np.abs(position))) and
            np.all(np.abs(np.asarray(a['target'])-target)<=1e-10*np.maximum(1,np.abs(target))) and
            float(np.dot(a['forward'],f))>1-1e-10 and
            a['fov']==2*math.atan(720/(2*c['fy']))*180/math.pi and a['aspect']==1280/720 and a['zoom']==1,'comparison-camera')
        require(a['projectionValues']==pack_projection(rows,c),'comparison-projection')
        return dict(status='eligible',reference=spec['runtime'],referenceIdentity=index['members'][spec['runtime']],
            imageAgreementVerified=False,executionKind=expected['executionKind'])
    except (ValueError,KeyError,TypeError,AttributeError,OSError,OverflowError) as error:
        return dict(status='ineligible',reason=str(error)[:240],imageAgreementVerified=False)

def validate_record(e, expected):
    version=e.get('schema')
    # v1 keeps its original strict contract. v2 separates optional timing from
    # image validity; neither can substitute for required image evidence.
    keys(e, 'schema executionKind naming record accepted'+
         (' observation' if version!='adopted-full-manual-pair-v2' or 'observation' in e else ''))
    require(version in ('adopted-full-manual-pair-v1','adopted-full-manual-pair-v2') and e['accepted'] is False and
        e['executionKind']==expected['executionKind'] and e['naming']==expected['naming'],'envelope')
    if version=='adopted-full-manual-pair-v1':
        o=e['observation'];keys(o,'schema durationMs')
        require(o['schema']=='manual-capture-host-v1' and (o['durationMs'] is None or
            type(o['durationMs']) in (int,float) and math.isfinite(o['durationMs']) and o['durationMs']>=0),'capture-observation')
    record=e['record'];keys(record,'schema request snapshot capture imageAgreementVerified accepted')
    require(record['schema']=='adopted-full-manual-saved-v1' and record['request']==expected['request'] and
        record['accepted'] is False and record['imageAgreementVerified'] is False,'record-request')
    q=expected['request'];b=request_contract(q,e['naming']['purpose'],e['executionKind']);prov=b['provenance']
    s=record['snapshot'];keys(s,'schema status fullReceipt compositingPolicy productionIdentity')
    require(s['schema']=='adopted-full-manual-snapshot-v1' and s['status']=='ready','snapshot')
    r=s['fullReceipt'];n=prov['selection']['count']
    require(r['schema']=='adopted-full-manual-receipt-v1' and r['profile']==PROFILE and r['request']==q and
        r['requestIdentity']==q['requestIdentity'] and r['scopeIdentity']==prov['scopeIdentity'] and
        r['status']=='presented' and r['terminalVerified'] is True and r['fullPopulationEvaluated'] is True and
        r['sceneFullyResident'] is False and r['assetCoverage']=='all-indexed-members' and 'frame' not in r,'receipt')
    for k,v in dict(asset=prov['asset'],selection=prov['selection'],config=b['config'],projection=b['camera']['projectionValues']).items():
        require(r[k]==v,'request:'+k)
    allocation(r['allocation'],n);require(r['peakResidentRecords']==r['allocation']['peakResidentRecords'],'peak')
    require(r['fullCoverage']==dict(evaluatedRecords=n,duplicateRows=0,missingRows=0,outOfRangeRows=0,verified=True),'coverage')
    p=r['executionPlan'];count=integer(p['requiredReferenceCount']);padded=integer(p['requiredPaddedReferenceCapacity']);cap=integer(p['referenceCapacity'],1)
    require(p['recordCount']==n and p['statusCode']==1 and p['capacityOverflowDetected'] is False and count<=padded<=cap and
        p['executionCompletionContract']['executionCompletionReady'] is True and
        p['executionCompletionContract']['terminalObserverCompleted'] is True,'terminal')
    require(all(p[k]==count for k in ('scatteredReferenceCount','sortedReferenceCount','compositedReferenceCount')) and
        r['hostChunkCount']==math.ceil(min(n,cap)/64),'terminal-counts')
    require(all(r['ordering'][k]==0 for k in ('sortOrderViolationCount','droppedReferenceCount','overflowReferenceCount',
        'overflowTileCount','unsortedFallbackTileCount')) and r['ordering']['sortedReferenceCount']==count and
        r['ordering']['sourceReferenceCount']==count and r['summary']['compositedReferenceCount']==count and r['summary']['overflowCount']==0,'ordering')
    require(r['presentation']['queueCompleted'] is True and r['presentation']['validationError'] is False,'presentation')
    policy=r['compositingPolicy'];require(s['compositingPolicy']==policy and policy['schema']=='adopted-full-manual-policy-v1' and
        policy['profile']==PROFILE and policy['purpose']=='manual-full' and policy['appliedMode']=='NEW-ON' and
        policy['executed'] is True and policy['requestIdentity']==q['requestIdentity'] and policy['scopeIdentity']==prov['scopeIdentity'],'policy')
    identity=r['productionIdentity'];g=integer(expected['expectedGeneration'],1)
    require(identity['productionGeneration']==identity['presentedGeneration']==g and s['productionIdentity']==identity,'generation')
    fields=frame_fields(q)
    for f in (identity['productionFrameIdentity'],identity['presentedFrameIdentity']):
        keys(f,' '.join(fields)+' generation frameHash cameraMode')
        require(f['generation']==g and f['cameraMode']=='manual-full' and
            all(f[k]==v for k,v in fields.items()),'frame-identity')
        require(f['frameHash'] is None or type(f['frameHash']) is str,'frame-hash')
    c=record['capture'];require(c['status']=='success' and c['captureFreshnessKnown'] is True and
        c['capturedOutputGeneration']==c['presentedOutputGeneration']==g and c['outputTextureIdentity']==r['outputTextureIdentity'],'capture-generation')
    require(c['capturedFrameIdentity']==identity['productionFrameIdentity'] and
        c['presentedFrameIdentity']==identity['presentedFrameIdentity'],'capture-endpoint')
    require(all(c['requestedStateIdentity'].get(k)==v for k,v in fields.items()),'capture-request')
    ori=c['orientationEvidence'];require(ori['savedPngOrientation']=='production-texture-top-left-y-down' and
        ori['captureVerticalFlipApplied'] is False and ori['presentationVerticalFlipApplied'] is False and
        ori['orientationMismatchClassification']=='none','orientation')
    return c

def timing_result(envelope, expected):
    """Non-authoritative observations are checked against already-verified images.

    The expectation is external/pre-dispatch. No request is inferred from timing.
    A failure here is evidence loss, not an image or GPU success/failure signal.
    """
    def number(v):
        require(type(v) in (float,int) and math.isfinite(v) and v>=0,'timing-number')
        return v
    def span(o):
        require(o['clockDomain']=='page-performance-now' and o['observationFailure'] is None,'clock-failure')
        a=number(o['startedAtMs']);b=number(o['endedAtMs']);d=number(o['durationMs'])
        require(b>=a and d==b-a,'clock-order-duration')
        return a,b
    def checked(fn):
        try:return dict(status='valid',**fn())
        except (ValueError,KeyError,TypeError,AttributeError,OverflowError) as e:
            return dict(status='invalid',reason=str(e)[:240])
    o=envelope.get('observation')
    if envelope['schema']=='adopted-full-manual-pair-v1' or o is None:
        return dict(status='missing',reason='full-manual-timing-not-recorded')
    q=expected['request'];r=envelope['record']['snapshot']['fullReceipt'];c=envelope['record']['capture']
    def binding():
        keys(o,'schema requestIdentity inputIdentity loadGeneration productionGeneration presentedGeneration captureGeneration outputTextureIdentity initialization render capture')
        integer(o['loadGeneration'])
        for k in ('productionGeneration','presentedGeneration','captureGeneration'):integer(o[k],1)
        require(o['schema']=='full-manual-observations-v1' and o['requestIdentity']==q['requestIdentity'] and
            o['inputIdentity']==q['inputIdentity'] and o['loadGeneration']==q['binding']['provenance']['loadGeneration'] and
            o['productionGeneration']==o['presentedGeneration']==o['captureGeneration']==expected['expectedGeneration'] and
            o['productionGeneration']==r['productionIdentity']['productionGeneration'] and
            o['captureGeneration']==c['capturedOutputGeneration'] and o['outputTextureIdentity']==c['outputTextureIdentity'],'timing-binding')
        return {}
    bound=checked(binding)
    if bound['status']!='valid':return bound
    def initialization():
        i=o['initialization'];keys(i,'schema loadGeneration clockDomain startedAtMs endedAtMs durationMs observationFailure focus')
        integer(i['loadGeneration'])
        require(i['schema']=='full-manual-initialization-v1' and i['loadGeneration']==o['loadGeneration'],'initialization-binding')
        a,b=span(i);f=i['focus'];keys(f,'schema clockDomain startedAtMs endedAtMs durationMs observationFailure evaluatedRows depthCapacityBytes retainedRowCount yields elapsedMs')
        require(f['schema']=='full-focus-host-v2','focus-schema');fa,fb=span(f)
        n=q['binding']['provenance']['selection']['count']
        require(f['evaluatedRows']==n and f['depthCapacityBytes']==n*8 and f['retainedRowCount']==1 and
            f['elapsedMs']==f['durationMs'] and a<=fa<=fb<=b,'focus-bounds')
        integer(f['yields']);require(b<=number(o['render']['marks']['committedAtMs']),'initialization-order')
        return dict(initializationMs=i['durationMs'],focusMs=f['durationMs'])
    def render():
        v=o['render'];keys(v,'schema clockDomain status operationSequence requestIdentity inputIdentity marks spans allocation productionGeneration observationFailure renderFailure')
        require(v['schema']=='adopted-full-manual-latency-v1' and v['clockDomain']=='page-performance-now' and
            v['status']=='complete' and v['observationFailure'] is None and v['renderFailure'] is None,'render-observation')
        integer(v['operationSequence'],1)
        integer(v['productionGeneration'],1)
        require(v['requestIdentity']==q['requestIdentity'] and v['inputIdentity']==q['inputIdentity'] and
            v['productionGeneration']==expected['expectedGeneration'] and v['allocation']==r['allocation'],'render-binding')
        m=v['marks'];order='committedAtMs requestIssuedAtMs frameStartedAtMs nativeEnteredAtMs terminalAtMs presentedAtMs settledAtMs'.split()
        keys(m,'inputEndAtMs '+' '.join(order));times=[number(m[k]) for k in order]
        require(times==sorted(times),'render-clock-order')
        if m['inputEndAtMs'] is not None:require(number(m['inputEndAtMs'])<=m['committedAtMs'],'input-end-order')
        require(m['terminalAtMs']==r['terminalAtMs'] and m['presentedAtMs']==r['presentedAtMs'],'receipt-clock')
        names='allChunksHost globalLayoutHost globalCompositeAndPresentationHost'.split();keys(v['spans'],' '.join(names))
        previous=m['nativeEnteredAtMs'];durations={}
        for k in names:
            part=v['spans'][k];keys(part,'startMs endMs');a=number(part['startMs']);b=number(part['endMs'])
            require(previous<=a<=b<=m['settledAtMs'],'render-span-order');previous=b;durations[k]=b-a
        return dict(commitToPresentedMs=m['presentedAtMs']-m['committedAtMs'],
            commitToSettledMs=m['settledAtMs']-m['committedAtMs'],
            commitToStartMs=m['frameStartedAtMs']-m['committedAtMs'],hostSpansMs=durations)
    def capture():
        v=o['capture'];keys(v,'schema clockDomain startedAtMs endedAtMs durationMs observationFailure')
        require(v['schema']=='manual-capture-host-v2','capture-schema');a,b=span(v)
        require(a>=number(o['render']['marks']['settledAtMs']),'capture-order')
        return dict(captureMs=v['durationMs'])
    sections={k:checked(fn) for k,fn in [('initialization',initialization),('render',render),('capture',capture)]}
    return dict(status='valid' if all(v['status']=='valid' for v in sections.values()) else 'invalid',
        clockDomain='page-performance-now',gpuTimeMeasured=False,sections=sections)

def verify(directory, expected):
    sources(expected);directory=Path(directory);ns=names(expected['naming'])
    require(set(p.name for p in directory.iterdir())=={ns['record'],ns['png']},'incomplete-or-extra-members')
    paths=[directory/ns['record'],directory/ns['png']];before=[file_id(p) for p in paths]
    envelope=read_json(paths[0]);c=validate_record(envelope,expected);blob=c['captureBlobIdentity']
    require(dict(size=blob['sizeBytes'],sha256=blob['sha256'])==before[1] and blob['mimeType']=='image/png','png-identity')
    image=decode(paths[1],'RGBA');require(bool((image[:,:,3]==255).all()),'png-alpha')
    rgb=image[:,:,:3];pixel=c['encodedPngPixelEvidence'];a=c['alphaNormalizationEvidence']
    require(pixel['decodeCompleted'] is True and (pixel['width'],pixel['height'])==(1280,720) and
        pixel['rgbHash']==fnv(rgb.tobytes()) and pixel['alphaHash']==fnv(image[:,:,3].tobytes()),'png-pixels')
    require(a['rgbInvariant'] is True and a['alphaOnlyChanged'] is True and a['normalizedChannel']=='alpha-only' and
        a['preNormalizationPixelEvidence']['rgbHash']==pixel['rgbHash'] and a['postNormalizationBlobIdentity']==blob and
        a['preNormalizationSourceIdentity']['outputTextureIdentity']==c['outputTextureIdentity'],'normalization')
    require(before==[file_id(p) for p in paths],'original-changed');sources(expected)
    return dict(status='saved-pair-verified',executionKind=expected['executionKind'],accepted=False,
        originalMembers=dict(zip((ns['record'],ns['png']),before)),sourceDelivery=expected['sourceDelivery'],
        sourceEvidence='external-preparation-measurement-not-browser-code-attestation',imageAgreementVerified=False,
        timing=timing_result(envelope,expected),cudaComparison=comparison_eligibility(expected))

def save(path, value):
    with Path(path).open('xb') as f:f.write(canonical(value)+b'\n')
    require(read_json(Path(path))==value,'result-readback')

def collect(source, target, expected_path):
    source=safe_path(source);target=safe_path(target);expected_path=safe_path(expected_path)
    expected=read_json(expected_path);eid=file_id(expected_path);sources(expected);ns=names(expected['naming'])
    require(not target.exists() and source.is_dir(),'exclusive-target')
    prefix=f"{expected['naming']['work']}-run{expected['naming']['run']}-"
    found=sorted(p for p in source.iterdir() if p.name.startswith(prefix) and ':Zone.Identifier' not in p.name)
    require(len(found)<=12,'bounded-members')
    target.mkdir();original=target/'original';original.mkdir();before={}
    for p in found:
        require(p.is_file() and not p.is_symlink() and 0<p.stat().st_size<=32*1024**2,'bounded-original')
        before[p.name]=file_id(p)
        with (original/p.name).open('xb') as f:f.write(p.read_bytes())
        require(file_id(original/p.name)==before[p.name],'copy-identity')
    with (target/'reader.log').open('xb') as log:
        rc=subprocess.run([sys.executable,'-B',str(Path(__file__).resolve()),'readback','--directory',str(original),
            '--expected',str(expected_path),'--output',str(target/'independent.json')],stdout=log,stderr=subprocess.STDOUT).returncode
    require(file_id(expected_path)==eid and all(file_id(source/n)==file_id(original/n)==v for n,v in before.items()),'inputs-changed')
    result=dict(status='saved-pair-verified' if rc==0 else 'incomplete-requires-review',accepted=False,
        executionKind=expected['executionKind'],expectedIdentity=eid,originalMembers=before,
        independentExitCode=rc,independent=file_id(target/'independent.json'),originalsUnchanged=True)
    save(target/'receipt.json',result);return result

def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('operation',choices=['collect','readback'])
    ap.add_argument('--directory',required=True);ap.add_argument('--expected',required=True)
    ap.add_argument('--input-directory');ap.add_argument('--output');args=ap.parse_args()
    if args.operation=='collect':result=collect(args.input_directory,args.directory,args.expected)
    else:
        expected_path=safe_path(args.expected);eid=file_id(expected_path)
        try:
            result=verify(safe_path(args.directory),read_json(expected_path));require(eid==file_id(expected_path),'expected-changed')
        except (ValueError,KeyError,TypeError,OSError) as error:
            result=dict(status='incomplete-requires-review',accepted=False,reason=str(error)[:512],errorType=type(error).__name__)
        result['expectedIdentity']=eid;save(safe_path(args.output),result)
    print(result['status']);raise SystemExit(0 if result['status']=='saved-pair-verified' else 2)
if __name__=='__main__':main()

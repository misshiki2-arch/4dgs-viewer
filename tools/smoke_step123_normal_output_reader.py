"""CPU-only negative matrix against the independent saved-file reader."""
import copy, hashlib, io, json, shutil, sys, tempfile
from pathlib import Path
from PIL import Image
from verify_step123_normal_output import verify,read_json,pixels
source=Path(sys.argv[1]);expected=read_json(Path(sys.argv[2]));output=Path(sys.argv[3]);results=[]
assert verify(source,expected)['status']=='pass'
# Padding, BGRA and row order exercise a non-symmetric independent expectation.
b=bytearray(512);b[:8]=bytes([3,2,1,0,6,5,4,255]);b[256:264]=bytes([9,8,7,128,12,11,10,1])
assert pixels(b,256,'bgra8unorm',2,2)==bytes([1,2,3,0,4,5,6,255,7,8,9,128,10,11,12,1])
results.append({'case':'independent-padding-channel-top-left','status':'pass'})

def change_file(d,m,key,data):
    member=m['records'][1]['members'][key];(d/member['name']).write_bytes(data)
    member.update(size=len(data),sha256=hashlib.sha256(data).hexdigest())

def mutate(case,d,m):
    o=m['records'][1]['record'];n=m['records'][0]['record']
    if case=='self-output':o['outputId']=n['outputId']
    elif case=='request':o['requestIdentity']=n['requestIdentity']
    elif case=='camera':o['receipt']['productionIdentity']['presentedFrameIdentity']['cameraIdentity']='different-camera'
    elif case=='settings':o['semantic']['mode']='NEW-OFF'
    elif case=='owner':o['deviceId']+=1
    elif case=='generation':o['capture']['generation']+=1
    elif case=='unknown':o['unexpected']=True
    elif case=='missing':del o['terminal']
    elif case=='execution-kind':m['binding']['executionKind']='webgpu'
    elif case=='source':m['binding']['source']={}
    elif case=='member-binding':m['records'][1]['members']['output']['name']='N-output.bin'
    elif case=='duplicate-json':(d/'manifest.json').write_text('{"schema":1,"schema":2}');return False
    elif case in ('output-pixel','present-pixel','png-pixel','inline-pixel','coherent-O-difference'):
        keys={'output-pixel':['output'],'present-pixel':['present'],'png-pixel':['png'],
              'inline-pixel':['inlineOutput'],'coherent-O-difference':['output','present','png','inlineOutput','inlinePresent']}[case]
        for key in keys:
            b=(d/m['records'][1]['members'][key]['name']).read_bytes()
            if key=='png':
                im=Image.open(io.BytesIO(b)).convert('RGBA');raw=bytearray(im.tobytes());raw[0]^=1
                im=Image.frombytes('RGBA',im.size,bytes(raw));out=io.BytesIO();im.save(out,format='PNG');data=out.getvalue()
            else:data=bytearray(b);data[0]^=1
            change_file(d,m,key,data)
    return True
cases=['self-output','request','camera','settings','owner','generation','unknown','missing','execution-kind','source','member-binding',
       'duplicate-json','output-pixel','present-pixel','png-pixel','inline-pixel','coherent-O-difference']
for case in cases:
    with tempfile.TemporaryDirectory(prefix='cpu-reader-',dir=output.parent) as td:
        d=Path(td)/'pair';shutil.copytree(source,d);m=read_json(d/'manifest.json')
        if mutate(case,d,m):(d/'manifest.json').write_text(json.dumps(m))
        try:verify(d,expected)
        except (ValueError,KeyError,TypeError) as error:results.append({'case':case,'status':'rejected','reason':str(error)})
        else:raise AssertionError('accepted '+case)
with output.open('x') as f:json.dump({'status':'pass','cases':results,'gpuExecuted':False},f,indent=2);f.write('\n')
print('PASS:',len(results),'reader cases')

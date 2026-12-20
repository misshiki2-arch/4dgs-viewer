"""Offline checks of the independent reader and the real admitted SPL4 source."""
import hashlib, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from phase35_f_reference import cov, evaluate, reference, read_rows
from read_phase35_f import inspect, blend

raw, prior, actual, black, result, partial=map(Path,sys.argv[1:])
r=json.loads(result.read_bytes())
assert not r['missingOrErrors'] and not r['accepted']
assert r['orphanPieces']==['gap.bin.1.2.part']
assert r['indices']['1'] and r['outstandingAtEnd']=={'1':{}}
assert any(e['kind']=='screen-error' for e in r['gaps'])
assert r['requests']['s1-r1']['plannedEqual'] is False
coeff=r['sourceComparisons']['1']
assert coeff['rowIdentity'] and coeff['validity'] and coeff['rows']==4
for req in r['requests'].values():
    assert req['commands']['order'] and req['generation']['consistent'] and req['frame'] and req['uniform']
    assert req['work']['valid'] and all(req['coverage'][k] for k in ['once','sourceRows','invalid'])
    assert all(req['order'][k] for k in ['before-values','before-keys','keys','values','depth','positive','counts'])
    assert req['fromSource']['comparison']['rank'] and req['fromSource']['projectionFromPose']
    assert not any(req['fromSource']['comparison']['maxAbsPerWord'])
    assert req['sharedProjectionF']['max']==req['fromSource']['F']['max']==req['canvasRGB']['max']==req['fromHalf']['max']==0
pair=r['saves']['scene1-frame1-save1.json']
assert all(pair['binding'].values()) and pair['size'] and pair['pairName'] and pair['opaque']
assert pair['copy']['changed']==pair['native']['changed']==0
assert not np.asarray(Image.open(black))[:,:,:3].any() and (np.asarray(Image.open(black))[:,:,3]==255).all()
partial.mkdir()
(partial/'s2-events-1.json').write_bytes(b'{"data":')
(partial/'scene2-frame3-save1.json').write_text('{"schema":"phase35-f-save-v1"}')
(partial/'independent.png').write_bytes(black.read_bytes())
seen=inspect(partial)
assert len(seen['missingOrErrors'])==2 and seen['screens']['independent.png']['size']==(640,360)

# Analytical checks independent of the renderer's command model.
b=np.zeros((2,24))
b[:,4]=1
b[:,8]=1
b[:,12:16]=[1,2,3,4]
b[:,0]=3
b[:,19]=16.6
c,v,C=cov(b)
assert (c==0).all() and (v==16).all() and np.array_equal(C[0],np.diag([1,4,9]))
b[:,4:8]=[[.5,.4,.3,.2],[.5,-.4,-.3,-.2]]
b[:,8:12]=[[.7,.6,-.5,.1],[.7,.6,-.5,.1]]
c,v,C=cov(b)
assert np.all(np.linalg.eigvalsh(C)>0) and np.all(np.abs(c)>0)
# Explicit time-dependent crossing at t0 and off-screen re-entry.
proj=np.array([1,64,36,0,1,1,1,0,32,32,31.5,17.5,0,-1,0,0,0,0,-1,0,1,0,0,0,0,0,0,1])
def temporal(dt,coupling):
    prior={'camera':{'projectionValues':proj},'time':{'effective':16.6+dt}}
    return evaluate(b,(np.array(coupling),np.ones(2),np.array([np.eye(3)]*2)),prior,np.ones(2,bool),64,36,2)
for delta,rank in [(-1,[0,1]),(0,[0,1]),(1,[1,0])]:
    assert list(temporal(delta,[[1,0,0],[-1,0,0]])[2])==rank
for delta,n in [(0,2),(1,1),(-1,1),(0,2)]:
    assert temporal(delta,[[0,4,0],[0,0,0]])[0]['V']==n
edge=np.sqrt(-2*np.log(.05))
for dt,n in [(edge-1.e-6,2),(edge+1.e-6,0)]:
    assert temporal(dt,np.zeros((2,3)))[0]['V']==n
def pixel(colors,opacities):
    layers=np.zeros((len(colors),12),'<f4')
    layers[:,8]=colors
    layers[:,7]=opacities
    layers.view('<u4')[:,11]=(1<<11)|(1<<17)
    return int(blend(layers,np.arange(len(colors)),1,1)[0,0,0])
threshold=np.float32(1/255)
assert pixel([1],[np.nextafter(threshold,np.float32(0))])==0
assert pixel([1],[threshold])==pixel([1],[np.nextafter(threshold,np.float32(1))])==1
assert pixel([1],[1])==252 and pixel([2],[.4])==204
assert pixel([1,0],[.5,.5])==128 and pixel([0,1],[.5,.5])==64
for opacity in [.9899,.99,.9901]:
    assert pixel([0,0,100],[opacity,opacity,1])==round(255*100*.99*(1-min(.99,opacity))**2)
assert pixel([1]*1025,[.02]*1025)==255

# Endpoint words must survive the old 8-bit rollover. These are synthetic,
# not a change to the supported canvas size.
for width, end in [(16,1),(17,2),(4080,255),(4081,256)]:
    last=(width-1)//16
    packed=[last+(3<<16),end+(4<<16)]
    a,bound=[(v%65536,v//65536) for v in packed]
    assert a==(last,3) and bound==(end,4) and min(bound[0]*16,width)==width
tiny=b.copy()
tiny[:,12:16]=1e-9
_,before_floor,_=cov(tiny,raw_variance=True)
_,after_floor,_=cov(tiny)
assert (before_floor<1e-8).all() and (after_floor==1e-8).all()
tiny[:,21]=1.e-6
tiny[:,12:14]=[1.e-10,1.e-9]
with np.errstate(divide='ignore',invalid='ignore'):
    _, projected, _=evaluate(tiny,(np.zeros((2,3)),np.ones(2),np.array([-np.eye(3)]*2)),
        dict(camera=dict(projectionValues=proj),time=dict(effective=16.6)),np.ones(2,bool),64,36,2,separate=True)
assert (projected[:,2:5]==[1,0,1]).all()

# Reconstruct the initial rows, projection and sort from the file, independent of bank.bin.
row=json.loads(actual.read_text().splitlines()[-1])
data=read_rows(raw,row['source']['rows'])
bank,valid,(coupling,variance,spatial)=data
assert valid.all() and len(bank)==406113
state=dict(pose=row['pose'],projection=row['projection'],selected=16.6,
           render=dict(width=640,height=360,stride=8,maxVisible=30000))
stats,ids,rank,projected=reference(data,state)
previous=json.loads((prior/'oracle.json').read_bytes())['initial']
assert stats['projectionFromPose']
for k in ('V','A','L','temporal','degenerate'):
    assert stats[k]==previous[k]
ordered=projected[ids].copy()
ordered[:,11]=ordered.view('<u4')[:,11].copy().astype('f4')
assert hashlib.sha256(ordered.tobytes()).hexdigest()==previous['projectedSha256']
assert hashlib.sha256((rank*8).astype('<u4').tobytes()).hexdigest()==previous['rowsSha256']
assert np.array_equal(blend(projected,rank,640,360)[:,:,:3],np.asarray(Image.open(prior/'initial-F.png')))
print(json.dumps(dict(real=stats,sourceRows=len(bank),crossTerms=int((coupling!=0).any(1).sum()),
    analyticCoupling=c.tolist(),sourceProjectionAndOrderEqual=True,idealRGBEqual=True,
    simulatedReader=True,save=pair,independentDespiteMissing=True,device=False)))

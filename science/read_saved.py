"""Read retained originals independently of Viewer JS. No UI, renderer or server."""
import hashlib
import json
from pathlib import Path
import struct
import sys
import zlib


def check(value,why):
    if not value:raise ValueError(why)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def image(data):
    check(data[:8]==b'\x89PNG\r\n\x1a\n','PNG signature')
    chunks=[]
    pos=8
    while pos<len(data):
        size,=struct.unpack_from('>I',data,pos)
        body=data[pos+4:pos+8+size]
        check(zlib.crc32(body)==struct.unpack_from('>I',data,pos+8+size)[0],'PNG CRC')
        chunks.append((body[:4],body[4:]))
        pos+=size+12
    check(pos==len(data) and [k for k,_ in chunks]==[b'IHDR',b'IDAT',b'IEND'],'encoder chunks')
    w,h,b,c,x,f,i=struct.unpack('>2I5B',chunks[0][1])
    check((b,c,x,f,i)==(8,6,0,0,0) and 0<w*h<2**29,'RGBA8')
    n=4*w+1
    d=zlib.decompressobj()
    raw=d.decompress(chunks[1][1],n*h+1)
    check(d.eof and not d.unused_data and len(raw)==n*h and not any(raw[::n]),'PNG rows')
    pixels=b''.join(raw[y*n+1:(y+1)*n] for y in range(h))
    check(pixels[3::4]==b'\xff'*(w*h),'opaque')
    return dict(width=w,height=h,rgba=sha(pixels),nonblack=sum(x!=(0,0,0,255) for x in struct.iter_unpack('4B',pixels)))


def check_record(view,desc):
    b=(view/desc['file']).read_bytes()
    check(sha(b)==desc['sha256'] and len(b)==desc['bytes'],'asset identity')
    return b


def check_projection(s,render,words,size):
    w,h=render['width'],render['height']
    c=s['control']
    quality=s['quality']['effectiveConfig']
    base=c['base']
    scale=quality['renderScale']
    check(render['presentation']==(size or base) and [w,h]==(size or [int(x*scale+.5) for x in base])
          and render['renderScale']==scale and render['stride']==quality['stride']
          and render['budget']==quality['maxVisible'] and render['scalingModifier']==c['g'],'image conditions')
    lens=s['pose']['lens']
    intrinsics=[lens[k]*side/lens[axis] for k,side,axis in (
        ('fx',w,'width'),('fy',h,'height'),('cx',w,'width'),('cy',h,'height'))]
    check(render['lens']==dict(width=w,height=h,**dict(zip(('fx','fy','cx','cy'),intrinsics))),'lens')
    fx,fy,cx,cy=intrinsics
    expected=[1,w,h,0,1,1,1,0,fx,fy,cx-.5,cy-.5]+sum(s['pose']['view'],[])+[int(k%5==0) for k in range(16)]
    actual=struct.unpack('<44f',struct.pack('<44I',*words))
    check(actual==struct.unpack('<44f',struct.pack('<44f',*expected)),'projection reconstruction')
    return actual


def read_save(view,manifest,identity,d):
    s=d['state']
    a=s['source']
    child=d['schema']=='science-export-v1'
    check(child or d['schema']=='science-save-v1','schema')
    frame=manifest['frames'][s['selected']]
    check(a['observationRef']==identity and all(a[k]==manifest[k] for k in
          ('caseRef','profile','dataset','transform','dictionary','meaning','representationRef','meaningRef','timeTableRef')),'version')
    check(all(a[k]==frame[k] for k in ('frameRef','time','rowMapRef','basis','rowMap','rows')) and
          frame['source']['sha256']==a['fileRef'] and frame['source']['file']==a['file'],'output')
    check(a['field']==manifest['fields'][a['attribute']] and s['control']['index']==s['selected'] and
          a['attribute']==s['control']['attribute'] and a['field']['unit']==s['control']['unit'],'attribute')
    check(a['scene']==d['scene']==d['derived']['scene'] and a['readId']==d['readId']==d['derived']['readId'] and
          a['generations']==d['derived']['generations'],'allocation')
    render=s['render']
    check(d['copy']==dict(width=render['width'],height=render['height'],origin=[0,0,0],alpha='opaque-only',topDown=True,
          pitch=256*((render['width']+63)//64)),'copy')
    size=s['output']['size'] if s['output'] else None
    check(check_projection(s,render,s['projectionWords'],size)==tuple(s['projection']),'projection values')
    check(a['target']==frame['target'] and d['device']==a['scene'] and d['texture']=='native'+str(d['slot']) and
          d['derived']['g']==render['scalingModifier'] and d['derived']['h']==render['sigmaScale'],'surface')
    check(s['tf']['range']==s['control']['ranges'].get(a['attribute'],[-a['field']['maxAbs'],a['field']['maxAbs']])
          and all(s['tf'][k]==s['control'][k] for k in ('alpha','palette')),'transfer')
    check(render['K']==(frame['rows']+render['stride']-1)//render['stride'] and
          render['maxVisible']==min(render['K'],render['budget'] or render['K']),'quality')
    parent=d['parent'] if child else d['presented']
    if child:
        check(d['presented'] is False and parent['frameRef']==a['frameRef'] and parent['readId']==a['readId'] and
              parent['scene']==a['scene'] and s['output']['size']==[render['width'],render['height']],'parent')
        check(parent['write']<d['write'] and d['outputId']==d['save'] and
              all(parent.get(k,s[k])==s[k] for k in ('control','activity')),'parent conditions')
        check_projection(s,parent['render'],parent['projectionWords'],(parent.get('output') or {}).get('size'))
    else:
        check(parent['selected']==s['selected'] and parent['id']==d['id'] and
              parent['effective']==s['effective'] and (not size or parent['status']=='restored'),'presentation')
    selection=parent['selection'] if child else d['selection']
    check(selection['frameRef']==a['frameRef'] and selection['sequence']==parent['sequence'],'selection')
    key=parent if child else d
    if 'display' in selection:
        expected={k:key[k] for k in ('id','epoch','write','slot','allocation','numberAllocation')}
        expected.update({k:a[k] for k in ('scene','readId','generations','attribute')})
        check(selection['display']==expected,'selected surface')
    check((selection['status']=='record')==('record' in selection),'selection status')
    if selection['status']=='record':
        r=selection['record']
        row=selection['row']
        source=[a['time']['label'],a['file'],a['target'],row]
        check(0<=row<a['rows'] and r['sourceKey']==source and
              (('display' not in selection and 'sKey' not in r) or
               r.get('sKey')==[a['dataset'],source[0],source[1],row]),'source key')
        page=row//256
        idx=frame['indices'][page//128]
        group=json.loads(check_record(view,idx))
        desc=group['pages'][page%128]
        check(r['pageRef']==desc['sha256'] and r['indexRef']==idx['sha256'] and
              r['frameRef']==group['frameRef']==a['frameRef'],'query binding')
        b=check_record(view,desc)
        lo,hi=struct.unpack_from('<II',b,4*(row%256))
        start=4*(desc['count']+1)
        item=b[start+lo:start+hi]
        j,slot,states,length,*values=struct.unpack_from('<IIII7d',item)
        codes=[(states>>(4*k))&15 for k in range(7)]
        check(j==row==r['row'] and slot==r['slot'] and codes==r['states'] and
              [None if code else x for code,x in zip(codes,values)]==r['values'] and
              length==len(item)-72 and json.loads(item[72:])==r['strings'] and r['strings'][0]==r['initialId'],'record')
    return dict(schema=d['schema'],label=a['time']['label'],attribute=a['attribute'],width=render['width'],height=render['height'],
        slot=d['slot'],write=d['write'],sequence=parent['sequence'],selection=selection['status'],row=selection.get('row'),
        negativeZero=[i for i,x in enumerate(s['projectionWords']) if x==2**31])


def inspect(view,folder):
    man=(view/'manifest.json').read_bytes()
    files={}
    pairs=[]
    for file in sorted(folder.iterdir()):
        if file.suffix not in ('.png','.json'):continue
        b=file.read_bytes()
        item=files[file.name]=dict(size=len(b),sha256=sha(b))
        try:
            if file.suffix=='.png':
                item.update(image(b))
            else:
                d=json.loads(b)
                check(file.name==d['names']['json'],'json name')
                item.update(read_save(view,json.loads(man),sha(man),d))
                pairs.append(dict(json=file.name,png=d['names']['png']))
        except Exception as e:item['error']=repr(e)
    for pair in pairs:
        a,b=[files.get(pair[k],{}) for k in ('json','png')]
        pair['sizeMatched']=all(k in a and a[k]==b.get(k) for k in ('width','height'))
    return dict(files=files,pairs=pairs,unpaired=sorted(set(files)-{p[k] for p in pairs for k in ('json','png')}))


if __name__=='__main__':
    view,folder=map(Path,sys.argv[1:])
    result=inspect(view,folder)
    print(json.dumps(result,ensure_ascii=False))
    if not result['files'] or any('error' in f for f in result['files'].values()) or result['unpaired'] or not all(
            p['sizeMatched'] for p in result['pairs']):sys.exit(1)

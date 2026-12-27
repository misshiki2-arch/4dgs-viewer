"""Independent offline save checks including explicitly supplied history sets."""
import copy
import json
from pathlib import Path
import sys

from science.read_field_saved import inspect

view,field,saved,v1,cpu,pending,again,out=map(Path,sys.argv[1:])
out.mkdir()


def good(items):
    for k,item in items.items():
        assert 'error' not in item and 'unresolved' not in item and item.get('matched',True), (k,item)


def one(folder,pattern):
    return json.loads(next(folder.glob(pattern)).read_bytes())


settings=one(v1,'*settings.json')
for folder in [cpu,pending]:
    items=inspect(view,field,folder)
    good(items)
    assert sum('query' in item for item in items.values())==2
for path in v1.glob('*.json'):
    doc=json.loads(path.read_bytes())
    if not doc['schema'].startswith('science-'):
        continue
    original=out/path.name
    original.write_bytes(path.read_bytes())
    if 'names' in doc:
        png=doc['names']['png']
        (out/png).write_bytes((v1/png).read_bytes())
items=inspect(view,None,out)
good(items)
assert sum('image' in item for item in items.values())==6
assert items['aso-settings.json']['settings']['attribute']==settings['attribute']
print('v1 settings & six original pairs; Fix1 two CPU, two running')

items=inspect(view,None,again,saved)
good(items)
assert sum(item.get('matched',False) for item in items.values())==17
assert any([p['status'] for p in item.get('chain',[])]==['none','complete'] for item in items.values())
assert sum(item.get('queryExternal')=='unchecked' for item in items.values())==6
missing=inspect(view,None,again)
assert sum(item.get('unresolved')=='missing' for item in missing.values())==3
assert all(item.get('matched',True) for item in missing.values())
print('17 pairs, no field root, multi-hop, 3 missing predecessors with valid images')

a=one(saved,'*save1.json')
b=one(saved,'*save7.json')
meta=dict(schema='science-settings-v2',image=settings,nextQuery=a['nextQuery'])
def fixture(name,*docs):
    dest=out/name
    dest.mkdir()
    for d in docs:
        fn=d.get('image',{}).get('names',{}).get('json','prefs.json')
        (dest/fn).write_text(json.dumps(d))
    return inspect(view,field,dest)

pref=fixture('prefs',meta)['prefs.json']
assert 'settings' in pref and 'query' not in pref and pref['nextQuery']==a['nextQuery']
assert 'error' not in pref and 'png' not in pref
bad=copy.deepcopy(a)
bad['nextQuery']['autoRun']=True
item=next(iter(fixture('next',bad).values()))
assert set(item['errors'])=={'nextQuery'} and item['query']['status']=='complete' and 'image' in item
bad=copy.deepcopy(b)
bad['query']={'status':'complete'}
item=next(iter(fixture('query',bad).values()))
assert set(item['errors'])=={'query'} and item['historyRef'] and item['nextQuery'] and 'image' in item
bad=copy.deepcopy(b)
bad['historyRef']['kind']='parent'
item=next(iter(fixture('ref',bad).values()))
assert set(item['errors'])=={'historyRef'} and item['query']['status']=='none' and item['nextQuery']
bad=copy.deepcopy(a)
bad['historyRef']=dict(b['historyRef'],save=b['image']['save'])
assert all(i['unresolved']=='cycle' for i in fixture('cycle',bad,b).values())
fixture('duplicate',a)
an=inspect(view,field,saved,out/'duplicate')
assert an[b['image']['names']['json']]['unresolved']=='ambiguous'
print('v2 settings, next/owner/reference isolated, cycle, duplicate keys')

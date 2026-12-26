"""Only the two-output Aso observation profile is registered here."""
import hashlib
import json
import math
import sys
from pathlib import Path

CONDITIONS = (('A0',27.,3.6,3.6),)
N = 831348
FIELDS = ('pressure','vx','vy','vz')
CHECK_POINTS = (0,30,70,100,117,124,129,133)
loads = json.loads

def require(ok, group, message, **context):
    if not ok:
        raise ValueError(group, message, context)

def load_json(path):
    return json.loads(Path(path).read_bytes())

def digest(path):
    with Path(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def pack(obj):
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(',',':')).encode()

def emit(path, obj):
    b = pack(obj)+b'\n'
    with path.open('xb') as f:
        f.write(b)
    require(path.read_bytes()==b,'READBACK',str(path))
    return digest(path)

def checked(root, desc):
    f = root / desc['file']
    require(f.is_relative_to(root) and f.resolve().is_relative_to(root.resolve()) and
            f.stat().st_size==desc['bytes'] and digest(f)==desc['sha256'],'BINDING',str(f))
    return f

def finite(v,stage,**where):
    require(math.isfinite(v),'NUMERICAL_ERROR',stage,**where)
    return v

def xyz(value):
    require(type(value) in (list,tuple) and len(value)==3 and
            all(type(v) in (int,float) and math.isfinite(v) for v in value),'REQUEST_ERROR','finite original XYZ required')
    return tuple(float(v) for v in value)

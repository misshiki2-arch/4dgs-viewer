"""Independent reader of the small development-entry CPU fixture, including every pixel."""
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def read_pair(directory, record_path, png_path):
    expected = json.loads((directory / 'expected.json').read_bytes())
    record = json.loads(record_path.read_bytes())
    assert record['schema'] == 'phase35-banded-save-v1'
    assert record['executionKind'] == expected['executionKind'] == 'cpu-transport'
    assert record['naming'] == expected['naming']
    stem = '{work}-run{run}-phase35'.format(**expected['naming'])
    assert record_path.name == stem+'-record.json' and png_path.name == stem+'-native.png'
    frame = record['frame']
    assert frame['status'] == 'confirmed' and frame['schema'] == 'phase35-banded-frame-v1'
    binding = expected['binding']
    request = frame['request']
    for field in ('binding', 'inputIdentity', 'cameraIdentity', 'requestIdentity'):
        assert request[field] == expected[field], field
    assert frame['scene'] == binding['provenance']['loadGeneration']
    assert frame['epoch'] == binding['epoch'] and not binding['preview']
    assert frame['generation'] == record['capturedGeneration'] == expected['generation']
    assert record['capturedTextureIdentity'] == frame['textureIdentity'] == 'phase35-front/{}/{}/{}'.format(
        frame['scene'], frame['deviceId'], expected['generation'])
    assert frame['presentedTime'] == binding['time']['effective'] == 1
    assert frame['native'] == binding['output'] == dict(zip(('width','height'),expected['native']))
    assert frame['presentation'] == binding['presentation'] == {'width':1280,'height':720,'filter':'nearest'}
    assert binding['quality']['configured']['interaction']['stride'] == 16
    assert not binding['quality']['configured']['playbackEnabled']
    stride = binding['quality']['effectiveConfig']['stride']
    assert list(range(0, binding['selection']['sourceRecords'], stride)) == expected['rows'] == [0]
    assert frame['sourceRowMapping'] == {'first':0,'stride':stride,'physicalIdentity':'not-provided'}
    assert frame['K'] == frame['V'] == frame['A'] == frame['coveredCandidates'] == 1
    assert frame['completedBands'] == 8
    assert frame['R'] == frame['emittedReferences'] == frame['coveredReferences'] == 40*23

    source = expected['source']
    assert source['rotation'] == 'identity-pair' and source['position'] == [0,0,0]
    # Fixed (=reset) source camera at (-8,0,0), looking along X. Under identity
    # left/right rotations dt changes opacity only. Screen axes correspond to Y,Z.
    assert binding['camera']['gpuInputSource'] == 'verified-adopted-runtime'
    assert binding['camera']['projectionValues'][8:24] == [400,400,319.5,179.5,0,-1,0,0,0,0,-1,0,1,0,0,8]
    w,h = expected['native']
    y,x = np.ogrid[:h,:w]
    variance_y,variance_z = [(400*k/8)**2 + .3 for k in source['scale'][1:]]
    power = (x-319.5)**2/variance_y + (y-179.5)**2/variance_z
    weight = math.exp(-.5*((frame['presentedTime']-source['time'])/source['scaleT'])**2)
    assert weight > .05
    opacity = weight/(1+math.exp(-source['opacityLogit']))
    alpha = np.minimum(.99, opacity*np.exp(-.5*np.clip(power,0,80)))
    alpha[alpha < 1/255] = 0
    rgb = np.maximum(0,.5+.28209479177387814*np.array(source['dc']))
    expected_rgb = np.floor(255*np.clip(alpha[:,:,None]*rgb,0,1)+.5).astype('uint8')
    encoded = png_path.read_bytes()
    assert len(encoded) == record['png']['sizeBytes']
    assert hashlib.sha256(encoded).hexdigest() == record['png']['sha256']
    assert png_path.name == record['png']['fileName']
    with Image.open(png_path) as image:
        assert image.size == (w,h) and image.mode == 'RGBA'
        pixels = np.asarray(image)
        diff = np.abs(pixels[:,:,:3].astype(int)-expected_rgb.astype(int))
        assert np.all(pixels[:,:,3] == 255) and diff.max() == 0
    assert record['pixels']['alphaOpaquePixelCount'] == w*h
    assert record['normalization']['rgbInvariant'] and record['normalization']['alphaOnlyChanged']
    assert record['normalization']['sourceRgb']['rgbHash'] == record['pixels']['rgbHash']
    return {'status':'pass','executionKind':'cpu-transport','pixels':w*h,'maxDecodedRgbDifference':int(diff.max()),
            'alpha':255,'native':[w,h],'presentation':[1280,720],'generation':frame['generation'],'gpuExecuted':False}


if __name__ == '__main__':
    directory = Path(sys.argv[1])
    records = list(directory.glob('*-record.json'))
    images = list(directory.glob('*-native.png'))
    if len(records) != 1 or len(images) != 1:
        raise ValueError('one complete JSON/PNG pair required')
    print(json.dumps(read_pair(directory,records[0],images[0])))

"""Independent CPU-only JSON/PNG read-back; no product runtime or GPU imports."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image

directory = Path(sys.argv[1])
expected = json.loads((directory / 'expected.json').read_text())
assert expected['schema'] == 'continuous-independent-expected-v1'
name = expected['naming']
base = f"{name['work']}-run{name['run']}-continuous"
envelope = json.loads((directory / (base + '-record.json')).read_text())
assert envelope['schema'] == 'adopted-continuous-pair-v1'
assert envelope['executionKind'] == expected['executionKind'] == 'cpu-transport'
assert envelope['accepted'] is False and envelope['naming'] == name
record = envelope['record']
assert record['schema'] == 'adopted-continuous-saved-v1'
assert record['request'] == expected['request']
binding = record['request']['binding']
assert binding['preview'] is False
selection = binding['selection']
assert list(range(0, selection['sourceRecords'], selection['stride'])) == expected['sourceRows']
assert selection['candidateCount'] == len(expected['sourceRows'])
receipt = record['snapshot']['receipt']
assert receipt['request'] == expected['request'] and receipt['selection'] == selection
assert receipt['config'] == binding['config'] and receipt['projection'] == binding['camera']['projectionValues']
assert receipt['profile'] == 'adopted-b-continuous'
assert receipt['fullPopulationEvaluated'] is False and receipt['exactFullOutput'] is False
identity = receipt['productionIdentity']
assert identity['productionGeneration'] == identity['presentedGeneration'] == expected['generation']
capture = record['capture']
for key, extent in (('productionFrameIdentity', binding['output']), ('presentedFrameIdentity', binding['presentation'])):
    frame = identity[key]
    assert frame['generation'] == expected['generation']
    assert frame['continuousInputIdentity'] == expected['request']['inputIdentity']
    assert (frame['outputWidth'], frame['outputHeight']) == (extent['width'], extent['height'])
    assert (frame['nativeOutputWidth'], frame['nativeOutputHeight']) == (expected['width'], expected['height'])
    assert (frame['presentationWidth'], frame['presentationHeight']) == (1280, 720)
    assert frame['presentationFilter'] == 'nearest'
    assert frame['compositingRequestIdentity'] == expected['request']['requestIdentity']
    assert frame['cameraIdentity'] == expected['request']['cameraIdentity']
    assert frame['cameraRevision'] == binding['revision'] and frame['controlsGeneration'] == binding['controlsGeneration']
    assert frame['inputGeneration'] == binding['epoch']
    assert frame['selectedTime'] == binding['time']['selected'] and frame['effectiveTime'] == binding['time']['effective']
    assert frame['loadGeneration'] == binding['provenance']['loadGeneration']
relation = receipt['presentationBinding']
assert relation == {'schema': 'adopted-continuous-presentation-binding-v1',
                    'inputIdentity': expected['request']['inputIdentity'],
                    'requestIdentity': expected['request']['requestIdentity'],
                    'loadGeneration': binding['provenance']['loadGeneration'], 'generation': expected['generation'],
                    'outputTextureIdentity': receipt['outputTextureIdentity'],
                    'native': binding['output'], 'presentation': binding['presentation']}
assert capture['presentationBinding'] == relation
assert capture['outputTextureIdentity'] == receipt['outputTextureIdentity']
assert capture['capturedOutputGeneration'] == capture['presentedOutputGeneration'] == expected['generation']
assert capture['capturedFrameIdentity'] == identity['productionFrameIdentity']
assert capture['presentedFrameIdentity'] == identity['presentedFrameIdentity']
png_path = directory / (base + '-native.png')
data = png_path.read_bytes()
assert len(data) == capture['captureBlobIdentity']['sizeBytes']
assert hashlib.sha256(data).hexdigest() == capture['captureBlobIdentity']['sha256']
with Image.open(png_path) as image:
    image.load()
    assert image.size == (expected['width'], expected['height']) and image.mode == 'RGBA'
    assert [image.getpixel((x, 0)) for x in range(4)] == [(23 + x*17, 51, 91, 255) for x in range(4)]
    assert image.getpixel((4, 0)) == (0, 0, 0, 255)
print(json.dumps({'status': 'pass', 'execution_kind': 'cpu-transport', 'png_decoded': True,
                  'independent_expected_matched': True, 'gpu_executed': False, 'accepted': False}))

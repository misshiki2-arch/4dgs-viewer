import tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from adopted_range_contract import file_id
from compare_step123_reset import compare_reset_images
with tempfile.TemporaryDirectory() as directory:
    root=Path(directory);a=root/'initial.png';b=root/'reset.png'
    pixels=np.zeros((720,1280,4),np.uint8);pixels[:,:,3]=255;pixels[1,3,:3]=[100,50,20]
    Image.fromarray(pixels).save(a);Image.fromarray(pixels).save(b)
    binding=dict(status='reset-bindings-verified',imageCriterion='decoded-top-left-RGBA-exact-same-interactive-view')
    def compare():return compare_reset_images(a,b,file_id(a),file_id(b),binding)
    assert compare()['status']=='match'
    Image.fromarray(pixels[::-1]).save(b);assert compare()['status']=='mismatch'
    pixels[0,0,0]=1;Image.fromarray(pixels).save(b);assert compare()['metrics']['maxAbsError']==1
    try:compare_reset_images(a,b,file_id(b),file_id(b),binding)
    except ValueError:pass
    else:raise AssertionError('identity accepted')
    try:compare_reset_images(a,b,file_id(a),file_id(b),{})
    except ValueError:pass
    else:raise AssertionError('binding absent accepted')
print('PASS exact interactive reset PNG: match, difference, orientation, identity, binding; synthetic CPU only')

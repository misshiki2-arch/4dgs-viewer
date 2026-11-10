"""Same interactive view reproduction, not fixed CUDA agreement."""
from pathlib import Path
import numpy as np
from PIL import Image
from compare_png import compute_pixel_metrics
from adopted_range_contract import safe_path, file_id, require

def compare_reset_images(initial, reset, initial_identity, reset_identity, bindings):
    require(bindings.get('status')=='reset-bindings-verified' and
        bindings.get('imageCriterion')=='decoded-top-left-RGBA-exact-same-interactive-view', 'reset_bindings')
    arrays=[]
    for path,expected in ((initial,initial_identity),(reset,reset_identity)):
        path=safe_path(path)
        require(file_id(path)==expected,'reset_png_identity')
        with Image.open(path) as im:
            require(im.format=='PNG' and im.mode=='RGBA' and im.size==(1280,720),'reset_png_layout')
            require(not im.info.get('icc_profile') and not im.info.get('gamma'),'reset_png_transfer')
            a=np.asarray(im).copy();require(np.all(a[:,:,3]==255),'reset_png_alpha');arrays.append(a)
    metrics=compute_pixel_metrics(*arrays,comparison_channel_mode='rgba')
    return dict(status='match' if metrics['maxAbsError']==0 else 'mismatch',metrics=metrics,
        criterion='decoded-top-left-RGBA-exact-same-interactive-view',tolerance=0,
        fixedCudaComparable=False,accepted=False)

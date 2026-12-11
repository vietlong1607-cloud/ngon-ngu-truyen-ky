"""Tách lớp đồ: so ảnh đã mặc (edit) với thân gốc (base), giữ phần khác -> PNG trong suốt.
Dùng: python tach.py base.png edit.png out.png [--ymax 0.45]   (ymax: chỉ giữ phần trên tỉ lệ chiều cao, dùng cho tóc trước vai)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

def tach(base, edit, out, ymax=None, thr=38):
    a = np.asarray(Image.open(base).convert('RGBA')).astype(np.int16)
    b = np.asarray(Image.open(edit).convert('RGBA')).astype(np.int16)
    d = np.abs(a[..., :3] - b[..., :3]).sum(-1)
    newop = (b[..., 3] > 40)
    m = newop & ((d > thr) | (a[..., 3] < 60))
    if ymax:
        m[int(m.shape[0] * ymax):] = False
    mi = Image.fromarray((m * 255).astype(np.uint8))
    mi = mi.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3))
    # bỏ vụn: chỉ giữ mảng lớn (>= 2% mảng to nhất), vụn viền tóc/tay bị lệch vài px sẽ mất
    from scipy import ndimage
    lab, n = ndimage.label(np.asarray(mi) > 127)
    if n > 1:
        sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.nonzero(sz >= max(400, sz.max() * 0.02))[0])
        mi = Image.fromarray((keep * 255).astype(np.uint8))
    mi = mi.filter(ImageFilter.GaussianBlur(0.8))
    mm = np.asarray(mi).astype(np.uint16)
    alpha = (mm * b[..., 3].astype(np.uint16) // 255).astype(np.uint8)
    o = b.astype(np.uint8).copy()
    o[..., 3] = alpha
    Image.fromarray(o).save(out)
    return int((alpha > 128).sum())

if __name__ == '__main__':
    ym = float(sys.argv[sys.argv.index('--ymax') + 1]) if '--ymax' in sys.argv else None
    print(tach(sys.argv[1], sys.argv[2], sys.argv[3], ym))

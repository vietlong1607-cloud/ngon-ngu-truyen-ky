"""Soát lớp đồ: tách lớp, đo lệch mặt (mặt phải trùng thân gốc), ghép bảng xem.
python kiem.py sheet out.jpg w-i1-f w-i1-m ...   -> bảng: thân+lớp
python kiem.py lech w-*.png                       -> in độ lệch vùng mặt (>12 = lệch, phải vẽ lại)
"""
import sys, os, glob
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from tach import tach
RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
LAY = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lop'); os.makedirs(LAY, exist_ok=True)
BASE = {'f': os.path.join(RAW, 'base-nu-0.png'), 'm': os.path.join(RAW, 'base-nam-0.png')}

def face_box(g):
    a = np.asarray(Image.open(BASE[g]).convert('RGBA'))
    ys, xs = np.nonzero(a[..., 3] > 128)
    top = ys.min(); h = ys.max() - top; cx = int(np.median(xs[ys < top + h * 0.12]))
    return (cx - int(h * 0.05), top + int(h * 0.05), cx + int(h * 0.05), top + int(h * 0.11))

def lech(p):
    g = p.rsplit('-', 1)[1][0]
    bx = face_box(g)
    a = np.asarray(Image.open(BASE[g]).convert('RGB').crop(bx)).astype(int)
    b = np.asarray(Image.open(p).convert('RGB').crop(bx)).astype(int)
    return float(np.abs(a - b).mean())

if __name__ == '__main__':
    if sys.argv[1] == 'lech':
        for p in sorted(sum([glob.glob(x) for x in sys.argv[2:]], [])): print(os.path.basename(p), round(lech(p), 1))
    else:
        out, names = sys.argv[2], sys.argv[3:]
        tiles = []
        for n in names:
            g = n[-1]; src = os.path.join(RAW, n + '.png'); lp = os.path.join(LAY, n + '.png')
            tach(BASE[g], src, lp)
            b = Image.open(BASE[g]).convert('RGBA'); l = Image.open(lp)
            t = Image.new('RGBA', b.size, (235, 216, 180, 255)); t.alpha_composite(b); t.alpha_composite(l)
            t2 = Image.new('RGBA', b.size, (120, 200, 120, 255)); t2.alpha_composite(l)
            row = Image.new('RGB', (b.width * 2, b.height)); row.paste(t.convert('RGB'), (0, 0)); row.paste(t2.convert('RGB'), (b.width, 0))
            row.thumbnail((500, 375)); tiles.append(row)
        cols = 4; W = 500; Hh = 375; rows = (len(tiles) + cols - 1) // cols
        s = Image.new('RGB', (W * cols, Hh * rows), (40, 30, 25))
        for i, t in enumerate(tiles): s.paste(t, ((i % cols) * W, (i // cols) * Hh))
        s.save(out, quality=85); print(out, len(tiles))

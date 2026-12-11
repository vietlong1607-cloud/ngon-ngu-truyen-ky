"""Đóng dấu phiên bản (A53): tăng tk-vN trong sw.js rồi gắn ?v=N vào mọi file js/css
trong index.html và mọi đường import './x.js' trong js/, để máy đã từng mở game không nạp bản cũ từ bộ nhớ đệm.
python tools/dong-dau.py          -> tăng số rồi đóng dấu
python tools/dong-dau.py --giu    -> giữ số, chỉ đóng dấu lại
"""
import os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
def rd(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()
def wr(p, t): open(os.path.join(ROOT, p), 'w', encoding='utf-8', newline='').write(t)
sw = rd('sw.js'); n = int(re.search(r"tk-v(\d+)", sw).group(1))
if '--giu' not in sys.argv:
    n += 1; sw = re.sub(r"tk-v\d+", f"tk-v{n}", sw, count=1); wr('sw.js', sw)
ix = rd('index.html')
ix = re.sub(r'((?:href|src)="(?:css|js)/[\w.-]+\.(?:css|js))(?:\?v=\d+)?"', rf'\1?v={n}"', ix)
wr('index.html', ix)
k = 0
for f in os.listdir(os.path.join(ROOT, 'js')):
    if not f.endswith('.js'): continue
    t = rd('js/' + f); t2 = re.sub(r"'\./([\w-]+)\.js(?:\?v=\d+)?'", rf"'./\1.js?v={n}'", t)
    if t2 != t: wr('js/' + f, t2); k += 1
print(f'tk-v{n}: index.html + {k} file js')

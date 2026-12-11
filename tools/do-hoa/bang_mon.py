# Ảnh bảng toàn bộ món (khung theo bậc) để gửi duyệt: python bang_mon.py <out.jpg>
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
APP = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
t = open(os.path.join(APP, 'js', 'do-hoa.js'), encoding='utf-8').read(); D = json.loads(t[t.index('{'):t.rindex('}') + 1])
ORD = 'lerc'; items = sorted(D['items'], key=lambda x: (ORD.index(x['r']), x['s'] == 'd', x['id']))
COL = {'c': (138, 97, 67), 'r': (47, 107, 90), 'e': (168, 50, 42), 'l': (177, 145, 109)}
NAME = {'c': 'THƯỜNG', 'r': 'HIẾM', 'e': 'SỬ THI', 'l': 'HUYỀN THOẠI'}
F = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 15); FB = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 12)
FZ = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 13); FT = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 30)
N, CW, CH, PAD = 10, 170, 228, 10
rows = (len(items) + N - 1) // N
im = Image.new('RGB', (N * CW + PAD * 2, rows * CH + 90), (34, 25, 21)); d = ImageDraw.Draw(im)
d.text((PAD + 6, 22), f'Ngôn Ngữ Truyền Kỳ · {len(items)} món (trang phục + đồ bày sạp)', font=FT, fill=(243, 230, 202))
for i, x in enumerate(items):
    X, Y = PAD + (i % N) * CW, 80 + (i // N) * CH; c = COL[x['r']]
    bg = (42, 30, 23) if x['r'] == 'l' else (243, 230, 202)
    d.rounded_rectangle((X + 4, Y + 4, X + CW - 4, Y + CH - 4), 8, fill=bg, outline=c, width=3)
    d.rectangle((X + 6, Y + 6, X + 6 + d.textlength(NAME[x['r']], font=FB) + 10, Y + 24), fill=c)
    d.text((X + 11, Y + 7), NAME[x['r']], font=FB, fill=(243, 230, 202))
    p = os.path.join(APP, 'img', 'do', x['id'] + '.webp')
    if os.path.exists(p):
        ic = Image.open(p).convert('RGBA'); ic.thumbnail((128, 128)); im.paste(ic, (X + (CW - ic.width) // 2, Y + 30), ic)
    tc = (243, 230, 202) if x['r'] == 'l' else (34, 25, 21)
    n = x['n'] if d.textlength(x['n'], font=F) < CW - 16 else x['n'][:18] + '…'
    d.text((X + CW // 2, Y + 172), n, font=F, fill=tc, anchor='mm'); d.text((X + CW // 2, Y + 195), x.get('zh', ''), font=FZ, fill=(138, 97, 67) if x['r'] != 'l' else (217, 194, 156), anchor='mm')
im.save(sys.argv[1], quality=88); print(sys.argv[1], im.size)

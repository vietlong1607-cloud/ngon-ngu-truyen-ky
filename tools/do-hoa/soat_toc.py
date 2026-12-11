"""Soát mặt nạ tóc (A54, A55): nhuộm 8 kiểu tóc màu đen + nâu, ghép 1 ảnh, phóng vùng đầu-ngực.
python tools/do-hoa/soat_toc.py <ra.jpg>   (chạy từ thư mục app)
Đạt: không vệt xám/bạc sót ở má, cổ, mép tóc; mép lọn tóc trước ngực liền, không khuyết; áo/vai không bị tô đen.
"""
from PIL import Image, ImageChops, ImageDraw
import sys
KIEU = ['f0', 'f1', 'f2', 'f3', 'm0', 'm1', 'm2', 'm3']
TEN = ['Dài thẳng', 'Đuôi ngựa', 'Búi cao', 'Ngắn bob', 'Ngắn gọn', 'Rẽ ngôi', 'Vuốt dựng', 'Xoăn nhẹ']
MAU = [(30, 22, 18), (90, 52, 32)]
rows = []
for col in MAU:
    out = []
    for k in KIEU:
        b = Image.open(f'img/nv/{k}.webp').convert('RGBA'); t = Image.open(f'img/nv/{k}-t.webp').getchannel('A').resize(b.size)
        mul = ImageChops.multiply(b.convert('RGB'), Image.new('RGB', b.size, col)).convert('RGBA')
        c = b.copy(); c.paste(mul, (0, 0), t)
        out.append(c.crop((140, 10, 484, 400)))
    rows.append(out)
w, h = rows[0][0].size
s = Image.new('RGB', (w * 4, h * 4 + 40), (232, 222, 200)); d = ImageDraw.Draw(s)
from PIL import ImageFont
F = ImageFont.truetype(r'C:\Windows\Fonts\arial.ttf', 20)
for r, out in enumerate(rows):
    for i, o in enumerate(out):
        x = (i % 4) * w; y = (r * 2 + i // 4) * h + 40
        s.paste(o, (x, y), o)
for i, n in enumerate(TEN[:4]): d.text((i * w + 10, 12), f'{KIEU[i]} {n} / {KIEU[i+4]}', fill=(60, 40, 30), font=F)
s.save(sys.argv[1], quality=88)

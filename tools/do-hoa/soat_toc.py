from PIL import Image, ImageChops
import numpy as np, sys
out = []
for k in ['f0', 'f1', 'f2', 'f3', 'm0', 'm1']:
    b = Image.open(f'img/nv/{k}.webp').convert('RGBA'); t = Image.open(f'img/nv/{k}-t.webp').getchannel('A')
    col = Image.new('RGBA', b.size, (30, 22, 18, 255))
    mul = ImageChops.multiply(b.convert('RGB'), col.convert('RGB')).convert('RGBA')
    c = b.copy(); c.paste(mul, (0, 0), t)
    out.append(c.crop((150, 20, 474, 330)))
W = sum(o.width for o in out); s = Image.new('RGB', (W, out[0].height), (60, 160, 60)); x = 0
for o in out: s.paste(o, (x, 0), o); x += o.width
s.save(sys.argv[1])

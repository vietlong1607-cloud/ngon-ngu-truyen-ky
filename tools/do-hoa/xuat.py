"""Xuất ảnh vẽ sang webp nhẹ cho game + js/do-hoa.js (toạ độ lớp).
python xuat.py
Ra: img/nv/{g}{k}.webp (thân + kiểu tóc k, tóc màu xám để nhuộm), img/nv/{g}{k}-t.webp (mặt nạ tóc), img/nv/{g}{k}-d.webp (mặt nạ da)
    img/do/{id}-{g}.webp (lớp mặc, đã cắt), img/do/{id}.webp (ảnh món 256px), img/canh/pho.webp, sap.webp
"""
import os, sys, json, colorsys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from danh_sach import I, G
from tach import tach
H = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(H, 'raw'); LOP = os.path.join(H, 'lop')
APP = os.path.abspath(os.path.join(H, '..', '..'))
S = 2  # thu nhỏ 1248x1872 -> 624x936 (12/12: 416 bị phóng ~3 lần trên điện thoại nên viền sạn)
W, Hh = 1248 // S, 1872 // S
for d in ('img/nv', 'img/do', 'img/canh'): os.makedirs(os.path.join(APP, d), exist_ok=True)
BASE = {'f': os.path.join(RAW, 'base-nu-0.png'), 'm': os.path.join(RAW, 'base-nam-0.png')}

def small(im): return im.resize((W, Hh), Image.LANCZOS)
def save(im, rel, q=82): im.save(os.path.join(APP, rel), 'WEBP', quality=q, method=6); return rel
def maskimg(m, r=2.2):
    from scipy import ndimage
    m = m.astype(bool); lab, n = ndimage.label(~m)  # lấp lỗ nhỏ trong mặt nạ (chấm sạn)
    if n > 1:
        sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); m = m | np.isin(lab, 1 + np.nonzero(sz < 300)[0])
    lab, n = ndimage.label(m)  # bỏ mảnh lẻ
    if n > 1:
        sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); m = np.isin(lab, 1 + np.nonzero(sz >= max(300, sz.max() * 0.01))[0])
    a = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    o = Image.new('RGBA', a.size, (255, 255, 255, 0)); o.putalpha(a); return o
# A46/T7: viền lớp mặc: bỏ chấm lẻ, lấp lỗ li ti, làm mềm mép 1-2px (ở khổ xuất) và ăn bớt viền nền dính
def lam_muot(A):
    from scipy import ndimage
    m = A > 40; lab, n = ndimage.label(m)
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1)); A = np.where(np.isin(lab, 1 + np.nonzero(sz >= max(400, sz.max() * 0.004))[0]), A, 0)
    holes = ndimage.binary_fill_holes(A > 40) & (A <= 40)
    lab, n = ndimage.label(holes)
    if n:
        sz = ndimage.sum(holes, lab, range(1, n + 1)); small_h = np.isin(lab, 1 + np.nonzero(sz < 120)[0])
        A = np.where(small_h, 255, A)
    A = np.where(A < 24, 0, A).astype(np.float32)
    soft = np.asarray(Image.fromarray(A.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32)
    return np.minimum(A, soft * 1.15).clip(0, 255)

out = {'size': [W, Hh], 'hair': {}, 'wear': {}, 'icon': {}}
# Thân + tóc + mặt nạ
LONG_TOC = {'f0'}  # tóc dài buông qua ngực: sửa tới ngực; kiểu khác chỉ sửa vùng đầu (áp toàn thân làm đen viền vai áo, đã thử 12/12)
for g in 'fm':
    b = np.asarray(Image.open(BASE[g]).convert('RGBA')).astype(int)
    for k in range(4):
        p = os.path.join(RAW, f'hair-{g}{k}.png')
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGBA'); a = np.asarray(im).astype(int)
        rgb = a[..., :3] / 255.0; mx = rgb.max(-1); mn = rgb.min(-1); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
        ys = np.nonzero(a[..., 3] > 128)[0]; top, bot = ys.min(), ys.max(); hgt = bot - top
        diff = np.abs(a[..., :3] - b[..., :3]).sum(-1)
        yy = np.arange(a.shape[0])[:, None]
        # tóc = điểm xám/bạc (ít màu) khác thân gốc (tóc gốc đen, hoặc đè lên da/nền); mắt, mày, áo xám giữ nguyên nên không dính
        hair = (a[..., 3] > 60) & (sat < 0.2) & ((diff > 30) | (b[..., 3] < 60)) & (yy < top + hgt * 0.56)
        from scipy import ndimage
        # bóng tóc ấm (bão hoà cao hơn) cạnh vùng tóc chắc chắn: nới dần 3 vòng
        loose = (a[..., 3] > 60) & (sat < 0.38) & ((diff > 30) | (b[..., 3] < 60)) & (yy < top + hgt * 0.56)
        for _ in range(3): hair = hair | (ndimage.binary_dilation(hair, iterations=6) & loose)
        hair = ndimage.binary_closing(hair, iterations=4)
        # A54: sợi tóc xám sát má/cằm còn sót (vệt xám khi nhuộm): điểm ít màu, khác thân gốc, nằm trong 30px quanh tóc
        near = ndimage.binary_dilation(hair, iterations=30)
        left = (a[..., 3] > 60) & (sat < 0.3) & (diff > 18) & near & (yy < top + hgt * 0.2) & ~hair  # chỉ vùng đầu, không ăn vào vai áo xám
        hair = ndimage.binary_closing(hair | left, iterations=2)
        if True:
            # A55: tóc dài xám buông đè áo xám: độ lệch nhỏ + nhiễu → làm mượt độ lệch, chỉ nhận điểm ít màu sát tóc, nối sợi theo DỌC.
            # Chỉ cho kiểu tóc dài (LONG_TOC), không áp toàn bộ: lần thử chung làm loang đen áo nam (soát bằng soat_toc.py).
            ds = ndimage.gaussian_filter(diff.astype(float), 2.5)
            vung = yy < top + hgt * (0.56 if g + str(k) in LONG_TOC else 0.16)
            gray = (a[..., 3] > 60) & (sat < 0.22) & (ds > 16) & vung
            for _ in range(5): hair = hair | (ndimage.binary_dilation(hair, iterations=4) & gray)
            # sợi tóc mỏng pha màu da (cạnh má, cổ): ấm hơn nhưng lệch nhiều so với thân gốc
            warm = (a[..., 3] > 60) & (sat < 0.34) & (ds > 40) & vung
            for _ in range(4): hair = hair | (ndimage.binary_dilation(hair, iterations=3) & warm)
            # sợi tóc bạc mỏng nằm trên má (f3): ánh da xuyên qua nên sat ~0.4-0.5, nhưng lệch thân gốc rất nhiều (da thật lệch <20)
            cheek = (a[..., 3] > 60) & (sat < 0.55) & (ds > 60) & vung
            for _ in range(4): hair = hair | (ndimage.binary_dilation(hair, iterations=3) & cheek)
            vert = ndimage.binary_closing(hair, structure=np.ones((21, 3), bool))
            hair = (hair | (vert & (sat < 0.25) & vung)) & (a[..., 3] > 60)
            # lấp khuyết mép trong lọn tóc: closing tròn nhưng chỉ nhận điểm tóc đã đổi so với thân gốc (da/áo nguyên vẹn không bị tô)
            yy2, xx2 = np.ogrid[-9:10, -9:10]; disk = (xx2 ** 2 + yy2 ** 2) <= 81
            # lỗ kín nhỏ giữa vùng tóc (bóng tối sát tai, f3) → lấp; mặt hở phía cằm nên không bị lấp
            holes = ndimage.binary_fill_holes(hair) & ~hair; hl, hn = ndimage.label(holes)
            if hn:
                hs = ndimage.sum(np.ones_like(hl), hl, range(1, hn + 1)); hair = hair | np.isin(hl, 1 + np.nonzero(hs < hair.sum() * 0.03)[0])
            hair = hair | (ndimage.binary_closing(hair, structure=disk, iterations=2) & (ds > 20) & ((sat < 0.28) | (g + str(k) in LONG_TOC)) & vung & (a[..., 3] > 60))  # sat<0.28: không lấp vào da trán (thân gốc có chân tóc khác nên da trán cũng lệch)
        lab, n = ndimage.label(hair)
        if n > 1:
            sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); hair = np.isin(lab, 1 + np.nonzero(sz >= sz.max() * 0.03)[0])
        # da: hơi cam, đủ sáng, không phải tóc
        hh = np.zeros_like(mx)
        r, gg, bb = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        skin = (a[..., 3] > 60) & (sat > 0.15) & (r > gg) & (gg >= bb * 0.85) & (mx > 0.3) & ~hair
        save(small(im), f'img/nv/{g}{k}.webp')
        save(small(maskimg(hair)), f'img/nv/{g}{k}-t.webp', 70)
        save(small(maskimg(skin)), f'img/nv/{g}{k}-d.webp', 70)
        out['hair'][f'{g}{k}'] = 1
# Lớp mặc
ONLY_NV = len(sys.argv) > 1 and sys.argv[1] == 'nv'
if ONLY_NV: sys.exit(0)
CHI = set(os.environ.get('CHI', '').split(',')) - {''}  # CHI=i95,i61 chỉ xuất lại vài món (giữ toạ độ món khác)
if CHI:
    old = open(os.path.join(APP, 'js', 'do-hoa.js'), encoding='utf-8').read(); old = json.loads(old[old.index('{'):old.rindex('}') + 1])
    out['wear'] = old['wear']; out['icon'] = old['icon']; out['hair'] = old['hair']
for it in ([] if ONLY_NV else I):
    if it['s'] == 'd' or (CHI and it['id'] not in CHI): continue
    for g in 'fm':
        p = os.path.join(RAW, f'w-{it["id"]}-{g}.png')
        if not os.path.exists(p): continue
        lp = os.path.join(LOP, f'w-{it["id"]}-{g}.png'); tach(BASE[g], p, lp)
        L = Image.open(lp).convert('RGBA'); A = np.asarray(L.getchannel('A')).copy()
        ba = np.asarray(Image.open(BASE[g]).getchannel('A')); ys = np.nonzero(ba > 128)[0]; top, hgt = ys.min(), ys.max() - ys.min()
        from scipy import ndimage
        if it['s'] == 'hat':  # mũ: bỏ mảnh mặt lệch vài px = vùng mặt dưới chân mày; tua rua hai bên mặt giữ lại
            # Máy vẽ lại cả nửa mặt dưới vành (bóng râm trùng màu mũ rơm) → không lọc được bằng màu.
            # Cách chốt: (1) lấp chỗ mũ đen trùng tóc đen bằng alpha ảnh sửa ở điểm KHÔNG giống da/tóc,
            # (2) khoét bầu dục vùng mặt dưới chân mày để lộ mặt gốc, (3) mũ không đen thì bỏ điểm giống tóc đen.
            EA = np.asarray(Image.open(p).convert('RGBA')); E = EA[..., :3].astype(np.float32)
            B0 = np.asarray(Image.open(BASE[g]).convert('RGB')).astype(np.float32); cx = A.shape[1] // 2
            y1 = int(top + hgt * 0.24); y0 = int(top + hgt * (0.09 if g == 'f' else 0.066))
            skin = B0[int(top + hgt * 0.1):int(top + hgt * 0.12), cx - 40:cx + 40].reshape(-1, 3).mean(0)
            e = E[:y1]; lum = e.mean(2); sat = np.ptp(e, 2)
            skinlike = (np.linalg.norm(e - skin, axis=2) < 45) | (np.linalg.norm(e - np.array([145, 85, 65]), axis=2) < 40)
            hairlike = (lum < 70) & (sat < 40) & (e[..., 0] >= e[..., 1] - 4)
            out_head = (EA[:y1, :, 3] > 200) & (ba[:y1] < 30)
            dark_hat = out_head.sum() > 300 and (lum[out_head] < 70).mean() > 0.4
            add = (EA[:y1, :, 3] > 60) & ~skinlike & (dark_hat | ~hairlike); add[int(top + hgt * 0.14):] = False
            H = np.maximum(A[:y1], np.where(add, EA[:y1, :, 3], 0))
            if not dark_hat: H[hairlike] = 0
            yy, xx = np.mgrid[:y1, :A.shape[1]]; ry = (y1 - y0)
            H[(yy > y0) & (((xx - cx) / (108 if g == 'f' else 118)) ** 2 + ((yy - y0) / ry) ** 2 < 1)] = 0
            keep = ndimage.binary_opening(H > 40, iterations=2); lab, nlab = ndimage.label(keep)
            if nlab:
                sz = ndimage.sum(keep, lab, range(1, nlab + 1)); keep = np.isin(lab, 1 + np.nonzero(sz >= max(250, sz.max() * 0.02))[0])
                lab2, n2 = ndimage.label(keep)  # mảng nào toàn màu da (trán lệch) thì bỏ
                if n2:
                    sk2 = skinlike | ((e[..., 0] > e[..., 1]) & (e[..., 1] > e[..., 2]) & (e[..., 0] - e[..., 2] > 35) & (e[..., 0] - e[..., 2] < 110) & (lum > 120))
                    fr = ndimage.mean(sk2, lab2, range(1, n2 + 1)); sz2 = ndimage.sum(keep, lab2, range(1, n2 + 1)); fr[np.argmax(sz2)] = 0; keep &= ~np.isin(lab2, 1 + np.nonzero(fr > 0.8)[0])
            A[:y1] = np.where(keep, H, 0); A[y1:] = 0
        if it['s'] in ('top', 'bot', 'dress', 'back'):  # áo quần: lấp lỗ kín (vải gần màu da/nền bị tách hụt)
            filled = ndimage.binary_fill_holes(A > 40)
            E = np.asarray(Image.open(p).convert('RGBA'))
            A = np.where(filled & (A <= 40), E[..., 3], A)
        if it['s'] == 'dress':  # A48: đầm vải màu da bị tách thủng (i95): lấp kín trong bóng đầm bằng màu ảnh vẽ
            M = ndimage.binary_fill_holes(ndimage.binary_closing(A > 40, iterations=14))
            hole = M & (A <= 200)
            if hole.any():
                R0 = np.asarray(Image.open(p).convert('RGB')); Lr = np.asarray(L).copy()
                Lr[hole, :3] = R0[hole]; L = Image.fromarray(Lr, 'RGBA'); A = np.where(hole, 255, A)
        A = lam_muot(A)
        L.putalpha(Image.fromarray(A.astype(np.uint8)))
        l = small(L); bb = l.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        if not bb: continue
        save(l.crop(bb), f'img/do/{it["id"]}-{g}.webp')
        out['wear'][f'{it["id"]}-{g}'] = list(bb[:2])
# Ảnh món
for it in I:
    p = os.path.join(RAW, f'icon-{it["id"]}.png')
    if not os.path.exists(p):  # chưa vẽ được ảnh món: lấy chính lớp mặc (cùng nét vẽ) làm ảnh tạm
        p = os.path.join(LOP, f'w-{it["id"]}-f.png')
        if not os.path.exists(p): continue
    im = Image.open(p).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox() or (0, 0, *im.size)
    im = im.crop(bb); side = max(im.size); c = Image.new('RGBA', (side, side), (0, 0, 0, 0)); c.alpha_composite(im, ((side - im.width) // 2, (side - im.height) // 2))
    save(c.resize((256, 256), Image.LANCZOS), f'img/do/{it["id"]}.webp', 80); out['icon'][it['id']] = 1
# Cảnh
for n in ('pho', 'sap'):
    p = os.path.join(RAW, f'scene-{n}.png')
    if os.path.exists(p):
        im = Image.open(p).convert('RGB'); im = im.resize((720, int(720 * im.height / im.width)), Image.LANCZOS); save(im, f'img/canh/{n}.webp', 78)
for gid, _ in G:
    p = os.path.join(RAW, f'icon-{gid}.png')
    if os.path.exists(p):
        im = Image.open(p).convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); im = im.crop(bb)
        side = max(im.size); c = Image.new('RGBA', (side, side), (0, 0, 0, 0)); c.alpha_composite(im, ((side - im.width) // 2, (side - im.height) // 2))
        save(c.resize((256, 256), Image.LANCZOS), f'img/do/{gid}.webp', 80)
out['items'] = [{k: v for k, v in dict(id=it['id'], r=it['r'], s=it['s'], n=it['vi'], zh=it['zh'], nm=it['vim']).items() if v} for it in I]
js = '// Máy tự sinh từ tools/do-hoa/xuat.py, đừng sửa tay. Toạ độ lớp mặc trên khung ' + f'{W}x{Hh}' + '\nexport const DH = ' + json.dumps(out, ensure_ascii=False) + ';\n'
open(os.path.join(APP, 'js', 'do-hoa.js'), 'w', encoding='utf-8').write(js)
tot = sum(os.path.getsize(os.path.join(dp, f)) for d in ('img/nv', 'img/do', 'img/canh') for dp, _, fs in os.walk(os.path.join(APP, d)) for f in fs)
print('hair', len(out['hair']), 'wear', len(out['wear']), 'icon', len(out['icon']), 'tong KB', tot // 1024)

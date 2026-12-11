# CANH BAO (A44): CLI LUON TRU DIEM (~16/anh). Lo moi: ve bang 4x4 tren web Dreamina Seedream 5.5 khong gioi han (0 diem) roi cat bang code.
"""Vẽ hàng loạt bằng Dreamina CLI (Seedream 5.5), bỏ qua file đã có. Tốn điểm (~16/ảnh): anh Long cho phép 11/12.
python run.py hair|wear|icon|scene [id...]
"""
import json, os, subprocess, sys, re
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
from danh_sach import I, TIER, G

D = r'E:\Claude-LamViec\tools\dreamina-cli\dreamina-canvas.exe'
P = 'c467f6ff-503a-412b-b5a5-3852325e3ab2'
H = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(H, 'raw')
REF = {'along': '7b41f192-d17a-47da-82b7-35f27e550a66', 'sap': 'e79c2e98-18b7-4d87-9fc5-28435d503370'}
IDS = os.path.join(H, 'ids.json')

def cli(*a):
    r = subprocess.run([D, *a, '--format', 'json'], capture_output=True, text=True, encoding='utf-8')
    try: return json.loads(r.stdout)
    except Exception: return {'ok': False, 'raw': r.stdout + r.stderr}

def upload(path):
    ids = json.load(open(IDS)) if os.path.exists(IDS) else {}
    if path in ids: return ids[path]
    j = cli('resource', 'upload', '--file', path, '--project-id', P, '--non-interactive')
    ids[path] = j['data']['resourceId']; json.dump(ids, open(IDS, 'w'), indent=1)
    return ids[path]

def obj(f):  # chỉ lấy tên vật, bỏ đoạn 'đeo ở đâu/cầm thế nào' để ảnh món không vẽ kèm tay
    return re.sub(r'\s+(on|in|at|held|tucked|worn|around|over)\b.*$', '', f.split(',')[0])

def gen(out, prompt, refs=(), ratio='2:3', bg='transparent'):
    if os.path.exists(out): return 'skip ' + out
    a = ['node', 'create', 'image', '--project-id', P, '--model', 'seedream_5.5', '--ratio', ratio, '--resolution', '1.5K',
         '--count', '1', '--background', bg, '--run', '--yes', '--non-interactive', '--title', os.path.basename(out)[:60]]
    if refs:
        a += ['--mode', 'i2i']
        for r in refs: a += ['--resource-source', f'{r}@{P}']; prompt = '{{res:%s}} ' % r + prompt
    else: a += ['--mode', 't2i']
    a += ['--prompt', prompt]
    for _ in range(2):
        j = cli(*a)
        if j.get('ok'): break
    if not j.get('ok'): return 'LOI ' + out + ' ' + str(j)[:300]
    sid = j['data']['submission']['submitId']
    w = cli('operation', 'wait', sid, '--project-id', P)
    ids = re.findall(r'"resourceId":\s*"([0-9a-f-]{36})"', json.dumps(w.get('data', {})))
    if not w.get('ok') or not ids: return 'LOI wait ' + out + ' ' + str(w)[:300]
    cli('resource', 'download', ids[-1], '--project-id', P, '--output', out)
    return 'OK ' + out

KEEP = ('Edit this exact image. Keep the person, face, expression, body, pose, proportions, position, scale, framing, lighting and '
        'hand-painted art style exactly identical and pixel aligned. ')
BASE = {'f': os.path.join(RAW, 'base-nu-0.png'), 'm': os.path.join(RAW, 'base-nam-0.png')}
REST = {'f': 'the plain grey tank top and grey shorts', 'm': 'the plain grey t-shirt and grey shorts'}
HAIR = {'f': ['long straight hair falling past the shoulders to the chest', 'a high ponytail', 'a neat high bun', 'a chin-length bob with bangs'],
        'm': ['short neat crew cut hair', 'side-parted medium short hair', 'textured spiky quiff hair', 'soft wavy medium hair']}

def wear_prompt(it, g):
    desc = it[g]; s = it['s']; tier = TIER[it['r']]
    if s in ('top',): ch = f'Only change the top: replace the upper garment with {desc}, {tier}. Keep the grey shorts, bare feet and hair unchanged.'
    elif s == 'bot': ch = f'Only change the lower garment: replace the grey shorts with {desc}, {tier}. Keep the grey upper garment, bare feet and hair unchanged.'
    elif s == 'dress': ch = f'Replace {REST[g]} with {desc}, {tier}. Keep bare feet and hair unchanged.'
    elif s == 'shoe': ch = f'Only add {desc} on the feet, {tier}. Keep all clothing and hair unchanged.'
    else: ch = f'Only add {desc}, {tier}. Keep {REST[g]}, bare feet and hair unchanged.'
    return KEEP + ch + ' Transparent background, no shadow, no text.'

def jobs(kind, only):
    J = []
    if kind == 'hair':
        for g in 'fm':
            for k, h in enumerate(HAIR[g]):
                J.append((os.path.join(RAW, f'hair-{g}{k}.png'), KEEP + f'Only change the hairstyle to {h}, hair color light ash silver grey. Keep all clothing unchanged. Transparent background, no shadow, no text.', [upload(BASE[g])]))
    for it in I:
        if only and it['id'] not in only: continue
        if kind == 'wear' and it['s'] != 'd':
            for g in 'fm':
                J.append((os.path.join(RAW, f'w-{it["id"]}-{g}.png'), wear_prompt(it, g), [upload(BASE[g])]))
        if kind == 'icon':
            J.append((os.path.join(RAW, f'icon-{it["id"]}.png'),
                       f'A single game item illustration of {obj(it["f"])}, {TIER[it["r"]]}. Hand-painted semi-realistic painterly game art, warm golden light from the upper left, soft shading, '
                       'three-quarter view, centered with margin, isolated object on a transparent background, no person, no hands, no arm, no wrist, no mannequin, no text, no letters, no watermark.', [], '1:1'))
    if kind == 'gift':
        for gid, d in G:
            J.append((os.path.join(RAW, f'icon-{gid}.png'),
                       f'A single game item illustration of {d}. Hand-painted semi-realistic painterly game art, warm golden light from the upper left, soft shading, '
                       'three-quarter view, centered with margin, isolated object on a transparent background, no person, no hands, no arm, no wrist, no mannequin, no text, no letters, no watermark.', [], '1:1'))
    if kind == 'scene':
        J.append((os.path.join(RAW, 'scene-pho.png'), open(os.path.join(H, 'p-pho.txt'), encoding='utf-8').read(), [REF['sap']], '9:16', 'opaque'))
        J.append((os.path.join(RAW, 'scene-sap.png'), open(os.path.join(H, 'p-sap.txt'), encoding='utf-8').read(), [REF['sap']], '9:16', 'opaque'))
    return J

if __name__ == '__main__':
    kind = sys.argv[1]; only = set(sys.argv[2:])
    J = jobs(kind, only)
    with ThreadPoolExecutor(int(os.environ.get("LUONG","2"))) as ex:
        for r in ex.map(lambda j: gen(*j), J): print(r, flush=True)



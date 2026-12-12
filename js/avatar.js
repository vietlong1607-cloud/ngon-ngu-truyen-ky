// Nhân vật người chơi (spec 003): ảnh vẽ Dreamina ghép lớp trên canvas.
// Thân + kiểu tóc (tóc vẽ màu xám để nhuộm), mặt nạ da/tóc để đổi màu; đồ mặc là lớp cắt sẵn (img/do/<id>-<g>.webp).
import { DH } from './do-hoa.js?v=24';

// Da: 3 màu thật + 7 cầu vồng; tóc: đen, nâu + 7 cầu vồng (anh Long chốt 11/12, chỉ dùng ở nhân vật)
const RAIN = [['#D8443A', 'Đỏ'], ['#E8893A', 'Cam'], ['#E9C64A', 'Vàng'], ['#4FA05A', 'Lục'], ['#3F7FD0', 'Lam'], ['#3B3F9E', 'Chàm'], ['#8A4FB8', 'Tím']];
export const SKIN = [{ c: '#F2D3B6', n: 'Da sáng', t: '' }, { c: '#D8A57E', n: 'Bánh mật', t: '#E9C9AE' }, { c: '#9A6A47', n: 'Da nâu', t: '#B98E70' },
  ...RAIN.map(([c, n]) => ({ c, n: 'Da ' + n.toLowerCase(), t: c, mode: 'color' }))];
export const HAIRC = [{ c: '#1E1612', n: 'Đen' }, { c: '#5A3420', n: 'Nâu' }, ...RAIN.map(([c, n]) => ({ c, n }))];
export const HAIR = { f: ['Dài thẳng', 'Đuôi ngựa', 'Búi cao', 'Ngắn bob'], m: ['Ngắn gọn', 'Rẽ ngôi', 'Vuốt dựng', 'Xoăn nhẹ'] };
// Bộ đồ khởi đầu chọn ở màn tạo nhân vật (đồ Thường, tặng luôn)
export const STARTER = [
  { n: 'Áo bà ba', ids: ['i80', 'i72', 'i11'] },
  { n: 'Sơ mi caro', ids: ['i75', 'i3', 'i77'] },
  { n: 'Áo phông', ids: ['i1', 'i73', 'i10'] },
];
export const DEFAULT_ME = { g: 'f', h: 0, hc: 0, s: 0, st: 0 };
export const SLOTS = { top: 'Áo', bot: 'Quần váy', dress: 'Bộ liền', shoe: 'Giày', hat: 'Mũ tóc', face: 'Mặt', neck: 'Cổ', hand: 'Tay', back: 'Lưng', lip: 'Môi' };
const ORDER = ['bot', 'dress', 'shoe', 'top', 'neck', 'back', 'lip', 'face', 'hand', 'hat'];
const [W, H] = DH.size;

const imgs = new Map();
const V = new URL(import.meta.url).search; // A53: ảnh lớp theo số phiên bản
function load(src) {
  if (!imgs.has(src)) imgs.set(src, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src + V; }));
  return imgs.get(src);
}
function cv() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
// tô màu vào vùng mặt nạ: lấy ảnh gốc trong vùng, trộn màu (multiply giữ sáng tối, color đổi hẳn sắc)
function tint(base, mask, color, mode) {
  const a = cv(), x = a.getContext('2d');
  x.drawImage(base, 0, 0, W, H); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0, W, H);
  x.globalCompositeOperation = mode; x.fillStyle = color; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0, W, H);
  return a;
}
const cache = new Map();
// worn: { slot: itemId }
export async function composeMe(me, worn = {}) {
  me = { ...DEFAULT_ME, ...me };
  if (!worn.shoe) worn = { ...worn, shoe: 'i11' }; // không bao giờ đi chân đất: chưa có giày thì đi dép quai hậu
  const key = JSON.stringify([me.g, me.h, me.hc, me.s, worn]);
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const k = me.g + (me.h % 4), dir = 'img/nv/';
    const [b, mt, md] = await Promise.all([load(dir + k + '.webp'), load(dir + k + '-t.webp'), load(dir + k + '-d.webp')]);
    const c = cv(), x = c.getContext('2d');
    if (!b) return '';
    x.drawImage(b, 0, 0, W, H);
    const sk = SKIN[me.s] || SKIN[0];
    if (sk.t && md) x.drawImage(tint(b, md, sk.t, sk.mode || 'multiply'), 0, 0);
    const hc = HAIRC[me.hc] || HAIRC[0];
    const hairLayer = mt ? tint(b, mt, hc.c, 'multiply') : null;
    if (hairLayer) x.drawImage(hairLayer, 0, 0);
    const slots = ORDER.filter((s) => worn[s] && !(s === 'top' && worn.dress && 0) && !((s === 'bot') && worn.dress));
    const ls = await Promise.all(slots.map((s) => load(`img/do/${worn[s]}-${me.g}.webp`)));
    slots.forEach((s, i) => { const off = DH.wear[`${worn[s]}-${me.g}`]; if (ls[i] && off) x.drawImage(ls[i], off[0], off[1]); });
    // tóc dài buông trước ngực: vẽ lại phần tóc vùng vai-ngực đè lên áo
    // A55: dải cũ dừng ở 42% thân → tóc dài bị cắt ngang ngực; mặt nạ tóc chỉ tới 56% nên vẽ hết tới đó
    if (hairLayer && slots.length) x.drawImage(hairLayer, 0, H * 0.17, W, H * 0.41, 0, H * 0.17, W, H * 0.41);
    return c.toDataURL('image/webp', 0.85);
  })();
  cache.set(key, p);
  return p;
}
// HTML chèn vào trang: <img> tự vẽ khi được gắn vào trang. crop 'head' = chỉ phần đầu vai.
export function meHTML(me, worn = {}, crop = 'full') {
  return `<img class="me-img me-${crop}" alt="Nhân vật của bạn" data-me="${encodeURIComponent(JSON.stringify({ me, worn }))}">`;
}
async function paint(el) {
  const d = el.dataset.me; if (!d || el.dataset.done === d) return;
  el.dataset.done = d;
  const { me, worn } = JSON.parse(decodeURIComponent(d));
  const url = await composeMe(me, worn);
  if (el.dataset.me !== d) return;
  if (el.classList.contains('me-head')) {
    // ảnh đã ghép là data URL: nạp thẳng, không gắn số phiên bản (gắn vào là hỏng ảnh, mặt tròn trống)
    const i = await new Promise((ok) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => ok(null); m.src = url; }); if (!i) return;
    const c = document.createElement('canvas'), s = Math.round(W * 0.5);
    c.width = s; c.height = s; c.getContext('2d').drawImage(i, (W - s) / 2, 0, s, s, 0, 0, s, s);
    el.src = c.toDataURL('image/webp', 0.85);
  } else el.src = url;
}
export function paintAll(root = document) { root.querySelectorAll('img.me-img').forEach(paint); }
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
  new MutationObserver(() => paintAll()).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-me'] });
}

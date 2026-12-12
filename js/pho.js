// spec 002 FR-10: Phố chợ sống = trang chủ. Nền vẽ tay img/canh/pho.webp (720x1280), chạm để nhân vật đi,
// hàng xóm có bóng lời Trung + pinyin + Việt, 5 điểm đến, ánh sáng theo giờ thật (không khoá giờ nào).
const IW = 720, IH = 1280;
const V = new URL(import.meta.url).search;
// toạ độ theo ảnh gốc: lb = chân nhãn, w = chỗ nhân vật đứng trước cửa
export const SPOTS = [
  { id: 'sap', vi: 'Sạp của em', zh: '我的店', lb: [165, 560], w: [250, 870] },
  { id: 'si', vi: 'Chợ sỉ', zh: '批发市场', lb: [190, 292], w: [325, 485] },
  { id: 'toc', vi: 'Tiệm tóc', zh: '理发店', lb: [468, 392], w: [430, 625] },
  { id: 'phong', vi: 'Phòng riêng', zh: '我的房间', lb: [615, 205], w: [535, 640] },
  { id: 'vui', vi: 'Khu vui chơi', zh: '游乐场', lb: [600, 742], w: [470, 900] },
];
const LANTERNS = [[297, 80], [325, 100], [360, 115], [398, 125], [437, 130], [475, 130], [513, 128], [550, 150], [310, 185], [362, 192], [415, 192], [478, 178], [296, 278], [190, 585], [22, 705], [555, 615], [585, 662], [612, 662], [642, 680], [678, 705], [705, 725], [538, 240], [606, 290], [655, 250]];
const NPC_AT = []; // anh Long 12/12: phố không có người phụ đứng (A Long chỉ hiện mặt tròn lúc hướng dẫn/tin nhắn)
const LINES = {
  sang: [['早上好！', 'zǎo shang hǎo!', 'Chào buổi sáng!'], ['今天天气很好。', 'jīn tiān tiān qì hěn hǎo.', 'Hôm nay trời đẹp quá.'], ['你吃饭了吗？', 'nǐ chī fàn le ma?', 'Ăn sáng chưa đấy?']],
  trua: [['中午好！', 'zhōng wǔ hǎo!', 'Chào buổi trưa!'], ['我想喝茶。', 'wǒ xiǎng hē chá.', 'Tôi muốn uống trà.'], ['这件衣服多少钱？', 'zhè jiàn yī fu duō shao qián?', 'Áo này bao nhiêu tiền?']],
  toi: [['下午好！', 'xià wǔ hǎo!', 'Chào buổi chiều!'], ['明天见！', 'míng tiān jiàn!', 'Mai gặp nhé!'], ['你的店很好看。', 'nǐ de diàn hěn hǎo kàn.', 'Sạp của em đẹp ghê.']],
  dem: [['夜市开了！', 'yè shì kāi le!', 'Chợ đêm mở rồi!'], ['我们去吃饭吧。', 'wǒ men qù chī fàn ba.', 'Mình đi ăn đi.'], ['太晚了，我要回家。', 'tài wǎn le, wǒ yào huí jiā.', 'Muộn rồi, tôi về nhà đây.']],
  all: [['你好！', 'nǐ hǎo!', 'Xin chào!'], ['便宜一点吧！', 'pián yi yì diǎn ba!', 'Bớt chút đi mà!'], ['我很喜欢你的衣服。', 'wǒ hěn xǐ huan nǐ de yī fu.', 'Tôi thích áo của em lắm.']],
};
export const PHASE = {
  sang: { vi: 'Sáng', zh: '早上', ic: '☀️' }, trua: { vi: 'Trưa', zh: '中午', ic: '🌤' },
  toi: { vi: 'Chiều', zh: '下午', ic: '🌇' }, dem: { vi: 'Chợ đêm', zh: '夜市', ic: '🏮' },
};
const GIO = new URLSearchParams(location.search).get('gio'); // soát giờ: ?gio=20
export function phase(h = GIO != null ? +GIO : new Date().getHours()) { return h >= 5 && h < 10 ? 'sang' : h >= 10 && h < 15 ? 'trua' : h >= 15 && h < 19 ? 'toi' : 'dem'; }

let P = null;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// đường đi được: hẹp ở xa, rộng ở gần
const Y0 = 440, Y1 = 1040;
function clampWalk(x, y) {
  y = Math.max(Y0, Math.min(Y1, y)); const k = (y - Y0) / (Y1 - Y0);
  const lo = 300 + (120 - 300) * k, hi = 455 + (575 - 455) * k;
  return [Math.max(lo, Math.min(hi, x)), y];
}
const hOf = (y) => 0.075 + (0.27 - 0.075) * Math.max(0, Math.min(1, (y - Y0) / (Y1 - Y0))); // cao theo xa gần (phần của ảnh)

export function initPho({ onSpot, say }) {
  const box = document.createElement('div');
  box.id = 'pho';
  box.innerHTML = `<div class="ph-stage"><div class="ph-world">
      <img class="ph-bg" src="img/canh/pho.webp${V}" alt="" draggable="false">
      <div class="ph-tint"></div>
      <div class="ph-glow">${LANTERNS.map(([x, y]) => `<i style="left:${(x / IW) * 100}%;top:${(y / IH) * 100}%"></i>`).join('')}</div>
      ${NPC_AT.map((p, i) => `<div class="ph-npc" data-n="${i}"></div>`).join('')}
      <div class="ph-light"></div>
      <div class="ph-me"></div>
      ${SPOTS.map((s) => `<button class="ph-spot" data-spot="${s.id}" style="left:${(s.lb[0] / IW) * 100}%;top:${(s.lb[1] / IH) * 100}%;z-index:300"><span class="lb">${esc(s.vi)}<small>${s.zh}</small></span><span class="pin"></span></button>`).join('')}
    </div></div>`;
  document.getElementById('world').after(box);
  P = { box, world: box.querySelector('.ph-world'), stage: box.querySelector('.ph-stage'), me: box.querySelector('.ph-me'), pos: [250, 900], s: 1, onSpot, say, pend: null, sayT: 0, k: 0, visible: false };
  P.world.addEventListener('click', (e) => {
    const sp = e.target.closest('.ph-spot');
    if (sp) { const s = SPOTS.find((x) => x.id === sp.dataset.spot); walkTo(s.w[0], s.w[1], () => onSpot(s.id)); return; }
    const np = e.target.closest('.ph-npc');
    if (np) { talk(+np.dataset.n, true); return; }
    const r = P.world.getBoundingClientRect();
    const x = (e.clientX - r.left) / P.s, y = (e.clientY - r.top) / P.s;
    ring(x, y); walkTo(x, y);
  });
  addEventListener('resize', () => P.visible && layout());
  return true;
}
function ring(x, y) {
  const [cx, cy] = clampWalk(x, y), d = document.createElement('i'); d.className = 'ph-tap';
  d.style.left = (cx / IW) * 100 + '%'; d.style.top = (cy / IH) * 100 + '%'; P.world.appendChild(d); setTimeout(() => d.remove(), 650);
}
function put(el, x, y) { if (el === P.me) { P.world.style.setProperty('--mx', (x / IW) * 100 + '%'); P.world.style.setProperty('--my', (y / IH) * 100 + '%'); P.world.style.setProperty('--mh', hOf(y) * 100 + '%'); } el.style.left = (x / IW) * 100 + '%'; el.style.top = (y / IH) * 100 + '%'; el.style.height = hOf(y) * 100 + '%'; el.style.zIndex = 10 + Math.round(y / 10); }
function walkTo(x, y, then) {
  const [tx, ty] = clampWalk(x, y), [fx, fy] = P.pos, d = Math.hypot(tx - fx, ty - fy);
  clearTimeout(P.pend); P.pos = [tx, ty];
  const ms = Math.min(2200, Math.max(0, d / 0.32));
  if (d < 18) { put(P.me, tx, ty); then && then(); return; }
  P.me.classList.toggle('flip', tx < fx); P.me.classList.add('walk');
  P.me.style.transitionDuration = ms + 'ms'; put(P.me, tx, ty);
  P.pend = setTimeout(() => { P.me.classList.remove('walk'); then && then(); }, ms + 40);
}
function layout() {
  const sw = P.stage.clientWidth, sh = P.stage.clientHeight, s = Math.max(sw / IW, sh / IH);
  P.s = s; const ww = IW * s, wh = IH * s;
  Object.assign(P.world.style, { width: ww + 'px', height: wh + 'px', left: (sw - ww) / 2 + 'px', top: Math.min(0, (sh - wh) * 0.55) + 'px' });
  // nhãn không tràn mép, không chui dưới cột nút bên phải
  const hudB = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-b')) || 56;
  const dock = document.querySelector('.dock'), db = dock ? dock.getBoundingClientRect() : null;
  P.world.querySelectorAll('.ph-spot').forEach((b) => {
    const lb = b.querySelector('.lb'); lb.style.transform = '';
    const r = lb.getBoundingClientRect(), st = P.stage.getBoundingClientRect();
    let right = st.right - 8; if (db && r.top < db.bottom + 4 && r.bottom > db.top) right = Math.min(right, db.left - 6);
    let dx = 0; if (r.right > right) dx = right - r.right; if (r.left + dx < st.left + 8) dx = st.left + 8 - r.left;
    let dy = 0; if (r.top < hudB + 40) dy = hudB + 40 - r.top;
    if (dx || dy) lb.style.transform = `translate(${dx}px,${dy}px)`;
  });
}
function talk(i, tap) {
  const el = P.world.querySelector(`.ph-npc[data-n="${i}"]`); if (!el || !P.visible) return;
  const ph = phase(), pool = [...LINES[ph], ...LINES.all];
  const l = pool[(P.k++ + i * 3 + new Date().getMinutes()) % pool.length];
  document.querySelectorAll('.ph-say').forEach((x) => x.remove());
  const r = el.getBoundingClientRect(), b = document.createElement('div'); b.className = 'ph-say';
  b.innerHTML = `<span class="zh">${esc(l[0])}</span><span class="py">${esc(l[1])}</span><span class="vi">${esc(l[2])}</span>`;
  b.style.left = Math.max(104, Math.min(innerWidth - 104, r.left + r.width / 2)) + 'px';
  b.style.top = Math.max(110, r.top + r.height * 0.06) + 'px';
  b.onclick = () => P.say(l[0]);
  document.body.appendChild(b); setTimeout(() => b.remove(), tap ? 4200 : 3600);
  if (tap) P.say(l[0]);
}
function loop() {
  if (!P.visible || !NPC_AT.length) return;
  talk(P.k % NPC_AT.length, false);
  P.sayT = setTimeout(loop, 5200);
}
function applyTime() {
  const ph = phase(); P.box.className = 't-' + ph; P.box.dataset.ph = ph;
}
export function setPho({ me = '', npcs = [], names = {}, badges = {}, main = 'sap' }) {
  if (!P) return;
  if (P.me.dataset.k !== me) { P.me.dataset.k = me; P.me.innerHTML = me; maskSpk(P.me); }
  put(P.me, P.pos[0], P.pos[1]);
  P.world.querySelectorAll('.ph-npc').forEach((el, i) => { const h = npcs[i] || ''; if (el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; } put(el, NPC_AT[i][0], NPC_AT[i][1]); });
  P.world.querySelectorAll('.ph-spot').forEach((b) => {
    const id = b.dataset.spot, n = names[id], lb = b.querySelector('.lb');
    if (n) lb.innerHTML = `${esc(n[0])}<small>${esc(n[1])}</small>`;
    b.classList.toggle('main', id === main);
    let bd = b.querySelector('.bd'); if (badges[id]) { if (!bd) { bd = document.createElement('i'); bd.className = 'bd'; b.appendChild(bd); } bd.textContent = badges[id]; } else if (bd) bd.remove();
  });
  applyTime();
}
// vệt sáng lướt chỉ trên dáng nhân vật: lấy chính ảnh nhân vật làm khuôn
export function maskSpk(box) {
  const im = box.querySelector('.me-img'), s = box.querySelector('.glt.on-body s'); if (!im || !s) return;
  const fix = () => { if (im.src) s.style.webkitMaskImage = s.style.maskImage = 'url("' + im.src + '")'; };
  im.addEventListener('load', fix); fix();
}
export function placeAt(id) { const s = SPOTS.find((x) => x.id === id); if (P && s) { P.pos = clampWalk(s.w[0], s.w[1] + 30); P.me.style.transitionDuration = '0ms'; put(P.me, P.pos[0], P.pos[1]); } }
export function show(v) {
  if (!P) return;
  P.visible = v; P.box.style.visibility = v ? 'visible' : 'hidden'; document.body.classList.toggle('pho', v);
  if (v) document.body.classList.add('w2'); // dùng chung kiểu HUD + cột nút của cảnh 2D
  clearTimeout(P.sayT); if (!v) { document.querySelectorAll('.ph-say').forEach((x) => x.remove()); return; }
  applyTime(); requestAnimationFrame(layout); setTimeout(layout, 300); if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(layout));
  P.sayT = setTimeout(loop, 1500);
}

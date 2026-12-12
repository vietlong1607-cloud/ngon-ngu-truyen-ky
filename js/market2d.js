// Trang chủ "Đi buôn Quảng Châu": cảnh vẽ tay nhiều lớp (nền chợ + A Long) có chiều sâu.
// Cùng giao diện với town3d.js: initTown / setTown / show / cheer.
let R = null;

const TIER = (n) => (n >= 8 ? 3 : n >= 4 ? 2 : 1);

// --- Lớp sống của sạp: khách đi ngang, đèn lồng đung đưa, giá treo áo có thẻ giá chữ Hán (chỉ dùng chữ HSK 1)
// Màu theo bảng: gỗ #3C2C21, giấy #E2CBA1, đỏ #A8322A, ngọc #2F6B5A, đồng #B1916D
const WALKERS = [
  { d: 19, o: 2, s: 1, c: '#2A1E17', bag: '#A8322A' },
  { d: 24, o: 11, s: 0.86, c: '#33241B', bag: '#E2CBA1', r: 1 },
  { d: 28, o: 6, s: 0.92, c: '#241913', bag: 0 },
  { d: 22, o: 17, s: 0.8, c: '#2E2119', bag: '#2F6B5A', r: 1 },
  { d: 26, o: 9, s: 0.95, c: '#3A2618', bag: '#B1916D', vip: 1 },
];
function walker(c, bag) {
  return `<svg viewBox="0 0 40 104" aria-hidden="true"><g fill="${c}">
    <circle cx="20" cy="11" r="8"/><path d="M11.5 11c-.5-8 17.5-8 17 0-2-3.5-15-3.5-17 0z" fill="#1B130E"/>
    <path d="M11 24c0-4 4-6 9-6s9 2 9 6l2 32H9z"/>
    <g class="lg a"><rect x="12.5" y="54" width="6" height="44" rx="3"/></g><g class="lg b"><rect x="21.5" y="54" width="6" height="44" rx="3" fill="#2A1E17"/></g>
    <g class="ar"><rect x="6" y="24" width="5.5" height="28" rx="2.7"/></g></g>
    ${bag ? `<g class="ar"><path d="M30 44h9l-1 15h-7z" fill="${bag}"/><path d="M32 44c0-4 5-4 5 0" fill="none" stroke="${bag}" stroke-width="1.5"/></g>` : ''}</svg>`;
}
function lantern() {
  return `<svg viewBox="0 0 60 120" aria-hidden="true"><path d="M30 0v18" stroke="#2A1E17" stroke-width="2"/>
    <rect x="20" y="16" width="20" height="7" rx="1.5" fill="#B1916D"/>
    <path d="M10 46c0-14 9-22 20-22s20 8 20 22v8c0 14-9 22-20 22S10 68 10 54z" fill="#A8322A"/>
    <path d="M30 24c-6 6-8 16-8 26s2 20 8 26M30 24c6 6 8 16 8 26s-2 20-8 26M12 40h36M12 60h36" fill="none" stroke="#6E1E17" stroke-width="1.6"/>
    <path d="M17 33c-3 4-4 10-4 16" fill="none" stroke="#E07A55" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
    <rect x="20" y="75" width="20" height="7" rx="1.5" fill="#B1916D"/><path d="M26 82h8l-1 28h-6z" fill="#B1916D"/><path d="M27 84v26M30 84v28M33 84v26" stroke="#8A6143" stroke-width="1"/></svg>`;
}
const G = {
  shirt: (f) => `<path d="M14 6 4 11l3 9 5-2v24h24V18l5 2 3-9-10-5c-1 3-4 5-8 5s-7-2-8-5z" fill="${f}"/><path d="M14 6c1 3 4 5 8 5s7-2 8-5" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/><path d="M22 11v31" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>`,
  dress: (f) => `<path d="M16 5h12l-1 9 9 30H8l9-30z" fill="${f}"/><path d="M17 14h10" stroke="rgba(0,0,0,.25)" stroke-width="1.6"/><path d="M14 30l-2 14M30 30l2 14" stroke="rgba(0,0,0,.14)" stroke-width="1.2"/>`,
  coat: (f) => `<path d="M14 5 5 10l1 34h11l5-30 5 30h11l1-34-9-5c-1 4-4 6-8 6s-7-2-8-6z" fill="${f}"/><path d="M22 14v30M18 22h.1M18 29h.1M18 36h.1" stroke="rgba(0,0,0,.3)" stroke-width="2" stroke-linecap="round"/>`,
};
const RACK_ITEMS = [
  { g: 'coat', f: '#A8322A', tag: '新', p: 80 },
  { g: 'shirt', f: '#E2CBA1', tag: '衣服', p: 50 },
  { g: 'dress', f: '#2F6B5A', tag: '好看', p: 60 },
  { g: 'shirt', f: '#8A6143', tag: '便宜', p: 30 },
];
const RACK = `<div class="rk-bar"></div>${RACK_ITEMS.map((x, i) => `<div class="rk-it" style="--i:${i}">
  <svg viewBox="0 0 44 52" aria-hidden="true"><path d="M22 1.5a2.6 2.6 0 1 1-2.6 2.6M22 4.5 9 9.5h26z" fill="none" stroke="#B1916D" stroke-width="1.8" stroke-linecap="round"/>${G[x.g](x.f)}</svg>
  <span class="rk-tag"><b>${x.tag}</b>${x.p}块</span></div>`).join('')}<div class="rk-leg l"></div><div class="rk-leg r"></div>`;

// spec 004 FR-05: trong sạp = nền rộng img/canh/sap-1.webp (720x1280, kệ để trống) + hàng THẬT trong kho bày lên.
// Toạ độ theo ảnh gốc 720x1280. Ít nhãn cho thoáng: cửa, giá treo, kệ, tủ kính, ma-nơ-canh, két, kho
const HOT = [
  { id: 'out', vi: 'Ra phố', zh: '出门', at: [70, 760] },
  { id: 'rack', vi: 'Giá treo', zh: '衣架', at: [112, 462] },
  { id: 'shelf', vi: 'Kệ hàng', zh: '货架', at: [363, 268] },
  { id: 'mq', vi: 'Ma-nơ-canh', zh: '模特', at: [620, 575] },
  { id: 'glass', vi: 'Tủ kính', zh: '橱窗', at: [470, 645] },
  { id: 'till', vi: 'Két', zh: '钱箱', at: [610, 790] },
  { id: 'kho', vi: 'Kho hàng', zh: '库存', at: [64, 900] },
];
// chỗ bày: giá treo (móc trên thanh gỗ trái), kệ 4x3 (hàng 2 → 3 → 1 → 4), tủ kính trên quầy; bậc sau dùng thêm ô
const SLOT = {
  rack: [[62, 505], [84, 505], [106, 505], [128, 505], [150, 505], [172, 505], [40, 505], [194, 505], [216, 505], [238, 505]], // A90: áo hẹp + bước 22 → mỗi áo lộ ≥50%
  shelf: [[289, 438], [363, 438], [441, 438], [289, 511], [363, 511], [441, 511], [289, 585], [363, 585], [441, 585], [289, 658], [363, 658], [441, 658]], // 2 hàng trên trước: nhân vật đứng che hàng dưới
  glass: [[452, 728], [532, 728], [492, 728], [572, 728], [432, 700], [512, 700]],
};const W = { rack: 5.4, shelf: 7.8, glass: 8.6 }; // bề rộng ảnh món, % khung
const IW = 720, IH = 1280, VQ = new URL(import.meta.url).search;
const pc = (v, t) => (v / t) * 100 + '%';
export function initTown(canvas, onTap, onAlong, onMe, onHot) {
  // A77: dựng cảnh MỘT lần; gọi lại (đổi Chợ ↔ Xưởng) chỉ thay lệnh bấm, không thêm #world2d hay listener mới
  if (R) { R.cb = { onTap, onMe, onHot }; canvas.style.display = 'none'; R.box.style.display = ''; return true; }
  const box = document.createElement('div');
  box.id = 'world2d';
  box.innerHTML = `
    <div class="w2-sky"></div>
    <img class="w2-bg" alt="" draggable="false">
    <div class="w2-rays"></div>
    <canvas class="w2-dust"></canvas>
    <div class="w2-crowd">${WALKERS.map((w, i) => `<div class="w2-walk${w.vip ? ' vipw' : ''}" style="--d:${w.d}s;--dl:${-w.o}s;--s:${w.s};--dir:${w.r ? -1 : 1}">${walker(w.c, w.bag)}</div>`).join('')}</div>
    <div class="w2-lan l1">${lantern()}</div><div class="w2-lan l2">${lantern()}</div>
    <div class="w2-rack">${RACK}</div>
    <div class="w2-decor" hidden></div>
    <div class="w2-light"></div>
    <div class="w2-me"></div>
    <div class="w2-shade"></div>
    <div class="w2-hot" hidden><div class="w2-hbox" style="position:absolute">
      <img class="w2-mq" alt="" hidden style="left:${pc(574, IW)};top:${pc(548, IH)}">
      <div class="w2-rk"></div>
      <span class="w2-coin" hidden style="left:${pc(520, IW)};top:${pc(800, IH)}"></span>
      ${HOT.map((h) => `<button class="ph-spot" data-hot="${h.id}" style="left:${pc(h.at[0], IW)};top:${pc(h.at[1], IH)}"><span class="lb">${h.vi}<small>${h.zh}</small></span><span class="pin"></span></button>`).join('')}
    </div></div>`;
  canvas.style.display = 'none';
  canvas.after(box);
  const bgEl = box.querySelector('.w2-bg'); bgEl.onerror = () => { const m = bgEl.src.match(/sap-(\d)\.jpg/); if (m && m[1] > 1) bgEl.src = 'img/sap-' + (m[1] - 1) + '.jpg'; };
  R = { box, hot: box.querySelector('.w2-hot'), hbox: box.querySelector('.w2-hbox'), bg: bgEl, cb: { onTap, onMe, onHot }, dust: box.querySelector('.w2-dust'), tx: 0, ty: 0, x: 0, y: 0, tier: 0, visible: true, raf: 0, motes: [] };
  box.addEventListener('click', (e) => {
    const hs = e.target.closest && e.target.closest('[data-hot]'); if (hs && R.cb.onHot) { R.cb.onHot(hs.dataset.hot); return; }
    if (e.target.closest && e.target.closest('.w2-me') && R.cb.onMe) { R.cb.onMe(); return; }
    if (!R.inside) R.cb.onTap && R.cb.onTap();
  });
  const mv = (cx, cy) => { R.tx = (cx / innerWidth - 0.5) * 2; R.ty = (cy / innerHeight - 0.5) * 2; };
  addEventListener('pointermove', (e) => mv(e.clientX, e.clientY), { passive: true });
  addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; R.tx = Math.max(-1, Math.min(1, e.gamma / 25)); R.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); }, { passive: true });
  const ctx = R.dust.getContext('2d');
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); R.dust.width = innerWidth * d; R.dust.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', () => { size(); fit(); });
  for (let i = 0; i < 26; i++) R.motes.push({ x: Math.random(), y: Math.random() * 0.7, r: 0.6 + Math.random() * 2.2, v: 0.00015 + Math.random() * 0.0004, p: Math.random() * 6.28 });
  R.ctx = ctx;
  start();
  return true;
}

function frame(t) {
  if (!R || !R.visible) { R && (R.raf = 0); return; }
  const drift = Math.sin(t / 5200) * 0.25;
  R.x += (R.tx + drift - R.x) * 0.05; R.y += (R.ty - R.y) * 0.05;
  R.bg.style.transform = R.hot.style.transform = `translate3d(${-R.x * 10}px, ${-R.y * 6}px, 0) scale(1.08)`;
  const c = R.ctx, w = innerWidth, h = innerHeight;
  c.clearRect(0, 0, w, h);
  for (const m of R.motes) {
    m.y -= m.v; m.p += 0.01; if (m.y < -0.02) { m.y = 0.72; m.x = Math.random(); }
    const a = 0.25 + 0.35 * Math.sin(m.p);
    c.beginPath(); c.fillStyle = `rgba(255,226,170,${a})`;
    c.arc(m.x * w + Math.sin(m.p) * 6 + R.x * 26 * m.r, m.y * h, m.r, 0, 6.28); c.fill();
  }
  R.raf = requestAnimationFrame(frame);
}
function start() { if (R && !R.raf) R.raf = requestAnimationFrame(frame); }

export function setTown({ owned = [], me = '', vip = false, decor = '', inside = false, mq = '', till = null, stock = null, shelf = null, spk = () => '' }) {
  if (!R) return;
  const dc = R.box.querySelector('.w2-decor');
  if (dc && dc.dataset.k !== decor) { dc.dataset.k = decor; dc.innerHTML = decor; dc.hidden = !decor; }
  // spec 001: nhân vật người chơi đứng giữa sạp, A Long dạt phải; đồ Huyền thoại thêm 1 khách quen
  const meBox = R.box.querySelector('.w2-me');
  if (meBox && meBox.dataset.k !== me) { meBox.dataset.k = me; meBox.innerHTML = me; const im = meBox.querySelector('.me-img'), sw = meBox.querySelector('.glt.on-body s'); if (im && sw) { const fx = () => { if (im.src) sw.style.webkitMaskImage = sw.style.maskImage = 'url("' + im.src + '")'; }; im.addEventListener('load', fx); fx(); } }
  document.body.classList.toggle('has-me', !!me); // go() gỡ khi rời chế độ chợ
  R.box.classList.toggle('vip', vip);
  const tier = TIER(owned.length);
  if (R.inside !== inside) requestAnimationFrame(fit); // đổi trong/ngoài sạp thì đo lại cỡ nhân vật
  R.inside = inside; R.box.classList.toggle('inside', inside); R.hot.hidden = !inside;
  const bgIn = (shelf && shelf.tier && shelf.tier.bg) || 'img/canh/sap-1.webp';
  if (inside) { if (R.tier !== bgIn) { R.tier = bgIn; R.bg.src = bgIn + VQ; } }
  else if (tier !== R.tier) { R.tier = tier; R.bg.src = `img/sap-${tier}.jpg`; }
  const mqEl = R.box.querySelector('.w2-mq');
  if (mq) { const u = `img/do/${mq}.webp${VQ}`; if (mqEl.dataset.k !== u) { mqEl.dataset.k = u; mqEl.src = u; } mqEl.hidden = false; } else mqEl.hidden = true;
  // spec 004 FR-05: hàng trong kho bày đúng món, đúng ảnh, kèm số chiếc; Hiếm/Sử thi ở tủ kính có lấp lánh
  const rk = R.box.querySelector('.w2-rk'), rkK = shelf ? JSON.stringify([shelf.rack, shelf.shelf, shelf.glass]) : '';
  if (rk && rk.dataset.k !== rkK) {
    rk.dataset.k = rkK;
    rk.innerHTML = !shelf ? '' : ['rack', 'shelf', 'glass'].map((k) => shelf[k].map((x, i) => { const at = SLOT[k][i]; if (!at) return '';
      return `<span class="w2-it wi-${k} r-${x.r}" style="left:${pc(at[0], IW)};top:${pc(at[1], IH)};width:${W[k]}%"><img src="img/do/${x.id}.webp${VQ}" alt="" draggable="false">${spk(x.r)}<em>×${x.n}</em></span>`; }).join('')).join('')
      + (shelf.more ? `<span class="w2-more" style="left:${pc(365, IW)};top:${pc(348, IH)}">+${shelf.more} món nữa trong kho</span>` : '')
      + (shelf.rack.length + shelf.shelf.length + shelf.glass.length ? '' : `<span class="w2-empty" style="left:${pc(404, IW)};top:${pc(560, IH)}">Kệ trống · ra chợ sỉ nhập hàng<small>货架空了</small></span>`);
  }
  const ce = R.box.querySelector('.w2-coin');
  if (till && till.v > 0) { ce.hidden = false; ce.textContent = '+' + till.v + ' ' + till.cur; ce.classList.toggle('full', !!till.full); } else ce.hidden = true;
  if (stock != null) { const k = R.box.querySelector('[data-hot="kho"] .lb'); k.innerHTML = `Kho: ${stock} chiếc<small>库存 ${stock} 件</small>`; k.parentElement.classList.toggle('main', stock < 5); }
  const night = new Date().getHours() >= 19 || new Date().getHours() < 5; // khớp giờ Chợ đêm ngoài phố
  R.box.classList.toggle('night', night);
  R.box.classList.toggle('lit', owned.includes('lantern') || owned.includes('neon'));
}
export function cheer() { if (R) R.bounce = 1; }
export function show(v) { if (!R) return; R.visible = v; R.box.style.visibility = v ? 'visible' : 'hidden'; /* lớp w2 trên body do go() trong app.js quyết (A60/A78) */ if (v) { start(); requestAnimationFrame(fit); if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(fit)); } }
function fit() {
  if (R && R.inside) { // khung ảnh nội thất phủ màn (cover, tâm 50% 40%) để điểm chạm khớp đồ vật
    const sw = innerWidth, sh = innerHeight, s = Math.max(sw / IW, sh / IH);
    Object.assign(R.hbox.style, { width: IW * s + 'px', height: IH * s + 'px', left: (sw - IW * s) * 0.12 + 'px', top: (sh - IH * s) * 0.4 + 'px' }); // lệch trái để thấy giá treo
    R.bg.style.objectPosition = '12% 40%';
    requestAnimationFrame(clampHot);
  }
  const q = document.querySelector('.map-ui .till-row') || document.querySelector('.map-ui .quest-card'); if (!q || !R) return;
  const hd = document.querySelector('.hud'); if (hd) document.documentElement.style.setProperty('--hud-b', Math.round(hd.getBoundingClientRect().bottom) + 'px');
  const top = q.getBoundingClientRect().top, tn = document.querySelector('.town-name');
  document.documentElement.style.setProperty('--card-h', (innerHeight - top) + 'px');
  // A23: đầu A Long phải nằm dưới tiêu đề sạp, không bị chữ đè mặt
  const roof = tn ? tn.getBoundingClientRect().bottom + 8 : 120;
  R.box.style.setProperty('--roof', roof + 'px'); document.documentElement.style.setProperty('--roof', roof + 'px');
  const dock = document.querySelector('.dock'); // A23: dock nằm dưới tên sạp, không đè thẻ việc
  if (dock) { dock.classList.remove('tight'); dock.style.top = roof + 'px'; if (dock.getBoundingClientRect().bottom > top - 6) dock.classList.add('tight'); }
  // spec 002 FR-05: người chơi là trung tâm, cao ~60% màn, đầu dưới tên sạp, chân trên thanh việc
  const me = R.box.querySelector('.w2-me'); if (me) me.style.height = Math.max(220, Math.min(innerHeight * (R.inside ? 0.27 : 0.64), top - roof + 14)) + 'px'; // FR-11: trong sạp nhỏ hơn để thấy giá treo, gương
}

// nhãn điểm chạm không tràn mép, không chui dưới tên sạp / thanh việc
function clampHot() {
  if (!R || !R.inside) return;
  const roof = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--roof')) || 120;
  const card = document.querySelector('.map-ui .till-row') || document.querySelector('.map-ui .quest-card');
  const floor = card ? card.getBoundingClientRect().top - 4 : innerHeight - 120;
  R.hbox.querySelectorAll('.ph-spot').forEach((b) => {
    const lb = b.querySelector('.lb'); lb.style.transform = '';
    const r = lb.getBoundingClientRect(); let dx = 0, dy = 0;
    if (r.right > innerWidth - 6) dx = innerWidth - 6 - r.right;
    if (r.left + dx < 6) dx = 6 - r.left;
    if (r.top < roof + 2) dy = roof + 2 - r.top;
    if (r.bottom + dy + 8 > floor) dy = floor - 8 - r.bottom;
    if (dx || dy) lb.style.transform = `translate(${dx}px,${dy}px)`;
  });
}

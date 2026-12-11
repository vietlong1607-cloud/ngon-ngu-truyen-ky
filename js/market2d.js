// Trang chủ "Đi buôn Quảng Châu": cảnh vẽ tay nhiều lớp (nền chợ + A Long) có chiều sâu.
// Cùng giao diện với town3d.js: initTown / setTown / show / cheer.
let R = null;

const TIER = (n) => (n >= 8 ? 3 : n >= 4 ? 2 : 1);

export function initTown(canvas, onTap, onAlong) {
  const box = document.createElement('div');
  box.id = 'world2d';
  box.innerHTML = `
    <div class="w2-sky"></div>
    <img class="w2-bg" alt="" draggable="false">
    <div class="w2-rays"></div>
    <canvas class="w2-dust"></canvas>
    <img class="w2-al" src="img/along-full.webp" alt="A Long" draggable="false">
    <div class="w2-shade"></div>`;
  canvas.style.display = 'none';
  canvas.after(box);
  const bgEl = box.querySelector('.w2-bg'); bgEl.onerror = () => { const m = bgEl.src.match(/sap-(\d)\.jpg/); if (m && m[1] > 1) bgEl.src = 'img/sap-' + (m[1] - 1) + '.jpg'; };
  R = { box, bg: bgEl, al: box.querySelector('.w2-al'), dust: box.querySelector('.w2-dust'), tx: 0, ty: 0, x: 0, y: 0, tier: 0, visible: true, raf: 0, motes: [] };
  box.addEventListener('click', (e) => {
    if (e.target === R.al && onAlong) { onAlong(); return; }
    onTap && onTap();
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
  R.bg.style.transform = `translate3d(${-R.x * 10}px, ${-R.y * 6}px, 0) scale(1.08)`;
  const bob = Math.sin(t / 900) * 2.2, sway = Math.sin(t / 1700) * 0.8;
  R.al.style.transform = `translate3d(${R.x * 18}px, ${R.y * 8 + bob}px, 0) rotate(${sway}deg)${R.bounce > 0 ? ` scale(${1 + R.bounce * 0.06})` : ''}`;
  if (R.bounce > 0) R.bounce = Math.max(0, R.bounce - 0.03);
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

export function setTown({ owned = [] }) {
  if (!R) return;
  const tier = TIER(owned.length);
  if (tier !== R.tier) { R.tier = tier; R.bg.src = `img/sap-${tier}.jpg`; }
  const night = new Date().getHours() >= 18 || new Date().getHours() < 6;
  R.box.classList.toggle('night', night);
  R.box.classList.toggle('lit', owned.includes('lantern') || owned.includes('neon'));
}
export function cheer() { if (R) R.bounce = 1; }
export function show(v) { if (!R) return; R.visible = v; R.box.style.visibility = v ? 'visible' : 'hidden'; document.body.classList.toggle('w2', v); if (v) { start(); requestAnimationFrame(fit); if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(fit)); } }
function fit() {
  const q = document.querySelector('.map-ui .quest-card'); if (!q || !R) return;
  const top = q.getBoundingClientRect().top, tn = document.querySelector('.town-name');
  document.documentElement.style.setProperty('--card-h', (innerHeight - top) + 'px');
  // A23: đầu A Long phải nằm dưới tiêu đề sạp, không bị chữ đè mặt
  const roof = tn ? tn.getBoundingClientRect().bottom + 8 : 120;
  const dock = document.querySelector('.dock'); // A23: dock nằm dưới tên sạp, không đè thẻ việc
  if (dock) { dock.classList.remove('tight'); dock.style.top = roof + 'px'; if (dock.getBoundingClientRect().bottom > top - 6) dock.classList.add('tight'); }
  R.al.style.height = Math.max(150, Math.min(innerHeight * 0.36, 330, top - 2 - roof)) + 'px';
}

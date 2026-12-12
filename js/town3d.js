// Cảnh 3D trang chủ: sạp quần áo (market), tiệm trà (shop) hoặc xưởng (factory) low-poly, lớn dần theo món đã mua.
// Khách / công nhân đi lại, gấu trúc Đoàn Đoàn đứng cạnh quầy. Kéo ngang để xoay, chạm để mở Nâng cấp.
import * as T from '../vendor/three.min.js';

let R = null;
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.82, flatShading: true, ...o });
const glow = (c) => new T.MeshBasicMaterial({ color: c });
function mesh(geo, m, x = 0, y = 0, z = 0) { const o = new T.Mesh(geo, typeof m === 'number' || typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); return o; }
const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (rt, rb, h, seg, m, x, y, z) => mesh(new T.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
const ball = (r, m, x, y, z, seg = 10) => mesh(new T.SphereGeometry(r, seg, Math.max(6, seg - 2)), m, x, y, z);

function textTex(txt, { bg = '#6e1414', fg = '#ffd166', w = 256, h = 128, size = 80, border = '#ffd166', vertical = false } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (border) { x.strokeStyle = border; x.lineWidth = 7; x.strokeRect(8, 8, w - 16, h - 16); }
  x.fillStyle = fg; x.font = `900 ${size}px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (vertical) [...txt].forEach((c, i, a) => x.fillText(c, w / 2, (h / (a.length + 1)) * (i + 1) + 4));
  else x.fillText(txt, w / 2, h / 2 + 5);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
}
const plaque = (txt, w, h, opt) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: textTex(txt, opt), side: T.DoubleSide }));

let INITED = null; // A77: dựng WebGL MỘT lần, gọi lại thì dùng lại
export function initTown(canvas, onTap) {
  if (INITED !== null) { canvas.style.display = ''; return INITED; }
  INITED = initOnce(canvas, onTap); return INITED;
}
function initOnce(canvas, onTap) {
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: true, powerPreference: 'low-power' }); }
  catch { return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 200);
  const hemi = new T.HemisphereLight(0xffe6c8, 0x3a2a5a, 1.25); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffd7a0, 2.1); sun.position.set(7, 12, 9); scene.add(sun);
  const rim = new T.DirectionalLight(0x8fb6ff, 0.8); rim.position.set(-9, 5, -8); scene.add(rim);
  // đom đóm / bụi sáng
  const N = 160, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = Math.random() * 6.28, r = 4 + Math.random() * 9; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 9 - 1; pos[i * 3 + 2] = Math.sin(a) * r; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const motes = new T.Points(pg, new T.PointsMaterial({ color: 0xffe2a0, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending }));
  scene.add(motes);
  const root = new T.Group(); scene.add(root);
  R = { renderer, scene, camera, root, motes, hemi, canvas, onTap, angle: 0.35, target: 0.35, t: 0, running: false, visible: true, anim: [], walkers: [], bounce: 0, kind: '' };
  resize(); window.addEventListener('resize', resize);
  bindInput();
  return true;
}
function resize() {
  if (!R) return;
  const w = window.innerWidth, h = window.innerHeight;
  R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
}

// ---------- dựng cảnh ----------
export function setTown({ kind = 'shop', owned = [], patrons = 3 }) {
  if (!R) return;
  R.root.clear(); R.anim = []; R.walkers = []; R.kind = kind;
  const has = (id) => owned.includes(id);
  const base = new T.Group(); R.root.add(base);
  // đảo nền nổi
  const top = kind !== 'factory' ? 0xcdb89a : 0x9ea8b3;
  base.add(cyl(6.2, 6.0, 0.5, 28, top, 0, -0.25, 0));
  base.add(cyl(6.25, 6.25, 0.08, 28, kind !== 'factory' ? 0x8a6a4a : 0x5c6670, 0, 0.0, 0));
  const soil = cyl(6.0, 0.6, 3.2, 10, 0x4b3466, 0, -2.1, 0); base.add(soil);
  const soil2 = cyl(2.2, 0.2, 1.8, 7, 0x3a2752, 2.4, -3.3, 1.2); base.add(soil2);
  // đường lát
  for (let i = -5; i <= 5; i++) base.add(box(0.9, 0.04, 1.1, kind !== 'factory' ? (i % 2 ? 0xb9a383 : 0xc4ae8e) : (i % 2 ? 0x707a85 : 0x7b858f), i * 0.95, 0.06, 2.75));
  (kind === 'factory' ? buildFactory : buildShop)(has, kind);
  buildBuddy(kind);
  const n = Math.max(1, Math.min(7, patrons));
  for (let i = 0; i < n; i++) R.walkers.push(makeWalker(kind, i, n));
  start();
}
function neighbors(cols) {
  cols.forEach(([x, z, w, h, c, roof]) => {
    const g = new T.Group(); g.position.set(x, 0, z);
    g.add(box(w, h, 1.6, c, 0, h / 2, 0));
    const r = mesh(new T.ConeGeometry(w * 0.78, 0.7, 4), roof, 0, h + 0.33, 0); r.rotation.y = Math.PI / 4; r.scale.z = 0.65; g.add(r);
    for (let k = 0; k < Math.floor(h / 0.9); k++) g.add(box(0.32, 0.36, 0.02, glow(k % 2 ? 0xffc46b : 0xffe0a0), 0, 0.55 + k * 0.85, 0.81));
    R.root.add(g);
  });
}

function buildShop(has, kind) {
  const mk = kind === 'market';
  neighbors([[-4.3, -2.6, 1.8, 2.2, 0xd9c2a5, 0x4b4f63], [4.3, -2.4, 1.9, 1.8, 0xc9b199, 0x5a4a63], [-2.3, -4.3, 1.6, 2.8, 0xbfa58b, 0x3f4757], [2.6, -4.4, 1.8, 3.2, 0xd1bba0, 0x4b3f57]]);
  const floors = 1 + (has('floor2') ? 1 : 0) + (has('floor3') ? 1 : 0);
  const shop = new T.Group(); shop.position.set(0, 0, -0.6); R.root.add(shop); R.main = shop;
  const W = 3.2, D = 2.4, H = 1.45;
  const wall = 0xf2e2c4, wood = 0x6b3a1f, red = 0xb3262f;
  for (let k = 0; k < floors; k++) {
    const y0 = k * H;
    shop.add(box(W, H, D, wall, 0, y0 + H / 2, 0));
    // khung gỗ
    [-W / 2, W / 2].forEach((x) => shop.add(box(0.14, H, 0.14, wood, x, y0 + H / 2, D / 2)));
    shop.add(box(W + 0.1, 0.12, 0.16, wood, 0, y0 + H - 0.05, D / 2 + 0.02));
    if (k === 0) {
      shop.add(box(1.5, 1.05, 0.04, 0x2a1810, 0, 0.55, D / 2 + 0.01)); // cửa mở
      shop.add(box(1.36, 0.92, 0.02, glow(0xffcf7a), 0, 0.55, D / 2 + 0.02));
      shop.add(box(1.9, 0.5, 0.5, wood, 0, 0.25, D / 2 + 0.45)); // quầy
      shop.add(box(2.0, 0.06, 0.6, 0x9b5a2e, 0, 0.53, D / 2 + 0.45));
      if (mk) { // chồng quần áo gấp trên quầy
        [[-0.6, [0xe85a8a, 0xffffff, 0x5aa9ff]], [-0.15, [0x2ee6a6, 0xffd166]], [0.3, [0xb197fc, 0xff8a5a, 0x333a4a]]].forEach(([x, cs]) => cs.forEach((c, k) => shop.add(box(0.36, 0.06, 0.26, c, x, 0.6 + k * 0.065, D / 2 + 0.45))));
        // giá treo trong cửa
        shop.add(box(1.2, 0.03, 0.03, 0x888888, 0, 1.0, D / 2 + 0.1));
        [0xe85a8a, 0x5aa9ff, 0xffd166, 0x2ee6a6, 0xb197fc].forEach((c, k) => { const s = box(0.18, 0.42, 0.06, c, -0.48 + k * 0.24, 0.78, D / 2 + 0.12); shop.add(s); });
      } else {
      // ấm trà + chén
      shop.add(ball(0.11, mat(0x3f7f6a, { roughness: 0.4 }), -0.5, 0.65, D / 2 + 0.45));
      [0.1, 0.32].forEach((x) => shop.add(cyl(0.06, 0.045, 0.08, 8, 0xffffff, x, 0.6, D / 2 + 0.45)));
      }
    } else {
      [-0.8, 0.8].forEach((x) => { shop.add(box(0.62, 0.62, 0.03, glow(0xffd58a), x, y0 + 0.75, D / 2 + 0.01)); shop.add(box(0.05, 0.62, 0.05, wood, x, y0 + 0.75, D / 2 + 0.03)); shop.add(box(0.62, 0.05, 0.05, wood, x, y0 + 0.75, D / 2 + 0.03)); });
      shop.add(box(W + 0.2, 0.08, 0.4, wood, 0, y0 + 0.06, D / 2 + 0.2)); // ban công
      for (let i = -7; i <= 7; i++) shop.add(box(0.04, 0.32, 0.04, red, i * 0.22, y0 + 0.24, D / 2 + 0.38));
      shop.add(box(W + 0.2, 0.05, 0.05, red, 0, y0 + 0.42, D / 2 + 0.38));
    }
    // mái chìa mỗi tầng
    const eave = mesh(new T.ConeGeometry(2.55, 0.42, 4), 0x2f4a4a, 0, y0 + H + 0.12, 0); eave.rotation.y = Math.PI / 4; eave.scale.set(1.0, 1, 0.82); shop.add(eave);
  }
  const yTop = floors * H; R.h = yTop + 1.2;
  if (!has('roof')) {
    const roof = mesh(new T.ConeGeometry(2.3, 0.95, 4), 0x24403f, 0, yTop + 0.55, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.8; shop.add(roof);
    shop.add(ball(0.12, mat(0xffc145, { metalness: 0.5, roughness: 0.3 }), 0, yTop + 1.08, 0));
  } else {
    // sân thượng: lan can + dây đèn + ô
    shop.add(box(W, 0.1, D, 0x8a5a36, 0, yTop + 0.3, 0));
    for (let i = -7; i <= 7; i++) { shop.add(box(0.04, 0.35, 0.04, red, i * 0.22, yTop + 0.5, D / 2 - 0.05)); shop.add(box(0.04, 0.35, 0.04, red, i * 0.22, yTop + 0.5, -D / 2 + 0.05)); }
    [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]].forEach(([x, z]) => shop.add(box(0.05, 1.1, 0.05, 0x333333, x, yTop + 0.85, z)));
    const cols = [0xffe08a, 0xff8a8a, 0x8affc8, 0x8ac8ff];
    for (let i = 0; i <= 14; i++) { const u = i / 14; [[-1.1], [1.1]].forEach(([z]) => { const b = ball(0.05, glow(cols[i % 4]), -1.5 + u * 3, yTop + 1.35 - Math.sin(u * Math.PI) * 0.25, z, 6); shop.add(b); R.anim.push({ o: b, f: 'twinkle', p: i }); }); }
    shop.add(cyl(0.02, 0.02, 0.9, 5, 0xdddddd, 0.6, yTop + 0.75, 0));
    const um = mesh(new T.ConeGeometry(0.7, 0.3, 8), 0xe85a4f, 0.6, yTop + 1.25, 0); shop.add(um);
    shop.add(cyl(0.3, 0.3, 0.05, 10, 0xffffff, 0.6, yTop + 0.62, 0));
  }
  if (has('sign')) {
    const p = plaque(mk ? '广州衣服店' : '上海茶馆', 1.7, 0.42, { w: 512, h: 128, size: 78 }); p.position.set(0, 1.27, D / 2 + 0.06); shop.add(p);
    const v = plaque(mk ? '衣' : '茶', 0.36, 0.8, { w: 96, h: 192, size: 78, vertical: true }); v.position.set(1.8, 1.0, D / 2 + 0.25); v.rotation.y = Math.PI / 2; shop.add(v);
    shop.add(box(0.36, 0.03, 0.03, wood, 1.8, 1.42, D / 2 + 0.25));
  }
  if (has('awning')) {
    for (let i = 0; i < 9; i++) { const s = box(0.36, 0.04, 0.75, i % 2 ? 0xffffff : 0xd7263d, -1.44 + i * 0.36, 0.98, D / 2 + 0.38); s.rotation.x = 0.32; shop.add(s); }
  }
  if (has('lantern')) {
    for (let i = 0; i < 5; i++) {
      const x = -1.4 + i * 0.7, y = 1.12, z = D / 2 + 0.85;
      const l = ball(0.15, mat(0xe4202b, { emissive: 0xff2a10, emissiveIntensity: 0.9 }), x, y + (has('awning') ? 0.0 : 0.1), z, 10);
      l.scale.y = 1.15; shop.add(l);
      shop.add(cyl(0.07, 0.07, 0.04, 8, 0xffc145, x, y + 0.2 + (has('awning') ? 0 : 0.1), z));
      R.anim.push({ o: l, f: 'sway', p: i });
    }
    const pl = new T.PointLight(0xff6a3a, 6, 6, 2); pl.position.set(0, 1.0, D / 2 + 1.4); shop.add(pl); R.anim.push({ o: pl, f: 'flicker' });
  }
  if (has('plants')) [-1.95, 1.95].forEach((x) => {
    shop.add(cyl(0.24, 0.18, 0.32, 8, 0x3d5a8a, x, 0.16, D / 2 + 0.3));
    for (let k = 0; k < 4; k++) { const s = cyl(0.03, 0.035, 1.1 + k * 0.2, 5, 0x4caf50, x + (k - 1.5) * 0.08, 0.7 + k * 0.1, D / 2 + 0.3 + (k % 2) * 0.06); shop.add(s); shop.add(mesh(new T.ConeGeometry(0.16, 0.34, 5), 0x2e9e5b, x + (k - 1.5) * 0.08, 1.25 + k * 0.2, D / 2 + 0.3)); }
  });
  if (has('tables') && mk) [[-2.3, 1.7], [2.4, 1.8]].forEach(([x, z]) => { // giá treo quần áo ngoài cửa
    const g = new T.Group(); g.position.set(x, 0, z - 0.6);
    [-0.45, 0.45].forEach((dx) => g.add(box(0.05, 1.0, 0.05, 0x777777, dx, 0.5, 0)));
    g.add(box(1.0, 0.04, 0.04, 0x999999, 0, 1.0, 0));
    [0xff6b9a, 0xffffff, 0x5aa9ff, 0xffd166].forEach((c, k) => { const s = box(0.2, 0.5, 0.05, c, -0.33 + k * 0.22, 0.72, 0); g.add(s); R.anim.push({ o: s, f: 'sway', p: k }); });
    shop.add(g);
  });
  if (has('tables') && !mk) [[-2.3, 1.9], [2.4, 2.0]].forEach(([x, z]) => {
    const g = new T.Group(); g.position.set(x, 0, z - 0.6);
    g.add(cyl(0.42, 0.42, 0.05, 12, 0x8b4a24, 0, 0.5, 0)); g.add(cyl(0.05, 0.08, 0.5, 6, 0x4a2a14, 0, 0.25, 0));
    [[0.6, 0], [-0.6, 0]].forEach(([dx]) => { g.add(cyl(0.16, 0.16, 0.04, 8, 0xb3262f, dx, 0.3, 0)); g.add(cyl(0.03, 0.03, 0.3, 5, 0x4a2a14, dx, 0.15, 0)); });
    g.add(cyl(0.05, 0.04, 0.07, 8, 0xffffff, 0.1, 0.56, 0.1)); g.add(ball(0.08, 0x3f7f6a, -0.12, 0.6, -0.05));
    shop.add(g);
  });
  if (has('cat')) {
    const c = new T.Group(); c.position.set(0.75, 0.56, D / 2 + 0.45);
    const gold = mat(0xffd24a, { metalness: 0.45, roughness: 0.35 });
    c.add(ball(0.13, gold, 0, 0.12, 0)); c.add(ball(0.11, gold, 0, 0.3, 0.02));
    c.add(mesh(new T.ConeGeometry(0.04, 0.08, 4), gold, -0.06, 0.41, 0.02)); c.add(mesh(new T.ConeGeometry(0.04, 0.08, 4), gold, 0.06, 0.41, 0.02));
    const paw = ball(0.04, gold, 0.12, 0.36, 0.06); c.add(paw); R.anim.push({ o: paw, f: 'wave' });
    c.add(ball(0.025, glow(0xd7263d), 0, 0.22, 0.12));
    shop.add(c);
  }
  if (has('neon')) {
    const n = plaque(mk ? '广州' : '上海', 0.5, 1.2, { w: 128, h: 300, size: 96, vertical: true, bg: '#1a0730', fg: '#ff5ad1', border: '#5af2ff' }); n.position.set(-W / 2 - 0.02, Math.min(yTop - 0.9, 2.3), 0.4); n.rotation.y = -Math.PI / 2; shop.add(n);
    R.anim.push({ o: n, f: 'neon' });
    const pl = new T.PointLight(0xff5ad1, 4, 5, 2); pl.position.set(-W / 2 - 0.6, 2, 0.4); shop.add(pl);
  }
}

function buildFactory(has) {
  neighbors([[-4.4, -3.0, 2.0, 1.6, 0x8d99a6, 0x55606b], [4.4, -3.0, 2.0, 2.0, 0x9aa6b2, 0x4f5a66]]);
  const f = new T.Group(); f.position.set(0, 0, -1.7); R.root.add(f); R.main = f;
  const W = 5.0, D = 2.6, H = 1.8; R.h = has('office') ? 3.2 : 2.6;
  f.add(box(W, H, D, 0x9fb4c8, 0, H / 2, 0));
  f.add(box(W + 0.06, 0.25, D + 0.06, 0x5c6f82, 0, 0.12, 0));
  f.add(box(1.6, 1.3, 0.04, 0x2c3440, -0.8, 0.65, D / 2 + 0.01)); // cửa cuốn
  for (let i = 0; i < 8; i++) f.add(box(1.5, 0.03, 0.02, 0x46525e, -0.8, 0.12 + i * 0.15, D / 2 + 0.035));
  for (let i = 0; i < 3; i++) f.add(box(0.5, 0.3, 0.03, glow(0x9fe8ff), 0.8 + i * 0.65, 1.3, D / 2 + 0.01));
  // mái răng cưa
  for (let i = 0; i < 4; i++) { const tri = mesh(new T.CylinderGeometry(0.62, 0.62, D, 3), 0x6d7f91, -W / 2 + 0.62 + i * 1.25, H + 0.3, 0); tri.rotation.x = -Math.PI / 2; f.add(tri); }
  // ống khói + khói
  f.add(cyl(0.22, 0.28, 2.6, 10, 0xb04a3a, 2.0, H + 1.0, -0.7)); f.add(cyl(0.24, 0.24, 0.2, 10, 0xffffff, 2.0, H + 1.9, -0.7));
  for (let i = 0; i < 6; i++) { const s = ball(0.22, mat(0xe9eef5, { transparent: true, opacity: 0.6 }), 2.0, H + 2.3, -0.7, 7); f.add(s); R.anim.push({ o: s, f: 'smoke', p: i / 6 }); }
  if (has('sign')) { const p = plaque('广东工厂', 2.2, 0.48, { w: 512, h: 112, size: 74, bg: '#103a7a', fg: '#ffffff', border: '#ffd166' }); p.position.set(0, H + 0.05, D / 2 + 0.08); f.add(p); }
  if (has('office')) {
    const o = new T.Group(); o.position.set(-1.4, H, 0.2);
    o.add(box(1.9, 1.1, 1.6, 0xe3e9ef, 0, 0.55, 0));
    for (let i = 0; i < 3; i++) o.add(box(0.45, 0.5, 0.02, glow(0x7fe3ff), -0.6 + i * 0.6, 0.6, 0.81));
    o.add(box(2.0, 0.08, 1.7, 0x5c6f82, 0, 1.12, 0));
    const p = plaque('办公室', 0.9, 0.24, { w: 256, h: 72, size: 46, bg: '#ffffff', fg: '#103a7a', border: null }); p.position.set(0, 0.95, 0.82); o.add(p);
    f.add(o);
  }
  if (has('flag')) {
    const g = new T.Group(); g.position.set(-W / 2 + 0.3, H + 0.6, D / 2 - 0.3);
    g.add(cyl(0.025, 0.025, 1.8, 5, 0xdddddd, 0, 0.9, 0));
    const cloth = plaque('优秀', 0.8, 0.45, { w: 256, h: 144, size: 84, bg: '#d7263d', fg: '#ffd166', border: '#ffd166' }); cloth.position.set(0.42, 1.55, 0); g.add(cloth); R.anim.push({ o: cloth, f: 'flag' });
    f.add(g);
  }
  // sân trước: dây chuyền
  const lines = ['line1', 'line2', 'line3'].filter(has).length;
  for (let k = 0; k < lines; k++) {
    const z = 0.75 + k * 1.05, g = new T.Group(); g.position.set(-0.4, 0, z);
    g.add(box(3.6, 0.1, 0.55, 0x2d3540, 0, 0.55, 0));
    for (let i = -8; i <= 8; i++) { const r = cyl(0.05, 0.05, 0.56, 6, 0x9aa5b1, i * 0.21, 0.6, 0); r.rotation.x = Math.PI / 2; g.add(r); }
    [-1.6, 1.6].forEach((x) => [-0.22, 0.22].forEach((dz) => g.add(box(0.06, 0.5, 0.06, 0x58606a, x, 0.27, dz))));
    for (let i = 0; i < 4; i++) { const b = box(0.28, 0.22, 0.28, [0xc89a5a, 0x5aa9ff, 0xff8a5a][k], 0, 0.76, 0); g.add(b); R.anim.push({ o: b, f: 'belt', p: i / 4, k }); }
    R.root.add(g);
  }
  if (has('robot')) {
    const g = new T.Group(); g.position.set(1.75, 0, 0.75);
    g.add(cyl(0.22, 0.28, 0.3, 10, 0x333333, 0, 0.15, 0));
    const turn = new T.Group(); turn.position.y = 0.3; g.add(turn);
    const arm1 = box(0.14, 0.8, 0.14, 0xff8c1a, 0, 0.4, 0); turn.add(arm1);
    const elbow = new T.Group(); elbow.position.set(0, 0.8, 0); turn.add(elbow);
    elbow.add(ball(0.1, 0x333333, 0, 0, 0)); const arm2 = box(0.6, 0.12, 0.12, 0xff8c1a, 0.3, 0, 0); elbow.add(arm2);
    elbow.add(box(0.08, 0.18, 0.18, 0x333333, 0.62, -0.08, 0));
    R.anim.push({ o: turn, f: 'robot', e: elbow }); R.root.add(g);
  }
  if (has('boxes')) {
    const g = new T.Group(); g.position.set(3.4, 0, 0.6);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3 - a; b++) { g.add(box(0.5, 0.42, 0.5, b % 2 ? 0xc89a5a : 0xb88a4a, (b - (2 - a) / 2) * 0.52, 0.21 + a * 0.43, 0)); }
    const p = plaque('货', 0.3, 0.3, { w: 96, h: 96, size: 64, bg: '#c89a5a', fg: '#5a3010', border: null }); p.position.set(0, 0.21, 0.26); g.add(p);
    R.root.add(g);
  }
  if (has('forklift')) {
    const g = new T.Group(); g.position.set(3.3, 0, 2.2);
    g.add(box(0.6, 0.35, 0.9, 0xffc21a, 0, 0.3, 0)); g.add(box(0.5, 0.45, 0.04, 0x222222, 0, 0.75, -0.2));
    g.add(box(0.04, 0.9, 0.04, 0x333333, -0.2, 0.6, 0.48)); g.add(box(0.04, 0.9, 0.04, 0x333333, 0.2, 0.6, 0.48));
    g.add(box(0.5, 0.04, 0.4, 0x555555, 0, 0.25, 0.7)); g.add(box(0.36, 0.3, 0.36, 0xc89a5a, 0, 0.42, 0.7));
    [[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]].forEach(([x, z]) => { const w = cyl(0.13, 0.13, 0.1, 10, 0x222222, x, 0.13, z); w.rotation.z = Math.PI / 2; g.add(w); });
    R.anim.push({ o: g, f: 'forklift' }); R.root.add(g);
  }
  if (has('truck')) {
    const g = new T.Group(); g.position.set(-3.9, 0, 1.4); g.rotation.y = Math.PI / 2;
    g.add(box(0.9, 0.85, 0.75, 0x2f6fd6, 0, 0.6, 1.15)); g.add(box(0.8, 0.3, 0.02, glow(0xbfe8ff), 0, 0.8, 1.53));
    g.add(box(1.0, 1.05, 2.0, 0xf2f4f7, 0, 0.75, -0.3));
    const p = plaque('发货', 0.8, 0.38, { w: 256, h: 120, size: 70, bg: '#f2f4f7', fg: '#d7263d', border: null }); p.position.set(0.51, 0.8, -0.3); p.rotation.y = Math.PI / 2; g.add(p);
    [[-0.45, 1.0], [0.45, 1.0], [-0.45, -0.8], [0.45, -0.8]].forEach(([x, z]) => { const w = cyl(0.18, 0.18, 0.14, 10, 0x222222, x, 0.18, z); w.rotation.z = Math.PI / 2; g.add(w); });
    R.root.add(g);
  }
}

function buildBuddy(kind) {
  const g = new T.Group();
  if (kind === 'market') { // A Long Soái: áo sơ mi trắng, tóc đen
    const skin = mat(0xf1c7a3, { roughness: 0.8 }), shirt = mat(0xf7f7f2, { roughness: 0.8 }), pant = mat(0x22252e), hair = mat(0x15151a, { roughness: 0.6 });
    [-0.1, 0.1].forEach((x) => g.add(cyl(0.08, 0.08, 0.5, 8, pant, x, 0.25, 0)));
    g.add(cyl(0.2, 0.17, 0.5, 10, shirt, 0, 0.72, 0));
    [-0.25, 0.25].forEach((x) => { const a = cyl(0.06, 0.06, 0.44, 6, shirt, x, 0.72, 0.02); a.rotation.z = x > 0 ? 0.25 : -0.25; g.add(a); });
    const head = new T.Group(); head.position.y = 1.15; g.add(head);
    head.add(ball(0.19, skin, 0, 0, 0, 12));
    const hr = mesh(new T.SphereGeometry(0.205, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.1), hair, 0, 0.03, -0.01); hr.rotation.x = -0.25; head.add(hr);
    [-0.07, 0.07].forEach((x) => head.add(ball(0.025, mat(0x1d1d24), x, 0.02, 0.17, 6)));
    head.add(box(0.1, 0.02, 0.02, 0xc0504a, 0, -0.07, 0.17));
    g.position.set(-1.45, 0, 1.25); g.rotation.y = 0.35;
    R.root.add(g); R.buddy = g; R.buddyHead = head; return;
  }
  const W = mat(0xffffff, { roughness: 0.9 }), B = mat(0x1d1d24, { roughness: 0.9 });
  g.add(ball(0.32, W, 0, 0.36, 0, 12)); g.children[0].scale.set(1, 1.05, 0.9);
  const head = new T.Group(); head.position.y = 0.86; g.add(head);
  head.add(ball(0.27, W, 0, 0, 0, 12));
  [-0.19, 0.19].forEach((x) => { head.add(ball(0.09, B, x, 0.21, -0.02)); const e = ball(0.065, B, x * 0.5, 0.03, 0.22, 8); e.scale.set(1, 1.3, 0.5); head.add(e); });
  head.add(ball(0.035, B, 0, -0.06, 0.26, 6));
  [-0.27, 0.27].forEach((x) => { const a = ball(0.1, B, x, 0.5, 0.05); a.scale.set(1, 1.6, 1); g.add(a); });
  [-0.15, 0.15].forEach((x) => g.add(ball(0.11, B, x, 0.08, 0.06)));
  if (kind === 'factory') { const h = mesh(new T.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffc21a, { roughness: 0.5 }), 0, 0.12, 0); head.add(h); head.add(box(0.5, 0.03, 0.12, 0xffc21a, 0, 0.12, 0.25)); }
  else { const bow = box(0.16, 0.08, 0.04, 0xe4202b, 0, -0.27, 0.2); head.add(bow); }
  g.position.set(kind !== 'factory' ? -1.45 : 1.0, 0, kind !== 'factory' ? 1.25 : 0.05);
  g.rotation.y = 0.35;
  R.root.add(g); R.buddy = g; R.buddyHead = head;
}

const SKIN = [0xf1c7a3, 0xe0ac85, 0xc68b62, 0xf5d2b5];
const CLOTH = [0x5aa9ff, 0xff6b6b, 0x2ee6a6, 0xb197fc, 0xffa94d, 0xff8cc6, 0x4dd4e6];
function makeWalker(kind, i, n) {
  const g = new T.Group();
  const shirt = kind === 'factory' ? (i % 2 ? 0xff8c1a : 0x2f6fd6) : CLOTH[i % CLOTH.length];
  g.add(cyl(0.16, 0.2, 0.5, 8, shirt, 0, 0.5, 0));
  g.add(cyl(0.07, 0.07, 0.3, 6, kind === 'factory' ? 0x2c3440 : 0x34324a, -0.08, 0.15, 0));
  g.add(cyl(0.07, 0.07, 0.3, 6, kind === 'factory' ? 0x2c3440 : 0x34324a, 0.08, 0.15, 0));
  g.add(ball(0.16, SKIN[i % SKIN.length], 0, 0.9, 0, 10));
  if (kind === 'factory') { const h = mesh(new T.SphereGeometry(0.18, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffd21a), 0, 0.93, 0); g.add(h); }
  else { const hair = mesh(new T.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), [0x2a1a10, 0x5a3a20, 0x111111][i % 3], 0, 0.93, -0.01); g.add(hair); }
  const happy = ball(0.07, glow(0xffd166), 0, 1.3, 0, 6); happy.visible = false; g.add(happy);
  R.root.add(g);
  return { g, happy, phase: (i / n) * 12, kind };
}

// đường đi: từ trái vào quầy/chỗ làm, đứng một lúc, ra phải
function walkerPos(w, t) {
  const L = 12, u = ((t + w.phase) % L) / L;
  const shop = w.kind !== 'factory';
  const stop = shop ? new T.Vector3(0.35 + (w.phase % 1) * 0.5, 0, 1.75) : new T.Vector3(-0.6 + (w.phase % 3) * 0.6, 0, 0.35 + ((w.phase | 0) % 3) * 1.05 - 0.05);
  const A = new T.Vector3(-6.0, 0, 2.75), B = new T.Vector3(6.0, 0, 2.75), A2 = new T.Vector3(stop.x - 0.6, 0, 2.75), B2 = new T.Vector3(stop.x + 0.6, 0, 2.75);
  let p, face, at = false;
  if (u < 0.3) { p = A.clone().lerp(A2, u / 0.3); face = Math.PI / 2; }
  else if (u < 0.38) { p = A2.clone().lerp(stop, (u - 0.3) / 0.08); face = Math.PI; }
  else if (u < 0.6) { p = stop.clone(); face = Math.PI; at = true; }
  else if (u < 0.68) { p = stop.clone().lerp(B2, (u - 0.6) / 0.08); face = 0; }
  else { p = B2.clone().lerp(B, (u - 0.68) / 0.32); face = Math.PI / 2; }
  return { p, face, at, u, edge: u < 0.04 || u > 0.96 };
}

export function cheer() { if (R) R.bounce = 1; }
export function show(v) { if (!R) return; R.visible = v; R.canvas.style.visibility = v ? 'visible' : 'hidden'; if (v) start(); }

function start() { if (!R || R.running) return; R.running = true; let last = 0; const loop = (ts) => { if (!R.visible || document.hidden) { R.running = false; return; } requestAnimationFrame(loop); if (ts - last < 30) return; const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; frame(dt); }; requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && R && R.visible) start(); });

function frame(dt) {
  const t = (R.t += dt);
  if (!R.drag) R.target += dt * 0.05;
  R.angle += (R.target - R.angle) * Math.min(1, dt * 3);
  const portrait = R.camera.aspect < 1;
  const ex = Math.max(0, (R.h || 2.6) - 2.6), dist = (portrait ? 24 : 15) + ex * 2.4, hgt = (portrait ? 10.5 : 7) + ex * 1.2;
  const sway = Math.sin(R.angle) * 0.55; // xoay qua lại quanh mặt tiền, không ra sau lưng
  R.camera.position.set(Math.sin(sway) * dist, hgt, Math.cos(sway) * dist);
  R.camera.lookAt(0, (portrait ? -3.6 : 0.4) + ex * 0.45, 0);
  if (R.bounce > 0) { R.bounce = Math.max(0, R.bounce - dt * 1.6); const s = 1 + Math.sin(R.bounce * Math.PI * 3) * 0.05 * R.bounce; R.main && R.main.scale.set(s, 1 / s, s); }
  if (R.buddy) { R.buddy.position.y = Math.abs(Math.sin(t * 2.2)) * 0.06; R.buddyHead.rotation.z = Math.sin(t * 1.3) * 0.12; R.buddy.rotation.y = 0.35 + Math.sin(t * 0.7) * 0.25; }
  for (const a of R.anim) {
    const o = a.o;
    if (a.f === 'sway') o.rotation.z = Math.sin(t * 1.6 + a.p) * 0.12;
    else if (a.f === 'flicker') o.intensity = 5 + Math.sin(t * 9) * 0.6 + Math.sin(t * 23) * 0.4;
    else if (a.f === 'twinkle') o.scale.setScalar(0.8 + (Math.sin(t * 3 + a.p) * 0.5 + 0.5) * 0.6);
    else if (a.f === 'wave') o.position.y = 0.36 + Math.sin(t * 5) * 0.04;
    else if (a.f === 'neon') o.material.color.setScalar(Math.sin(t * 2.3) > -0.85 ? 1 : 0.4);
    else if (a.f === 'smoke') { const u = (t * 0.25 + a.p) % 1; o.position.set(2.0 + u * 0.8, 1.8 + 2.3 + u * 2.2, -0.7 - u * 0.3); o.scale.setScalar(0.6 + u * 1.6); o.material.opacity = 0.55 * (1 - u); }
    else if (a.f === 'belt') { const u = (t * 0.12 + a.p) % 1; o.position.x = -1.7 + u * 3.4; o.visible = u > 0.02 && u < 0.98; }
    else if (a.f === 'robot') { o.rotation.y = Math.sin(t * 0.9) * 1.2; a.e.rotation.z = -0.4 + Math.sin(t * 1.8) * 0.4; }
    else if (a.f === 'forklift') { o.position.z = 2.0 + Math.sin(t * 0.5) * 0.9; o.rotation.y = Math.cos(t * 0.5) > 0 ? Math.PI : 0; }
    else if (a.f === 'flag') { o.rotation.y = Math.sin(t * 3) * 0.25; o.scale.x = 1 + Math.sin(t * 5) * 0.06; }
  }
  for (const w of R.walkers) {
    const s = walkerPos(w, t);
    w.g.position.copy(s.p); w.g.rotation.y = s.face;
    w.g.position.y = s.at ? 0 : Math.abs(Math.sin(t * 9 + w.phase)) * 0.06;
    w.g.visible = !s.edge;
    w.happy.visible = s.at && s.u > 0.47;
    if (w.happy.visible) w.happy.position.y = 1.3 + Math.sin(t * 6) * 0.05;
  }
  R.motes.rotation.y += dt * 0.03;
  R.renderer.render(R.scene, R.camera);
}

function bindInput() {
  const c = R.canvas;
  let x0 = null, a0 = 0, moved = 0, tDown = 0;
  c.addEventListener('pointerdown', (e) => { x0 = e.clientX; a0 = R.target; moved = 0; tDown = performance.now(); R.drag = true; try { c.setPointerCapture(e.pointerId); } catch {} });
  c.addEventListener('pointermove', (e) => { if (x0 == null) return; const dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx)); R.target = a0 - dx / 160; });
  const up = () => { if (x0 != null && moved < 8 && performance.now() - tDown < 600) { R.bounce = 1; R.onTap && R.onTap(); } x0 = null; R.drag = false; };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { x0 = null; R.drag = false; });
}

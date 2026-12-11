// Bản đồ 3D: chuỗi đảo bay low-poly, mỗi đảo là 1 ải (ngày) của phó bản. Đảo cuối là thành trùm.
import * as T from '../vendor/three.min.js';

let R = null; // renderer state

export function initWorld(canvas, labelsEl, onPick) {
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: true, powerPreference: 'low-power' }); }
  catch { return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x140d3a, 14, 46);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 200);
  scene.add(new T.HemisphereLight(0xbfb4ff, 0x2a1450, 1.1));
  const sun = new T.DirectionalLight(0xffe2b0, 2.2); sun.position.set(6, 12, 8); scene.add(sun);
  const rim = new T.DirectionalLight(0x6fb6ff, 0.9); rim.position.set(-8, 4, -10); scene.add(rim);

  // sao / đom đóm
  const N = 420, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 30 - 8; pos[i * 3 + 2] = -Math.random() * 90 + 12; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const stars = new T.Points(pg, new T.PointsMaterial({ color: 0xffe9a8, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending }));
  scene.add(stars);

  // mây
  const clouds = new T.Group();
  const cm = new T.MeshStandardMaterial({ color: 0xd9d2ff, roughness: 1, flatShading: true, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 14; i++) {
    const g = new T.Group();
    for (let k = 0; k < 4; k++) { const m = new T.Mesh(new T.IcosahedronGeometry(0.8 + Math.random() * 0.7, 0), cm); m.position.set(k * 0.9 - 1.3, Math.random() * 0.3, Math.random() * 0.4); m.scale.y = 0.6; g.add(m); }
    g.position.set((Math.random() - 0.5) * 26, -3 - Math.random() * 3, -i * 6 + 4);
    clouds.add(g);
  }
  scene.add(clouds);

  const world = new T.Group(); scene.add(world);
  R = { renderer, scene, camera, world, stars, clouds, canvas, labelsEl, onPick, islands: [], labels: [], focus: 0, target: 0, t: 0, running: false, visible: true, dirty: true };
  resize();
  window.addEventListener('resize', resize);
  bindInput();
  return true;
}

function resize() {
  if (!R) return;
  const w = window.innerWidth, h = window.innerHeight;
  R.renderer.setSize(w, h, false);
  R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  R.dirty = true;
}

const islandPos = (i) => new T.Vector3(Math.sin(i * 1.05) * 2.6, i * 0.35, -i * 4.6);

// days: [{day, title, color, state:'done'|'cur'|'lock', stars, exam}]
export function setIslands(days, focusIdx) {
  if (!R) return;
  R.world.clear();
  R.islands = []; R.labels.forEach((l) => l.remove()); R.labels = [];
  const lowPoly = (geo, color, opts = {}) => new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...opts }));
  days.forEach((d, i) => {
    const g = new T.Group();
    const p = islandPos(i); g.position.copy(p);
    const lock = d.state === 'lock';
    const top = new T.Color(d.color); if (lock) top.lerp(new T.Color(0x4a4570), 0.75);
    const grass = lowPoly(new T.CylinderGeometry(1.55, 1.25, 0.45, 7), top);
    g.add(grass);
    const rock = lowPoly(new T.ConeGeometry(1.25, 2.4, 7), lock ? 0x2c2850 : 0x5b3f8a);
    rock.rotation.x = Math.PI; rock.position.y = -1.42; g.add(rock);
    const rock2 = lowPoly(new T.ConeGeometry(0.5, 1.2, 5), lock ? 0x2c2850 : 0x3f2a6e);
    rock2.rotation.x = Math.PI; rock2.position.set(0.6, -2.4, 0.2); g.add(rock2);
    if (d.exam) {
      // thành trùm: chùa nhiều tầng
      const red = lock ? 0x5a4a6a : 0xd6283f, gold = lock ? 0x6b6580 : 0xffc145;
      for (let k = 0; k < 3; k++) {
        const s = 1 - k * 0.22;
        const b = lowPoly(new T.BoxGeometry(1.2 * s, 0.5, 1.2 * s), red); b.position.y = 0.48 + k * 0.62; g.add(b);
        const roof = lowPoly(new T.ConeGeometry(1.15 * s, 0.38, 4), gold, { metalness: 0.4, roughness: 0.4 }); roof.rotation.y = Math.PI / 4; roof.position.y = 0.88 + k * 0.62; g.add(roof);
      }
      const orb = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), new T.MeshBasicMaterial({ color: lock ? 0x777777 : 0xff3355 }));
      orb.position.y = 2.6; g.add(orb); g.userData.orb = orb;
    } else {
      // cây + đá trang trí
      const seed = (i * 9301 + 49297) % 233280;
      const nT = 2 + (seed % 2);
      for (let k = 0; k < nT; k++) {
        const a = (seed / 233280) * 6.28 + k * 2.2, r = 0.7 + (k % 2) * 0.35;
        const tree = new T.Group();
        const trunk = lowPoly(new T.CylinderGeometry(0.06, 0.08, 0.35, 5), 0x6b4226); trunk.position.y = 0.38; tree.add(trunk);
        const leaf = lowPoly(new T.ConeGeometry(0.32, 0.75, 6), lock ? 0x3b4a4a : 0x2fbf71); leaf.position.y = 0.85; tree.add(leaf);
        tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(tree);
      }
      // đèn lồng / bia đá giữa đảo
      const stone = lowPoly(new T.BoxGeometry(0.34, 0.5, 0.18), lock ? 0x4b476a : 0xe9e3ff); stone.position.set(0, 0.47, 0.35); g.add(stone);
    }
    if (d.state === 'done') {
      const flag = new T.Group();
      const pole = lowPoly(new T.CylinderGeometry(0.03, 0.03, 1.1, 5), 0xeeeeee); pole.position.y = 0.75; flag.add(pole);
      const cloth = lowPoly(new T.BoxGeometry(0.45, 0.28, 0.02), 0xffc145, { metalness: 0.3 }); cloth.position.set(0.24, 1.15, 0); flag.add(cloth);
      flag.position.set(-0.8, 0, -0.3); g.add(flag);
    }
    if (d.state === 'cur') {
      const beam = new T.Mesh(new T.CylinderGeometry(0.35, 1.0, 9, 20, 1, true), new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.11, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
      beam.position.y = 4.4; g.add(beam);
      const ring = new T.Mesh(new T.TorusGeometry(1.75, 0.05, 8, 48), new T.MeshBasicMaterial({ color: 0xffd166 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring); g.userData.ring = ring;
    }
    g.userData.day = d.day; g.userData.phase = i * 0.7; g.userData.baseY = p.y;
    R.world.add(g); R.islands.push(g);

    const el = document.createElement('div');
    el.className = 'lbl ' + (d.state === 'cur' ? 'cur' : d.state === 'lock' ? 'lock' : '');
    el.innerHTML = `<div class="d">${d.exam ? '👹 ' : ''}${d.label}</div><div class="s">${d.state === 'done' ? '⭐'.repeat(d.stars || 1) : d.state === 'lock' ? '🔒' : ''}</div>`;
    R.labelsEl.appendChild(el); R.labels.push(el);
  });
  // đường nối: chuỗi hạt sáng
  const pts = days.map((_, i) => islandPos(i).add(new T.Vector3(0, 0.3, 0)));
  if (pts.length > 1) {
    const curve = new T.CatmullRomCurve3(pts);
    const M = days.length * 9;
    const doneUpTo = days.findIndex((d) => d.state !== 'done');
    const gold = new T.MeshBasicMaterial({ color: 0xffd166 }), dim = new T.MeshBasicMaterial({ color: 0x6d64b0 });
    const geo = new T.SphereGeometry(0.07, 6, 6);
    for (let k = 0; k <= M; k++) {
      const u = k / M, i = u * (days.length - 1);
      const m = new T.Mesh(geo, doneUpTo === -1 || i < doneUpTo ? gold : dim);
      m.position.copy(curve.getPoint(u)); R.world.add(m);
    }
  }
  R.focus = R.target = focusIdx;
  R.dirty = true;
  start();
}

export function focusOn(i) { if (R) { R.target = Math.max(0, Math.min(R.islands.length - 1, i)); R.dirty = true; } }
export function show(v) { if (!R) return; R.visible = v; R.canvas.style.visibility = v ? 'visible' : 'hidden'; R.labelsEl.style.visibility = v ? 'visible' : 'hidden'; if (v) start(); }

function start() { if (R.running) return; R.running = true; let last = 0; const loop = (ts) => { if (!R.visible || document.hidden) { R.running = false; return; } requestAnimationFrame(loop); if (ts - last < 30) return; const dt = Math.min(0.05, (ts - last) / 1000); last = ts; frame(dt); }; requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && R && R.visible) start(); });

const tmp = new T.Vector3();
function frame(dt) {
  R.t += dt;
  R.focus += (R.target - R.focus) * Math.min(1, dt * 4);
  const f = R.focus, i0 = Math.floor(f), fr = f - i0;
  const a = islandPos(i0), b = islandPos(Math.min(R.islands.length - 1, i0 + 1));
  const look = a.clone().lerp(b, fr);
  const portrait = R.camera.aspect < 1;
  R.camera.position.set(look.x * 0.4 + 0.5, look.y + (portrait ? 9.6 : 5.6), look.z + (portrait ? 16.5 : 10.5));
  R.camera.lookAt(look.x * 0.7, look.y - (portrait ? 3.4 : 0.4), look.z - (portrait ? 5.5 : 2.5));
  R.islands.forEach((g, i) => {
    g.position.y = g.userData.baseY + Math.sin(R.t * 1.2 + g.userData.phase) * 0.12;
    g.rotation.y = Math.sin(R.t * 0.3 + g.userData.phase) * 0.08;
    if (g.userData.ring) { g.userData.ring.rotation.z += dt * 0.8; g.userData.ring.scale.setScalar(1 + Math.sin(R.t * 3) * 0.04); }
    if (g.userData.orb) g.userData.orb.scale.setScalar(1 + Math.sin(R.t * 4) * 0.25);
    // nhãn
    tmp.copy(g.position); tmp.y += 1.2; tmp.project(R.camera);
    const el = R.labels[i];
    const behind = tmp.z > 1;
    const x = (tmp.x * 0.5 + 0.5) * window.innerWidth, y = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
    el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    el.style.left = '0px'; el.style.top = '0px';
    el.style.opacity = behind || Math.abs(i - f) > 3.5 ? 0 : 1;
  });
  R.stars.rotation.y = Math.sin(R.t * 0.05) * 0.1;
  R.clouds.children.forEach((c, k) => { c.position.x += dt * 0.25 * (k % 2 ? 1 : -1); if (c.position.x > 15) c.position.x = -15; if (c.position.x < -15) c.position.x = 15; });
  R.renderer.render(R.scene, R.camera);
}

function bindInput() {
  const c = R.canvas;
  let y0 = null, f0 = 0, moved = 0, tDown = 0;
  c.addEventListener('pointerdown', (e) => { y0 = e.clientY; f0 = R.target; moved = 0; tDown = performance.now(); c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (y0 == null) return; const dy = e.clientY - y0; moved = Math.max(moved, Math.abs(dy)); R.target = Math.max(0, Math.min(R.islands.length - 1, f0 - dy / 140)); });
  c.addEventListener('pointerup', (e) => {
    if (y0 != null && moved < 8 && performance.now() - tDown < 600) pick(e.clientX, e.clientY);
    else R.target = Math.round(R.target);
    y0 = null;
  });
  c.addEventListener('wheel', (e) => { R.target = Math.max(0, Math.min(R.islands.length - 1, R.target + Math.sign(e.deltaY) * 0.5)); }, { passive: true });
}
function pick(x, y) {
  const ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1), R.camera);
  const hits = ray.intersectObjects(R.islands, true);
  if (hits.length) {
    let o = hits[0].object; while (o && o.userData.day == null) o = o.parent;
    if (o) { R.target = R.islands.indexOf(o); R.onPick(o.userData.day); }
  }
}

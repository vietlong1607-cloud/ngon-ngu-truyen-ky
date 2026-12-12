// Ngôn Ngữ Truyền Kỳ — khung app dùng chung cho mọi ngôn ngữ. Nội dung nằm hết trong data/*.json
import { S, save, resetAll, today, dayDiff, levelOf, rankOf, QUESTS, dailyRoll, questsDone, addXp, streakNow,
  courseState, setMode, buildSchedule, currentDay, srsGrade, srsDue, srsWeak, srsSeen, mastery, addCoins, cay, grantTk, TK_CAP, FRZ_WEEK, markDayDone, srsFilter, srsReset, backDay } from './store.js?v=29';
import { ITEMS, ALL_ITEMS, RATE, PITY, RNAME, RZH, GIFTS, BOND, TIERS, SHARD, RWHY, ICO } from './items.js?v=29';
import { meHTML, composeMe, DEFAULT_ME, SKIN, HAIRC, HAIR, STARTER } from './avatar.js?v=29';
import { autoIcons } from './icons.js?v=29';
import * as PHOM from './pho.js?v=29';
const VER = new URL(import.meta.url).search; // A53: dữ liệu theo số phiên bản
import { speak, hasTTS, hasASR, listen, stopListen, scoreSpeech, preloadPinyin, recordPitch, classifyTone, sylParts } from './speech.js?v=29';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let INDEX = null, C = null, PLAN = null, view = 'map', world3d = null, lessonOn = false, PHO = null;

// ---------- tiện ích ----------
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, r = Math.random) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pick = (arr, n, r = Math.random) => shuffle(arr, r).slice(0, n);
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms); }
const tones = () => !!C?.script?.tones;
function pyHTML(roman) {
  const arr = Array.isArray(roman) ? roman : String(roman).split(' ');
  if (!tones()) return `<span class="py">${esc(arr.join(' '))}</span>`;
  return `<span class="py">${arr.map((s) => `<span class="t${sylParts(s).tone}">${esc(s)}</span>`).join(' ')}</span>`;
}
function pyLine(str) {
  if (!tones()) return esc(str);
  return String(str).split(' ').map((s) => { const t = sylParts(s).tone; return `<span class="t${t}">${esc(s)}</span>`; }).join(' ');
}
const say = (text, slow) => speak(text, C.speech.tts, S.settings.rate, !!slow);

// âm thanh hiệu ứng
let actx = null;
function sfx(kind) {
  if (!S.settings.sfx) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [660, 990], bad: [220, 160], up: [523, 659, 784, 1047], tap: [880], coin: [1568, 2093], rattle: [196, 233, 196, 233, 196] }[kind] || [440];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      const t0 = actx.currentTime + i * (kind === 'coin' ? 0.05 : kind === 'rattle' ? 0.11 : 0.09);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.25);
    });
  } catch {}
}
function confetti(n = 70) {
  const fx = $('#fx'); const cols = ['#ffd166', '#2ee6a6', '#ff4d6d', '#5aa9ff', '#b197fc', '#fff'];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'); d.className = 'conf';
    d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[i % cols.length];
    d.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px'); d.style.setProperty('--rot', Math.random() * 900 + 'deg');
    d.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; d.style.animationDelay = Math.random() * 0.4 + 's';
    fx.appendChild(d); setTimeout(() => d.remove(), 3800);
  }
}
function xpPop(n, el, text) {
  const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
  const d = document.createElement('div'); d.className = 'xp-pop' + (text ? ' coin' : ''); d.textContent = text || '+' + n + ' XP';
  d.style.left = r.left + r.width / 2 - 30 + 'px'; d.style.top = r.top + 'px';
  $('#fx').appendChild(d); setTimeout(() => d.remove(), 1000);
}
function gainXp(n, el) {
  if (L && L.xpOff) return; // A82: thi lại trong cùng ngày không cộng XP (chặn cày cấp bằng thi lại)
  const up = addXp(n);
  if (el) xpPop(n, el);
  if (up && L && !L.done) { L.pendingUp = levelOf(S.xp).level; sfx('up'); toast('⬆️ Lên cấp ' + L.pendingUp + '!'); return; }
  if (up) showLevelUp();
}
function showLevelUp() {
  {
    const L = levelOf(S.xp).level; sfx('up'); confetti(90);
    const d = document.createElement('div'); d.className = 'levelup';
    d.innerHTML = `<div><div class="small" style="font-size:16px;font-weight:900;letter-spacing:2px">LÊN CẤP!</div><div class="n">${L}</div><div class="h1">${rankOf(L)}</div><button class="btn sm" style="margin:14px auto 0">Tuyệt vời</button></div>`;
    d.querySelector('button').onclick = () => d.remove();
    $('#fx').appendChild(d); d.style.pointerEvents = 'auto';
  }
}

// ---------- nạp dữ liệu ----------
const allTracks = () => INDEX.languages.flatMap((l) => l.tracks.map((t) => ({ ...t, lang: l })));
const allCourses = () => allTracks().flatMap((t) => t.courses.map((c) => ({ ...c, track: t })));
const TH = () => C.theme;
const themeIcon = () => TH().icon || (TH().kind === 'factory' ? '🏭' : '🍵');
const isShop = () => TH().kind !== 'factory';
const HOME = () => TH().home || (TH().kind === 'factory' ? 'Xưởng' : 'Tiệm');
const home = () => HOME().toLowerCase();
const coins = () => courseState(C.id).coins;
function earn(n, el) { addCoins(C.id, n); if (L) L.coins = (L.coins || 0) + n; if (el) setTimeout(() => xpPop(0, el, '+' + n + ' ' + TH().currency), 160); const c = $('#coinchip b'); if (c) c.textContent = coins(); }
function shopRank() { const r = TH().ranks; return r[Math.min(r.length - 1, Math.floor(courseState(C.id).owned.length / 2))]; }
function storyOpen() {
  const cs = courseState(C.id), n = C.story.length;
  const done = PLAN ? PLAN.filter((p) => !p.exam && cs.days[p.day]?.done).length : 0, Ld = PLAN ? PLAN.length - 1 : n;
  let k = 0; while (k < n && done >= Math.floor((k * Ld) / n)) k++;
  return k; // số chương đã mở
}
async function loadCourse(id) {
  const meta = allCourses().find((c) => c.id === id) || allCourses().find((c) => !c.soon);
  const res = await fetch('data/' + meta.file + VER);
  C = await res.json();
  C._w = Object.fromEntries(C.words.map((w) => [w.id, w]));
  C._u = Object.fromEntries(C.units.map((u) => [u.id, u]));
  C._g = Object.fromEntries(C.grammar.map((g) => [g.id, g]));
  const cs = courseState(C.id);
  // Dữ liệu cấp học đổi bản (vd HSK 2.0 → HSK 3.0): mã từ đã khác, nên làm lại lịch + độ thuộc, giữ tiền, đồ, truyện
  if ((cs.dataVer || 1) !== (C.dataVer || 1)) {
    if (cs.mode) { cs.mode = null; cs.days = {}; cs.prog = {}; cs.exam = { best: 0, tries: 0 }; cs.upgraded = true; }
    srsReset(C.id); cs.dataVer = C.dataVer || 1; save(); // A69
  }
  srsFilter((id) => !!C._w[id]);
  PLAN = cs.mode ? buildSchedule(C, cs.mode) : null;
  document.body.dataset.theme = C.theme.kind;
  if (tones()) preloadPinyin();
}

// A72: điện thoại đóng app chạy nền → lưu giờ học + chỗ đang học. A75: lưu lỗi (máy đầy) thì báo, không im lặng.
document.addEventListener('visibilitychange', () => { if (document.hidden && L) { addStudyTime(); save(); } });
// spec 004 FR-01: khung cố định. Vùng cuộn .screen nằm GIỮA thanh trên và thanh dưới, đo lại mỗi lần vẽ màn
function fitBars() {
  const hd = app.querySelector(':scope > .hud'), nv = app.querySelector(':scope > .nav'), sc = app.querySelector(':scope > .screen'), b = document.body, rs = document.documentElement.style;
  b.classList.toggle('has-hud', !!hd); b.classList.toggle('has-nav', !!nv); b.classList.toggle('has-scr', !!sc);
  measureBars(); setTimeout(measureBars, 150); setTimeout(measureBars, 500); // A86b: thanh dưới nở thêm vài px sau khi vẽ (412px), đo lại
  if (window.ResizeObserver) { BarRO = BarRO || new ResizeObserver(() => fitBars()); if (BarRO.hd !== hd || BarRO.nv !== nv) { BarRO.disconnect(); BarRO.hd = hd; BarRO.nv = nv; hd && BarRO.observe(hd); nv && BarRO.observe(nv); } } // icon/phông nạp sau làm thanh đổi cao
}
let BarRO = null;
function measureBars() {
  const hd = app.querySelector(':scope > .hud'), nv = app.querySelector(':scope > .nav'), rs = document.documentElement.style;
  // A86b: đo cỡ BỐ CỤC (offset*), không đo khung đang trượt vào (transform) → không kẹt số nhỏ ở 412px
  if (hd) rs.setProperty('--hud-b', Math.ceil(hd.offsetTop + hd.offsetHeight) + 'px');
  if (nv) rs.setProperty('--nav-h', Math.ceil(nv.offsetHeight + Math.max(0, innerHeight - nv.offsetTop - nv.offsetHeight)) + 'px');
}
new MutationObserver(fitBars).observe(app, { childList: true }); addEventListener('resize', fitBars);
app.addEventListener('animationend', fitBars); app.addEventListener('load', fitBars, true); document.fonts && document.fonts.ready.then(fitBars);
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });
// spec 004 FR-02: nút/vuốt quay lại của điện thoại đi lùi trong app, không văng ra ngoài
let POP = false, CUR = '@boot', IGN = false; const STK = ['root', '@boot']; // STK: bản sao các mốc lịch sử để biết màn trước là gì
function hPush(v) {
  if (POP || CUR === v) return;
  if (CUR[0] === '@' && STK[STK.length - 2] === v && CUR !== '@boot') { IGN = true; CUR = v; history.back(); return; } // thoát bài về đúng màn cũ: lùi 1 mốc, không chồng mốc
  if (CUR === '@boot') { history.replaceState({ tk: v }, ''); STK[STK.length - 1] = v; } else { history.pushState({ tk: v }, ''); STK.push(v); }
  CUR = v;
}
function rearm() { history.pushState({ tk: CUR }, ''); STK.push(CUR); }
addEventListener('popstate', (e) => {
  const st = (e.state && e.state.tk) || 'root'; STK.pop();
  if (IGN) { IGN = false; return; }
  const co = document.querySelector('.coach'), md = [...document.querySelectorAll('.modal')].pop();
  if (co) { co.click(); rearm(); return; }
  if (md) { // nút quay lại = bấm nút đóng của hộp (1 nút → nút đó; nhiều nút → nút 'ghost'), để màn vẽ lại đúng như bấm tay
    const bs = [...md.querySelectorAll('.m-btns [data-i]')], b = bs.find((x) => x.hasAttribute('data-stay')) || (bs.length === 1 ? bs[0] : bs.find((x) => x.classList.contains('ghost'))); // A89: hộp Thoát game → back = Ở lại
    rearm(); if (b) b.click(); else md.remove(); return; }
  const q = $('#quit');
  if (q) { rearm(); modal(`<div class="m-kick">Thoát bài?<small class="zh">退出</small></div><p style="text-align:center">Chỗ đang học đã được lưu, lúc khác vào học tiếp.</p>`, [{ t: 'Học tiếp', cls: 'ghost' }, { t: 'Thoát bài', fn: () => q.click() }]); return; }
  if (view === 'creator' && !S.me) { rearm(); return; }
  if (st === 'root') { rearm(); modal(`<div class="m-kick">Thoát game?<small class="zh">退出游戏</small></div><p style="text-align:center">Tiến độ đã lưu. Mở lại lúc nào cũng chơi tiếp được.</p>`, [{ t: 'Ở lại', cls: 'jade', stay: 1 }, { t: 'Thoát', cls: 'ghost', fn: () => { history.go(-2); setTimeout(() => window.close(), 400); } }]); return; }
  if (st[0] === '@') { history.back(); return; } // bài/truyện đã đóng: bỏ qua mốc cũ
  POP = true; try { go(st); } finally { POP = false; } CUR = st;
});
history.replaceState({ tk: 'root' }, ''); history.pushState({ tk: '@boot' }, '');
addEventListener('save-fail', () => toast('Máy không lưu được tiến độ (bộ nhớ trình duyệt đầy). Xoá bớt dữ liệu trình duyệt rồi mở lại nhé.', 5000));
async function boot() {
  INDEX = await (await fetch('data/index.json' + VER)).json();
  dailyRoll();
  if (!S.active) { renderOnboard(); return; }
  await loadCourse(S.active);
  if (!courseState(C.id).mode) { renderModes(true); return; }
  go(market() ? 'pho' : 'map');
}

// ---------- HUD + điều hướng ----------
function hud() {
  const L = levelOf(S.xp);
  const pct = L.into / L.need, R = 16, circ = 2 * Math.PI * R;
  return `<div class="hud">
    <button class="chip world" data-go="worlds"><span class="ico">${themeIcon()}</span><span>${esc(C.title)}</span></button>
    <div class="chip" id="strk" title="Chuỗi ngày"><span class="ico">🔥</span>${streakNow()}</div>
    <button class="chip" id="coinchip" data-go="shop" title="Tiền của ${esc(TH().name)}"><span class="ico">💰</span><b>${coins()}</b></button>
    <button class="lvl" data-go="profile" title="Cấp"><svg viewBox="0 0 38 38"><circle cx="19" cy="19" r="${R}" fill="#1d1452" stroke="rgba(255,255,255,.12)" stroke-width="4"/><circle cx="19" cy="19" r="${R}" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct)}"/></svg><b>${L.level}</b></button>
  </div>`;
}
function modeName() { const m = C.modes.find((x) => x.days === courseState(C.id).mode); return m ? `${m.name} ${m.days} ngày` : ''; }
function nav() {
  const due = srsDue(C.id).length;
  const unread = Math.max(0, storyOpen() - courseState(C.id).story.read);
  const items = [market() ? ['pho', themeIcon(), 'Phố chợ', '街道'] : ['map', themeIcon(), HOME(), '小店'], ['review', '🔁', 'Ôn tập', '复习'], ['chat', '💬', 'Tin nhắn', '消息'], ['gym', '🎙️', 'Luyện âm', '发音'], ['profile', '👤', 'Hồ sơ', '我的']];
  const badge = (k) => (k === 'review' && due ? `<span class="dot">${due > 99 ? '99+' : due}</span>` : k === 'chat' && unread ? `<span class="dot">${unread}</span>` : '');
  return `<div class="nav">${items.map(([k, i, t, z]) => `<button data-go="${k}" class="${view === k || (['map', 'pho'].includes(k) && ['map', 'pho', 'shop', 'days', 'si'].includes(view)) ? 'on' : ''}"><span class="i">${i}</span>${t}<small class="zh">${z}</small>${badge(k)}</button>`).join('')}</div>`;
}
function bindGo(root = app) { root.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { sfx('tap'); go(b.dataset.go); })); }

function go(v) {
  hPush(v);
  if (v === 'si' && view !== 'si') SI = null;
  view = v; lessonOn = false; document.body.classList.remove('qc-open');
  const map = v === 'map';
  if (world3d) world3d.show(map);
  if (PHO) PHO.show(v === 'pho');
  document.body.dataset.mk = market() ? '1' : ''; document.body.classList.toggle('w2', market()); if (!market()) document.body.classList.remove('has-me'); // A60/A78: CHỈ go() quyết lớp body; chế độ chợ thì mọi màn giữ cỡ HUD của chợ
  document.querySelectorAll('.ph-say').forEach((x) => x.remove());
  const r = ({ pho: renderPho, si: renderSi, map: renderMap, review: renderReview, gym: renderGym, profile: renderProfile, worlds: renderWorlds, chat: renderChat, shop: renderShop, days: renderDays, gift: renderGift, ward: renderWard, spin: renderSpin, night: renderNight, along: renderAlong, modes: () => renderModes(false) }[v] || renderMap)();
  Promise.resolve(r).then(() => setTimeout(() => coachFor(v), 450));
}
// FR-13: lần đầu vào mỗi màn / chạm mỗi thứ: 1-2 câu + mũi tên, chỉ 1 lần; Hồ sơ → Xem lại hướng dẫn
const TIPS = {
  map: ['#play', 'Bấm «Mở sạp» để học bài hôm nay. Kéo thanh này lên để xem lịch và nâng cấp.'],
  till: ['#till', 'Két tự đầy khi em vắng, tối đa 8 tiếng. Chạm để thu tiền và đọc lời khách để lại.'],
  dock: ['.dock', 'Quà, Tủ đồ, Vòng quay, Chợ đêm ở cột này.'],
  pho: ['.ph-spot.main', 'Đây là phố chợ. Chạm mặt đường để đi dạo, chạm «Sạp của em» để vào sạp học bài.'],
  inside: ['[data-hot="rack"]', 'Hàng nhập ở chợ sỉ tự bày lên giá treo, kệ, tủ kính. Chạm két thu tiền, chạm cửa để ra phố.'],
  si: [null, 'Chợ sỉ: mặc cả bằng câu tiếng Trung, nói đúng thì giá rẻ hơn.'],
  review: ['#rv', 'Ôn các từ sắp quên. Mỗi ngày 5 phút là đủ.'],
  chat: [null, 'Tin nhắn của bạn hàng. Đọc để mở tiếp truyện.'],
  gym: [null, 'Nghe mẫu rồi nói theo, máy chấm thanh điệu cho em.'],
  profile: ['#editme', 'Chạm ảnh để đổi tóc, màu da. Tên sạp đổi ở ô bên dưới.'],
  gift: [null, 'Học xong bài hôm nay là nhận quà của ngày.'],
  ward: [null, 'Chạm một món để mặc lên người hoặc bày lên sạp.'],
  spin: ['#roll', 'Mỗi vé quay 1 lần, món ra mặc được ngay.'],
  night: [null, 'Chợ đêm để cày thêm sau bài chính, không bắt buộc.'],
  along: [null, 'A Long là bạn hàng dẫn đường cho em.'],
  shop: [null, 'Dùng tiền bán hàng mua đồ nâng cấp sạp.'],
  days: [null, 'Lịch các ngày học. Ngày đã qua chơi lại được.'],
  lesson: ['.pat', 'Khách hỏi bằng tiếng Trung, chạm câu hỏi để nghe. Thanh dưới là kiên nhẫn của khách, trả lời nhanh được boa.'],
};
function coachFor(v) {
  if (!market() || document.querySelector('.modal,.coach')) return;
  S.tips = S.tips || {};
  const keys = v === 'map' ? ['map', 'inside', 'till'] : v === 'pho' ? ['pho', 'dock'] : [v];
  const k = keys.find((x) => TIPS[x] && !S.tips[x]); if (!k) return;
  if (v === 'map' && (view !== 'map' || lessonOn)) return;
  const [sel, txt] = TIPS[k], el = sel ? document.querySelector(sel) : null;
  S.tips[k] = 1; save();
  const d = document.createElement('div'); d.className = 'coach';
  d.innerHTML = `<div class="co-bub"><b>Mẹo</b>${esc(txt)}<small>Chạm để đóng</small></div>`;
  document.body.appendChild(d);
  const bub = d.querySelector('.co-bub');
  if (el) {
    const r = el.getBoundingClientRect(); el.classList.add('co-on');
    const below = r.top < innerHeight / 2;
    bub.classList.add(below ? 'down' : 'up');
    bub.style.left = Math.max(10, Math.min(innerWidth - 270, r.left + r.width / 2 - 130)) + 'px';
    bub.style.setProperty('--ax', Math.max(16, Math.min(244, r.left + r.width / 2 - parseFloat(bub.style.left))) + 'px');
    if (below) bub.style.top = r.bottom + 12 + 'px'; else bub.style.bottom = innerHeight - r.top + 12 + 'px';
  } else bub.classList.add('mid');
  d.onclick = () => { d.remove(); el && el.classList.remove('co-on'); };
}

// ---------- Màn chào: chọn tuyến ----------
function trackCards(cur) {
  return allTracks().map((t) => {
    const open = t.courses.find((c) => !c.soon);
    return `<button class="track ${open ? '' : 'lock'} ${cur === t.id ? 'on' : ''}" data-t="${t.id}" ${open ? '' : 'disabled'}>
      <div class="track-ico">${t.icon}</div>
      <div class="grow"><div class="track-game">${esc(t.game)}</div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p>
      <div class="track-lv">${t.courses.map((c) => `<span class="${c.soon ? 'soon' : ''}">${esc(c.title)}</span>`).join('')}</div></div>
    </button>`;
  }).join('');
}
async function pickTrack(tid) {
  const t = allTracks().find((x) => x.id === tid);
  const started = t.courses.filter((c) => !c.soon && S.courses[c.id]?.mode);
  const c = started.length ? started[started.length - 1] : t.courses.find((x) => !x.soon);
  S.active = c.id; save();
  await loadCourse(S.active);
  courseState(C.id).mode ? go('map') : renderModes(true);
}
function renderOnboard() {
  if (world3d) world3d.show(false);
  app.innerHTML = `<div class="onb">
    <div class="logo"><div class="panda">🐼</div><h1>Ngôn Ngữ Truyền Kỳ</h1><p>Học tiếng Trung như chơi game kinh doanh</p></div>
    <div class="card" style="margin-top:22px">
      <div class="q-kicker">Tên của bạn</div>
      <input class="name" id="nm" maxlength="20" placeholder="Ví dụ: Hà" value="${esc(S.name)}">
    </div>
    <div class="q-kicker" style="margin:18px 4px 8px">Chọn con đường (đổi được sau)</div>
    ${trackCards()}
  </div>`;
  app.querySelectorAll('[data-t]').forEach((el) => (el.onclick = () => { S.name = $('#nm').value.trim() || 'Bạn'; save(); sfx('tap'); pickTrack(el.dataset.t); }));
}

// ---------- Chọn phó bản ----------
function renderModes(first) {
  if (world3d) world3d.show(false);
  const cs = courseState(C.id);
  let sel = cs.mode || C.modes[Math.floor(C.modes.length / 2)].days; // người mới: chọn sẵn mức vừa, không phải mức nặng nhất
  const draw = () => {
    app.innerHTML = `<div class="screen solid" style="padding-top:calc(24px + var(--safe-t))">
      ${first ? '' : '<button class="btn ghost sm" data-go="profile">‹ Quay lại</button>'}
      <div class="h1" style="margin-top:12px">Chọn độ khó phó bản</div>
      ${cs.upgraded ? `<div class="card" style="border-color:var(--gold)"><b style="color:var(--gold)">📢 Bài học đã lên chuẩn mới</b><div class="small">${esc(C.title)} giờ theo ${esc(C.source)}. Tiền, đồ đã mua và truyện vẫn giữ; lịch ngày làm lại từ đầu.</div></div>` : ''}
      <p class="sub">${themeIcon()} <b style="color:var(--ink)">${esc(TH().name)}</b> · ${esc(C.title)}: ${esc(C.subtitle)}. Cùng một kho bài, máy tự chia theo số ngày. Ngày cuối là ${esc(C.exam.title.replace(/^Trùm cuối:\s*/, ''))} (${C.exam.total} điểm, đạt từ ${C.exam.pass}). ${esc(C.exam.note)}.</p>
      ${C.modes.map((m) => `<div class="mode m${m.days} ${sel === m.days ? 'on' : ''}" data-m="${m.days}">
        <div class="days">${m.days}</div>
        <div class="skulls">${'💀'.repeat(m.stars)}${'<span style="opacity:.2">💀</span>'.repeat(3 - m.stars)}</div>
        <h3>${esc(m.name)} · ${m.days} ngày</h3>
        <div class="small" style="color:var(--ink);font-weight:700">⏱ ${esc(m.hours)} · ⚡ XP x${m.xp}</div>
        <p>${esc(m.note)}</p></div>`).join('')}
      <button class="btn" id="go" style="margin-top:8px">${cs.mode && !first ? 'Đổi phó bản (giữ từ, tiền, đồ đã mua)' : TH().playLabel + ' ⚔️'}</button>
      ${first ? '<button class="btn ghost sm" id="back" style="margin:12px auto 0">‹ Chọn lại con đường</button>' : ''}
    </div>`;
    app.querySelectorAll('[data-m]').forEach((el) => (el.onclick = () => { sel = +el.dataset.m; sfx('tap'); draw(); }));
    bindGo();
    if ($('#back')) $('#back').onclick = () => (S.courses && Object.values(S.courses).some((x) => x.mode) ? renderWorlds() : renderOnboard());
    $('#go').onclick = async () => {
      if (cs.mode && cs.mode !== sel && Object.keys(cs.days).length && !confirm('Đổi phó bản sẽ bắt đầu lại lịch ải. Từ đã thuộc vẫn giữ. Đồng ý?')) return;
      if (cs.mode !== sel || first) setMode(C.id, sel);
      if (cs.upgraded) { delete cs.upgraded; save(); }
      PLAN = buildSchedule(C, sel);
      await ensureWorld();
      go('map');
    };
  };
  draw();
}

// ---------- Trang chủ: tiệm trà / xưởng ----------
let worldKind = null;
async function ensureWorld() {
  const want = market() ? '2d' : '3d';
  if (world3d !== null && worldKind === want) return;
  if (world3d) world3d.show(false);
  worldKind = want;
  const canvas = $('#world');
  try {
    const m = await import(want === '2d' ? './market2d.js?v=29' : './town3d.js?v=29');
    if (want === '3d') { canvas.style.display = ''; const b = document.getElementById('world2d'); if (b) b.style.visibility = 'hidden'; }
    const ok = m.initTown(canvas, () => { if (view === 'map' && !lessonOn) { sfx('tap'); go('shop'); } }, () => { if (view === 'map' && !lessonOn) { sfx('tap'); go('along'); } }, () => { if (view === 'map' && !lessonOn) { sfx('tap'); go(opened('ward') ? 'ward' : 'profile'); } }, (id) => { if (view === 'map' && !lessonOn) { sfx('tap'); hotTap(id); } });
    world3d = ok ? m : false;
  } catch (e) { console.warn('Cảnh lỗi, dùng trang phẳng', e); world3d = false; }
}
function dayState(p) {
  const cs = courseState(C.id);
  const cur = currentDay(C.id, PLAN);
  return cs.days[p.day]?.done ? 'done' : p.day === cur ? 'cur' : 'lock';
}
function townRefresh() {
  if (!world3d) return;
  const cs = courseState(C.id);
  const t = market() ? tillNow() : null, mq = market() && cay().eq.mq && cay().inv[cay().eq.mq] ? cay().eq.mq : '';
  world3d.setTown({ kind: TH().kind, me: market() && S.me ? meSVG() + spk(wornTier(), 1) : '', vip: eqTier() === 'l', decor: market() ? cay().eq.d.filter((i) => IT[i]).sort((x, y) => 'lerc'.indexOf(IT[x].r) - 'lerc'.indexOf(IT[y].r)).slice(0, 3).map((i) => `<span class="dc r-${IT[i].r}" title="${esc(IT[i].n)}">${IT[i].e}</span>`).join('') : '', owned: cs.owned, patrons: 2 + Math.floor(cs.owned.length / 2) + Math.min(2, Object.keys(cs.days).length),
    inside: market(), mq, till: t ? { v: t.v, full: t.h >= TILL_H, cur: TH().currency } : null, stock: market() ? stockN() : null, shelf: market() ? shelfPlan() : null, spk });
}
function buddyLine() {
  const cs = courseState(C.id), b = TH().buddy, shop = isShop();
  const cheapest = TH().builds.filter((x) => !cs.owned.includes(x.id)).sort((a, c) => a.cost - c.cost)[0];
  const unread = storyOpen() - cs.story.read;
  const due = srsDue(C.id).length;
  dailyRoll();
  if (market() && !cay().tut) return `Chào ${esc(S.name || 'em')}! Đây là sạp của em đấy. Sẵn sàng thì bấm «Mở sạp», anh dạy em mặc cả câu đầu tiên.`;
  if (market() && !S.daily.lessons && new Date().getHours() >= 20) return `Tối rồi mà ${esc(S.name || 'em')} chưa học bài hôm nay. Mở sạp học bài đi, anh ngồi trông sạp cùng em!`;
  if (unread > 0) return `Có tin nhắn mới từ ${esc(Object.values(C.chars).find((c) => c.zh)?.name || 'bạn')}! Vào 💬 đọc nhé.`;
  if (cheapest && cs.coins >= cheapest.cost) return `Đủ tiền mua ${cheapest.emoji} ${esc(cheapest.name)} rồi! Chạm vào ${home()} để nâng cấp.`;
  if (due >= 10) return `Có ${due} từ sắp quên. Ôn 5 phút để khỏi quên nhé!`;
  if (cheapest) return `Còn ${cheapest.cost - cs.coins}${TH().currency} nữa là mua được ${cheapest.emoji} ${esc(cheapest.name)}.`;
  return shop ? HOME() + ' mình đẹp nhất chợ rồi! Giữ chuỗi ngày nhé.' : 'Xưởng chạy hết công suất rồi! Giữ chuỗi ngày nhé.';
}

// ---------- Nhân vật của mình (spec 001 US1) ----------
// spec 003: mặc theo ô. Save cũ chỉ có c.eq.o (1 món) → chuyển sang ô của món đó.
function worn() {
  const c = cay();
  if (c.eq.o) { const x = IT[c.eq.o]; if (x && x.t === 'o') c.eq.w[x.s] = x.id; c.eq.o = null; save(); }
  return Object.fromEntries(Object.entries(c.eq.w).filter(([, id]) => IT[id] && c.inv[id]));
}
function wearItem(x) { // mặc/cởi 1 món; bộ liền thay áo + quần và ngược lại
  const w = cay().eq.w;
  if (w[x.s] === x.id) { delete w[x.s]; return false; }
  if (x.s === 'dress') { delete w.top; delete w.bot; }
  if (x.s === 'top' || x.s === 'bot') delete w.dress;
  w[x.s] = x.id; return true;
}
const isOn = (x) => (x.t === 'o' ? worn()[x.s] === x.id : cay().eq.d.includes(x.id));
const nmOf = (x) => ((S.me || DEFAULT_ME).g === 'm' && x.nm ? x.nm : x.n);
// lấp lánh: Hiếm nhẹ, Sử thi rõ, Huyền thoại mạnh nhất; đồ Thường không có. Chỉ CSS, máy yếu vẫn mượt
const SPK_N = { r: 3, e: 5, l: 7 }, SPK_AT = [[20, 24], [76, 16], [62, 60], [28, 72], [84, 44], [44, 38], [70, 86]];
function spk(r, body) { const n = SPK_N[r]; if (!n) return ''; const at = body ? SPK_AT.map(([x, y]) => [25 + x / 2, 22 + y * 0.6]) : SPK_AT; return `<i class="glt glt-${r}${body ? ' on-body' : ''}" aria-hidden="true"><s></s>${at.slice(0, n).map(([x, y], i) => `<b style="left:${x}%;top:${y}%;animation-delay:${(-i * 0.47).toFixed(2)}s"></b>`).join('')}</i>`; }
function wornTier() { const rank = { c: 0, r: 1, e: 2, l: 3 }; return Object.values(worn()).map((i) => IT[i]?.r).filter(Boolean).sort((a, b) => rank[b] - rank[a])[0] || ''; }
function eqTier() { // bậc cao nhất trong đồ đang mặc/bày
  const c = cay(), ids = [...[...Object.values(worn()), ...c.eq.d, c.eq.mq].filter((i) => i && c.inv[i]), ...Object.keys(stk())], rank = { c: 0, r: 1, e: 2, l: 3 };
  return ids.map((i) => IT[i]?.r).filter(Boolean).sort((a, b) => rank[b] - rank[a])[0] || '';
}
function meSVG(mode = 'full') { return meHTML(S.me || DEFAULT_ME, worn(), mode === 'head' ? 'head' : 'full'); }
const TPERK = { r: 2, e: 5, l: 10 };
function custBonus() { return TPERK[eqTier()] || 0; }
function renderCreator(first, back) {
  if (world3d) world3d.show(false); if (PHO) PHO.show(false);
  view = 'creator'; hPush('@C');
  const L0 = { ...DEFAULT_ME, ...(S.me || {}) };
  const hasClothes = () => Object.keys(worn()).length > 0;
  const pickStart = first || !hasClothes();
  let nm = S.name && S.name !== 'Bạn' ? S.name : '';
  const lab2 = (vi, zh) => `${vi}<small class="zh">${zh}</small>`;
  const sw = (k, arr, lab) => `<div class="cr-row"><div class="cr-lab">${lab}</div><div class="cr-opts">${arr}</div></div>`;
  const startWorn = () => Object.fromEntries(STARTER[L0.st || 0].ids.map((id) => [IT[id].s, id]));
  const preview = () => meHTML(L0, pickStart ? startWorn() : worn(), 'full');
  function draw() {
    app.innerHTML = `<div class="screen solid creator">
      <div class="h1">${first ? 'Chủ sạp mới là ai?' : 'Sửa nhân vật'}</div>
      <p class="sub">${first ? 'Chọn dáng của chính bạn. Nhân vật này đứng giữa sạp, mặc đồ bạn kiếm được.' : 'Đổi lúc nào cũng được, không mất đồ.'}</p>
      <div class="cr-stage"><div class="cr-me">${preview()}</div></div>
      <div class="card cr-card">
        ${sw('g', [['f', 'Nữ'], ['m', 'Nam']].map(([v, n]) => `<button class="cr-chip ${L0.g === v ? 'on' : ''}" data-k="g" data-v="${v}">${n}</button>`).join(''), lab2('Giới', '性别'))}
        ${sw('h', HAIR[L0.g].map((n, i) => `<button class="cr-chip ${L0.h === i ? 'on' : ''}" data-k="h" data-v="${i}">${n}</button>`).join(''), lab2('Kiểu tóc', '发型'))}
        ${sw('hc', HAIRC.map((x, i) => `<button class="cr-dot ${L0.hc === i ? 'on' : ''}" data-k="hc" data-v="${i}" style="--c:${x.c}" aria-label="Tóc ${x.n}"></button>`).join(''), lab2('Màu tóc', '发色'))}
        ${sw('s', SKIN.map((x, i) => `<button class="cr-dot ${L0.s === i ? 'on' : ''}" data-k="s" data-v="${i}" style="--c:${x.c}" aria-label="${x.n}"></button>`).join(''), lab2('Màu da', '肤色'))}
        ${pickStart ? sw('st', STARTER.map((x, i) => `<button class="cr-chip ${L0.st === i ? 'on' : ''}" data-k="st" data-v="${i}">${x.n}</button>`).join(''), lab2('Bộ đồ đầu', '衣服')) : ''}
        <div class="cr-row"><div class="cr-lab">${lab2('Tên', '名字')}</div><input class="name" id="nm" maxlength="20" placeholder="Ví dụ: Hà" value="${esc(nm)}"></div>
      </div>
      <div class="row2"><button class="btn ghost sm" id="rnd">Ngẫu nhiên</button><button class="btn" id="ok">${first ? 'Vào chợ' : 'Lưu'}</button></div>
    </div>`;
    // chỉ vẽ lại nhân vật + bật nút, không dựng lại cả trang (A29: không nhảy cuộn)
    const refresh = () => {
      app.querySelector('.cr-me').innerHTML = preview();
      app.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('on', String(L0[b.dataset.k]) === b.dataset.v));
    };
    const bind = () => app.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.k;
      L0[k] = k === 'g' ? b.dataset.v : +b.dataset.v;
      if (k === 'g') { L0.h = 0; const box = b.closest('.card').querySelector('[data-k="h"]').parentElement; box.innerHTML = HAIR[L0.g].map((n, i) => `<button class="cr-chip" data-k="h" data-v="${i}">${n}</button>`).join(''); bind(); }
      sfx('tap'); refresh();
    }));
    bind(); refresh();
    $('#rnd').onclick = () => { const r = (n) => Math.floor(Math.random() * n); Object.assign(L0, { h: r(4), hc: r(HAIRC.length), s: r(SKIN.length), st: r(STARTER.length) }); sfx('tap'); refresh(); };
    $('#ok').onclick = () => {
      if (pickStart) STARTER[L0.st || 0].ids.forEach((id) => { if (!cay().inv[id]) giveItem(id); if (!isOn(IT[id])) wearItem(IT[id]); });
      S.me = { ...L0 }; S.name = $('#nm').value.trim() || S.name || 'Bạn'; save(); sfx('up'); go(first ? (market() ? 'pho' : 'map') : back || 'profile');
    };
  }
  draw();
}

async function renderMap() {
  if (market() && !S.me) { renderCreator(true); return; }
  await ensureWorld();
  const cs = courseState(C.id);
  const cur = currentDay(C.id, PLAN);
  if (world3d) { townRefresh(); world3d.show(true); }
  const p = PLAN[cur - 1];
  const cal = Math.min(PLAN.length, dayDiff(cs.start, today()) + 1);
  const pace = cur > cal ? `vượt ${cur - cal} ngày 🚀` : cur === cal ? 'đúng tiến độ ✅' : `chậm ${cal - cur} ngày, cày bù nhé`;
  const allDone = PLAN.every((x) => cs.days[x.day]?.done);
  dailyRoll();
  const qd = QUESTS.filter((q) => S.daily[q.key] >= q.goal).length;
  const shop = isShop();
  const nCust = Math.max(5, Math.min(8, Math.round(p.words.length / 3) + 3));
  app.innerHTML = hud() + `
    ${world3d ? '' : `<div class="flat-town">${themeIcon()}<div>${esc(TH().name)}</div></div>`}
    <div class="town-name"><b>${esc(market() ? shopName() : TH().name)}</b>${market() ? `<small class="zh">${esc(shopZh())}</small>` : ''}<span>${esc(shopRank())} · ${esc(C.world)}</span></div>
    <div class="map-ui">
      <div class="buddy ${market() ? 'has-say' : ''}" ${market() ? 'data-go="along" title="A Long: ' + esc(buddyLine().replace(/<[^>]+>/g, '')) + '"' : ''}><span class="b-face">${buddyFace()}</span><div class="b-say"><b>${esc(TH().buddy.name)}${market() ? ' · ' + esc(BOND[bondLv() - 1].n) : ''}</b>${buddyLine()}</div></div>
      ${market() ? tillBar(nCust) : ''}
      <div class="quest-card ${market() ? 'mini' : ''}" id="qc">
        ${market() ? `<button class="qc-pull" id="qpull" aria-label="Kéo lên xem chi tiết"><i></i></button><div class="qc-line"><span class="badge">${p.exam ? 'TRÙM CUỐI' : 'NGÀY ' + p.day + '/' + PLAN.length}</span><b>${allDone ? 'Đã phá đảo' : esc(p.exam ? C.exam.title : p.title)}</b></div>` : ''}
        <div class="quest-top"><span class="badge">${p.exam ? 'TRÙM CUỐI' : 'NGÀY ' + p.day + '/' + PLAN.length}</span><span class="pace">Ngày thứ ${cal} · ${pace}</span></div>
        <div class="strip">${PLAN.map((x) => `<i class="${dayState(x)} ${x.exam ? 'boss' : ''}"></i>`).join('')}</div>
        <div class="quest-title">${allDone ? '🏆 Đã phá đảo ' + esc(C.title) + '!' : p.exam ? esc(C.exam.title) : (shop ? 'Hôm nay: ' : 'Ca hôm nay: ') + esc(p.title)}</div>
        <div class="quest-meta">
          ${p.exam ? `<span class="pill boss">👹 ${C.exam.sections.reduce((a, s) => a + s.count, 0)} câu · ${C.exam.minutes} phút</span><span class="pill">Đạt từ ${C.exam.pass}/${C.exam.total}</span>`
            : `<span class="pill">${shop ? '🧑‍🤝‍🧑 ' + nCust + ' khách' : '📦 ' + nCust + ' lô hàng'}</span><span class="pill">📜 ${p.words.length} từ mới</span>${p.grammar.length ? `<span class="pill">🧩 ${p.grammar.length} ngữ pháp</span>` : ''}${p.bosses.length ? `<span class="pill boss">👹 Khách khó tính</span>` : ''}`}
          <span class="pill">🎯 ${qd}/${QUESTS.length}</span>
        </div>
        <button class="btn ${p.exam ? 'red' : ''}" id="play">${allDone ? 'Thi lại 👹' : cs.prog[p.day] ? 'Làm tiếp ▶' : p.exam ? 'Vào thi 👹' : esc(TH().playLabel) + (market() ? ' <small class="zh">开店</small>' : '') + ' ▶'}</button>
        <div class="row2"><button class="btn ghost sm" data-go="shop">🛠️ Nâng cấp<small class="zh">升级</small></button><button class="btn ghost sm" data-go="days">📅 Lịch ${PLAN.length} ngày<small class="zh">日程</small></button></div>
        ${market() ? `<button class="btn ghost sm rush-b" id="rush" ${seenIds().length >= 4 ? '' : 'disabled'}>⏱ Giờ cao điểm 60 giây<small class="zh">高峰时间</small></button>` : ''}
      </div>
    </div>` + nav();
  if (!market()) app.insertAdjacentHTML('beforeend', dockHTML()); // FR-11: trong sạp không có cột nút, các nút ở ngoài phố
  bindGo(); bindDock();
  $('#play').onclick = () => { sfx('tap'); if (market() && !cay().tut) startTutorial(); else openDay(p.day); };
  if (market()) {
    const qc = $('#qc'); const qset = (mini) => { qc.classList.toggle('mini', mini); document.body.classList.toggle('qc-open', !mini); }; qset(true); $('#qpull').onclick = () => { qset(!qc.classList.contains('mini')); sfx('tap'); };
    let y0 = null; qc.addEventListener('touchstart', (e) => (y0 = e.touches[0].clientY), { passive: true });
    qc.addEventListener('touchend', (e) => { if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; if (dy < -30) qset(false); if (dy > 30) qset(true); y0 = null; });
    if ($('#rush')) $('#rush').onclick = startRush;
    const tb = $('#till'); if (tb) tb.onclick = collectTill;
  }
  seedStudied();
  // spec 001: lời A Long tự ẩn để thấy rõ nhân vật giữa sạp
  const bud = app.querySelector('.map-ui .buddy');
  if (bud && market()) setTimeout(() => bud.classList.add('hush'), cay().tut ? 6000 : 10000);
  setTimeout(() => { if (view !== 'map' || lessonOn || document.querySelector('.modal')) return; checkUnlocks() || checkBond() || eveningPing(); }, 600);
}

// ---------- spec 002: tên sạp, két tự bán, hàng hot, khách xếp hàng, giờ cao điểm ----------
function shopName() { return (S.shop && S.shop.name) || 'Sạp của ' + (S.name && S.name !== 'Bạn' ? S.name : 'em'); }
function shopZh() { return (S.shop && S.shop.zh) || (S.name && S.name !== 'Bạn' ? S.name : '我') + '的店'; }
const TILL_H = 8;
function tillRate() { return 5 + Math.min(10, courseState(C.id).owned.length) + custBonus(); } // tệ/giờ
// FR-11: kho hàng. Két tự bán lấy hàng trong kho (10 tệ/chiếc), hết hàng thì két ngừng; bài học không bao giờ bị chặn
const PIECE = 10;
// spec 004 FR-04/05/06: kho theo MÓN (id → số chiếc). Nhập món nào ở chợ sỉ thì món đó lên giá, kệ, tủ kính
const SHOP_TIERS = [ // bậc sạp; lô này mở bậc 1, bậc sau thêm móc/ô + nền riêng
  { n: 'Sạp rộng', zh: '小店', rack: 6, shelf: 6, glass: 2, bg: 'img/canh/sap-1.webp' },
  { n: 'Cửa hàng', zh: '服装店', rack: 8, shelf: 9, glass: 4, bg: 'img/canh/sap-2.webp', soon: 1 },
  { n: 'Cửa hàng đẹp', zh: '精品店', rack: 10, shelf: 12, glass: 6, bg: 'img/canh/sap-3.webp', soon: 1 },
];
const SI_MUL = { c: 1, r: 2, e: 4 }, HANG = ['top', 'dress', 'bot', 'back'];
function stk() {
  const c = cay();
  if (!c.stk) { // kho cũ chỉ có số chiếc → chia đều cho 2 món Thường, không mất chiếc nào
    c.stk = {}; const n = Math.max(0, c.stock ?? 30), base = ITEMS.filter((x) => x.t === 'o' && x.r === 'c' && HANG.includes(x.s)).slice(0, 2);
    if (n && base.length) { c.stk[base[0].id] = Math.ceil(n / 2); if (base[1] && n > 1) c.stk[base[1].id] = Math.floor(n / 2); }
    delete c.stock; save();
  }
  return c.stk;
}
function stockN() { return Object.values(stk()).reduce((a, b) => a + (b > 0 ? b : 0), 0); }
function takeStock(n) { const s = stk(); while (n-- > 0) { const id = Object.keys(s).sort((a, b) => s[b] - s[a])[0]; if (!id) break; if (--s[id] <= 0) delete s[id]; } }
function siPool() { // 4 món sỉ của ngày: 2 Thường, 1 Hiếm, 1 Sử thi; cùng ngày thì như nhau
  let h = 7; for (const ch of today()) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const r = rng(h);
  const by = (t) => shuffle(ITEMS.filter((x) => x.t === 'o' && x.r === t), r);
  return [...by('c').slice(0, 2), by('r')[0], by('e')[0]].filter(Boolean);
}
function shelfPlan() {
  const s = stk(), T = SHOP_TIERS[(cay().shopT || 1) - 1], rk = { e: 0, r: 1, c: 2 };
  const ids = Object.keys(s).filter((id) => IT[id] && s[id] > 0).sort((a, b) => rk[IT[a].r] - rk[IT[b].r] || s[b] - s[a]);
  const glass = ids.filter((id) => IT[id].r !== 'c').slice(0, T.glass), rest = ids.filter((id) => !glass.includes(id));
  const rack = rest.filter((id) => HANG.includes(IT[id].s)).slice(0, T.rack);
  const shelf = [...rest.filter((id) => !HANG.includes(IT[id].s)), ...rest.filter((id) => HANG.includes(IT[id].s) && !rack.includes(id))].slice(0, T.shelf);
  const m = (a) => a.map((id) => ({ id, n: s[id], r: IT[id].r }));
  return { tier: T, rack: m(rack), shelf: m(shelf), glass: m(glass), more: ids.length - rack.length - shelf.length - glass.length };
}
function openStock() {
  const s = stk(), all = Object.keys(s).filter((id) => IT[id] && s[id] > 0), rk = { e: 0, r: 1, c: 2 };
  all.sort((a, b) => rk[IT[a].r] - rk[IT[b].r] || s[b] - s[a]);
  const row = (id) => `<div class="stk-row r-${IT[id].r}"><span class="stk-ic">${ICO(id)}${spk(IT[id].r)}</span><span class="grow"><b>${esc(nmOf(IT[id]))}</b><small>${RNAME[IT[id].r]} · còn ${s[id]} chiếc</small></span></div>`;
  modal(`<div class="m-kick">Hàng trong sạp<small class="zh">库存</small></div>
    <p class="small" style="text-align:center;margin:0 0 8px">Nhập món nào ở chợ sỉ thì món đó tự lên giá treo, kệ, tủ kính. Đồ Hiếm, Sử thi vào tủ kính.</p>
    <div class="stk-list">${all.map(row).join('') || '<p class="small" style="text-align:center">Kho trống. Ra chợ sỉ nhập hàng nhé.</p>'}</div>
    <div class="stk-tier">${SHOP_TIERS.map((t, i) => `<span class="${i + 1 === (cay().shopT || 1) ? 'on' : ''}">${t.n}<small class="zh">${t.zh}</small><em>${t.soon ? 'sắp mở' : 'đang dùng'}</em></span>`).join('')}</div>`,
    [{ t: 'Đóng', cls: 'ghost' }, { t: 'Nhập hàng', cls: 'jade', fn: () => go('si') }]);
}
function siPick(cs) {
  const pool = siPool(); if (!SI.pick || !pool.some((p) => p.id === SI.pick)) SI.pick = pool[0].id;
  const x = IT[SI.pick], unit = SI.price * SI_MUL[x.r];
  const qty = x.r === 'c' ? [[10, '十件'], [20, '二十件'], [50, '五十件']] : [[5, '五件'], [10, '十件'], [20, '二十件']];
  return `<div class="q-kicker">Hôm nay sỉ có ${pool.length} món, chọn món nhập<small class="zh">选货</small></div>
    <div class="si-goods">${pool.map((p) => `<button class="si-g r-${p.r} ${p.id === SI.pick ? 'on' : ''}" data-pk="${p.id}"><span class="si-gi">${ICO(p.id)}${spk(p.r)}</span><b>${esc(nmOf(p))}</b><small>${RNAME[p.r]} · ${SI.price * SI_MUL[p.r]}${TH().currency}/chiếc</small>${stk()[p.id] ? `<em>kho ${stk()[p.id]}</em>` : ''}</button>`).join('')}</div>
    <div class="q-kicker">Lấy mấy chiếc «${esc(nmOf(x))}»?</div><div class="si-qty">${qty.map(([n, z]) => { const tot = n * unit; return `<button class="btn ${cs.coins >= tot ? '' : 'ghost'}" data-q="${n}" ${cs.coins >= tot ? '' : 'disabled'}>${n} chiếc<small class="zh">${z}</small><small>${tot} ${TH().currency}</small></button>`; }).join('')}</div>
    ${cs.coins < qty[0][0] * unit ? '<p class="small">Chưa đủ tiền nhập món này. Chọn món rẻ hơn, hoặc học bài, thu két để có thêm tệ.</p>' : ''}`;
}
function tillNow() { const c = cay(); if (!c.till) { c.till = { t: Date.now() }; save(); } if (c.till.t > Date.now()) { c.till.t = Date.now(); save(); } /* A67: đồng hồ lùi */ const h = Math.min(TILL_H, (Date.now() - c.till.t) / 3600000); return { h, v: Math.min(stockN() * PIECE, Math.floor(h * tillRate())) }; }
function hotItem() { const pool = ITEMS.filter((x) => x.t === 'o'); const d = today(); let s = 0; for (const ch of d) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return pool[s % pool.length]; }
const hotOn = () => { const id = hotItem().id, c = cay(); return Object.values(worn()).includes(id) || stk()[id] > 0 || (c.inv[id] && c.eq.mq === id); };
function tillBar(nCust) {
  const t = tillNow(), full = t.h >= TILL_H, cs = courseState(C.id), b = TH().builds, own = cs.owned.length, hot = hotItem();
  return `<div class="till-row">
    <button class="till ${full ? 'full' : ''}" id="till"><span class="t-lab">Két<small class="zh">钱箱</small></span><b>${t.v}${TH().currency}</b><span class="t-bar"><i style="width:${Math.round((t.h / TILL_H) * 100)}%"></i></span><small>${!stockN() ? 'Hết hàng, ra chợ sỉ' : full ? 'Đầy rồi, chạm thu tiền' : 'Đầy sau ' + Math.ceil(TILL_H - t.h) + ' giờ'}</small></button>
    <div class="till-info"><span class="q-line">${nCust} khách xếp hàng<small class="zh">排队</small></span>
      <span class="hot ${hotOn() ? 'on' : ''}">Hàng hot<small class="zh">热卖</small>: ${esc(nmOf(hot))}${hotOn() ? ' · đang bày, khách +5' : ''}</span>
      <span class="lv-line">Cấp sạp: ${esc(shopRank())}<span class="t-bar"><i style="width:${Math.round((own / Math.max(1, b.length)) * 100)}%"></i></span></span></div>
  </div>`;
}
const NOTES = [['衣服很好看！', 'Áo đẹp lắm!'], ['谢谢你，我明天再来。', 'Cảm ơn em, mai chị lại đến.'], ['这个很便宜，我很喜欢。', 'Cái này rẻ, chị rất thích.'], ['你的店很好！', 'Sạp em tốt lắm!'], ['我想买大一点的。', 'Chị muốn mua cỡ to hơn chút.']];
function collectTill() {
  const t = tillNow(); sfx('tap');
  if (t.v < 1) { if (!stockN()) { modal(`<div class="m-kick">Hết hàng rồi</div><p style="text-align:center">Kho sạp hết áo nên két không tự bán được. Ra chợ sỉ nhập hàng nhé (bài học vẫn học bình thường).</p>`, [{ t: 'Để sau', cls: 'ghost' }, { t: 'Ra chợ sỉ 批发', cls: 'jade', fn: () => go('si') }]); return; } toast('Két chưa có tiền. Sạp tự bán chậm, vài giờ nữa quay lại nhé.'); return; }
  const cc = cay(); cc.till.t = Date.now(); takeStock(Math.ceil(t.v / PIECE)); addCoins(C.id, t.v); save();
  const seen = seenIds().map((id) => C._w[id]).filter((w) => w && w.ex);
  const w = seen.length && Math.random() < 0.6 ? seen[Math.floor(Math.random() * seen.length)] : null;
  const note = w ? [w.ex.text, w.ex.mean] : NOTES[Math.floor(Math.random() * NOTES.length)];
  confetti(40); sfx('up');
  modal(`<div style="text-align:center"><div class="h1" style="font-size:24px;color:#A8322A">Thu két +${t.v}${TH().currency}<small class="zh">收钱</small></div>
    <p class="sub">Lúc em vắng, sạp tự bán chậm. Khách để lại lời nhắn:</p>
    <button class="card note-card" id="nsay"><div class="han" style="font-size:22px">${esc(note[0])}</div><div class="small">${esc(note[1])}</div><span class="small">🔊 chạm để nghe</span></button></div>`, [{ t: 'Cất tiền', fn: () => go('map') }]);
  const ns = $('#nsay'); if (ns) ns.onclick = () => say(note[0]);
}
function startRush() {
  const r = rng(Date.now()), seen = seenIds(); if (seen.length < 4) return;
  const kinds = ['q-mean', 'q-listen', 'q-rev'];
  const steps = shuffle(seen, r).slice(0, 30).map((id, k) => quizFor(C._w[id], kinds[k % 3], r));
  sfx('tap'); startLesson(steps, { title: 'Giờ cao điểm', rush: Date.now() + 60000, review: true, srs: true, backTo: 'map' });
}

// ---------- spec 002 FR-10: Phố chợ (trang chủ) ----------
const wornOf = (ids) => Object.fromEntries(ids.map((id) => [IT[id].s, id]));
function renderPho() {
  if (!market()) { go('map'); return; }
  if (!S.me) { renderCreator(true); return; }
  if (!PHO) { try { PHOM.initPho({ onSpot: phoSpot, say }); PHO = PHOM; } catch (e) { console.warn('Phố lỗi, vào thẳng sạp', e); view = 'map'; renderMap(); return; } }
  if (world3d) world3d.show(false);
  const cs = courseState(C.id), cur = currentDay(C.id, PLAN), p = PLAN[cur - 1], allDone = PLAN.every((x) => cs.days[x.day]?.done);
  const ph = PHOM.PHASE[PHOM.phase()], d = new Date(), t = tillNow();
  PHO.setPho({
    me: meSVG() + spk(wornTier(), 1), npcs: [],
    names: { sap: [shopName(), shopZh()] }, main: 'sap',
    badges: { sap: !S.daily.lessons ? '!' : t.h >= TILL_H && t.v ? '¥' : '', si: stockN() < 5 ? '!' : '', vui: opened('spin') && cay().tk ? String(cay().tk) : '' },
  });
  PHO.show(true);
  app.innerHTML = hud() + `<div class="ph-time">${ph.ic} ${ph.vi}<small>${ph.zh}</small><em>${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</em></div>
    <div class="ph-bar"><div class="grow"><span class="k">${allDone ? 'ĐÃ PHÁ ĐẢO' : p.exam ? 'TRÙM CUỐI' : 'HÔM NAY · NGÀY ' + p.day + '/' + PLAN.length}</span><b>${esc(allDone ? C.title : p.exam ? C.exam.title : p.title)}</b></div>
      <button class="btn ${S.daily.lessons ? 'jade' : ''}" id="enter">Vào sạp<small class="zh">进店</small> ▶</button></div>` + nav() + dockHTML();
  bindGo(); bindDock();
  const hd = $('.hud'); if (hd) document.documentElement.style.setProperty('--hud-b', Math.round(hd.getBoundingClientRect().bottom) + 'px');
  $('#enter').onclick = () => { sfx('tap'); go('map'); };
  seedStudied();
  setTimeout(() => { if (view !== 'pho' || document.querySelector('.modal')) return; checkUnlocks() || checkBond() || eveningPing(); }, 700);
}
function phoSpot(id) {
  if (view !== 'pho' || document.querySelector('.modal')) return;
  sfx('tap');
  if (id === 'sap') go('map');
  else if (id === 'si') go('si');
  else if (id === 'toc') renderCreator(false, 'pho');
  else if (id === 'vui') {
    const g = (k, ic, vi, zh, ok, why) => `<button class="world-item ${ok ? '' : 'lock'}" data-v="${k}" style="width:100%;text-align:left"><div class="num">${ok ? ic : '🔒'}</div><div class="grow"><b>${vi} <small class="zh">${zh}</small></b><div class="small">${why}</div></div></button>`;
    const m = modal(`<div class="m-kick">Khu vui chơi <small class="zh">游乐场</small></div>
      ${g('spin', '🎡', 'Vòng quay', '抽奖', opened('spin'), opened('spin') ? 'Có ' + cay().tk + ' vé' : 'Mở vào ngày học thứ 3')}
      ${g('night', '🌙', 'Chợ đêm', '夜市', true, 'Cày thêm sau bài chính, không bắt buộc')}
      ${g('', '🦀', 'Bầu cua', '鱼虾蟹', false, 'Sắp mở')}${g('', '🏮', 'Đố đèn lồng', '猜灯谜', false, 'Sắp mở')}${g('', '🧸', 'Máy gắp thú', '抓娃娃', false, 'Sắp mở')}`, [{ t: 'Đóng', cls: 'ghost' }]);
    m.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { const v = b.dataset.v; if (!v) { toast('Trò này sắp mở'); return; } if (v === 'spin' && !opened('spin')) { toast('Vòng quay mở vào ngày học thứ 3'); return; } m.remove(); go(v); }));
  }
}

// ---------- spec 002 FR-11: điểm chạm trong sạp ----------
function hotTap(id) {
  if (id === 'out') { go('pho'); if (PHO) PHO.placeAt('sap'); }
  else if (id === 'rack' || id === 'glass' || id === 'shelf') openStock();
  else if (id === 'mirror') { if (opened('ward')) go('ward'); else toast('Gương thử đồ (tủ đồ) mở vào ngày học thứ 2'); }
  else if (id === 'mq') openMq();
  else if (id === 'till') collectTill();
  else if (id === 'kho') go('si');
}
const clothes = () => ALL_ITEMS.filter((x) => x.t === 'o' && cay().inv[x.id] && ['top', 'dress', 'bot'].includes(x.s));
function openMq() {
  const c = cay(), list = clothes().filter((x) => x.s !== 'bot');
  const m = modal(`<div class="m-kick">Ma-nơ-canh <small class="zh">模特</small></div><p class="small" style="text-align:center">Chọn 1 áo mặc cho ma-nơ-canh đứng đầu sạp. Hàng hot mặc lên đây cũng được khách +5.</p>
    <div class="rs-tray">${list.map((x) => `<div class="rs-it ${c.eq.mq === x.id ? 'on' : ''}" data-mq="${x.id}" title="${esc(nmOf(x))}">${ICO(x.id)}</div>`).join('') || '<p class="small">Chưa có áo nào.</p>'}</div>`,
    [{ t: 'Để trống', cls: 'ghost', fn: () => { c.eq.mq = null; save(); go('map'); } }, { t: 'Xong', fn: () => go('map') }]);
  m.querySelectorAll('[data-mq]').forEach((b) => (b.onclick = () => { c.eq.mq = b.dataset.mq; save(); sfx('up'); m.remove(); go('map'); }));
}

// ---------- Chợ sỉ: nhập hàng, mặc cả bằng câu Trung ----------
const SI_NUM = { 8: '八', 6: '六', 5: '五' };
const SI_STEPS = [
  { boss: ['一件八块。', 'yí jiàn bā kuài.', 'Mỗi chiếc 8 tệ.'], opts: [
    { zh: '太贵了！便宜一点吧。', py: 'tài guì le! pián yi yì diǎn ba.', vi: 'Đắt quá! Bớt chút đi.', go: 1, price: 6, ok: 1 },
    { zh: '好的，我买。', py: 'hǎo de, wǒ mǎi.', vi: 'Được, tôi mua.', go: 2 },
    { zh: '我是学生。', py: 'wǒ shì xué sheng.', vi: 'Tôi là học sinh.', bad: ['什么？', 'shén me?', 'Gì cơ? (câu này không hợp, chọn lại nhé)'] }] },
  { boss: ['那六块，好吗？', 'nà liù kuài, hǎo ma?', 'Vậy 6 tệ nhé?'], opts: [
    { zh: '我买二十件，五块，可以吗？', py: 'wǒ mǎi èr shí jiàn, wǔ kuài, kě yǐ ma?', vi: 'Tôi lấy 20 chiếc, 5 tệ được không?', go: 2, price: 5, ok: 1 },
    { zh: '好的。', py: 'hǎo de.', vi: 'Được.', go: 2 },
    { zh: '今天天气很好。', py: 'jīn tiān tiān qì hěn hǎo.', vi: 'Hôm nay trời đẹp.', bad: ['你说什么？', 'nǐ shuō shén me?', 'Em nói gì cơ? (chọn lại nhé)'] }] },
];
let SI = null;
function renderSi() {
  if (world3d) world3d.show(false);
  if (!SI) SI = { step: 0, price: 8, bub: null, done: false, sh: shuffle([0, 1, 2]) };
  const st = SI_STEPS[SI.step], cs = courseState(C.id);
  const bub = SI.bub || (st ? st.boss : ['好，' + SI_NUM[SI.price] + '块一件。你要几件？', 'hǎo, ' + { 8: 'bā', 6: 'liù', 5: 'wǔ' }[SI.price] + ' kuài yí jiàn. nǐ yào jǐ jiàn?', `Được, ${SI.price} tệ một chiếc. Em lấy mấy chiếc?`]);
  const qty = [[10, '十件'], [20, '二十件'], [50, '五十件']];
  app.innerHTML = hud() + `<div class="screen solid si-scr">
    <div class="h1">Chợ sỉ <small class="zh">批发市场</small></div>
    <div class="si-stock"><span>Kho sạp: ${stockN()} chiếc</span><span>Giá đang nói: <b style="color:#A8322A">${SI.price} ${TH().currency}</b>/chiếc</span></div>
    <div class="si-boss"><div class="si-face">${meHTML({ g: 'm', h: 2, hc: 0, s: 1 }, wornOf(STARTER[1].ids), 'head')}</div>
      <button class="si-bub" id="sibub"><span class="zh">${esc(bub[0])}</span><span class="py">${pyLine(bub[1])}</span><span class="vi">${esc(bub[2])}</span></button></div>
    ${SI.done ? `<p class="sub" style="text-align:center">${esc(SI.done)}</p><button class="btn" data-go="map">Về sạp <small class="zh">回店</small></button><button class="btn ghost" id="again">Nhập thêm</button>`
      : st ? `<div class="q-kicker">Em nói gì? (chạm 🔊 để nghe trước)</div>${SI.sh.map((k) => { const o = st.opts[k]; return `<button class="si-opt" data-o="${k}"><span class="grow"><span class="zh">${esc(o.zh)}</span><span class="py">${pyLine(o.py)}</span><span class="vi">${esc(o.vi)}</span></span><span class="snd" data-say="${esc(o.zh)}">🔊</span></button>`; }).join('')}`
      : siPick(cs)}
    <p class="small" style="margin-top:12px">Món nào nhập về cũng tự lên giá, kệ, tủ kính trong sạp. Mỗi khách trong bài học mua 1 chiếc. Két tự bán lúc vắng cũng lấy hàng trong kho, hết hàng thì két ngừng. Bài học không bao giờ bị chặn vì hết hàng.</p>
  </div>` + nav();
  bindGo();
  $('#sibub').onclick = () => say(bub[0]);
  if (SI.step === 0 && !SI.bub && !SI.done) setTimeout(() => view === 'si' && say(bub[0]), 400);
  app.querySelectorAll('[data-say]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); say(b.dataset.say); }));
  let siBusy = false; // A79: bấm 2 lựa chọn trong lúc chờ chuyển câu thì chỉ tính cái đầu
  app.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
    if (siBusy) return; siBusy = true;
    const o = st.opts[+b.dataset.o]; say(o.zh);
    if (o.bad) { b.classList.add('no'); sfx('bad'); SI.bub = o.bad; setTimeout(() => { if (view === 'si') renderSi(); }, 900); return; }
    b.classList.add('ok'); sfx(o.ok ? 'ok' : 'tap'); if (o.ok) gainXp(10, b);
    if (o.price) SI.price = o.price; SI.step = o.go; SI.bub = null; SI.sh = shuffle([0, 1, 2]);
    setTimeout(() => { if (view === 'si') renderSi(); if (SI.step >= SI_STEPS.length) setTimeout(() => view === 'si' && say($('#sibub .zh').textContent), 200); }, 1100);
  }));
  app.querySelectorAll('[data-pk]').forEach((b) => (b.onclick = () => { SI.pick = b.dataset.pk; sfx('tap'); renderSi(); }));
  app.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => {
    const x = IT[SI.pick], n = +b.dataset.q, tot = n * SI.price * SI_MUL[x.r]; if (!x || cs.coins < tot) return;
    cs.coins -= tot; const k = stk(); k[x.id] = (k[x.id] || 0) + n; save();
    SI.done = `Đã nhập ${n} chiếc «${nmOf(x)}» về sạp, trả ${tot} ${TH().currency}. Kho giờ có ${stockN()} chiếc, món mới đã lên kệ.`;
    SI.bub = ['谢谢！欢迎再来！', 'xiè xie! huān yíng zài lái!', 'Cảm ơn em! Lần sau lại đến nhé!'];
    sfx('up'); confetti(40); renderSi(); say(SI.bub[0]);
    const again = $('#again'); if (again) again.onclick = () => { SI = null; renderSi(); };
  }));
  const again = $('#again'); if (again) again.onclick = () => { SI = null; renderSi(); };
}

// ---------- Lịch các ngày ----------
function renderDays() {
  if (world3d) world3d.show(false);
  const cs = courseState(C.id), cur = currentDay(C.id, PLAN);
  app.innerHTML = hud() + `<div class="screen solid"><div class="h1">📅 Lịch ${PLAN.length} ngày<small class="zh">日程</small> · ${esc(modeName())}</div><p class="sub">Ngày đã qua chơi lại được để kiếm thêm tiền. Ngày cuối là bài thi.</p>
    ${PLAN.map((p) => `<button class="world-item ${dayState(p) === 'lock' ? 'lock' : ''} ${p.day === cur ? 'on' : ''}" data-day="${p.day}" style="width:100%;text-align:left"><div class="num">${p.exam ? '👹' : p.day}</div><div class="grow"><b>${p.exam ? esc(C.exam.title) : esc(p.title)}</b><div class="small">${p.exam ? '40 câu · ' + C.exam.minutes + ' phút' : p.words.length + ' từ' + (p.grammar.length ? ' · ' + p.grammar.length + ' ngữ pháp' : '')}</div></div>${cs.days[p.day]?.done ? '⭐'.repeat(cs.days[p.day].stars) : dayState(p) === 'lock' ? '🔒' : '▶'}</button>`).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => openDay(+b.dataset.day)));
}

// ---------- Nâng cấp tiệm / xưởng ----------
function renderShop() {
  if (world3d) world3d.show(false);
  const cs = courseState(C.id), shop = isShop();
  app.innerHTML = hud() + `<div class="screen solid">
    <div class="h1">🛠️ Nâng cấp ${home()}<small class="zh">升级</small></div>
    <p class="sub">Học đúng là có tiền: mỗi câu đúng +5${TH().currency}, ${shop ? 'khách vui' : 'lô hàng đạt'} +10${TH().currency}, xong một ngày +50${TH().currency}, trả lời tin nhắn đúng +20${TH().currency}. Đồ mua xong hiện ngay trên ${home()}.</p>
    <div class="card row"><span style="font-size:30px">💰</span><div class="grow"><b style="font-size:24px;color:var(--gold)">${cs.coins}${TH().currency}</b><div class="small">${esc(shopRank())} · ${cs.owned.length}/${TH().builds.length} món</div></div></div>
    ${TH().builds.map((b) => { const own = cs.owned.includes(b.id), can = cs.coins >= b.cost; return `<div class="build ${own ? 'own' : ''}"><div class="b-emo">${b.emoji}</div><div class="grow"><b>${esc(b.name)}</b><div class="small">${esc(b.desc)}</div></div>${own ? '<span class="pill">✓ Đã có</span>' : `<button class="btn sm ${can ? '' : 'ghost'}" data-buy="${b.id}" ${can ? '' : 'disabled'}>${b.cost}${TH().currency}</button>`}</div>`; }).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-buy]').forEach((el) => (el.onclick = () => {
    const b = TH().builds.find((x) => x.id === el.dataset.buy);
    if (cs.coins < b.cost || cs.owned.includes(b.id)) return;
    cs.coins -= b.cost; cs.owned.push(b.id); save();
    sfx('up'); confetti(60); toast(`${b.emoji} Đã mua ${b.name}!`);
    go('map'); setTimeout(() => world3d && world3d.cheer(), 200);
  }));
}

// ---------- Tin nhắn (truyện theo chương) ----------
function renderChat() {
  if (world3d) world3d.show(false);
  const cs = courseState(C.id), open = storyOpen();
  const who = Object.values(C.chars).filter((c) => c.zh);
  app.innerHTML = hud() + `<div class="screen solid">
    <div class="h1">💬 Tin nhắn<small class="zh">消息</small></div>
    <p class="sub">${who.map((c) => `${c.emoji} ${esc(c.name)} (${esc(c.role)})`).join(' · ')}. Chọn câu trả lời đúng ngữ pháp để câu chuyện đi tiếp. Học thêm ngày mới thì mở chương mới.</p>
    ${C.story.map((ch, i) => { const lock = i >= open, done = i < cs.story.read; return `<button class="world-item ${lock ? 'lock' : ''}" data-ch="${i}" style="width:100%;text-align:left" ${lock ? 'disabled' : ''}><div class="num">${lock ? '🔒' : done ? '✓' : '💬'}</div><div class="grow"><b>${esc(ch.title)}</b><div class="small">${lock ? 'Mở khi học tới ngày ' + (Math.floor((i * (PLAN.length - 1)) / C.story.length) + 1) : done ? 'Đã đọc · đọc lại để luyện' : 'Tin nhắn mới!'}</div></div>${!lock && !done ? '<span class="pill boss">Mới</span>' : ''}</button>`; }).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-ch]').forEach((b) => (b.onclick = () => openChapter(+b.dataset.ch)));
}
function openChapter(idx) {
  const ch = C.story[idx], cs = courseState(C.id);
  let i = 0, earned = 0; hPush('@S');
  app.innerHTML = `<div class="lesson chat">
    <div class="l-top"><button class="x" id="quit">✕</button><div class="grow" style="font-weight:900">${esc(ch.title)}</div><div class="combo" id="cearn"></div></div>
    <div class="l-body" id="log"></div><div class="l-foot" id="lf"></div></div>`;
  $('#quit').onclick = () => { speechSynthesis?.cancel?.(); go('chat'); };
  const log = $('#log'), lf = $('#lf');
  const bubble = (who, text, roman, mean, mine) => {
    const c = C.chars[who];
    const d = document.createElement('div'); d.className = 'msg ' + (mine ? 'me' : '');
    d.innerHTML = `${mine ? '' : `<div class="av">${c.emoji}</div>`}<div class="bub"><div class="han">${esc(text)}</div>${S.settings.pinyin ? `<div class="py">${pyLine(roman)}</div>` : ''}<div class="vi">${esc(mean)}</div></div>`;
    d.querySelector('.bub').onclick = () => say(text);
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  };
  const step = () => {
    lf.innerHTML = '';
    if (i >= ch.lines.length) {
      const first = idx >= cs.story.read;
      if (first) { cs.story.read = idx + 1; save(); gainXp(30); }
      sfx('up'); confetti(50);
      lf.innerHTML = `<div class="fb" style="text-align:center">${first ? 'Hết chương! +30 XP' : 'Hết chương'}${earned ? ' · +' + earned + TH().currency : ''}</div><button class="btn jade" id="done">Về hộp thư</button>`;
      $('#done').onclick = () => go('chat');
      return;
    }
    const l = ch.lines[i];
    if (!l.choices) {
      bubble(l.who, l.text, l.roman, l.mean, l.who === 'me'); say(l.text);
      const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Tiếp ▶'; b.onclick = () => { i++; step(); }; lf.appendChild(b);
      return;
    }
    const opts = shuffle(l.choices.map((c, k) => ({ ...c, k })));
    lf.innerHTML = `<div class="q-kicker" style="text-align:center">Chọn câu trả lời</div><div class="opts">${opts.map((o) => `<button class="opt reply" data-k="${o.k}"><span class="han">${esc(o.text)}</span>${S.settings.pinyin ? `<div class="py" style="font-size:14px;margin-top:2px">${pyLine(o.roman)}</div>` : ''}</button>`).join('')}</div>`;
    let tried = false;
    lf.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      const c = l.choices[+b.dataset.k];
      if (c.ok) {
        sfx('ok'); bubble('me', c.text, c.roman, c.mean, true); say(c.text);
        if (!tried && idx >= cs.story.read) { earned += 20; addCoins(C.id, 20); $('#cearn').textContent = '+' + earned + TH().currency; }
        i++; setTimeout(step, 350);
      } else {
        tried = true; sfx('bad'); navigator.vibrate?.(60);
        b.classList.add('wrong'); b.disabled = true;
        b.insertAdjacentHTML('beforeend', `<div class="small" style="color:var(--red)">Nghĩa: ${esc(c.mean)} · chưa hợp, chọn câu khác</div>`);
      }
    }));
  };
  step();
}

function openDay(day) {
  const cs = courseState(C.id);
  const cur = currentDay(C.id, PLAN);
  const p = PLAN[day - 1];
  if (!cs.days[day]?.done && day > cur) {
    toast(day === PLAN.length ? '🔒 Học hết các ngày để vào thi. Muốn luyện thi sớm: Hồ sơ → Thi thử.' : '🔒 Làm xong ngày ' + cur + ' trước đã!');
    return;
  }
  if (p.exam) return startExam(day);
  startLesson(buildDaySteps(p), { title: 'Ngày ' + day, day, resume: cs.prog[day] || 0 });
}

// ---------- Dựng bước học ----------
function distractors(w, n, field, r = Math.random, onlyPic = false) {
  const pool = onlyPic ? C.words.filter((x) => x.pic) : C.words;
  const same = pool.filter((x) => x.id !== w.id && x.unit === w.unit && x[field] !== w[field]);
  const other = pool.filter((x) => x.id !== w.id && x.unit !== w.unit && x[field] !== w[field]);
  const out = [], seen = new Set([w[field]]);
  for (const x of [...shuffle(same, r), ...shuffle(other, r)]) { if (!seen.has(x[field])) { seen.add(x[field]); out.push(x); } if (out.length >= n) break; }
  return out;
}
function quizFor(w, kind, r) {
  return { kind, w: w.id, seed: Math.floor(r() * 1e9) };
}
function buildDaySteps(p) {
  const r = rng(p.day * 7919 + (courseState(C.id).mode || 0));
  const steps = [];
  if (p.intro) {
    steps.push({ kind: 'tones' });
    pick(C.toneIntro.drill, 6, r).forEach((s) => steps.push({ kind: 'tone-q', syl: s, seed: Math.floor(r() * 1e9) }));
  }
  const batches = [];
  for (let i = 0; i < p.words.length; i += 5) batches.push(p.words.slice(i, i + 5));
  const gram = [...p.grammar];
  const gEvery = Math.max(1, Math.ceil(batches.length / Math.max(1, gram.length)));
  batches.forEach((b, bi) => {
    b.forEach((id) => steps.push({ kind: 'learn', w: id }));
    const qs = [];
    b.forEach((id, k) => {
      const w = C._w[id];
      qs.push(quizFor(w, 'q-mean', r), quizFor(w, 'q-listen', r));
      if (k % 2 === 0) qs.push(quizFor(w, 'q-rev', r));
      if (tones() && k % 2 === 1 && w.tones.some((t) => t > 0)) qs.push(quizFor(w, 'q-tone', r));
    });
    pick(b, 2, r).forEach((id) => qs.push({ kind: 'speak', w: id }));
    steps.push(...shuffle(qs, r));
    if ((bi + 1) % gEvery === 0 && gram.length) pushGrammar(steps, C._g[gram.shift()]);
  });
  while (gram.length) pushGrammar(steps, C._g[gram.shift()]);
  for (const uid of p.bosses) {
    const u = C._u[uid];
    steps.push({ kind: 'boss-intro', unit: uid, n: 8 });
    pick(u.words, 8, r).forEach((id, k) => steps.push({ ...quizFor(C._w[id], ['q-mean', 'q-listen', 'q-rev'][k % 3], r), boss: uid }));
  }
  return steps;
}
function pushGrammar(steps, g) {
  steps.push({ kind: 'g-learn', g: g.id });
  g.drills.forEach((d, i) => steps.push({ kind: d.type === 'order' ? 'g-order' : 'g-fill', g: g.id, d: i }));
  if (g.ex[0]) steps.push({ kind: 'speak-s', text: g.ex[0].text, roman: g.ex[0].roman, mean: g.ex[0].mean });
}

// ---------- Phiên học (dùng chung cho ải, ôn tập, luyện âm) ----------
let L = null;
function startLesson(steps, opt) {
  if (!steps.length) { toast('Chưa có gì để luyện ở đây.'); return; }
  lessonOn = true; if (world3d) world3d.show(false); hPush('@L');
  L = { served: 0, coins: 0, steps, i: Math.min(opt.resume || 0, steps.length - 1), combo: 0, maxCombo: 0, ok: 0, total: 0, xp: 0, opt, wrongQ: [], noSpeak: false, bossHp: {}, t0: Date.now(), tc: Date.now() };
  renderStep();
}
let RT = 0; // A73: một bộ đếm giờ cao điểm, thoát bài là dọn
function lessonShell(body, foot = '') {
  const pct = (L.i / L.steps.length) * 100;
  app.innerHTML = `<div class="lesson">
    <div class="l-top"><button class="x" id="quit">✕</button><div class="bar gold"><i style="width:${pct}%"></i></div><div class="combo" id="combo">${L.combo >= 3 ? '🔥' + L.combo : ''}</div></div>
    ${L.opt.exam ? '' : `<div class="patron"><span class="p-face ${market() ? 'p-me' : ''}" id="pface">${market() ? patronMe() : patronFace()}</span><span class="p-txt">${esc(TH().patronWord)} ${L.served + 1}${market() ? `<button class="p-ask" data-ask="${esc(patronAsk()[0])}"><b>${esc(patronAsk()[0])}</b><small>${esc(patronAsk()[1])}</small></button>` : ''}</span><span class="p-coin">💰 ${L.coins || 0}${TH().currency}</span>${L.opt.rush ? `<span class="rush-t" id="rusht">${Math.max(0, Math.ceil((L.opt.rush - Date.now()) / 1000))}s</span>` : ''}</div>${market() && L.steps[L.i] && /^(q-|tone-q|g-order|g-fill)/.test(L.steps[L.i].kind) ? `<div class="pat" title="Kiên nhẫn của khách"><i style="animation-duration:${L.opt.rush ? 6 : 12}s"></i></div>` : ''}`}
    <div class="l-body" id="lb">${body}</div>
    <div class="l-foot" id="lf"><div class="fb" id="fb"></div>${foot}</div></div>`;
  L.qt = Date.now();
  const pa = app.querySelector('.p-ask'); if (pa) pa.onclick = () => say(pa.dataset.ask);
  clearInterval(RT); if (L.opt.rush) { RT = L._rt = setInterval(() => { const e = $('#rusht'); if (!L || !e) return clearInterval(RT); const s = Math.ceil((L.opt.rush - Date.now()) / 1000); e.textContent = Math.max(0, s) + 's'; }, 500); }
  $('#quit').onclick = () => {
    stopListen(); speechSynthesis?.cancel?.(); addStudyTime(); clearInterval(RT);
    if (L.opt.day && !L.opt.exam) { courseState(C.id).prog[L.opt.day] = L.i; save(); toast('Đã lưu chỗ đang học, lúc khác chơi tiếp.'); }
    L = null; go(view === 'map' ? 'map' : view);
  };
}
function patronFace() { const p = TH().patrons; return p[(L.served + (L.opt.day || 0)) % p.length]; }
// FR-08: khách ra quầy hỏi bằng tiếng Trung (chữ HSK 1)
const ASKS = [['这个多少钱？', 'Cái này bao nhiêu tiền?'], ['我要买衣服。', 'Tôi muốn mua áo.'], ['有大的吗？', 'Có cỡ to không?'], ['这个好看吗？', 'Cái này đẹp không?'], ['我想买两个。', 'Tôi muốn mua hai cái.']];
// A49: lời khách phải ăn khớp câu đang hỏi, không lộ đáp án
function patronAsk() {
  const s = L.steps[L.i] || {}, w = s.w && C._w[s.w];
  if (/tone/.test(s.kind)) return ['这个字是第几声？', 'Chữ này thanh mấy vậy em?'];
  if (s.kind === 'q-listen') return ['你听，这是什么？', 'Em nghe này, chị nói gì đây?'];
  if (s.kind === 'q-rev' && w) return ['这个中文怎么说？', `"${w.mean}" tiếng Trung nói sao em?`];
  if (/^speak/.test(s.kind)) return ['你说给我听听。', 'Em nói chị nghe thử xem nào.'];
  if (/^g-/.test(s.kind)) return ['这句话怎么说？', 'Câu này nói thế nào hả em?'];
  if (w && /^(q-mean|learn)/.test(s.kind)) return [`「${w.text}」是什么意思？`, `"${w.text}" nghĩa là gì vậy em?`];
  return ASKS[(L.served + (L.opt.day || 0)) % ASKS.length];
}
// khách vẽ tay: ghép từ chính bộ thân/tóc/da của game, mỗi khách một kiểu
function patronMe() { const n = L.served + (L.opt.day || 0) * 3; return meHTML({ g: n % 2 ? 'm' : 'f', h: (n * 3) % 4, hc: (n * 5) % 2 ? 1 : 0, s: n % 3 }, {}, 'head'); }
function serveCustomer() {
  const hot = market() && hotOn() ? 5 : 0;
  L.served++; earn(10 + custBonus() + hot);
  const shop = isShop();
  let left = '';
  if (market()) { const c = cay(); if (stockN() > 0) { takeStock(1); save(); const n = stockN(); left = n ? ` · kho còn ${n}` : ' · hết hàng, ra chợ sỉ nhập nhé'; } void c; }
  toast(shop ? (market() ? `Khách mua 1 áo trên giá, trả ${10 + hot}${TH().currency}${hot ? ' (hàng hot)' : ''}${left}` : `😊 Khách vui, trả thêm 10${TH().currency}!`) : `✅ Lô hàng đạt, thưởng 10${TH().currency}!`, 1500);
  const f = $('#pface'); if (f) { if (!market()) f.textContent = shop ? '😊' : '✅'; f.classList.add('pop'); }
}
function mult() { return L.combo >= 20 ? 3 : L.combo >= 10 ? 2 : L.combo >= 5 ? 1.5 : 1; }
function modeXp() { return C.modes.find((m) => m.days === courseState(C.id).mode)?.xp || 1; }
function answer(ok, el, explain = '', step) {
  L.total++;
  const lf = $('#lf'), fb = $('#fb');
  if (ok) {
    L.ok++; L.combo++; L.maxCombo = Math.max(L.maxCombo, L.combo);
    dailyRoll(); S.daily.combo = Math.max(S.daily.combo, L.combo);
    S.bestCombo = Math.max(S.bestCombo, L.combo);
    const g = Math.round(10 * mult() * modeXp()); L.xp += g; gainXp(g, el);
    if (!L.opt.exam) { earn(5, el); if (L.ok % 4 === 0) serveCustomer(); }
    const fast = market() && !L.opt.exam && L.qt && Date.now() - L.qt < (L.opt.rush ? 3000 : 6000);
    if (fast) { earn(2); L.tips = (L.tips || 0) + 1; }
    sfx('ok'); lf.className = 'l-foot ok';
    fb.innerHTML = ['Chuẩn luôn!', 'Xuất sắc!', 'Quá đỉnh!', 'Đúng rồi!'][L.total % 4] + (mult() > 1 ? ` <span style="color:var(--gold)">x${mult()} combo</span>` : '') + (fast ? ` <span style="color:var(--jade)">Trả nhanh, khách boa +2</span>` : '') + (explain ? `<small>${explain}</small>` : '');
    const c = $('#combo'); c.textContent = L.combo >= 3 ? '🔥' + L.combo : ''; c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 200);
    if ([10, 20, 30].includes(L.combo)) { confetti(40); toast('🔥 COMBO ' + L.combo + '! XP x' + mult()); }
  } else {
    L.combo = 0; sfx('bad'); lf.className = 'l-foot bad';
    fb.innerHTML = 'Chưa đúng' + (explain ? `<small>${explain}</small>` : '');
    if (step && !L.opt.exam && !step.boss && !step._retry) L.steps.push({ ...step, _retry: true });
    navigator.vibrate?.(80);
  }
  if (step?.w && L.opt.srs !== false) srsGrade(C.id, step.w, ok);
  if (L.opt.review && ok !== undefined) { dailyRoll(); S.daily.review++; if (ok) cay().week.n++; }
  if (step?.boss) bossHit(ok);
  save();
  showNext();
}
function showNext(label = 'Tiếp tục') {
  const lf = $('#lf');
  lf.querySelectorAll('.btn').forEach((b) => b.remove());
  const b = document.createElement('button'); b.className = 'btn ' + (lf.classList.contains('bad') ? 'red' : 'jade'); b.textContent = label;
  b.onclick = next; lf.appendChild(b);
}
function next() { L.i++; if (L.opt.day && !L.opt.exam && L.i < L.steps.length) { courseState(C.id).prog[L.opt.day] = L.i; save(); } // A72: tắt app giữa bài vẫn giữ chỗ
  if (L.i >= L.steps.length || (L.opt.rush && Date.now() > L.opt.rush)) { clearInterval(L._rt); return finishLesson(); } renderStep(); }

function renderStep() {
  const s = L.steps[L.i];
  if ((s.kind === 'speak' || s.kind === 'speak-s') && L.noSpeak) return next();
  restCheck();
  ({ al: stAl, tones: stTones, 'tone-q': stToneQ, learn: stLearn, 'q-mean': stMCQ, 'q-listen': stMCQ, 'q-rev': stMCQ, 'q-tone': stMCQ, speak: stSpeak, 'speak-s': stSpeak,
    'g-learn': stGLearn, 'g-order': stOrder, 'g-fill': stFill, 'boss-intro': stBossIntro, x: stExamQ })[s.kind](s);
  if (document.querySelector('.pat')) setTimeout(() => coachFor('lesson'), 300);
}

// --- Bí kíp thanh điệu
function toneSvg(shape, color) {
  const pts = shape.map((v, i) => `${10 + (i * 100) / Math.max(1, shape.length - 1)},${55 - v * 10}`).join(' ');
  return `<svg viewBox="0 0 120 60"><g stroke="rgba(255,255,255,.08)">${[1, 2, 3, 4, 5].map((k) => `<line x1="5" x2="115" y1="${55 - k * 10}" y2="${55 - k * 10}"/>`).join('')}</g><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function stTones() {
  const T = C.toneIntro;
  lessonShell(`<div class="q-kicker">Bí kíp nhập môn</div><div class="q-title">${esc(T.title)}: cùng âm "ma", đổi thanh là đổi nghĩa</div>
    <div class="tone-grid">${T.tones.map((t) => `<button class="tone-card" data-say="${esc(t.ex.text)}">${toneSvg(t.shape, `var(--t${t.n})`)}<div class="han">${esc(t.ex.text)}</div>${pyHTML([t.ex.roman])} · ${esc(t.ex.mean)}<div style="font-weight:900;margin-top:4px;color:var(--t${t.n})">${esc(t.name)}</div><p>${esc(t.vi)}</p></button>`).join('')}</div>
    <p class="small" style="margin-top:12px">Chạm từng thẻ để nghe. Màu chữ pinyin trong app = màu thanh: đỏ 1 · cam 2 · xanh lá 3 · xanh dương 4.</p>`);
  app.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => say(b.dataset.say, true)));
  showNext('Đã hiểu, luyện thôi!');
}
function stToneQ(s) {
  const [han, py] = s.syl; const t = sylParts(py).tone;
  lessonShell(`<div class="q-kicker">Nghe đoán thanh</div><div class="q-title">Âm này là thanh mấy?</div>
    <button class="sound big" id="snd">🔊</button><div style="text-align:center" class="small">Chạm để nghe lại · <button id="slow" style="color:var(--gold);font-weight:800">🐢 Đọc chậm</button></div>
    <div class="opts g2">${[1, 2, 3, 4].map((n) => `<button class="opt tone-opt" data-v="${n}">${toneSvg(C.toneIntro.tones[n - 1].shape, `var(--t${n})`).replace('<svg', '<svg style="height:34px;width:100%"')}<div>Thanh ${n}</div></button>`).join('')}</div>`);
  const play = () => say(han); play();
  $('#snd').onclick = play; $('#slow').onclick = () => say(han, true);
  bindOpts((v, el) => { mark(el, +v === t); answer(+v === t, el, `${han} = ${py} (thanh ${t})`, s); }, t + '');
}
// --- Thẻ từ mới
function wordHero(w, opts = {}) {
  return `<div class="word-hero">
    <div class="emoji">${opts.noEmoji ? '' : w.emoji || ''}</div>
    <div class="han">${esc(w.text)}</div>
    ${S.settings.pinyin || opts.forcePy ? pyHTML(w.roman) : ''}
    ${opts.noMean ? '' : `<div class="mean">${esc(w.mean)}</div>`}
  </div>`;
}
function stLearn(s) {
  const w = C._w[s.w];
  const isNew = !srsSeen(C.id, w.id);
  lessonShell(`<div class="q-kicker">${isNew ? '✨ ' + esc(TH().newWord) : 'Nhắc lại'} · ${esc(C._u[w.unit].title)}</div>
    ${wordHero(w, { forcePy: true })}
    ${sndRow()}
    ${w.ex ? `<div class="ex"><button class="sound sm" id="exs">🔊</button><div><div class="han">${esc(w.ex.text)}</div><div class="py">${pyLine(w.ex.roman)}</div><div class="vi">${esc(w.ex.mean)}</div></div></div>` : ''}`);
  say(w.text);
  $('#snd').onclick = () => say(w.text); $('#slow').onclick = () => say(w.text, true);
  if (w.ex) $('#exs').onclick = () => say(w.ex.text);
  if (isNew && L.opt.srs !== false) { srsGrade(C.id, w.id, true); save(); }
  showNext('Nhớ rồi ▶');
}
// --- Trắc nghiệm từ
function stMCQ(s) {
  const w = C._w[s.w], r = rng(s.seed || 1);
  let kicker, title, prompt, opts, ans, cols = '', play = null;
  if (s.kind === 'q-mean') {
    kicker = 'Chọn nghĩa'; title = 'Từ này nghĩa là gì?';
    prompt = wordHero(w, { noMean: true, noEmoji: true }) + `<div style="text-align:center"><button class="sound sm" id="snd">🔊</button></div>`; play = w.text;
    opts = shuffle([w, ...distractors(w, 3, 'mean', r)], r).map((x) => ({ v: x.id, html: esc(x.mean) })); ans = w.id;
  } else if (s.kind === 'q-listen') {
    kicker = 'Nghe chọn chữ'; title = 'Bạn nghe thấy từ nào?';
    prompt = `<button class="sound big" id="snd">🔊</button><div style="text-align:center"><button id="slow" class="small" style="color:var(--gold);font-weight:800">🐢 Đọc chậm</button></div>`; play = w.text;
    opts = shuffle([w, ...(s.pool ? s.pool.filter((id) => id !== w.id).map((id) => C._w[id]) : distractors(w, 3, 'text', r))], r).map((x) => ({ v: x.id, html: `<span class="han">${esc(x.text)}</span>` })); ans = w.id; cols = 'g2';
  } else if (s.kind === 'q-rev') {
    kicker = 'Dịch sang ' + C.langName; title = `Chọn chữ có nghĩa: <span style="color:var(--gold)">"${esc(w.mean)}"</span>`;
    prompt = `<div class="word-hero"><div class="emoji" style="font-size:72px">${w.emoji || '❓'}</div></div>`;
    opts = shuffle([w, ...distractors(w, 3, 'text', r)], r).map((x) => ({ v: x.id, html: `<span class="han">${esc(x.text)}</span>${S.settings.pinyin ? '<br>' + pyHTML(x.roman) : ''}` })); ans = w.id; cols = 'g2';
  } else {
    kicker = 'Thanh điệu'; title = 'Nghe và chọn pinyin đúng thanh';
    prompt = `<div class="word-hero"><div class="han">${esc(w.text)}</div><div class="mean">${esc(w.mean)}</div></div><div style="text-align:center"><button class="sound" id="snd">🔊</button></div>`; play = w.text;
    const key = (arr) => arr.join(' ');
    const set = new Map([[key(w.roman), w.roman]]);
    let guard = 0;
    while (set.size < 4 && guard++ < 60) {
      const alt = w.roman.map((sy) => { const p = sylParts(sy); if (p.tone === 0 || r() < 0.4) return sy; return retone(sy, 1 + Math.floor(r() * 4)); });
      set.set(key(alt), alt);
    }
    opts = shuffle([...set.entries()], r).map(([k, arr]) => ({ v: k, html: pyHTML(arr) })); ans = key(w.roman); cols = 'g2';
  }
  lessonShell(`${s.boss ? bossBar(s.boss) : ''}<div class="q-kicker">${kicker}</div><div class="q-title">${title}</div>${prompt}<div class="opts ${cols}">${opts.map((o) => `<button class="opt" data-v="${esc(o.v)}">${o.html}</button>`).join('')}</div>`);
  if (play) { say(play); const b = $('#snd'); b && (b.onclick = () => say(play)); const sl = $('#slow'); sl && (sl.onclick = () => say(play, true)); }
  bindOpts((v, el) => {
    const ok = v === ans; mark(el, ok);
    answer(ok, el, `${esc(w.text)} ${w.roman.join(' ')} = ${esc(w.mean)}`, s);
    if (s.kind !== 'q-listen') say(w.text);
  }, ans);
}
function retone(sy, t) {
  const V = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
  const plain = sy.normalize('NFD').replace(/[̀-̄̌]/g, '').normalize('NFC').replace('ü', 'ü');
  const low = plain.toLowerCase();
  let idx = low.search(/[ae]/); if (idx < 0) idx = low.indexOf('ou'); if (idx < 0) { for (let i = low.length - 1; i >= 0; i--) if ('iouü'.includes(low[i])) { idx = i; break; } }
  if (idx < 0) return sy;
  const ch = low[idx]; const rep = V[ch][t - 1];
  const out = plain.slice(0, idx) + (plain[idx] === plain[idx].toUpperCase() && plain[idx] !== plain[idx].toLowerCase() ? rep.toUpperCase() : rep) + plain.slice(idx + 1);
  return out;
}
function bindOpts(fn, ans) {
  let done = false;
  app.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
    if (done) return; done = true;
    fn(b.dataset.v, b);
    if (ans != null) app.querySelectorAll('.opt').forEach((x) => { if (x.dataset.v === ans) x.classList.add('right'); });
  }));
}
function mark(el, ok) { el.classList.add(ok ? 'right' : 'wrong'); }

// --- Nói (chấm phát âm)
function stSpeak(s) {
  const w = s.kind === 'speak' ? C._w[s.w] : { text: s.text, roman: s.roman.replace(/[,.?!]/g, '').split(' ').filter(Boolean), mean: s.mean, emoji: '🗣️' };
  const canASR = hasASR;
  const single = w.roman.length === 1 && tones() && navigator.mediaDevices;
  lessonShell(`<div class="q-kicker">🎙️ Luyện nói${s.kind === 'speak-s' ? ' cả câu' : ''}</div><div class="q-title">Nghe mẫu rồi đọc to</div>
    <div class="word-hero" style="padding-top:4px">${s.kind === 'speak' ? `<div class="emoji">${w.emoji}</div>` : ''}<div class="han" style="${w.text.length > 4 ? 'font-size:40px' : ''}">${esc(w.text)}</div>${pyHTML(w.roman)}<div class="mean">${esc(w.mean)}</div></div>
    ${sndRow()}
    <div id="res"></div>
    <button class="mic" id="mic">🎤</button><div class="small" style="text-align:center" id="hint">${canASR ? 'Chạm micro để nói, nói xong chạm lần nữa để nộp' : single ? 'Chạm micro, đọc âm này (máy đo cao độ)' : 'Máy này chưa hỗ trợ chấm giọng: nghe mẫu và đọc theo 3 lần'}</div>
    <div style="text-align:center;margin-top:10px"><button class="small" id="skip" style="text-decoration:underline">Đang ở chỗ đông, bỏ qua phần nói hôm nay</button></div>`);
  say(w.text);
  $('#snd').onclick = () => say(w.text); $('#slow').onclick = () => say(w.text, true);
  stopListen(); // A95: lượt nghe của câu trước (nếu còn) dừng, kết quả bị bỏ vì mic cũ đã rời màn
  $('#skip').onclick = () => { stopListen(); L.noSpeak = true; next(); };
  // Chấm thang 10 (Long 12/12): 9–10 qua; 8 = gần đạt, chọn Nói lại hoặc Qua bài; dưới 8 phải nói lại, 3 lần chưa được mới cho bỏ qua
  let tries = 0, paid = false;
  const pay = () => { if (paid) return; paid = true; dailyRoll(); S.daily.speak++; readHook(); L.ok++; L.total++; L.combo++; const g = Math.round(15 * mult() * modeXp()); L.xp += g; gainXp(g, $('#mic')); earn(8, $('#mic')); if (L.ok % 4 === 0) serveCustomer(); if (s.w && L.opt.srs !== false) srsGrade(C.id, s.w, true); save(); };
  const addBtn = (t, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.style.marginBottom = '10px'; b.textContent = t; b.onclick = fn; $('#lf').appendChild(b); };
  const finish = (score, html) => {
    tries++;
    const pts = Math.round(score / 10), pass = pts >= (L.opt.tut ? 5 : 9), near = !pass && pts >= 8;
    $('#res').innerHTML = ring(score) + html;
    const lf = $('#lf'); lf.className = 'l-foot ' + (pass ? 'ok' : near ? 'near' : 'bad');
    setTimeout(() => $('#res')?.lastElementChild?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); // cho thấy chữ nào đọc sai, không bị thanh dưới che
    $('#fb').innerHTML = pass ? (pts >= 10 ? 'Phát âm chuẩn! 10/10' : `Đạt ${pts}/10, qua bài!`) : near ? 'Gần đạt 8/10: nói lại cho chuẩn hoặc qua bài' : `Mới ${pts}/10, cần 9/10. Nghe mẫu (bấm Đọc chậm) rồi nói lại nhé`;
    if (pass) { pay(); sfx('ok'); } else sfx('bad');
    save();
    lf.querySelectorAll('.btn').forEach((b) => b.remove());
    setHint(pass ? 'Xong câu này, bấm Tiếp tục' : 'Chạm micro để nói lại');
    if (pass) return showNext('Tiếp tục');
    addBtn('🎤 Nói lại', 'ghost', () => $('#mic').click());
    if (near) addBtn('Qua bài', 'jade', () => { pay(); next(); });
    else if (tries >= 3) addBtn('Bỏ qua câu này', 'red', next);
  };
  $('#mic').onclick = async () => {
    const mic = $('#mic'); if (mic.dataset.busy) return; // A96: đang chấm thì không mở lượt nghe chồng
    if (mic.classList.contains('rec')) { if (canASR) { stopListen(); setHint('Đang chấm…'); } return; } // chạm lần 2 = nộp bài
    mic.classList.add('rec'); setHint(canASR ? 'Đang nghe… nói xong chạm micro lần nữa để nộp' : 'Đang nghe… nói ngay');
    try {
      if (canASR) {
        const alts = await listen(C.speech.asr, 20000, true, (p) => setHint('Máy nghe: ' + p + ' · chạm micro để nộp'));
        if (!mic.isConnected) return; // đã rời câu này
        mic.classList.remove('rec'); mic.dataset.busy = 1;
        try { const r = await scoreSpeech(w, alts, C.speech.asr); if (mic.isConnected) finish(r.score, sylFeedback(r)); } finally { delete mic.dataset.busy; }
      } else if (single) {
        const { track } = await recordPitch(1700);
        mic.classList.remove('rec');
        const c = classifyTone(track); const want = sylParts(w.roman[0]).tone;
        finish(!c.ok ? 0 : c.tone === want ? 90 : 35, `<div class="small" style="text-align:center">${!c.ok ? 'Chưa nghe rõ, nói to và kéo dài hơn' : `Máy nghe ra thanh ${c.tone}, đúng là thanh ${want}`}</div>`);
      } else {
        mic.classList.remove('rec');
        setHint('Máy này không chấm được câu dài (cần Chrome có nhận dạng giọng). Đọc to theo mẫu rồi bấm Tiếp tục.'); showNext('Tiếp tục');
      }
    } catch (e) {
      mic.classList.remove('rec');
      const msg = /not-allowed|Permission|denied/i.test(e.message) ? 'Chưa cho phép micro. Bấm biểu tượng ổ khoá trên thanh địa chỉ → cho phép Micro.' : /network/i.test(e.message) ? 'Chấm giọng cần mạng. Kiểm tra wifi/4G rồi thử lại.' : /no-speech|aborted/i.test(e.message) ? 'Chưa nghe thấy gì, nói to hơn nhé.' : 'Không chấm được: ' + e.message;
      setHint(msg);
    }
  };
}
const sndRow = () => `<div class="snd-row"><span class="snd-c"><button class="sound" id="snd" aria-label="Nghe">🔊</button><small>Nghe</small></span><span class="snd-c"><button class="sound slow" id="slow" aria-label="Đọc chậm">🐢</button><small>Đọc chậm</small></span></div>`;
function ring(score) {
  const pts = Math.round(score / 10), R = 50, c = 2 * Math.PI * R, col = pts >= 9 ? 'var(--jade)' : pts >= 8 ? 'var(--gold)' : 'var(--red)';
  return `<div class="score-ring"><svg width="120" height="120"><circle cx="60" cy="60" r="${R}" stroke="rgba(255,255,255,.1)" stroke-width="10" fill="none"/><circle cx="60" cy="60" r="${R}" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - score / 100)}" style="transition:stroke-dashoffset .8s"/></svg><b style="color:${col}"><span>${pts}<small>/10</small></span></b></div>`;
}
function sylFeedback(r) {
  return `<div class="syl-row">${r.syl.map((x) => `<div class="syl ${x.st === 'ok' ? 'ok' : x.st === 'tone' ? 'tone' : 'bad'}">${pyHTML([x.t])}<small>${x.st === 'ok' ? 'chuẩn' : x.st === 'tone' ? 'sai thanh: ' + esc(x.heard) : 'chưa rõ'}</small></div>`).join('')}</div>
    <div class="small" style="text-align:center">Máy nghe được: "${esc(r.heard || '…')}"</div>`;
}

// --- Ngữ pháp
function stGLearn(s) {
  const g = C._g[s.g];
  lessonShell(`<div class="q-kicker">🧩 Bí kíp ngữ pháp</div><div class="q-title">${esc(g.title)}</div>
    <div class="card" style="background:rgba(255,209,102,.1);border-color:rgba(255,209,102,.35)"><div class="han" style="font-size:22px;color:var(--gold)">${esc(g.pattern)}</div></div>
    <p style="font-size:16px;line-height:1.55;margin:4px 0 12px">${esc(g.explain)}</p>
    ${g.ex.map((e, i) => `<div class="ex"><button class="sound sm" data-i="${i}">🔊</button><div><div class="han">${esc(e.text)}</div><div class="py">${pyLine(e.roman)}</div><div class="vi">${esc(e.mean)}</div></div></div>`).join('')}`);
  app.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => say(g.ex[+b.dataset.i].text)));
  say(g.ex[0].text);
  showNext('Thử ngay ▶');
}
function stOrder(s) {
  const g = C._g[s.g], d = g.drills[s.d];
  const r = rng(s.d * 31 + g.id.length * 7 + L.i);
  let order = shuffle(d.tokens.map((_, i) => i), r);
  if (order.every((v, i) => v === i) && order.length > 1) order = [...order.slice(1), order[0]];
  const chosen = [];
  lessonShell(`<div class="q-kicker">Xếp câu · ${esc(g.title)}</div><div class="q-title">Xếp thành câu: <span style="color:var(--gold)">"${esc(d.mean)}"</span></div>
    <div class="slots" id="slots"></div><div class="bank" id="bank">${order.map((i) => `<button class="tok" data-i="${i}"><span class="han">${esc(d.tokens[i].text)}</span>${S.settings.pinyin ? `<span class="py">${esc(d.tokens[i].roman)}</span>` : ''}</button>`).join('')}</div>`,
  '<button class="btn" id="chk" disabled>Kiểm tra</button>');
  const draw = () => {
    $('#slots').innerHTML = chosen.map((i, k) => `<button class="tok" data-k="${k}"><span class="han">${esc(d.tokens[i].text)}</span></button>`).join('');
    $('#slots').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { chosen.splice(+b.dataset.k, 1); draw(); }));
    $('#bank').querySelectorAll('.tok').forEach((b) => b.classList.toggle('used', chosen.includes(+b.dataset.i)));
    $('#chk').disabled = chosen.length !== d.tokens.length;
  };
  $('#bank').querySelectorAll('.tok').forEach((b) => (b.onclick = () => { sfx('tap'); chosen.push(+b.dataset.i); draw(); }));
  $('#chk').onclick = () => {
    const sentence = d.tokens.map((t) => t.text).join('');
    const ok = chosen.map((i) => d.tokens[i].text).join('') === sentence;
    $('#chk').remove();
    say(sentence);
    answer(ok, $('#slots'), `${esc(sentence)} · ${esc(d.tokens.map((t) => t.roman).join(' '))}`, s);
  };
}
function stFill(s) {
  const g = C._g[s.g], d = g.drills[s.d];
  const r = rng(s.d * 17 + L.i);
  const full = d.text.replace('___', d.answer);
  lessonShell(`<div class="q-kicker">Điền chỗ trống · ${esc(g.title)}</div><div class="q-title">${esc(d.mean)}</div>
    <div class="card" style="text-align:center"><div class="han" style="font-size:34px">${esc(d.text).replace('___', '<span style="color:var(--gold);border-bottom:3px solid var(--gold);padding:0 14px">?</span>')}</div></div>
    <div class="opts">${shuffle(d.options, r).map((o) => `<button class="opt" data-v="${esc(o)}"><span class="han">${esc(o)}</span></button>`).join('')}</div>`);
  bindOpts((v, el) => { const ok = v === d.answer; mark(el, ok); say(full); answer(ok, el, `${esc(full)} · ${esc(d.roman)}`, s); }, d.answer);
}

// --- Trùm
function bossBar(uid) {
  const hp = L.bossHp[uid] ?? 100;
  return `<div class="boss-bar"><div class="boss-face" id="bf">👹</div><div class="bar"><i style="width:${hp}%"></i></div><b>${Math.ceil(hp)}%</b></div>`;
}
function stBossIntro(s) {
  const u = C._u[s.unit];
  L.bossHp[s.unit] = 100;
  lessonShell(s.unit === '__exam' ? `<div class="result"><div class="big">👹</div><div class="h1">${esc(u.title)}</div><p class="sub"></p></div>` : `<div class="result"><div class="big">${isShop() ? '🧐' : '🚨'}</div><div class="h1">${isShop() ? 'Khách khó tính tới!' : 'Lô hàng gấp!'}</div><p class="sub">${esc(u.icon)} ${esc(u.title)}: ${s.n} câu liền, trả lời đúng để làm ${isShop() ? 'khách hài lòng' : 'kịp giao hàng'}. Sai một câu là thanh kiên nhẫn hồi lại.</p></div>`);
  sfx('up');
  showNext('Chiến! ⚔️');
}
function bossHit(ok) {
  const uid = L.steps[L.i].boss; const n = L.steps.filter((x) => x.boss === uid).length;
  L.bossHp[uid] = Math.max(0, Math.min(100, (L.bossHp[uid] ?? 100) + (ok ? -100 / n * 1.15 : 8)));
  const f = $('#bf'); if (f && ok) { f.classList.add('hit'); }
  const bar = $('.boss-bar .bar i'); if (bar) bar.style.width = L.bossHp[uid] + '%';
  const b = $('.boss-bar b'); if (b) b.textContent = Math.ceil(L.bossHp[uid]) + '%';
  if (L.bossHp[uid] <= 0 && !L['kill' + uid]) { L['kill' + uid] = 1; confetti(80); toast('💥 Hạ gục thủ lĩnh chặng! +50 XP'); gainXp(50); }
}

// --- Kết thúc
function finishLesson() {
  const acc = L.total ? L.ok / L.total : 1;
  const stars = acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : 1;
  const mins = Math.max(1, Math.round((Date.now() - L.t0) / 60000));
  const o = L.opt;
  let bonus = 0;
  if (o.day) {
    const cs = courseState(C.id);
    const prev = cs.days[o.day];
    cs.days[o.day] = { done: true, stars: Math.max(stars, prev?.stars || 0), date: today() };
    delete cs.prog[o.day];
    if (!prev?.done) { bonus = 100; gainXp(bonus); earn(50); }
    markDayDone(); // A70
  }
  addStudyTime();
  if (o.tut) { const c = cay(); if (!c.tut) { c.tut = true; addCoins(C.id, 100); L.coins = (L.coins || 0) + 100; save(); } }
  const extra = o.tut ? ['🔑 Chìa khoá sạp: từ giờ sạp là của em', '💰 Thưởng mở hàng +100' + TH().currency] : cayAfter(o, acc);
  L.done = true; sfx('up'); confetti(stars * 40);
  if (L.pendingUp) setTimeout(() => L && L.done && showLevelUp(), 900);
  app.innerHTML = `<div class="lesson"><div class="l-body"><div class="result">
    <div class="big">${stars === 3 ? '🏆' : stars === 2 ? '🎖️' : '🎉'}</div>
    <div class="h1">${o.day ? (isShop() ? 'Đóng cửa ngày ' : 'Hết ca ngày ') + o.day + '!' : esc(o.title) + ' xong!'}</div>
    <div class="stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? '' : 'off'}">⭐</span>`).join('')}</div>
    <div class="stat-grid"><div class="stat"><b style="color:var(--gold)">+${L.coins || 0}${TH().currency}</b><span>${L.served} ${isShop() ? 'khách vui' : 'lô đạt'}</span></div><div class="stat"><b style="color:var(--blue)">+${L.xp + bonus}</b><span>XP</span></div><div class="stat"><b style="color:var(--jade)">${Math.round(acc * 100)}%</b><span>Chính xác</span></div><div class="stat"><b style="color:#ff9a5a">🔥${L.maxCombo}</b><span>Combo</span></div></div>
    <p class="sub">⏱ ${mins} phút${o.day && bonus ? ' · thưởng xong ngày +100 XP, +50' + TH().currency : ''}</p>
    ${extra.length ? `<div class="card rew">${extra.map((x) => `<div>${esc(x)}</div>`).join('')}</div>` : ''}
    <div class="buddy" style="text-align:left"><span class="b-face">${buddyFace()}</span><div class="b-say"><b>${esc(TH().buddy.name)}</b>${o.tut ? 'Mặc cả được rồi đấy! Chìa khoá sạp đây, mai anh dạy tiếp.' : o.night ? 'Ca đêm vất vả rồi. Từ cũ nhớ chắc hơn rồi đấy!' : stars === 3 ? 'Giỏi quá! Hôm nay ai cũng khen.' : stars === 2 ? 'Tốt lắm! Mai cố thêm chút nữa nhé.' : 'Không sao, vào Ôn tập luyện lại mấy từ hay sai nhé.'}</div></div>
  </div></div><div class="l-foot"><button class="btn jade" id="back">${o.backTo ? 'Xong' : 'Về ' + home()}</button></div></div>`;
  $('#back').onclick = () => { L = null; go(o.backTo || 'map'); };
}

// ---------- Thi thử (Trùm cuối) ----------
function examQuestions(seed) {
  const r = rng(seed), W = C.words, out = [];
  const withEx = W.filter((w) => w.ex);
  for (const sec of C.exam.sections) {
    const picks = pick(sec.kind.startsWith('grammar') ? C.grammar.flatMap((g) => g.drills.map((d, i) => ({ g, d, i })).filter((x) => x.d.type === 'fill')) : sec.kind.includes('sentence') ? withEx : sec.kind.includes('emoji') ? W.filter((w) => w.pic) : W, sec.count, r);
    picks.forEach((p) => out.push({ kind: 'x', sec: sec.name, type: sec.kind, ref: p.g ? { g: p.g.id, d: p.i } : { w: p.id }, seed: Math.floor(r() * 1e9) }));
  }
  return out;
}
function startExam(day) {
  const steps = [{ kind: 'boss-intro', unit: '__exam', n: 40 }, ...examQuestions(Date.now() % 1e6)];
  C._u.__exam = { icon: '🏯', title: C.exam.title };
  startLesson(steps, { title: C.exam.title, exam: true, examDay: day, srs: false });
  L.exam = { score: 0, sec: {} }; { const ex = courseState(C.id).exam; L.xpOff = ex.lastDay === today(); ex.lastDay = today(); save(); } // A85: ghi ngày thi ngay lúc vào, bỏ dở rồi thi lại cũng không cộng XP
  // ghi đè lời mở đầu
  app.querySelector('.result .h1').textContent = C.exam.title;
  app.querySelector('.result .sub').textContent = `${steps.length - 1} câu · ${C.exam.minutes} phút · mỗi câu đúng ${Math.round(C.exam.total / (steps.length - 1))} điểm. Đạt từ ${C.exam.pass}/${C.exam.total}. Bỏ qua lời giải, chỉ báo đúng sai.`;
  L.steps.forEach((x) => { if (x.kind === 'x') x.boss = '__exam'; });
}
function stExamQ(s) {
  const r = rng(s.seed);
  const per = C.exam.total / L.steps.filter((x) => x.kind === 'x').length;
  let title, prompt = '', opts, ans, cols = '', play = null;
  if (s.ref.g) {
    const g = C._g[s.ref.g], d = g.drills[s.ref.d];
    title = 'Chọn từ điền vào chỗ trống';
    prompt = `<div class="card" style="text-align:center"><div class="han" style="font-size:32px">${esc(d.text).replace('___', '<span style="color:var(--gold)">（ ）</span>')}</div></div>`;
    opts = shuffle(d.options, r).map((o) => ({ v: o, html: `<span class="han">${esc(o)}</span>` })); ans = d.answer; cols = '';
  } else {
    const w = C._w[s.ref.w];
    const dW = (f) => shuffle([w, ...distractors(w, 3, f, r, s.type.includes('emoji'))], r);
    switch (s.type) {
      case 'listen-emoji': title = 'Nghe, chọn hình đúng'; play = w.text; prompt = `<button class="sound big" id="snd">🔊</button>`; opts = dW('emoji').map((x) => ({ v: x.id, html: `<span style="font-size:40px">${x.emoji}</span>` })); cols = 'g2'; break;
      case 'listen-text': title = 'Nghe, chọn chữ đúng'; play = w.text; prompt = `<button class="sound big" id="snd">🔊</button>`; opts = dW('text').map((x) => ({ v: x.id, html: `<span class="han">${esc(x.text)}</span>` })); cols = 'g2'; break;
      case 'listen-sentence': title = 'Nghe câu, chọn nghĩa đúng'; play = w.ex.text; prompt = `<button class="sound big" id="snd">🔊</button>`; opts = shuffle([w, ...pick(C.words.filter((x) => x.id !== w.id && x.ex), 3, r)], r).map((x) => ({ v: x.id, html: esc(x.ex.mean) })); break;
      case 'listen-sentence-text': title = 'Nghe câu, chọn câu đúng'; play = w.ex.text; prompt = `<button class="sound big" id="snd">🔊</button>`; opts = shuffle([w, ...pick(C.words.filter((x) => x.id !== w.id && x.ex && x.unit === w.unit), 2, r)], r).map((x) => ({ v: x.id, html: `<span class="han" style="font-size:22px">${esc(x.ex.text)}</span>` })); break;
      case 'emoji-text': title = 'Nhìn hình, chọn từ đúng'; prompt = `<div class="word-hero"><div class="emoji" style="font-size:80px">${w.emoji}</div></div>`; opts = dW('text').map((x) => ({ v: x.id, html: `<span class="han">${esc(x.text)}</span>` })); cols = 'g2'; break;
      case 'text-mean': title = 'Đọc chữ, chọn nghĩa'; prompt = `<div class="word-hero"><div class="han">${esc(w.text)}</div></div>`; opts = dW('mean').map((x) => ({ v: x.id, html: esc(x.mean) })); break;
      default: title = 'Đọc câu, chọn nghĩa'; prompt = `<div class="card" style="text-align:center"><div class="han" style="font-size:28px">${esc(w.ex.text)}</div></div>`; opts = shuffle([w, ...pick(C.words.filter((x) => x.id !== w.id && x.ex), 3, r)], r).map((x) => ({ v: x.id, html: esc(x.ex.mean) }));
    }
    ans = w.id;
  }
  const qn = L.steps.slice(0, L.i + 1).filter((x) => x.kind === 'x').length;
  const left = Math.max(0, C.exam.minutes * 60 - Math.round((Date.now() - L.t0) / 1000));
  lessonShell(`${bossBar('__exam')}<div class="q-kicker">${esc(s.sec)} · Câu ${qn}/40 · ⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</div><div class="q-title">${title}</div>${prompt}<div class="opts ${cols}">${opts.map((o) => `<button class="opt" data-v="${esc(o.v)}">${o.html}</button>`).join('')}</div>`);
  if (play) { say(play); $('#snd').onclick = () => say(play); }
  bindOpts((v, el) => {
    const ok = v === ans;
    if (ok) L.exam.score += per;
    L.exam.sec[s.sec] = L.exam.sec[s.sec] || [0, 0]; L.exam.sec[s.sec][1]++; if (ok) L.exam.sec[s.sec][0]++;
    mark(el, ok); answer(ok, el, '', s);
    if (L.i === L.steps.length - 1) { $('#lf').querySelector('.btn').onclick = examEnd; }
  }, ans);
}
function examEnd() {
  const sc = Math.round(L.exam.score), pass = sc >= C.exam.pass;
  const cs = courseState(C.id);
  cs.exam.tries++; cs.exam.best = Math.max(cs.exam.best, sc); L.xpOff = false; cs.exam.lastDay = today();
  if (pass) { cs.exam.passed = true; save(); }
  if (pass && L.opt.examDay) { const prev = cs.days[L.opt.examDay]; cs.days[L.opt.examDay] = { done: true, stars: Math.max(prev?.stars || 0, sc >= 180 ? 3 : sc >= 150 ? 2 : 1), date: today() }; if (!prev?.done) gainXp(300); }
  addStudyTime(); markDayDone(); const extra = cayAfter({ day: L.opt.examDay || 1 }, sc / C.exam.total); // A70: thi (kể cả thi lại sau phá đảo) cũng là học xong hôm nay
  L.done = true; if (L.pendingUp) setTimeout(() => L && L.done && showLevelUp(), 1200); // A82: đã bấm Xong sang màn khác thì không đè
  save(); sfx(pass ? 'up' : 'bad'); if (pass) confetti(160);
  const listen = Object.entries(L.exam.sec).filter(([k]) => k.startsWith('Nghe')).reduce((a, [, v]) => a + v[0], 0) * 5;
  const read = Object.entries(L.exam.sec).filter(([k]) => k.startsWith('Đọc')).reduce((a, [, v]) => a + v[0], 0) * 5;
  app.innerHTML = `<div class="lesson"><div class="l-body"><div class="result">
    <div class="big">${pass ? '🏯' : '💀'}</div>
    <div class="h1">${pass ? 'HẠ GỤC TRÙM!' : 'Trùm còn sống…'}</div>
    <div style="font-size:64px;font-weight:900;color:${pass ? 'var(--jade)' : 'var(--red)'}">${sc}<span style="font-size:24px;color:var(--mute)">/${C.exam.total}</span></div>
    <p class="sub">Nghe ${listen}/100 · Đọc ${read}/100 · Cần ${C.exam.pass} để đạt. Kỷ lục: ${cs.exam.best}</p>
    <div class="card" style="text-align:left">${Object.entries(L.exam.sec).map(([k, v]) => `<div class="row" style="margin:6px 0"><div class="grow small" style="color:var(--ink)">${esc(k)}</div><b>${v[0]}/${v[1]}</b></div>`).join('')}</div>
    ${extra.length ? `<div class="card rew">${extra.map((x) => `<div>${esc(x)}</div>`).join('')}</div>` : ''}
    <p class="sub">${pass ? (allCourses().find((c) => c.id === C.id.replace(/\d+$/, (n) => +n + 1))?.soon ? 'Thế giới tiếp theo đang được xây, sắp mở!' : '') : 'Vào Ôn tập để luyện các từ hay sai, rồi khiêu chiến lại.'}</p>
  </div></div><div class="l-foot"><button class="btn jade" id="back">Xong</button></div></div>`;
  $('#back').onclick = () => { L = null; go('map'); };
}

// ---------- Ôn tập ----------
const SHELF = ['Mới nhập', 'Đang bày', 'Khách hỏi', 'Bán đều', 'Hàng quen', 'Thuộc lòng'];
const SHELF_C = ['#A8322A', '#2F6B5A', '#8A6143', '#E2CBA1', '#B1916D'];
function renderReview() {
  const due = srsDue(C.id), seen = Object.keys(S.srs).filter((k) => k.startsWith(C.id + ':')).length;
  dailyRoll();
  app.innerHTML = hud() + `<div class="screen">
    <div class="h1">🔁 Ôn tập<small class="zh">复习</small></div><p class="sub">Máy tự nhắc đúng lúc bạn sắp quên (ôn cách quãng). Trả lời đúng: thẻ lên hộp, lâu sau mới hỏi lại. Sai: quay về hộp 1.</p>
    <div class="card"><div class="row"><div class="grow"><div style="font-size:40px;font-weight:900;color:var(--gold)">${due.length}</div><div class="small">thẻ đến hạn ôn</div></div><div style="text-align:right"><div style="font-size:24px;font-weight:900">${seen}/${C.words.length}</div><div class="small">từ đã gặp</div></div></div>
    <button class="btn" id="rv" style="margin-top:14px" ${due.length || seen ? '' : 'disabled'}>${due.length ? 'Ôn ' + Math.min(20, due.length) + ' thẻ ▶' : 'Luyện từ hay sai ▶'}</button></div>
    <div class="card shelf-card"><div class="q-kicker">Kệ hàng nhớ</div>
      <p class="small" style="margin:2px 0 10px">${seen ? 'Mỗi từ là một xấp áo. Ôn đúng, xấp lên ngăn cao hơn; ngăn 6 là hàng thuộc lòng.' : 'Kệ còn trống. Học bài đầu tiên là có hàng nhập lên ngăn 1.'}</p>
      <div class="shelf">${SHELF.map((nm, i) => { const b = i + 1, n = Object.entries(S.srs).filter(([k, v]) => k.startsWith(C.id + ':') && v.b === b).length, stack = Math.min(6, Math.ceil(n / 4)); return `<div class="sh-cell ${n ? '' : 'empty'}"><div class="sh-stack">${Array.from({ length: stack }, (_, j) => `<i style="--c:${SHELF_C[(j + i) % SHELF_C.length]}"></i>`).join('')}</div><b>${n}</b><span>${b} · ${nm}</span></div>`; }).join('')}</div></div>
    <div class="card"><div class="q-kicker">Nhiệm vụ hôm nay</div>${questHTML()}</div>
  </div>` + nav();
  bindGo(); bindChest();
  const b = $('#rv');
  if (b) b.onclick = () => {
    const ids = due.length ? due.slice(0, 20) : srsWeak(C.id, 12);
    const r = rng(Date.now());
    const kinds = ['q-mean', 'q-listen', 'q-rev', ...(tones() ? ['q-tone'] : [])];
    const steps = ids.map((id, k) => quizFor(C._w[id], kinds[k % kinds.length], r));
    pick(ids, 3, r).forEach((id) => steps.push({ kind: 'speak', w: id }));
    startLesson(shuffle(steps, r), { title: 'Ôn tập', review: true, backTo: 'review' });
  };
}
function questHTML() {
  dailyRoll();
  return QUESTS.map((q) => { const v = Math.min(q.goal, S.daily[q.key]); return `<div class="dq ${v >= q.goal ? 'done' : ''}"><div class="ic">${v >= q.goal ? '✅' : q.ico}</div><div class="grow"><b>${q.text}</b><div class="bar gold" style="margin-top:6px"><i style="width:${(v / q.goal) * 100}%"></i></div></div><b class="small">${v}/${q.goal}</b></div>`; }).join('')
    + (questsDone() && !S.daily.claimed ? `<div class="chest" id="chest">🎁</div><div class="small" style="text-align:center">Chạm mở rương thưởng!</div>` : S.daily.claimed ? '<div class="small" style="text-align:center;margin-top:8px">Đã nhận rương hôm nay ✨</div>' : '');
}
function bindChest() { const c = $('#chest'); if (c) c.onclick = () => { S.daily.claimed = true; save(); confetti(120); sfx('up'); gainXp(150, c); toast('🎁 Rương: +150 XP!'); go(view); }; }

// ---------- Luyện âm ----------
let gymTab = 'tone';
function renderGym() {
  const learned = C.words.filter((w) => srsSeen(C.id, w.id));
  app.innerHTML = hud() + `<div class="screen">
    <div class="h1">🎙️ Phòng luyện âm<small class="zh">发音</small></div>
    <p class="sub">${hasASR ? 'Chấm giọng bằng nhận dạng tiếng nói của máy (cần mạng).' : 'Máy này chưa có nhận dạng giọng; dùng phần đo cao độ thanh điệu.'}</p>
    ${tones() ? `<div class="seg"><button data-t="tone" class="${gymTab === 'tone' ? 'on' : ''}">Thanh điệu</button><button data-t="pitch" class="${gymTab === 'pitch' ? 'on' : ''}">Đo cao độ</button><button data-t="words" class="${gymTab === 'words' ? 'on' : ''}">Nói từ</button></div>` : ''}
    <div id="gym"></div></div>` + nav();
  bindGo();
  app.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { gymTab = b.dataset.t; renderGym(); }));
  const g = $('#gym');
  const tab = tones() ? gymTab : 'words';
  if (tab === 'tone') {
    g.innerHTML = `<div class="tone-grid">${C.toneIntro.tones.map((t) => `<button class="tone-card" data-say="${esc(t.ex.text)}">${toneSvg(t.shape, `var(--t${t.n})`)}<div class="han">${esc(t.ex.text)}</div>${pyHTML([t.ex.roman])}<div style="font-weight:900;margin-top:4px;color:var(--t${t.n})">${esc(t.name)}</div><p>${esc(t.vi)}</p></button>`).join('')}</div>
      <button class="btn" id="tq" style="margin-top:14px">Nghe đoán thanh · 12 câu ▶</button>`;
    g.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => say(b.dataset.say, true)));
    $('#tq').onclick = () => { const r = rng(Date.now()); startLesson(pick(C.toneIntro.drill, 12, r).map((s) => ({ kind: 'tone-q', syl: s, seed: Math.floor(r() * 1e9) })), { title: 'Nghe đoán thanh', backTo: 'gym', srs: false }); };
  } else if (tab === 'pitch') renderPitch(g);
  else {
    g.innerHTML = learned.length ? `<button class="btn" id="sp" style="margin-bottom:14px">Luyện nói 10 từ ngẫu nhiên ▶</button>` + learned.map((w) => `<div class="list-word"><span class="han">${esc(w.text)}</span><div class="grow">${pyHTML(w.roman)}<div class="small">${esc(w.mean)}</div></div><button class="sound sm" data-s="${esc(w.text)}">🔊</button></div>`).join('')
      : '<div class="card">Chưa học từ nào. Về trang chủ bấm ' + esc(TH().playLabel) + ' trước nhé.</div>';
    g.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => say(b.dataset.s)));
    const sp = $('#sp'); if (sp) sp.onclick = () => startLesson(pick(learned, 10).map((w) => ({ kind: 'speak', w: w.id })), { title: 'Luyện nói', backTo: 'gym' });
  }
}
function renderPitch(g) {
  let cur = C.toneIntro.drill[0];
  const draw = () => {
    const t = sylParts(cur[1]).tone;
    g.innerHTML = `<div class="card" style="text-align:center"><div class="han" style="font-size:60px">${esc(cur[0])}</div>${pyHTML([cur[1]])} · <b style="color:var(--t${t})">thanh ${t}</b>
      <canvas class="pitch" id="pc" width="600" height="300" style="margin-top:10px"></canvas>
      <div class="small" style="margin-top:6px">Nét mờ: dáng chuẩn · Nét sáng: giọng của bạn</div>
      <div style="display:flex;justify-content:center;gap:14px;align-items:center"><button class="sound" id="snd">🔊</button><button class="mic" id="mic" style="width:84px;height:84px;font-size:36px">🎤</button><button class="sound slow" id="me" disabled style="opacity:.4">▶️</button></div>
      <div id="pres" style="min-height:30px;font-weight:800;margin-top:6px"></div></div>
      <div class="q-kicker">Chọn âm để luyện</div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${C.toneIntro.drill.map((s, i) => `<button class="opt" data-i="${i}" style="padding:8px;min-height:0"><span class="han" style="font-size:24px">${esc(s[0])}</span><br>${pyHTML([s[1]])}</button>`).join('')}</div>`;
    const cv = $('#pc'); drawPitch(cv, C.toneIntro.tones[t - 1].shape, null);
    $('#snd').onclick = () => say(cur[0]);
    g.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { cur = C.toneIntro.drill[+b.dataset.i]; draw(); say(cur[0]); }));
    let blob = null;
    $('#mic').onclick = async () => {
      const mic = $('#mic'); if (mic.classList.contains('rec')) return;
      mic.classList.add('rec'); $('#pres').textContent = 'Đọc to và kéo dài âm…';
      try {
        const res = await recordPitch(1800, (track) => drawPitch(cv, C.toneIntro.tones[t - 1].shape, track));
        mic.classList.remove('rec'); blob = res.blob;
        const c = classifyTone(res.track);
        if (!c.ok) { $('#pres').innerHTML = '<span style="color:var(--red)">Chưa nghe rõ, nói to và dài hơn (khoảng 1 giây)</span>'; return; }
        const ok = c.tone === t;
        $('#pres').innerHTML = ok ? `<span style="color:var(--jade)">✅ Chuẩn thanh ${t}! +10 XP</span>` : `<span style="color:var(--gold)">Máy nghe giống thanh ${c.tone}. Thanh ${t}: ${esc(C.toneIntro.tones[t - 1].vi)}</span>`;
        if (ok) { gainXp(10, mic); sfx('ok'); dailyRoll(); S.daily.speak++; save(); } else sfx('bad');
        if (blob) { const me = $('#me'); me.disabled = false; me.style.opacity = 1; me.onclick = () => new Audio(URL.createObjectURL(blob)).play(); }
      } catch (e) { mic.classList.remove('rec'); $('#pres').textContent = 'Chưa dùng được micro: hãy cho phép Micro cho trang này.'; }
    };
  };
  draw();
}
function drawPitch(cv, shape, track) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height;
  x.clearRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1;
  for (let k = 1; k <= 5; k++) { const y = H - (k * H) / 6; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.strokeStyle = 'rgba(255,209,102,.35)'; x.lineWidth = 16; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); shape.forEach((v, i) => { const px = 40 + (i * (W - 80)) / (shape.length - 1), py = H - (v * H) / 6; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
  if (!track) return;
  const v = track.filter((f) => f > 0); if (v.length < 2) return;
  const lo = Math.min(...v), hi = Math.max(...v), span = Math.max(12 * Math.log2(hi / lo), 4);
  x.strokeStyle = '#7dffd0'; x.lineWidth = 6; x.beginPath();
  let first = true;
  track.forEach((f, i) => { if (!(f > 0)) return; const px = 40 + (i * (W - 80)) / Math.max(1, track.length - 1); const st = 12 * Math.log2(f / lo); const py = H - (1 + (st / span) * 4) * (H / 6); first ? x.moveTo(px, py) : x.lineTo(px, py); first = false; });
  x.stroke();
}

// ---------- Hồ sơ ----------
function renderProfile() {
  const Lv = levelOf(S.xp), cs = courseState(C.id);
  const voiceOk = hasTTS(C.speech.tts);
  app.innerHTML = hud() + `<div class="screen">
    <div class="card" style="text-align:center;background:linear-gradient(160deg,rgba(255,209,102,.18),var(--card))">
      <button class="pf-av" id="editme" aria-label="Sửa nhân vật">${meSVG('head')}<span>Sửa</span></button><div class="h1">${esc(S.name || 'Hiệp khách')}</div>
      <div style="color:var(--gold);font-weight:900">Cấp ${Lv.level} · ${rankOf(Lv.level)}</div>
      <div class="bar gold" style="margin:10px 0 4px"><i style="width:${(Lv.into / Lv.need) * 100}%"></i></div><div class="small">${Lv.into}/${Lv.need} XP lên cấp</div>
      <div class="stat-grid" style="margin-bottom:0"><div class="stat"><b>🔥${streakNow()}</b><span>Chuỗi ngày</span></div><div class="stat"><b>${C.words.filter((w) => srsSeen(C.id, w.id)).length}</b><span>Từ đã học</span></div><div class="stat"><b>${cs.exam.best || '–'}</b><span>Điểm thi cao nhất</span></div></div>
    </div>
    <div class="card"><div class="q-kicker">Hồ sơ sạp</div><div class="stat-grid g4" style="margin:0"><div class="stat"><b>${assets().toLocaleString('vi-VN')}${TH().currency}</b><span>Tài sản</span></div><button class="stat" id="pfward"><b>${owned()}/${ALL_ITEMS.length}</b><span>Tủ đồ 衣柜 ›</span></button><div class="stat"><b style="font-size:17px">💛 ${esc(BOND[bondLv() - 1].n)}</b><span>Với A Long</span></div><div class="stat"><b>${cay().week.n}</b><span>Từ ôn đúng tuần này</span></div></div>${cay().badges.includes('night') ? '<div class="small" style="margin-top:8px">Huy hiệu: 🌙 Ca đêm</div>' : ''}
      <button class="btn jade" id="share" style="margin-top:12px" ${opened('card') ? '' : 'disabled'}>${opened('card') ? '📤 Gửi ảnh hồ sơ cho bạn (Zalo)' : '🔒 Ảnh hồ sơ mở vào ngày học thứ 5'}</button>
      <div class="small" style="margin-top:8px">Mời bạn, thăm sạp nhau, bảng thi đua: đang chờ làm máy chủ, sắp có.</div></div>
    <div class="card"><div class="q-kicker">Độ thuộc theo chặng</div>${C.units.map((u) => `<div class="row" style="margin:10px 0"><span style="font-size:22px">${u.icon}</span><div class="grow"><div class="small" style="color:var(--ink);font-weight:700">${esc(u.title)}</div><div class="bar" style="margin-top:4px"><i style="width:${mastery(C.id, u.words) * 100}%;background:${u.color}"></i></div></div><b class="small">${Math.round(mastery(C.id, u.words) * 100)}%</b></div>`).join('')}</div>
    ${market() ? `<div class="card"><div class="q-kicker">Tên sạp<small class="zh">店名</small></div>
      <div class="row" style="gap:8px"><input class="name" id="shopnm" maxlength="24" value="${esc(shopName())}" style="margin:0;flex:1"><button class="btn sm" id="shopok" style="width:auto">Lưu</button></div>
      <input class="name" id="shopzh" maxlength="12" value="${esc(shopZh())}" placeholder="Tên chữ Hán, ví dụ 美丽的店" style="margin:8px 0 0">
      <button class="btn ghost sm" id="tipsre" style="margin-top:10px">Xem lại hướng dẫn<small class="zh">新手指南</small></button></div>` : ''}
    <div class="card"><div class="q-kicker">Phó bản</div><div class="row"><div class="grow"><b>${esc(modeName())}</b><div class="small">Bắt đầu ${esc(cs.start || '')}</div></div><button class="btn ghost sm" data-go="modes">Đổi</button></div>
      <button class="btn red" id="exam" style="margin-top:12px">Luyện thi: ${esc(C.exam.title.replace(/^Trùm cuối:\s*/, ''))} 👹</button>
      <button class="btn ghost" data-go="worlds" style="margin-top:10px">🔀 Đổi con đường / cấp học</button></div>
    <div class="card"><div class="q-kicker">Cài đặt</div>
      <div class="toggle">Hiện pinyin<button class="sw ${S.settings.pinyin ? 'on' : ''}" data-k="pinyin"></button></div>
      <div class="toggle">Âm thanh hiệu ứng<button class="sw ${S.settings.sfx ? 'on' : ''}" data-k="sfx"></button></div>
      <div class="toggle">Giọng mẫu đọc chậm<button class="sw ${S.settings.rate < 0.8 ? 'on' : ''}" data-k="rate"></button></div>
      <div class="toggle" style="border:0">Kiểm tra giọng đọc & micro<button class="btn ghost sm" id="test">Thử</button></div>
      <div class="small" id="testres">${voiceOk ? '✅ Máy có giọng đọc ' + esc(C.langName) : '⚠️ Chưa thấy giọng đọc ' + esc(C.langName) + '. Android: Cài đặt → Quản lý chung → Chuyển văn bản thành giọng nói → tải gói Tiếng Trung.'}${hasASR ? '<br>✅ Có chấm giọng nói' : '<br>⚠️ Trình duyệt này chưa chấm giọng nói, nên mở bằng Chrome.'}</div></div>
    <div class="card"><div class="q-kicker">Cài app lên màn hình chính</div><p class="small" style="margin:0;line-height:1.6">Android (Chrome): bấm ⋮ góc phải → <b>Thêm vào màn hình chính</b> / <b>Cài đặt ứng dụng</b>.<br>iPhone (Safari): bấm nút Chia sẻ → <b>Thêm vào MH chính</b>.</p>
      <button class="btn ghost sm hidden" id="inst" style="margin-top:10px">📲 Cài ngay</button></div>
    <button class="btn ghost" id="reset" style="margin-bottom:20px">Xoá toàn bộ tiến độ</button>
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; if (k === 'rate') S.settings.rate = S.settings.rate < 0.8 ? 0.85 : 0.6; else S.settings[k] = !S.settings[k]; save(); renderProfile(); }));
  $('#exam').onclick = () => startExam(null);
  $('#pfward').onclick = () => { sfx('tap'); if (opened('ward')) go('ward'); else toast('Tủ đồ mở vào ngày học thứ 2'); }; // spec 004 FR-03: Phòng riêng bỏ, Tủ đồ mở từ Hồ sơ
  $('#editme').onclick = () => { sfx('tap'); renderCreator(false); };
  if ($('#shopok')) $('#shopok').onclick = () => { S.shop = { name: $('#shopnm').value.trim() || shopName(), zh: $('#shopzh').value.trim() || shopZh() }; save(); sfx('up'); toast('Đã đổi tên sạp: ' + S.shop.name); };
  if ($('#tipsre')) $('#tipsre').onclick = () => { S.tips = {}; save(); toast('Đã bật lại hướng dẫn. Chạm vào từng mục để xem.'); };
  if (opened('card')) $('#share').onclick = shareCard;
  $('#test').onclick = async () => {
    say(C.words[0].ex?.text || C.words[0].text);
    if (hasASR) { $('#testres').innerHTML += '<br>🎤 Nói "你好" …'; try { const a = await listen(C.speech.asr, 4000); $('#testres').innerHTML += '<br>Máy nghe: ' + esc(a[0]?.text || '(không có)'); } catch (e) { $('#testres').innerHTML += '<br>Micro: ' + esc(e.message); } }
  };
  $('#reset').onclick = () => { if (confirm('Xoá hết XP, chuỗi ngày, từ đã học trên máy này?')) resetAll(); };
  if (deferredInstall) { const b = $('#inst'); b.classList.remove('hidden'); b.onclick = () => deferredInstall.prompt(); }
}

// ---------- Con đường + cấp học ----------
function renderWorlds() {
  if (world3d) world3d.show(false);
  const curT = C.track;
  app.innerHTML = hud() + `<div class="screen solid"><div class="h1">🔀 Con đường & cấp học<small class="zh">课程</small></div><p class="sub">Mỗi con đường có sạp/xưởng, tiền và tiến độ riêng, đổi qua lại không mất gì. Thi đạt cấp này thì sang cấp sau.</p>
    ${allTracks().map((t) => `<div class="q-kicker" style="margin-top:14px">${t.icon} ${esc(t.name)} · ${esc(t.game)}</div>` + t.courses.map((c, i) => { const st = S.courses[c.id]; const done = st ? Object.values(st.days || {}).filter((d) => d.done).length : 0; return `<div class="world-item ${c.soon ? 'lock' : ''} ${c.id === C.id ? 'on' : ''}" data-c="${c.soon ? '' : c.id}"><div class="num">${i + 1}</div><div class="grow"><b>${esc(c.title)} · ${esc(c.world)}</b><div class="small">${c.words} từ${c.soon ? ' · đang xây' : c.id === C.id ? ' · đang học' : st?.mode ? ' · đã học ' + done + ' ngày' : ''}</div></div>${c.soon ? '🔒' : c.id === C.id ? '✅' : '▶'}</div>`; }).join('')).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-c]').forEach((el) => el.dataset.c && el.dataset.c !== C.id && (el.onclick = async () => { S.active = el.dataset.c; save(); await loadCourse(S.active); courseState(C.id).mode ? go('map') : renderModes(true); }));
}
// ================= ĐI BUÔN: A Long, 5 phút đầu, quà ngày, tủ đồ, vòng quay, chợ đêm, hồ sơ =================
// Mọi phần thưởng chỉ đến từ học. Không có chỗ nạp tiền thật. Vé quay tối đa 3/ngày gộp mọi nguồn.
const market = () => TH().kind === 'market';
const IT = Object.fromEntries(ALL_ITEMS.map((x) => [x.id, x]));
const SLOT_VI = { top: 'Áo', bot: 'Quần, váy', dress: 'Bộ liền (thay áo + quần)', shoe: 'Giày', hat: 'Đầu', face: 'Mặt', neck: 'Cổ', hand: 'Tay', back: 'Lưng', lip: 'Môi' };
function buddyFace(cls = '') { const b = TH().buddy; return b.img ? `<img class="al-face ${cls}" src="${b.img}" alt="${esc(b.name)}">` : b.emoji; }
function charFace(c) { return c.img ? `<img class="al-face" src="${c.img}" alt="">` : c.emoji; }
function modal(html, btns) {
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="m-box">${html}<div class="m-btns">${btns.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}"${b.stay ? ' data-stay' : ''}>${b.t}</button>`).join('')}</div></div>`;
  d.querySelectorAll('[data-i]').forEach((x) => (x.onclick = () => { d.remove(); btns[+x.dataset.i].fn?.(); }));
  document.body.appendChild(d); return d;
}
function alBubble(zh, py, vi) {
  return `<div class="al-talk">${buddyFace()}<div class="al-bub"><b>${esc(TH().buddy.name)}</b>${zh ? `<div class="han" data-al="${esc(zh)}">${esc(zh)} <span class="al-snd">🔊</span></div>` : ''}${zh && py && S.settings.pinyin ? `<div class="py">${pyLine(py)}</div>` : ''}<div class="vi">${vi}</div></div></div>`;
}
function bindAl(root = document) { root.querySelectorAll('[data-al]').forEach((x) => (x.onclick = () => say(x.dataset.al))); }

// --- mở dần tính năng trong 7 ngày
const FEAT = [
  { id: 'stall', d: 1, e: '🧥', n: 'Sạp nhỏ', t: 'Bán cho những khách đầu tiên' },
  { id: 'ward', d: 2, e: '👗', n: 'Tủ đồ', t: 'Tặng bộ áo đầu tiên' },
  { id: 'spin', d: 3, e: '🎡', n: 'Vòng quay', t: 'Tặng 3 vé quay' },
  { id: 'bond', d: 4, e: '🤝', n: 'Bạn hàng', t: 'Mỗi tối A Long nhắn cho chị' },
  { id: 'card', d: 5, e: '📇', n: 'Hồ sơ của chị', t: 'Gửi ảnh hồ sơ khoe bạn' },
  { id: 'new', d: 6, e: '📦', n: 'Hàng mới về', t: 'A Long dẫn đi xem hàng (chương truyện)' },
  { id: 'fair', d: 7, e: '🎪', n: 'Hội chợ cuối tuần', t: 'Quà tuần: áo hiếm' },
];
function seedStudied() { const c = cay(); if (c.studied.length || c._seed) return; c._seed = 1; const ds = new Set(); Object.values(S.courses).forEach((x) => Object.values(x.days || {}).forEach((d) => d.date && ds.add(d.date))); c.studied = [...ds].sort(); save(); }
function dayNo() { const c = cay(); return Math.max(1, c.studied.length + (c.studied.includes(today()) ? 0 : 1)); }
const opened = (id) => cay().unl.includes(id);
function checkUnlocks() {
  const c = cay(), n = dayNo(), fresh = FEAT.filter((f) => f.d <= n && !c.unl.includes(f.id));
  if (!fresh.length) return false;
  const lines = [];
  fresh.forEach((f) => {
    c.unl.push(f.id);
    if (f.id === 'ward') { giveItem('sFirst'); lines.push('Áo đồng phục sạp đã vào tủ đồ'); }
    if (f.id === 'spin') lines.push(...giveTk(3, 'mở vòng quay', 'mở vòng quay')); // A71
  });
  save();
  modal(`<div class="m-kick">Ngày ${n} · Mở khoá mới</div>${fresh.map((f) => `<div class="unl"><span>${f.e}</span><div><b>${esc(f.n)}</b><div class="small">${esc(f.t)}</div></div></div>`).join('')}${lines.length ? `<div class="small" style="margin-top:8px;color:var(--gold)">${lines.join('<br>')}</div>` : ''}
    ${alBubble('', '', n === 1 ? 'Sạp của em đây! Mỗi ngày học xong là có thứ mới mở, mai lại có quà để mong.' : 'Hôm nay có món mới cho em đấy. Học xong bài chính rồi ghé xem nhé!')}`, [{ t: 'Xem ngay', cls: 'jade', fn: () => go('map') }]);
  return true;
}

// --- độ thân với A Long: chỉ tăng nhờ ngày học và câu đọc đạt
function passed(id) { const s = S.courses[id]; return !!(s && s.exam && s.exam.passed); }
function bondLv() { const c = cay(); let l = 1; if (c.studied.length >= 3) l = 2; if (l >= 2 && c.readOk >= 100) l = 3; if (l >= 3 && passed('zh-hsk2')) l = 4; if (l >= 4 && passed('zh-hsk3')) l = 5; return l; }
function checkBond() {
  const c = cay(), l = bondLv(); if (!c.bondSeen) c.bondSeen = 1;
  if (l <= c.bondSeen) return false;
  c.bondSeen = l; save(); sfx('up'); confetti(80);
  const b = BOND[l - 1];
  modal(`<div class="m-kick">Thân hơn với A Long</div><div class="h1" style="text-align:center">${esc(b.n)}</div>${alBubble(...BONDSAY[l - 2], `Mở: ${esc(b.unlock)}.`)}`, [{ t: 'Tuyệt', cls: 'jade' }]);
  bindAl(); return true;
}
const BONDSAY = [['你好，我的朋友！', 'nǐ hǎo, wǒ de péng you!'], ['我们是朋友了。', 'wǒ men shì péng you le.'], ['你是我的好朋友。', 'nǐ shì wǒ de hǎo péng you.'], ['我很想你。', 'wǒ hěn xiǎng nǐ.']];
const EVE = [['今天你学汉语了吗？', 'jīn tiān nǐ xué hàn yǔ le ma?', 'Hôm nay em học tiếng Trung chưa?'], ['你今天卖了多少件衣服？', 'nǐ jīn tiān mài le duō shao jiàn yī fu?', 'Hôm nay em bán được bao nhiêu chiếc áo?'], ['明天我们去看新衣服，好吗？', 'míng tiān wǒ men qù kàn xīn yī fu, hǎo ma?', 'Mai mình đi xem hàng mới nhé?']];

// Bạn hàng trở lên: tối (từ 18h) A Long nhắn 1 tin trong app, mỗi ngày 1 lần
function eveningPing() {
  const c = cay(); if (!market() || !opened('bond') || new Date().getHours() < 18 || c.eve === today()) return false;
  c.eve = today(); save();
  const m = EVE[(c.studied.length + new Date().getDate()) % EVE.length];
  modal(`<div class="m-kick">💬 Tin nhắn tối</div>${alBubble(m[0], m[1], esc(m[2]) + (S.daily.lessons ? '' : '<br><b>Em chưa học bài hôm nay đấy, vào học đi em!</b>'))}`, S.daily.lessons ? [{ t: 'Trả lời: 好的！', cls: 'jade' }] : [{ t: 'Để sau', cls: 'ghost' }, { t: 'Học ngay', cls: 'jade', fn: () => openDay(currentDay(C.id, PLAN)) }]);
  bindAl(); return true;
}
// --- đồ + vé
function giveItem(id) { const c = cay(), it = IT[id], dup = !!c.inv[id]; c.inv[id] = (c.inv[id] || 0) + 1; if (dup) c.shard += SHARD[it.r]; save(); return { it, dup }; }
function giveRandom(r, t) { const c = cay(); let pool = ITEMS.filter((x) => x.r === r && (!t || x.t === t)); if (!pool.length) pool = ITEMS.filter((x) => x.r === r); const fresh = pool.filter((x) => !c.inv[x.id]); const p = (fresh.length ? fresh : pool); return giveItem(p[Math.floor(Math.random() * p.length)].id); }
function owned() { return Object.keys(cay().inv).length; }
function tkLeft() { return TK_CAP - cay().d.tk; }

// --- quà hằng ngày
function giftReady() { dailyRoll(); const l = cay().gift.last; return S.daily.lessons > 0 && l !== today() && !backDay(l, today()); } // A81
// Long 12/12: chuỗi có thêm mốc ngắn 5-10-15-25-40-60-90 (giữ 7-30-100), quà tăng dần, có ảnh
const MILES = [
  { m: 5, ic: 'g-coin', t: '100 tệ', g: [['coin', 100]] },
  { m: 7, ic: 'sFrame', g: [['item', 'sFrame']] },
  { m: 10, ic: 'g-frz', t: '150 tệ + 1 phiếu nghỉ', g: [['coin', 150], ['frz', 1]] },
  { m: 15, ic: 'g-coin', t: '300 tệ', g: [['coin', 300]] },
  { m: 25, ic: 'g-gift', t: 'Áo Hiếm', g: [['rand', 'r']] },
  { m: 30, ic: 'sNight', g: [['item', 'sNight']] },
  { m: 40, ic: 'g-coin', t: '500 tệ + 2 phiếu nghỉ', g: [['coin', 500], ['frz', 2]] },
  { m: 60, ic: 'g-gift', t: 'Đồ Sử thi', g: [['rand', 'e']], r: 'e' },
  { m: 90, ic: 'g-gift', t: 'Đồ Huyền thoại', g: [['rand', 'l']], r: 'l' },
  { m: 100, ic: 'sGold', g: [['item', 'sGold']] },
];
const mileName = (x) => x.t || nmOf(IT[x.g[0][1]]);
// mốc đã chạm thì giữ quyền nhận, kể cả khi chuỗi đứt sau đó
function syncMiles() { const c = cay(), s = streakNow(); c.mReady ??= []; MILES.forEach((x) => { if (s >= x.m && !c.mReady.includes(x.m)) c.mReady.push(x.m); }); return MILES.filter((x) => c.mReady.includes(x.m) && !c.miles.includes(x.m)); }
const giftBadge = () => giftReady() || syncMiles().length > 0;
// nhận quà: trả về danh sách {k, n, id} để bay vào đúng ô trên cùng
function grant(list) {
  const c = cay(), out = [];
  list.forEach(([k, v]) => {
    if (k === 'coin') { addCoins(C.id, v); out.push({ k, n: v, t: '+' + v + ' ' + TH().currency }); }
    else if (k === 'tk') { const t0 = cay().tk; const lines = giveTk(v, 'quà ngày', 'quà'); const got = cay().tk - t0; if (got) out.push({ k, n: got, t: '+' + got + ' vé quay' }); if (got < v) out.push({ k: 'coin', n: (v - got) * 40, t: lines[lines.length - 1].replace(': quà', '') }); } // A62/A71
    else if (k === 'frz') { c.frz += v; out.push({ k, n: v, t: '+' + v + ' phiếu nghỉ' }); }
    else { const { it, dup } = k === 'item' ? giveItem(v) : giveRandom(v, 'o'); out.push({ k: 'item', id: it.id, n: 1, t: nmOf(it) + (dup ? ' (trùng → mảnh)' : '') }); }
  });
  save(); return out;
}
// hiệu ứng nhận thưởng: túi rung → bung → quà bay vào ô tiền/vé/tủ đồ trên cùng → số nhảy, có tiếng
function claimFx(el, got, done) {
  const coin0 = coins() - got.filter((g) => g.k === 'coin').reduce((a, g) => a + g.n, 0);
  el.classList.add('fx-shake'); sfx('rattle');
  setTimeout(() => {
    el.classList.remove('fx-shake'); el.classList.add('fx-open'); sfx('up'); confetti(70);
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const lab = document.createElement('div'); lab.className = 'fx-label'; lab.innerHTML = got.map((g) => esc(g.t)).join('<br>');
    lab.style.left = Math.max(110, Math.min(innerWidth - 110, cx)) + 'px'; lab.style.top = r.top + 'px'; $('#fx').appendChild(lab); setTimeout(() => lab.remove(), 2200);
    const target = (k) => $(k === 'coin' ? '#coinchip' : k === 'frz' ? '#strk' : k === 'tk' ? '.dk[data-go="spin"]' : '.dk[data-go="ward"]') || $('#coinchip');
    let t0 = 0;
    got.filter((g) => g.k === 'item' && IT[g.id] && SPK_N[IT[g.id].r]).slice(0, 1).forEach((g) => { // đồ Hiếm trở lên: khoe to, lấp lánh rồi mới bay vào tủ
      const rv = document.createElement('div'); rv.className = 'fx-reveal r-' + IT[g.id].r; rv.innerHTML = `<img src="img/do/${g.id}.webp${VER}" alt="">${spk(IT[g.id].r)}<b>${esc(RNAME[IT[g.id].r])}</b>`;
      rv.style.left = Math.max(90, Math.min(innerWidth - 90, cx)) + 'px'; rv.style.top = cy + 'px'; $('#fx').appendChild(rv); setTimeout(() => rv.remove(), 1700); t0 = 1300;
    });
    got.forEach((g) => {
      if (!g.n) return;
      const to = target(g.k).getBoundingClientRect(), n = g.k === 'coin' ? Math.min(12, 4 + Math.round(g.n / 40)) : Math.min(5, g.n + 1);
      const src = g.k === 'item' ? `img/do/${g.id}.webp${VER}` : `img/do/${g.k === 'coin' ? 'g-coin' : g.k === 'tk' ? 'g-tk' : 'g-frz'}.webp${VER}`;
      for (let i = 0; i < n; i++) {
        const f = document.createElement('img'); f.className = 'fx-fly'; f.src = src; f.alt = '';
        const ox = (Math.random() - 0.5) * 90, oy = (Math.random() - 0.5) * 50;
        f.style.cssText = `left:${cx}px;top:${cy}px;--ox:${ox}px;--oy:${oy}px;--tx:${to.left + to.width / 2 - cx}px;--ty:${to.top + to.height / 2 - cy}px;animation-delay:${t0 + i * 70}ms`;
        $('#fx').appendChild(f);
        setTimeout(() => { f.remove(); const tg = target(g.k); tg.classList.remove('fx-bump'); void tg.offsetWidth; tg.classList.add('fx-bump'); sfx('coin'); }, t0 + i * 70 + 900);
      }
      t0 += n * 70 + 150;
    });
    // số tiền nhảy lên
    const cb = $('#coinchip b'), c1 = coins();
    if (cb && c1 !== coin0) { const st = performance.now() + 900, dur = 800; const tick = (now) => { const p = Math.max(0, Math.min(1, (now - st) / dur)); cb.textContent = Math.round(coin0 + (c1 - coin0) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); }; cb.textContent = coin0; requestAnimationFrame(tick); }
    setTimeout(() => done && done(), Math.max(1900, t0 + 1100));
  }, 650);
}
const regift = () => { if (view === 'gift' && !lessonOn) renderGift(); }; // A74: nhận quà xong đã sang màn khác thì không vẽ đè
function renderGift() {
  if (world3d) world3d.show(false); if (PHO) PHO.show(false);
  const c = cay(), ready = giftReady(), s = streakNow(), gotToday = c.gift.last === today();
  const todayI = gotToday ? (c.gift.i + GIFTS.length - 1) % GIFTS.length : c.gift.i;
  const isGot = (i) => (gotToday && c.gift.i === 0) || i < c.gift.i;
  const cell = (g, i) => {
    const st = isGot(i) ? 'got' : i === todayI && !gotToday ? (ready ? 'cur ready' : 'cur wait') : 'fut';
    return `<button class="gift ${st}" data-g="${i}"><small>Ngày ${i + 1}</small><span>${g.e}</span><b>${esc(g.t)}</b>${st === 'got' ? '<em class="g-ok">✓</em>' : ''}${st.startsWith('cur') ? `<i class="g-arrow">▼</i><em class="g-tip">${ready ? 'Chạm nhận' : 'Học xong nhận'}</em>` : ''}</button>`;
  };
  const avail = syncMiles(), next = MILES.find((x) => x.m > s && !c.miles.includes(x.m) && !(c.mReady || []).includes(x.m)), prev = [...MILES].reverse().find((x) => x.m <= s);
  const lo = prev ? prev.m : 0, pct = next ? Math.round(((s - lo) / (next.m - lo)) * 100) : 100;
  const mchip = (x) => { const st = c.miles.includes(x.m) ? 'got' : avail.includes(x) ? 'ready' : 'lock';
    return `<button class="mile ${st} ${x.r ? 'r-' + x.r : ''}" data-m="${x.m}"><b>${x.m}<small> ngày</small></b><span>${ICO(x.ic, 'ico')}</span><em>${esc(mileName(x))}</em>${st === 'got' ? '<i class="g-ok">✓</i>' : st === 'ready' ? '<i class="g-arrow">▼</i>' : ''}</button>`; };
  app.innerHTML = hud() + `<div class="screen solid gift-scr">
    <div class="h1">Quà hằng ngày <small class="zh">每日礼物</small></div><p class="sub">${gotToday ? 'Đã nhận quà hôm nay. Mai quay lại mở ô tiếp theo nhé.' : ready ? 'Chạm vào ô đang sáng để nhận quà.' : 'Học xong bài hôm nay, quay lại chạm ô sáng để nhận.'} Bỏ 1 ngày thì quà đứng yên, không quay về ngày 1.</p>
    <div class="gift-row">${GIFTS.map(cell).join('')}</div>
    <div class="card stk">
      <div class="stk-top"><span class="stk-n">🔥 <b>${s}</b></span><div class="grow"><b>Chuỗi ngày</b><small class="zh">连续学习</small>
        <div class="small">${avail.length ? `Có ${avail.length} mốc chờ nhận, chạm ô sáng bên dưới` : next ? `Còn <b>${next.m - s}</b> ngày tới mốc ${next.m}: ${esc(mileName(next))}` : 'Đã qua mọi mốc, giỏi quá!'}</div></div></div>
      <div class="stk-bar"><i style="width:${pct}%"></i><span>${lo}</span><span>${next ? next.m : '★'}</span></div>
      <div class="mile-track">${MILES.map(mchip).join('')}</div>
      <div class="small" style="margin-top:8px">+1 vé quay mỗi 7 ngày chuỗi. Phiếu nghỉ: <b style="color:var(--ink)">${c.frz}</b> (giữ chuỗi khi bận, tối đa ${FRZ_WEEK} phiếu/tuần, máy tự dùng khi lỡ 1 ngày).</div></div>
  </div>` + nav();
  bindGo();
  const tr = $('.mile-track'), foc = tr.querySelector('.mile.ready') || tr.querySelector('.mile.lock');
  if (foc) tr.scrollLeft = Math.max(0, foc.offsetLeft - 12);
  let busy = false;
  app.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => {
    if (busy) return;
    if (b.classList.contains('ready')) {
      busy = true; const g = GIFTS[c.gift.i];
      const got = grant([[g.k === 'rare' ? 'rand' : g.k, g.k === 'rare' ? 'r' : g.n]]);
      c.gift.i = (c.gift.i + 1) % GIFTS.length; c.gift.last = today(); save();
      claimFx(b, got, regift);
    } else if (b.classList.contains('wait')) {
      sfx('tap'); modal(`<div class="m-kick">Quà ngày ${todayI + 1}</div><p style="text-align:center">Học xong bài hôm nay là ô này mở được. Học xong quay lại chạm đúng ô này để nhận.</p>`, [{ t: 'Để sau', cls: 'ghost' }, { t: 'Học ngay', cls: 'jade', fn: () => openDay(currentDay(C.id, PLAN)) }]);
    } else if (b.classList.contains('got')) toast('Ô này nhận rồi');
    else toast('Chưa tới ngày, học đều mỗi ngày là mở dần');
  }));
  app.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => {
    const x = MILES.find((y) => y.m === +b.dataset.m);
    if (busy) return;
    if (b.classList.contains('ready')) { busy = true; c.miles.push(x.m); const got = grant(x.g); claimFx(b, got, regift); }
    else if (b.classList.contains('got')) toast(`Mốc ${x.m} ngày đã nhận`);
    else toast(`Học liền ${x.m} ngày để nhận ${mileName(x)} (đang ${s} ngày)`);
  }));
}
function streakRewards() {
  const c = cay(), s = streakNow(), out = [];
  const had = (c.mReady || []).length; syncMiles().filter((x) => c.mReady.indexOf(x.m) >= had).forEach((x) => out.push(`Đạt chuỗi ${x.m} ngày! Vào Quà 🎁 chạm để nhận ${mileName(x)}`));
  if (s > 0 && s % 7 === 0 && c.tk7 !== S.streak.last) { c.tk7 = S.streak.last; out.push(...giveTk(1, 'chuỗi 7 ngày', 'tròn ' + s + ' ngày chuỗi')); } // A71: đánh dấu theo NGÀY chuỗi, không theo số (đứt rồi lên lại 7 vẫn nhận)
  save(); return out;
}

// --- tủ đồ
let wardTab = 'o';
function renderWard() {
  if (world3d) world3d.show(false);
  if (!opened('ward')) { toast('👗 Tủ đồ mở vào ngày học thứ 2'); go('map'); return; }
  const c = cay(), rk = (x) => (x.how ? 0 : { l: 0, e: 1, r: 2, c: 3 }[x.r]), on = isOn;
  const list = ALL_ITEMS.filter((x) => x.t === wardTab).sort((a, b) => on(b) - on(a) || !!c.inv[b.id] - !!c.inv[a.id] || rk(a) - rk(b));
  app.innerHTML = hud() + `<div class="screen solid">
    <div class="h1">Tủ đồ <small class="zh">衣柜</small></div><p class="sub">Chạm món để xem vì sao nó quý, rồi mặc hoặc bày lên sạp (tối đa 6 món). Đồ càng quý càng được thêm tệ mỗi khách, không làm bài dễ hơn. Mảnh: <b style="color:var(--gold)">${c.shard}</b> · 10 mảnh đổi 1 món thường/hiếm tự chọn.</p>
    <div class="seg"><button data-w="o" class="${wardTab === 'o' ? 'on' : ''}">Trang phục 衣服</button><button data-w="d" class="${wardTab === 'd' ? 'on' : ''}">Đồ bày sạp 摆设</button></div>
    <div class="items">${list.map((x) => { const has = !!c.inv[x.id], on = isOn(x); return `<button class="item r-${x.r} ${has ? '' : 'no'} ${on ? 'on' : ''}" data-it="${x.id}">${has ? spk(x.r) : ''}<i class="tier">${RNAME[x.r]}</i><span>${x.e}</span><b>${esc(nmOf(x))}</b><small class="zh">${x.zh || ''}</small>${x.how && !has ? `<small>${esc(x.how)}</small>` : has && c.inv[x.id] > 1 ? `<small>x${c.inv[x.id]}</small>` : ''}</button>`; }).join('')}</div>
    <p class="small" style="text-align:center">${owned()}/${ALL_ITEMS.length} món · ${on2()}</p>
  </div>` + nav();
  function on2() { const n = Object.keys(worn()).length; return n ? `Đang mặc ${n} món` : 'Chưa mặc món nào'; }
  bindGo();
  app.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { wardTab = b.dataset.w; renderWard(); }));
  app.querySelectorAll('[data-it]').forEach((b) => (b.onclick = () => {
    const x = IT[b.dataset.it]; sfx('tap');
    itemDetail(x, () => wearOrBuy(x));
  }));
  function wearOrBuy(x) {
    if (c.inv[x.id]) {
      if (x.t === 'o') wearItem(x);
      else if (c.eq.d.includes(x.id)) c.eq.d = c.eq.d.filter((i) => i !== x.id);
      else { if (c.eq.d.length >= 6) c.eq.d.shift(); c.eq.d.push(x.id); }
      save(); sfx('tap'); renderWard(); return;
    }
    if (x.how) { toast(`${x.n}: nhận khi ${x.how.toLowerCase()}`); return; }
    if (x.r === 'e' || x.r === 'l') { toast(`Đồ ${RNAME[x.r]} chỉ có từ vòng quay`); return; }
    if (c.shard < 10) { toast(`Cần 10 mảnh để đổi (đang có ${c.shard}). Quay trùng đồ sẽ ra mảnh.`); return; }
    c.shard -= 10; giveItem(x.id); sfx('up'); confetti(50); renderWard();
  }
}
// spec 001 US3: thẻ chi tiết cho thấy vì sao món quý khác đồ thường
function itemDetail(x, act) {
  const c = cay(), has = !!c.inv[x.id], w = RWHY[x.r], on = isOn(x);
  const rows = TIERS.map((r) => `<i class="${r === x.r ? 'on' : ''} r-${r}">${RNAME[r]}</i>`).join('<b>›</b>');
  const btn = has ? (on ? (x.t === 'o' ? 'Cởi ra' : 'Cất khỏi sạp') : (x.t === 'o' ? 'Mặc vào' : 'Bày lên sạp'))
    : x.how ? null : (x.r === 'e' || x.r === 'l') ? null : (c.shard >= 10 ? 'Đổi 10 mảnh lấy món này' : null);
  modal(`<div class="it-detail r-${x.r}">
    <div class="it-big"><span>${ICO(x.id, 'ico big')}</span><i class="spk s1"></i><i class="spk s2"></i><i class="spk s3"></i></div>
    <div class="it-tier">${RNAME[x.r]} · ${RZH[x.r]}</div><div class="it-ladder">${rows}</div>
    <h3>${esc(nmOf(x))}<small class="zh">${x.zh}</small></h3>${x.t === 'o' ? `<div class="small" style="text-align:center">Mặc ở ô: ${SLOT_VI[x.s] || ''}</div>` : ''}
    <dl><dt>Chất liệu</dt><dd>${w.mat}</dd><dt>Nhìn khác ở đâu</dt><dd>${w.look}</dd><dt>Thưởng</dt><dd><b>${w.perk}</b>${x.r !== 'c' ? '<br><small>Chỉ tính món quý nhất đang mặc hoặc bày, không cộng dồn.</small>' : ''}</dd><dt>Cách có</dt><dd>${x.how ? esc(x.how) : w.get}</dd>${has && c.inv[x.id] > 1 ? `<dt>Đang có</dt><dd>${c.inv[x.id]} cái (trùng đổi ra ${SHARD[x.r]} mảnh)</dd>` : ''}</dl>
  </div>`, [...(btn ? [{ t: btn, fn: act }] : []), { t: 'Đóng', cls: 'ghost' }]);
}

// --- vòng quay
let spinLast = null;
function renderSpin() {
  const lp = spinLast; spinLast = null;
  if (world3d) world3d.show(false);
  if (!opened('spin')) { toast('🎡 Vòng quay mở vào ngày học thứ 3'); go('map'); return; }
  const c = cay(), canEx = !c.d.exch && coins() >= 300 && tkLeft() > 0;
  app.innerHTML = hud() + `<div class="screen solid">
    <div class="h1">Vòng quay đồ đẹp <small class="zh">抽奖</small></div>
    <div class="spin-stage"><div class="spin-card ${lp ? 'flip' : ''}" id="card"><div class="face back">${ICO('g-gift', 'ico big')}</div><div class="face front ${lp ? lp.cls : ''}" id="front">${lp ? lp.html : ''}</div></div></div>
    <div class="row" style="justify-content:center;gap:10px;margin-bottom:12px"><span class="pill">${ICO('g-tk', 'ico sm')} ${c.tk} vé</span><span class="pill">Hôm nay ${c.d.tk}/${TK_CAP} vé</span><span class="pill">${c.shard} mảnh</span></div>
    <button class="btn" id="roll" ${c.tk ? '' : 'disabled'}>${c.tk ? 'Quay 1 vé' : 'Hết vé, học để kiếm vé'}</button>
    <button class="btn ghost sm" id="ex" style="margin-top:10px" ${canEx ? '' : 'disabled'}>${c.d.exch ? 'Hôm nay đã đổi tệ lấy vé' : !tkLeft() ? `Hôm nay đủ ${TK_CAP} vé rồi, mai đổi tiếp` : coins() < 300 ? `Cần 300${TH().currency} để đổi 1 vé` : `Đổi 300${TH().currency} lấy 1 vé (mỗi ngày 1 lần)`}</button>
    <div class="card" style="margin-top:14px"><div class="q-kicker">Tỉ lệ công khai</div>
      ${TIERS.map((r) => `<div class="row" style="margin:6px 0"><b class="rt r-${r}">${RNAME[r]}</b><div class="bar grow"><i class="r-${r}" style="width:${RATE[r]}%"></i></div><b>${RATE[r]}%</b></div>`).join('')}
      <div class="small">Lượt thứ ${PITY.r} chắc chắn ra món Hiếm (còn <b style="color:var(--ink)">${PITY.r - c.pity.r}</b> lượt) · lượt ${PITY.e} chắc Sử thi (còn <b style="color:var(--ink)">${PITY.e - c.pity.e}</b>) · lượt ${PITY.l} chắc Huyền thoại (còn <b style="color:var(--ink)">${PITY.l - (c.pity.l || 0)}</b>). Trùng đồ thành mảnh.</div></div>
    <div class="card"><div class="q-kicker">Vé chỉ đến từ học</div><div class="small" style="line-height:1.7">+1 vé học xong bài ngày · +1 vé đọc đạt 5 câu · +1 vé mỗi 7 ngày chuỗi · quà ngày · 300${TH().currency} đổi 1 vé<br><b style="color:var(--gold)">Tối đa ${TK_CAP} vé mỗi ngày, tính gộp mọi nguồn.</b> Không có chỗ nạp tiền thật.</div></div>
  </div>` + nav();
  bindGo();
  if (c.tk) $('#roll').onclick = () => {
    $('#roll').disabled = true;
    c.pity.r++; c.pity.e++; c.pity.l = (c.pity.l || 0) + 1;
    let r; if (c.pity.l >= PITY.l) r = 'l'; else if (c.pity.e >= PITY.e) r = 'e'; else if (c.pity.r >= PITY.r) r = Math.random() < RATE.e / (RATE.e + RATE.r) ? 'e' : 'r';
    else { const x = Math.random() * 100; r = x < RATE.l ? 'l' : x < RATE.l + RATE.e ? 'e' : x < RATE.l + RATE.e + RATE.r ? 'r' : 'c'; }
    if (r !== 'c') c.pity.r = 0; if (r === 'e' || r === 'l') c.pity.e = 0; if (r === 'l') c.pity.l = 0;
    c.tk--; c.pulls++;
    const pool = ITEMS.filter((x) => x.r === r), pk = pool[Math.floor(Math.random() * pool.length)];
    const { it, dup } = giveItem(pk.id);
    $('#front').className = 'face front r-' + it.r; $('#front').innerHTML = `<span>${it.e}</span><b>${esc(nmOf(it))}</b><small class="zh">${it.zh}</small><small>${RNAME[it.r]}${dup ? ' · trùng → +' + SHARD[it.r] + ' mảnh' : ' · món mới!'}</small>${spk(it.r)}`; $('#card').dataset.r = it.r;
    sfx('tap'); $('#card').classList.add('flip');
    setTimeout(() => { sfx(it.r === 'c' ? 'ok' : 'up'); if (it.r !== 'c') confetti({ r: 50, e: 110, l: 200 }[it.r]); }, 700);
    setTimeout(() => { if (view !== 'spin') return; spinLast = { cls: $('#front').className.replace('face front', ''), html: $('#front').innerHTML }; renderSpin(); }, 1300);
  };
  if (canEx) $('#ex').onclick = () => { if (!confirm(`Đổi 300${TH().currency} lấy 1 vé quay?`)) return; c.d.exch = true; addCoins(C.id, -300); grantTk(1, 'đổi tệ'); sfx('ok'); renderSpin(); };
}

// --- A Long + độ thân
function renderAlong() {
  if (world3d) world3d.show(false);
  const c = cay(), l = bondLv(), b = TH().buddy;
  const prog = [`${Math.min(3, c.studied.length)}/3`, `${Math.min(100, c.readOk)}/100`, passed('zh-hsk2') ? 'đã qua' : 'chưa qua', passed('zh-hsk3') ? 'đã qua' : 'chưa qua'];
  app.innerHTML = hud() + `<div class="screen solid">
    <div class="al-hero"><img src="${b.full || b.img}" alt=""><div class="al-name"><b>${esc(b.zh || '')} ${esc(b.name)}</b><span>Ā Lóng Shuài · chủ sạp sỉ chợ quần áo Quảng Châu</span></div></div>
    <p class="sub">Hay trêu, chiều em, nhưng dạy nghề thì nghiêm. Giữ chữ tín. Dẫn em đi chợ, sửa câu em nói, tối nhắn tin.</p>
    <div class="card"><div class="q-kicker">Độ thân · bậc ${l}/5</div>${BOND.map((x, i) => `<div class="bond ${i < l ? 'on' : ''} ${i === l - 1 ? 'cur' : ''}"><div class="n">${i + 1}</div><div class="grow"><b>${esc(x.n)}</b><div class="small">${esc(x.need)}${i >= 1 ? ' (' + esc(prog[i - 1]) + ')' : ''} → ${esc(x.unlock)}</div></div>${i < l ? '💛' : '🔒'}</div>`).join('')}
      <div class="small" style="margin-top:8px">Không món quà, vé quay hay tiền nào mua được độ thân. Chỉ ngày học và câu đọc đạt mới tăng.</div></div>
    <div class="card"><div class="q-kicker">Câu A Long hay nói · chạm để nghe</div>${[['你好！我是阿龙帅。', 'nǐ hǎo! wǒ shì Ā Lóng Shuài.', 'Chào em! Anh là A Long Soái.'], ['太贵了！便宜一点吧。', 'tài guì le! pián yi yì diǎn ba.', 'Đắt quá! Bớt chút đi mà.'], ['你的汉语很好！', 'nǐ de hàn yǔ hěn hǎo!', 'Tiếng Trung của em giỏi đấy!']].map(([z, p, v]) => `<div class="ex" data-al="${esc(z)}"><span class="sound sm">🔊</span><div><div class="han">${esc(z)}</div><div class="py">${pyLine(p)}</div><div class="vi">${esc(v)}</div></div></div>`).join('')}</div>
  </div>` + nav();
  bindGo(); bindAl(app);
}

// --- chợ đêm: cày thêm sau bài chính, chỉ ôn từ cũ + luyện nói; từ mới tối đa 2 lô/ngày
function seenIds() { return C.words.filter((w) => srsSeen(C.id, w.id)).map((w) => w.id); }
function renderNight() {
  if (world3d) world3d.show(false);
  dailyRoll();
  const c = cay(), open = S.daily.lessons > 0, seen = seenIds();
  const canNew = c.d.nr < 2 && c.d.np > c.d.nr;
  const left = C.words.filter((w) => !srsSeen(C.id, w.id)).length;
  app.innerHTML = hud() + `<div class="screen solid night">
    <div class="h1">🌙 Chợ đêm<small class="zh">夜市</small></div>
    <p class="sub">Cho ai muốn cày thêm: bán thêm khách để ôn từ cũ và luyện nói, kiếm thêm ${TH().currency}. Vẫn tính độ thân và từ ôn đúng vì là học. Vé quay vẫn tối đa ${TK_CAP}/ngày.</p>
    ${open ? '' : `<div class="card" style="text-align:center">🔒 <b>Xong bài chính hôm nay là chợ đêm mở.</b></div>`}
    <div class="stat-grid g4"><div class="stat"><b>${c.d.np}</b><span>Ca ôn đạt hôm nay</span></div><div class="stat"><b>${c.d.nr}/2</b><span>Lô hàng mới hôm nay</span></div><div class="stat"><b>${c.night}</b><span>Tổng ca đêm</span></div><div class="stat"><b>${c.week.n}</b><span>Từ ôn đúng tuần này</span></div></div>
    <button class="btn" id="nrv" ${open && seen.length >= 4 ? '' : 'disabled'}>🏮 Bán ca đêm · ôn 8 từ cũ ▶</button>
    <button class="btn ghost" id="nnew" style="margin-top:10px" ${open && canNew && left ? '' : 'disabled'}>📦 Lô hàng mới · 6 từ ${!left ? '(đã học hết từ)' : c.d.nr >= 2 ? '(hôm nay đủ 2 lô, mai nhập tiếp)' : !canNew ? '(ôn đạt 1 ca cũ trước)' : ''}</button>
    <div class="card" style="margin-top:14px"><div class="q-kicker">Thưởng riêng ca đêm</div>
      <div class="row" style="margin:6px 0">${ICO('sNight','ico')}<div class="grow"><b>Huy hiệu "Ca đêm"</b><div class="small">Bán xong 1 ca đêm</div></div>${c.badges.includes('night') ? '<b class=\"small\">Đã có</b>' : '<span class=\"small\">Chưa có</span>'}</div>
      <div class="row" style="margin:6px 0">${ICO('sLamp','ico')}<div class="grow"><b>Đèn ca đêm (bày sạp)</b><div class="small">${Math.min(5, c.night)}/5 ca</div></div>${c.inv.sLamp ? '<b class=\"small\">Đã có</b>' : '<span class=\"small\">Chưa có</span>'}</div>
      <div class="small">Ca ôn đạt = đúng từ 80%. Học quá 60 phút/ngày A Long sẽ nhắc nghỉ, không khoá.</div></div>
  </div>` + nav();
  bindGo();
  const r = rng(Date.now());
  $('#nrv').onclick = () => {
    const due = srsDue(C.id).filter((id) => C._w[id]);
    const ids = [...new Set([...due, ...shuffle(seen, r)])].slice(0, 8);
    const kinds = ['q-mean', 'q-listen', 'q-rev', ...(tones() ? ['q-tone'] : [])];
    const steps = ids.map((id, k) => quizFor(C._w[id], kinds[k % kinds.length], r));
    pick(ids, 2, r).forEach((id) => steps.push({ kind: 'speak', w: id }));
    startLesson(shuffle(steps, r), { title: 'Ca đêm', night: 'review', review: true, backTo: 'night' });
  };
  $('#nnew').onclick = () => {
    const ids = PLAN.flatMap((p) => p.words).filter((id) => !srsSeen(C.id, id)).slice(0, 6);
    const steps = [];
    ids.forEach((id) => steps.push({ kind: 'learn', w: id }));
    const qs = []; ids.forEach((id) => { const w = C._w[id]; qs.push(quizFor(w, 'q-mean', r), quizFor(w, 'q-listen', r)); });
    pick(ids, 2, r).forEach((id) => qs.push({ kind: 'speak', w: id }));
    startLesson([...steps, ...shuffle(qs, r)], { title: 'Lô hàng mới', night: 'new', backTo: 'night' });
  };
}

// A71: MỘT luật vé cho mọi nguồn: trần {TK_CAP} vé/ngày, vé dư đổi 40 tệ/vé (không mất thưởng). Trả về dòng chữ để hiện.
function giveTk(n, src, why) { const got = grantTk(n, src), out = []; if (got) out.push('+' + got + ' vé quay: ' + why); if (got < n) { const b = (n - got) * 40; addCoins(C.id, b); out.push('+' + b + TH().currency + ': ' + why + ' (đủ ' + TK_CAP + ' vé hôm nay, đổi ra tệ)'); } return out; }
// --- sau mỗi phiên học: vé, chuỗi, ca đêm. Trả về các dòng thưởng để hiện ở màn kết quả.
function cayAfter(o, acc) {
  const c = cay(), out = [];
  if (o.day && !c.d.lessonTk) { c.d.lessonTk = 1; out.push(...giveTk(1, 'lesson', 'học xong bài ngày')); }
  out.push(...streakRewards()); // chuỗi có thể tròn 7 nhờ ôn tập/ca đêm, không chỉ bài ngày
  if (o.night) {
    c.night++;
    if (o.night === 'review' && acc >= 0.8) c.d.np++;
    if (o.night === 'new') c.d.nr++;
    if (!c.badges.includes('night')) { c.badges.push('night'); out.push('🌙 Huy hiệu "Ca đêm"'); }
    if (c.night >= 5 && !c.inv.sLamp) { giveItem('sLamp'); out.push('🔦 Đèn ca đêm cho sạp'); }
    if (o.night === 'review' && acc < 0.8) out.push('Ca này chưa đạt 80%, ôn lại 1 ca nữa để mở lô hàng mới');
  }
  save(); return out;
}
function readHook() {
  const c = cay(); c.readOk++; c.d.read++;
  if (c.d.read === 5) toast(giveTk(1, 'đọc 5 câu', 'đọc đạt 5 câu hôm nay').join(' · '), 2400);
  save();
}
// --- thời gian học + nhắc nghỉ (không khoá)
const setHint = (t) => { const h = $('#hint'); if (h) h.textContent = t; }; // A79: mic trả kết quả sau khi đã thoát bài thì bỏ qua
function addStudyTime() { if (L && L.tc) { cay().d.sec += (Date.now() - L.tc) / 1000; L.tc = Date.now(); save(); } }
function restCheck() {
  const c = cay(); if (c.d.rest || !L || L.opt.exam) return;
  if (c.d.sec + (Date.now() - L.tc) / 1000 < 3600) return;
  c.d.rest = true; save();
  modal(`<div class="m-kick">Nghỉ chút đã</div>${alBubble('休息一下吧！', 'xiū xi yí xià ba!', 'Hôm nay em học hơn 60 phút rồi đấy. Đứng dậy uống nước, nghỉ mắt 5 phút rồi học tiếp nhé. Muốn học tiếp ngay cũng được.')}`, [{ t: 'Học tiếp', cls: 'ghost' }, { t: 'Nghỉ chút, lưu bài', cls: 'jade', fn: () => $('#quit')?.click() }]);
  bindAl();
}

// --- 5 phút đầu cùng A Long (không có trang chữ hướng dẫn)
function startTutorial() {
  const W = (t) => C.words.find((w) => w.text === t);
  const ds = W('多少'), qian = W('钱'), yf = W('衣服'), py = W('便宜'), nh = W('你好');
  const dsq = { id: 't-dsq', unit: ds.unit, text: '多少钱', roman: [...ds.roman, ...qian.roman], tones: [...ds.tones, ...qian.tones], mean: 'bao nhiêu tiền', emoji: '💴', ex: { text: '这件衣服多少钱？', roman: 'zhè jiàn yī fu duō shao qián?', mean: 'Chiếc áo này bao nhiêu tiền?' } };
  C._w[dsq.id] = dsq;
  const r = rng(42);
  const steps = [
    { kind: 'al', zh: '你好！我是阿龙帅。', py: 'nǐ hǎo! wǒ shì Ā Lóng Shuài.', vi: 'Chào em! Anh là A Long, chủ sạp sỉ ở chợ quần áo Quảng Châu. Em sang buôn hàng à? Nói câu đầu tiên với anh đi: 你好 (chào).' },
    { kind: 'speak', w: nh.id },
    { kind: 'al', zh: '我们去看衣服吧。', py: 'wǒ men qù kàn yī fu ba.', vi: 'Đi đánh lô hàng đầu nào! Anh dạy 3 từ, rồi anh nói, em chạm đúng món. Sai anh chỉ lại, không trừ gì.' },
    { kind: 'learn', w: yf.id }, { kind: 'learn', w: dsq.id }, { kind: 'learn', w: py.id },
    ...shuffle([yf, dsq, py], r).map((w) => ({ ...quizFor(w, 'q-listen', r), pool: [yf.id, dsq.id, py.id, nh.id] })),
    { kind: 'al', zh: '太贵了！便宜一点吧。', py: 'tài guì le! pián yi yì diǎn ba.', vi: 'Giỏi! Giờ mặc cả câu đầu tiên. Đọc to theo anh: 便宜一点吧 (bớt chút đi mà). Chưa chuẩn vẫn đi tiếp được.' },
    { kind: 'speak-s', text: '便宜一点吧！', roman: 'pián yi yì diǎn ba!', mean: 'Bớt chút đi mà!' },
  ];
  startLesson(steps, { title: '5 phút đầu', tut: true, srs: false, backTo: 'map' });
}
function stAl(s) {
  lessonShell(`<div class="al-step"><img src="${TH().buddy.full || TH().buddy.img}" alt="">${alBubble(s.zh, s.py, esc(s.vi))}</div>`);
  say(s.zh); bindAl(app);
  showNext('Tiếp ▶');
  const lf = $('#lf'); lf.className = 'l-foot';
}

// --- dock bên phải trang chủ
function dockHTML() {
  const c = cay(), lock = (id) => !opened(id);
  const b = (go, e, t, badge, locked, need, z = '') => `<button class="dk ${locked ? 'lk' : ''}" ${locked ? `data-lk="${need}"` : `data-go="${go}"`}><span>${locked ? '🔒' : e}</span><small>${t}${z ? `<em class="zh">${z}</em>` : ''}</small>${badge ? `<i>${badge}</i>` : ''}</button>`;
  dailyRoll();
  return `<div class="dock">
    ${b('gift', '🎁', 'Quà', giftBadge() ? '!' : '', false, 0, '礼物')}
    ${b('ward', '👗', 'Tủ đồ', '', lock('ward'), 2, '衣柜')}
    ${b('spin', '🎡', 'Quay', lock('spin') ? '' : c.tk || '', lock('spin'), 3, '抽奖')}
    ${b('night', '🌙', 'Chợ đêm', '', false, 0, '夜市')}
  </div>`;
}
function bindDock() { app.querySelectorAll('[data-lk]').forEach((x) => (x.onclick = () => toast(`Mở vào ngày học thứ ${x.dataset.lk}. Mỗi ngày học xong mở thêm 1 món.`))); }

// --- hồ sơ: ảnh khoe bạn (mời bạn, thăm sạp, thi đua cần máy chủ: làm sau)
function assets() { const cs = courseState(C.id); return cs.coins + TH().builds.filter((b) => cs.owned.includes(b.id)).reduce((a, b) => a + b.cost, 0); }
async function shareCard() {
  const c = cay(), cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#3a1a6e'); g.addColorStop(0.55, '#7a2a6e'); g.addColorStop(1, '#1a0f36'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  const rr = (X, Y, W, H, R, fill) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.fillStyle = fill; x.fill(); };
  if (c.inv.sFrame) { x.strokeStyle = '#ffd166'; x.lineWidth = 18; x.strokeRect(24, 24, 1032, 1302); }
  x.textAlign = 'center'; x.fillStyle = '#fff';
  try { const im = new Image(); im.src = await composeMe(S.me || DEFAULT_ME, worn()); await im.decode(); const s = im.width * 0.5; x.drawImage(im, (im.width - s) / 2, 0, s, s, 390, 20, 300, 300); } catch {}
  x.font = '900 76px system-ui, sans-serif'; x.fillText(S.name && S.name !== 'Bạn' ? 'Bà chủ ' + S.name : 'Bà chủ sạp', 540, 380);
  x.font = '700 40px system-ui, sans-serif'; x.fillStyle = '#ffd166'; x.fillText(`${C.title} · ${shopRank()}`, 540, 445);
  const st = [[assets().toLocaleString('vi-VN') + ' ' + TH().currency, 'Tài sản'], [seenIds().length + ' từ', 'Đã học'], [streakNow() + ' ngày', 'Chuỗi học'], [owned() + '/' + ALL_ITEMS.length, 'Tủ đồ']];
  st.forEach(([v, k], i) => { const X = 90 + (i % 2) * 460, Y = 510 + Math.floor(i / 2) * 230; rr(X, Y, 440, 200, 36, 'rgba(255,255,255,.12)'); x.fillStyle = '#fff'; x.font = '900 64px system-ui, sans-serif'; x.fillText(v, X + 220, Y + 100); x.fillStyle = '#d9cff5'; x.font = '600 34px system-ui, sans-serif'; x.fillText(k, X + 220, Y + 160); });
  rr(90, 990, 900, 120, 60, 'rgba(255,209,102,.18)'); x.fillStyle = '#ffd166'; x.font = '800 38px system-ui, sans-serif'; x.fillText(`💛 ${BOND[bondLv() - 1].n} của A Long · ${c.readOk} câu đọc đạt`, 600, 1065);
  if (TH().buddy.img) { try { const im = new Image(); im.src = TH().buddy.img; await im.decode(); x.save(); x.beginPath(); x.arc(150, 1050, 74, 0, Math.PI * 2); x.closePath(); x.clip(); x.drawImage(im, 76, 976, 148, 148); x.restore(); x.strokeStyle = '#ffd166'; x.lineWidth = 6; x.beginPath(); x.arc(150, 1050, 74, 0, Math.PI * 2); x.stroke(); } catch {} }
  const dd = c.eq.d.filter((i) => IT[i]).slice(0, 6); for (let k = 0; k < dd.length; k++) { try { const im = new Image(); im.src = `img/do/${dd[k]}.webp`; await im.decode(); x.drawImage(im, 540 - dd.length * 60 + k * 120, 1140, 110, 110); } catch {} }
  x.fillStyle = '#b8aee0'; x.font = '600 30px system-ui, sans-serif'; x.fillText('Học tiếng Trung đi buôn Quảng Châu', 540, 1310);
  const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
  const file = new File([blob], 'ho-so-sap.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Sạp của tôi' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ho-so-sap.png'; a.click();
  toast('Đã lưu ảnh hồ sơ vào máy, mở Zalo gửi ảnh nhé');
}

// ---------- PWA ----------
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

autoIcons(document.body);
boot().catch((e) => { app.innerHTML = `<div class="screen solid"><div class="h1">Lỗi tải dữ liệu</div><p class="sub">${esc(e.message)}</p><button class="btn" onclick="location.reload()">Tải lại</button></div>`; });

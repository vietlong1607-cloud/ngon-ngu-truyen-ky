// Ngôn Ngữ Truyền Kỳ — khung app dùng chung cho mọi ngôn ngữ. Nội dung nằm hết trong data/*.json
import { S, save, resetAll, today, dayDiff, levelOf, rankOf, QUESTS, dailyRoll, questsDone, addXp, streakNow,
  courseState, setMode, buildSchedule, currentDay, srsGrade, srsDue, srsWeak, srsSeen, mastery, addCoins } from './store.js';
import { speak, hasTTS, hasASR, listen, stopListen, scoreSpeech, preloadPinyin, recordPitch, classifyTone, sylParts } from './speech.js';

const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let INDEX = null, C = null, PLAN = null, view = 'map', world3d = null, lessonOn = false;

// ---------- tiện ích ----------
function rng(seed) { let a = seed >>> 0; return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, r = Math.random) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pick = (arr, n, r = Math.random) => shuffle(arr, r).slice(0, n);
function toast(msg, ms = 2200) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms); }
const tones = () => !!C?.script?.tones;
function pyHTML(roman) {
  const arr = Array.isArray(roman) ? roman : String(roman).split(' ');
  if (!tones()) return `<span class="py">${esc(arr.join(' '))}</span>`;
  return `<span class="py">${arr.map((s) => `<span class="t${sylParts(s).tone}">${esc(s)}</span>`).join(tones() ? '' : ' ')}</span>`;
}
function pyLine(str) {
  if (!tones()) return esc(str);
  return String(str).split(' ').map((s) => { const t = sylParts(s).tone; return `<span class="t${t}">${esc(s)}</span>`; }).join(' ');
}
const say = (text, slow) => speak(text, C.speech.tts, slow ? 0.5 : S.settings.rate);

// âm thanh hiệu ứng
let actx = null;
function sfx(kind) {
  if (!S.settings.sfx) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { ok: [660, 990], bad: [220, 160], up: [523, 659, 784, 1047], tap: [880] }[kind] || [440];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      const t0 = actx.currentTime + i * 0.09;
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
const themeIcon = () => (TH().kind === 'factory' ? '🏭' : '🍵');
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
  const res = await fetch('data/' + meta.file);
  C = await res.json();
  C._w = Object.fromEntries(C.words.map((w) => [w.id, w]));
  C._u = Object.fromEntries(C.units.map((u) => [u.id, u]));
  C._g = Object.fromEntries(C.grammar.map((g) => [g.id, g]));
  const cs = courseState(C.id);
  // Dữ liệu cấp học đổi bản (vd HSK 2.0 → HSK 3.0): mã từ đã khác, nên làm lại lịch + độ thuộc, giữ tiền, đồ, truyện
  if ((cs.dataVer || 1) !== (C.dataVer || 1)) {
    if (cs.mode) { cs.mode = null; cs.days = {}; cs.prog = {}; cs.exam = { best: 0, tries: 0 }; cs.upgraded = true; }
    cs.dataVer = C.dataVer || 1; save();
  }
  PLAN = cs.mode ? buildSchedule(C, cs.mode) : null;
  document.body.dataset.theme = C.theme.kind;
  if (tones()) preloadPinyin();
}

async function boot() {
  INDEX = await (await fetch('data/index.json')).json();
  dailyRoll();
  if (!S.active) { renderOnboard(); return; }
  await loadCourse(S.active);
  if (!courseState(C.id).mode) { renderModes(true); return; }
  go('map');
}

// ---------- HUD + điều hướng ----------
function hud() {
  const L = levelOf(S.xp);
  const pct = L.into / L.need, R = 16, circ = 2 * Math.PI * R;
  return `<div class="hud">
    <button class="chip world" data-go="worlds"><span class="ico">${themeIcon()}</span><span>${esc(C.title)}</span></button>
    <div class="chip" title="Chuỗi ngày"><span class="ico">🔥</span>${streakNow()}</div>
    <button class="chip" id="coinchip" data-go="shop" title="Tiền của ${esc(TH().name)}"><span class="ico">💰</span><b>${coins()}</b></button>
    <button class="lvl" data-go="profile" title="Cấp"><svg viewBox="0 0 38 38"><circle cx="19" cy="19" r="${R}" fill="#1d1452" stroke="rgba(255,255,255,.12)" stroke-width="4"/><circle cx="19" cy="19" r="${R}" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - pct)}"/></svg><b>${L.level}</b></button>
  </div>`;
}
function modeName() { const m = C.modes.find((x) => x.days === courseState(C.id).mode); return m ? `${m.name} ${m.days} ngày` : ''; }
function nav() {
  const due = srsDue(C.id).length;
  const unread = Math.max(0, storyOpen() - courseState(C.id).story.read);
  const items = [['map', themeIcon(), TH().kind === 'factory' ? 'Xưởng' : 'Tiệm'], ['review', '🔁', 'Ôn tập'], ['chat', '💬', 'Tin nhắn'], ['gym', '🎙️', 'Luyện âm'], ['profile', '👤', 'Hồ sơ']];
  const badge = (k) => (k === 'review' && due ? `<span class="dot">${due > 99 ? '99+' : due}</span>` : k === 'chat' && unread ? `<span class="dot">${unread}</span>` : '');
  return `<div class="nav">${items.map(([k, i, t]) => `<button data-go="${k}" class="${view === k || (k === 'map' && ['shop', 'days'].includes(view)) ? 'on' : ''}"><span class="i">${i}</span>${t}${badge(k)}</button>`).join('')}</div>`;
}
function bindGo(root = app) { root.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { sfx('tap'); go(b.dataset.go); })); }

function go(v) {
  view = v; lessonOn = false;
  const map = v === 'map';
  if (world3d) world3d.show(map);
  ({ map: renderMap, review: renderReview, gym: renderGym, profile: renderProfile, worlds: renderWorlds, chat: renderChat, shop: renderShop, days: renderDays, modes: () => renderModes(false) }[v] || renderMap)();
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
  let sel = cs.mode || C.modes[0].days;
  const draw = () => {
    app.innerHTML = `<div class="screen solid" style="padding-top:calc(24px + var(--safe-t))">
      ${first ? '' : '<button class="btn ghost sm" data-go="profile">‹ Quay lại</button>'}
      <div class="h1" style="margin-top:12px">Chọn độ khó phó bản</div>
      ${cs.upgraded ? `<div class="card" style="border-color:var(--gold)"><b style="color:var(--gold)">📢 Bài học đã lên chuẩn mới</b><div class="small">${esc(C.title)} giờ theo ${esc(C.source)}. Tiền, đồ trong tiệm và truyện vẫn giữ; lịch ngày làm lại từ đầu.</div></div>` : ''}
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
      await ensureWorld(); go('map');
    };
  };
  draw();
}

// ---------- Trang chủ: tiệm trà / xưởng ----------
async function ensureWorld() {
  if (world3d !== null) return;
  try {
    const m = await import('./town3d.js');
    const ok = m.initTown($('#world'), () => { if (view === 'map' && !lessonOn) { sfx('tap'); go('shop'); } });
    world3d = ok ? m : false;
  } catch (e) { console.warn('3D lỗi, dùng trang phẳng', e); world3d = false; }
}
function dayState(p) {
  const cs = courseState(C.id);
  const cur = currentDay(C.id, PLAN);
  return cs.days[p.day]?.done ? 'done' : p.day === cur ? 'cur' : 'lock';
}
function townRefresh() {
  if (!world3d) return;
  const cs = courseState(C.id);
  world3d.setTown({ kind: TH().kind, owned: cs.owned, patrons: 2 + Math.floor(cs.owned.length / 2) + Math.min(2, Object.keys(cs.days).length) });
}
function buddyLine() {
  const cs = courseState(C.id), b = TH().buddy, shop = TH().kind === 'shop';
  const cheapest = TH().builds.filter((x) => !cs.owned.includes(x.id)).sort((a, c) => a.cost - c.cost)[0];
  const unread = storyOpen() - cs.story.read;
  const due = srsDue(C.id).length;
  if (unread > 0) return `Có tin nhắn mới từ ${esc(Object.values(C.chars).find((c) => c.zh)?.name || 'bạn')}! Vào 💬 đọc nhé.`;
  if (cheapest && cs.coins >= cheapest.cost) return `Đủ tiền mua ${cheapest.emoji} ${esc(cheapest.name)} rồi! Chạm vào ${shop ? 'tiệm' : 'xưởng'} để nâng cấp.`;
  if (due >= 10) return `Có ${due} từ sắp quên. Ôn 5 phút để khỏi quên nhé!`;
  if (cheapest) return `Còn ${cheapest.cost - cs.coins}${TH().currency} nữa là mua được ${cheapest.emoji} ${esc(cheapest.name)}.`;
  return shop ? 'Tiệm mình đẹp nhất ngõ rồi! Giữ chuỗi ngày nhé.' : 'Xưởng chạy hết công suất rồi! Giữ chuỗi ngày nhé.';
}

async function renderMap() {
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
  const shop = TH().kind === 'shop';
  const nCust = Math.max(5, Math.min(8, Math.round(p.words.length / 3) + 3));
  app.innerHTML = hud() + `
    ${world3d ? '' : `<div class="flat-town">${themeIcon()}<div>${esc(TH().name)}</div></div>`}
    <div class="town-name"><b>${esc(TH().name)}</b><span>${esc(shopRank())} · ${esc(C.world)}</span></div>
    <div class="map-ui">
      <div class="buddy"><span class="b-face">${TH().buddy.emoji}</span><div class="b-say"><b>${esc(TH().buddy.name)}</b>${buddyLine()}</div></div>
      <div class="quest-card">
        <div class="quest-top"><span class="badge">${p.exam ? 'TRÙM CUỐI' : 'NGÀY ' + p.day + '/' + PLAN.length}</span><span class="pace">Ngày thứ ${cal} · ${pace}</span></div>
        <div class="strip">${PLAN.map((x) => `<i class="${dayState(x)} ${x.exam ? 'boss' : ''}"></i>`).join('')}</div>
        <div class="quest-title">${allDone ? '🏆 Đã phá đảo ' + esc(C.title) + '!' : p.exam ? esc(C.exam.title) : (shop ? 'Hôm nay: ' : 'Ca hôm nay: ') + esc(p.title)}</div>
        <div class="quest-meta">
          ${p.exam ? `<span class="pill boss">👹 ${C.exam.sections.reduce((a, s) => a + s.count, 0)} câu · ${C.exam.minutes} phút</span><span class="pill">Đạt từ ${C.exam.pass}/${C.exam.total}</span>`
            : `<span class="pill">${shop ? '🧑‍🤝‍🧑 ' + nCust + ' khách' : '📦 ' + nCust + ' lô hàng'}</span><span class="pill">📜 ${p.words.length} từ mới</span>${p.grammar.length ? `<span class="pill">🧩 ${p.grammar.length} ngữ pháp</span>` : ''}${p.bosses.length ? `<span class="pill boss">👹 Khách khó tính</span>` : ''}`}
          <span class="pill">🎯 ${qd}/${QUESTS.length}</span>
        </div>
        <button class="btn ${p.exam ? 'red' : ''}" id="play">${allDone ? 'Thi lại 👹' : cs.prog[p.day] ? 'Làm tiếp ▶' : p.exam ? 'Vào thi 👹' : esc(TH().playLabel) + ' ▶'}</button>
        <div class="row2"><button class="btn ghost sm" data-go="shop">🛠️ Nâng cấp</button><button class="btn ghost sm" data-go="days">📅 Lịch ${PLAN.length} ngày</button></div>
      </div>
    </div>` + nav();
  bindGo();
  $('#play').onclick = () => { sfx('tap'); openDay(p.day); };
}

// ---------- Lịch các ngày ----------
function renderDays() {
  if (world3d) world3d.show(false);
  const cs = courseState(C.id), cur = currentDay(C.id, PLAN);
  app.innerHTML = hud() + `<div class="screen solid"><div class="h1">📅 Lịch ${PLAN.length} ngày · ${esc(modeName())}</div><p class="sub">Ngày đã qua chơi lại được để kiếm thêm tiền. Ngày cuối là bài thi.</p>
    ${PLAN.map((p) => `<button class="world-item ${dayState(p) === 'lock' ? 'lock' : ''} ${p.day === cur ? 'on' : ''}" data-day="${p.day}" style="width:100%;text-align:left"><div class="num">${p.exam ? '👹' : p.day}</div><div class="grow"><b>${p.exam ? esc(C.exam.title) : esc(p.title)}</b><div class="small">${p.exam ? '40 câu · ' + C.exam.minutes + ' phút' : p.words.length + ' từ' + (p.grammar.length ? ' · ' + p.grammar.length + ' ngữ pháp' : '')}</div></div>${cs.days[p.day]?.done ? '⭐'.repeat(cs.days[p.day].stars) : dayState(p) === 'lock' ? '🔒' : '▶'}</button>`).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => openDay(+b.dataset.day)));
}

// ---------- Nâng cấp tiệm / xưởng ----------
function renderShop() {
  if (world3d) world3d.show(false);
  const cs = courseState(C.id), shop = TH().kind === 'shop';
  app.innerHTML = hud() + `<div class="screen solid">
    <div class="h1">🛠️ Nâng cấp ${shop ? 'tiệm' : 'xưởng'}</div>
    <p class="sub">Học đúng là có tiền: mỗi câu đúng +5${TH().currency}, ${shop ? 'khách vui' : 'lô hàng đạt'} +10${TH().currency}, xong một ngày +50${TH().currency}, trả lời tin nhắn đúng +20${TH().currency}. Đồ mua xong hiện ngay trên ${shop ? 'tiệm' : 'xưởng'} 3D.</p>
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
    <div class="h1">💬 Tin nhắn</div>
    <p class="sub">${who.map((c) => `${c.emoji} ${esc(c.name)} (${esc(c.role)})`).join(' · ')}. Chọn câu trả lời đúng ngữ pháp để câu chuyện đi tiếp. Học thêm ngày mới thì mở chương mới.</p>
    ${C.story.map((ch, i) => { const lock = i >= open, done = i < cs.story.read; return `<button class="world-item ${lock ? 'lock' : ''}" data-ch="${i}" style="width:100%;text-align:left" ${lock ? 'disabled' : ''}><div class="num">${lock ? '🔒' : done ? '✓' : '💬'}</div><div class="grow"><b>${esc(ch.title)}</b><div class="small">${lock ? 'Mở khi học tới ngày ' + (Math.floor((i * (PLAN.length - 1)) / C.story.length) + 1) : done ? 'Đã đọc · đọc lại để luyện' : 'Tin nhắn mới!'}</div></div>${!lock && !done ? '<span class="pill boss">Mới</span>' : ''}</button>`; }).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-ch]').forEach((b) => (b.onclick = () => openChapter(+b.dataset.ch)));
}
function openChapter(idx) {
  const ch = C.story[idx], cs = courseState(C.id);
  let i = 0, earned = 0;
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
  lessonOn = true; if (world3d) world3d.show(false);
  L = { served: 0, coins: 0, steps, i: Math.min(opt.resume || 0, steps.length - 1), combo: 0, maxCombo: 0, ok: 0, total: 0, xp: 0, opt, wrongQ: [], noSpeak: false, bossHp: {}, t0: Date.now() };
  renderStep();
}
function lessonShell(body, foot = '') {
  const pct = (L.i / L.steps.length) * 100;
  app.innerHTML = `<div class="lesson">
    <div class="l-top"><button class="x" id="quit">✕</button><div class="bar gold"><i style="width:${pct}%"></i></div><div class="combo" id="combo">${L.combo >= 3 ? '🔥' + L.combo : ''}</div></div>
    ${L.opt.exam ? '' : `<div class="patron"><span class="p-face" id="pface">${patronFace()}</span><span class="p-txt">${esc(TH().patronWord)} ${L.served + 1}</span><span class="p-coin">💰 ${L.coins || 0}${TH().currency}</span></div>`}
    <div class="l-body" id="lb">${body}</div>
    <div class="l-foot" id="lf"><div class="fb" id="fb"></div>${foot}</div></div>`;
  $('#quit').onclick = () => {
    stopListen(); speechSynthesis?.cancel?.();
    if (L.opt.day && !L.opt.exam) { courseState(C.id).prog[L.opt.day] = L.i; save(); toast('Đã lưu chỗ đang học, lúc khác chơi tiếp.'); }
    L = null; go(view === 'map' ? 'map' : view);
  };
}
function patronFace() { const p = TH().patrons; return p[(L.served + (L.opt.day || 0)) % p.length]; }
function serveCustomer() {
  L.served++; earn(10);
  const shop = TH().kind === 'shop';
  toast(shop ? `😊 Khách vui, trả thêm 10${TH().currency}!` : `✅ Lô hàng đạt, thưởng 10${TH().currency}!`, 1400);
  const f = $('#pface'); if (f) { f.textContent = shop ? '😊' : '✅'; f.classList.add('pop'); }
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
    sfx('ok'); lf.className = 'l-foot ok';
    fb.innerHTML = ['Chuẩn luôn!', 'Xuất sắc!', 'Quá đỉnh!', 'Đúng rồi!'][L.total % 4] + (mult() > 1 ? ` <span style="color:var(--gold)">x${mult()} combo</span>` : '') + (explain ? `<small>${explain}</small>` : '');
    const c = $('#combo'); c.textContent = L.combo >= 3 ? '🔥' + L.combo : ''; c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 200);
    if ([10, 20, 30].includes(L.combo)) { confetti(40); toast('🔥 COMBO ' + L.combo + '! XP x' + mult()); }
  } else {
    L.combo = 0; sfx('bad'); lf.className = 'l-foot bad';
    fb.innerHTML = 'Chưa đúng' + (explain ? `<small>${explain}</small>` : '');
    if (step && !L.opt.exam && !step.boss && !step._retry) L.steps.push({ ...step, _retry: true });
    navigator.vibrate?.(80);
  }
  if (step?.w && L.opt.srs !== false) srsGrade(C.id, step.w, ok);
  if (L.opt.review && ok !== undefined) { dailyRoll(); S.daily.review++; }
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
function next() { L.i++; if (L.i >= L.steps.length) return finishLesson(); renderStep(); }

function renderStep() {
  const s = L.steps[L.i];
  if ((s.kind === 'speak' || s.kind === 'speak-s') && L.noSpeak) return next();
  ({ tones: stTones, 'tone-q': stToneQ, learn: stLearn, 'q-mean': stMCQ, 'q-listen': stMCQ, 'q-rev': stMCQ, 'q-tone': stMCQ, speak: stSpeak, 'speak-s': stSpeak,
    'g-learn': stGLearn, 'g-order': stOrder, 'g-fill': stFill, 'boss-intro': stBossIntro, x: stExamQ })[s.kind](s);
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
    <button class="sound big" id="snd">🔊</button><div style="text-align:center" class="small">Chạm để nghe lại · <button id="slow" style="color:var(--gold);font-weight:800">🐢 nghe chậm</button></div>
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
    <div style="display:flex;justify-content:center;gap:14px"><button class="sound" id="snd">🔊</button><button class="sound slow" id="slow">🐢</button></div>
    ${w.ex ? `<div class="ex"><button class="sound sm" id="exs">🔊</button><div><div class="han">${esc(w.ex.text)}</div><div class="py">${pyLine(w.ex.roman)}</div><div class="vi">${esc(w.ex.mean)}</div></div></div>` : ''}`);
  say(w.text);
  $('#snd').onclick = () => say(w.text); $('#slow').onclick = () => say(w.text, true);
  if (w.ex) $('#exs').onclick = () => say(w.ex.text);
  if (isNew) { srsGrade(C.id, w.id, true); save(); }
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
    prompt = `<button class="sound big" id="snd">🔊</button><div style="text-align:center"><button id="slow" class="small" style="color:var(--gold);font-weight:800">🐢 nghe chậm</button></div>`; play = w.text;
    opts = shuffle([w, ...distractors(w, 3, 'text', r)], r).map((x) => ({ v: x.id, html: `<span class="han">${esc(x.text)}</span>` })); ans = w.id; cols = 'g2';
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
    <div style="display:flex;justify-content:center;gap:14px"><button class="sound" id="snd">🔊</button><button class="sound slow" id="slow">🐢</button></div>
    <div id="res"></div>
    <button class="mic" id="mic">🎤</button><div class="small" style="text-align:center" id="hint">${canASR ? 'Chạm micro rồi nói' : single ? 'Chạm micro, đọc âm này (máy đo cao độ)' : 'Máy này chưa hỗ trợ chấm giọng: nghe mẫu và đọc theo 3 lần'}</div>
    <div style="text-align:center;margin-top:10px"><button class="small" id="skip" style="text-decoration:underline">Đang ở chỗ đông, bỏ qua phần nói hôm nay</button></div>`);
  say(w.text);
  $('#snd').onclick = () => say(w.text); $('#slow').onclick = () => say(w.text, true);
  $('#skip').onclick = () => { L.noSpeak = true; next(); };
  let tries = 0;
  const finish = (score, html) => {
    tries++;
    $('#res').innerHTML = ring(score) + html;
    const ok = score >= 70;
    if (ok) { dailyRoll(); S.daily.speak++; }
    const lf = $('#lf'); lf.className = 'l-foot ' + (ok ? 'ok' : 'bad');
    $('#fb').innerHTML = ok ? (score >= 90 ? 'Phát âm chuẩn!' : 'Đạt rồi!') : 'Chưa đạt, nghe mẫu rồi thử lại nhé';
    if (ok) { L.ok++; L.total++; L.combo++; const g = Math.round(15 * mult() * modeXp()); L.xp += g; gainXp(g, $('#mic')); earn(8, $('#mic')); if (L.ok % 4 === 0) serveCustomer(); sfx('ok'); if (s.w) srsGrade(C.id, s.w, true); }
    else sfx('bad');
    save();
    lf.querySelectorAll('.btn').forEach((b) => b.remove());
    if (!ok && tries < 3) { const b = document.createElement('button'); b.className = 'btn ghost'; b.style.marginBottom = '10px'; b.textContent = '🎤 Nói lại'; b.onclick = () => $('#mic').click(); lf.appendChild(b); }
    showNext(ok ? 'Tiếp tục' : 'Bỏ qua câu này');
  };
  $('#mic').onclick = async () => {
    const mic = $('#mic'); if (mic.classList.contains('rec')) return;
    mic.classList.add('rec'); $('#hint').textContent = 'Đang nghe… nói ngay';
    try {
      if (canASR) {
        const alts = await listen(C.speech.asr, s.kind === 'speak-s' ? 7000 : 5000);
        mic.classList.remove('rec'); $('#hint').textContent = 'Chạm micro để nói lại';
        const r = await scoreSpeech(w, alts, C.speech.asr);
        finish(r.score, sylFeedback(r));
      } else if (single) {
        const { track } = await recordPitch(1700);
        mic.classList.remove('rec');
        const c = classifyTone(track); const want = sylParts(w.roman[0]).tone;
        finish(!c.ok ? 0 : c.tone === want ? 90 : 35, `<div class="small" style="text-align:center">${!c.ok ? 'Chưa nghe rõ, nói to và kéo dài hơn' : `Máy nghe ra thanh ${c.tone}, đúng là thanh ${want}`}</div>`);
      } else {
        mic.classList.remove('rec');
        $('#hint').textContent = 'Máy này không chấm được câu dài (cần Chrome có nhận dạng giọng). Đọc to theo mẫu rồi bấm Tiếp tục.'; showNext('Tiếp tục');
      }
    } catch (e) {
      mic.classList.remove('rec');
      const msg = /not-allowed|Permission|denied/i.test(e.message) ? 'Chưa cho phép micro. Bấm biểu tượng ổ khoá trên thanh địa chỉ → cho phép Micro.' : /network/i.test(e.message) ? 'Chấm giọng cần mạng. Kiểm tra wifi/4G rồi thử lại.' : /no-speech|aborted/i.test(e.message) ? 'Chưa nghe thấy gì, nói to hơn nhé.' : 'Không chấm được: ' + e.message;
      $('#hint').textContent = msg;
    }
  };
}
function ring(score) {
  const R = 50, c = 2 * Math.PI * R, col = score >= 90 ? 'var(--jade)' : score >= 70 ? 'var(--gold)' : 'var(--red)';
  return `<div class="score-ring"><svg width="120" height="120"><circle cx="60" cy="60" r="${R}" stroke="rgba(255,255,255,.1)" stroke-width="10" fill="none"/><circle cx="60" cy="60" r="${R}" stroke="${col}" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - score / 100)}" style="transition:stroke-dashoffset .8s"/></svg><b style="color:${col}">${score}</b></div>`;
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
  lessonShell(s.unit === '__exam' ? `<div class="result"><div class="big">👹</div><div class="h1">${esc(u.title)}</div><p class="sub"></p></div>` : `<div class="result"><div class="big">${TH().kind === 'shop' ? '🧐' : '🚨'}</div><div class="h1">${TH().kind === 'shop' ? 'Khách khó tính tới!' : 'Lô hàng gấp!'}</div><p class="sub">${esc(u.icon)} ${esc(u.title)}: ${s.n} câu liền, trả lời đúng để làm ${TH().kind === 'shop' ? 'khách hài lòng' : 'kịp giao hàng'}. Sai một câu là thanh kiên nhẫn hồi lại.</p></div>`);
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
    dailyRoll(); S.daily.lessons++;
    save();
  }
  L.done = true; sfx('up'); confetti(stars * 40);
  if (L.pendingUp) setTimeout(showLevelUp, 900);
  app.innerHTML = `<div class="lesson"><div class="l-body"><div class="result">
    <div class="big">${stars === 3 ? '🏆' : stars === 2 ? '🎖️' : '🎉'}</div>
    <div class="h1">${o.day ? (TH().kind === 'shop' ? 'Đóng cửa ngày ' : 'Hết ca ngày ') + o.day + '!' : esc(o.title) + ' xong!'}</div>
    <div class="stars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? '' : 'off'}">⭐</span>`).join('')}</div>
    <div class="stat-grid"><div class="stat"><b style="color:var(--gold)">+${L.coins || 0}${TH().currency}</b><span>${L.served} ${TH().kind === 'shop' ? 'khách vui' : 'lô đạt'}</span></div><div class="stat"><b style="color:var(--blue)">+${L.xp + bonus}</b><span>XP</span></div><div class="stat"><b style="color:var(--jade)">${Math.round(acc * 100)}%</b><span>Chính xác</span></div><div class="stat"><b style="color:#ff9a5a">🔥${L.maxCombo}</b><span>Combo</span></div></div>
    <p class="sub">⏱ ${mins} phút${o.day && bonus ? ' · thưởng xong ngày +100 XP, +50' + TH().currency : ''}</p>
    <div class="buddy" style="text-align:left"><span class="b-face">${TH().buddy.emoji}</span><div class="b-say"><b>${esc(TH().buddy.name)}</b>${stars === 3 ? 'Giỏi quá! Hôm nay ai cũng khen.' : stars === 2 ? 'Tốt lắm! Mai cố thêm chút nữa nhé.' : 'Không sao, vào Ôn tập luyện lại mấy từ hay sai nhé.'}</div></div>
  </div></div><div class="l-foot"><button class="btn jade" id="back">${o.backTo ? 'Xong' : TH().kind === 'shop' ? 'Về tiệm' : 'Về xưởng'}</button></div></div>`;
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
  L.exam = { score: 0, sec: {} };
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
  cs.exam.tries++; cs.exam.best = Math.max(cs.exam.best, sc);
  if (pass && L.opt.examDay) { cs.days[L.opt.examDay] = { done: true, stars: sc >= 180 ? 3 : sc >= 150 ? 2 : 1, date: today() }; gainXp(300); }
  L.done = true; if (L.pendingUp) setTimeout(showLevelUp, 1200);
  save(); sfx(pass ? 'up' : 'bad'); if (pass) confetti(160);
  const listen = Object.entries(L.exam.sec).filter(([k]) => k.startsWith('Nghe')).reduce((a, [, v]) => a + v[0], 0) * 5;
  const read = Object.entries(L.exam.sec).filter(([k]) => k.startsWith('Đọc')).reduce((a, [, v]) => a + v[0], 0) * 5;
  app.innerHTML = `<div class="lesson"><div class="l-body"><div class="result">
    <div class="big">${pass ? '🏯' : '💀'}</div>
    <div class="h1">${pass ? 'HẠ GỤC TRÙM!' : 'Trùm còn sống…'}</div>
    <div style="font-size:64px;font-weight:900;color:${pass ? 'var(--jade)' : 'var(--red)'}">${sc}<span style="font-size:24px;color:var(--mute)">/${C.exam.total}</span></div>
    <p class="sub">Nghe ${listen}/100 · Đọc ${read}/100 · Cần ${C.exam.pass} để đạt. Kỷ lục: ${cs.exam.best}</p>
    <div class="card" style="text-align:left">${Object.entries(L.exam.sec).map(([k, v]) => `<div class="row" style="margin:6px 0"><div class="grow small" style="color:var(--ink)">${esc(k)}</div><b>${v[0]}/${v[1]}</b></div>`).join('')}</div>
    <p class="sub">${pass ? (allCourses().find((c) => c.id === C.id.replace(/\d+$/, (n) => +n + 1))?.soon ? 'Thế giới tiếp theo đang được xây, sắp mở!' : '') : 'Vào Ôn tập để luyện các từ hay sai, rồi khiêu chiến lại.'}</p>
  </div></div><div class="l-foot"><button class="btn jade" id="back">Xong</button></div></div>`;
  $('#back').onclick = () => { L = null; go('map'); };
}

// ---------- Ôn tập ----------
function renderReview() {
  const due = srsDue(C.id), seen = Object.keys(S.srs).filter((k) => k.startsWith(C.id + ':')).length;
  dailyRoll();
  app.innerHTML = hud() + `<div class="screen">
    <div class="h1">🔁 Ôn tập</div><p class="sub">Máy tự nhắc đúng lúc bạn sắp quên (ôn cách quãng). Trả lời đúng: thẻ lên hộp, lâu sau mới hỏi lại. Sai: quay về hộp 1.</p>
    <div class="card"><div class="row"><div class="grow"><div style="font-size:40px;font-weight:900;color:var(--gold)">${due.length}</div><div class="small">thẻ đến hạn ôn</div></div><div style="text-align:right"><div style="font-size:24px;font-weight:900">${seen}/${C.words.length}</div><div class="small">từ đã gặp</div></div></div>
    <button class="btn" id="rv" style="margin-top:14px" ${due.length || seen ? '' : 'disabled'}>${due.length ? 'Ôn ' + Math.min(20, due.length) + ' thẻ ▶' : 'Luyện từ hay sai ▶'}</button></div>
    <div class="card"><div class="q-kicker">Hộp nhớ</div>${[1, 2, 3, 4, 5, 6].map((b) => { const n = Object.entries(S.srs).filter(([k, v]) => k.startsWith(C.id + ':') && v.b === b).length; return `<div class="row" style="margin:8px 0"><div style="width:70px" class="small">Hộp ${b}</div><div class="bar grow"><i style="width:${seen ? (n / seen) * 100 : 0}%"></i></div><b style="width:30px;text-align:right">${n}</b></div>`; }).join('')}</div>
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
    <div class="h1">🎙️ Phòng luyện âm</div>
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
      <div style="font-size:54px">🧙‍♀️</div><div class="h1">${esc(S.name || 'Hiệp khách')}</div>
      <div style="color:var(--gold);font-weight:900">Cấp ${Lv.level} · ${rankOf(Lv.level)}</div>
      <div class="bar gold" style="margin:10px 0 4px"><i style="width:${(Lv.into / Lv.need) * 100}%"></i></div><div class="small">${Lv.into}/${Lv.need} XP lên cấp</div>
      <div class="stat-grid" style="margin-bottom:0"><div class="stat"><b>🔥${streakNow()}</b><span>Chuỗi ngày</span></div><div class="stat"><b>${C.words.filter((w) => srsSeen(C.id, w.id)).length}</b><span>Từ đã học</span></div><div class="stat"><b>${cs.exam.best || '–'}</b><span>Điểm thi cao nhất</span></div></div>
    </div>
    <div class="card"><div class="q-kicker">Độ thuộc theo chặng</div>${C.units.map((u) => `<div class="row" style="margin:10px 0"><span style="font-size:22px">${u.icon}</span><div class="grow"><div class="small" style="color:var(--ink);font-weight:700">${esc(u.title)}</div><div class="bar" style="margin-top:4px"><i style="width:${mastery(C.id, u.words) * 100}%;background:${u.color}"></i></div></div><b class="small">${Math.round(mastery(C.id, u.words) * 100)}%</b></div>`).join('')}</div>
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
  app.innerHTML = hud() + `<div class="screen solid"><div class="h1">🔀 Con đường & cấp học</div><p class="sub">Mỗi con đường có tiệm/xưởng, tiền và tiến độ riêng, đổi qua lại không mất gì. Thi đạt cấp này thì sang cấp sau.</p>
    ${allTracks().map((t) => `<div class="q-kicker" style="margin-top:14px">${t.icon} ${esc(t.name)} · ${esc(t.game)}</div>` + t.courses.map((c, i) => { const st = S.courses[c.id]; const done = st ? Object.values(st.days || {}).filter((d) => d.done).length : 0; return `<div class="world-item ${c.soon ? 'lock' : ''} ${c.id === C.id ? 'on' : ''}" data-c="${c.soon ? '' : c.id}"><div class="num">${i + 1}</div><div class="grow"><b>${esc(c.title)} · ${esc(c.world)}</b><div class="small">${c.words} từ${c.soon ? ' · đang xây' : c.id === C.id ? ' · đang học' : st?.mode ? ' · đã học ' + done + ' ngày' : ''}</div></div>${c.soon ? '🔒' : c.id === C.id ? '✅' : '▶'}</div>`; }).join('')).join('')}
  </div>` + nav();
  bindGo();
  app.querySelectorAll('[data-c]').forEach((el) => el.dataset.c && el.dataset.c !== C.id && (el.onclick = async () => { S.active = el.dataset.c; save(); await loadCourse(S.active); courseState(C.id).mode ? go('map') : renderModes(true); }));
}
// ---------- PWA ----------
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

boot().catch((e) => { app.innerHTML = `<div class="screen solid"><div class="h1">Lỗi tải dữ liệu</div><p class="sub">${esc(e.message)}</p><button class="btn" onclick="location.reload()">Tải lại</button></div>`; });

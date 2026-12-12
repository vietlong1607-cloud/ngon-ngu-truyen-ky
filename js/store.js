// Trạng thái người học, lưu trên máy (localStorage). Không gửi đi đâu.
const KEY = 'truyenky-v1';
const realDay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// A67: đồng hồ máy lùi 1–2 ngày (chỉnh giờ, đổi múi) thì vẫn coi là ngày lớn nhất đã thấy → không nhận quà/vé lần 2, không mất chuỗi. Lùi xa hơn (máy đặt nhầm năm) thì theo giờ thật.
const today = () => { const r = realDay(), m = S && S.maxDay; if (m && m > r && dayDiff(r, m) <= 2) return m; if (S && S.maxDay !== r) S.maxDay = r; return r; };
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);

const fresh = () => ({
  v: 1, name: '', xp: 0, gems: 0, bestCombo: 0,
  streak: { n: 0, last: '' },
  active: null, courses: {}, srs: {},
  daily: { date: '', xp: 0, review: 0, speak: 0, combo: 0, lessons: 0, claimed: false },
  settings: { pinyin: true, rate: 0.8, sfx: true },
});

export let S = null; S = (() => {
  try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return fresh(); }
})();
// A68: mở 2 nơi (app cài + tab) thì nơi kia ghi đè. Mỗi lần lưu tăng rev; nơi khác lưu bản mới hơn thì nạp lại, không ghi đè.
let saveErr = false;
export function save() {
  try { const cur = JSON.parse(localStorage.getItem(KEY) || '{}'); if ((cur.rev || 0) > (S.rev || 0)) { location.reload(); return; } S.rev = (S.rev || 0) + 1; localStorage.setItem(KEY, JSON.stringify(S)); saveErr = false; }
  catch (e) { if (!saveErr) { saveErr = true; dispatchEvent(new CustomEvent('save-fail', { detail: e })); } }
}
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { try { if ((JSON.parse(e.newValue).rev || 0) > (S.rev || 0)) location.reload(); } catch {} } });
export function resetAll() { localStorage.removeItem(KEY); location.reload(); }
export { today, dayDiff };

// ---------- Cấp người chơi ----------
export const RANKS = ['Tân Binh', 'Học Đồ', 'Kiếm Sĩ Chữ', 'Hiệp Khách', 'Đại Hiệp', 'Tông Sư', 'Truyền Kỳ'];
export function levelOf(xp) { let l = 1, need = 250; while (xp >= need) { xp -= need; l++; need = Math.round(need * 1.15); } return { level: l, into: xp, need }; }
export const rankOf = (l) => RANKS[Math.min(RANKS.length - 1, Math.floor((l - 1) / 4))];

// ---------- Nhiệm vụ ngày ----------
export const QUESTS = [
  { id: 'xp', ico: '⚡', text: 'Kiếm 200 XP', goal: 200, key: 'xp' },
  { id: 'rv', ico: '🔁', text: 'Ôn 20 thẻ nhớ', goal: 20, key: 'review' },
  { id: 'sp', ico: '🎙️', text: 'Nói đạt 8 lần (≥ 70 điểm)', goal: 8, key: 'speak' },
  { id: 'cb', ico: '🔥', text: 'Đạt combo 10', goal: 10, key: 'combo' },
];
// A81: ngày đã lưu LỚN hơn hôm nay (đồng hồ lùi >2 ngày, ≤30 ngày) thì giữ ngăn ngày cũ: không mở lại trần vé/quà/nhiệm vụ
export const backDay = (saved, t) => !!saved && saved > t && dayDiff(t, saved) <= 30;
export function dailyRoll() {
  const t = today();
  if (S.daily.date !== t && !backDay(S.daily.date, t)) S.daily = { date: t, xp: 0, review: 0, speak: 0, combo: 0, lessons: 0, claimed: false };
}
export function questsDone() { dailyRoll(); return QUESTS.every((q) => S.daily[q.key] >= q.goal); }

// ---------- XP + chuỗi ngày ----------
export function addXp(n) {
  dailyRoll();
  const before = levelOf(S.xp).level;
  S.xp += n; S.daily.xp += n;
  // chuỗi ngày: tính khi hôm nay có ≥ 30 XP
  if (S.daily.xp >= 30 && S.streak.last !== S.daily.date) {
    const gap = S.streak.last ? dayDiff(S.streak.last, S.daily.date) : 99;
    if (gap < 1) { save(); return levelOf(S.xp).level > before; } // A67: ngày lưu lớn hơn hôm nay (đồng hồ lùi) thì giữ nguyên chuỗi
    let keep = gap === 1;
    if (!keep && gap > 1 && gap < 99 && S.streak.n > 0 && canFreeze(gap - 1)) { useFreeze(gap - 1); keep = true; }
    S.streak.n = keep ? S.streak.n + 1 : 1;
    S.streak.last = S.daily.date;
  }
  save();
  return levelOf(S.xp).level > before;
}
export function streakNow() { if (!S.streak.last) return 0; const g = dayDiff(S.streak.last, today()); return g <= 1 || canFreeze(g - 1) ? S.streak.n : 0; }

// ---------- Cày: vé quay, quà ngày, tủ đồ, độ thân (chung cho mọi cấp, chỉ kiếm bằng học) ----------
export const TK_CAP = 3, FRZ_WEEK = 2;
export function weekKey(d = today()) { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); } // giờ máy, không UTC
export function cay() {
  const c = (S.cay = S.cay || {});
  c.tk ??= 0; c.shard ??= 0; c.inv ??= {}; c.eq ??= { o: null, d: [] }; c.eq.w ??= {}; // spec 003: mặc theo ô; c.eq.o cũ được app.js chuyển sang ô
  c.pity ??= { r: 0, e: 0 }; c.pulls ??= 0; c.gift ??= { i: 0, last: '' };
  c.frz ??= 0; c.frzUsed ??= []; c.studied ??= []; c.readOk ??= 0; c.badges ??= []; c.miles ??= []; c.unl ??= [];
  c.tut ??= false; c.night ??= 0; c.week ??= { k: '', n: 0 }; c.tk7 ??= 0;
  const t = today();
  if (!c.d || (c.d.date !== t && !backDay(c.d.date, t))) c.d = { date: t, tk: 0, src: {}, read: 0, exch: false, nr: 0, np: 0, sec: 0, rest: false };
  if (c.week.k !== weekKey() && !backDay(c.week.k, weekKey())) c.week = { k: weekKey(), n: 0 }; // A81: lùi đồng hồ sang tuần trước không xoá tiến độ tuần
  return c;
}
// Vé: trần 3 vé/ngày tính gộp MỌI nguồn (học, đọc, chuỗi, quà ngày, đổi tệ)
export function grantTk(n, src) { const c = cay(); const g = Math.max(0, Math.min(n, TK_CAP - c.d.tk)); c.d.tk += g; c.tk += g; if (src) c.d.src[src] = (c.d.src[src] || 0) + g; save(); return g; }
function frzThisWeek() { const c = cay(), wk = weekKey(); return c.frzUsed.filter((d) => weekKey(d) === wk).length; }
export function canFreeze(miss) { const c = cay(); return miss >= 1 && c.frz >= miss && frzThisWeek() + miss <= FRZ_WEEK; }
function useFreeze(miss) { const c = cay(); c.frz -= miss; for (let i = 0; i < miss; i++) c.frzUsed.push(today()); }
// A70: MỘT hàm "xong bài hôm nay" cho bài ngày, bài thi, thi lại sau phá đảo. Quà ngày, chợ đêm, vé bài, mở khoá đều đọc từ đây.
export function markDayDone() { dailyRoll(); S.daily.lessons++; const first = markStudied(); save(); return first; }
export function markStudied() { const c = cay(), t = today(); if (c.studied.includes(t)) return false; c.studied.push(t); save(); return true; }

// ---------- Khoá học / phó bản ----------
export function courseState(id) {
  if (!S.courses[id]) S.courses[id] = { mode: null, start: null, days: {}, prog: {}, exam: { best: 0, tries: 0 } };
  const c = S.courses[id];
  if (c.coins == null) c.coins = 0;
  if (!c.owned) c.owned = [];
  if (!c.story) c.story = { read: 0, at: 0 };
  return c;
}
export function addCoins(id, n) { const c = courseState(id); c.coins = Math.max(0, c.coins + n); save(); return c.coins; }
export function setMode(id, days) {
  const c = courseState(id);
  c.mode = days; c.start = today(); c.days = {}; c.prog = {};
  save();
}

// Chia bài theo số ngày phó bản. Ngày cuối = trùm (thi thử).
export function buildSchedule(course, days) {
  const L = Math.max(1, days - 1);
  const order = course.units.flatMap((u) => u.words);
  const N = order.length;
  const plan = [];
  const chunks = [];
  if (L >= course.units.length) {
    // mỗi chặng nhận số ngày theo tỉ lệ số từ, không ngày nào trộn 2 chặng
    const raw = course.units.map((u) => (u.words.length / N) * L);
    const nd = raw.map((x) => Math.max(1, Math.floor(x)));
    let left = L - nd.reduce((a, b) => a + b, 0);
    const byRem = raw.map((x, k) => [x - Math.floor(x), k]).sort((a, b) => b[0] - a[0]);
    for (let k = 0; left > 0; k = (k + 1) % byRem.length, left--) nd[byRem[k][1]]++;
    for (let k = 0; left < 0; k = (k + 1) % nd.length) if (nd[k] > 1) { nd[k]--; left++; }
    course.units.forEach((u, k) => { const n = u.words.length, D = nd[k]; let i = 0; for (let d = 0; d < D; d++) { const c = Math.floor(n / D) + (d < n % D ? 1 : 0); chunks.push(u.words.slice(i, i + c)); i += c; } });
  } else {
    let i = 0;
    for (let d = 0; d < L; d++) { const cnt = Math.floor(N / L) + (d < N % L ? 1 : 0); chunks.push(order.slice(i, i + cnt)); i += cnt; }
  }
  chunks.forEach((w, d) => plan.push({ day: d + 1, words: w, grammar: [], bosses: [], intro: d === 0 && !!course.toneIntro }));
  const dayOfWord = {};
  plan.forEach((p) => p.words.forEach((w) => (dayOfWord[w] = p.day)));
  for (const u of course.units) {
    u.grammar.forEach((g, gi) => {
      const k = Math.min(u.words.length - 1, Math.floor(((gi + 0.5) / u.grammar.length) * u.words.length));
      plan[dayOfWord[u.words[k]] - 1].grammar.push(g);
    });
    plan[dayOfWord[u.words[u.words.length - 1]] - 1].bosses.push(u.id);
  }
  // ngày dài (14/21) có thêm ôn tập mạnh
  plan.forEach((p) => (p.title = titleFor(course, p)));
  plan.push({ day: days, words: [], grammar: [], bosses: [], exam: true, title: course.exam.title });
  return plan;
}
function titleFor(course, p) {
  const us = [...new Set(p.words.map((w) => course._w[w].unit))].map((id) => course._u[id].title);
  return us.join(' · ');
}

export function currentDay(cid, plan) {
  const c = courseState(cid);
  for (const p of plan) if (!c.days[p.day]?.done) return p.day;
  return plan.length;
}

// ---------- Ôn cách quãng (SRS kiểu Leitner) ----------
const STEP_H = [0, 0.2, 10, 24, 60, 144, 336]; // giờ chờ theo hộp
let srsOk = null; export function srsFilter(fn) { srsOk = fn; } // app.js đặt: chỉ nhận mã từ còn trong bộ dữ liệu
// A69: bộ dữ liệu cấp học đổi bản (mã từ wN trỏ sang từ khác) → xoá độ thuộc cũ của cấp đó
export function srsReset(cid) { for (const k of Object.keys(S.srs)) if (k.startsWith(cid + ':')) delete S.srs[k]; }
export function srsKey(cid, wid) { return cid + ':' + wid; }
export function srsSeen(cid, wid) { return !!S.srs[srsKey(cid, wid)]; }
export function srsGrade(cid, wid, ok) {
  const k = srsKey(cid, wid);
  const s = S.srs[k] || { b: 0, due: 0, ok: 0, ng: 0 };
  if (ok) { s.b = Math.min(6, s.b + 1); s.ok++; } else { s.b = 1; s.ng++; }
  s.due = Date.now() + STEP_H[s.b] * 36e5;
  S.srs[k] = s;
}
export function srsDue(cid) {
  const now = Date.now();
  return Object.entries(S.srs).filter(([k, s]) => k.startsWith(cid + ':') && s.due <= now && (!srsOk || srsOk(k.split(':')[1]))).sort((a, b) => a[1].b - b[1].b || a[1].due - b[1].due).map(([k]) => k.split(':')[1]);
}
export function srsWeak(cid, n) {
  return Object.entries(S.srs).filter(([k]) => k.startsWith(cid + ':') && (!srsOk || srsOk(k.split(':')[1]))).sort((a, b) => (b[1].ng - b[1].ok) - (a[1].ng - a[1].ok) || a[1].b - b[1].b).slice(0, n).map(([k]) => k.split(':')[1]);
}
export function mastery(cid, ids) {
  if (!ids.length) return 0;
  let m = 0; for (const id of ids) { const s = S.srs[srsKey(cid, id)]; if (s) m += Math.min(1, s.b / 4); }
  return m / ids.length;
}

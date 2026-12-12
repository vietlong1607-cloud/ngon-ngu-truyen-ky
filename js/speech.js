// Đọc mẫu (TTS), nhận giọng (ASR), chấm phát âm, đo cao độ để chấm thanh điệu.
let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices(); }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export function hasTTS(lang) {
  if (!('speechSynthesis' in window)) return false;
  const l = lang.toLowerCase();
  return voices.some((v) => v.lang.toLowerCase().replace('_', '-').startsWith(l.slice(0, 2)));
}
// slow: đọc chậm rõ trên mọi máy (A94: iPhone gần như bỏ qua rate, Long bấm rùa vẫn nghe như thường).
// Từ ngắn (≤4 chữ Hán) chèn dấu phẩy giữa các chữ cho máy ngắt từng chữ; câu dài chèn ngắt giữa các cụm.
export function slowText(text) {
  const hz = [...text].filter((c) => /\p{Script=Han}/u.test(c));
  if (hz.length >= 2 && hz.length <= 4 && hz.length === [...text.replace(/[\s，。？！,.?!]/g, '')].length) return hz.join('，');
  if (hz.length > 4 && window.Intl && Intl.Segmenter) {
    const seg = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)];
    return seg.map((s) => s.segment).join('，').replace(/，?([，。？！,.?!、])，?/g, '$1');
  }
  return text;
}
export function speak(text, lang, rate = 0.85, slow = false) {
  return new Promise((res) => {
    if (!('speechSynthesis' in window)) return res(false);
    const busy = speechSynthesis.speaking || speechSynthesis.pending;
    speechSynthesis.cancel();
    if (slow) { text = slowText(text); rate = 0.6; }
    const go = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = rate;
    const l = lang.toLowerCase();
    const cands = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === l);
    const pick = cands.find((v) => /google|tingting|xiaoxiao|yunxi|huihui/i.test(v.name)) || cands[0] || voices.find((v) => v.lang.toLowerCase().startsWith(l.slice(0, 2)));
    if (pick) u.voice = pick;
    u.onend = () => res(true); u.onerror = () => res(false);
    speechSynthesis.speak(u);
    };
    // iPhone: nói ngay sau cancel() hay mất cài đặt tốc độ, chờ một nhịp
    if (busy) setTimeout(go, 150); else go();
    setTimeout(() => res(true), slow ? 10000 : 6000);
  });
}

// ---------- Nhận giọng ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const hasASR = !!SR;
let activeRec = null;
export function stopListen() { try { if (activeRec) { activeRec._user = true; activeRec.stop(); } } catch {} }
// hold: nghe tới khi người học chạm micro lần nữa (stopListen) hoặc hết ms; onPart(text) báo chữ máy đang nghe
export function listen(lang, ms = 6000, hold = false, onPart = null) {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('no-asr'));
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const r = new SR();
    activeRec = r;
    r.lang = lang; r.interimResults = hold; r.maxAlternatives = 5; r.continuous = hold;
    let done = false, snap = [], acc = [], t = 0;
    const end = Date.now() + ms;
    const fin = (v, e) => { if (done) return; done = true; clearTimeout(t); activeRec = null; e ? reject(e) : resolve(v); };
    const build = () => {
      // Android hay lặp kết quả dồn dần ("你", "你好"): bỏ đoạn là đầu của đoạn sau
      const all = acc.concat(snap);
      const segs = all.map((x) => x[0].text).filter(Boolean).filter((s, i, a) => !(a[i + 1] && a[i + 1].startsWith(s)));
      const out = [{ text: segs.join(''), conf: 1 }];
      if (all.length === 1) for (const a of all[0].slice(1)) out.push(a);
      return out.filter((a) => a.text);
    };
    if (hold) {
      r.onresult = (ev) => {
        snap = [...ev.results].map((res) => [...res].map((a) => ({ text: a.transcript.trim(), conf: a.confidence })));
        onPart && onPart(acc.concat(snap).map((x) => x[0].text).join(''));
      };
      // im lặng (no-speech) không phải lỗi khi đang giữ mic: để onend bật nghe lại
      r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') fin(null, new Error(e.error || 'asr')); };
      // A95b: điện thoại tự ngắt khi im lặng → người học chưa chạm lần 2 thì bật nghe tiếp, giữ chữ đã nghe
      r.onend = () => {
        if (done) return;
        if (!r._user && Date.now() < end - 500) { acc = acc.concat(snap); snap = []; try { r.start(); return; } catch {} }
        fin(build());
      };
    } else {
      r.onresult = (ev) => {
        const alts = [];
        for (const res of ev.results) for (let i = 0; i < res.length; i++) alts.push({ text: res[i].transcript.trim(), conf: res[i].confidence });
        fin(alts);
      };
      r.onerror = (e) => fin(null, new Error(e.error || 'asr'));
      r.onend = () => fin([]);
    }
    t = setTimeout(() => { try { r.stop(); } catch {} }, ms);
    try { r.start(); } catch (e) { fin(null, e); }
  });
}

// ---------- Pinyin ----------
const MARKS = { ā: 'a1', á: 'a2', ǎ: 'a3', à: 'a4', ē: 'e1', é: 'e2', ě: 'e3', è: 'e4', ī: 'i1', í: 'i2', ǐ: 'i3', ì: 'i4', ō: 'o1', ó: 'o2', ǒ: 'o3', ò: 'o4', ū: 'u1', ú: 'u2', ǔ: 'u3', ù: 'u4', ǖ: 'v1', ǘ: 'v2', ǚ: 'v3', ǜ: 'v4', ü: 'v0' };
export function sylParts(s) {
  let tone = 0, base = '';
  for (const c of s.toLowerCase()) { if (MARKS[c]) { base += MARKS[c][0]; tone = +MARKS[c][1] || tone; } else if (/[a-z]/.test(c)) base += c; }
  return { base: base.replace(/^nar$/, 'na'), tone };
}
export function toneOf(s) { return sylParts(s).tone; }

let ppPromise = null;
function loadPinyin() {
  if (window.pinyinPro) return Promise.resolve(window.pinyinPro);
  if (!ppPromise) ppPromise = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/pinyin-pro.js'; s.onload = () => res(window.pinyinPro); s.onerror = rej; document.head.appendChild(s); });
  return ppPromise;
}
export function preloadPinyin() { loadPinyin().catch(() => {}); }

// Chấm 1 câu/từ. target = {text, roman:[...] } ; trả về {score, syl:[{t, heard, st:'ok'|'tone'|'bad'}], heard}
export async function scoreSpeech(target, alts, lang) {
  const clean = (s) => s.replace(/[\s，。？！,.?!、'"“”]/g, '');
  const want = clean(target.text);
  if (!alts || !alts.length) return { score: 0, syl: target.roman.map((t) => ({ t, heard: '', st: 'bad' })), heard: '' };
  if (!lang.startsWith('zh')) {
    // ngôn ngữ không thanh điệu: so chữ
    const w = target.text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/);
    let best = { score: 0, heard: alts[0].text };
    for (const a of alts) {
      const h = a.text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/);
      const hit = w.filter((x) => h.includes(x)).length;
      const sc = Math.round((100 * hit) / w.length);
      if (sc > best.score) best = { score: sc, heard: a.text };
    }
    return { score: best.score, syl: w.map((t) => ({ t, heard: '', st: best.score >= 70 ? 'ok' : 'bad' })), heard: best.heard };
  }
  for (const a of alts) if (clean(a.text).includes(want)) return { score: 100, syl: target.roman.map((t) => ({ t, heard: t, st: 'ok' })), heard: a.text };
  let pp = null;
  try { pp = await loadPinyin(); } catch {}
  let best = null;
  for (const a of alts) {
    const txt = clean(a.text);
    const heard = pp ? pp.pinyin(txt, { type: 'array', toneType: 'symbol', nonZh: 'removed' }).filter(Boolean) : [];
    const res = alignScore(target.roman, heard, target.text);
    if (!best || res.score > best.score) best = { ...res, heard: a.text };
  }
  return best;
}
function alignScore(tgt, heard, text) {
  // khớp theo thứ tự: tìm lần lượt âm tiết đích trong chuỗi nghe được
  const hs = heard.map(sylParts);
  const chars = [...text];
  let j = 0, sum = 0;
  const syl = tgt.map((t, i) => {
    const p = sylParts(t);
    const lenient = p.tone === 0 || chars[i] === '不' || chars[i] === '一';
    let found = -1;
    for (let k = j; k < Math.min(hs.length, j + 3); k++) if (hs[k].base === p.base) { found = k; break; }
    if (found < 0) return { t, heard: heard[j] || '', st: 'bad' };
    j = found + 1;
    const toneOk = lenient || hs[found].tone === p.tone || (p.tone === 3 && hs[found].tone === 2); // biến điệu 3-3
    sum += toneOk ? 1 : 0.55;
    return { t, heard: heard[found], st: toneOk ? 'ok' : 'tone' };
  });
  return { score: Math.round((100 * sum) / tgt.length), syl };
}

// ---------- Đo cao độ (chấm thanh điệu 1 âm tiết, không cần mạng) ----------
export async function recordPitch(ms = 1700, onFrame) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  await ctx.resume();
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser(); an.fftSize = 2048;
  src.connect(an);
  const buf = new Float32Array(an.fftSize);
  const track = [];
  let chunks = [], rec = null;
  try { rec = new MediaRecorder(stream); rec.ondataavailable = (e) => chunks.push(e.data); rec.start(); } catch {}
  const t0 = performance.now();
  await new Promise((res) => {
    const tick = () => {
      an.getFloatTimeDomainData(buf);
      const f = acf(buf, ctx.sampleRate);
      track.push(f);
      onFrame && onFrame(track);
      if (performance.now() - t0 < ms) requestAnimationFrame(tick); else res();
    };
    tick();
  });
  let blob = null;
  if (rec) { await new Promise((r) => { rec.onstop = r; rec.stop(); }); blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); }
  stream.getTracks().forEach((t) => t.stop());
  ctx.close();
  return { track, blob };
}
function acf(full, sr0) {
  // hạ mẫu x2 cho nhẹ máy
  const n = full.length >> 1, sr = sr0 / 2, buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = (full[2 * i] + full[2 * i + 1]) / 2;
  let rms = 0; for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.01) return 0;
  const minLag = Math.floor(sr / 450), maxLag = Math.min(n - 64, Math.floor(sr / 75));
  const c0 = corr(buf, 0, n);
  const cs = [];
  let cMax = 0;
  for (let lag = minLag; lag <= maxLag; lag++) { const c = corr(buf, lag, n) / c0; cs.push(c); if (c > cMax) cMax = c; }
  if (cMax < 0.5) return 0;
  for (let i = 1; i < cs.length - 1; i++) {
    if (cs[i] >= 0.88 * cMax && cs[i] >= cs[i - 1] && cs[i] >= cs[i + 1]) return sr / (i + minLag);
  }
  return 0;
}function corr(b, lag, n) { let s = 0; for (let i = 0; i < n - lag; i++) s += b[i] * b[i + lag]; return s; }

// Phân loại đường cao độ thành thanh 1–4. Trả {tone, curve:[5 điểm, đơn vị nửa cung], ok:boolean}
export function classifyTone(track) {
  let v = track.map((f) => (f > 0 ? f : null));
  // bỏ khoảng lặng hai đầu
  while (v.length && v[0] == null) v.shift();
  while (v.length && v[v.length - 1] == null) v.pop();
  const vals = v.filter((x) => x != null);
  if (vals.length < 6) return { tone: 0, curve: [], ok: false };
  const sorted = [...vals].sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)];
  // loại điểm nhảy quãng tám
  let st = v.map((f) => (f == null ? null : 12 * Math.log2(f / med))).map((x) => (x != null && Math.abs(x) > 9 ? null : x));
  st = st.filter((x) => x != null);
  // làm mượt trung vị 5
  const sm = st.map((_, i) => { const w = st.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b); return w[Math.floor(w.length / 2)]; });
  const pts = [];
  for (let k = 0; k < 5; k++) { const a = Math.floor((k * sm.length) / 5), b = Math.max(a + 1, Math.floor(((k + 1) * sm.length) / 5)); const seg = sm.slice(a, b); pts.push(seg.reduce((x, y) => x + y, 0) / seg.length); }
  const range = Math.max(...pts) - Math.min(...pts);
  const s = pts[0], e = pts[4], mn = Math.min(pts[1], pts[2], pts[3]);
  let tone;
  if (range < 1.6) tone = 1;
  else if (s - mn > 0.9 && e - mn > 0.9) tone = 3;
  else if (e - s > 1.2) tone = pts.indexOf(Math.min(...pts)) >= 2 ? 3 : 2;
  else if (s - e > 1.2) tone = 4;
  else {
    const T = { 1: [0, 0, 0, 0, 0], 2: [-1.5, -1, 0, 1, 2], 3: [0, -1.5, -2.5, -1.5, 0.5], 4: [2.5, 1.2, 0, -1.5, -3] };
    const c = pts.map((x) => x - pts.reduce((a, b) => a + b, 0) / 5);
    tone = +Object.entries(T).sort((a, b) => dist(c, a[1]) - dist(c, b[1]))[0][0];
  }
  return { tone, curve: pts, ok: true };
}
const dist = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);

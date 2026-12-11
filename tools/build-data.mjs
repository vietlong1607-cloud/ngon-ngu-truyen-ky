// Sinh data/<khoá>.json từ file nguồn trong tools/: <khoá>-tu.txt + <khoá>-nguphap.json + <khoá>-game.json
// Chạy: set PINYIN_PRO=<đường dẫn node_modules/pinyin-pro>  rồi  node tools/build-data.mjs
// Thêm khoá mới: viết 3 file nguồn, thêm 1 mục vào COURSES bên dưới, khai trong data/index.json.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { pinyin } = require(process.env.PINYIN_PRO || 'pinyin-pro');

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const root = path.resolve(here, '..');
const read = (f) => fs.readFileSync(path.join(here, f), 'utf8');

const TONE_MARKS = { 'āēīōūǖ': 1, 'áéíóúǘ': 2, 'ǎěǐǒǔǚ': 3, 'àèìòùǜ': 4 };
function toneOf(syl) { for (const [chars, n] of Object.entries(TONE_MARKS)) for (const c of syl) if (chars.includes(c)) return n; return 0; }
const isHan = (c) => /\p{Script=Han}/u.test(c);

// Từ điển ưu tiên chung (đúng thanh nhẹ, đa âm); pinyin-pro chỉ cho chữ ngoài từ điển và cho 不/一 (biến điệu)
const EXTRA = { 哪儿: 'nǎr', 这儿: 'zhèr', 那儿: 'nàr', 名字: 'míng zi', 你们: 'nǐ men', 他们: 'tā men', 好吃: 'hǎo chī', 好喝: 'hǎo hē', 汉字: 'hàn zì', 吃饭: 'chī fàn', 做饭: 'zuò fàn', 这个: 'zhè ge', 那个: 'nà ge', 一些: 'yì xiē', 下面: 'xià mian', 了: 'le', 号: 'hào', 两: 'liǎng', 王: 'wáng', 李: 'lǐ', 国: 'guó', 天: 'tiān', 见: 'jiàn',
  越南: 'Yuè nán', 小美: 'Xiǎo Měi', 李明: 'Lǐ Míng', 张: 'Zhāng', 陈: 'Chén', 吧: 'ba', 货: 'huò', 一下: 'yí xià', 一共: 'yí gòng', 一样: 'yí yàng', 一点: 'yì diǎn', 一点儿: 'yì diǎnr', 第一: 'dì yī', 这些: 'zhè xiē', 星期: 'xīng qī', 戴: 'dài', 贴: 'tiē', 组: 'zǔ', 做: 'zuò', 得: 'de', 加油: 'jiā yóu', 茶店: 'chá diàn', 每天: 'měi tiān', 东西: 'dōng xi', 认识: 'rèn shi', 什么: 'shén me', 没什么: 'méi shén me', 时候: 'shí hou', 朋友: 'péng you', 喜欢: 'xǐ huan', 也: 'yě', 中文: 'Zhōng wén', 工作: 'gōng zuò', 会: 'huì', 谁: 'shéi', 要: 'yào', 走: 'zǒu', 来: 'lái', 写: 'xiě', 忙: 'máng', 跟: 'gēn', 块: 'kuài', 不会: 'bú huì', 不要: 'bú yào', 不是: 'bú shì', 不客气: 'bú kè qi', 下个月: 'xià ge yuè' };

function makePinyin(dict) {
  return function sentencePinyin(text) {
    const chars = [...text];
    const auto = pinyin(text, { type: 'array', toneType: 'symbol' });
    if (auto.length !== chars.length) throw new Error('pinyin lệch độ dài: ' + text);
    const out = [];
    for (let i = 0; i < chars.length;) {
      if (!isHan(chars[i])) { out.push(chars[i]); i++; continue; }
      let hit = null;
      for (let len = 3; len >= 1; len--) {
        const s = chars.slice(i, i + len).join('');
        if (s.length === len && dict.has(s) && !(len === 1 && (s === '不' || s === '一'))) { hit = [s, dict.get(s)]; break; }
      }
      if (hit) { out.push(hit[1]); i += [...hit[0]].length; } else { out.push(auto[i]); i++; }
    }
    return out.join(' ').replace(/\s+([，。？！、,.?!])/g, '$1').replace(/[，]/g, ', ').replace(/[。]/g, '.').replace(/[？]/g, '?').replace(/[！]/g, '!').replace(/\s+/g, ' ').trim();
  };
}

const TONE_INTRO = {
  title: 'Bí kíp 4 thanh điệu',
  tones: [
    { n: 1, name: 'Thanh 1 ˉ', shape: [5, 5], vi: 'Cao và NGANG, kéo dài đều như hát một nốt cao. Gần giống thanh ngang tiếng Việt nhưng cao hơn.', ex: { text: '妈', roman: 'mā', mean: 'mẹ' } },
    { n: 2, name: 'Thanh 2 ˊ', shape: [3, 5], vi: 'Đi LÊN từ giữa lên cao, như khi hỏi lại "hả?". Gần thanh sắc.', ex: { text: '麻', roman: 'má', mean: 'gai' } },
    { n: 3, name: 'Thanh 3 ˇ', shape: [2, 1, 4], vi: 'Xuống THẤP, giọng trầm. Nói nhanh trong câu thường chỉ xuống thấp rồi dừng (nửa thanh 3); chỉ lên lại khi đứng một mình hoặc cuối câu. Hai thanh 3 liền nhau thì chữ đầu đọc thành thanh 2 (你好 → ní hǎo).', ex: { text: '马', roman: 'mǎ', mean: 'ngựa' } },
    { n: 4, name: 'Thanh 4 ˋ', shape: [5, 1], vi: 'Rơi MẠNH từ cao xuống thấp, dứt khoát như ra lệnh. Gần thanh huyền nhưng gắt hơn.', ex: { text: '骂', roman: 'mà', mean: 'mắng' } },
    { n: 0, name: 'Thanh nhẹ', shape: [3, 3], vi: 'Đọc nhẹ và ngắn, không dấu, không lên xuống. Khác hẳn thanh hỏi tiếng Việt: 吗 ma, 的 de, 爸爸 bà ba.', ex: { text: '吗', roman: 'ma', mean: 'thanh nhẹ · trợ từ hỏi' } },
  ],
  drill: [
    ['妈', 'mā'], ['麻', 'má'], ['马', 'mǎ'], ['骂', 'mà'], ['八', 'bā'], ['拔', 'bá'], ['把', 'bǎ'], ['爸', 'bà'],
    ['衣', 'yī'], ['姨', 'yí'], ['椅', 'yǐ'], ['意', 'yì'], ['汤', 'tāng'], ['糖', 'táng'], ['躺', 'tǎng'], ['烫', 'tàng'],
    ['书', 'shū'], ['熟', 'shú'], ['鼠', 'shǔ'], ['树', 'shù'],
  ],
};
const EXAM_SECTIONS = [
  { name: 'Nghe 1 · Nghe từ, chọn hình', kind: 'listen-emoji', count: 5 },
  { name: 'Nghe 2 · Nghe từ, chọn chữ', kind: 'listen-text', count: 5 },
  { name: 'Nghe 3 · Nghe câu, chọn nghĩa', kind: 'listen-sentence', count: 5 },
  { name: 'Nghe 4 · Nghe câu, chọn câu đúng', kind: 'listen-sentence-text', count: 5 },
  { name: 'Đọc 1 · Nhìn hình, chọn chữ', kind: 'emoji-text', count: 5 },
  { name: 'Đọc 2 · Đọc chữ, chọn nghĩa', kind: 'text-mean', count: 5 },
  { name: 'Đọc 3 · Điền từ vào câu', kind: 'grammar-fill', count: 5 },
  { name: 'Đọc 4 · Đọc câu, chọn nghĩa', kind: 'sentence-mean', count: 5 },
];

const COURSES = [
  {
    id: 'zh-hsk1', count: 300, dataVer: 2, official: 'hsk1-chinh-thuc.tsv', title: 'HSK 1', level: 1, track: 'giaotiep',
    world: 'Cổng chợ Quảng Châu', subtitle: '300 từ · 38 điểm ngữ pháp · 4 thanh điệu (chuẩn HSK 3.0 mới nhất)',
    source: 'đại cương HSK 3.0 mới nhất《中文水平考试 HSK考试大纲》(CTI, phát hành 11/2025, áp dụng 7/2026, thi từ 13/12/2026), cấp 1 = 300 từ; giáo trình đi kèm《新HSK教程1》(FLTRP, 2026)',
    examTitle: 'Trùm cuối: Thi thử HSK 1 (đề mới)', examNote: 'Theo khung đề mẫu HSK 3.0 cấp 1: 40 câu, nghe 20 + đọc 20, khoảng 40 phút. Điểm chuẩn đề mới chưa công bố, app tính đạt từ 60%',
    exam: [
      { name: 'Nghe 1 · Nghe, chọn hình đúng', kind: 'listen-emoji', count: 5 },
      { name: 'Nghe 2 · Nghe câu, chọn câu đúng', kind: 'listen-sentence-text', count: 5 },
      { name: 'Nghe 3 · Nghe câu, chọn nghĩa', kind: 'listen-sentence', count: 5 },
      { name: 'Nghe 4 · Nghe từ, chọn chữ', kind: 'listen-text', count: 5 },
      { name: 'Đọc 1 · Nhìn hình, chọn chữ', kind: 'emoji-text', count: 5 },
      { name: 'Đọc 2 · Đọc câu, chọn nghĩa', kind: 'sentence-mean', count: 5 },
      { name: 'Đọc 3 · Điền từ vào câu', kind: 'grammar-fill', count: 5 },
      { name: 'Đọc 4 · Đọc chữ, chọn nghĩa', kind: 'text-mean', count: 5 },
    ],
    units: [
      { id: 'u1', title: 'Chào hỏi & làm quen', icon: '👋', color: '#ff6b6b', desc: 'Chào, cảm ơn, xin lỗi, hỏi tên' },
      { id: 'u2', title: 'Con số & tiền', icon: '💰', color: '#ff922b', desc: 'Đếm, hỏi giá, đắt rẻ' },
      { id: 'u3', title: 'Gia đình & mọi người', icon: '👨‍👩‍👧', color: '#ffd43b', desc: 'Bố mẹ, anh chị em, bạn bè' },
      { id: 'u4', title: 'Thời gian', icon: '🕗', color: '#a9e34b', desc: 'Giờ, ngày, thứ, năm' },
      { id: 'u5', title: 'Ăn uống', icon: '🍜', color: '#69db7c', desc: 'Gọi món, bữa ăn, ngon' },
      { id: 'u6', title: 'Nơi chốn & phương hướng', icon: '🧭', color: '#38d9a9', desc: 'Đây, đó, trên dưới trước sau' },
      { id: 'u7', title: 'Đi lại & mua sắm', icon: '🛒', color: '#4dabf7', desc: 'Xe, siêu thị, quần áo' },
      { id: 'u8', title: 'Học tập & công việc', icon: '🎒', color: '#748ffc', desc: 'Trường, lớp, công ty, đọc viết' },
      { id: 'u9', title: 'Sinh hoạt & giải trí', icon: '📺', color: '#b197fc', desc: 'Ngủ dậy, phim, hát, ốm đau' },
      { id: 'u10', title: 'Thời tiết & từ hay dùng', icon: '🌦️', color: '#f783ac', desc: 'Nóng lạnh, mưa tuyết, cũng, đều, rất' },
    ],
    pic: '爸爸 妈妈 儿子 女儿 老师 学生 医生 菜 茶 吃 喝 出租车 打电话 电脑 电视 电影 狗 猫 飞机 火车 米饭 苹果 水 书 衣服 椅子 桌子 医院 学校 商店 超市 下雨 雪 冷 热 睡觉 看 听 写 钱 一 二 三 四 五 六 七 八 九 十 大 小 爱 高兴 中国 家 人 月 我们 说话 买 坐 鸡蛋 面包 面条儿 包子 牛奶 手机 歌 唱 开车 起床',
    modes: [
      { days: 14, name: 'Ác Mộng', stars: 3, hours: '1,5–2 giờ/ngày', xp: 2, note: 'Cày gắt: ~23 từ mới mỗi ngày. Kịp thi nhưng phải ôn đều mỗi tối.' },
      { days: 21, name: 'Anh Hùng', stars: 2, hours: '45–60 phút/ngày', xp: 1.5, note: 'Cân bằng: ~15 từ/ngày, có thời gian sửa thanh điệu.' },
      { days: 30, name: 'Lữ Khách', stars: 1, hours: '30 phút/ngày', xp: 1, note: 'Nhẹ nhàng: ~10 từ/ngày, nhớ lâu nhất.' },
    ],
  },
  {    id: 'zh-cx1', count: 96, title: 'Công xưởng 1', level: 1, track: 'congxuong',
    world: 'Xưởng Quảng Đông', subtitle: '96 từ công xưởng · 12 điểm ngữ pháp · 4 thanh điệu',
    source: 'Bộ từ tự soạn cho người Việt làm trong xưởng Trung Quốc (không theo đề HSK)',
    examTitle: 'Trùm cuối: Thi lên tổ trưởng', examNote: 'Bài thi riêng của tuyến Công xưởng, không phải đề HSK',
    units: [
      { id: 'u1', title: 'Vào xưởng & chào hỏi', icon: '🏭', color: '#ff6b6b', desc: 'Giới thiệu mình, gọi tên sếp, đồng nghiệp' },
      { id: 'u2', title: 'Ca làm & chấm công', icon: '🕗', color: '#ffa94d', desc: 'Vào ca, tan ca, tăng ca, xin nghỉ' },
      { id: 'u3', title: 'Máy móc & an toàn', icon: '⚙️', color: '#ffd43b', desc: 'Bật, tắt, hỏng, sửa, cẩn thận' },
      { id: 'u4', title: 'Kiểm hàng & hàng lỗi', icon: '🔍', color: '#69db7c', desc: 'Đạt, không đạt, xước, làm lại' },
      { id: 'u5', title: 'Đơn hàng & số lượng', icon: '📦', color: '#4dabf7', desc: 'Đếm số, thùng, bao nhiêu, đủ thiếu' },
      { id: 'u6', title: 'Kho & giao hàng', icon: '🚚', color: '#b197fc', desc: 'Xuất hàng, kho, xe, báo cáo' },
    ],
    pic: '工厂 工人 机器 手套 车 箱 一 二 三 五 十 夜班 白班 吃饭 看 电 停',
    modes: [
      { days: 7, name: 'Ác Mộng', stars: 3, hours: '1–1,5 giờ/ngày', xp: 2, note: 'Cày gắt: ~16 từ mới mỗi ngày, đủ dùng câu cơ bản trong xưởng.' },
      { days: 14, name: 'Anh Hùng', stars: 2, hours: '30–45 phút/ngày', xp: 1.5, note: 'Cân bằng: ~8 từ/ngày, kịp luyện nói theo tình huống.' },
      { days: 21, name: 'Lữ Khách', stars: 1, hours: '20–30 phút/ngày', xp: 1, note: 'Nhẹ nhàng: ~5 từ/ngày, vừa đi làm vừa học.' },
    ],
  },
];

for (const cfg of COURSES) {
  const src = read(cfg.id + '-tu.txt');
  const grammarSrc = JSON.parse(read(cfg.id + '-nguphap.json'));
  const game = JSON.parse(read(cfg.id + '-game.json'));
  const dict = new Map(Object.entries(EXTRA));
  const rows = src.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  for (const line of rows) { const p = line.split('|'); dict.set(p[1], p[2].trim()); }
  const sp = makePinyin(dict);
  const PIC = new Set(cfg.pic.split(' '));
  const words = rows.map((line, k) => {
    const [unit, text, roman, mean, emoji, exText, exMean] = line.split('|');
    const sy = roman.trim().split(/\s+/);
    const erhua = text.length > 1 && text.endsWith('儿') && /r$/.test(sy[sy.length - 1]) && !/^[eéěèē]r$/.test(sy[sy.length - 1]) ? 1 : 0; // 哪儿 nǎr: 儿 nhập vào âm trước
    if ([...text].filter(isHan).length - erhua !== sy.length) throw new Error('Số âm tiết lệch: ' + line);
    return { id: 'w' + (k + 1), unit: 'u' + unit, text, roman: sy, tones: sy.map(toneOf), mean, emoji, ...(PIC.has(text) ? { pic: true } : {}), ex: { text: exText, roman: sp(exText), mean: exMean } };
  });
  if (words.length !== cfg.count) throw new Error(cfg.id + ': phải đủ ' + cfg.count + ' từ, đang có ' + words.length);
  // emoji chỉ cần khác nhau ở từ có hình (dùng làm đáp án nhìn hình); từ trừu tượng được trùng
  const dupE = words.filter((w) => w.pic).map((w) => w.emoji).filter((e, i, a) => a.indexOf(e) !== i);
  const noPic = [...PIC].filter((h) => !words.some((w) => w.text === h)); if (noPic.length) throw new Error(cfg.id + ': từ có hình không nằm trong danh sách: ' + noPic.join(' '));
  if (cfg.official) { // đối 100% chữ + pinyin với danh sách chính thức
    const off = new Map(read(cfg.official).split(/\r?\n/).slice(1).filter(Boolean).map((l) => { const [h, p] = l.split('\t'); return [h, p.split('/')[0].replace(/[\s’'-]/g, '')]; }));
    const miss = [...off.keys()].filter((h) => !words.some((w) => w.text === h)), extra = words.filter((w) => !off.has(w.text)).map((w) => w.text);
    const pyBad = words.filter((w) => off.has(w.text) && w.roman.join('') !== off.get(w.text)).map((w) => w.text + ' ' + w.roman.join(' ') + ' ≠ ' + off.get(w.text));
    if (miss.length || extra.length || pyBad.length) throw new Error(cfg.id + ' lệch danh sách chính thức. Thiếu: ' + miss.join(' ') + ' | Thừa: ' + extra.join(' ') + ' | Pinyin: ' + pyBad.join('; '));
  }
  if (dupE.length) throw new Error(cfg.id + ': emoji trùng ' + dupE.join(' '));
  const dupT = words.map((w) => w.text).filter((e, i, a) => a.indexOf(e) !== i);
  if (dupT.length) throw new Error(cfg.id + ': từ trùng ' + dupT.join(' '));

  const grammar = grammarSrc.map((g) => ({
    id: g.id, unit: 'u' + g.day, title: g.title, pattern: g.pattern, explain: g.explain,
    ex: g.ex.map(([t, m]) => ({ text: t, roman: sp(t), mean: m })),
    drills: g.drills.map((d) => {
      if (d.t === 'order') {
        const full = sp(d.tokens.join('')).replace(/[,.?!]/g, ' ').split(' ').filter(Boolean);
        let k = 0;
        return { type: 'order', mean: d.vi, tokens: d.tokens.map((t) => { const n = [...t].filter(isHan).length; const r = full.slice(k, k + n); k += n; return { text: t, roman: r.length === n && n > 0 ? r.join(' ') : sp(t) }; }) };
      }
      if (!d.opts.includes(d.a)) throw new Error('Đáp án không nằm trong lựa chọn: ' + g.id);
      return { type: 'fill', text: d.text, options: d.opts, answer: d.a, mean: d.vi, roman: sp(d.text.replace('___', d.a)) };
    }),
  }));
  if (cfg.official) { // A6: ngữ pháp chỉ dùng chữ trong cấp (trừ tên riêng)
    const ok = new Set([...read(cfg.official), ...'小美王李明北京越南阿龙帅']);
    const out = [...new Set([...grammarSrc.flatMap((g) => [...g.ex.map((e) => e[0]), ...g.drills.map((d) => d.tokens ? d.tokens.join('') : d.text + d.opts.join(''))]), ...game.story.flatMap((ch) => ch.lines.flatMap((l) => l.choices ? l.choices.map((c) => c.zh) : [l.zh]))].join(''))].filter((c) => isHan(c) && !ok.has(c));
    if (out.length) throw new Error(cfg.id + ': ngữ pháp/truyện dùng chữ ngoài cấp: ' + out.join(' '));
  }
  // A8/A14: số từ/ngày ghi trong phó bản phải khớp
  for (const m of cfg.modes) { const n = +(m.note.match(/~(\d+) từ/) || [])[1]; const real = cfg.count / (m.days - 1); if (n && Math.abs(n - real) > 1.5) throw new Error(cfg.id + ': phó bản ' + m.days + ' ngày ghi ~' + n + ' từ/ngày, thật ' + real.toFixed(1)); }
  const units = cfg.units.map((u) => ({ ...u, words: words.filter((w) => w.unit === u.id).map((w) => w.id), grammar: grammar.filter((g) => g.unit === u.id).map((g) => g.id) }));
  units.forEach((u) => { if (!u.words.length) throw new Error(cfg.id + ': chặng rỗng ' + u.id); });
  // A13: emoji Unicode 13+ hiện ô vuông trên máy cũ
  const NEW_EMOJI = /[\u{1FAA8}-\u{1FAFF}\u{1F6D6}-\u{1F6DF}\u{1FAC3}-\u{1FACF}\u{1F90C}\u{1F972}\u{1F977}\u{1F978}\u{1F9A3}\u{1F9A4}\u{1F9AB}-\u{1F9AD}\u{1F9CB}\u{1FA74}\u{1FA83}-\u{1FA86}\u{1FA96}-\u{1FAA8}]/u;
  const allE = [...(game.theme.builds || []).map((b) => b.emoji), ...(game.theme.patrons || []), ...words.map((w) => w.emoji)];
  const bad = allE.filter((e) => e && NEW_EMOJI.test(e));
  if (bad.length) throw new Error(cfg.id + ': emoji quá mới, máy cũ hiện ô vuông: ' + bad.join(' '));

  const story = game.story.map((ch) => ({
    title: ch.title,
    lines: ch.lines.map((l) => {
      if (!game.chars[l.who]) throw new Error('Nhân vật lạ: ' + l.who);
      if (l.choices) { if (l.choices.filter((c) => c.ok).length !== 1) throw new Error('Mỗi lượt chọn phải có đúng 1 câu đúng: ' + ch.title); return { who: l.who, choices: l.choices.map((c) => ({ text: c.zh, roman: sp(c.zh), mean: c.vi, ...(c.ok ? { ok: true } : {}) })) }; }
      return { who: l.who, text: l.zh, roman: sp(l.zh), mean: l.vi };
    }),
  }));

  const course = {
    schema: 2, id: cfg.id, lang: 'zh', langName: 'Tiếng Trung', track: cfg.track, level: cfg.level, title: cfg.title,
    world: cfg.world, subtitle: cfg.subtitle, source: cfg.source,
    speech: { tts: 'zh-CN', asr: 'zh-CN' }, dataVer: cfg.dataVer || 1, script: { romanName: 'pinyin', tones: true, bigText: true },
    modes: cfg.modes, toneIntro: TONE_INTRO, theme: game.theme, chars: game.chars, story,
    units, words, grammar,
    exam: { title: cfg.examTitle, note: cfg.examNote, minutes: 40, total: 200, pass: 120, sections: cfg.exam || EXAM_SECTIONS },
  };
  fs.writeFileSync(path.join(root, 'data', cfg.id + '.json'), JSON.stringify(course));
  if (process.env.DUMP) {
    const dump = [...words.map((w) => `${w.text}\t${w.roman.join(' ')}\t${w.ex.text}\t${w.ex.roman}`), ...grammar.flatMap((g) => [...g.ex.map((e) => `${e.text}\t${e.roman}`), ...g.drills.map((d) => d.type === 'order' ? d.tokens.map((t) => t.text + ':' + t.roman).join(' | ') : `${d.text}\t${d.roman}`)]), ...story.flatMap((c) => c.lines.flatMap((l) => l.choices ? l.choices.map((x) => `  > ${x.text}\t${x.roman}`) : [`${l.text}\t${l.roman}`]))];
    fs.writeFileSync(path.join(process.env.DUMP, cfg.id + '-pinyin.txt'), dump.join('\n'));
  }
  console.log('OK', cfg.id, words.length, 'từ,', grammar.length, 'ngữ pháp,', units.length, 'chặng,', story.length, 'chương truyện');
}

// Sổ lỗi A16: soát cú pháp mọi file js/ theo kiểu module (node --check trên .js không bắt lỗi ESM)
for (const fn of fs.readdirSync(path.join(ROOT_JS(), ''))) {
  if (!fn.endsWith('.js')) continue;
  try { execFileSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(path.join(ROOT_JS(), fn)), stdio: ['pipe', 'ignore', 'pipe'] }); }
  catch (e) { console.error('LỖI CÚ PHÁP js/' + fn + '\n' + String(e.stderr || e.message).slice(0, 600)); process.exit(1); }
}
console.log('OK cú pháp js/');
// Sổ lỗi A17: mọi chữ Hán trong zh-hsk1-game.json (cả tên đồ, biển hiệu) phải thuộc HSK1, trừ tên riêng
{
  const dir = path.join(ROOT_JS(), '..', 'tools');
  const ok = new Set([...fs.readFileSync(path.join(dir, 'hsk1-chinh-thuc.tsv'), 'utf8'), ...'小美王李明北京越南阿龙帅']);
  const bad = [...new Set([...fs.readFileSync(path.join(dir, 'zh-hsk1-game.json'), 'utf8')].filter((ch) => /\p{Script=Han}/u.test(ch) && !ok.has(ch)))];
  if (bad.length) { console.error('LỖI: chữ ngoài HSK1 trong zh-hsk1-game.json: ' + bad.join(' ')); process.exit(1); }
  console.log('OK chữ HSK1 trong game.json');
}
function ROOT_JS() { return path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'js'); }
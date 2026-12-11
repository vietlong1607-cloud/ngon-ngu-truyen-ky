// Sinh data/<khoá>.json từ file nguồn trong tools/: <khoá>-tu.txt + <khoá>-nguphap.json + <khoá>-game.json
// Chạy: set PINYIN_PRO=<đường dẫn node_modules/pinyin-pro>  rồi  node tools/build-data.mjs
// Thêm khoá mới: viết 3 file nguồn, thêm 1 mục vào COURSES bên dưới, khai trong data/index.json.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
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
    { n: 3, name: 'Thanh 3 ˇ', shape: [2, 1, 4], vi: 'Xuống THẤP rồi hơi lên, giọng trầm. Gần thanh hỏi. Đi trước thanh 3 khác thì đọc thành thanh 2.', ex: { text: '马', roman: 'mǎ', mean: 'ngựa' } },
    { n: 4, name: 'Thanh 4 ˋ', shape: [5, 1], vi: 'Rơi MẠNH từ cao xuống thấp, dứt khoát như ra lệnh. Gần thanh huyền nhưng gắt hơn.', ex: { text: '骂', roman: 'mà', mean: 'mắng' } },
    { n: 0, name: 'Thanh nhẹ', shape: [3, 3], vi: 'Đọc nhẹ và ngắn, không dấu: 吗 ma, 的 de, 爸爸 bà ba.', ex: { text: '吗', roman: 'ma', mean: '(hỏi)' } },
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
    id: 'zh-hsk1', count: 150, title: 'HSK 1', level: 1, track: 'giaotiep',
    world: 'Ngõ nhỏ Thượng Hải', subtitle: '150 từ · 22 điểm ngữ pháp · 4 thanh điệu',
    source: 'Danh sách từ HSK 2.0 cấp 1 (150 từ), đối chiếu github.com/clem109/hsk-vocabulary',
    examTitle: 'Trùm cuối: Thi thử HSK 1', examNote: 'Theo dạng đề HSK 1 thật',
    units: [
      { id: 'u1', title: 'Chào hỏi & con số', icon: '👋', color: '#ff6b6b', desc: 'Chào, cảm ơn, xin lỗi, đếm 0–10' },
      { id: 'u2', title: 'Gia đình & bạn bè', icon: '👨‍👩‍👧', color: '#ffa94d', desc: 'Giới thiệu bản thân, người thân' },
      { id: 'u3', title: 'Thời gian & thời tiết', icon: '🕗', color: '#ffd43b', desc: 'Giờ, ngày, thứ, nóng lạnh' },
      { id: 'u4', title: 'Ăn uống & mua sắm', icon: '🛒', color: '#69db7c', desc: 'Gọi món, hỏi giá, mua đồ' },
      { id: 'u5', title: 'Đi lại & nơi chốn', icon: '🚕', color: '#4dabf7', desc: 'Ở đâu, đi bằng gì' },
      { id: 'u6', title: 'Sinh hoạt hằng ngày', icon: '📺', color: '#b197fc', desc: 'Học, làm, xem, nghe, gọi điện' },
    ],
    pic: '爸爸 妈妈 儿子 老师 学生 医生 菜 茶 吃 出租车 打电话 电脑 电视 电影 狗 猫 飞机 火车站 米饭 苹果 水 书 衣服 椅子 医院 学校 商店 饭馆 下雨 冷 热 睡觉 看 听 写 钱 一 二 三 四 五 六 七 八 九 十 零 大 小 爱 高兴 中国 家 人 月 日 我们 说话 买 坐',
    modes: [
      { days: 7, name: 'Ác Mộng', stars: 3, hours: '1,5–2 giờ/ngày', xp: 2, note: 'Cày gắt: ~25 từ mới mỗi ngày. Đủ để thi thử đạt, phát âm chưa thật chắc.' },
      { days: 14, name: 'Anh Hùng', stars: 2, hours: '45–60 phút/ngày', xp: 1.5, note: 'Cân bằng: ~12 từ/ngày, có thời gian sửa thanh điệu.' },
      { days: 21, name: 'Lữ Khách', stars: 1, hours: '30 phút/ngày', xp: 1, note: 'Nhẹ nhàng: ~8 từ/ngày, nhớ lâu nhất.' },
    ],
  },
  {
    id: 'zh-cx1', count: 96, title: 'Công xưởng 1', level: 1, track: 'congxuong',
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
    if ([...text].filter(isHan).length !== sy.length) throw new Error('Số âm tiết lệch: ' + line);
    return { id: 'w' + (k + 1), unit: 'u' + unit, text, roman: sy, tones: sy.map(toneOf), mean, emoji, ...(PIC.has(text) ? { pic: true } : {}), ex: { text: exText, roman: sp(exText), mean: exMean } };
  });
  if (words.length !== cfg.count) throw new Error(cfg.id + ': phải đủ ' + cfg.count + ' từ, đang có ' + words.length);
  const dupE = words.map((w) => w.emoji).filter((e, i, a) => a.indexOf(e) !== i);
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
    speech: { tts: 'zh-CN', asr: 'zh-CN' }, script: { romanName: 'pinyin', tones: true, bigText: true },
    modes: cfg.modes, toneIntro: TONE_INTRO, theme: game.theme, chars: game.chars, story,
    units, words, grammar,
    exam: { title: cfg.examTitle, note: cfg.examNote, minutes: 40, total: 200, pass: 120, sections: EXAM_SECTIONS },
  };
  fs.writeFileSync(path.join(root, 'data', cfg.id + '.json'), JSON.stringify(course));
  if (process.env.DUMP) {
    const dump = [...words.map((w) => `${w.text}\t${w.roman.join(' ')}\t${w.ex.text}\t${w.ex.roman}`), ...grammar.flatMap((g) => [...g.ex.map((e) => `${e.text}\t${e.roman}`), ...g.drills.map((d) => d.type === 'order' ? d.tokens.map((t) => t.text + ':' + t.roman).join(' | ') : `${d.text}\t${d.roman}`)]), ...story.flatMap((c) => c.lines.flatMap((l) => l.choices ? l.choices.map((x) => `  > ${x.text}\t${x.roman}`) : [`${l.text}\t${l.roman}`]))];
    fs.writeFileSync(path.join(process.env.DUMP, cfg.id + '-pinyin.txt'), dump.join('\n'));
  }
  console.log('OK', cfg.id, words.length, 'từ,', grammar.length, 'ngữ pháp,', units.length, 'chặng,', story.length, 'chương truyện');
}

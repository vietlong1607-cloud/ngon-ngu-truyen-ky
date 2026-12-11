// Sinh data/zh-hsk1.json từ zh-hsk1-tu.txt + zh-hsk1-nguphap.json
// Chạy: E:\Claude-LamViec\tools\node\node.exe tools\build-data.mjs  (cần pinyin-pro trong NODE_PATH hoặc node_modules)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ppPath = process.env.PINYIN_PRO || 'pinyin-pro';
const { pinyin } = require(ppPath);

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'));
const root = path.resolve(here, '..');
const src = fs.readFileSync(path.join(here, 'zh-hsk1-tu.txt'), 'utf8');
const grammarSrc = JSON.parse(fs.readFileSync(path.join(here, 'zh-hsk1-nguphap.json'), 'utf8'));

const TONE_MARKS = { 'āēīōūǖ': 1, 'áéíóúǘ': 2, 'ǎěǐǒǔǚ': 3, 'àèìòùǜ': 4 };
function toneOf(syl) {
  for (const [chars, n] of Object.entries(TONE_MARKS)) for (const c of syl) if (chars.includes(c)) return n;
  return 0; // thanh nhẹ
}
const isHan = (c) => /\p{Script=Han}/u.test(c);
// Từ điển ưu tiên (đúng thanh nhẹ chuẩn HSK); pinyin-pro chỉ dùng cho chữ ngoài từ điển và cho 不/一 (biến điệu)
const DICT = new Map();
const EXTRA = { 哪儿: 'nǎr', 你们: 'nǐ men', 他们: 'tā men', 好吃: 'hǎo chī', 好喝: 'hǎo hē', 汉字: 'hàn zì', 吃饭: 'chī fàn', 做饭: 'zuò fàn', 这个: 'zhè ge', 那个: 'nà ge', 一些: 'yì xiē', 下面: 'xià mian', 了: 'le', 号: 'hào', 两: 'liǎng', 王: 'wáng', 李: 'lǐ', 国: 'guó', 天: 'tiān', 见: 'jiàn' };
function sentencePinyin(text) {
  const chars = [...text];
  const auto = pinyin(text, { type: 'array', toneType: 'symbol' });
  if (auto.length !== chars.length) throw new Error('pinyin lệch độ dài: ' + text);
  const perChar = auto;
  const out = [];
  for (let i = 0; i < chars.length;) {
    if (!isHan(chars[i])) { out.push(chars[i]); i++; continue; }
    let hit = null;
    for (let len = 3; len >= 1; len--) {
      const s = chars.slice(i, i + len).join('');
      if (s.length === len && DICT.has(s) && !(len === 1 && (s === '不' || s === '一'))) { hit = [s, DICT.get(s)]; break; }
    }
    if (hit) { out.push(hit[1]); i += [...hit[0]].length; }
    else { out.push(perChar[i]); i++; }
  }
  const arr = out;
  return arr.join(' ').replace(/\s+([，。？！、,.?!])/g, '$1').replace(/[，]/g, ', ').replace(/[。]/g, '.').replace(/[？]/g, '?').replace(/[！]/g, '!').replace(/\s+/g, ' ').trim();
}

const UNITS = [
  { id: 'u1', title: 'Chào hỏi & con số', icon: '👋', color: '#ff6b6b', desc: 'Chào, cảm ơn, xin lỗi, đếm 0–10' },
  { id: 'u2', title: 'Gia đình & bạn bè', icon: '👨‍👩‍👧', color: '#ffa94d', desc: 'Giới thiệu bản thân, người thân' },
  { id: 'u3', title: 'Thời gian & thời tiết', icon: '🕗', color: '#ffd43b', desc: 'Giờ, ngày, thứ, nóng lạnh' },
  { id: 'u4', title: 'Ăn uống & mua sắm', icon: '🛒', color: '#69db7c', desc: 'Gọi món, hỏi giá, mua đồ' },
  { id: 'u5', title: 'Đi lại & nơi chốn', icon: '🚕', color: '#4dabf7', desc: 'Ở đâu, đi bằng gì' },
  { id: 'u6', title: 'Sinh hoạt hằng ngày', icon: '📺', color: '#b197fc', desc: 'Học, làm, xem, nghe, gọi điện' },
];

for (const [k, v] of Object.entries(EXTRA)) DICT.set(k, v);
for (const line of src.split(/\r?\n/)) { if (!line.trim() || line.startsWith('#')) continue; const p = line.split('|'); DICT.set(p[1], p[2].trim()); }
const PIC = new Set('爸爸 妈妈 儿子 老师 学生 医生 菜 茶 吃 出租车 打电话 电脑 电视 电影 狗 猫 飞机 火车站 米饭 苹果 水 书 衣服 椅子 医院 学校 商店 饭馆 下雨 冷 热 睡觉 看 听 写 钱 一 二 三 四 五 六 七 八 九 十 零 大 小 爱 高兴 中国 家 人 月 日 我们 说话 买 坐'.split(' '));
const words = [];
let n = 0;
for (const line of src.split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [unit, text, roman, mean, emoji, exText, exMean] = line.split('|');
  n++;
  const sy = roman.trim().split(/\s+/);
  words.push({
    id: 'w' + n, unit: 'u' + unit, text, roman: sy, tones: sy.map(toneOf), mean, emoji, ...(PIC.has(text) ? { pic: true } : {}),
    ex: { text: exText, roman: sentencePinyin(exText), mean: exMean },
  });
  if ([...text].filter(isHan).length !== sy.length) throw new Error('Số âm tiết lệch: ' + line);
}
if (words.length !== 150) throw new Error('Phải đủ 150 từ, đang có ' + words.length);

const grammar = grammarSrc.map((g) => ({
  id: g.id, unit: 'u' + g.day, title: g.title, pattern: g.pattern, explain: g.explain,
  ex: g.ex.map(([t, m]) => ({ text: t, roman: sentencePinyin(t), mean: m })),
  drills: g.drills.map((d) => d.t === 'order'
    ? { type: 'order', tokens: (() => { const full = sentencePinyin(d.tokens.join('')).replace(/[,.?!]/g, ' ').split(' ').filter(Boolean); let k = 0; return d.tokens.map((t) => { const n = [...t].filter((c) => /\p{Script=Han}/u.test(c)).length; const r = full.slice(k, k + n); k += n; return { text: t, roman: r.length === n && n > 0 ? r.join(' ') : sentencePinyin(t) }; }); })(), mean: d.vi }
    : { type: 'fill', text: d.text, options: d.opts, answer: d.a, mean: d.vi, roman: sentencePinyin(d.text.replace('___', d.a)) }),
}));

const units = UNITS.map((u) => ({
  ...u,
  words: words.filter((w) => w.unit === u.id).map((w) => w.id),
  grammar: grammar.filter((g) => g.unit === u.id).map((g) => g.id),
}));

const course = {
  schema: 1,
  id: 'zh-hsk1',
  lang: 'zh',
  langName: 'Tiếng Trung',
  level: 1,
  title: 'HSK 1',
  world: 'Thế giới 1 · Làng Khởi Đầu',
  subtitle: '150 từ · 22 điểm ngữ pháp · 4 thanh điệu',
  source: 'Danh sách từ HSK 2.0 cấp 1 (150 từ), đối chiếu github.com/clem109/hsk-vocabulary',
  speech: { tts: 'zh-CN', asr: 'zh-CN' },
  script: { romanName: 'pinyin', tones: true, bigText: true },
  modes: [
    { days: 7, name: 'Ác Mộng', stars: 3, hours: '1,5–2 giờ/ngày', xp: 2, note: 'Cày gắt: ~25 từ mới mỗi ngày. Đủ để thi thử đạt, phát âm chưa thật chắc.' },
    { days: 14, name: 'Anh Hùng', stars: 2, hours: '45–60 phút/ngày', xp: 1.5, note: 'Cân bằng: ~12 từ/ngày, có thời gian sửa thanh điệu.' },
    { days: 21, name: 'Lữ Khách', stars: 1, hours: '30 phút/ngày', xp: 1, note: 'Nhẹ nhàng: ~8 từ/ngày, nhớ lâu nhất.' },
  ],
  toneIntro: {
    title: 'Bí kíp 4 thanh điệu',
    tones: [
      { n: 1, name: 'Thanh 1 ˉ', shape: [5, 5], vi: 'Cao và NGANG, kéo dài đều như hát một nốt cao. Gần giống thanh ngang tiếng Việt nhưng cao hơn.', ex: { text: '妈', roman: 'mā', mean: 'mẹ' } },
      { n: 2, name: 'Thanh 2 ˊ', shape: [3, 5], vi: 'Đi LÊN từ giữa lên cao, như khi hỏi lại "hả?". Gần thanh sắc.', ex: { text: '麻', roman: 'má', mean: 'gai' } },
      { n: 3, name: 'Thanh 3 ˇ', shape: [2, 1, 4], vi: 'Xuống THẤP rồi hơi lên, giọng trầm. Gần thanh hỏi. Đi trước thanh 3 khác thì đọc thành thanh 2.', ex: { text: '马', roman: 'mǎ', mean: 'ngựa' } },
      { n: 4, name: 'Thanh 4 ˋ', shape: [5, 1], vi: 'Rơi MẠNH từ cao xuống thấp, dứt khoát như ra lệnh. Gần thanh huyền nhưng gắt hơn.', ex: { text: '骂', roman: 'mà', mean: 'mắng' } },
      { n: 0, name: 'Thanh nhẹ', shape: [3, 3], vi: 'Đọc nhẹ và ngắn, không dấu: 吗 ma, 的 de, 爸爸 bà ba.', ex: { text: '吗', roman: 'ma', mean: '(hỏi)' } },
    ],
    drill: [
      ['妈', 'mā'], ['麻', 'má'], ['马', 'mǎ'], ['骂', 'mà'],
      ['八', 'bā'], ['拔', 'bá'], ['把', 'bǎ'], ['爸', 'bà'],
      ['衣', 'yī'], ['姨', 'yí'], ['椅', 'yǐ'], ['意', 'yì'],
      ['汤', 'tāng'], ['糖', 'táng'], ['躺', 'tǎng'], ['烫', 'tàng'],
      ['书', 'shū'], ['熟', 'shú'], ['鼠', 'shǔ'], ['树', 'shù'],
    ],
  },
  units,
  words,
  grammar,
  exam: {
    title: 'Trùm cuối: Thi thử HSK 1',
    minutes: 40,
    total: 200,
    pass: 120,
    sections: [
      { name: 'Nghe 1 · Nghe từ, chọn hình', kind: 'listen-emoji', count: 5 },
      { name: 'Nghe 2 · Nghe từ, chọn chữ', kind: 'listen-text', count: 5 },
      { name: 'Nghe 3 · Nghe câu, chọn nghĩa', kind: 'listen-sentence', count: 5 },
      { name: 'Nghe 4 · Nghe câu, chọn câu đúng', kind: 'listen-sentence-text', count: 5 },
      { name: 'Đọc 1 · Nhìn hình, chọn chữ', kind: 'emoji-text', count: 5 },
      { name: 'Đọc 2 · Đọc chữ, chọn nghĩa', kind: 'text-mean', count: 5 },
      { name: 'Đọc 3 · Điền từ vào câu', kind: 'grammar-fill', count: 5 },
      { name: 'Đọc 4 · Đọc câu, chọn nghĩa', kind: 'sentence-mean', count: 5 },
    ],
  },
};

fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'zh-hsk1.json'), JSON.stringify(course));
console.log('OK', words.length, 'từ,', grammar.length, 'ngữ pháp,', units.length, 'chặng');

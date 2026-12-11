// Ghép bản nháp HSK 1 mới (300 từ) thành tools/zh-hsk1-tu.txt.
// Pinyin LẤY NGUYÊN từ danh sách chính thức (hsk1-chinh-thuc.tsv), chỉ tách âm tiết; không gõ tay.
// Chạy: PINYIN_PRO=<thư mục pinyin-pro> node tools/ghep-hsk1-moi.mjs <file 150 từ cũ>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const { pinyin } = await import(pathToFileURL(path.join(process.env.PINYIN_PRO, 'dist/index.mjs')).href);
const read = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');

const official = new Map();
read(path.join(here, 'hsk1-chinh-thuc.tsv')).split(/\r?\n/).slice(1).filter(Boolean).forEach((l) => { const [h, p] = l.split('\t'); official.set(h, p.split('/')[0]); });
const old = new Map();
read(process.argv[2]).split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#')).forEach((l) => { const p = l.split('|'); old.set(p[1], { mean: p[3], emoji: p[4], ex: p[5], exMean: p[6] }); });

const strip = (s) => s.replace(/[üǖǘǚǜ]/g, 'v').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase();
function splitOfficial(h, off) {
  const flat = off.replace(/[\s’'-]/g, '');
  if (h.length === 1 && !/[\s’'-]/.test(off) && !off.includes('r', 1)) return off; // 1 chữ = 1 âm tiết (谁 shéi, 了 le)
  let auto = pinyin(h, { type: 'array', toneType: 'none', v: true }).map((s) => s.replace(/ü/g, 'v'));
  if (h.endsWith('儿') && !/[’']/.test(off) && flat.endsWith('r') && auto[auto.length - 1] === 'er') auto = [...auto.slice(0, -2), auto[auto.length - 2] + 'r']; // nhi hoá: 哪儿 nǎr
  const out = []; let i = 0;
  for (const a of auto) { const piece = flat.slice(i, i + a.length); if (strip(piece) !== a) return null; out.push(piece); i += a.length; }
  return i === flat.length ? out.join(' ') : null;
}

const errs = [], lines = [], seen = new Set();
const header = read(path.join(here, 'zh-hsk1-draft.txt')).split(/\r?\n/);
for (const l of header) {
  if (!l.trim() || l.startsWith('#')) continue;
  const p = l.split('|'); const [unit, h] = p;
  if (seen.has(h)) errs.push('Trùng: ' + h); seen.add(h);
  if (!official.has(h)) { errs.push('Không có trong danh sách chính thức: ' + h); continue; }
  const py = splitOfficial(h, official.get(h)); if (!py) { errs.push('Không tách được pinyin: ' + h + ' ' + official.get(h)); continue; }
  let d;
  if (p.length === 2) { d = old.get(h); if (!d) { errs.push('Thiếu nội dung (không có ở bản cũ): ' + h); continue; } }
  else if (p.length === 6) d = { mean: p[2], emoji: p[3], ex: p[4], exMean: p[5] };
  else { errs.push('Dòng sai số cột: ' + l); continue; }
  if (!d.ex.includes(h.replace('儿', '')) && !d.ex.includes(h)) errs.push('Câu mẫu không chứa từ: ' + h + ' / ' + d.ex);
  lines.push([unit, h, py, d.mean, d.emoji, d.ex, d.exMean].join('|'));
}
for (const h of official.keys()) if (!seen.has(h)) errs.push('Thiếu từ chính thức: ' + h);

// Chữ trong câu mẫu nằm ngoài 300 từ cấp 1 (cảnh báo, không chặn: tên riêng được phép)
const allowed = new Set([...official.keys()].join(''));
const NAMES = new Set([...'小美王李明北京越南']);
const outside = new Map();
for (const l of lines) { const ex = l.split('|')[5]; for (const ch of ex) if (/\p{Script=Han}/u.test(ch) && !allowed.has(ch) && !NAMES.has(ch)) outside.set(ch, (outside.get(ch) || []).concat(l.split('|')[1])); }

if (errs.length) { console.log('LỖI:\n' + errs.join('\n')); process.exit(1); }
const out = ['# HSK 1 theo đại cương HSK 3.0 mới nhất: 《中文水平考试 HSK考试大纲》, CTI / 中外语言交流合作中心, phát hành 11/2025, áp dụng 7/2026 (thi chính thức từ 13/12/2026). 300 từ.',
  '# Pinyin lấy nguyên từ danh sách chính thức (tools/hsk1-chinh-thuc.tsv, đã đối 2 nguồn: PDF chính thức + studycli 300/300 khớp). Do tools/ghep-hsk1-moi.mjs sinh ra từ zh-hsk1-draft.txt, đừng sửa tay file này.',
  '# Cột: chặng | chữ Hán | pinyin | nghĩa Việt | emoji | câu ví dụ | nghĩa câu ví dụ', ...lines];
fs.writeFileSync(path.join(here, 'zh-hsk1-tu.txt'), out.join('\n') + '\n');
console.log('OK ' + lines.length + ' từ. Chữ ngoài cấp 1 trong câu mẫu: ' + ([...outside].map(([c, w]) => c + '(' + w.join(',') + ')').join(' ') || 'không có'));

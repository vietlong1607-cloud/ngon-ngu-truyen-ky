// Nhân vật của người chơi (spec 001 US1): vẽ bằng SVG, đổi được giới, tóc, màu tóc, da, trang phục, tính cách.
// Một hình dùng chung cho sạp, hồ sơ, tủ đồ, bạn bè. Màu chỉ lấy trong bảng của game.
export const SKIN = ['#F2D3B6', '#E6BD98', '#CF9C74', '#A5714B'];
export const HAIRC = [
  { c: '#1E1612', n: 'Đen' }, { c: '#47291A', n: 'Nâu hạt dẻ' }, { c: '#6B3520', n: 'Nâu đỏ' },
  { c: '#8A5A2E', n: 'Nâu đồng' }, { c: '#5A524C', n: 'Khói' },
];
export const HAIR = {
  f: ['Dài thẳng', 'Đuôi ngựa', 'Búi cao', 'Ngắn bob'],
  m: ['Ngắn gọn', 'Rẽ ngôi', 'Vuốt dựng', 'Xoăn nhẹ'],
};
export const OUTFIT = [
  { n: 'Áo bà ba', top: '#F3E6CA', bot: '#2A1E17' },
  { n: 'Sơ mi đi chợ', top: '#2F6B5A', bot: '#E2CBA1' },
  { n: 'Áo đỏ may mắn', top: '#A8322A', bot: '#3C2C21' },
];
// Tính cách: đổi lời A Long nói với mình + 1 thưởng nhỏ (spec FR-004, anh Long chốt 2A)
export const PERS = [
  { k: 'cham', n: 'Chịu khó', d: 'Học đều mỗi ngày, A Long hay khen sự bền bỉ', perk: 'Thưởng: +20 tệ mỗi bài ngày học xong', brow: 0,
    hi: 'Nhìn là biết người chịu khó rồi.', night: 'Người chịu khó như em thì 10 phút là xong bài, làm luôn nhé!', tip: 'Học đều từng ngày là giỏi nhanh nhất đấy, em giữ chuỗi tốt lắm.' },
  { k: 'lem', n: 'Lém lỉnh', d: 'Nói chuyện vui, A Long hay trêu đùa', perk: 'Thưởng: +1 tệ mỗi câu đúng khi chuỗi đúng từ 5', brow: 1,
    hi: 'Mặt lém thế này chắc mặc cả giỏi lắm đây!', night: 'Trốn bài à? Anh đếm đến 3 là em mở sạp nhé, 1… 2…', tip: 'Đúng liền 5 câu là anh thưởng thêm, thử phá kỷ lục xem!' },
  { k: 'hien', n: 'Hiền hậu', d: 'Khách quý mến, A Long nói nhẹ nhàng', perk: 'Thưởng: +3 tệ mỗi khách mua', brow: 2,
    hi: 'Em hiền thế này khách nào cũng quý.', night: 'Không vội đâu, học một bài nhẹ rồi nghỉ em nhé.', tip: 'Khách quý em lắm, mỗi người mua là em có thêm chút lời.' },
  { k: 'sanh', n: 'Sành điệu', d: 'Mê đồ đẹp, A Long hay rủ đi xem hàng mới', perk: 'Thưởng: quay trùng đồ được thêm 1 mảnh', brow: 3,
    hi: 'Gu ăn mặc của em chắc hút khách lắm.', night: 'Học xong bài tối nay là có vé quay đồ mới đấy, đi em!', tip: 'Hàng mới về đẹp lắm, có vé thì ghé vòng quay xem nhé.' },
];export const DEFAULT_ME = { g: 'f', h: 0, hc: 1, s: 1, o: 0, p: 0 };

// màu áo theo bậc món đang mặc: đồ quý hiện thẳng lên người
const TIER_TOP = { r: { top: '#2F6B5A', trim: '#E2CBA1' }, e: { top: '#A8322A', trim: '#E9D3A6' }, l: { top: '#221915', trim: '#D8BC8E' } };

function hairBack(g, h, c) {
  if (g === 'f') return [
    `<path d="M35 52C33 20 87 20 85 52L90 146Q60 156 30 146Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M80 40C98 52 98 92 86 118C84 96 80 72 74 56Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<circle cx="60" cy="21" r="12" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/><circle cx="56" cy="18" r="4" fill="#fff" opacity=".08"/>`,
    `<path d="M35 54C33 22 87 22 85 54L87 84Q60 92 33 84Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
  ][h];
  return [``, ``, ``, `<path d="M36 52C33 26 87 26 84 52L84 64Q60 60 36 64Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`][h];
}
function hairFront(g, h, c) {
  // nắp tóc phủ đỉnh đầu: không lộ vệt da trên đầu
  const cap = `<path d="M37.5 44C36 16 84 16 82.5 44C74 33 46 33 37.5 44Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`;
  return cap + hairFront0(g, h, c);
}
function hairFront0(g, h, c) {
  if (g === 'f') return [
    `<path d="M37 50C38 26 82 24 84 48C76 37 63 35 55 41C49 45 43 47 37 50Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M37 48C38 25 82 25 83 48C70 38 50 38 37 48Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M37 49C38 27 82 27 83 49C72 40 48 40 37 49Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M36 52C36 26 84 26 84 52C80 44 76 42 72 44C66 40 54 40 48 44C44 42 40 44 36 52Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
  ][h];
  return [
    `<path d="M37 50C35 25 85 25 83 50C79 40 70 36 60 36S41 40 37 50Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M37 52C35 24 85 24 83 50C76 40 62 34 50 40C44 43 40 47 37 52Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M37 50L36 32L44 36L46 24L53 32L58 20L63 31L70 22L72 34L80 30L83 50C78 40 70 37 60 37S42 40 37 50Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
    `<path d="M37 52C30 40 38 26 46 28C48 20 60 20 63 26C70 20 82 26 80 34C88 38 86 48 83 52C78 42 70 38 60 38S42 42 37 52Z" fill="${c}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`,
  ][h];
}
const MOUTH = ['M54.5 65Q60 69 65.5 65', 'M53 64.5Q60 73 67 64.5Q60 66.5 53 64.5Z', 'M56 65.5Q60 68 64 65.5', 'M54 66Q61 68.5 67 63.5'];
const BROWS = [
  'M47 44.5Q51 43 55 44.5M65 44.5Q69 43 73 44.5',
  'M47 45Q51 42 55 44M65 44Q69 42 73 45',
  'M47 44Q51 45.5 55 44.5M65 44.5Q69 45.5 73 44',
  'M47 45.5L55 43.5M65 43.5L73 45.5',
];

/** look: {g,h,hc,s,o,p}; tier: bậc món đang mặc (c/r/e/l) hoặc rỗng; mode 'full' | 'head' */
export function avatarSVG(look, tier = '', mode = 'full') {
  const L = { ...DEFAULT_ME, ...(look || {}) };
  const sk = SKIN[L.s] || SKIN[1], hc = (HAIRC[L.hc] || HAIRC[0]).c, of = OUTFIT[L.o] || OUTFIT[0];
  const tt = TIER_TOP[tier], top = tt ? tt.top : of.top, trim = tt ? tt.trim : 'rgba(0,0,0,.12)', f = L.g === 'f';
  const skirt = f && L.o === 1;
  const face = `
    <rect x="53" y="68" width="14" height="20" rx="5" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/><rect x="53" y="76" width="14" height="6" fill="#000" opacity=".08"/>
    <ellipse cx="38" cy="55" rx="4" ry="6" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="82" cy="55" rx="4" ry="6" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>
    <ellipse cx="60" cy="52" rx="22" ry="25" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M${f ? '40 60' : '39 58'}Q60 ${f ? 84 : 82} ${f ? '80 60' : '81 58'}" fill="none" stroke="#000" stroke-opacity=".07" stroke-width="3"/>
    <path d="${BROWS[(PERS[L.p] || PERS[0]).brow]}" fill="none" stroke="${hc}" stroke-width="2.2" stroke-linecap="round"/>
    ${L.p === 2 ? '<path d="M48 54Q51 50.5 54 54M66 54Q69 50.5 72 54" fill="none" stroke="#221915" stroke-width="2" stroke-linecap="round"/>' : `<ellipse cx="51" cy="53" rx="2.7" ry="3.4" fill="#221915"/><ellipse cx="69" cy="53" rx="2.7" ry="${L.p === 1 ? 1.2 : 3.4}" fill="#221915"/><circle cx="52" cy="52" r="1" fill="#fff"/>${L.p === 1 ? '' : '<circle cx="70" cy="52" r="1" fill="#fff"/>'}`}
    ${f ? '<path d="M47.5 49.5l-1.5-1.2M72.5 49.5l1.5-1.2" stroke="#221915" stroke-width="1.2" stroke-linecap="round"/>' : ''}
    <path d="M60 56v4.5" stroke="#000" stroke-opacity=".18" stroke-width="1.4" stroke-linecap="round"/>
    <path d="${MOUTH[L.p] || MOUTH[0]}" fill="${L.p === 1 ? '#7A2A22' : 'none'}" stroke="#7A2A22" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="45.5" cy="61" rx="4" ry="2.4" fill="#C9564A" opacity="${f ? 0.28 : 0.12}"/><ellipse cx="74.5" cy="61" rx="4" ry="2.4" fill="#C9564A" opacity="${f ? 0.28 : 0.12}"/>`;
  if (mode === 'head') {
    return tone(`<svg viewBox="22 0 76 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${hairBack(L.g, L.h, hc)}<path d="M30 96C32 84 44 80 60 80S88 84 90 96Z" fill="${top}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>${face}${hairFront(L.g, L.h, hc)}</svg>`);
  }
  const sh = f ? [36, 84] : [31, 89], wa = f ? [42, 78] : [39, 81];
  const qipao = tier === 'l' && f;
  const RIM = 'stroke="#F3E6CA" stroke-opacity=".5" stroke-width="1.6" fill="none" stroke-linecap="round"';
  const legs = skirt
    ? `<rect x="45" y="200" width="12" height="84" rx="5" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/><rect x="63" y="200" width="12" height="84" rx="5" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>
       <path d="M41 156H79L94 214Q60 222 26 214Z" fill="${of.bot}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/><path d="M48 160L40 214M60 160V218M72 160L80 214" stroke="#000" stroke-opacity=".08" stroke-width="2"/><path d="M41 158L28 213" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="5"/>`
    : `<path d="M${wa[0]} 156H${wa[1]}L${wa[1] - 2} 284H62L60 182L58 284H${wa[0] + 2}Z" fill="${tier === 'l' ? '#221915' : of.bot}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>
       <path d="M60 170V182" stroke="#000" stroke-opacity=".2" stroke-width="1.5"/><path d="M${wa[0] + 1} 160L${wa[0] + 3} 282H${wa[0] + 9}L${wa[0] + 8} 160Z" fill="#000" opacity=".14"/><path d="M${wa[1] - 3} 162L${wa[1] - 4.5} 280" ${RIM}/>`;
  // thân: nữ có eo, nam vai rộng thẳng; sườn xám dài tới gối
  const torso = f
    ? `M36 92Q60 82 84 92C84 112 77 122 77 132C77 142 ${qipao ? '84 172 84 214H36C36 172' : '80 150 79 160H41C40 150'} 43 142 43 132C43 122 36 112 36 92Z`
    : `M31 92Q60 82 89 92L81 160H39Z`;
  const shoes = `<path d="M${wa[0] + 1} 283h17v6a3 3 0 0 1-3 3h-17a3 3 0 0 1 3-6zM${wa[1] - 18} 283h17a3 3 0 0 1 3 6v0a3 3 0 0 1-3 3h-17z" fill="#221915"/><path d="M${wa[0] + 4} 285h10M${wa[1] - 14} 285h10" stroke="#F3E6CA" stroke-opacity=".25" stroke-width="1.2" stroke-linecap="round"/>`;
  const arm = (x, s) => `<path d="M${x} 92C${x - 7 * s} 110 ${x - 10 * s} 140 ${x - 9 * s} 168L${x + 2 * s} 169C${x + 1 * s} 142 ${x + 4 * s} 116 ${x + 8 * s} 100Z" fill="${top}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>`;
  const svg = `<svg viewBox="0 -26 120 326" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="me-svg">
    <ellipse cx="54" cy="294" rx="36" ry="5" fill="#000" opacity=".25"/>
    <g transform="translate(60 86) scale(1.32) translate(-60 -86)">${hairBack(L.g, L.h, hc)}</g>
    ${legs}${shoes}
    <path d="${torso}" fill="${top}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>
    ${qipao ? `<path d="M60 92V212" stroke="${trim}" stroke-width="1.4" opacity=".7"/><path d="M48 118c6-8 18-8 24 0-6 4-8 10-12 18-4-8-6-14-12-18z" fill="none" stroke="${trim}" stroke-width="1.6"/>` : ''}
    <path d="M${sh[0]} 92C${sh[0] + 2} 112 ${wa[0] + 2} 130 ${wa[0]} ${qipao ? 212 : 158}L${wa[0] + 10} ${qipao ? 212 : 158}C${wa[0] + 9} 130 ${sh[0] + 9} 110 ${sh[0] + 7} 92Z" fill="#000" opacity=".14"/>
    <path d="M52 90Q60 96 68 90L66 100Q60 103 54 100Z" fill="#000" opacity=".12"/>
    <path d="M${sh[0] + 8} 104Q${sh[0] + 12} 112 ${sh[0] + 9} 120M${sh[1] - 8} 104Q${sh[1] - 12} 112 ${sh[1] - 9} 120M48 ${f ? 134 : 150}Q60 ${f ? 138 : 154} 72 ${f ? 134 : 150}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M52 86L60 98L68 86" fill="none" stroke="${trim}" stroke-width="2.4" stroke-linejoin="round"/>
    ${L.o === 0 && !tier ? `<circle cx="60" cy="112" r="1.6" fill="#8A6143"/><circle cx="60" cy="126" r="1.6" fill="#8A6143"/><circle cx="60" cy="140" r="1.6" fill="#8A6143"/>` : ''}
    ${tt ? `<path d="M${sh[0] + 2} 96Q60 88 ${sh[1] - 2} 96" fill="none" stroke="${trim}" stroke-width="2"/>` : ''}
    <path d="M${sh[1] - 2} 94C${f ? '83 112 77 122 76.5 132' : `${sh[1] - 3} 120 ${wa[1]} 140 ${wa[1] - 0.5} 158`}" ${RIM}/>
    ${arm(sh[1], -1)}
    <path d="M${sh[1] + 2} 96C${sh[1] + 8} 112 ${sh[1] + 10} 140 ${sh[1] + 9.5} 166" ${RIM}/>
    <circle cx="${sh[1] + 3.5}" cy="173" r="6" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/>
    <g class="arm-w" style="transform-origin:${sh[0] + 3}px 96px">${arm(sh[0], 1)}
      <path d="M${sh[0] + 6} 100C${sh[0] + 2} 116 ${sh[0] - 1} 142 ${sh[0]} 168L${sh[0] + 2} 169C${sh[0] + 1} 142 ${sh[0] + 4} 116 ${sh[0] + 8} 100Z" fill="#000" opacity=".16"/>
      <circle cx="${sh[0] - 3.5}" cy="173" r="6" fill="${sk}" stroke="#2A1E17" stroke-width="1.5" stroke-linejoin="round"/></g>
    <g transform="translate(60 86) scale(1.32) translate(-60 -86)">${face}${hairFront(L.g, L.h, hc)}
      <path d="M44 60Q46 70 54 74" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="3" stroke-linecap="round"/>
      <path d="M80 46Q83 56 78 66" ${RIM}/></g>
  </svg>`;
  return tone(svg);
}
// viền cùng tông, đậm hơn màu tô ~35%: hết kiểu "dán sticker" viền đen đều
function tone(s) {
  return s.replace(/fill="(#[0-9A-Fa-f]{6})" stroke="#2A1E17"/g, (m, c) => {
    const n = parseInt(c.slice(1), 16), d = (v) => Math.round(v * 0.62).toString(16).padStart(2, '0');
    return `fill="${c}" stroke="#${d(n >> 16)}${d((n >> 8) & 255)}${d(n & 255)}"`;
  });
}
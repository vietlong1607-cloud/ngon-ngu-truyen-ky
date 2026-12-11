// Bộ biểu tượng nét vẽ (thay emoji trên khung giao diện, giữ emoji trong nội dung bài học)
// Mọi biểu tượng: khung 24, nét currentColor 1.9, đầu nét tròn. Tự gắn qua MutationObserver.
const P = {
  hanger: '<path d="M12 7.2a1.9 1.9 0 1 0-1.9-1.9"/><path d="M12 7.2v1.3L3.4 14.6c-.9.6-.5 2 .6 2h16c1.1 0 1.5-1.4.6-2L12 8.5"/>',
  factory: '<path d="M3 20V10l5 3V10l5 3V6h3l1 4h4v10z"/><path d="M7 16h2M12 16h2M17 16h1"/>',
  cup: '<path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c0 1.5 1.5 1.5 1.5 3M12 3.5c0 1.5 1.5 1.5 1.5 3"/>',
  flame: '<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3.4 2.6-5 3.3-8.4 2 1.2 3.2 3 3.4 5 .8-.6 1.3-1.6 1.4-2.8 1.8 1.6 3.9 3.6 3.9 6.2 0 3.2-2.4 5.6-6 5.6z"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx=".6"/>',
  review: '<path d="M4.5 10a7.6 7.6 0 0 1 13.6-3.3L20 9"/><path d="M20 4v5h-5"/><path d="M19.5 14a7.6 7.6 0 0 1-13.6 3.3L4 15"/><path d="M4 20v-5h5"/>',
  chat: '<path d="M4 5.5h16v10H10l-4.5 3.8V15.5H4z"/><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01" stroke-width="2.6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx=".8"/><path d="M5 12.5V20h14v-7.5M12 8.5V20"/><path d="M12 8.5C10.5 4.5 6.5 5 7.5 7.2c.5 1.1 2.6 1.3 4.5 1.3zM12 8.5c1.5-4 5.5-3.5 4.5-1.3-.5 1.1-2.6 1.3-4.5 1.3z"/>',
  dress: '<path d="M9 2.5l1.2 3.2M15 2.5l-1.2 3.2"/><path d="M10.2 5.7h3.6l.9 3.6L19 20.5H5L9.3 9.3z"/><path d="M9.3 9.3c1.8 1 3.6 1 5.4 0"/><path d="M8 15c2.6 1 5.4 1 8 0"/>',
  wheel: '<circle cx="12" cy="11" r="7.5"/><circle cx="12" cy="11" r="1.6"/><path d="M12 3.5v5.9M12 12.6v5.9M4.5 11h5.9M13.6 11h5.9M6.7 5.7l4.2 4.2M13.1 12.1l4.2 4.2M17.3 5.7l-4.2 4.2M10.9 12.1l-4.2 4.2"/><path d="M8.5 21h7"/>',
  moon: '<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  people: '<circle cx="8.5" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M3 19c.7-3.2 2.8-5 5.5-5s4.8 1.8 5.5 5M14.5 14.3c.6-.2 1.3-.3 2-.3 2.2 0 3.9 1.5 4.5 4.5"/>',
  box: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>',
  scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v1h-4"/><path d="M16 7v11a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18v-1H13v1a2.5 2.5 0 0 0 5 0"/><path d="M7 4a2 2 0 0 0-2 2v11M9 9h4M9 12.5h4"/>',
  brush: '<path d="M18.5 3.5 10 12l2 2 8.5-8.5a1.4 1.4 0 0 0-2-2z"/><path d="M10 12c-2.2-.3-4 1.1-4.2 3.3-.1 1.6-1 2.6-2.3 3.2 3.3 1.2 7.6.4 8.5-4.5z"/>',
  stamp: '<path d="M9.5 3.5h5v4.2c0 1.2 1 1.8 2 2.3h-9c1-.5 2-1.1 2-2.3z"/><rect x="4" y="10" width="16" height="5" rx="1"/><path d="M5.5 19h13"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  ticket: '<path d="M3.5 7.5h17v3a1.8 1.8 0 0 0 0 3.6v3h-17v-3a1.8 1.8 0 0 0 0-3.6z"/><path d="M14 7.5v9.6" stroke-dasharray="1.6 2"/>',
  tools: '<path d="M14.5 6.2a4 4 0 0 0 4.8 5.2l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.6-8.6a4 4 0 0 0-5.2-4.8l2.6 2.6-.6 2.2-2.2.6z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>',
  speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>',
  slow: '<path d="M4 15.5c0-4.2 3.3-7.5 7.5-7.5s7.5 3.3 7.5 7.5z"/><path d="M19 13.5h1.6a1.7 1.7 0 0 0 0-3.4H19M6.5 15.5v2.5M16 15.5v2.5M8.5 11.5l3 3 3-3"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z"/>',
  spark: '<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/><path d="M18.5 16v4M16.5 18h4"/>',
  bolt: '<path d="M13.5 3 5.5 13.5h6L10.5 21l8-10.5h-6z"/>',
  check: '<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>',
  lantern: '<path d="M12 2.5v2M9 4.5h6"/><path d="M8 7c-2.6 1.4-3 8.6 0 10h8c3-1.4 2.6-8.6 0-10z"/><path d="M8 7h8M8 17h8M12 7v10M9.5 7.3c-1 2.8-1 6.6 0 9.4M14.5 7.3c1 2.8 1 6.6 0 9.4"/><path d="M12 17v3.5M10.5 21.5h3"/>',
  plant: '<path d="M6 14.5h12l-1.5 6h-9z"/><path d="M9 14.5V5.5M12 14.5V3.5M15 14.5V6.5"/><path d="M9 8.5 6.5 7M12 7l2.5-1.5M15 10l2.5-1.5"/>',
  umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 3v-.5M12 12v6.5a2 2 0 0 1-4 0"/>',
  cat: '<path d="M5 20V9.5L4 4l4.5 3.2h7L20 4l-1 5.5V20z"/><path d="M9.5 12.5h.01M14.5 12.5h.01" stroke-width="2.6"/><path d="M11 15.5h2l-1 1z"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2"/><path d="M11 18.5h2"/>',
  bed: '<path d="M3 18.5V6M3 14h18v4.5M21 14v-2.5a3 3 0 0 0-3-3h-7V14"/><circle cx="7" cy="10.8" r="1.8"/>',
  shirt: '<path d="M8.5 3.5 3.5 6.5l2 4 2-1V20.5h9V9.5l2 1 2-4-5-3c-.5 1.6-1.9 2.5-3.5 2.5S9 5.1 8.5 3.5z"/>',
  frame: '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="m6.5 16.5 4-4.5 3 3 2-2 2 3.5"/><circle cx="15.5" cy="8.5" r="1.3"/>',
  trophy: '<path d="M7.5 3.5h9V9a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4.5c0 3 1.2 4.5 3.3 4.7M16.5 5.5h3c0 3-1.2 4.5-3.3 4.7M12 13.5v4M8.5 20.5h7l-.8-3H9.3z"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10a4.2 4.2 0 0 1 7.5-2.6A4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  skull: '<path d="M5 11a7 7 0 0 1 14 0c0 2.4-1.1 3.6-2.5 4.4V19h-9v-3.6C6.1 14.6 5 13.4 5 11z"/><circle cx="9.3" cy="11" r="1.6"/><circle cx="14.7" cy="11" r="1.6"/><path d="M10.5 19v-2.2M13.5 19v-2.2"/>',
  swords: '<path d="M4 4l10 10M14.5 11l-3.5 3.5M12 16l-2 2M4 4h3.5L17 13.5M20 4 10 14M9.5 11l3.5 3.5M12 16l2 2M20 4h-3.5L7 13.5M5 19l2-2M19 19l-2-2"/>',
  clip: '<rect x="5" y="4.5" width="14" height="16.5" rx="1.5"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M18 6.5l1.5-1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  ask: '<path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.3-1.2 1-1.2 1.8v.9"/><path d="M12 18h.01" stroke-width="2.8"/>',
  tag: '<path d="M3.5 12.5V4.5h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.5"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  truck: '<path d="M2.5 6.5h11v10h-11zM13.5 9.5h4l3 3.5v3.5h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  bag: '<path d="M5 8h14l-1 12.5H6z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6.5 7-2.8 0-4.4-1.6-5.7-4l-1.6-3a1.4 1.4 0 0 1 2.4-1.4L8 14.5"/>',
  shake: '<path d="M2.5 11 6 7.5l3 1 3-2 4.5 4.5M21.5 11 18 7.5l-3 .5"/><path d="M8 12.5l2.5 2.5M10 11l3.5 3.5M12.5 10l3 3M6 12.5l5.5 5.5c.8.8 2 .8 2.8 0l3.2-3.2"/>',
  pin: '<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  book: '<path d="M4 5.5c3-1.3 5.7-1 8 .8 2.3-1.8 5-2.1 8-.8V19c-3-1.3-5.7-1-8 .8-2.3-1.8-5-2.1-8-.8zM12 6.3v13.5"/>',
  home: '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  warn: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2h.01" stroke-width="2.4"/>',
  medal: '<path d="M8 3h8l-2.5 6h-3z"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5v5"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
};
// emoji → biểu tượng. Biến thể có/không có FE0F đều bắt.
const MAP = {
  '🏮': 'lantern', '🎍': 'plant', '⛱': 'umbrella', '🐱': 'cat', '🌃': 'moon', '📱': 'phone', '📲': 'phone', '🎫': 'ticket', '🛏': 'bed', '🛌': 'bed',
  '👕': 'shirt', '👚': 'shirt', '🎽': 'shirt', '🖼': 'frame', '🏆': 'trophy', '🥇': 'medal', '🏅': 'medal', '🎖': 'medal', '💛': 'heart', '❤': 'heart', '💀': 'skull', '☠': 'skull', '⚔': 'swords', '📋': 'clip', '📝': 'clip',
  '⏱': 'timer', '⏲': 'timer', '⌛': 'timer', '⏳': 'timer', '➕': 'plus', '❓': 'ask', '❔': 'ask', '🤔': 'ask', '🏷': 'tag', '⭐': 'star', '🌟': 'star', '🚚': 'truck', '🚛': 'truck', '⚙': 'gear', '🛍': 'bag', '🛒': 'bag', '🎒': 'bag',
  '👋': 'hand', '✋': 'hand', '🤝': 'shake', '📍': 'pin', '📌': 'pin', '📚': 'book', '📖': 'book', '📕': 'book', '📘': 'book', '📒': 'book', '🏠': 'home', '🏡': 'home', '🔔': 'bell', '☀': 'sun', '🌞': 'sun', '🌅': 'sun',
  '🕗': 'clock', '⏰': 'clock', '🕐': 'clock', '🕛': 'clock', '✕': 'x', '✖': 'x', '❌': 'x', '🚫': 'x', '⚠': 'warn', '✓': 'check', '✔': 'check', '🗣': 'chat', '💭': 'chat', '🛠': 'tools', '🔧': 'tools', '🔓': 'lock', '🧭': 'target', '💴': 'coin', '🎙': 'mic',
  '🙋‍♀️': 'user', '🙋‍♂️': 'user', '🙋': 'user', '👩': 'user', '👨': 'user', '🧑': 'user', '👧': 'user', '👦': 'user', '👩‍💼': 'user', '🧑‍💼': 'user', '🧑‍🎓': 'user', '👥': 'people', '👫': 'people', '👭': 'people', '👬': 'people',  '🧥': 'hanger', '🏭': 'factory', '🍵': 'cup', '☕': 'cup', '🔥': 'flame', '💰': 'coin', '🔁': 'review', '💬': 'chat',
  '🎙': 'mic', '🎤': 'mic', '👤': 'user', '🎁': 'gift', '👗': 'dress', '🎡': 'wheel', '🌙': 'moon', '🔒': 'lock',
  '🧑‍🤝‍🧑': 'people', '📦': 'box', '📜': 'scroll', '🧩': 'brush', '👹': 'stamp', '🎯': 'target', '🎟': 'ticket',
  '🛠': 'tools', '📅': 'cal', '🔊': 'speaker', '🐢': 'slow', '▶': 'play', '💡': 'bulb', '✅': 'check', '✨': 'spark', '⚡': 'bolt',
};
export const ico = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
const keys = Object.keys(MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const RE = new RegExp(`(${keys.join('|')})️?`, 'gu');
const RT = new RegExp(keys.join('|'), 'u');
// Chỉ đổi emoji trên khung điều khiển, không đụng chữ bài học/lời thoại
// Toàn trang: emoji có trong bảng → biểu tượng nét; emoji khác → bọc .emo nhuộm tông mực (A24/A25)
const EMO = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}]|[\u{1F1E6}-\u{1F1FF}])*)/gu;
const EMT = /\p{Extended_Pictographic}/u;
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'svg', 'SVG']);

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function swapNode(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (t) => {
      const p = t.parentNode;
      if (!p || SKIP.has(p.nodeName) || p.closest('svg,.emo,[data-noico]')) return NodeFilter.FILTER_REJECT;
      return EMT.test(t.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  const hits = [];
  for (let t = walker.nextNode(); t; t = walker.nextNode()) hits.push(t);
  hits.forEach((t) => {
    const span = document.createElement('span');
    span.innerHTML = esc(t.nodeValue).replace(EMO, (m) => {
      const k = m.replace(/\uFE0F/g, '');
      const hit = MAP[m] || MAP[k] || MAP[k + '\uFE0F'];
      return hit ? ico(hit) : `<span class="emo">${m}</span>`;
    });
    t.replaceWith(...span.childNodes);
  });
}
export function iconize(root = document.body) {
  swapNode(root);
}
export function autoIcons(root) {
  iconize(root);
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; queueMicrotask(() => { q = false; iconize(root); }); })
    .observe(root, { childList: true, subtree: true });
}

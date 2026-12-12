// Lưu sẵn app để mở được cả khi mạng yếu. Đổi VERSION mỗi lần cập nhật.
const VERSION = 'tk-v28';
const CORE = ['./', 'index.html', 'css/app.css', 'css/skin-cho.css', 'css/sap-song.css', 'css/pho.css', 'js/pho.js', 'img/canh/pho.webp', 'img/canh/sap.webp', 'js/avatar.js', 'css/fonts.css', 'js/icons.js', 'fonts/Pattaya-latin.woff2', 'fonts/Pattaya-latin-ext.woff2', 'fonts/Pattaya-vietnamese.woff2', 'fonts/Signika-latin.woff2', 'fonts/Signika-latin-ext.woff2', 'fonts/Signika-vietnamese.woff2', 'js/app.js', 'js/store.js', 'js/items.js', 'js/do-hoa.js', 'img/along.jpg', 'img/along-mat.jpg', 'js/market2d.js', 'img/along-full.webp', 'img/sap-1.jpg', 'js/speech.js', 'js/town3d.js', 'vendor/three.min.js', 'vendor/pinyin-pro.js',
  'data/index.json', 'data/zh-hsk1.json', 'data/zh-cx1.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // mạng trước (để luôn có bản mới), mất mạng thì dùng bản lưu
  // A53: yêu cầu mở trang (navigate) không dựng lại được bằng fetch(req, {...}) → trước đây rơi xuống bản lưu cũ. Lấy theo url.
  const req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(e.request, { cache: 'no-cache' });
  // A76: chỉ lưu bản tốt (r.ok), không để trang lỗi 404/503 đè bản lưu. Mạng yếu quá 4 giây mà có bản lưu ĐÚNG phiên bản thì mở bản lưu, mạng về vẫn cập nhật nền.
  const net = fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, cp)); } return r; });
  const slow = new Promise((res) => setTimeout(res, 4000)).then(() => caches.match(e.request)).then((m) => m || net);
  e.respondWith(Promise.race([net, slow]).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

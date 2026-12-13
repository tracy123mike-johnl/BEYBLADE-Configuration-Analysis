/* Beyblade X 練習分析 - Service Worker
   - index.html（頁面本身）：網路優先，離線時才用快取 → 更新後一定拿到新版
   - CDN／字型等外部資源：快取優先 → 離線也能開
   更新程式後若想強制清快取，把 VERSION 改個數字即可。 */
const VERSION = 'v1';
const CACHE = 'beyblade-x-' + VERSION;

self.addEventListener('install', (e) => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('beyblade-x-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin) {
    // 網路優先
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then(m => m || (req.mode === 'navigate' ? caches.match('./index.html') || caches.match('./') : undefined)))
    );
    return;
  }
  // 外部資源：快取優先
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});

// Uses the network when there is one and the last saved copy when there is not, such as in a shop.
const CACHE = 'meal-planner';
const FILES = ['./', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // typefaces do not change, so the saved copy is always good
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request);
    if (saved) return saved;
    const r = await fetch(e.request);
    if (r.ok) cache.put(e.request, r.clone());
    return r;
  })());
  if (url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    const live = fetch(e.request).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
    if (!saved) return live;
    // a weak signal can hang for a long time, so fall back after 3 seconds
    return Promise.race([live, new Promise(done => setTimeout(done, 3000, saved))]).catch(() => saved);
  })());
});

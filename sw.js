// Keeps the hangar working offline once visited. Pages and code: newest first, saved copy if offline. Pictures and fonts: saved copy first.
const V = 'hangar-2.0.1', CORE = ['./', 'index.html', 'css/hangar.css', 'js/app.js', 'js/ui.js', 'js/battle.js', 'js/viewer.js', 'js/data/jets.js', 'js/data/rockets.js', 'js/data/museum.js', 'js/data/sizes.js', 'js/views/home.js', 'js/views/deck.js', 'js/views/museum.js', 'js/views/scale.js', 'js/views/compare.js', 'js/views/play.js', 'js/views/detail.js', 'js/models/kit.js', 'js/models/jets.js', 'js/models/rockets.js', 'js/models/museum.js', 'vendor/three.min.js', 'fonts/orbitron-latin-wght-normal.woff2', 'fonts/exo-2-latin-wght-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('hangar-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const save = (r) => { if (r.ok) { const c = r.clone(); caches.open(V).then((k) => k.put(e.request, c)); } return r; };
  if (/\.(webp|png|jpg|woff2)$/.test(u.pathname)) e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then(save)));
  else e.respondWith(fetch(e.request).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

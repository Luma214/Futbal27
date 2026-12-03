/* Football 27 – service worker
   Vlastné súbory: najprv internet (aby sa updaty prejavili hneď), bez internetu z cache.
   Písma a vlajky: z cache, na pozadí sa obnovia. */
const CACHE = 'f27-v1.6.4';
const CORE = ['./', 'index.html', 'style.css?v=1.6.4', 'util.js?v=1.6.4', 'content.js?v=1.6.4', 'core.js?v=1.6.4', 'sim.js?v=1.6.4', 'features.js?v=1.6.4', 'ui.js?v=1.6.4', 'ui2.js?v=1.6.4', 'ui3.js?v=1.6.4', 'match2.js?v=1.6.4', 'cloud.js?v=1.6.4', 'online.js?v=1.6.4', 'wow.js?v=1.6.4', 'pad.js?v=1.6.4', 'console.js?v=1.6.4', 'intro.js?v=1.6.4', 'music.js?v=1.6.4', 'img/intro-michal.jpg', 'players.json?v=fc27-20260912', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];
const EXT = ['fonts.googleapis.com', 'fonts.gstatic.com', 'flagcdn.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('f27-') && k !== CACHE && k !== 'f27-ext').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (EXT.some(h => url.hostname.endsWith(h))) {
    e.respondWith(caches.open('f27-ext').then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/music/')) return; /* hudba: priamo zo siete (Range požiadavky pre prehrávač) */
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: false }).then(hit => hit || caches.match(req, { ignoreSearch: true })).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined))));
});

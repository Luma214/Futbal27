/* Football 27 – service worker
   Súbory s verziou (?v=): hneď z cache (rýchly štart). index.html: internet max 3,5 s, inak cache.
   Písma a vlajky: z cache, na pozadí sa obnovia. */
const CACHE = 'f27-v1.9.0';
const CORE = ['./', 'index.html', 'style.css?v=1.9.0', 'look.css?v=1.9.0', 'util.js?v=1.9.0', 'content.js?v=1.9.0', 'core.js?v=1.9.0', 'sim.js?v=1.9.0', 'features.js?v=1.9.0', 'ui.js?v=1.9.0', 'faces.js?v=1.9.0', 'ui2.js?v=1.9.0', 'ui3.js?v=1.9.0', 'match2.js?v=1.9.0', 'cloud.js?v=1.9.0', 'online.js?v=1.9.0', 'wow.js?v=1.9.0', 'pad.js?v=1.9.0', 'console.js?v=1.9.0', 'intro.js?v=1.9.0', 'music.js?v=1.9.0', 'look.js?v=1.9.0', 'prog.js?v=1.9.0', 'comp.js?v=1.9.0', 'collect.js?v=1.9.0', 'draft2.js?v=1.9.0', 'polish.js?v=1.9.0', 'sbc2.js?v=1.9.0', 'bulk.js?v=1.9.0', 'gift.js?v=1.9.0', 'fcx.js?v=1.9.0', 'pc.js?v=1.9.0', 'pc.css?v=1.9.0', 'img/bg-p.webp?v=1', 'img/bg-l.webp?v=1', 'img/intro-michal.jpg', 'players.json?v=fc27-20260912', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];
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
  const fromCache = () => caches.match(req, { ignoreSearch: false }).then(hit => hit || caches.match(req, { ignoreSearch: true })).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const save = r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; };
  /* súbory s verziou (?v=) sa nemenia → hneď z cache, bez čakania na internet */
  if (url.search.includes('v=') || /\.(png|jpg|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(save)));
    return;
  }
  /* stránka (index.html): najprv internet, ale najviac 3,5 s – potom z cache (slabý signál) */
  e.respondWith(new Promise(resolve => {
    let done = false;
    const t = setTimeout(() => { fromCache().then(hit => { if (hit && !done) { done = true; resolve(hit); } }); }, 3500);
    fetch(req, { cache: 'no-cache' }).then(save).then(r => { if (!done) { done = true; clearTimeout(t); resolve(r); } })
      .catch(() => fromCache().then(hit => { if (!done) { done = true; clearTimeout(t); resolve(hit || Response.error()); } }));
  }));
});

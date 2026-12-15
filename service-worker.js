// Until We Bloom service worker: makes the game installable and quick to open, and keeps updates clean.
// * All game files of one version are cached together, so you never get a mix of old and new files.
// * A new version downloads in the background; the game then shows "A new version is ready" and switches
//   over only when you tap Update (your progress is in the cloud, so nothing is lost).
// * Supabase (sign-in, saving, live play) is never cached: it always goes to the network.
const BUILD = '__BUILD__';                         // the deploy workflow replaces this with the commit id
const CACHE = 'uwb-' + BUILD;
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './vendor/supabase.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon-180.png',
  './icons/icon-32.png',
  './js/account.js',
  './js/art-home.js',
  './js/art.js',
  './js/biz.js',
  './js/boot.js',
  './js/build.js',
  './js/catalog.js',
  './js/cloud.js',
  './js/config.js',
  './js/cooking.js',
  './js/econ.js',
  './js/events.js',
  './js/florist.js',
  './js/game.js',
  './js/garden.js',
  './js/gfx.js',
  './js/guard.js',
  './js/homes.js',
  './js/house.js',
  './js/iso-art.js',
  './js/anim.js', './js/sky.js', './js/street.js',
  './js/iso.js',
  './js/mart-fp.js',
  './js/love.js',
  './js/mart.js',
  './js/movein.js',
  './js/music.js',
  './js/net.js',
  './js/park.js',
  './js/petshop.js',
  './js/places.js',
  './js/progress.js',
  './js/pwa.js',
  './js/scrapbook.js',
  './js/shops.js',
  './js/store.js',
  './js/supabase-config.js',
  './js/surprise.js',
  './js/town.js',
  './js/townlife.js',
  './js/trips.js',
  './js/trips2.js',
  './js/tripsui.js',
  './js/ui.js',
  './js/welcome.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('uwb-') && k !== CACHE && k !== 'uwb-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'update-now') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // fonts: show the cached copy, refresh it in the background
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('uwb-fonts').then(async c => {
      const hit = await c.match(req);
      const fresh = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || fresh;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;     // Supabase and anything else: straight to the network
  // the game's own files: from this version's cache, falling back to the network
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    try {
      const r = await fetch(req);
      return r;
    } catch (err) {
      if (req.mode === 'navigate') { const page = await c.match('./index.html'); if (page) return page; }
      throw err;
    }
  }));
});

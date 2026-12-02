// Service worker do Em Qual Canal?: dados sempre da rede (com cópia offline), resto com cache.
const V = 'eqc-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return; // YouTube, imagens externas etc. ficam fora
  const isData = u.pathname.includes('/data/');
  const isPage = r.mode === 'navigate';
  if (isData || isPage) {
    // rede primeiro; sem internet, usa a última cópia
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put(isData ? u.pathname : r, c)); }
      return res;
    }).catch(() => caches.match(isData ? u.pathname : r).then(m => m || caches.match('index.html'))));
    return;
  }
  // escudos, ícones: cache primeiro
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok) { const c = res.clone(); caches.open(V).then(ca => ca.put(r, c)); }
    return res;
  })));
});

// guarda o jogo no aparelho para abrir sem internet (a página é atualizada sempre que houver rede)
const CACHE = 'patrulha-neon-v3';
const ARQS = ['./', 'index.html', 'audiowide.woff2', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', '/lib/voltar.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQS))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.endsWith('.apk')) return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); if (r.ok) caches.open(CACHE).then((k) => k.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});

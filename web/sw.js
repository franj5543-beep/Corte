// Corte abre sin conexión. Lo pesado (modelo de voz y motor) se guarda la primera vez que se usa.
const V = 'corte-__VERSION__', BIG = 'corte-pesado-1', SHELL = __LISTA__;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== BIG).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const big = /^\/(lib|models)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(big ? BIG : V), hit = await c.match(e.request, { ignoreSearch: true });
    if (big && hit) return hit;
    try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return r; } catch (x) { if (hit) return hit; throw x; }
  })());
});

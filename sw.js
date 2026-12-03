// تخزين التطبيق والمصحف للعمل بدون نت
const V = 'mushafi-v4';
const SHELL = ['./', 'index.html', 'style.css?v=3', 'app.js?v=3', 'sync.js?v=3', 'firebase-config.js?v=3', 'data/meta.json', 'data/tj/legend.json', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const CACHE_HOSTS = ['cdn.jsdelivr.net', 'api.quran.com', 'verses.quran.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  if (!same && !CACHE_HOSTS.includes(u.hostname)) return; // الصوت والتفسير والمزامنة من النت مباشرة
  const isShell = same && !u.pathname.includes('/data/');
  e.respondWith(caches.open(V).then(async c => {
    const net = () => fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; });
    if (isShell) { try { return await net(); } catch (e) { const hit = await c.match(r); if (hit) return hit; throw e; } }
    const hit = await c.match(r);
    return hit || net();
  }));
});

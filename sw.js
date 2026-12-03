// تخزين التطبيق والمصحف للعمل بدون نت
const V = 'mushafi-v8';
const DATA = 'mushafi-data'; // صفحات المصحف والخطوط — مبتتمسحش مع تحديث التطبيق
const SHELL = ['./', 'index.html', 'style.css?v=7', 'app.js?v=7', 'sync.js?v=5', 'firebase-config.js?v=5', 'data/meta.json', 'data/tj/legend.json', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const DATA_HOSTS = ['cdn.jsdelivr.net', 'verses.quran.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  const pageApi = u.hostname === 'api.quran.com' && u.pathname.includes('/verses/by_page/');
  if (!same && !pageApi && !DATA_HOSTS.includes(u.hostname)) return; // الصوت والتفسير والمزامنة من النت مباشرة
  const isShell = same && !u.pathname.includes('/data/');
  e.respondWith(caches.open(isShell ? V : DATA).then(async c => {
    const net = () => fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; });
    // ملفات التطبيق: من النت الأول عشان التحديثات توصل، بس لو النت بطيء (أكتر من ٣ ثواني) نفتح من النسخة المحفوظة
    if (isShell) {
      const n = net();
      const hit = await c.match(r);
      if (!hit) return n;
      return Promise.race([n.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]);
    }
    const hit = await c.match(r);
    return hit || net();
  }));
});

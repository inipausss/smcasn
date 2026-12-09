// Selalu ambil dari jaringan dulu (update langsung terasa), pakai salinan bila offline.
const NAMA = 'skd';
const FILE = ['./', 'index.html', 'style.css', 'app.js', 'soal.js', 'config.js', 'PlusJakartaSans.woff2', 'manifest.webmanifest', 'icon-192.png'];

addEventListener('install', e => e.waitUntil(caches.open(NAMA).then(c => c.addAll(FILE)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r.url, {cache: 'no-cache'}).then(res => {
    if (res.ok) { const salin = res.clone(); e.waitUntil(caches.open(NAMA).then(c => c.put(r, salin))); }
    return res;
  }).catch(() => caches.match(r, {ignoreSearch: true})));
});

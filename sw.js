// خدمة العمل دون إنترنت: تعرض النسخة المحفوظة فوراً وتحدّثها في الخلفية.
// عند تعديل index.html غيّر رقم النسخة أدناه ليصل التحديث للهاتف.
const CACHE = 'ghanami-v12';
const FONTS = 'ghanami-fonts';   // الخطوط تُحفظ بعد أول تحميل لتظهر بلا إنترنت
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (FONT_HOSTS.includes(u.hostname)) {
    e.respondWith(caches.open(FONTS).then((c) => c.match(e.request).then((hit) => hit ||
      fetch(e.request).then((res) => { c.put(e.request, res.clone()); return res; }).catch(() => hit))));
    return;
  }
  if (u.origin !== location.origin) return;   // طلبات Firebase وغيرها تمرّ مباشرة
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const net = fetch(e.request)
        .then((res) => {
          if (res && res.ok && new URL(e.request.url).origin === location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => cached || caches.match('./index.html'));
      return cached || net;
    })
  );
});

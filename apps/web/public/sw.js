// LuxeJewels service worker.
// - Never caches the API: prices follow the live metal rate, bags and orders are personal.
// - Built files (/assets/*, hashed) and fonts/images: cache first.
// - Pages: network first; with no connection, the cached app shell or offline.html.
const VERSION = 'v1';
const STATIC = `luxe-static-${VERSION}`;
const PAGES = `luxe-pages-${VERSION}`;
const PRECACHE = ['/offline.html', '/favicon.svg', '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.origin === self.location.origin && (url.pathname.startsWith('/assets/') || /\.(?:svg|png|webp|jpg|jpeg|woff2?)$/.test(url.pathname));
const isFont = (url) => url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com';

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.startsWith('/api') || url.port === '5000' || url.hostname.includes('razorpay')) return; // always live

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(PAGES).then((c) => c.put('/', copy)).catch(() => {});
          return res;
        })
        .catch(async () => (await caches.match('/')) || caches.match('/offline.html')),
    );
    return;
  }

  if (isStatic(url) || isFont(url)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(STATIC).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })),
    );
  }
});

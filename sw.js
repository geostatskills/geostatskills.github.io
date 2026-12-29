// GeoStat Institute of Skills - Service Worker (Network-First with Offline Fallback)
const CACHE_NAME = 'geostat-pwa-v1';
const CORE_ASSETS = [
  './',
  'portal.html',
  'courses.html',
  'workshop.html',
  'resources.html',
  'blogs.html',
  'contact.html',
  'assets/css/style.css',
  'assets/js/main.js',
  'assets/img/logo-icon.png',
  'assets/img/logo-wordmark.png',
  'assets/img/pwa-icon-192.png',
  'assets/img/pwa-icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Skip cross-origin dynamic services (Firebase, Auth, Firestore, hits.sh, Google Forms)
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});

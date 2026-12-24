const CACHE = 'times-planet-v8';
const ASSETS = ['./', './index.html', './style.css', './game.js', './install.js', './manifest.webmanifest?v=3', '../assets/times-mark.svg', '../assets/times-mark-180.png?v=3', '../assets/times-mark-192.png?v=3', '../assets/times-mark-512.png?v=3', '../assets/times-mark-maskable-192.png?v=3', '../assets/times-mark-maskable-512.png?v=3'];

self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('times-planet-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request);
    const update = fetch(event.request).then(response => {
      if (response.ok) return cache.put(event.request, response.clone()).then(() => response);
      return response;
    });
    if (cached) {
      event.waitUntil(update.catch(() => {}));
      return cached;
    }
    return update;
  })());
});

/**
 * service-worker.js
 * Cache-first strategy for the app shell so the whole trip companion
 * keeps working with no signal (metro tunnels, rural buses, roaming off).
 * Third-party CDN assets (fonts, icons, map tiles) are cached opportunistically
 * as they're fetched, so the map still shows previously-viewed tiles offline.
 */

const CACHE_NAME = 'malaga-adventure-v1';

const APP_SHELL = [
  './',
  './index.html',
  './itinerary.html',
  './map.html',
  './budget.html',
  './checklist.html',
  './photos.html',
  './videos.html',
  './notes.html',
  './settings.html',
  './manifest.json',
  './css/style.css',
  './css/responsive.css',
  './css/dark.css',
  './css/animations.css',
  './js/storage.js',
  './js/data.js',
  './js/app.js',
  './js/theme.js',
  './js/timeline.js',
  './js/map.js',
  './js/budget.js',
  './js/checklist.js',
  './js/notes.js',
  './js/achievements.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/images/malaga-skyline.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request)
        .then((response) => {
          // Only cache successful, basic/opaque responses (covers CDN assets & map tiles).
          if (response && (response.status === 200 || response.type === 'opaque')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          // Offline and not cached — fall back to the dashboard for navigations.
          if (event.request.mode === 'navigate') return caches.match('./index.html');
          return undefined;
        });
    })
  );
});

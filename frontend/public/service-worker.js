const CACHE_NAME = 'tiny-tasks-app-shell-v2.3.23.10';
const APP_SHELL_URL = '/index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch('/asset-manifest.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Unable to load the app asset manifest (${response.status}).`);

      const assetManifest = await response.json();
      const appAssets = new Set(['/', APP_SHELL_URL, '/asset-manifest.json', '/manifest.webmanifest', '/offline.html', '/pwa-icon.svg', '/assets/images/icon-192.png', '/assets/images/icon-512.png']);
      for (const entry of Object.values(assetManifest)) {
        if (entry.file) appAssets.add(`/${entry.file}`);
        for (const asset of [...(entry.css || []), ...(entry.assets || [])]) appAssets.add(`/${asset}`);
      }

      const cache = await caches.open(CACHE_NAME);
      await cache.addAll([...appAssets]);
    })(),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith('tiny-tasks-app-shell-') && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const requestUrl = new URL(request.url);

  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          event.waitUntil(
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(APP_SHELL_URL, response.clone()))
              .catch((error) => console.error('Unable to cache the Tiny Tasks app shell:', error)),
          );
        }
        return response;
      }).catch(async (error) => {
        const offlinePage = await caches.match('/offline.html');
        if (offlinePage) return offlinePage;

        console.error('The Tiny Tasks offline page is unavailable:', error);
        return new Response('Tiny Tasks is not available offline yet. Connect to the internet and try again.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }),
    );
    return;
  }

  if (!requestUrl.pathname.startsWith('/assets/')) return;

  event.respondWith(
    caches.match(request).then((cachedAsset) => {
      if (cachedAsset) return cachedAsset;

      return fetch(request).then((response) => {
        if (response.ok) {
          event.waitUntil(
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, response.clone()))
              .catch((error) => console.error('Unable to cache a Tiny Tasks app asset:', error)),
          );
        }
        return response;
      });
    }),
  );
});

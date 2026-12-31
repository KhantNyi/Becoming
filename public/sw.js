// Cache only the public fallback. API responses, HTML and user data always use the network.
const CACHE = 'becoming-offline-v1';
const OFFLINE = '/offline.html';
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('becoming-offline-') && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (
    request.mode !== 'navigate' ||
    request.method !== 'GET' ||
    new URL(request.url).origin !== self.location.origin
  )
    return;
  event.respondWith(
    fetch(request).catch(
      async () => (await (await caches.open(CACHE)).match(OFFLINE)) || Response.error(),
    ),
  );
});

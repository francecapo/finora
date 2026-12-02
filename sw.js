/* Service worker Spese 2026
   Network-first: con internet controlla sempre la versione online.
   Offline: usa l'ultima copia salvata. */

const CACHE_NAME = 'spese-2026-v2';
const APP_ROOT = new URL('./', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(APP_ROOT, { cache: 'no-store' });
      if (response && response.ok) await cache.put(APP_ROOT, response.clone());
    } catch (error) {
      // La pagina verrà salvata al primo accesso online.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key.startsWith('spese-2026-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      // Bypassa la cache HTTP del browser e chiede la risorsa pubblicata.
      const response = await fetch(request, { cache: 'no-store' });
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;

      if (request.mode === 'navigate') {
        const appCopy = await cache.match(APP_ROOT);
        if (appCopy) return appCopy;
      }

      return new Response('Sei offline e questa risorsa non è ancora stata salvata.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});

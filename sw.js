/* Service worker per Spese 2026
   Cache della pagina e delle risorse già caricate online.
   Le modifiche alla versione aggiornano automaticamente la cache. */
const CACHE_NAME = 'spese-2026-v1';
const CORE_URLS = ['./'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of CORE_URLS) {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response && (response.ok || response.type === 'opaque')) {
          await cache.put(url, response);
        }
      } catch (error) {
        // L'installazione non deve fallire per una risorsa momentaneamente irraggiungibile.
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!['http:', 'https:'].includes(url.protocol)) return;

  // Le navigazioni funzionano offline usando l'ultima pagina visitata.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./', response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request) || await caches.match('./');
        if (cached) return cached;
        return new Response(
          '<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spese 2026</title><body style="font-family:system-ui;padding:24px;background:#182235;color:white"><h2>Sei offline</h2><p>Apri l’app almeno una volta con internet attivo per salvarla sul dispositivo.</p></body></html>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  // Cache-first per gli asset: gli script già scaricati restano disponibili offline.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return cached || Response.error();
    }
  })());
});

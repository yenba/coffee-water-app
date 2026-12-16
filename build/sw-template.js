// Service worker for Coffee Water. build/pwa-plugin.ts fills in the file
// list and the cache version at build time.
// Network first; the cache is only used when offline.
const CACHE_PREFIX = "coffee-water-";
const CACHE_NAME = `${CACHE_PREFIX}__VERSION__`;
const PRECACHE = __PRECACHE__;

const scoped = (path) => new URL(path, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE.map(scoped))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)),
      ),
    ),
  );
  self.clients.claim();
});

async function fromNetwork(event, request) {
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // The app uses hash routes, so every page is index.html.
    event.respondWith(
      fromNetwork(event, request).catch(
        async () => (await caches.match(scoped("index.html"))) || Response.error(),
      ),
    );
    return;
  }
  event.respondWith(
    fromNetwork(event, request).catch(async () => (await caches.match(request)) || Response.error()),
  );
});

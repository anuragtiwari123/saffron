const CACHE_NAME = "clipcraft-shell-v9";
const APP_SHELL = [
  "./",
  "./index.html",
  "./pro-editor.html",
  "./ai-tools.html",
  "./ai-tools.js",
  "./clipcraft-shared.js",
  "./clipcraft-install.js",
  "./clipcraft-theme.css",
  "./ai-tools.css",
  "./site-auth.js",
  "./firebase-client.js",
  "./site.webmanifest",
  "./icons/saffron.svg",
  "./icons/clipcraft-192.png",
  "./icons/clipcraft-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName.startsWith("clipcraft-shell-") && cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          return caches.open(CACHE_NAME)
            .then((cache) => cache.put(request, response.clone()))
            .then(() => response)
            .catch((error) => {
              console.warn("Could not cache a Saffron page:", error);
              return response;
            });
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        const isEditor = /\/pro-editor(?:\.html)?\/?$/.test(requestUrl.pathname);
        const fallbackUrl = new URL(isEditor ? "./pro-editor.html" : "./index.html", self.registration.scope);
        const fallback = await caches.match(fallbackUrl.href);
        if (fallback) return fallback;
        return new Response("Saffron is offline and this page is not cached.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          return caches.open(CACHE_NAME)
            .then((cache) => cache.put(request, response.clone()))
            .then(() => response)
            .catch((error) => {
              console.warn("Could not cache a Saffron asset:", error);
              return response;
            });
        }
        return response;
      });
    })
  );
});

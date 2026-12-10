const CACHE_NAME = "an-nhien-static-v18";
const APP_SHELL = [
  "/",
  "/static/index.html",
  "/static/css/style.css?v=2.8.11",
  "/static/css/refined-ui.css?v=2.0.9",
  "/static/css/macos-ui.css?v=3.1.10",
  "/static/js/app.js?v=3.0.7",
  "/static/js/vendor/marked.min.js?v=2.6.0",
  "/static/js/vendor/purify.min.js?v=2.6.0",
  "/static/css/legal.css?v=2.0.5",
  "/static/css/legal-macos.css?v=1.0.1",
  "/static/js/legal.js?v=1.0.2",
  "/static/privacy-policy.html",
  "/static/terms-of-use.html",
  "/static/css/style.css",
  "/static/css/refined-ui.css",
  "/static/css/macos-ui.css",
  "/static/js/app.js",
  "/static/favicon.svg",
  "/static/manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || network;
    })
  );
});

/**
 * TechDiagnose Service Worker v3
 * Strategy:
 *   - navigate → network-first, fallback ke cached shell
 *   - API calls → network-only (jangan cache data user)
 *   - static assets (js/css/font/image) → cache-first
 */
// vite-plugin-pwa akan inject manifest ke sini saat build
// eslint-disable-next-line no-undef
const VERSION = "TechDiagnose-v3";
const SHELL = ["/", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Jangan cache API calls
  if (url.pathname.startsWith("/api/")) return;

  // Navigate → network-first, fallback shell
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(VERSION).then((c) => c.put("/", clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Static assets → cache-first
  const isStatic =
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/materials/") ||
    /\.(js|css|woff2?|ttf|png|jpg|jpeg|svg|webp|ico)$/.test(url.pathname);

  if (isStatic && url.origin === self.location.origin) {
    event.respondWith(
      caches.open(VERSION).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((res) => {
            if (res && res.ok) {
              const clone = res.clone();
              cache.put(request, clone).catch(() => {});
            }
            return res;
          });
        })
      )
    );
  }
});


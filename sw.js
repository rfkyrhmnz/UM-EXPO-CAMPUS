/* UM Expo PWA Service Worker — Fast Offline Shell + Safe Expo Lie-Fi Fallback */
const CORE_CACHE = "um-expo-core-v1";
const MEDIA_CACHE = "um-expo-media-v1";
const FONT_CACHE = "um-expo-fonts-v1";
const ACTIVE_CACHES = [CORE_CACHE, MEDIA_CACHE, FONT_CACHE];

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/css/style.css",
  "/css/editorial.css",
  "/css/liquid-glass.css",
  "/css/apple-spatial.css",
  "/css/apple-insights.css",
  "/css/perf-lite.css",
  "/data/data.js",
  "/data/story-assets.js",
  "/js/perf-adaptive.js",
  "/js/main.js",
  "/js/quiz.js",
  "/js/calculator.js",
  "/js/interactive.js",
  "/js/ktm.js",
  "/js/ar-cakra.js",
  "/js/fluid-ripple.js",
  "/js/visual-craft.js",
  "/js/apple-spatial.js",
  "/js/apple-insights.js",
  "/js/pwa.js",
  "/assets/img/logo-um.png",
  "/assets/img/logo-um-tlu.png",
  "/assets/img/icon-192.png",
  "/assets/img/cakra-wave.webp",
  "/assets/img/cakra-welcome.webp",
  "/assets/img/cakra-quiz.webp",
  "/assets/img/cakra-guide.webp",
  "/assets/img/kampus-udara.jpg"
];

const MAX_MEDIA_ITEMS = 64;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CORE_CACHE)
      .then((cache) =>
        Promise.allSettled(
          CORE_ASSETS.map((url) =>
            fetch(new Request(url, { cache: "reload" }))
              .then((res) => (res && res.ok ? cache.put(url, res) : null))
              .catch(() => null)
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ACTIVE_CACHES.includes(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function trimCache(cacheName, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      await Promise.all(keys.slice(0, keys.length - maxItems).map((k) => cache.delete(k)));
    }
  } catch (_) {}
}

function fetchWithTimeout(request, ms) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  if (!ctrl) return fetch(request);
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(request, { signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;

  const url = new URL(req.url);

  // Skip analytics, APIs, admin, heavy audio/3D binaries, and external embeds
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_vercel/") ||
      url.pathname.startsWith("/api/") ||
      url.pathname.startsWith("/admin") ||
      url.pathname.startsWith("/assets/audio/") ||
      url.pathname.startsWith("/assets/models/"))
  ) {
    return;
  }

  // 1. HTML Navigations: Network-First (3.5s lie-fi timeout) -> Instant Offline Shell
  if (req.mode === "navigate" && url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CORE_CACHE);
        try {
          const fresh = await fetchWithTimeout(req, 3500);
          if (fresh && fresh.ok) {
            cache.put("/index.html", fresh.clone());
            return fresh;
          }
        } catch (_) {}
        return (
          (await cache.match("/index.html")) ||
          (await cache.match("/")) ||
          Response.error()
        );
      })()
    );
    return;
  }

  // 2. Google Fonts: Cache-First with background refresh
  if (url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(FONT_CACHE);
        const cached = await cache.match(req);
        const net = fetch(req)
          .then((res) => {
            if (res && (res.ok || res.type === "opaque")) {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => null);
        return cached || (await net) || Response.error();
      })()
    );
    return;
  }

  // Skip all other cross-origin requests (YouTube, Google Maps, 8th Wall, etc.)
  if (url.origin !== self.location.origin) return;

  // 3. Same-origin CSS / JS / Data / Manifest: Stale-While-Revalidate keyed by pathname
  if (
    url.pathname.startsWith("/css/") ||
    url.pathname.startsWith("/js/") ||
    url.pathname.startsWith("/data/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CORE_CACHE);
        const key = url.pathname;
        const cached = await cache.match(key);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(key, res.clone());
            return res;
          })
          .catch(() => null);
        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || Response.error();
      })()
    );
    return;
  }

  // 4. Same-origin Images: Cache-First + Runtime Cache (capped)
  if (url.pathname.startsWith("/assets/img/")) {
    event.respondWith(
      (async () => {
        const core = await caches.open(CORE_CACHE);
        const hitCore = await core.match(url.pathname);
        if (hitCore) return hitCore;

        const media = await caches.open(MEDIA_CACHE);
        const hitMedia = await media.match(url.pathname);
        if (hitMedia) return hitMedia;

        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            media.put(url.pathname, fresh.clone());
            trimCache(MEDIA_CACHE, MAX_MEDIA_ITEMS);
          }
          return fresh;
        } catch (_) {
          return Response.error();
        }
      })()
    );
  }
});

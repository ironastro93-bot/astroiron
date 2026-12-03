// ASTRO IRON — safe install SW: never cache HTML (network-first), fall back only when offline.
// Does not cache app HTML/JS, which previously caused a white screen (stale cache).
const OFFLINE = "/offline.html";
const CACHE = "astro-offline-v2";
self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(OFFLINE); }).catch(function () {}));
});
self.addEventListener("activate", function (e) {
  e.waitUntil((async function () {
    try { var ks = await caches.keys(); await Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); } catch (_) {}
    try { await self.clients.claim(); } catch (_) {}
  })());
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  // Navigations (HTML) always fetch fresh from network; offline.html only when offline.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(function () { return caches.match(OFFLINE); }));
    return;
  }
  // Other resources pass through (not cached -> zero stale risk)
});

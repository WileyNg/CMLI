/* Offline cache. Bump VERSION whenever any file changes so phones pick up the update. */
const VERSION = "cmli-v2";
const FILES = [
  "./", "index.html", "style.css", "app.js", "manifest.webmanifest",
  "data/qb-core.js", "data/qb-01-02.js", "data/qb-03-04.js", "data/qb-05-07.js", "data/qb-08-09.js", "data/qb-extra.js", "data/viva.js",
  "icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png",
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request).then((r) => { if (r && r.ok && new URL(e.request.url).origin === location.origin) { const c = r.clone(); caches.open(VERSION).then((x) => x.put(e.request, c)); } return r; }).catch(() => hit);
      return hit || net;
    })
  );
});

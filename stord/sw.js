// Service worker for /stord/ – berre denne undermappa. Påverkar ikkje resten av abstinensa.no.
// Sjølve sida blir lagra slik at ho opnar seg utan nett; avgangane blir alltid henta ferskt frå Entur.
const CACHE_PREFIX = "stord-bat-";
const CACHE = CACHE_PREFIX + "v1";
const SCOPE_PATH = new URL("./", self.location.href).pathname; // "/stord/"
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./icon-180.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // Slett berre gamle versjonar av vår eigen cache, aldri cachar frå andre sider på domenet.
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r && r.ok) {
          const cp = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {});
        }
        return r;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html")))
  );
});

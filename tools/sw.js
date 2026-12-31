// The generator injects a version and a finite list of immutable public game files.
const cacheName = "playverse-" + VERSION;
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        FILES.map(
          (path) => new Request(path, { cache: "reload", credentials: "omit" }),
        ),
      );
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("playverse-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (
    event.data === "activate" &&
    event.source?.url &&
    new URL(event.source.url).origin === self.location.origin
  )
    event.waitUntil(self.skipWaiting());
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname;
  // The allowlist excludes authentication, API data, admin and embed pages.
  if (req.mode === "navigate" && PAGES.includes(path)) {
    event.respondWith(
      fetch(req).catch(async () => (await caches.open(cacheName)).match("/")),
    );
  } else if (path !== "/" && FILES.includes(path) && !url.search) {
    event.respondWith(
      (async () =>
        (await (await caches.open(cacheName)).match(path)) || fetch(req))(),
    );
  }
});

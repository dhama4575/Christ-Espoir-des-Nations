// Service worker CEN : ouverture rapide, photos gardées en mémoire, secours hors connexion.
const CACHE = "cen-v1";
const IMAGES = "cen-images-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE && k !== IMAGES).map((k) => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

async function image(e) {
  const c = await caches.open(IMAGES);
  const hit = await c.match(e.request.url);
  if (hit) return hit;
  try {
    const res = await fetch(e.request.url, { mode: "cors", credentials: "omit" });
    if (res.ok) {
      e.waitUntil(c.put(e.request.url, res.clone()).then(async () => {
        const keys = await c.keys();
        if (keys.length > 80) await c.delete(keys[0]);
      }).catch(() => {}));
    }
    return res;
  } catch {
    return fetch(e.request);
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const local = url.origin === self.location.origin;

  if (req.destination === "image" && (url.pathname.startsWith("/storage/v1/object/public/media/") ||
      (local && (url.pathname.startsWith("/themes/") || url.pathname.startsWith("/galerie/"))))) {
    e.respondWith(image(e));
    return;
  }
  if (!local || url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        return (await e.preloadResponse) || (await fetch(req));
      } catch {
        return caches.match(OFFLINE);
      }
    })());
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/brand/")) {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      })
    );
  }
});

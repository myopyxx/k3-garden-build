const CACHE = "alisa-diaries-v10";
const ASSETS = [
  "./",
  "./index.html",
  "./arena/",
  "./arena/index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function notifyNet(offline) {
  self.clients.matchAll({ type: "window" }).then(cs => cs.forEach(c => c.postMessage({ type: "net-status", offline })));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      const net = fetch(req, { cache: "no-cache" }).then(res => {
        notifyNet(false);
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => {
        notifyNet(true);
        return cached;
      });
      if (cached) {
        e.waitUntil(net);
        return cached;
      }
      return net;
    })
  );
});

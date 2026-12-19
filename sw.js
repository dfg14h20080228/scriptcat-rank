/* 脚本猫榜 Service Worker：页面 network-first、数据 cache-first+后台更新、离线可用 */
const SHELL = "ss-shell-v3";
const DATA = "ss-data-v1";
const SMALL = ["/data/cats.json.gz", "/data/hot.json.gz", "/data/today-new.json.gz"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => c.addAll(["/"]).catch(() => {})).then(async () => {
      const dc = await caches.open(DATA);
      for (const u of SMALL) {
        try { const r = await fetch(u); if (r.ok) await dc.put(u, r); } catch (err) {}
      }
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;

  // 数据文件：cache-first + 后台更新（离线可用，数据更新一次打开即后台刷新）
  if (u.pathname.startsWith("/data/")) {
    e.respondWith(
      caches.open(DATA).then(async (c) => {
        const hit = await c.match(e.request);
        const net = fetch(e.request)
          .then((r) => { if (r && r.ok) c.put(e.request, r.clone()); return r; })
          .catch(() => null);
        if (hit) { net; return hit; }
        const r = await net;
        if (r) return r;
        return new Response("{}", { status: 504, headers: { "Content-Type": "application/json" } });
      })
    );
    return;
  }

  // 页面导航：network-first，离线回退缓存
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          const cl = r.clone();
          caches.open(SHELL).then((c) => c.put(e.request, cl));
          return r;
        })
        .catch(() => caches.match(e.request).then((h) => h || caches.match("/")))
    );
    return;
  }

  // 其他同源静态资源（manifest/icons/页面内文件）：cache-first
  e.respondWith(
    caches.match(e.request).then(
      (h) =>
        h ||
        fetch(e.request).then((r) => {
          if (r && r.ok) {
            const cl = r.clone();
            caches.open(SHELL).then((c) => c.put(e.request, cl));
          }
          return r;
        })
    )
  );
});

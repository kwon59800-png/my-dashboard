/* 프로토 어시스턴트 서비스 워커 — 앱 셸 캐시 + JSON stale-while-revalidate */
const CACHE_NAME = "proto-pwa-v46-154-456p-settle-1445";
const SHELL = ["./index.html", "./manifest.json", "./icon.svg", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./proto-data.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Only handle same-origin GET requests.
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;

  // 화면(문서) 요청: network-first — 새 배포를 바로 보여주고, 오프라인이면 캐시로 받는다.
  // (HTTP 캐시 max-age=600에 걸려 예전 화면이 남지 않도록 cache:reload 로 받는다)
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request, { cache: "reload" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(e.request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  // proto-data.json: 캐시를 먼저 보여주고(stale-while-revalidate) 뒤에서 갱신한다.
  // 앱이 ?ts= 를 붙여 보내는 최신 확인 요청은 네트워크를 우선한다(실패하면 캐시).
  if (url.pathname.endsWith("proto-data.json")) {
    const key = new Request(url.origin + url.pathname); // 쿼리는 무시하고 한 키로만 캐시
    e.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(key);
        const fresh = () =>
          fetch(e.request).then((res) => {
            if (res && res.ok) cache.put(key, res.clone());
            return res;
          });
        if (url.search) {
          try { return await fresh(); } catch (err) { return cached || Response.error(); }
        }
        fresh().catch(() => {});
        return cached || fresh();
      })
    );
    return;
  }

  // App shell: cache-first, fall back to network.
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
        }
        return res;
      });
    })
  );
});

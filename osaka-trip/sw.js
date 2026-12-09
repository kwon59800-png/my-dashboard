/* 오사카 원정 · 서비스 워커 (PWA 오프라인)
   전략: Network-First — 네트워크를 먼저 시도하고, 실패하면 캐시.
   앱 업데이트가 바로 반영되고, 비행기 모드·지하철에서도 열립니다.
   캐시 버전을 올리면(v1 → v2) 예전 캐시는 자동 정리됩니다. */
var CACHE = 'osaka-trip-v44';

var CORE = [
  './',
  './index.html',
  './data.js',
  './qr-data.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-192-maskable.png',
  './icon-512-maskable.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './images/d1-4.jpg',
  './images/d1-5.jpg',
  './images/d1-6.jpg',
  './images/d1-7.jpg',
  './images/d1-8.jpg',
  './images/d2-1.jpg',
  './images/d2-2.jpg',
  './images/d2-4.jpg',
  './images/d2-5.jpg',
  './images/d2-7.jpg',
  './images/d3-2.jpg',
  './images/d3-3.jpg',
  './images/d3-4.jpg',
  './images/d3-5.jpg',
  './images/shop-biccamera.jpg',
  './images/yodobashi-macmini-qr.png',
  './images/yodobashi-macmini-leesangu-qr.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      /* 하나가 실패해도 설치가 멈추지 않게 개별 추가 */
      return Promise.all(CORE.map(function (u) {
        return c.add(u).catch(function () { /* 오프라인 설치 시 건너뜀 */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* HTML·JS(그리고 ?v= 쿼리가 붙은 파일)는 브라우저 HTTP 캐시를 건너뛰고 서버에서 바로 받아옵니다.
   iOS 홈화면 앱이 옛 index.html·data.js를 붙잡고 있는 경우를 막는 핵심입니다. */
function freshFetch(req, url) {
  var isDoc = req.mode === 'navigate';
  var isCode = /\.(?:html|js)$/i.test(url.pathname) || /[?&]v=/.test(url.search);
  if (!isDoc && !isCode) return fetch(req);
  try {
    return fetch(req.url, { cache: 'no-store', credentials: 'same-origin' });
  } catch (err) {
    return fetch(req);
  }
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return; /* POST(번역 API)는 서비스 워커가 건드리지 않고 그대로 통과 */
  var url = new URL(req.url);
  /* 📸 번역 프록시(script.google.com / script.googleusercontent.com)는 Network-Only.
     응답을 캐시하면 같은 사진에서 예전 번역이 다시 뜨거나 키 응답이 남을 수 있어 절대 캐시하지 않는다. */
  if (url.hostname === 'script.google.com' || url.hostname === 'script.googleusercontent.com') return;
  if (url.origin !== self.location.origin) return; /* 외부(CDN 등)는 건드리지 않음 */

  e.respondWith(
    freshFetch(req, url).then(function (res) {
      /* 네트워크 성공 → 캐시에 저장하고 그대로 반환 (업데이트 즉시 반영) */
      if (res && (res.status === 200 || res.type === 'opaque')) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      /* 네트워크 실패 → 캐시에서 찾기 (버전 쿼리 ?v= 는 무시하고 매칭) */
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        /* 내비게이션(페이지 이동)은 캐시된 index.html로 */
        if (req.mode === 'navigate') return caches.match('./index.html');
        return caches.match(req);
      });
    })
  );
});

// 손짓 좀비 디펜스 오프라인 캐시
// - 그림(img/)과 MediaPipe 인식 프로그램·모델: 한 번 받으면 기기에 저장해 두고 바로 사용 (캐시 우선)
// - index.html 등 나머지: 항상 새 버전을 먼저 확인 (네트워크 우선, 안 되면 저장본)
const CACHE = 'zombie-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const heavy = url.pathname.includes('/img/') || url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'storage.googleapis.com';
  if (heavy) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
  } else if (url.origin === location.origin) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {   // 페이지는 항상 서버에 새 버전이 있는지 확인
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req)));
  }
});

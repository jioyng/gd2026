// ===== 건닷지 2026 서비스 워커 =====
// 업데이트가 바로 보이도록: 페이지/스크립트/스타일은 항상 서버에서 최신 파일을 먼저 받고(network-first),
// 인터넷이 끊겼을 때만 저장해 둔 파일을 씀. 이미지/소리는 저장본을 먼저 쓰고 뒤에서 새로 받아둠.
// 배포할 때 VERSION 을 바꾸면 예전 저장본은 모두 지워짐.
const VERSION = 'gd2026-v20261202-boss-reinforcements';

self.addEventListener('install', event => {
    self.skipWaiting();   // 새 버전을 기다리지 않고 바로 적용
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));   // 예전 저장본 삭제
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;   // 다른 사이트(글꼴 등)는 브라우저에 맡김

    const isMedia = /\.(png|jpe?g|gif|webp|ogg|mp3|m4a|wav)$/i.test(url.pathname);
    event.respondWith(isMedia ? mediaFirst(req) : networkFirst(req));
});

async function networkFirst(req) {
    const cache = await caches.open(VERSION);
    try {
        const res = await fetch(req, { cache: 'no-store' });   // 브라우저 임시저장도 건너뛰고 최신 파일
        if (res.ok) cache.put(req, res.clone());
        return res;
    } catch (e) {
        const hit = await cache.match(req, { ignoreSearch: true });
        return hit || Response.error();
    }
}

async function mediaFirst(req) {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req);
    const update = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await update) || Response.error();
}

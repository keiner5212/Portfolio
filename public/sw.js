// Images are cached for 24 hours. A hit younger than that is served from the
// cache; an older one is refreshed from the network, and the stale copy is only
// used when the network fails. Only same-origin image requests are touched:
// pages, chunks and data go straight to the network, so a deploy can never be
// pinned by this worker. Cache bookkeeping is best-effort and never fails a
// response the server already returned.
const CACHE = 'portfolio-images-v1';
const MAX_AGE = 24 * 60 * 60 * 1000;
const STAMP = 'x-cached-at';

self.addEventListener('install', (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(Promise.all([
        self.clients.claim(),
        dropOtherCaches()
    ]));
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') { return; }
    const url = new URL(request.url);
    if (url.origin !== self.location.origin || !isImage(url)) { return; }
    event.respondWith(serve(event));
});

// next/image serves every picture through /_next/image; /assets holds the raw
// files. Nothing else on this site is an image.
function isImage(url) {
    return url.pathname.startsWith('/_next/image') || url.pathname.startsWith('/assets/');
}

async function serve(event) {
    let cache = null;
    let hit = null;
    try {
        cache = await caches.open(CACHE);
        hit = await cache.match(event.request, { ignoreVary: true });
        if (hit && Date.now() - Number(hit.headers.get(STAMP)) < MAX_AGE) { return hit; }
    } catch (err) {
        console.warn('SW: cache read skipped', err);
    }
    try {
        const response = await fetch(event.request);
        // Only a successful same-origin response is stored, so a redirect, an error
        // page or an opaque response can never be served as an image later.
        if (cache && response.ok && response.type === 'basic') {
            const headers = new Headers(response.headers);
            headers.set(STAMP, String(Date.now()));
            const stored = new Response(response.clone().body, {
                status: response.status,
                statusText: response.statusText,
                headers
            });
            event.waitUntil(cache.put(event.request, stored).catch((err) => console.warn('SW: cache write skipped', err)));
        }
        return response;
    } catch (err) {
        if (hit) { return hit; }
        throw err;
    }
}

async function dropOtherCaches() {
    try {
        const names = await caches.keys();
        await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
    } catch (err) {
        console.warn('SW: cache cleanup skipped', err);
    }
}

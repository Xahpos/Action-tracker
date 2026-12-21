// v9.3 — bump CACHE_NAME on every deploy so phones drop the old copy
const CACHE_NAME = 'action-tracker-v12';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

// Network first (always fresh after a deploy), cache only as the offline fallback.
// Google sign-in and Drive calls are never cached.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url;
  if (/googleapis\.com|accounts\.google\.com|gstatic\.com/.test(url)) return;
  const isNav = e.request.mode === 'navigate' || url.endsWith('index.html') || url.endsWith('/Action-tracker/');
  const req = isNav ? new Request(e.request, { cache: 'no-cache' }) : e.request;
  e.respondWith(
    fetch(req).then(resp => {
      if (resp && resp.ok && url.startsWith(self.location.origin)) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

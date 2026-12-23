/* 二维码文本桥离线包：只缓存程序静态文件，不读取、不保存任何扫码内容。 */
const CACHE_NAME = 'qrbridge-84e11f673a5cfa40-sw2';
const STATIC_FILES = [
  './index.html',
  './manifest.webmanifest',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('qrbridge-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      if (request.mode === 'navigate') {
        // 只给 PWA 自己的入口做离线兜底；同域下的其他页面（如测试页）必须走网络，
        // 否则旧的导航兜底会把所有页面都替换成主程序 index.html。
        const scopePath = new URL(self.registration.scope).pathname;
        const isAppEntry = url.pathname === scopePath || url.pathname === scopePath + 'index.html';
        if (isAppEntry) {
          return caches.match('./index.html').then(page => page || fetch(request));
        }
      }
      return fetch(request);
    })
  );
});

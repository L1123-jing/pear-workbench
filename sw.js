/* 梨子工作台 - Service Worker */
const CACHE_NAME = 'pear-workbench-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/libs/chart.js',
  '/libs/jspdf.js',
  '/libs/html2canvas.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png'
];

// 安装时缓存核心资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

// 激活时清理旧缓存
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// 拦截请求：优先网络，离线回退缓存（对 api 请求也做缓存容错）
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // 成功响应则更新缓存
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then(cached => {
          if (cached) return cached;
          // 如果请求 HTML 失败，返回离线首页
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
          return new Response('离线模式下无法加载该资源', { status: 503 });
        });
      })
  );
});

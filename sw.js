// При обновлении сайта поднимай VERSION
const VERSION = 'fitora-v23';
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/logo-mark.svg', 'config.js',
  'data/gyms.js', 'data/foods.js', 'data/recipes.js', 'js/workout.js', 'js/nutrition.js', 'js/coach.js', 'js/i18n.js', 'js/sync.js', 'js/auth.js', 'data/gyms-kz.js', 'js/places.js', 'js/athlete.js', 'js/log.js', 'js/attach.js', 'js/kitchen.js', 'js/app.js',
  'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== VERSION + '-ext').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Свои файлы: сначала сеть (свежая версия), без сети — кэш. CDN: сначала кэш.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname === 'accounts.google.com') return;
  // картинки продуктов — сначала кэш; карта — сначала сеть, без сети — кэш
  if ((url.origin === location.origin && url.pathname.includes('/img/food/')) || url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com') {
    e.respondWith(caches.open(VERSION + '-ext').then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (url.hostname === 'tiles.openfreemap.org') {
    e.respondWith(caches.open(VERSION + '-ext').then(c => fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }).catch(() => c.match(e.request))));
    return;
  }
  if (url.origin === location.origin) {
    // no-cache: браузер сверяет файл с сервером, иначе GitHub Pages отдаёт старую версию до 10 минут
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html'))));
  } else if (url.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  }
});

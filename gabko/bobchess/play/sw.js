/* Bob Chess – service worker: az alkalmazás minden fájlja helyben, offline is elérhető.
   Reklám-, fizetési és egyéb külső kéréseket NEM kezel (azok kiesése nem érinti a sakkot). */
var VERSION = 'bobchess-v18';
var ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/koltozes.js', 'js/config.js', 'js/i18n.js', 'js/lang/en.js', 'js/lang/de.js', 'js/lang/es.js', 'js/lang/pt.js', 'js/lang/hi.js', 'js/chess.js', 'js/ai.js', 'js/analysis.js', 'js/engine.js', 'js/engine-worker.js',
  'js/pieces.js', 'js/bob.js', 'js/talk.js', 'js/data-lessons.js', 'js/data-puzzles.js', 'js/data-puzzles-gen.js',
  'js/store.js', 'js/monetize.js', 'js/board.js', 'js/pwa.js', 'js/app.js',
  'css/fonts/nunito-latin-ext-400-normal.woff2', 'css/fonts/nunito-latin-400-normal.woff2', 'css/fonts/nunito-latin-ext-600-normal.woff2', 'css/fonts/nunito-latin-600-normal.woff2', 'css/fonts/nunito-latin-ext-700-normal.woff2', 'css/fonts/nunito-latin-700-normal.woff2', 'css/fonts/nunito-latin-ext-800-normal.woff2', 'css/fonts/nunito-latin-800-normal.woff2', 'css/fonts/cinzel-latin-ext-700-normal.woff2', 'css/fonts/cinzel-latin-700-normal.woff2', 'css/fonts/cinzel-latin-ext-800-normal.woff2', 'css/fonts/cinzel-latin-800-normal.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }).then(function () {
    return self.clients.matchAll().then(function (cs) { cs.forEach(function (c) { c.postMessage('cached'); }); });
  }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // gyorsítótár elsőként (azonnali, offline), a háttérben frissítés
    e.respondWith(caches.open(VERSION).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        }).catch(function () { return null; });
        if (hit) { e.waitUntil(net); return hit; }
        return net.then(function (res) {
          if (res) return res;
          if (req.mode === 'navigate') return cache.match('index.html');
          return new Response('', { status: 504 });
        });
      });
    }));
    return;
  }
});
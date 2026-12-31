/* Bob Chess elköltözött: https://gabko.app/bobchess/play/
   Ez a service worker törli a régi, gépen tárolt játékot, kikapcsolja magát, majd újratölti a nyitott lapokat.
   A játékos haladásához (localStorage) nem nyúl: azt a play/index.html viszi át. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('bobchess-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }).then(function () {
    return self.registration.unregister();
  }).then(function () { return self.clients.matchAll({ type: 'window' }); }).then(function (cs) {
    // A navigate() eredményére nem szabad várni: a betöltés az aktiválás végére vár, kölcsönösen megakadnának.
    // A ?uj kell: ugyanarra a #-es címre nem töltődne újra a lap.
    cs.forEach(function (c) { c.navigate(self.registration.scope + '?uj' + new URL(c.url).hash).catch(function () { }); });
  }));
});

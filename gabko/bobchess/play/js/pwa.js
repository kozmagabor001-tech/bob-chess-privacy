/* Bob Chess – telepíthető, offline működő webalkalmazás (service worker, tartós tárolás, telepítés) */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC;
  var P = BC.PWA = { state: location.protocol === 'file:' ? 'file' : 'unsupported', installEvent: null, persisted: null };
  var FLAG = 'bobchess.offlineReady.v1';

  function emit() { P.renderChip(); if (P.onChange) P.onChange(); }

  P.renderChip = function () {
    var el = document.getElementById('netchip');
    if (!el) return;
    var online = navigator.onLine !== false;
    if (!online) { el.className = 'netchip off'; el.textContent = tr('Offline mód'); el.title = tr('Nincs internet – minden sakkfunkció működik.'); return; }
    if (P.state === 'ready') { el.className = 'netchip ok'; el.textContent = tr('✓ Offline kész'); el.title = tr('Az alkalmazás internet nélkül is használható.'); return; }
    el.className = 'netchip'; el.textContent = ''; el.title = '';
  };

  function checkReady() {
    if (!G.caches) return;
    caches.match('index.html', { ignoreSearch: true }).then(function (r) {
      if (!r) return;
      P.state = 'ready';
      var shown = false; try { shown = localStorage.getItem(FLAG) === '1'; } catch (e) { }
      if (!shown) {
        try { localStorage.setItem(FLAG, '1'); } catch (e) { }
        if (BC.App && BC.App.toast) BC.App.toast(tr('✓ Bob Chess készen áll az offline használatra!'), 'level');
      }
      emit();
    });
  }

  // Natív (Capacitor) futtatásnál a fájlok az APK-ban vannak: nincs szükség service workerre és telepítésre
  function isNative() { return !!(G.Capacitor && G.Capacitor.isNativePlatform && G.Capacitor.isNativePlatform()); }
  P.native = isNative();
  if (P.native) P.state = 'ready';

  if (!P.native && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    P.state = 'installing';
    G.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        navigator.serviceWorker.ready.then(function () { setTimeout(checkReady, 300); });
        reg.addEventListener('updatefound', function () {
          var w = reg.installing; if (!w) return;
          w.addEventListener('statechange', function () { if (w.state === 'activated') checkReady(); });
        });
      }).catch(function () { P.state = 'error'; emit(); });
    });
    navigator.serviceWorker.addEventListener('message', function (e) { if (e.data === 'cached') checkReady(); });
  }

  // Tartós tárolás kérése: a böngésző ne törölje automatikusan a haladást
  if (navigator.storage && navigator.storage.persisted) {
    navigator.storage.persisted().then(function (p) {
      if (p) { P.persisted = true; emit(); return; }
      if (navigator.storage.persist) navigator.storage.persist().then(function (ok) { P.persisted = ok; emit(); });
    }).catch(function () { });
  }

  G.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); P.installEvent = e; emit(); });
  G.addEventListener('appinstalled', function () { P.installEvent = null; emit(); });
  G.addEventListener('online', emit);
  G.addEventListener('offline', emit);
  P.install = function () {
    if (!P.installEvent) return;
    P.installEvent.prompt();
    P.installEvent.userChoice.then(function () { P.installEvent = null; emit(); });
  };
})(window);
/* Bob Chess – visszafogott reklám és önkéntes támogatás.
   Alapelvek: reklám csak online, csak nem-támogatónak; teljes képernyős reklám csak a "Megnézem" gombra;
   offline vagy elérhető hirdetés nélkül semmi sem jelenik meg; a sakkfunkciók ettől teljesen függetlenek. */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC, CFG = BC.CONFIG;

  // ---------- natív AdMob (Android) ----------
  function nativeAdMob() {
    try { return G.Capacitor && G.Capacitor.isNativePlatform && G.Capacitor.isNativePlatform() ? (G.Capacitor.Plugins && G.Capacitor.Plugins.AdMob) || null : null; } catch (e) { return null; }
  }
  // ---------- EGT-hozzájárulás (Google UMP) ----------
  // Hirdetés csak akkor kérhető, ha a UMP engedi (canRequestAds). Az ablak szövegét az AdMob-fiókban kell létrehozni
  // (Adatvédelem és üzenetküldés). Hiba esetén élesben NINCS hirdetés; tesztazonosítóknál a teszthirdetés ekkor is megjelenhet.
  var consent = { state: 'none', ok: false, options: false, retryAt: 0 };
  function applyConsent(i) {
    consent.ok = !!(i && i.canRequestAds);
    consent.options = !!(i && i.privacyOptionsRequirementStatus === 'REQUIRED');
  }
  function ensureConsent() {
    var A = nativeAdMob();
    if (!A || consent.state !== 'none' || Date.now() < consent.retryAt) return;
    consent.state = 'pending';
    A.requestConsentInfo({}).then(function (i) {
      applyConsent(i);
      if (i.status === 'REQUIRED' && i.isConsentFormAvailable) return A.showConsentForm().then(applyConsent);
    }).then(function () { consent.state = 'done'; }, function () {
      consent.state = 'none'; consent.retryAt = Date.now() + 60000;
      consent.ok = consent.ok || !!CFG.ads.native.testing;
    }).then(function () {
      if (consent.ok) nativeInit();
      M.refresh();
    });
  }
  // Játék, lecke és feladat közben nincs sávhirdetés: minden gombnak görgetés nélkül elérhetőnek kell maradnia.
  function quiet() { var c = document.body.classList; return c.contains('game-mode') || c.contains('focus-mode'); }
  var nativeBannerOn = false, nativeInited = false;
  function nativeInit() {
    var A = nativeAdMob(); if (!A || nativeInited) return; nativeInited = true;
    A.initialize({}).catch(function () { });
    // betöltési hiba (pl. rövid hálózati kimaradás): a banner eltűnik, 20 mp múlva újrapróbáljuk
    A.addListener('bannerAdFailedToLoad', function () { nativeBanner(false); setTimeout(function () { if (!nativeBannerOn && consent.ok && M.adsAllowed() && !quiet()) nativeBanner(true); }, 20000); });
    // a banner valódi magassága (a telefonhoz igazodva) -> CSS-változó, a menü és a tartalom ehhez igazodik
    A.addListener('bannerAdSizeChanged', function (info) { if (info && info.height) document.documentElement.style.setProperty('--ad-h', info.height + 'px'); });
  }
  // A menüsor magassága (CSS px = dp): a banner ennyivel legyen feljebb.
  function navHeight() { var n = document.querySelector('.bottomnav'); return n && n.offsetHeight ? n.offsetHeight : 62; }
  // A banner alul, a menüsor fölött. Játék közben nincs (ne takarjon a táblára), offline vagy hirdetés nélkül eltűnik.
  var nativeBannerCreated = false;
  function nativeBanner(show) {
    var A = nativeAdMob(); if (!A) return;
    var root = document.documentElement;
    if (show && !nativeBannerOn) {
      nativeBannerOn = true;
      root.classList.add('ad-space', 'native-ads');
      if (!nativeBannerCreated) {
        nativeBannerCreated = true;
        A.showBanner({ adId: CFG.ads.native.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: CFG.ads.native.testing })
          .catch(function () { nativeBannerCreated = false; nativeBanner(false); });
      } else {
        // a már létrehozott bannert visszakapcsoljuk (játék után is megjelenik)
        A.resumeBanner().catch(function () { nativeBannerCreated = false; nativeBannerOn = false; nativeBanner(true); });
      }
    } else if (!show && nativeBannerOn) {
      nativeBannerOn = false;
      root.classList.remove('ad-space', 'native-ads');
      A.hideBanner().catch(function () { });
    }
  }
  setTimeout(function () { M.reverifyIfStale(); }, 3000);
  var ENT_KEY = 'bobchess.support.v1', ID_KEY = 'bobchess.install.v1';
  var TIERS = [1, 3, 5];
  var M = BC.Monet = {};

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  M.installId = function () {
    var id = lsGet(ID_KEY);
    if (!id) { id = 'bc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); lsSet(ID_KEY, id); }
    return id;
  };
  M.online = function () { return navigator.onLine !== false; };
  M.TIERS = TIERS;
  // A hozzájárulás utólagos módosítása (Beállítások): csak ott kell, ahol a UMP előírja
  M.privacyOptionsRequired = function () { return !!nativeAdMob() && consent.options; };
  M.showPrivacyOptions = function () {
    var A = nativeAdMob(); if (!A) return Promise.resolve();
    return A.showPrivacyOptionsForm().then(function () { return A.requestConsentInfo({}); }).then(function (i) {
      applyConsent(i); if (consent.ok) nativeInit(); M.refresh();
    });
  };

  // ---------- támogatói jogosultság (mindhárom összeg ugyanazt adja) ----------
  M.entitlement = function () { return lsGet(ENT_KEY); };
  // Az Android-appban nincs támogatás, amíg nincs Google Play Billing: az oldal rejtett, a korábbi teszt-támogatás sem számít.
  M.supportAvailable = function () {
    if (CFG.support.mode === 'off') return false;
    try { return !(G.Capacitor && G.Capacitor.isNativePlatform && G.Capacitor.isNativePlatform()); } catch (e) { return true; }
  };
  M.isSupporter = function () {
    if (!M.supportAvailable()) return false;
    var e = lsGet(ENT_KEY);
    return !!(e && e.active && Date.now() < e.until);
  };
  M.isTestSupport = function () { var e = lsGet(ENT_KEY); return !!(e && e.mode === 'test'); };
  function setEnt(e) { lsSet(ENT_KEY, e); M.refresh(); }

  M.activateTestSupport = function (tier) {
    setEnt({ active: true, tier: tier, mode: 'test', until: Date.now() + 30 * 864e5, verifiedAt: Date.now() });
  };
  M.cancelTestSupport = function () { try { localStorage.removeItem(ENT_KEY); } catch (e) { } M.refresh(); };

  M.checkoutUrl = function (tier) {
    var url = CFG.support.paymentLinks[tier];
    if (!url) return '';
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'client_reference_id=' + encodeURIComponent(M.installId());
  };

  // Szerveroldali ellenőrzés (a titkos kulcs a szerveren marad). Hiba / offline esetén a korábbi állapot érvényes marad.
  M.verify = function (params) {
    if (CFG.support.mode !== 'stripe' || !CFG.support.verifyUrl || !M.online()) return Promise.resolve(M.isSupporter());
    var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    return fetch(CFG.support.verifyUrl + (CFG.support.verifyUrl.indexOf('?') >= 0 ? '&' : '?') + q, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.active) setEnt({ active: true, tier: d.tier, mode: 'stripe', customer: d.customer, until: d.periodEnd * 1000 + CFG.support.graceDays * 864e5, verifiedAt: Date.now() });
        else if (d && d.active === false) { var e = lsGet(ENT_KEY); if (e && e.mode === 'stripe') { e.active = false; setEnt(e); } }
        return M.isSupporter();
      })
      .catch(function () { return M.isSupporter(); });
  };
  M.reverifyIfStale = function () {
    var e = lsGet(ENT_KEY);
    if (e && e.mode === 'stripe' && e.customer && Date.now() - (e.verifiedAt || 0) > 864e5) M.verify({ customer: e.customer });
  };

  // ---------- reklámsáv ----------
  M.adsMode = function () { return CFG.ads.mode; };
  M.adsAllowed = function () { return CFG.ads.mode !== 'off' && M.online() && !M.isSupporter(); };
  var bar = null, adsenseLoaded = false, bannerFilled = false;

  function loadAdsense() {
    if (adsenseLoaded || !CFG.ads.adsenseClient) return;
    adsenseLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(CFG.ads.adsenseClient);
    s.crossOrigin = 'anonymous';
    if (CFG.ads.h5TestMode) s.setAttribute('data-adbreak-test', 'on');
    s.onerror = function () { hideBar(); };
    document.head.appendChild(s);
    G.adsbygoogle = G.adsbygoogle || [];
    G.adBreak = G.adConfig = function (o) { G.adsbygoogle.push(o); };
    G.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  }

  function hideBar() { if (bar) { bar.classList.remove('on'); bar.innerHTML = ''; } bannerFilled = false; }

  // Nézetváltáskor hívódik: itt dől el, kell-e helyet hagyni a sávnak (így megjelenésekor semmi sem ugrik el)
  M.refresh = function () {
    if (nativeAdMob()) {
      if (M.adsAllowed() && !quiet()) ensureConsent();
      nativeBanner(consent.ok && M.adsAllowed() && !quiet());
      return;
    }
    bar = bar || document.getElementById('adbar');
    var allowed = M.adsAllowed() && !document.body.classList.contains('focus-mode') && (CFG.ads.mode === 'test' || (CFG.ads.mode === 'google' && CFG.ads.adsenseClient && CFG.ads.bannerSlot));
    document.documentElement.classList.toggle('ad-space', !!allowed);
    if (!bar) return;
    if (!allowed) { hideBar(); return; }
    if (CFG.ads.mode === 'test') {
      if (!bar.classList.contains('on')) {
        bar.innerHTML = tr('<div class="ad-test"><span class="ad-tag">TESZT-HIRDETÉS</span><span>Itt jelenik majd meg egy visszafogott hirdetés. Ez demó: nem valódi reklám, nem termel bevételt.</span><a href="#/tamogatas">Reklámmentesen ♥</a></div>');
        bar.classList.add('on');
      }
      return;
    }
    if (bannerFilled) return;
    loadAdsense();
    bar.innerHTML = '<ins class="adsbygoogle" style="display:inline-block;width:320px;height:50px" data-ad-client="' + CFG.ads.adsenseClient + '" data-ad-slot="' + CFG.ads.bannerSlot + '"></ins>';
    try { (G.adsbygoogle = G.adsbygoogle || []).push({}); } catch (e) { hideBar(); return; }
    var ins = bar.querySelector('ins'), tries = 0;
    var iv = setInterval(function () {
      tries++;
      var st = ins.getAttribute('data-ad-status');
      if (st === 'filled') { bannerFilled = true; bar.classList.add('on'); clearInterval(iv); }
      else if (st === 'unfilled' || tries > 20 || !M.adsAllowed()) { hideBar(); clearInterval(iv); }
    }, 500);
  };

  // ---------- Bob önkéntes reklámnézési kérése a meccs után ----------
  // el: az eredménykártya helye. Csak online, nem támogatónak, bekapcsolt beállításnál ÉS ténylegesen elérhető hirdetésnél jelenik meg.
  M.offerReward = function (el, robert) {
    if (!el) return;
    var settings = BC.Store.P.settings;
    if (settings.rewardAsk === false || !M.adsAllowed()) return;
    var A = nativeAdMob();
    if (A) {
      if (!consent.ok) return;
      renderAsk(el, robert, function (done) {
        A.prepareRewardVideoAd({ adId: CFG.ads.native.rewardId, isTesting: CFG.ads.native.testing })
          .then(function () { return A.showRewardVideoAd(); })
          .then(function () { done(true); })
          .catch(function () { done(false); });
      }, false);
      return;
    }
    if (CFG.ads.mode === 'test') { renderAsk(el, robert, playTestAd, true); return; }
    if (CFG.ads.mode !== 'google' || !CFG.ads.adsenseClient) return;
    loadAdsense();
    var shown = false;
    try {
      G.adBreak({
        type: 'reward', name: 'post_game_support',
        beforeReward: function (showAdFn) { shown = true; renderAsk(el, robert, function (done) { M._done = done; showAdFn(); }, false); },
        adViewed: function () { if (M._done) M._done(true); },
        adDismissed: function () { if (M._done) M._done(false); },
        adBreakDone: function () { if (!shown) el.innerHTML = ''; }
      });
    } catch (e) { el.innerHTML = ''; }
  };

  function renderAsk(el, robert, play, isTest) {
    el.innerHTML = '<div class="ask-card"><div class="ask-av">' + BC.Bob.svg(BC.Store.stage(), 'wink') + '</div><div class="ask-body">' +
      tr('<p><b>Jó parti volt! Támogatod a fejlesztőt egy rövid reklám megnézésével?</b></p>') +
      '<small class="muted">' + (isTest ? tr('TESZTMÓD: 15 másodperces demóvideó – nem valódi reklám, nem termel bevételt.') : tr('Rövid videóhirdetés. Önkéntes – a játékban semmilyen előnyt nem ad, és nélküle is minden elérhető.')) + '</small>' +
      tr('<div class="ask-btns"><button class="btn small gold" data-a="yes">Megnézem</button><button class="btn small ghost" data-a="no">Most nem</button></div></div></div>');
    el.querySelector('[data-a=no]').onclick = function () {
      el.innerHTML = '<p class="ask-reply">' + (robert ? tr('Természetesen. Jó játékot a következő partihoz!') : tr('Semmi gond! Irány a következő parti – a teám már melegszik.')) + '</p>';
    };
    el.querySelector('[data-a=yes]').onclick = function () {
      play(function (watched) {
        el.innerHTML = '<p class="ask-reply">' + (watched ? (robert ? tr('Köszönöm a támogatást! A királyság hálás.') : tr('Köszönöm szépen a támogatást! A bajuszom is meghajol.')) : tr('Semmi baj, köszönöm, hogy megpróbáltad!')) + '</p>';
      });
    };
  }

  // Tesztmód: jól látható, egyértelműen jelölt demóvideó (bármikor bezárható)
  function playTestAd(done) {
    var o = document.createElement('div');
    o.className = 'testad';
    o.innerHTML = tr('<div class="testad-box"><div class="ad-tag">TESZT-HIRDETÉS · nem valódi reklám, nem termel bevételt</div>') +
      tr('<div class="testad-anim"><span>♛</span></div><p>Itt jelenne meg a szolgáltató kb. 15 másodperces videója.</p>') +
      tr('<div class="testad-bar"><i></i></div><div class="testad-row"><span id="taLeft">15</span><button class="btn small ghost" id="taClose">Bezárás</button></div></div>');
    document.body.appendChild(o);
    var left = 15, fin = false;
    var iv = setInterval(function () {
      left--; var l = o.querySelector('#taLeft'); if (l) l.textContent = left > 0 ? tr('{n} mp', { n: left }) : tr('Kész');
      if (left <= 0) end(true);
    }, 1000);
    o.querySelector('.testad-bar i').style.animationDuration = '15s';
    function end(w) { if (fin) return; fin = true; clearInterval(iv); o.remove(); done(w); }
    o.querySelector('#taClose').onclick = function () { end(left <= 0); };
  }

  // internet visszatérésekor csak akkor jelenik meg azonnal a sáv, ha a helye már le volt foglalva – különben a következő nézetváltáskor
  G.addEventListener('online', function () { if (document.documentElement.classList.contains('ad-space')) M.refresh(); M.reverifyIfStale(); });
  G.addEventListener('offline', function () { nativeBanner(false); hideBar(); var s = document.querySelectorAll('.ask-card'); s.forEach(function (x) { x.parentNode.innerHTML = ''; }); });
})(window);

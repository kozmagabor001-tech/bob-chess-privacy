/* Bob Chess – nyelvkezelés. A forrásnyelv a magyar: a kódban t('magyar szöveg', {változók}) áll,
   a nyelvi csomagok (js/lang/*.js) ehhez adnak fordítást. Új nyelv = egy új csomagfájl + felvétel az index.html-be és az sw.js-be. */
(function (G) {
  'use strict';
  var BC = G.BC = G.BC || {};
  var KEY = 'bobchess.lang.v1';
  var packs = { hu: { name: 'Magyar', flag: '🇭🇺', locale: 'hu-HU', strings: {} } };

  function fmt(s, v) {
    if (!v) return s;
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(v, k) ? v[k] : m; });
  }

  function detect() {
    var saved = null;
    try { saved = G.localStorage.getItem(KEY); } catch (e) { }
    if (saved) return saved;
    var langs = (G.navigator && (G.navigator.languages || [G.navigator.language])) || [];
    for (var i = 0; i < langs.length; i++) {
      var c = String(langs[i] || '').slice(0, 2).toLowerCase();
      if (['hu', 'en', 'de', 'es', 'pt', 'hi'].indexOf(c) >= 0) return c;
    }
    return 'en';
  }

  var I = BC.I18N = {
    lang: detect(),
    packs: packs,
    register: function (code, pack) { packs[code] = pack; },
    t: function (s, v) {
      var p = packs[I.lang], r = p && p.strings ? p.strings[s] : null;
      return fmt(r != null ? r : s, v);
    },
    locale: function () { return (packs[I.lang] || packs.hu).locale || 'hu-HU'; },
    available: function () { return Object.keys(packs).map(function (k) { return { code: k, name: packs[k].name, flag: packs[k].flag }; }); },
    set: function (code) {
      try { G.localStorage.setItem(KEY, code); } catch (e) { }
      G.location.reload();
    },
    fmt: fmt
  };
  if (G.document) G.document.documentElement.lang = I.lang;
})(window);
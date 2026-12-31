/* Bob Chess – költözés: a régi github.io-s címről érkező játékos haladásának átvétele.
   A régi oldal a mentést a cím # utáni részében adja át (ez nem jut el a szerverhez): #koltozes=<JSON>
   Csak akkor írunk, ha itt még nincs haladás, és csak megtisztított adatot (bárki készíthet ilyen linket). */
(function (G) {
  'use strict';
  var PRE = '#koltozes=', PROFILE = 'bobchess.profile.v1';
  var hash = (G.location && G.location.hash) || '';
  if (hash.indexOf(PRE) !== 0) return;

  function clean(v, depth) {
    if (depth > 12) return null;
    if (typeof v === 'string') return v.replace(/[<>&`]/g, '').replace(/'/g, '’').replace(/"/g, '”');
    if (typeof v === 'number' || typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.map(function (x) { return clean(x, depth + 1); });
    var out = {};
    Object.keys(v).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      out[clean(k, 0)] = clean(v[k], depth + 1);
    });
    return out;
  }
  function hasProgress() {
    var p = null;
    try { p = JSON.parse(G.localStorage.getItem(PROFILE) || 'null'); } catch (e) { }
    return !!(p && (p.totalXp > 0 || (p.games && p.games.length)));
  }

  var route = '#/';
  try {
    if (hash.length > 1000000) throw new Error('túl nagy');
    var d = JSON.parse(decodeURIComponent(hash.slice(PRE.length)));
    if (typeof d.r === 'string' && /^#\/[a-z0-9\/|-]*$/i.test(d.r)) route = d.r;
    if (d.d && d.d[PROFILE] && !hasProgress()) {
      [PROFILE, 'bobchess.current.v1', 'bobchess.lastgame.v1'].forEach(function (k) {
        if (typeof d.d[k] !== 'string') return;
        var o = JSON.parse(d.d[k]);
        if (o && typeof o === 'object' && !Array.isArray(o)) G.localStorage.setItem(k, JSON.stringify(clean(o, 0)));
      });
    }
    var lang = d.d && d.d['bobchess.lang.v1'];
    if (/^(hu|en|de|es|pt|hi)$/.test(lang || '') && !G.localStorage.getItem('bobchess.lang.v1')) G.localStorage.setItem('bobchess.lang.v1', lang);
  } catch (e) { }
  try { G.history.replaceState(null, '', G.location.pathname + route); } catch (e) { G.location.hash = route; }
})(window);

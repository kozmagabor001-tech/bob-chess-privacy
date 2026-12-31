/* Bob Chess – játékosprofil: XP, szint, statisztika, visszatérő gyengeségek (localStorage) */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC;
  var KEY = 'bobchess.profile.v1';

  var WEAK_META = {
    hanging: { name: tr('Védtelenül hagyott figurák'), desc: tr('Lépés után ütésben hagysz figurát, amit az ellenfél ingyen elvihet.'), tip: tr('Minden lépés előtt kérdezd meg: mit üthet le most az ellenfél?'), lessons: ['utes'], themes: ['hanging', 'tactic'] },
    missedTactic: { name: tr('Kihagyott taktikák'), desc: tr('Az ellenfél hibázott, de nem használtad ki: elnyerhettél volna egy figurát.'), tip: tr('Keresd a sakkokat, ütéseket és fenyegetéseket – ebben a sorrendben.'), lessons: ['villa', 'kotes'], themes: ['fork', 'pin', 'tactic'] },
    missedMate: { name: tr('Kihagyott mattok'), desc: tr('Matt volt a táblán, de elsiklottál felette.'), tip: tr('Ha az ellenséges király gyengén védett, nézd végig az összes sakkot!'), lessons: ['matt'], themes: ['mate1', 'mate2'] },
    allowMate: { name: tr('Királybiztonság'), desc: tr('Olyan lépést tettél, ami után mattot kaphattál.'), tip: tr('Sáncolj időben, és figyeld az ellenfél sakkjait!'), lessons: ['sakk', 'kulonleges', 'megnyitas'], themes: ['mate1', 'mate2'] },
    opening: { name: tr('Megnyitás'), desc: tr('Az első lépésekben pontatlanul játszol.'), tip: tr('Gyaloggal a tábla közepére, huszárok és futók ki a hátsó sorból, aztán sáncolj – és ne lépj kétszer ugyanazzal a figurával!'), lessons: ['megnyitas'], themes: ['hanging'] },
    endgame: { name: tr('Végjáték'), desc: tr('Kevés figuránál pontatlanul játszol.'), tip: tr('A parti végén a király is harcol: vidd a tábla közepe felé!'), lessons: ['vegjatek', 'patt'], themes: ['endgame', 'mate1'] }
  };

  function defaults() {
    return {
      v: 1, onboarded: false, startLevel: null, xp: 0, level: 1, totalXp: 0,
      lessons: {}, puzzles: {}, themeStats: {}, games: [],
      weak: { hanging: 0, missedTactic: 0, missedMate: 0, allowMate: 0, opening: 0, endgame: 0 },
      stats: { games: 0, wins: 0, losses: 0, draws: 0, puzzles: 0, lessons: 0, brilliant: 0 },
      settings: { botLevel: 2, color: 'w', liveHelp: true, rewardAsk: true },
      seenStage: 0, created: Date.now()
    };
  }

  function merge(base, saved) {
    for (var k in saved) {
      if (saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) && base[k] && typeof base[k] === 'object') merge(base[k], saved[k]);
      else base[k] = saved[k];
    }
    return base;
  }

  var P = defaults();
  try { var raw = G.localStorage && G.localStorage.getItem(KEY); if (raw) P = merge(defaults(), JSON.parse(raw)); } catch (e) { P = defaults(); }
  // A gyalogos lecke azonosítója korábban nyelvenként más volt: a régi haladást átvezetjük az egységes névre.
  ['pawn', 'Bauer', 'peón', 'peão', 'प्यादा'].forEach(function (old) {
    if (!P.lessons[old]) return;
    if (!P.lessons.gyalog) P.lessons.gyalog = P.lessons[old]; else P.stats.lessons = Math.max(0, P.stats.lessons - 1);
    delete P.lessons[old];
  });

  function save() { try { G.localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } }
  function xpNeed(level) { return 150 + 50 * (level - 1); }

  function addXP(n) {
    var before = P.level, stageBefore = BC.Bob.stageForLevel(P.level);
    P.xp += n; P.totalXp += n;
    while (P.xp >= xpNeed(P.level)) { P.xp -= xpNeed(P.level); P.level++; }
    save();
    var stageAfter = BC.Bob.stageForLevel(P.level);
    return { gained: n, levelUp: P.level > before, level: P.level, stageUp: stageAfter > stageBefore, stage: stageAfter, stageBefore: stageBefore };
  }

  function bumpWeak(key, amount) {
    if (!(key in P.weak)) return;
    P.weak[key] = Math.max(0, Math.min(10, P.weak[key] + amount));
  }

  function recordGame(g) {
    P.games.push(g);
    if (P.games.length > 40) P.games.shift();
    P.stats.games++;
    if (g.outcome === 'win') P.stats.wins++; else if (g.outcome === 'loss') P.stats.losses++; else P.stats.draws++;
    P.stats.brilliant += (g.counts && g.counts.brilliant) || 0;
    // gyengeségek: régi értékek halványulnak, a friss hibák számítanak
    var tags = g.tags || {};
    for (var k in P.weak) P.weak[k] = Math.round((P.weak[k] * 0.8 + (tags[k] || 0)) * 100) / 100;
    save();
  }

  // Kíméletes napi cél: csak számláló, nincs sorozat, amit el lehetne veszíteni.
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function todayCount() { return P.daily && P.daily.date === dayKey() ? P.daily.n : 0; }
  function bumpDaily() { if (!P.daily || P.daily.date !== dayKey()) P.daily = { date: dayKey(), n: 0 }; P.daily.n++; }
  function recordPuzzle(pz, success, firstTry) {
    var rec = P.puzzles[pz.id] || { solved: false, attempts: 0 };
    rec.attempts++;
    var first = !rec.solved && success;
    if (success) { rec.solved = true; if (firstTry) rec.clean = true; }
    P.puzzles[pz.id] = rec;
    var ts = P.themeStats[pz.theme] || { ok: 0, fail: 0 };
    if (success && firstTry) ts.ok++; else ts.fail++;
    P.themeStats[pz.theme] = ts;
    var meta = BC.PUZZLE_THEMES[pz.theme];
    if (meta && meta.weak) bumpWeak(meta.weak, success && firstTry ? -0.3 : 0.4);
    if (first) P.stats.puzzles++;
    if (success) bumpDaily();
    save();
    return first;
  }

  function recordLesson(id) {
    var first = !P.lessons[id];
    P.lessons[id] = { done: true, at: Date.now() };
    if (first) P.stats.lessons++;
    save();
    return first;
  }

  function weaknesses() {
    return Object.keys(P.weak).map(function (k) { return { key: k, score: P.weak[k], meta: WEAK_META[k] }; })
      .filter(function (w) { return w.score >= 0.6; })
      .sort(function (a, b) { return b.score - a.score; });
  }

  function reset() { P = defaults(); save(); BC.Store.P = P; }

  BC.Store = {
    P: P, save: save, xpNeed: xpNeed, addXP: addXP, recordGame: recordGame, recordPuzzle: recordPuzzle, todayCount: todayCount, recordLesson: recordLesson,
    weaknesses: weaknesses, WEAK_META: WEAK_META, reset: reset,
    stage: function () { return BC.Bob.stageForLevel(BC.Store.P.level); },
    robert: function () { return BC.Bob.stageForLevel(BC.Store.P.level) >= 2; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* Bob Chess – lépésminősítés, tippek, parti-elemzés */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC, C = BC.Chess, AI = BC.AI;
  var MATE = AI.MATE;

  var CLASSES = {
    brilliant: { name: tr('Zseniális'), sym: '!!', color: '#22c3a6', icon: '💎' },
    great: { name: tr('Kiváló'), sym: '!', color: '#4f8fe8', icon: '🌟' },
    best: { name: tr('Legjobb'), sym: '★', color: '#7fbf3f', icon: '⭐' },
    good: { name: tr('Jó'), sym: '✓', color: '#9bb862', icon: '👍' },
    inaccuracy: { name: tr('Pontatlan'), sym: '?!', color: '#f0c13c', icon: '🤔' },
    mistake: { name: tr('Hiba'), sym: '?', color: '#f08a2c', icon: '😬' },
    blunder: { name: tr('Súlyos hiba'), sym: '??', color: '#e3463f', icon: '😱' }
  };
  var ORDER = ['brilliant', 'great', 'best', 'good', 'inaccuracy', 'mistake', 'blunder'];
  var VAL = C.PIECE_VALUES;

  function winPct(score) {
    if (AI.isMateScore(score)) return score > 0 ? 100 : 0;
    var cp = Math.max(-2000, Math.min(2000, score));
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  }
  function moveAccuracy(loss) {
    return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
  }
  function sameMove(a, b) { return a && b && a.from === b.from && a.to === b.to && (a.promo || 0) === (b.promo || 0); }

  function phaseOf(pos) {
    var b = pos.board, ph = 0, W = [0, 0, 1, 1, 2, 4, 0];
    for (var sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } if (b[sq]) ph += W[b[sq] & 7]; }
    return ph;
  }

  // A lépésre következő fél teljes elemzése: minden lépés értéke
  function analyzePosition(pos, depth, timeMs) {
    var list = AI.searcher.analyzeAll(pos, depth || 3, timeMs || 2500);
    return { list: list, best: list[0], turn: pos.turn, fen: pos.fen(), depth: list.depth };
  }

  // Mit fenyeget az ellenfél, ha mi "passzolnánk"? (legnagyobb nyereségű ütés)
  function threatOf(pos) {
    if (pos.inCheck(pos.turn)) return null;
    var us = pos.turn;
    pos.makeNull();
    var caps = pos.legalMoves().filter(function (m) { return m.captured; });
    var best = null;
    for (var i = 0; i < caps.length; i++) {
      var m = caps[i];
      var gain = VAL[m.captured & 7] - (pos.attacked(m.to, us) ? VAL[m.piece & 7] : 0);
      if ((m.captured & 7) === C.KING) continue;
      if (gain >= 100 && (!best || gain > best.gain)) best = { gain: gain, sq: m.to, piece: m.captured & 7, by: m.piece & 7, from: m.from };
    }
    pos.unmakeNull();
    return best;
  }

  // Egy megtett lépés minősítése. info = analyzePosition(pos) a lépés ELŐTTI állásra.
  function classify(pos, info, move, prevMove) {
    var list = info.list, best = list[0];
    var played = null;
    for (var i = 0; i < list.length; i++) if (sameMove(list[i].move, move)) { played = list[i]; break; }
    if (!played) played = { move: move, score: best.score };
    var bestScore = best.score, playedScore = played.score;
    var wpBefore = winPct(bestScore), wpAfter = winPct(playedScore);
    var loss = Math.max(0, wpBefore - wpAfter);
    var isBest = sameMove(best.move, move) || playedScore >= bestScore;
    var cls;
    var matBefore = AI.materialEval(pos);
    pos.make(move);
    var matStatic = -AI.materialEval(pos);
    var matAfterEx = -AI.materialAfterExchanges(pos);
    var givesCheck = pos.inCheck(pos.turn);
    pos.unmake();
    var sacrifice = matAfterEx <= matBefore - 150 && matAfterEx <= matStatic - 150;
    if (isBest) {
      var second = list.length > 1 ? list[1].score : null;
      var recapture = prevMove && prevMove.captured && move.to === prevMove.to;
      if (sacrifice && playedScore >= -50 && wpBefore < 93 && list.length > 1) cls = 'brilliant';
      else if (second !== null && !recapture && winPct(bestScore) - winPct(second) >= 18 && wpBefore > 15 && wpBefore < 95) cls = 'great';
      else cls = 'best';
    } else if (loss <= 1.5) cls = 'best';
    else if (loss <= 6) cls = 'good';
    else if (loss <= 12) cls = 'inaccuracy';
    else if (loss <= 22) cls = 'mistake';
    else cls = 'blunder';

    // A hiba jellege (a fejlődési profilhoz)
    var tags = [];
    if (AI.isMateScore(bestScore) && bestScore > 0 && !(AI.isMateScore(playedScore) && playedScore > 0)) tags.push('missedMate');
    if (AI.isMateScore(playedScore) && playedScore < 0 && !(AI.isMateScore(bestScore) && bestScore < 0)) tags.push('allowMate');
    if (matStatic - matAfterEx >= 200 && cls !== 'brilliant' && loss > 6) tags.push('hanging');
    if (!tags.length && loss > 6) {
      var bm = best.move;
      pos.make(bm);
      var gainBest = -AI.materialAfterExchanges(pos);
      var bestChecks = pos.inCheck(pos.turn);
      pos.unmake();
      if (gainBest - matBefore >= 200 || (bestChecks && bestScore - playedScore >= 200)) tags.push('missedTactic');
    }
    var ph = phaseOf(pos);
    if (pos.full <= 10 && ph >= 18) tags.push('opening');
    if (ph <= 8) tags.push('endgame');

    return {
      cls: cls, loss: loss, accuracy: moveAccuracy(loss),
      bestMove: best.move, bestScore: bestScore, playedScore: playedScore,
      wpBefore: wpBefore, wpAfter: wpAfter, givesCheck: givesCheck, sacrifice: sacrifice,
      tags: tags, isError: cls === 'mistake' || cls === 'blunder'
    };
  }

  // Fokozatos tipp: 1 = szóbeli, 2 = figura kijelölése, 3 = lépés megmutatása
  // ---------- Érthető lépésleírás (kezdőknek: nem kód, hanem „huszárral a g3-ra”) ----------
  var HU_INSTR = ['', 'gyaloggal', 'huszárral', 'futóval', 'bástyával', 'vezérrel', 'királlyal'];
  function isHu() { return !(BC.I18N && BC.I18N.lang) || BC.I18N.lang === 'hu'; }
  function huArt(sq) { return 'aef'.indexOf(C.sqName(sq)[0]) >= 0 ? 'az' : 'a'; }
  function huRa(sq) { return '368'.indexOf(C.sqName(sq)[1]) >= 0 ? 'ra' : 're'; }
  function rookSqOfCastle(m) { var rank = m.to >> 4, kingSide = (m.to & 7) > (m.from & 7); return C.sqName((rank << 4) | (kingSide ? 7 : 0)); }
  function plain(pos, m) {
    if (m.flags & C.F_CASTLE) {
      var rs = rookSqOfCastle(m);
      return isHu() ? 'sáncolás ' + ('aef'.indexOf(rs[0]) >= 0 ? 'az ' : 'a ') + rs + ' mezőn álló bástyával' : tr('sáncolás a(z) {sq} mezőn álló bástyával', { sq: rs });
    }
    var to = C.sqName(m.to), t = m.piece & 7;
    if (isHu()) return HU_INSTR[t] + ' ' + huArt(m.to) + ' ' + to + '-' + huRa(m.to);
    return tr('{piece} a(z) {to} mezőre', { piece: C.PIECE_NAMES[t], to: to });
  }
  // Tipp 3. szint: egyértelmű, kezdőbarát utasítás
  function plainHint(pos, m, robert) {
    if (isHu()) {
      if (m.flags & C.F_CASTLE) return 'Sáncolj el ' + ('aef'.indexOf(rookSqOfCastle(m)[0]) >= 0 ? 'az ' : 'a ') + rookSqOfCastle(m) + ' mezőn álló bástyával!';
      var t = m.piece & 7, to = C.sqName(m.to);
      return (m.captured ? 'Üss ' : 'Lépj ') + 'a ' + HU_INSTR[t] + ' ' + huArt(m.to) + ' ' + to + '-' + huRa(m.to) + '!';
    }
    return (robert ? tr('A legjobb folytatás: ') : tr('Én ezt lépném: ')) + plain(pos, m) + '.';
  }

  function hint(pos, info, level, robert) {
    var best = info.list[0], m = best.move;
    var pname = C.PIECE_NAMES[m.piece & 7];
    var res = { move: m, square: null, arrow: null, text: '' };
    if (level >= 3) {
      res.arrow = [m.from, m.to]; res.square = m.from;
      res.text = plainHint(pos, m, robert) + ' ' + because(describe(pos, m, best.score));
      return res;
    }
    if (level === 2) {
      res.square = m.from;
      res.text = robert ? tr('A(z) {sq} mezőn álló {piece} kulcsszerepet kap. Hová vezetnéd?', { sq: C.sqName(m.from), piece: pname })
        : tr('Ezzel a figurával lépj: {piece} a(z) {sq} mezőn!', { sq: C.sqName(m.from), piece: pname });
      return res;
    }
    var threat = threatOf(pos);
    if (AI.isMateScore(best.score) && best.score > 0) {
      res.text = robert ? tr('Az ellenséges király sebezhető. Vizsgáld meg az összes sakkot!') : tr('Itt matt van a levegőben! Nézd meg a sakkot adó lépéseket.');
    } else if (threat && !m.captured && threat.gain >= 200) {
      res.text = (robert ? tr('Mielőtt támadnál, nézd meg, mit akar az ellenfél. ') : tr('Vigyázz! ')) +
        tr('A(z) {sq} mezőn álló {piece} veszélyben van.', { sq: C.sqName(threat.sq), piece: C.PIECE_NAMES[threat.piece] });
    } else if (m.captured) {
      res.text = robert ? tr('Van a táblán egy figura, amely nincs kellően védve.') : tr('Van egy ütés, ami megéri. Keresd a védtelen figurákat!');
    } else if (m.flags & C.F_CASTLE) {
      res.text = robert ? tr('A királyod biztonsága most mindennél fontosabb.') : tr('Ideje biztonságba helyezni a királyt!');
    } else {
      pos.make(m); var chk = pos.inCheck(pos.turn); pos.unmake();
      if (chk) res.text = robert ? tr('Egy jól időzített sakk megnyithatja a kaput.') : tr('Egy sakk most nagyon hasznos lehet!');
      else res.text = robert ? tr('Melyik figurád áll tétlenül? Talán a ') + pname + '...' : tr('Gondolj a(z) ') + pname + tr(' lépéseire!');
    }
    return res;
  }


  // ---------- Érthető magyarázat a motor adataiból ----------
  var MY_ACC = ['', tr('gyalogodat'), tr('huszárodat'), tr('futódat'), tr('bástyádat'), tr('vezéredet'), tr('királyodat')];
  function bestCapture(pos) {
    var best = null, them = pos.turn ^ 1;
    pos.legalMoves().forEach(function (m) {
      if (!m.captured || (m.captured & 7) === C.KING) return;
      var gain = VAL[m.captured & 7] - (pos.attacked(m.to, them) ? VAL[m.piece & 7] : 0);
      if (gain >= 100 && (!best || gain > best.gain)) best = { m: m, gain: gain };
    });
    return best;
  }

  // Hány mezőre léphet az adott mezőn álló figura? (a másik fél lépésjogától függetlenül)
  function reach(p, sq) {
    var q = p, side = p.board[sq] >> 3;
    if (p.turn !== side) { q = p.clone(); q.makeNull(); }
    return q.legalMoves().filter(function (x) { return x.from === sq; }).length;
  }
  function points(type) { return Math.round(VAL[type] / 100); }
  function noPawnOnFile(p, file) {
    for (var r = 0; r < 8; r++) if ((p.board[(r << 4) | file] & 7) === C.PAWN) return false;
    return true;
  }
  // Mely ellenséges figurákat támadja a most lépett figura úgy, hogy az ütés meg is éri?
  function targets(after, sq) {
    var q = after.clone(), them = after.turn, my = q.board[sq] & 7, out = [];
    q.makeNull();
    q.legalMoves().forEach(function (x) {
      if (x.from !== sq || !x.captured || (x.captured & 7) === C.KING) return;
      if (out.some(function (o) { return o.to === x.to; })) return;
      if (VAL[x.captured & 7] - (q.attacked(x.to, them) ? VAL[my] : 0) >= 100) out.push(x);
    });
    return out;
  }

  // Miért jó egy lépés? Rövid, teljesen kezdőnek is érthető okok; a „mert” után illeszkednek.
  function describe(pos, m, score) {
    var f = [], N = C.PIECE_NAMES, ACC = C.PIECE_NAMES_ACC;
    var us = pos.turn, them = us ^ 1, type = m.piece & 7, ph = phaseOf(pos);
    var after = pos.clone(); after.make(m);
    if (after.status().reason === 'checkmate') return [tr('ez matt: az ellenfél királya nem tud megmenekülni, és ezzel nyersz')];
    if (score != null && AI.isMateScore(score) && score > 0) {
      var n = AI.mateIn(score);
      f.push(n <= 1 ? tr('innen hamarosan mattot adsz') : tr('innen {n} lépésen belül mattot adsz, bárhogy védekezik az ellenfél', { n: n }));
    }
    if (m.captured) {
      var v = { piece: ACC[m.captured & 7], n: points(m.captured & 7) };
      f.push(after.attacked(m.to, them) ? tr('leüt egy {piece} ({n} pont)', v) : tr('leüt egy {piece} ({n} pont), és nem tudják visszaütni', v));
    }
    if (m.promo) f.push(tr('a gyalogból új, erős figura lesz'));
    if (m.flags & C.F_CASTLE) f.push(tr('a király a tábla széle felé, biztonságosabb helyre kerül, és a bástya is játékba lép'));
    var threat = threatOf(pos), check = after.inCheck(after.turn);
    // villa: egyszerre két célpont
    var tg = targets(after, m.to);
    if (check && tg.length && after.board[m.to] && !after.attacked(m.to, them)) {
      f.push(tr('egyszerre támadja a királyt és még egy figurát: {piece} ({sq}). A királyt menteni kell, a másikat utána leütheted', { piece: N[tg[0].captured & 7], sq: C.sqName(tg[0].to) }));
    } else if (check && !f.length) f.push(tr('sakkot ad: az ellenfélnek most a királyát kell mentenie, másra nincs ideje'));
    else if (!check && tg.length >= 2 && !after.attacked(m.to, them)) {
      f.push(tr('egyszerre két figurát támad: {a} ({s1}) és {b} ({s2}). Az ellenfél nehezen menti meg mindkettőt', { a: N[tg[0].captured & 7], s1: C.sqName(tg[0].to), b: N[tg[1].captured & 7], s2: C.sqName(tg[1].to) }));
    }
    if (threat && !m.captured && !check) {
      var saved = m.from === threat.sq ? !after.attacked(m.to, them) : false;
      if (m.from !== threat.sq) { var still = bestCapture(after); saved = !still || still.m.to !== threat.sq; }
      if (saved) f.push(tr('megmenti ezt a figurádat, amit különben leütnének: {piece} ({sq})', { piece: N[threat.piece], sq: C.sqName(threat.sq) }));
    }
    if (!f.length) {
      after.makeNull();
      var t = bestCapture(after);
      after.unmakeNull();
      if (t && t.gain >= 200) f.push(tr('azzal fenyeget, hogy a következő lépésben leütöd ezt: {piece} ({sq})', { piece: N[t.m.captured & 7], sq: C.sqName(t.m.to) }));
    }
    if (f.length) return f;
    // Csendes lépések: mit nyer vele a figura?
    var file = m.to & 7, rank = m.from >> 4, home = us === 0 ? 0 : 7;
    if (type === C.PAWN) {
      if (ph <= 8) return [tr('a gyalog közelebb kerül a tábla végéhez, ahol vezér lehet belőle')];
      if (pos.full <= 10 && (file === 3 || file === 4)) return [tr('a gyalog a tábla közepét foglalja el, és utat nyit a mögötte álló figuráknak')];
      return [];
    }
    if (type === C.KING) {
      var mid = function (sq) { return Math.max(Math.abs((sq & 7) - 3.5), Math.abs((sq >> 4) - 3.5)); };
      return ph <= 8 && mid(m.to) < mid(m.from) ? [tr('a király a tábla közepe felé megy, ahol a parti végén sokat segít')] : [];
    }
    if (type === C.ROOK && noPawnOnFile(pos, file) && !noPawnOnFile(pos, m.from & 7)) return [tr('a bástya olyan oszlopra kerül, ahol nincs gyalog az útjában')];
    var a = reach(pos, m.from), b = reach(after, m.to);
    if (b > a) {
      var r = { a: a, b: b };
      return [(type === C.KNIGHT || type === C.BISHOP) && rank === home && pos.full <= 12
        ? tr('új figurát hozol játékba: eddig {a} mezőre léphetett, innen már {b} mezőre', r)
        : tr('a figura jobb helyre kerül: eddig {a} mezőre léphetett, innen már {b} mezőre', r)];
    }
    return [];
  }
  function because(list) { return list.length ? tr('Azért jó, mert {why}.', { why: list.join('; ') }) : ''; }

  // Mit üthet le az ellenfél a megtett lépés után, és miért baj? (üres, ha nincs ilyen)
  function danger(pos, played) {
    var after = pos.clone(); after.make(played);
    var bc = bestCapture(after);
    if (!bc) return '';
    var cap = bc.m.captured & 7, by = bc.m.piece & 7;
    return tr('Most az ellenfél leütheti a {piece} ({sq}) ezzel: {san}.', { piece: MY_ACC[cap], sq: C.sqName(bc.m.to), san: plain(after, bc.m) }) + ' ' +
      (after.attacked(bc.m.to, pos.turn) ? tr('Visszaüthetsz ugyan, de {a} pontot adsz {b} pontért.', { a: points(cap), b: points(by) }) : tr('Ezt a figurádat semmi sem védi.'));
  }

  // Magyarázat egy minősített lépéshez (pos = a lépés előtti állás)
  // short: játék közben a jobb lépés indoklása kimarad, azt a buborékra koppintva mondja el Bob
  function explain(pos, res, played, short) {
    var parts = [];
    if (['brilliant', 'great', 'best', 'good'].indexOf(res.cls) >= 0) {
      if (res.cls === 'brilliant') parts.push(tr('Odaadtál egy figurát, de cserébe többet kapsz.'));
      var d = because(describe(pos, played, res.playedScore));
      if (d) parts.push(d);
      return parts.join(' ');
    }
    var bestPlain = plain(pos, res.bestMove);
    if (res.tags.indexOf('allowMate') >= 0) {
      var n = AI.mateIn(res.playedScore);
      parts.push(n <= 1 ? tr('Ezután az ellenfél egy lépésben mattot adhat.') : tr('Ezután az ellenfél {n} lépésben mattot adhat.', { n: n }));
    } else {
      var dg = danger(pos, played);
      if (dg) parts.push(dg);
      else if (res.tags.indexOf('hanging') >= 0) parts.push(tr('Lépésed után figurát veszíthetsz.'));
    }
    if (res.tags.indexOf('missedMate') >= 0) {
      parts.push(AI.mateIn(res.bestScore) > 1 ? tr('Pedig matt volt a táblán: {san} – matt {n} lépésben.', { san: bestPlain, n: AI.mateIn(res.bestScore) }) : tr('Pedig matt volt a táblán: {san}.', { san: bestPlain }));
    } else {
      parts.push(tr('Jobb lett volna: {san}.', { san: bestPlain }));
      if (!short) parts.push(because(describe(pos, res.bestMove, res.bestScore)) || tr('A különbség itt csak pár lépés múlva látszik.'));
    }
    return parts.join(' ');
  }
  function summarize(records) {
    var counts = {}; ORDER.forEach(function (k) { counts[k] = 0; });
    var acc = 0, n = 0;
    records.forEach(function (r) { if (!r) return; counts[r.cls]++; acc += r.accuracy; n++; });
    return { counts: counts, accuracy: n ? Math.round(acc / n * 10) / 10 : 0, n: n };
  }

  BC.Analysis = {
    CLASSES: CLASSES, ORDER: ORDER,
    winPct: winPct, moveAccuracy: moveAccuracy, sameMove: sameMove, phaseOf: phaseOf,
    analyzePosition: analyzePosition, classify: classify, explain: explain, describe: describe, because: because, danger: danger, plain: plain, hint: hint, threatOf: threatOf, summarize: summarize
  };
})(typeof window !== 'undefined' ? window : globalThis);
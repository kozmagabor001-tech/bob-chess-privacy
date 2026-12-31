/* Bob Chess – kereső motor: értékelés, alfa-béta, nyugalmi keresés, transzpozíciós tábla */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC;
  var C = BC.Chess;
  var PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  var MATE = 100000, INF = 1000000;
  var VAL = [0, 100, 320, 330, 500, 900, 0];

  // Darab-mező táblák (világos szemszögből, a 8. sor van felül)
  var PST = [];
  PST[PAWN] = [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0];
  PST[KNIGHT] = [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50];
  PST[BISHOP] = [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20];
  PST[ROOK] = [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0];
  PST[QUEEN] = [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20];
  var KING_MG = [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20];
  var KING_EG = [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50];
  var PASSED = [0, 5, 10, 20, 35, 60, 100, 0];
  var PHASE_W = [0, 0, 1, 1, 2, 4, 0];

  function idx(sq, color) {
    var r = sq >> 4, f = sq & 7;
    return color === 0 ? (7 - r) * 8 + f : r * 8 + f;
  }

  // Statikus értékelés a lépésre következő fél szemszögéből (centipawn)
  function evaluate(pos) {
    var b = pos.board, mg = [0, 0], phase = 0, mat = [0, 0], bishops = [0, 0];
    var pawnFiles = [new Int8Array(8), new Int8Array(8)];
    var pawnSqs = [[], []];
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq]; if (!p) continue;
      var t = p & 7, c = p >> 3;
      if (t === KING) continue;
      mat[c] += VAL[t];
      mg[c] += VAL[t] + PST[t][idx(sq, c)];
      phase += PHASE_W[t];
      if (t === BISHOP) bishops[c]++;
      else if (t === PAWN) { pawnFiles[c][sq & 7]++; pawnSqs[c].push(sq); }
    }
    if (phase > 24) phase = 24;
    var score = [0, 0];
    for (c = 0; c < 2; c++) {
      score[c] = mg[c];
      if (bishops[c] >= 2) score[c] += 30;
      var k = pos.kings[c];
      if (k >= 0) score[c] += Math.round((KING_MG[idx(k, c)] * phase + KING_EG[idx(k, c)] * (24 - phase)) / 24);
      // gyalogszerkezet: dupla- és szabadgyalog
      var them = c ^ 1;
      for (var f = 0; f < 8; f++) if (pawnFiles[c][f] > 1) score[c] -= 12 * (pawnFiles[c][f] - 1);
      for (var i = 0; i < pawnSqs[c].length; i++) {
        var ps = pawnSqs[c][i], pf = ps & 7, pr = ps >> 4, passed = true;
        var dir = c === 0 ? 1 : -1;
        for (var r = pr + dir; r >= 0 && r <= 7 && passed; r += dir) {
          for (var df = -1; df <= 1; df++) {
            var ff = pf + df; if (ff < 0 || ff > 7) continue;
            if (b[r * 16 + ff] === them * 8 + PAWN) { passed = false; break; }
          }
        }
        if (passed) {
          var adv = c === 0 ? pr : 7 - pr;
          score[c] += Math.round(PASSED[adv] * (1 + (24 - phase) / 24));
        }
      }
    }
    var total = score[0] - score[1];
    // Végjáték-segítség: az erősebb fél a sarokba tereli a gyengébb királyt
    var diff = mat[0] - mat[1];
    if (phase <= 7 && Math.abs(diff) >= 300 && pos.kings[0] >= 0 && pos.kings[1] >= 0) {
      var strong = diff > 0 ? 0 : 1, weak = strong ^ 1;
      var wk = pos.kings[weak], sk = pos.kings[strong];
      var wf = wk & 7, wr = wk >> 4;
      var center = Math.max(3 - wf, wf - 4) + Math.max(3 - wr, wr - 4);
      var dist = Math.abs((wk & 7) - (sk & 7)) + Math.abs((wk >> 4) - (sk >> 4));
      var bonus = 12 * center + 5 * (14 - dist);
      total += strong === 0 ? bonus : -bonus;
    }
    return pos.turn === 0 ? total : -total;
  }

  function materialEval(pos) {
    var b = pos.board, s = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq]; if (!p) continue;
      s += (p >> 3) === 0 ? VAL[p & 7] : -VAL[p & 7];
    }
    return pos.turn === 0 ? s : -s;
  }

  // ---------------- Keresés ----------------
  var TT_SIZE = 1 << 18, TT_MASK = TT_SIZE - 1;
  var EXACT = 1, LOWER = 2, UPPER = 3;
  var ORDER_VAL = [0, 1, 3, 3, 5, 9, 20];

  function enc(m) { return m.from | (m.to << 7) | (m.promo << 14); }
  function isMateScore(s) { return Math.abs(s) > MATE - 1000; }

  function Searcher() {
    this.ttLo = new Int32Array(TT_SIZE); this.ttHi = new Int32Array(TT_SIZE);
    this.ttScore = new Int32Array(TT_SIZE); this.ttDepth = new Int8Array(TT_SIZE);
    this.ttFlag = new Int8Array(TT_SIZE); this.ttMove = new Int32Array(TT_SIZE);
    this.history = new Int32Array(16 * 128);
    this.killers = [];
    for (var i = 0; i < 128; i++) this.killers.push([0, 0]);
    this.nodes = 0; this.stop = false; this.deadline = Infinity;
    this.evalFn = evaluate;
  }

  Searcher.prototype.clear = function () {
    this.ttFlag.fill(0); this.history.fill(0);
    for (var i = 0; i < 128; i++) { this.killers[i][0] = 0; this.killers[i][1] = 0; }
  };

  Searcher.prototype.orderMoves = function (moves, ttMove, ply) {
    var k = this.killers[ply] || [0, 0];
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], code = enc(m), s;
      if (code === ttMove) s = 2000000;
      else if (m.captured) s = 1000000 + ORDER_VAL[m.captured & 7] * 100 - ORDER_VAL[m.piece & 7];
      else if (m.promo) s = 900000 + m.promo;
      else if (code === k[0]) s = 800000;
      else if (code === k[1]) s = 700000;
      else s = this.history[m.piece * 128 + m.to];
      m.s = s;
    }
  };

  function pickNext(moves, start) {
    var best = start;
    for (var j = start + 1; j < moves.length; j++) if (moves[j].s > moves[best].s) best = j;
    if (best !== start) { var t = moves[start]; moves[start] = moves[best]; moves[best] = t; }
    return moves[start];
  }

  Searcher.prototype.qsearch = function (pos, alpha, beta, ply) {
    this.nodes++;
    var stand = this.evalFn(pos);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (ply > 60) return stand;
    var moves = pos.genMoves(true), us = pos.turn;
    this.orderMoves(moves, 0, Math.min(ply, 127));
    for (var i = 0; i < moves.length; i++) {
      var m = pickNext(moves, i);
      pos.make(m);
      if (pos.inCheck(us)) { pos.unmake(); continue; }
      var score = -this.qsearch(pos, -beta, -alpha, ply + 1);
      pos.unmake();
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    return alpha;
  };

  Searcher.prototype.negamax = function (pos, depth, alpha, beta, ply) {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) this.stop = true;
    if (this.stop) return 0;
    if (ply > 0 && (pos.half >= 100 || pos.repetitionCount() >= 2)) return 0;
    var us = pos.turn, inCheck = pos.inCheck(us);
    if (inCheck && ply < 40) depth++;
    if (depth <= 0) return this.qsearch(pos, alpha, beta, ply);

    var slot = pos.hlo & TT_MASK, ttMove = 0;
    if (this.ttFlag[slot] && this.ttLo[slot] === pos.hlo && this.ttHi[slot] === pos.hhi) {
      ttMove = this.ttMove[slot];
      if (ply > 0 && this.ttDepth[slot] >= depth) {
        var ts = this.ttScore[slot];
        if (ts > MATE - 1000) ts -= ply; else if (ts < -MATE + 1000) ts += ply;
        var fl = this.ttFlag[slot];
        if (fl === EXACT || (fl === LOWER && ts >= beta) || (fl === UPPER && ts <= alpha)) return ts;
      }
    }

    var moves = pos.genMoves(false);
    this.orderMoves(moves, ttMove, Math.min(ply, 127));
    var best = -INF, bestCode = 0, legal = 0, origAlpha = alpha;
    for (var i = 0; i < moves.length; i++) {
      var m = pickNext(moves, i);
      pos.make(m);
      if (pos.inCheck(us)) { pos.unmake(); continue; }
      legal++;
      var score = -this.negamax(pos, depth - 1, -beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (score > best) {
        best = score; bestCode = enc(m);
        if (score > alpha) {
          alpha = score;
          if (alpha >= beta) {
            if (!m.captured) {
              var k = this.killers[Math.min(ply, 127)];
              if (k[0] !== bestCode) { k[1] = k[0]; k[0] = bestCode; }
              this.history[m.piece * 128 + m.to] += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0;

    var store = best;
    if (store > MATE - 1000) store += ply; else if (store < -MATE + 1000) store -= ply;
    this.ttLo[slot] = pos.hlo; this.ttHi[slot] = pos.hhi;
    this.ttScore[slot] = store; this.ttDepth[slot] = depth; this.ttMove[slot] = bestCode;
    this.ttFlag[slot] = best >= beta ? LOWER : (best > origAlpha ? EXACT : UPPER);
    return best;
  };

  Searcher.prototype.pv = function (pos, max) {
    var line = [], p = pos.clone(), seen = {};
    for (var i = 0; i < max; i++) {
      var slot = p.hlo & TT_MASK;
      if (!this.ttFlag[slot] || this.ttLo[slot] !== p.hlo || this.ttHi[slot] !== p.hhi) break;
      var code = this.ttMove[slot]; if (!code) break;
      var key = p.hlo + '_' + p.hhi; if (seen[key]) break; seen[key] = 1;
      var legal = p.legalMoves(), mv = null;
      for (var j = 0; j < legal.length; j++) if (enc(legal[j]) === code) { mv = legal[j]; break; }
      if (!mv) break;
      line.push(mv); p.make(mv);
    }
    return line;
  };
  // Iteratív mélyítés, a legjobb lépés keresése
  Searcher.prototype.search = function (pos0, opts) {
    opts = opts || {};
    var pos = pos0.clone();
    var maxDepth = opts.depth || 4, timeMs = opts.time || 0;
    this.nodes = 0; this.stop = false;
    this.deadline = timeMs ? Date.now() + timeMs : Infinity;
    var legal = pos.legalMoves();
    if (!legal.length) return null;
    var bestMove = legal[0], bestScore = -INF, reached = 0;
    for (var d = 1; d <= maxDepth; d++) {
      var alpha = -INF, iterBest = null, iterScore = -INF;
      var ordered = legal.slice();
      var bi = ordered.indexOf(bestMove);
      if (bi > 0) { ordered.splice(bi, 1); ordered.unshift(bestMove); }
      for (var i = 0; i < ordered.length; i++) {
        var m = ordered[i];
        pos.make(m);
        var s = -this.negamax(pos, d - 1, -INF, -alpha, 1);
        pos.unmake();
        if (this.stop) break;
        if (s > iterScore) { iterScore = s; iterBest = m; }
        if (s > alpha) alpha = s;
      }
      if (this.stop && d > 1) break;
      if (iterBest) { bestMove = iterBest; bestScore = iterScore; reached = d; }
      var slot = pos.hlo & TT_MASK;
      this.ttLo[slot] = pos.hlo; this.ttHi[slot] = pos.hhi; this.ttMove[slot] = enc(bestMove);
      this.ttFlag[slot] = EXACT; this.ttDepth[slot] = d; this.ttScore[slot] = bestScore;
      if (isMateScore(bestScore) && bestScore > 0) break;
      if (this.stop) break;
    }
    return { move: bestMove, score: bestScore, depth: reached, nodes: this.nodes };
  };

  // Minden legális lépés pontos értéke (elemzéshez, lépés-minősítéshez), legjobb elöl
  Searcher.prototype.analyzeAll = function (pos0, depth, timeMs) {
    var pos = pos0.clone();
    this.nodes = 0; this.stop = false;
    this.deadline = timeMs ? Date.now() + timeMs : Infinity;
    var order = pos.legalMoves(), results = null;
    if (!order.length) return [];
    for (var d = 1; d <= depth; d++) {
      var cur = [];
      for (var i = 0; i < order.length; i++) {
        pos.make(order[i]);
        var s = -this.negamax(pos, d - 1, -INF, INF, 1);
        pos.unmake();
        if (this.stop) break;
        cur.push({ move: order[i], score: s });
      }
      if (this.stop && results) break;
      if (cur.length < order.length) {
        for (var j = cur.length; j < order.length; j++) cur.push({ move: order[j], score: -INF + 1 });
      }
      cur.sort(function (a, b) { return b.score - a.score; });
      results = cur; results.depth = d;
      order = cur.map(function (r) { return r.move; });
      if (this.stop) break;
    }
    return results;
  };

  // Csak anyagot számoló nyugalmi keresés (áldozat- és lógó figura felismeréshez)
  var matSearcher = null;
  function materialAfterExchanges(pos) {
    if (!matSearcher) { matSearcher = new Searcher(); matSearcher.evalFn = materialEval; }
    matSearcher.stop = false; matSearcher.deadline = Infinity;
    return matSearcher.qsearch(pos.clone(), -INF, INF, 0);
  }

  // ---------------- Megnyitási könyv (változatosság) ----------------
  var BOOK = {
    '': ['e2e4', 'd2d4', 'c2c4', 'g1f3', 'e2e4', 'd2d4'],
    'e2e4': ['e7e5', 'c7c5', 'e7e6', 'c7c6', 'e7e5'],
    'd2d4': ['d7d5', 'g8f6'],
    'c2c4': ['e7e5', 'g8f6'],
    'g1f3': ['d7d5', 'g8f6'],
    'e2e4 e7e5': ['g1f3', 'g1f3', 'b1c3'],
    'e2e4 e7e5 g1f3': ['b8c6'],
    'e2e4 e7e5 g1f3 b8c6': ['f1b5', 'f1c4', 'd2d4'],
    'e2e4 e7e5 g1f3 b8c6 f1c4': ['f8c5', 'g8f6'],
    'e2e4 e7e5 g1f3 b8c6 f1b5': ['a7a6', 'g8f6'],
    'e2e4 e7e5 b1c3': ['g8f6', 'b8c6'],
    'e2e4 c7c5': ['g1f3', 'b1c3'],
    'e2e4 c7c5 g1f3': ['d7d6', 'b8c6', 'e7e6'],
    'e2e4 e7e6': ['d2d4'], 'e2e4 e7e6 d2d4': ['d7d5'],
    'e2e4 c7c6': ['d2d4'], 'e2e4 c7c6 d2d4': ['d7d5'],
    'd2d4 d7d5': ['c2c4', 'g1f3'],
    'd2d4 d7d5 c2c4': ['e7e6', 'c7c6'],
    'd2d4 g8f6': ['c2c4', 'g1f3'],
    'd2d4 g8f6 c2c4': ['e7e6', 'g7g6'],
    'c2c4 e7e5': ['b1c3'], 'c2c4 g8f6': ['b1c3', 'g1f3'],
    'g1f3 d7d5': ['d2d4', 'g2g3'], 'g1f3 g8f6': ['c2c4', 'd2d4']
  };

  // ---------------- Bob erősségi szintjei ----------------
  var LEVELS = [
    { id: 1, name: tr('Szundikáló Bob'), desc: tr('Épp csak felébredt. Hibázik, de lelkes.'), depth: 1, margin: 260, blunder: 0.25, elo: '~400' },
    { id: 2, name: tr('Teázó Bob'), desc: tr('Két lépésre előre lát, ha nem hűl ki a teája.'), depth: 2, margin: 120, blunder: 0.1, elo: '~800' },
    { id: 3, name: tr('Klubjátékos Bob'), desc: tr('Komolyan veszi. Már a bajuszát is kifésülte.'), depth: 3, margin: 45, blunder: 0.03, elo: '~1200', book: true },
    { id: 4, name: tr('Bob mester'), desc: tr('Kevés hibát enged meg, és ezt meg is jegyzi.'), depth: 4, time: 900, margin: 0, blunder: 0, elo: '~1500', book: true },
    { id: 5, name: 'King Robert', desc: tr('A király teljes erejéből játszik. Kegyelem nincs.'), depth: 8, time: 1800, margin: 0, blunder: 0, elo: '~1800', book: true }
  ];

  var mainSearcher = new Searcher();

  function bookMove(pos, history) {
    if (!history || history.length > 6) return null;
    var cands = BOOK[history.join(' ')];
    if (!cands) return null;
    var u = cands[Math.floor(Math.random() * cands.length)];
    return pos.moveFromUci(u);
  }

  // Bob lépésének kiválasztása az adott szinten. history: UCI-lépések a kezdőállástól (vagy null)
  function chooseMove(pos, levelId, history) {
    var L = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, levelId - 1))];
    var legal = pos.legalMoves();
    if (!legal.length) return null;
    if (L.book) { var bm = bookMove(pos, history); if (bm) return { move: bm, score: 0, book: true }; }
    if (!L.margin) return mainSearcher.search(pos, { depth: L.depth, time: L.time });
    var all = mainSearcher.analyzeAll(pos, L.depth, 1200);
    if (Math.random() < L.blunder) {
      // "Emberi" hiba: véletlen, de nem enged azonnali mattot
      var ok = all.filter(function (x) { return x.score > -MATE + 1000; });
      var pool = ok.length ? ok : all;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      return { move: pick.move, score: pick.score, blunder: true };
    }
    var best = all[0].score;
    if (isMateScore(best) && best > 0) return all[0];
    var cands = all.filter(function (x) { return x.score >= best - L.margin; });
    var temp = Math.max(10, L.margin / 2), sum = 0;
    var w = cands.map(function (x) { var v = Math.exp((x.score - best) / temp); sum += v; return v; });
    var r = Math.random() * sum;
    for (var i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) return cands[i]; }
    return cands[0];
  }

  BC.AI = {
    MATE: MATE, INF: INF,
    evaluate: evaluate, materialEval: materialEval,
    Searcher: Searcher, isMateScore: isMateScore,
    materialAfterExchanges: materialAfterExchanges,
    LEVELS: LEVELS, chooseMove: chooseMove, searcher: mainSearcher,
    mateIn: function (s) { return Math.ceil((MATE - Math.abs(s)) / 2); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
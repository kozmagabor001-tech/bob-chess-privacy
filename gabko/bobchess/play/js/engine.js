/* Bob Chess – aszinkron motor-réteg: Web Worker, ha elérhető; különben (pl. file:// megnyitásnál) fő szálon, kis késleltetéssel */
(function (G) {
  'use strict';
  var BC = G.BC, C = BC.Chess, AI = BC.AI;
  var worker = null, seq = 0, pending = {}, mode = 'sync';

  function startWorker() {
    try {
      if (!G.Worker || location.protocol === 'file:') return;
      worker = new Worker('js/engine-worker.js');
      worker.onmessage = function (e) {
        var p = pending[e.data.id]; if (!p) return;
        delete pending[e.data.id];
        if (e.data.err) p.fallback(); else p.resolve(e.data.res);
      };
      worker.onerror = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        worker = null; mode = 'sync';
        var list = pending; pending = {};
        Object.keys(list).forEach(function (k) { list[k].fallback(); });
      };
      mode = 'worker';
    } catch (e) { worker = null; mode = 'sync'; }
  }

  // Szinkron végrehajtás ugyanazzal a kimeneti formával
  function runSync(cmd, pos, extra) {
    var p = pos.clone(), r;
    if (cmd === 'search') { r = AI.searcher.search(p, extra.opts || {}); return r && { u: C.moveToUci(r.move), s: r.score, d: r.depth }; }
    if (cmd === 'analyze') { var l = AI.searcher.analyzeAll(p, extra.depth, extra.time); return { list: l.map(function (x) { return { u: C.moveToUci(x.move), s: x.score }; }), depth: l.depth || 0 }; }
    if (cmd === 'choose') { r = AI.chooseMove(p, extra.level, extra.history); return r && { u: C.moveToUci(r.move), s: r.score || 0 }; }
    return null;
  }

  function call(cmd, pos, extra) {
    extra = extra || {};
    return new Promise(function (resolve) {
      function fallback() { setTimeout(function () { resolve(runSync(cmd, pos, extra)); }, 30); }
      if (!worker) { fallback(); return; }
      var id = ++seq;
      pending[id] = { resolve: resolve, fallback: fallback };
      var msg = { id: id, cmd: cmd, pos: pos.serialize() };
      for (var k in extra) msg[k] = extra[k];
      try { worker.postMessage(msg); } catch (e) { delete pending[id]; fallback(); }
    });
  }

  function mv(pos, u) { return u ? pos.moveFromUci(u) : null; }

  BC.Engine = {
    mode: function () { return mode; },
    search: function (pos, opts) {
      return call('search', pos, { opts: opts }).then(function (r) { return r && { move: mv(pos, r.u), score: r.s, depth: r.d }; });
    },
    choose: function (pos, level, history) {
      return call('choose', pos, { level: level, history: history }).then(function (r) { return r && { move: mv(pos, r.u), score: r.s }; });
    },
    // Ugyanaz a forma, mint Analysis.analyzePosition: { list: [{move, score}], best, turn, fen, depth }
    analyze: function (pos, depth, time) {
      return call('analyze', pos, { depth: depth || 3, time: time || 2500 }).then(function (r) {
        var list = r.list.map(function (x) { return { move: mv(pos, x.u), score: x.s }; }).filter(function (x) { return x.move; });
        list.depth = r.depth;
        return { list: list, best: list[0], turn: pos.turn, fen: pos.fen(), depth: r.depth };
      });
    }
  };
  startWorker();
})(window);
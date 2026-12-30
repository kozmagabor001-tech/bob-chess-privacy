/* Bob Chess – sakkmotor háttérszálon (Web Worker): a számítás nem akasztja meg a felületet */
importScripts('chess.js', 'ai.js');
var C = self.BC.Chess, AI = self.BC.AI;
self.onmessage = function (e) {
  var d = e.data, res = null;
  try {
    var pos = C.Position.deserialize(d.pos);
    if (d.cmd === 'search') {
      var r = AI.searcher.search(pos, d.opts || {});
      res = r && { u: C.moveToUci(r.move), s: r.score, d: r.depth };
    } else if (d.cmd === 'analyze') {
      var l = AI.searcher.analyzeAll(pos, d.depth, d.time);
      res = { list: l.map(function (x) { return { u: C.moveToUci(x.move), s: x.score }; }), depth: l.depth || 0 };
    } else if (d.cmd === 'choose') {
      var c = AI.chooseMove(pos, d.level, d.history);
      res = c && { u: C.moveToUci(c.move), s: c.score || 0 };
    } else if (d.cmd === 'ping') res = 'pong';
    self.postMessage({ id: d.id, res: res });
  } catch (err) {
    self.postMessage({ id: d.id, err: String(err && err.message || err) });
  }
};
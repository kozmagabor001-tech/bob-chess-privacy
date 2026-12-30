/* Bob Chess – kézzel összeállított feladatok (a generált feladatok: data-puzzles-gen.js) */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC = G.BC || {};
  BC.PUZZLE_THEMES = {
    mate1: { name: tr('Matt 1 lépésben'), icon: '♚', desc: tr('Találd meg az azonnali mattot!'), weak: 'missedMate' },
    mate2: { name: tr('Matt 2 lépésben'), icon: '👑', desc: tr('Két lépéses mattkombinációk.'), weak: 'missedMate' },
    hanging: { name: tr('Védtelen figura'), icon: '🎁', desc: tr('Vedd észre, ami ingyen van!'), weak: 'hanging' },
    fork: { name: tr('Villa'), icon: '🍴', desc: tr('Egy lépéssel két célpont.'), weak: 'missedTactic' },
    pin: { name: tr('Kötés és nyárs'), icon: '📌', desc: tr('Szegezd le az ellenfél figuráit!'), weak: 'missedTactic' },
    tactic: { name: tr('Anyagnyerés'), icon: '⚔️', desc: tr('Vegyes taktikai feladatok.'), weak: 'missedTactic' },
    endgame: { name: tr('Végjáték'), icon: '🏁', desc: tr('Kevés figura, pontos lépések.'), weak: 'endgame' }
  };
  // sol: a megoldás első lépése(i) UCI-ban; n: a játékos lépéseinek száma
  BC.PUZZLES_HAND = [
    { id: 'h-m1-1', theme: 'mate1', level: 1, fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', sol: ['d1d8'], n: 1, title: tr('Hátsó sor') },
    { id: 'h-m1-2', theme: 'mate1', level: 1, fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4', sol: ['f3f7'], n: 1, title: tr('Pásztormatt') },
    { id: 'h-m1-3', theme: 'mate1', level: 1, fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3 0 2', sol: ['d8h4'], n: 1, title: tr('Bolondmatt') },
    { id: 'h-m1-4', theme: 'mate1', level: 1, fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', sol: ['g5f7'], n: 1, title: tr('Fojtott matt') },
    { id: 'h-m1-5', theme: 'mate1', level: 1, fen: '7k/7p/5N2/8/8/8/8/6RK w - - 0 1', sol: ['g1g8'], n: 1, title: tr('Arab matt') },
    { id: 'h-m1-6', theme: 'mate1', level: 1, fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', sol: ['b1b8'], n: 1, title: tr('Lépcsőmatt') },
    { id: 'h-m1-7', theme: 'mate1', level: 1, fen: '3r2k1/8/8/8/8/8/5PPP/6K1 b - - 0 1', sol: ['d8d1'], n: 1, title: tr('Sötét is tud mattot adni') },
    { id: 'h-m1-8', theme: 'mate1', level: 1, fen: '5rk1/5p1p/6pQ/8/8/8/1B3PPP/6K1 w - - 0 1', sol: ['h6g7'], n: 1, title: tr('Vezér és futó') },
    { id: 'h-m1-9', theme: 'mate1', level: 1, fen: '7k/8/6K1/8/8/8/8/Q7 w - - 0 1', sol: ['a1a8'], n: 1, title: tr('Vezér a király mellett') },
    { id: 'h-m1-10', theme: 'mate1', level: 1, fen: 'r5rk/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1', sol: ['h6f7'], n: 1, title: tr('Huszár a sarokban') },
    { id: 'h-m2-1', theme: 'mate2', level: 2, fen: '5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1', sol: ['d5g8', 'f8g8', 'h6f7'], n: 2, title: tr('Philidor öröksége') },
    { id: 'h-f-1', theme: 'fork', level: 1, fen: '4k3/8/q7/1N6/8/8/8/4K3 w - - 0 1', sol: ['b5c7'], n: 2, title: tr('Királyi villa') },
    { id: 'h-f-2', theme: 'fork', level: 1, fen: '4k3/8/8/2n1n3/8/3P4/8/7K w - - 0 1', sol: ['d3d4'], n: 2, title: tr('Gyalogvilla') },
    { id: 'h-f-3', theme: 'fork', level: 1, fen: 'r3k3/8/8/8/8/3Q4/8/4K3 w - - 0 1', sol: ['d3e4'], n: 2, title: tr('Vezérvilla') },
    { id: 'h-h-2', theme: 'hanging', level: 1, fen: 'r3k2r/ppp2ppp/2n5/3q4/8/2N5/PPP1QPPP/R1B1K2R w KQkq - 0 1', sol: ['c3d5'], n: 1, title: tr('Kínálkozó vezér') },
    { id: 'h-p-1', theme: 'pin', level: 1, fen: '4k3/5p2/4n3/8/5P2/8/8/4RK2 w - - 0 1', sol: ['f4f5'], n: 2, title: tr('Megkötött huszár') },
    { id: 'h-p-2', theme: 'pin', level: 2, fen: '4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1', sol: ['a1e1'], n: 2, title: tr('Nyárs a királyon át') },
    { id: 'h-h-1', theme: 'hanging', level: 1, fen: '4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', sol: ['d2d5'], n: 1, title: tr('Ajándék vezér') }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
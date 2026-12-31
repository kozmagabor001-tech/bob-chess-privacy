/* Bob Chess – sakkszabály-motor (0x88 tábla, legális lépések, FEN, SAN, Zobrist-hash) */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC = G.BC || {};

  var WHITE = 0, BLACK = 1;
  var PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  var F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8, F_PROMO = 16;
  var KNIGHT_OFF = [-33, -31, -18, -14, 14, 18, 31, 33];
  var KING_OFF = [-17, -16, -15, -1, 1, 15, 16, 17];
  var BISHOP_DIR = [-17, -15, 15, 17];
  var ROOK_DIR = [-16, -1, 1, 16];
  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var PIECE_LETTERS = ' PNBRQK';

  function sqName(sq) { return 'abcdefgh'[sq & 7] + ((sq >> 4) + 1); }
  function sqFromName(n) {
    if (!n || n.length < 2) return -1;
    var f = n.charCodeAt(0) - 97, r = n.charCodeAt(1) - 49;
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return r * 16 + f;
  }

  // Sáncjogok: 1 = világos rövid, 2 = világos hosszú, 4 = sötét rövid, 8 = sötét hosszú
  var CASTLE_MASK = new Int8Array(128);
  for (var i = 0; i < 128; i++) CASTLE_MASK[i] = 15;
  CASTLE_MASK[0] = 13; CASTLE_MASK[4] = 12; CASTLE_MASK[7] = 14;
  CASTLE_MASK[112] = 7; CASTLE_MASK[116] = 3; CASTLE_MASK[119] = 11;

  // Zobrist-kulcsok (determinisztikus PRNG, két 32 bites fél)
  var seed = 0x9e3779b9;
  function rnd() {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  }
  var ZPL = new Int32Array(16 * 128), ZPH = new Int32Array(16 * 128);
  for (i = 0; i < 16 * 128; i++) { ZPL[i] = rnd(); ZPH[i] = rnd(); }
  var ZCL = new Int32Array(16), ZCH = new Int32Array(16);
  for (i = 0; i < 16; i++) { ZCL[i] = rnd(); ZCH[i] = rnd(); }
  var ZEL = new Int32Array(8), ZEH = new Int32Array(8);
  for (i = 0; i < 8; i++) { ZEL[i] = rnd(); ZEH[i] = rnd(); }
  var ZSL = rnd(), ZSH = rnd();

  function Position(fen) {
    this.board = new Int8Array(128);
    this.kings = [-1, -1];
    this.turn = WHITE;
    this.castling = 0;
    this.ep = -1;
    this.half = 0;
    this.full = 1;
    this.stack = [];
    this.hlo = 0; this.hhi = 0;
    this.load(fen || START_FEN);
  }

  Position.prototype.load = function (fen) {
    var parts = String(fen).trim().split(/\s+/);
    if (parts.length < 2) throw new Error('Hibás FEN: ' + fen);
    var b = new Int8Array(128), kings = [-1, -1];
    var rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Hibás FEN (sorok): ' + fen);
    for (var r = 0; r < 8; r++) {
      var rank = 7 - r, f = 0, row = rows[r];
      for (var k = 0; k < row.length; k++) {
        var ch = row[k];
        if (ch >= '1' && ch <= '8') { f += +ch; continue; }
        var lower = ch.toLowerCase();
        var t = ' pnbrqk'.indexOf(lower);
        if (t <= 0 || f > 7) throw new Error('Hibás FEN (figura): ' + fen);
        var color = ch === lower ? BLACK : WHITE;
        var sq = rank * 16 + f;
        b[sq] = color * 8 + t;
        if (t === KING) kings[color] = sq;
        f++;
      }
      if (f !== 8) throw new Error('Hibás FEN (sorhossz): ' + fen);
    }
    this.board = b;
    this.kings = kings;
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    var c = parts[2] || '-', cr = 0;
    if (c.indexOf('K') >= 0 && b[4] === KING && b[7] === ROOK) cr |= 1;
    if (c.indexOf('Q') >= 0 && b[4] === KING && b[0] === ROOK) cr |= 2;
    if (c.indexOf('k') >= 0 && b[116] === 8 + KING && b[119] === 8 + ROOK) cr |= 4;
    if (c.indexOf('q') >= 0 && b[116] === 8 + KING && b[112] === 8 + ROOK) cr |= 8;
    this.castling = cr;
    this.ep = parts[3] && parts[3] !== '-' ? sqFromName(parts[3]) : -1;
    this.half = parseInt(parts[4], 10) || 0;
    this.full = parseInt(parts[5], 10) || 1;
    this.stack = [];
    this.rootFen = String(fen).trim();
    this.computeHash();
  };

  Position.prototype.computeHash = function () {
    var lo = 0, hi = 0, b = this.board;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      if (b[sq]) { lo ^= ZPL[b[sq] * 128 + sq]; hi ^= ZPH[b[sq] * 128 + sq]; }
    }
    lo ^= ZCL[this.castling]; hi ^= ZCH[this.castling];
    if (this.ep >= 0) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    if (this.turn === BLACK) { lo ^= ZSL; hi ^= ZSH; }
    this.hlo = lo; this.hhi = hi;
  };

  Position.prototype.fen = function () {
    var s = '', b = this.board;
    for (var rank = 7; rank >= 0; rank--) {
      var empty = 0;
      for (var f = 0; f < 8; f++) {
        var p = b[rank * 16 + f];
        if (!p) { empty++; continue; }
        if (empty) { s += empty; empty = 0; }
        var ch = ' pnbrqk'[p & 7];
        s += (p >> 3) === WHITE ? ch.toUpperCase() : ch;
      }
      if (empty) s += empty;
      if (rank > 0) s += '/';
    }
    var c = '';
    if (this.castling & 1) c += 'K';
    if (this.castling & 2) c += 'Q';
    if (this.castling & 4) c += 'k';
    if (this.castling & 8) c += 'q';
    return s + ' ' + (this.turn === WHITE ? 'w' : 'b') + ' ' + (c || '-') + ' ' +
      (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.half + ' ' + this.full;
  };

  Position.prototype.clone = function () {
    var p = Object.create(Position.prototype);
    p.board = new Int8Array(this.board);
    p.kings = this.kings.slice();
    p.turn = this.turn; p.castling = this.castling; p.ep = this.ep;
    p.half = this.half; p.full = this.full;
    p.stack = this.stack.slice();
    p.hlo = this.hlo; p.hhi = this.hhi;
    p.rootFen = this.rootFen;
    return p;
  };

  // Sorosítás háttérszálnak: kiinduló FEN + megtett lépések (az ismétlés-felismerés megmarad)
  Position.prototype.serialize = function () {
    var moves = [];
    for (var i = 0; i < this.stack.length; i++) if (this.stack[i].m) moves.push(moveToUci(this.stack[i].m));
    return { fen: this.rootFen, moves: moves };
  };
  Position.deserialize = function (d) {
    var p = new Position(d.fen);
    for (var i = 0; i < d.moves.length; i++) { var m = p.moveFromUci(d.moves[i]); if (!m) break; p.make(m); }
    return p;
  };

  Position.prototype.get = function (sq) { return this.board[sq]; };

  Position.prototype.attacked = function (sq, by) {
    var b = this.board, t, d, k, p;
    if (by === WHITE) {
      t = sq - 15; if (!(t & 0x88) && b[t] === PAWN) return true;
      t = sq - 17; if (!(t & 0x88) && b[t] === PAWN) return true;
    } else {
      t = sq + 15; if (!(t & 0x88) && b[t] === 8 + PAWN) return true;
      t = sq + 17; if (!(t & 0x88) && b[t] === 8 + PAWN) return true;
    }
    var base = by * 8;
    for (k = 0; k < 8; k++) {
      t = sq + KNIGHT_OFF[k]; if (!(t & 0x88) && b[t] === base + KNIGHT) return true;
      t = sq + KING_OFF[k]; if (!(t & 0x88) && b[t] === base + KING) return true;
    }
    for (k = 0; k < 4; k++) {
      d = BISHOP_DIR[k]; t = sq + d;
      while (!(t & 0x88)) {
        p = b[t];
        if (p) { if (p === base + BISHOP || p === base + QUEEN) return true; break; }
        t += d;
      }
      d = ROOK_DIR[k]; t = sq + d;
      while (!(t & 0x88)) {
        p = b[t];
        if (p) { if (p === base + ROOK || p === base + QUEEN) return true; break; }
        t += d;
      }
    }
    return false;
  };

  Position.prototype.inCheck = function (color) {
    if (color === undefined) color = this.turn;
    var k = this.kings[color];
    return k >= 0 && this.attacked(k, color ^ 1);
  };

  function addPawnMove(list, from, to, piece, captured, flags, promoRank) {
    if ((to >> 4) === promoRank) {
      for (var t = QUEEN; t >= KNIGHT; t--)
        list.push({ from: from, to: to, piece: piece, captured: captured, promo: t, flags: flags | F_PROMO });
    } else {
      list.push({ from: from, to: to, piece: piece, captured: captured, promo: 0, flags: flags });
    }
  }

  // Pszeudo-legális lépések. capturesOnly: csak ütések és átváltozások (nyugalmi kereséshez).
  Position.prototype.genMoves = function (capturesOnly) {
    var list = [], b = this.board, us = this.turn, them = us ^ 1;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = b[sq];
      if (!p || (p >> 3) !== us) continue;
      var type = p & 7, to, c, k;
      if (type === PAWN) {
        var dir = us === WHITE ? 16 : -16;
        var startRank = us === WHITE ? 1 : 6, promoRank = us === WHITE ? 7 : 0;
        to = sq + dir;
        if (!(to & 0x88) && !b[to]) {
          if ((to >> 4) === promoRank) addPawnMove(list, sq, to, p, 0, 0, promoRank);
          else if (!capturesOnly) {
            list.push({ from: sq, to: to, piece: p, captured: 0, promo: 0, flags: 0 });
            var to2 = to + dir;
            if ((sq >> 4) === startRank && !b[to2])
              list.push({ from: sq, to: to2, piece: p, captured: 0, promo: 0, flags: F_DOUBLE });
          }
        }
        for (k = -1; k <= 1; k += 2) {
          to = sq + dir + k;
          if (to & 0x88) continue;
          c = b[to];
          if (c && (c >> 3) === them) addPawnMove(list, sq, to, p, c, F_CAPTURE, promoRank);
          else if (to === this.ep && !c)
            list.push({ from: sq, to: to, piece: p, captured: them * 8 + PAWN, promo: 0, flags: F_CAPTURE | F_EP });
        }
      } else if (type === KNIGHT || type === KING) {
        var offs = type === KNIGHT ? KNIGHT_OFF : KING_OFF;
        for (k = 0; k < 8; k++) {
          to = sq + offs[k];
          if (to & 0x88) continue;
          c = b[to];
          if (!c) { if (!capturesOnly) list.push({ from: sq, to: to, piece: p, captured: 0, promo: 0, flags: 0 }); }
          else if ((c >> 3) === them) list.push({ from: sq, to: to, piece: p, captured: c, promo: 0, flags: F_CAPTURE });
        }
        if (type === KING && !capturesOnly) this.genCastles(list, sq, p);
      } else {
        var dirs = type === BISHOP ? BISHOP_DIR : type === ROOK ? ROOK_DIR : KING_OFF;
        for (k = 0; k < dirs.length; k++) {
          var d = dirs[k];
          to = sq + d;
          while (!(to & 0x88)) {
            c = b[to];
            if (!c) { if (!capturesOnly) list.push({ from: sq, to: to, piece: p, captured: 0, promo: 0, flags: 0 }); }
            else { if ((c >> 3) === them) list.push({ from: sq, to: to, piece: p, captured: c, promo: 0, flags: F_CAPTURE }); break; }
            to += d;
          }
        }
      }
    }
    return list;
  };

  Position.prototype.genCastles = function (list, sq, p) {
    var b = this.board, us = this.turn, them = us ^ 1, cr = this.castling;
    if (us === WHITE && sq === 4) {
      if ((cr & 1) && !b[5] && !b[6] && b[7] === ROOK && !this.attacked(4, them) && !this.attacked(5, them) && !this.attacked(6, them))
        list.push({ from: 4, to: 6, piece: p, captured: 0, promo: 0, flags: F_CASTLE });
      if ((cr & 2) && !b[3] && !b[2] && !b[1] && b[0] === ROOK && !this.attacked(4, them) && !this.attacked(3, them) && !this.attacked(2, them))
        list.push({ from: 4, to: 2, piece: p, captured: 0, promo: 0, flags: F_CASTLE });
    } else if (us === BLACK && sq === 116) {
      if ((cr & 4) && !b[117] && !b[118] && b[119] === 8 + ROOK && !this.attacked(116, them) && !this.attacked(117, them) && !this.attacked(118, them))
        list.push({ from: 116, to: 118, piece: p, captured: 0, promo: 0, flags: F_CASTLE });
      if ((cr & 8) && !b[115] && !b[114] && !b[113] && b[112] === 8 + ROOK && !this.attacked(116, them) && !this.attacked(115, them) && !this.attacked(114, them))
        list.push({ from: 116, to: 114, piece: p, captured: 0, promo: 0, flags: F_CASTLE });
    }
  };

  Position.prototype.make = function (m) {
    var b = this.board, us = this.turn, them = us ^ 1;
    this.stack.push({ m: m, castling: this.castling, ep: this.ep, half: this.half, hlo: this.hlo, hhi: this.hhi });
    var lo = this.hlo, hi = this.hhi;
    var pc = b[m.from], idx;
    idx = pc * 128 + m.from; lo ^= ZPL[idx]; hi ^= ZPH[idx];
    if (m.flags & F_EP) {
      var capSq = m.to + (us === WHITE ? -16 : 16);
      idx = b[capSq] * 128 + capSq; lo ^= ZPL[idx]; hi ^= ZPH[idx];
      b[capSq] = 0;
    } else if (b[m.to]) {
      idx = b[m.to] * 128 + m.to; lo ^= ZPL[idx]; hi ^= ZPH[idx];
    }
    var placed = m.promo ? us * 8 + m.promo : pc;
    b[m.to] = placed; b[m.from] = 0;
    idx = placed * 128 + m.to; lo ^= ZPL[idx]; hi ^= ZPH[idx];
    if (m.flags & F_CASTLE) {
      var rf, rt;
      if (m.to > m.from) { rf = m.from + 3; rt = m.from + 1; } else { rf = m.from - 4; rt = m.from - 1; }
      var rook = b[rf];
      b[rt] = rook; b[rf] = 0;
      idx = rook * 128 + rf; lo ^= ZPL[idx]; hi ^= ZPH[idx];
      idx = rook * 128 + rt; lo ^= ZPL[idx]; hi ^= ZPH[idx];
    }
    if ((pc & 7) === KING) this.kings[us] = m.to;
    lo ^= ZCL[this.castling]; hi ^= ZCH[this.castling];
    this.castling &= CASTLE_MASK[m.from] & CASTLE_MASK[m.to];
    lo ^= ZCL[this.castling]; hi ^= ZCH[this.castling];
    if (this.ep >= 0) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    this.ep = (m.flags & F_DOUBLE) ? (m.from + m.to) >> 1 : -1;
    if (this.ep >= 0) { lo ^= ZEL[this.ep & 7]; hi ^= ZEH[this.ep & 7]; }
    this.half = ((pc & 7) === PAWN || m.captured) ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn = them;
    lo ^= ZSL; hi ^= ZSH;
    this.hlo = lo; this.hhi = hi;
  };

  Position.prototype.unmake = function () {
    var u = this.stack.pop(), m = u.m, b = this.board;
    this.turn ^= 1;
    var us = this.turn;
    var pc = m.promo ? us * 8 + PAWN : b[m.to];
    b[m.from] = pc;
    if (m.flags & F_EP) {
      b[m.to] = 0;
      b[m.to + (us === WHITE ? -16 : 16)] = (us ^ 1) * 8 + PAWN;
    } else {
      b[m.to] = m.captured || 0;
    }
    if (m.flags & F_CASTLE) {
      var rf, rt;
      if (m.to > m.from) { rf = m.from + 3; rt = m.from + 1; } else { rf = m.from - 4; rt = m.from - 1; }
      b[rf] = b[rt]; b[rt] = 0;
    }
    if ((pc & 7) === KING) this.kings[us] = m.from;
    if (us === BLACK) this.full--;
    this.castling = u.castling; this.ep = u.ep; this.half = u.half;
    this.hlo = u.hlo; this.hhi = u.hhi;
  };

  Position.prototype.makeNull = function () {
    this.stack.push({ m: null, castling: this.castling, ep: this.ep, half: this.half, hlo: this.hlo, hhi: this.hhi });
    if (this.ep >= 0) { this.hlo ^= ZEL[this.ep & 7]; this.hhi ^= ZEH[this.ep & 7]; }
    this.ep = -1;
    this.turn ^= 1;
    this.hlo ^= ZSL; this.hhi ^= ZSH;
  };
  Position.prototype.unmakeNull = function () {
    var u = this.stack.pop();
    this.turn ^= 1;
    this.castling = u.castling; this.ep = u.ep; this.half = u.half; this.hlo = u.hlo; this.hhi = u.hhi;
  };

  Position.prototype.legalMoves = function () {
    var pseudo = this.genMoves(false), out = [], us = this.turn;
    for (var i = 0; i < pseudo.length; i++) {
      this.make(pseudo[i]);
      if (!this.inCheck(us)) out.push(pseudo[i]);
      this.unmake();
    }
    return out;
  };

  Position.prototype.insufficientMaterial = function () {
    var b = this.board, minors = 0, bishopColors = [0, 0], knights = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var t = b[sq] & 7;
      if (!t || t === KING) continue;
      if (t === PAWN || t === ROOK || t === QUEEN) return false;
      minors++;
      if (t === KNIGHT) knights++;
      else bishopColors[((sq >> 4) + (sq & 7)) & 1]++;
    }
    if (minors <= 1) return true;
    if (knights === 0 && (bishopColors[0] === 0 || bishopColors[1] === 0)) return true;
    return false;
  };

  // Hányszor fordult elő az aktuális állás (a lépésverem alapján)
  Position.prototype.repetitionCount = function () {
    var n = 1, st = this.stack;
    for (var i = st.length - 2; i >= 0 && i >= st.length - this.half - 1; i -= 2) {
      if (st[i].hlo === this.hlo && st[i].hhi === this.hhi) n++;
    }
    return n;
  };

  function moveToUci(m) {
    return sqName(m.from) + sqName(m.to) + (m.promo ? ' pnbrqk'[m.promo] : '');
  }

  Position.prototype.san = function (m, legal) {
    var s;
    if (m.flags & F_CASTLE) s = m.to > m.from ? 'O-O' : 'O-O-O';
    else {
      var type = m.piece & 7;
      if (type === PAWN) {
        s = (m.captured ? sqName(m.from)[0] + 'x' : '') + sqName(m.to);
        if (m.promo) s += '=' + PIECE_LETTERS[m.promo];
      } else {
        legal = legal || this.legalMoves();
        var sameFile = false, sameRank = false, ambiguous = false;
        for (var i = 0; i < legal.length; i++) {
          var o = legal[i];
          if (o.to === m.to && o.from !== m.from && (o.piece & 7) === type) {
            ambiguous = true;
            if ((o.from & 7) === (m.from & 7)) sameFile = true;
            if ((o.from >> 4) === (m.from >> 4)) sameRank = true;
          }
        }
        var dis = '';
        if (ambiguous) {
          if (!sameFile) dis = sqName(m.from)[0];
          else if (!sameRank) dis = sqName(m.from)[1];
          else dis = sqName(m.from);
        }
        s = PIECE_LETTERS[type] + dis + (m.captured ? 'x' : '') + sqName(m.to);
      }
    }
    this.make(m);
    if (this.inCheck(this.turn)) s += this.legalMoves().length ? '+' : '#';
    this.unmake();
    return s;
  };

  Position.prototype.moveFromUci = function (str) {
    if (!str || str.length < 4) return null;
    var from = sqFromName(str.slice(0, 2)), to = sqFromName(str.slice(2, 4));
    var promo = str.length > 4 ? ' pnbrqk'.indexOf(str[4].toLowerCase()) : 0;
    var legal = this.legalMoves();
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      if (m.from === from && m.to === to && (m.promo || 0) === (promo > 0 ? promo : (m.promo ? QUEEN : 0))) return m;
    }
    return null;
  };

  Position.prototype.moveFromSan = function (san) {
    var clean = san.replace(/[+#!?]/g, '').replace(/0/g, 'O');
    var legal = this.legalMoves();
    for (var i = 0; i < legal.length; i++) {
      if (this.san(legal[i], legal).replace(/[+#]/g, '') === clean) return legal[i];
    }
    return null;
  };

  // Játszma-állapot: matt, patt, döntetlen-szabályok
  Position.prototype.status = function () {
    var legal = this.legalMoves();
    if (!legal.length) {
      if (this.inCheck(this.turn)) return { over: true, result: this.turn === WHITE ? '0-1' : '1-0', reason: 'checkmate', legal: legal };
      return { over: true, result: '1/2-1/2', reason: 'stalemate', legal: legal };
    }
    if (this.half >= 100) return { over: true, result: '1/2-1/2', reason: 'fifty', legal: legal };
    if (this.insufficientMaterial()) return { over: true, result: '1/2-1/2', reason: 'material', legal: legal };
    if (this.repetitionCount() >= 3) return { over: true, result: '1/2-1/2', reason: 'repetition', legal: legal };
    return { over: false, legal: legal };
  };

  Position.prototype.perft = function (depth) {
    if (depth === 0) return 1;
    var moves = this.genMoves(false), n = 0, us = this.turn;
    for (var i = 0; i < moves.length; i++) {
      this.make(moves[i]);
      if (!this.inCheck(us)) n += depth === 1 ? 1 : this.perft(depth - 1);
      this.unmake();
    }
    return n;
  };

  BC.Chess = {
    WHITE: WHITE, BLACK: BLACK,
    PAWN: PAWN, KNIGHT: KNIGHT, BISHOP: BISHOP, ROOK: ROOK, QUEEN: QUEEN, KING: KING,
    F_CAPTURE: F_CAPTURE, F_EP: F_EP, F_CASTLE: F_CASTLE, F_DOUBLE: F_DOUBLE, F_PROMO: F_PROMO,
    START_FEN: START_FEN,
    Position: Position,
    sqName: sqName, sqFromName: sqFromName, moveToUci: moveToUci,
    PIECE_NAMES: ['', tr('gyalog'), tr('huszár'), tr('futó'), tr('bástya'), tr('vezér'), tr('király')],
    PIECE_NAMES_ACC: ['', tr('gyalogot'), tr('huszárt'), tr('futót'), tr('bástyát'), tr('vezért'), tr('királyt')],
    PIECE_VALUES: [0, 100, 320, 330, 500, 900, 0],
    KNIGHT_OFF: KNIGHT_OFF, KING_OFF: KING_OFF, BISHOP_DIR: BISHOP_DIR, ROOK_DIR: ROOK_DIR
  };
})(typeof window !== 'undefined' ? window : globalThis);

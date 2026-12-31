/* Bob Chess – interaktív sakktábla: kattintás és húzás, animáció, kiemelések, nyilak, átváltozás */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC, C = BC.Chess;

  function Board(el, opts) {
    this.el = el;
    this.opts = opts || {};
    this.orientation = this.opts.orientation || 0; // 0 = világos alul
    this.pos = null;
    this.els = {};           // mező -> figura elem
    this.selected = -1;
    this.targets = [];
    this.lastMove = null;
    this.marks = {};         // mező -> extra osztály
    this.stars = [];
    this.arrows = [];
    this.interactive = true;
    this.build();
  }

  Board.prototype.build = function () {
    var self = this;
    this.el.innerHTML = '';
    this.el.classList.add('cb');
    this.sqLayer = document.createElement('div'); this.sqLayer.className = 'cb-squares';
    this.pcLayer = document.createElement('div'); this.pcLayer.className = 'cb-pieces';
    this.svgLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svgLayer.setAttribute('class', 'cb-arrows'); this.svgLayer.setAttribute('viewBox', '0 0 8 8');
    this.promoLayer = document.createElement('div'); this.promoLayer.className = 'cb-promo';
    this.el.appendChild(this.sqLayer); this.el.appendChild(this.pcLayer); this.el.appendChild(this.svgLayer); this.el.appendChild(this.promoLayer);
    this.sqEls = {};
    for (var row = 0; row < 8; row++) for (var col = 0; col < 8; col++) {
      var d = document.createElement('div');
      this.sqLayer.appendChild(d);
    }
    this.layoutSquares();
    this.el.addEventListener('pointerdown', function (e) { self.onDown(e); });
    this.el.addEventListener('pointermove', function (e) { self.onMoveEvt(e); });
    this.el.addEventListener('pointerup', function (e) { self.onUp(e); });
    this.el.addEventListener('pointercancel', function () { self.cancelDrag(); });
    this.el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };

  Board.prototype.sqAt = function (row, col) {
    var file = this.orientation === 0 ? col : 7 - col;
    var rank = this.orientation === 0 ? 7 - row : row;
    return rank * 16 + file;
  };
  Board.prototype.rc = function (sq) {
    var file = sq & 7, rank = sq >> 4;
    return this.orientation === 0 ? { row: 7 - rank, col: file } : { row: rank, col: 7 - file };
  };

  Board.prototype.layoutSquares = function () {
    var kids = this.sqLayer.children, i = 0;
    this.sqEls = {};
    for (var row = 0; row < 8; row++) for (var col = 0; col < 8; col++) {
      var sq = this.sqAt(row, col), d = kids[i++];
      var light = ((sq >> 4) + (sq & 7)) % 2 === 1;
      d.className = 'cb-sq ' + (light ? 'l' : 'd');
      d.dataset.sq = C.sqName(sq);
      var html = '';
      if (col === 0) html += '<span class="cb-rank">' + ((sq >> 4) + 1) + '</span>';
      if (row === 7) html += '<span class="cb-file">' + 'abcdefgh'[sq & 7] + '</span>';
      d.innerHTML = html;
      this.sqEls[sq] = d;
    }
  };

  Board.prototype.setOrientation = function (o) {
    if (o === this.orientation) return;
    this.orientation = o;
    this.layoutSquares();
    for (var sq in this.els) this.placeEl(this.els[sq], +sq);
    this.renderMarks(); this.renderArrows();
  };

  Board.prototype.placeEl = function (el, sq) {
    var p = this.rc(sq);
    el.style.left = (p.col * 12.5) + '%';
    el.style.top = (p.row * 12.5) + '%';
  };

  Board.prototype.makeEl = function (code, sq) {
    var el = document.createElement('div');
    el.className = 'cb-pc';
    el.style.backgroundImage = BC.Pieces.url(code);
    el.dataset.code = code;
    this.placeEl(el, sq);
    this.pcLayer.appendChild(el);
    return el;
  };

  // Állás megjelenítése; ha move adott, animálva
  Board.prototype.setPosition = function (pos, move, noAnim) {
    if (this.promoOpen) this.closePromo(); // új állásnál a nyitva maradt átváltozás-választó már érvénytelen
    this.pos = pos;
    this.lastMove = move || null;
    this.clearSelection();
    var b = pos.board, self = this;
    if (move && this.els[move.from]) {
      var mover = this.els[move.from];
      if (this.els[move.to] && this.els[move.to] !== mover) this.removeEl(move.to);
      if (move.flags & C.F_EP) { var cs = move.to + (move.piece >> 3 === 0 ? -16 : 16); this.removeEl(cs); }
      delete this.els[move.from];
      this.els[move.to] = mover;
      if (!noAnim) mover.classList.add('anim');
      this.placeEl(mover, move.to);
      setTimeout(function () { mover.classList.remove('anim'); }, 260);
      if (move.flags & C.F_CASTLE) {
        var rf = move.to > move.from ? move.from + 3 : move.from - 4, rt = move.to > move.from ? move.from + 1 : move.from - 1;
        var rook = this.els[rf];
        if (rook) { delete this.els[rf]; this.els[rt] = rook; rook.classList.add('anim'); this.placeEl(rook, rt); setTimeout(function () { rook.classList.remove('anim'); }, 260); }
      }
    }
    // egyeztetés
    for (var k in this.els) {
      var sq = +k;
      if (b[sq] !== +this.els[k].dataset.code) {
        if (b[sq]) { this.els[k].style.backgroundImage = BC.Pieces.url(b[sq]); this.els[k].dataset.code = b[sq]; }
        else this.removeEl(sq);
      }
    }
    for (var s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      if (b[s] && !this.els[s]) this.els[s] = this.makeEl(b[s], s);
      else if (this.els[s]) this.placeEl(this.els[s], s); // pl. visszavont átváltozásnál a gyalog visszakerül a helyére
    }
    this.renderMarks();
  };

  Board.prototype.removeEl = function (sq) {
    var el = this.els[sq];
    if (!el) return;
    delete this.els[sq];
    el.classList.add('gone');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 200);
  };

  Board.prototype.legalFrom = function (sq) {
    if (!this.pos) return [];
    var list = this.opts.legalMoves ? this.opts.legalMoves() : this.pos.legalMoves();
    return list.filter(function (m) { return m.from === sq; });
  };

  Board.prototype.canPick = function (sq) {
    if (!this.interactive || !this.pos) return false;
    var p = this.pos.board[sq];
    if (!p) return false;
    var movable = this.opts.movableColor ? this.opts.movableColor() : this.pos.turn;
    if (movable === -1 || (p >> 3) !== movable || this.pos.turn !== movable) return false;
    if (this.opts.canPick && !this.opts.canPick(sq, p)) return false;
    return true;
  };

  Board.prototype.select = function (sq) {
    this.selected = sq;
    var moves = this.legalFrom(sq);
    this.targets = moves;
    this.renderMarks();
  };
  Board.prototype.clearSelection = function () { this.selected = -1; this.targets = []; this.renderMarks(); };

  Board.prototype.eventSq = function (e) {
    var r = this.el.getBoundingClientRect();
    var col = Math.floor((e.clientX - r.left) / r.width * 8), row = Math.floor((e.clientY - r.top) / r.height * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
    return this.sqAt(row, col);
  };

  Board.prototype.onDown = function (e) {
    if (this.promoOpen) return;
    var sq = this.eventSq(e);
    if (sq < 0) return;
    if (this.opts.onSquareClick && this.opts.onSquareClick(C.sqName(sq)) === true) return;
    if (!this.interactive) return;
    // célmezőre kattintás kiválasztott figurával
    if (this.selected >= 0 && this.targets.some(function (m) { return m.to === sq; })) {
      this.tryMove(this.selected, sq);
      return;
    }
    if (this.canPick(sq)) {
      e.preventDefault();
      var wasSelected = this.selected === sq;
      this.select(sq);
      var el = this.els[sq];
      if (el) {
        this.drag = { sq: sq, el: el, x: e.clientX, y: e.clientY, active: false, wasSelected: wasSelected };
        try { this.el.setPointerCapture(e.pointerId); } catch (err) { }
      }
    } else {
      this.clearSelection();
    }
  };

  Board.prototype.onMoveEvt = function (e) {
    var d = this.drag;
    if (!d) return;
    if (!d.active && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) { d.active = true; d.el.classList.add('drag'); }
    if (d.active) {
      var r = this.el.getBoundingClientRect(), size = r.width / 8;
      d.el.style.left = (e.clientX - r.left - size / 2) + 'px';
      d.el.style.top = (e.clientY - r.top - size / 2) + 'px';
      var over = this.eventSq(e);
      if (over !== this.hoverSq) { if (this.sqEls[this.hoverSq]) this.sqEls[this.hoverSq].classList.remove('hover'); this.hoverSq = over; if (this.sqEls[over]) this.sqEls[over].classList.add('hover'); }
    }
  };

  Board.prototype.onUp = function (e) {
    var d = this.drag;
    if (!d) return;
    this.drag = null;
    if (this.sqEls[this.hoverSq]) this.sqEls[this.hoverSq].classList.remove('hover');
    this.hoverSq = -1;
    if (!d.active) { if (d.wasSelected) this.clearSelection(); return; }
    d.el.classList.remove('drag');
    var sq = this.eventSq(e);
    if (sq >= 0 && sq !== d.sq && this.targets.some(function (m) { return m.to === sq; })) {
      this.tryMove(d.sq, sq, true);
    } else {
      this.placeEl(d.el, d.sq);
    }
  };

  Board.prototype.cancelDrag = function () {
    if (this.drag) { this.drag.el.classList.remove('drag'); this.placeEl(this.drag.el, this.drag.sq); this.drag = null; }
  };

  Board.prototype.tryMove = function (from, to, dropped) {
    var cands = this.targets.filter(function (m) { return m.from === from && m.to === to; });
    if (!cands.length) return;
    var self = this;
    if (cands.length > 1) {
      this.showPromo(cands, function (m) {
        if (!m) { self.setPosition(self.pos, self.lastMove, true); return; }
        self.commit(m, true);
      });
      if (dropped && this.els[from]) this.placeEl(this.els[from], to);
      return;
    }
    this.commit(cands[0], dropped);
  };

  Board.prototype.commit = function (m, noAnim) {
    this.clearSelection();
    if (this.opts.onMove) this.opts.onMove(m, noAnim);
  };

  Board.prototype.closePromo = function () {
    this.promoLayer.classList.remove('on'); this.promoLayer.innerHTML = ''; this.promoOpen = false;
  };

  Board.prototype.showPromo = function (cands, cb) {
    var self = this, to = cands[0].to, color = cands[0].piece >> 3;
    var p = this.rc(to);
    this.promoOpen = true;
    var html = '<div class="cb-promo-box" style="left:' + (p.col * 12.5) + '%;' + (p.row === 0 ? 'top:0' : 'bottom:0') + '">';
    [5, 4, 3, 2].forEach(function (t) {
      html += '<button type="button" data-t="' + t + '" style="background-image:' + BC.Pieces.url(color * 8 + t) + '" aria-label="' + C.PIECE_NAMES[t] + '"></button>';
    });
    html += '<button type="button" data-t="0" class="x" aria-label="' + tr('Mégsem') + '">✕</button></div>';
    this.promoLayer.innerHTML = html;
    this.promoLayer.classList.add('on');
    this.promoLayer.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b && e.target !== self.promoLayer) return;
      var t = b ? +b.dataset.t : 0;
      self.closePromo();
      e.stopPropagation();
      cb(t ? cands.filter(function (m) { return m.promo === t; })[0] : null);
    };
    this.promoLayer.onpointerdown = function (e) { e.stopPropagation(); };
  };

  // Kiemelések: { 'e4': 'hint' } formában
  Board.prototype.setMarks = function (marks) { this.marks = marks || {}; this.renderMarks(); };
  Board.prototype.setStars = function (stars) { this.stars = stars || []; this.renderMarks(); };

  Board.prototype.renderMarks = function () {
    if (!this.sqEls) return;
    var self = this;
    for (var k in this.sqEls) {
      var d = this.sqEls[k];
      d.classList.remove('last', 'sel', 'check', 'tgt', 'cap', 'star', 'hint', 'good', 'bad', 'mark', 'pulse');
    }
    if (this.lastMove) { this.sqEls[this.lastMove.from].classList.add('last'); this.sqEls[this.lastMove.to].classList.add('last'); }
    if (this.pos && this.opts.showCheck !== false) {
      var t = this.pos.turn;
      if (this.pos.kings[t] >= 0 && this.pos.inCheck(t)) this.sqEls[this.pos.kings[t]].classList.add('check');
    }
    if (this.selected >= 0) this.sqEls[this.selected].classList.add('sel');
    this.targets.forEach(function (m) { self.sqEls[m.to].classList.add(self.pos.board[m.to] || (m.flags & C.F_EP) ? 'cap' : 'tgt'); });
    this.stars.forEach(function (n) { var s = C.sqFromName(n); if (self.sqEls[s]) self.sqEls[s].classList.add('star'); });
    for (var name in this.marks) {
      var s = C.sqFromName(name);
      if (self.sqEls[s]) self.marks[name].split(' ').forEach(function (c) { self.sqEls[s].classList.add(c); });
    }
  };

  // Nyilak: [[from, to, szín], ...] mezőnevekkel
  Board.prototype.setArrows = function (arrows) { this.arrows = arrows || []; this.renderArrows(); };
  Board.prototype.renderArrows = function () {
    var self = this, html = '';
    var colors = { green: '#4cc76a', blue: '#4f8fe8', red: '#e3463f', gold: '#f4b632' };
    html += '<defs>' + Object.keys(colors).map(function (c) {
      return '<marker id="ah-' + c + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z" fill="' + colors[c] + '"/></marker>';
    }).join('') + '</defs>';
    this.arrows.forEach(function (a) {
      var f = self.rc(typeof a[0] === 'number' ? a[0] : C.sqFromName(a[0])), t = self.rc(typeof a[1] === 'number' ? a[1] : C.sqFromName(a[1]));
      var c = a[2] || 'green';
      var x1 = f.col + .5, y1 = f.row + .5, x2 = t.col + .5, y2 = t.row + .5;
      var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
      x2 -= dx / len * 0.32; y2 -= dy / len * 0.32;
      html += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + colors[c] + '" stroke-width="0.17" stroke-linecap="round" opacity=".85" marker-end="url(#ah-' + c + ')"/>';
    });
    this.svgLayer.innerHTML = html;
  };

  Board.prototype.setInteractive = function (on) { this.interactive = on; if (!on) this.clearSelection(); };

  Board.prototype.flash = function (sqName, cls) {
    var d = this.sqEls[C.sqFromName(sqName)];
    if (!d) return;
    d.classList.remove(cls); void d.offsetWidth; d.classList.add(cls);
    setTimeout(function () { d.classList.remove(cls); }, 900);
  };

  BC.Board = Board;
})(typeof window !== 'undefined' ? window : globalThis);
/* Bob Chess – alkalmazás: nézetek, navigáció, játéklogika */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC, C = BC.Chess, AI = BC.AI, A = BC.Analysis, S = BC.Store;
  var view = document.getElementById('view');
  var cleanup = null;
  var App = BC.App = {};

  // ---------- segédek ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function P() { return S.P; }
  function robert() { return S.robert(); }
  function stage() { return S.stage(); }
  function bobName() { return BC.Bob.STAGES[stage()].name; }
  function later(fn, ms) { return setTimeout(fn, ms || 0); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function toast(msg, kind) {
    var t = document.getElementById('toast');
    var d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.innerHTML = msg;
    t.appendChild(d);
    later(function () { d.classList.add('out'); }, 2600);
    later(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3100);
  }

  function modal(html, buttons, opts) {
    var m = document.getElementById('modal');
    opts = opts || {};
    m.innerHTML = '<div class="modal-card ' + (opts.cls || '') + '" role="dialog" aria-modal="true">' + html +
      '<div class="modal-btns">' + (buttons || []).map(function (b, i) { return '<button class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + b.text + '</button>'; }).join('') + '</div></div>';
    m.classList.add('on');
    function close() { m.classList.remove('on'); m.innerHTML = ''; }
    $$('.modal-btns button', m).forEach(function (b) {
      b.onclick = function () { var bt = buttons[+b.dataset.i]; close(); if (bt.onClick) bt.onClick(); };
    });
    if (opts.dismiss !== false) m.onclick = function (e) { if (e.target === m) close(); };
    return close;
  }

  function confetti() {
    var c = document.createElement('div'); c.className = 'confetti';
    var colors = ['#f4b632', '#22c3a6', '#4f8fe8', '#e3463f', '#fff'];
    for (var i = 0; i < 40; i++) {
      var s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.5) + 's';
      s.style.animationDuration = (1.4 + Math.random()) + 's';
      c.appendChild(s);
    }
    document.body.appendChild(c);
    later(function () { c.remove(); }, 3000);
  }

  // XP jóváírás + szintlépés / Bob fejlődésének ünneplése
  function giveXP(n, why) {
    if (!n) return;
    var r = S.addXP(n);
    renderXPChip();
    toast('+' + n + tr(' XP') + (why ? ' · ' + esc(why) : ''), 'xp');
    if (r.stageUp) {
      later(function () { showEvolution(r.stageBefore, r.stage); }, 700);
    } else if (r.levelUp) {
      later(function () { toast(tr('⭐ Szintet léptél! {n}. szint', { n: r.level }), 'level'); confetti(); }, 500);
    }
  }

  function showEvolution(from, to) {
    var a = BC.Bob.STAGES[from], b = BC.Bob.STAGES[to];
    confetti();
    modal('<div class="evo"><h2>' + esc(a.name) + tr(' fejlődik!</h2>') +
      '<div class="evo-row"><div class="evo-av">' + BC.Bob.svg(from, 'happy') + '<b>' + esc(a.name) + '</b><small>' + esc(a.title) + '</small></div>' +
      '<div class="evo-arrow">➜</div><div class="evo-av big">' + BC.Bob.svg(to, 'proud') + '<b>' + esc(b.name) + '</b><small>' + esc(b.title) + '</small></div></div>' +
      '<p class="evo-quote">„' + (to >= 3 ? tr('...és arra jutottam, hogy a Bob már kissé méltatlan hozzám. Szólíts King Robertnek!') : to === 2 ? tr('Hosszú utat tettünk meg együtt... Mostantól Robert herceg vagyok. A tanítás is komolyabb lesz – kérdésekkel.') : tr('Kifésültem a bajuszom, és kitüntetést kaptam! Klubjátékos lettem – és te is fejlődtél!')) + '”</p>' +
      '<p class="muted">' + esc(b.desc) + '</p></div>', [{ text: tr('Hurrá!'), cls: 'gold' }]);
  }

  function renderXPChip() {
    var p = P(), need = S.xpNeed(p.level);
    var el = document.getElementById('xpchip');
    if (el) el.innerHTML = tr('<span class="star">★</span><b>Szint ') + p.level + '</b><span class="xpbar"><i style="width:' + Math.round(p.xp / need * 100) + '%"></i></span><small>' + p.xp + '/' + need + '</small>';
  }

  // Bob panel: avatar + szövegbuborék
  function BobBox(el, opts) {
    opts = opts || {};
    this.el = el;
    this.stage = opts.stage != null ? opts.stage : stage();
    el.classList.add('bobbox');
    if (opts.small) el.classList.add('small');
    el.innerHTML = '<div class="bob-av">' + BC.Bob.svg(this.stage, 'happy') + '</div><div class="bubble"><div class="bubble-name">' + esc(BC.Bob.STAGES[this.stage].name) + '</div><div class="bubble-text"></div><div class="bubble-extra"></div></div>';
    this.av = $('.bob-av', el); this.text = $('.bubble-text', el); this.extra = $('.bubble-extra', el);
    this.mood = 'happy';
  }
  BobBox.prototype.say = function (text, mood, extraHtml) {
    if (mood && mood !== this.mood) { this.mood = mood; this.av.innerHTML = BC.Bob.svg(this.stage, mood); }
    this.text.innerHTML = text || '';
    this.extra.innerHTML = extraHtml || '';
    this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop');
  };
  BobBox.prototype.setMood = function (mood) { if (mood !== this.mood) { this.mood = mood; this.av.innerHTML = BC.Bob.svg(this.stage, mood); } };

  function boardSizeVar() { return ''; }

  // ---------- nyelvválasztó ----------
  function langButtons() {
    return BC.I18N.available().map(function (l) { return '<button class="lang-btn' + (l.code === BC.I18N.lang ? ' on' : '') + '" data-lang="' + l.code + '"><span>' + l.flag + '</span>' + esc(l.name) + '</button>'; }).join('');
  }
  function bindLang(root) {
    $$('.lang-btn', root).forEach(function (b) { b.onclick = function () { if (b.dataset.lang !== BC.I18N.lang) BC.I18N.set(b.dataset.lang); }; });
  }
  function applyStatic() {
    $$('[data-i18n]').forEach(function (el) { el.textContent = tr(el.getAttribute('data-i18n')); });
    $$('[data-i18n-attr]').forEach(function (el) { var v = tr(el.getAttribute('data-i18n-attr')); el.title = v; el.setAttribute('aria-label', v); });
    document.title = tr('Bob Chess – Tanulj sakkozni Bobbal!');
  }

  // ---------- útvonalak ----------
  var routes = {};
  function route(name, fn) { routes[name] = fn; }
  App.query = function () { var q = (location.hash.split('?')[1] || ''), o = {}; q.split('&').forEach(function (p) { if (p) { var kv = p.split('='); o[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } }); return o; };
  App.toast = function (m, k) { toast(m, k); };
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  App.go = go;

  App.vt = 0;
  function aliveFn() { var t = App.vt; return function () { return App.vt === t; }; }
  function render() {
    App.vt++;
    if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
    var h = (location.hash || '#/').slice(2).split('?')[0].split('/');
    var name = h[0] || '', arg = h.slice(1).join('/');
    if (!P().onboarded && name !== '') name = '';
    var fn = routes[name] || routes[''];
    $$('.nav-link').forEach(function (a) { a.classList.toggle('active', a.dataset.r === (name || 'home')); });
    view.innerHTML = '';
    view.className = 'view view-' + (name || 'home');
    window.scrollTo(0, 0);
    cleanup = fn(arg) || null;
    renderXPChip();
    if (BC.Monet) BC.Monet.refresh();
    if (BC.PWA) BC.PWA.renderChip();
  }
  // ---------- Bob javaslata ----------
  function lessonById(id) { for (var i = 0; i < BC.LESSONS.length; i++) if (BC.LESSONS[i].id === id) return BC.LESSONS[i]; return null; }
  function recommend() {
    var p = P(), w = S.weaknesses()[0], r = robert();
    if (w) {
      var lid = w.meta.lessons.filter(function (id) { return !p.lessons[id]; })[0];
      if (lid) return { text: (r ? tr('Megfigyeltem valamit: ') : tr('Észrevettem valamit: ')) + '<b>' + esc(w.meta.name.toLowerCase()) + '</b>. ' + (r ? tr('A „') + esc(lessonById(lid).title) + tr('” lecke segít ezen.') : tr('Nézzük át együtt a „') + esc(lessonById(lid).title) + tr('” leckét!')), href: '#/lecke/' + lid, btn: tr('Lecke indítása') };
      var th = w.meta.themes[0];
      return { text: (r ? tr('Visszatérő gyengeséged: ') : tr('Ebben még fejlődhetünk: ')) + '<b>' + esc(w.meta.name.toLowerCase()) + '</b>. ' + esc(w.meta.tip), href: '#/feladat/tema-' + th, btn: BC.PUZZLE_THEMES[th].name + tr(' edzés') };
    }
    var next = BC.LESSONS.filter(function (l) { return !p.lessons[l.id]; })[0];
    var advanced = p.startLevel >= 2;
    if (next && (!advanced || BC.LESSONS.indexOf(next) >= 12)) return { text: tr('A következő lecke: <b>') + esc(next.title) + '</b>. ' + esc(next.desc), href: '#/lecke/' + next.id, btn: tr('Folytatom') };
    if (!p.stats.games) return { text: r ? tr('Ideje megmérkőznünk. Mutasd meg, mit tudsz!') : tr('Itt az ideje egy partinak! Játssz ellenem – ne félj, harapni csak a pogácsát szoktam.'), href: '#/jatek', btn: tr('Játék Bob ellen') };
    if (p.stats.puzzles < 10) return { text: tr('Oldj meg pár feladatot – a taktikai érzék a győzelem kulcsa!'), href: '#/feladat/mix', btn: tr('Feladatok') };
    return { text: r ? tr('Egy újabb parti? A király mindig kész.') : tr('Egy újabb parti? A teám még meleg!'), href: '#/jatek', btn: tr('Új parti') };
  }

  // ---------- Főoldal / bemutatkozás ----------
  route('', function () {
    var p = P();
    if (!p.onboarded) return renderOnboarding();
    var st = stage(), need = S.xpNeed(p.level), nextStage = BC.Bob.STAGES[st + 1];
    var reco = recommend();
    view.innerHTML =
      '<section class="home">' +
      '<div class="home-hero card">' +
      tr('<div class="hero-left"><div class="badge">♟ A személyes sakkmestered</div>') +
      tr('<h1>Tanulj sakkozni <em>') + (st >= 3 ? tr('King Roberttel!') : st === 2 ? tr('Roberttel!') : tr('Bobbal!')) + '</em></h1>' +
      '<div class="reco"><div class="reco-label">' + esc(bobName()) + tr(' javaslata</div><p>') + reco.text + '</p><a class="btn gold" href="' + reco.href + '">' + esc(reco.btn) + ' →</a></div></div>' +
      '<div class="hero-bob"><div id="heroBob"></div></div></div>' +
      '<a class="daily card" href="#/feladat/napi"><span class="dl-ic">🎯</span><div><b>' + tr('Mai edzés') + '</b><small>' + (S.todayCount() >= 5 ? tr('Mára megvan – szép munka! Ha kedved van, mehet még.') : tr('5 feladat a gyengéid alapján – kb. 5 perc. Mára: {n}/5', { n: Math.min(5, S.todayCount()) })) + '</small></div></a>' +
      '<div class="tiles">' +
      tr('<a class="tile t-gold" href="#/tanulas"><span class="ti">🎓</span><b>Tanulás</b><small>Lépésről lépésre megtanulod a sakkot</small><em>') + tr('{a}/{b} lecke', { a: Object.keys(p.lessons).length, b: BC.LESSONS.length }) + '</em></a>' +
      tr('<a class="tile t-green" href="#/gyakorlas"><span class="ti">🧩</span><b>Gyakorlás</b><small>Rövid feladatok a fejlődésedért</small><em>') + tr('{n} megoldva', { n: p.stats.puzzles }) + '</em></a>' +
      tr('<a class="tile t-blue" href="#/jatek"><span class="ti">⚔️</span><b>Játék Bob ellen</b><small>Teljes partik 5 nehézségi szinten</small><em>') + tr('{n} győzelem', { n: p.stats.wins }) + '</em></a>' +
      tr('<a class="tile t-purple" href="#/fejlodes"><span class="ti">📈</span><b>Fejlődésem</b><small>Statisztikák, gyengeségek, célok</small><em>') + (S.weaknesses().length ? tr('{n} fejlesztendő terület', { n: S.weaknesses().length }) : tr('Profil')) + '</em></a>' +
      '</div>' +
      tr('<a class="levelcard card" href="#/fejlodes"><span class="lc-star">★</span><div class="lc-mid"><div class="lc-top"><b>Szint ') + p.level + '</b><span>' + p.xp + ' / ' + need + ' XP</span></div><div class="xpbar big"><i style="width:' + Math.round(p.xp / need * 100) + '%"></i></div></div>' +
      (nextStage ? '<div class="lc-next"><small>' + tr('Következő: {name} ({n}. szint)', { name: esc(nextStage.name), n: nextStage.minLevel }) + '</small><div class="mini-av">' + BC.Bob.svg(nextStage.id, 'proud') + '</div></div>' : tr('<div class="lc-next"><small>Elérted a legmagasabb rangot!</small></div>')) + '</a>' +
      '</section>';
    var bob = new BobBox($('#heroBob'), { big: true });
    bob.el.classList.add('hero');
    bob.say(BC.Talk.line('greet', robert()), 'happy');
    var t = setInterval(function () { bob.setMood(['happy', 'wink', 'happy', 'laugh'][Math.floor(Math.random() * 4)]); }, 4000);
    return function () { clearInterval(t); };
  });

  function renderOnboarding() {
    var opts = [
      { icon: '🌱', t: tr('Semennyire'), d: tr('„Azt sem tudom, melyik figura mit csinál.”'), lvl: 0, bot: 1 },
      { icon: '♟', t: tr('Kezdő'), d: tr('„Ismerem a szabályokat, de ennyi.”'), lvl: 1, bot: 1 },
      { icon: '⚔️', t: tr('Amatőr'), d: tr('„Szoktam játszani, de sokat hibázom.”'), lvl: 2, bot: 2 },
      { icon: '👑', t: tr('Haladó'), d: tr('„Komolyabban szeretnék fejlődni.”'), lvl: 3, bot: 3 }
    ];
    view.innerHTML = '<section class="onboard">' +
      '<div class="ob-bob"><div id="obBob"></div></div>' +
      tr('<div class="ob-right card"><h1>Tanulj sakkozni <em>Bobbal!</em></h1><p class="lead">A te személyes sakkmestered, aki veled együtt fejlődik.</p>') +
      tr('<h3>Mennyire tudsz sakkozni?</h3><div class="ob-opts">') +
      opts.map(function (o, i) { return '<button class="ob-opt" data-i="' + i + '"><span>' + o.icon + '</span><b>' + o.t + '</b><small>' + o.d + '</small></button>'; }).join('') +
      '</div></div></section>';
    $('.ob-right').insertAdjacentHTML('afterbegin', '<div class="ob-lang lang-row">' + langButtons() + '</div>');
    bindLang(view);
    var bob = new BobBox($('#obBob'));
    bob.el.classList.add('hero');
    bob.say(tr('Üdv! <b>Bob</b> vagyok. Állítólag sakkmester. Ezt egyelőre egyikünk se ellenőrizte. Na de mesélj: mennyire tudsz sakkozni?'), 'wink');
    $$('.ob-opt').forEach(function (b) {
      b.onclick = function () {
        var o = opts[+b.dataset.i], p = P();
        p.onboarded = true; p.startLevel = o.lvl; p.settings.botLevel = o.bot; S.save();
        var msg = o.lvl === 0 ? tr('Remek! Akkor a legelején kezdjük: mi is az a sakk?') : o.lvl === 1 ? tr('Remek! Akkor kezdjük az alapoktól – a sakktáblával.') : o.lvl === 2 ? tr('Nagyszerű! Játsszunk, és közben megkeressük, hol hibázol.') : tr('Komoly szándék! Feladatokkal és elemzéssel fogunk dolgozni.');
        bob.say(msg, 'laugh');
        later(function () { go(o.lvl === 0 ? '#/lecke/cel' : o.lvl === 1 ? '#/lecke/tabla' : '#/'); }, 1100);
      };
    });
    return null;
  }
  // ---------- Tanulás: leckelista ----------
  route('tanulas', function () {
    var p = P(), reco = null;
    var w = S.weaknesses()[0];
    if (w) reco = w.meta.lessons.filter(function (id) { return !p.lessons[id]; })[0] || null;
    if (!reco) { var nx = BC.LESSONS.filter(function (l) { return !p.lessons[l.id]; })[0]; reco = nx ? nx.id : null; }
    var html = tr('<section class="page"><div class="page-head"><h1>Tanulás</h1><p class="muted">Interaktív leckék az alapoktól az első kombinációkig. ') + Object.keys(p.lessons).length + ' / ' + BC.LESSONS.length + tr(' kész.</p></div>');
    BC.LESSON_GROUPS.forEach(function (g) {
      html += '<h2 class="group-title">' + esc(g) + '</h2><div class="lesson-grid">';
      BC.LESSONS.filter(function (l) { return l.group === g; }).forEach(function (l) {
        var done = p.lessons[l.id];
        html += '<a class="lesson-card' + (done ? ' done' : '') + (reco === l.id ? ' reco' : '') + '" href="#/lecke/' + l.id + '">' +
          '<span class="lc-icon">' + l.icon + '</span><div><b>' + esc(l.title) + '</b><small>' + esc(l.desc) + '</small><em>' + tr('{n} lépés', { n: l.steps.length }) + '</em></div>' +
          (done ? '<span class="lc-done">✓</span>' : reco === l.id ? tr('<span class="lc-reco">Ajánlott</span>') : '') + '</a>';
      });
      html += '</div>';
    });
    view.innerHTML = html + '</section>';
  });

  function goalOk(pos, m, goal) {
    if (goal === 'capture') return !!m.captured;
    if (goal === 'castle') return !!(m.flags & C.F_CASTLE);
    if (goal === 'ep') return !!(m.flags & C.F_EP);
    if (goal === 'promote') return !!m.promo;
    pos.make(m); var chk = pos.inCheck(pos.turn); var st = pos.status(); pos.unmake();
    if (goal === 'check') return chk;
    if (goal === 'mate') return st.reason === 'checkmate';
    return true;
  }

  function arenaHTML(sideInner, crumb) {
    return (crumb ? '<div class="crumb">' + crumb + '</div>' : '') +
      '<section class="arena"><div class="arena-board"><div class="boardbox"><div id="board"></div></div></div>' +
      '<aside class="arena-side card">' + sideInner + '</aside></section>';
  }

  // ---------- Lecke lejátszó ----------
  route('lecke', function (id) {
    var lesson = lessonById(id);
    if (!lesson) { go('#/tanulas'); return; }
    var timers = [];
    function T(fn, ms) { timers.push(setTimeout(fn, ms)); }
    document.body.classList.add('focus-mode');
    view.innerHTML = arenaHTML(
      '<div class="side-head"><span class="sh-icon">' + lesson.icon + '</span><div><small>' + esc(lesson.group) + '</small><h2>' + esc(lesson.title) + '</h2></div></div>' +
      '<div class="dots" id="dots"></div><div id="bob"></div><div id="extra"></div>' +
      tr('<div class="side-btns"><button id="bHint" class="btn ghost">💡 Tipp</button><button id="bRetry" class="btn ghost">↺ Újra</button><button id="bNext" class="btn gold">Tovább →</button></div>'),
      tr('<a href="#/tanulas">← Leckék</a>'));
    var bob = new BobBox($('#bob'));
    var bNext = $('#bNext'), bRetry = $('#bRetry'), bHint = $('#bHint'), extra = $('#extra');
    var gen = 0; // minden betöltéskor nő: a régi, még futó motorválaszok így felismerhetők
    var idx = 0, step, pos, complete, starsLeft, sqIdx, playMoves, busy;
    var board = new BC.Board($('#board'), {
      onMove: onMove, onSquareClick: onSquare,
      canPick: function (sq, p) { return !step.only || 'PNBRQK'[(p & 7) - 1] === step.only; }
    });

    function dots() {
      $('#dots').innerHTML = lesson.steps.map(function (s, i) { return '<i class="' + (i < idx ? 'ok' : i === idx ? 'cur' : '') + '"></i>'; }).join('');
    }
    function setNext(on, label) {
      bNext.disabled = !on; bNext.classList.toggle('glow', !!on && step.type !== 'info');
      bNext.textContent = label || (idx === lesson.steps.length - 1 ? tr('Befejezés ✓') : tr('Tovább →'));
    }

    function load(i) {
      timers.forEach(clearTimeout); timers = []; gen++;
      idx = i; step = lesson.steps[i]; complete = false; busy = false;
      dots();
      extra.innerHTML = '';
      board.setArrows([]); board.setMarks({}); board.setStars([]);
      pos = new C.Position(step.fen || '8/8/8/8/8/8/8/8 w - - 0 1');
      board.setOrientation(0);
      board.setPosition(pos, null, true);
      bHint.style.display = (step.type === 'move' || step.type === 'play') ? '' : 'none';
      bRetry.style.display = (step.type === 'info' || step.type === 'quiz') ? 'none' : '';
      var text = esc(step.text);
      if (step.type === 'info') {
        board.setInteractive(false);
        var marks = {}; (step.highlight || []).forEach(function (s) { marks[s] = 'mark'; });
        board.setMarks(marks);
        board.setArrows((step.arrows || []).map(function (a) { return [a[0], a[1], 'gold']; }));
        bob.say(text, 'happy');
        setNext(true);
      } else if (step.type === 'squares') {
        board.setInteractive(false); sqIdx = 0;
        bob.say(text + tr('<div class="ask">Keresd meg: <b>') + step.targets[0] + '</b></div>', 'think');
        setNext(false);
      } else if (step.type === 'stars') {
        board.setInteractive(true); starsLeft = step.stars.slice();
        board.setStars(starsLeft);
        bob.say(text + tr('<div class="ask">Csillagok: <b>') + starsLeft.length + '</b></div>', 'happy');
        setNext(false);
      } else if (step.type === 'move') {
        board.setInteractive(true);
        bob.say(text, 'think');
        setNext(false);
      } else if (step.type === 'quiz') {
        board.setInteractive(false);
        bob.say(text, 'think');
        extra.innerHTML = '<div class="quiz">' + step.options.map(function (o, k) { return '<button class="btn ghost quiz-opt" data-k="' + k + '">' + esc(o.t) + '</button>'; }).join('') + '</div>';
        $$('.quiz-opt', extra).forEach(function (b) {
          b.onclick = function () {
            var o = step.options[+b.dataset.k];
            if (o.ok) { b.classList.add('right'); $$('.quiz-opt', extra).forEach(function (x) { x.disabled = true; }); done(esc(step.explain)); }
            else { b.classList.add('wrong'); b.disabled = true; bob.say(BC.Talk.line('stepWrong', robert()) + ' ' + esc(step.text), 'worried'); }
          };
        });
        setNext(false);
      } else if (step.type === 'play') {
        board.setInteractive(true); playMoves = 0;
        bob.say(text + tr('<div class="ask">Lépéskeret: <b>') + step.maxMoves + tr('</b> lépés</div>'), 'wink');
        setNext(false);
      }
    }

    function done(msg) {
      complete = true; busy = false;
      board.setInteractive(false);
      bob.say((msg || BC.Talk.line('stepOk', robert())), 'laugh');
      setNext(true);
      if (idx === lesson.steps.length - 1) bNext.textContent = tr('Befejezés ✓');
    }

    function onSquare(name) {
      if (step.type !== 'squares' || complete) return false;
      var target = step.targets[sqIdx];
      if (name === target) {
        board.flash(name, 'good'); sqIdx++;
        if (sqIdx >= step.targets.length) done(tr('Szuper! Már tudod, hol mi van a táblán.'));
        else bob.say(BC.Talk.line('stepOk', robert()) + tr('<div class="ask">Keresd meg: <b>') + step.targets[sqIdx] + '</b></div>', 'happy');
      } else {
        board.flash(name, 'bad');
        bob.say(tr('Ez a(z) <b>{sq}</b> mező. Nekünk a <b>{target}</b> kell: „{file}” oszlop, {rank}. sor.', { sq: name, target: target, file: target[0], rank: target[1] }), 'think');
      }
      return true;
    }

    function onMove(m, noAnim) {
      if (busy || complete) return;
      var uci = C.moveToUci(m);
      if (step.type === 'stars') {
        pos.make(m);
        board.setPosition(pos, m, noAnim);
        var f = pos.fen().split(' '); f[1] = 'w'; f[3] = '-';
        pos = new C.Position(f.join(' '));
        var name = C.sqName(m.to), k = starsLeft.indexOf(name);
        if (k >= 0) { starsLeft.splice(k, 1); board.flash(name, 'good'); }
        board.pos = pos; board.setStars(starsLeft);
        if (!starsLeft.length) done(tr('Minden csillag megvan! ') + BC.Talk.line('stepOk', robert()));
        else bob.say(esc(step.text) + tr('<div class="ask">Csillagok: <b>') + starsLeft.length + '</b></div>', k >= 0 ? 'laugh' : 'happy');
        return;
      }
      if (step.type === 'move') {
        var ok = goalOk(pos, m, step.goal) && (!step.accept || step.accept.indexOf(uci.slice(0, 4)) >= 0);
        pos.make(m);
        board.setPosition(pos, m, noAnim);
        if (ok) { board.flash(C.sqName(m.to), 'good'); done(esc(step.success || BC.Talk.line('stepOk', robert()))); return; }
        busy = true;
        var st = pos.status();
        var why = step.goal === 'mate' && st.reason === 'stalemate' ? tr('Patt! A királynak nincs lépése, de nincs sakkban – ez csak döntetlen. Próbáld újra!') : esc(step.fail || BC.Talk.line('stepWrong', robert()));
        bob.say(why, 'worried');
        board.flash(C.sqName(m.to), 'bad');
        T(function () { pos.unmake(); board.setPosition(pos, null, true); busy = false; }, 1000);
        return;
      }
      if (step.type === 'play') {
        pos.make(m); playMoves++;
        board.setPosition(pos, m, noAnim);
        board.setArrows([]);
        var s2 = pos.status();
        if ((step.goal === 'mate' && s2.reason === 'checkmate') || (step.goal === 'promote' && m.promo)) { done(esc(step.success)); return; }
        if (s2.over) { busy = true; bob.say(s2.reason === 'stalemate' ? tr('Jaj, ez PATT lett – döntetlen! A királynak mindig hagyj egy lépést, amíg nem jön a matt. Próbáljuk újra!') : tr('Ez döntetlen lett. Próbáljuk újra!'), 'shocked'); T(function () { load(idx); }, 2600); return; }
        if (playMoves >= step.maxMoves) { busy = true; bob.say(tr('Elfogyott a lépéskeret. Semmi baj – próbáld újra, és kérj tippet, ha elakadsz!'), 'worried'); T(function () { load(idx); }, 2600); return; }
        busy = true; board.setInteractive(false);
        bob.say(BC.Talk.line('thinking', robert()) + tr('<div class="ask">Lépések: ') + playMoves + ' / ' + step.maxMoves + '</div>', 'think');
        var alive = aliveFn(), myGen = gen;
        BC.Engine.search(pos, { depth: step.goal === 'promote' ? 5 : 3, time: 400 }).then(function (r) {
          if (!alive() || myGen !== gen || !r) return;
          pos.make(r.move);
          board.setPosition(pos, r.move);
          if (step.goal === 'promote' && !pos.board.some(function (x) { return x === C.PAWN; })) { bob.say(tr('Hoppá, elkaptam a gyalogot! Próbáljuk újra – a király menjen elöl!'), 'laugh'); T(function () { load(idx); }, 2600); return; }
          busy = false; board.setInteractive(true);
          bob.say(esc(step.text) + tr('<div class="ask">Lépések: ') + playMoves + ' / ' + step.maxMoves + '</div>', 'happy');
        });
      }
    }

    bHint.onclick = function () {
      if (complete || busy) return;
      if (step.type === 'move') {
        var legal = pos.legalMoves().filter(function (m) { return goalOk(pos, m, step.goal) && (!step.accept || step.accept.indexOf(C.moveToUci(m).slice(0, 4)) >= 0); });
        if (legal[0]) { board.setArrows([[legal[0].from, legal[0].to, 'green']]); bob.say(tr('Nézd csak ezt a lépést!'), 'wink'); }
      } else if (step.type === 'play') {
        var alive2 = aliveFn(), hGen = gen, hFen = pos.fen();
        BC.Engine.search(pos, { depth: step.goal === 'promote' ? 12 : 6, time: 900 }).then(function (r) { if (alive2() && hGen === gen && hFen === pos.fen() && r && !busy && !complete) { board.setArrows([[r.move.from, r.move.to, 'green']]); bob.say(robert() ? tr('Szorítsd a királyt a szél felé – így.') : tr('Én ezt lépném: ') + A.plain(pos, r.move) + '.', 'wink'); } });
      }
    };
    bRetry.onclick = function () { load(idx); };
    bNext.onclick = function () {
      if (bNext.disabled) return;
      if (idx < lesson.steps.length - 1) { load(idx + 1); return; }
      var first = S.recordLesson(lesson.id);
      giveXP(first ? 60 : 10, tr('Lecke: ') + lesson.title);
      confetti();
      var li = BC.LESSONS.indexOf(lesson), next = BC.LESSONS[li + 1];
      modal('<div class="done-modal">' + BC.Bob.svg(stage(), 'laugh') + tr('<h2>Lecke teljesítve!</h2><p>') + BC.Talk.line('lessonDone', robert()) + '</p></div>',
        [{ text: tr('← Leckék'), cls: 'ghost', onClick: function () { go('#/tanulas'); } }].concat(next ? [{ text: tr('Következő: ') + next.title + ' →', cls: 'gold', onClick: function () { go('#/lecke/' + next.id); } }] : [{ text: tr('Játék Bob ellen →'), cls: 'gold', onClick: function () { go('#/jatek'); } }]), { dismiss: false });
    };
    load(0);
    return function () { timers.forEach(clearTimeout); document.body.classList.remove('focus-mode'); };
  });
  // ---------- Gyakorlás ----------
  function allPuzzles() { return BC.PUZZLES_HAND.concat(BC.PUZZLES_GEN || []); }
  function recThemes() {
    var ws = S.weaknesses(), th = [];
    ws.forEach(function (w) { w.meta.themes.forEach(function (t) { if (th.indexOf(t) < 0 && BC.PUZZLE_THEMES[t]) th.push(t); }); });
    if (!th.length) {
      var p = P();
      th = Object.keys(BC.PUZZLE_THEMES).sort(function (a, b) {
        var sa = p.themeStats[a] || { ok: 0, fail: 0 }, sb = p.themeStats[b] || { ok: 0, fail: 0 };
        return (sa.ok - sa.fail * 2) - (sb.ok - sb.fail * 2);
      }).slice(0, 3);
    }
    return th;
  }

  route('gyakorlas', function () {
    var p = P(), all = allPuzzles(), ws = S.weaknesses();
    var recTxt = ws.length ? tr('A partijaid alapján ezekre érdemes figyelni: <b>') + ws.slice(0, 2).map(function (w) { return esc(w.meta.name.toLowerCase()); }).join(tr('</b> és <b>')) + tr('</b>. Összeállítottam neked egy edzést.')
      : (p.stats.games ? tr('Szépen haladsz! Összeraktam egy edzést azokból a témákból, amelyekben még fejlődhetsz.') : tr('Még nem ismerem a gyengeségeidet – játssz egy partit, és utána személyre szabom az edzést! Addig itt egy vegyes csomag.'));
    var html = tr('<section class="page"><div class="page-head"><h1>Gyakorlás</h1><p class="muted">') + tr('{n} feladat · {m} megoldva', { n: all.length, m: p.stats.puzzles }) + '</p></div>' +
      '<div class="practice-top"><div class="card reco-card"><div class="mini-av">' + BC.Bob.svg(stage(), 'wink') + '</div><div><div class="reco-label">' + esc(bobName()) + tr(' ajánlata</div><p>') + recTxt + '</p>' +
      tr('<a class="btn gold" href="#/feladat/rec">Személyre szabott edzés →</a></div></div>') +
      tr('<a class="card mix-card" href="#/feladat/mix"><span>🎲</span><b>Vegyes feladatok</b><small>Minden témából, véletlen sorrendben</small></a></div>') +
      '<div class="theme-grid">';
    Object.keys(BC.PUZZLE_THEMES).forEach(function (k) {
      var th = BC.PUZZLE_THEMES[k], list = all.filter(function (z) { return z.theme === k; });
      if (!list.length) return;
      var solved = list.filter(function (z) { return p.puzzles[z.id] && p.puzzles[z.id].solved; }).length;
      var ts = p.themeStats[k];
      html += '<a class="theme-card card" href="#/feladat/tema-' + k + '"><span class="th-icon">' + th.icon + '</span><b>' + esc(th.name) + '</b><small>' + esc(th.desc) + '</small>' +
        '<div class="xpbar"><i style="width:' + Math.round(solved / list.length * 100) + '%"></i></div><em>' + solved + ' / ' + list.length + (ts && ts.ok + ts.fail ? ' · ' + Math.round(ts.ok / (ts.ok + ts.fail) * 100) + tr('% elsőre') : '') + '</em></a>';
    });
    view.innerHTML = html + '</div></section>';
  });

  route('feladat', function (arg) {
    var all = allPuzzles(), p = P(), list, title;
    if (arg.indexOf('tema-') === 0) { var th = arg.slice(5); list = all.filter(function (z) { return z.theme === th; }); title = (BC.PUZZLE_THEMES[th] || {}).name || tr('Feladatok'); }
    else if (arg === 'napi') { var ths0 = recThemes(); list = all.filter(function (z) { return ths0.indexOf(z.theme) >= 0; }); title = tr('Mai edzés'); }
    else if (arg === 'rec') { var ths = recThemes(); list = all.filter(function (z) { return ths.indexOf(z.theme) >= 0; }); title = tr('Személyre szabott edzés'); }
    else { list = all.slice(); title = tr('Vegyes feladatok'); }
    var unsolved = shuffle(list.filter(function (z) { return !(p.puzzles[z.id] && p.puzzles[z.id].solved); }));
    var solved = shuffle(list.filter(function (z) { return p.puzzles[z.id] && p.puzzles[z.id].solved; }));
    unsolved.sort(function (a, b) { return a.level - b.level; });
    var queue = unsolved.concat(solved);
    if (arg === 'rec' || arg === 'mix') queue = queue.slice(0, 10);
    if (arg === 'napi') queue = queue.slice(0, 5);
    if (!queue.length) { go('#/gyakorlas'); return; }
    var qi = 0, timers = [];
    function T(fn, ms) { timers.push(setTimeout(fn, ms)); }
    document.body.classList.add('focus-mode');
    view.innerHTML = arenaHTML(
      '<div class="side-head"><span class="sh-icon">🧩</span><div><small>' + esc(title) + '</small><h2 id="pzTitle"></h2></div></div>' +
      '<div class="turn-chip" id="turnChip"></div><div id="bob"></div>' +
      tr('<div class="side-btns"><button id="bHint" class="btn ghost">💡 Tipp</button><button id="bSol" class="btn ghost">👁 Megoldás</button><button id="bRetry" class="btn ghost">↺ Újra</button><button id="bNext" class="btn gold">Következő →</button></div>'),
      tr('<a href="#/gyakorlas">← Gyakorlás</a>'));
    var bob = new BobBox($('#bob'));
    var pz, pos, ply, remaining, firstTry, hints, usedSol, solved, busy, onLine, cacheInfo, recorded, gen = 0;
    var board = new BC.Board($('#board'), { onMove: onMove, movableColor: function () { return solved || busy ? -1 : pz.color; } });

    // retry: ugyanaz a feladat elölről – az „elsőre” jelző, a tippek és a megnézett megoldás megmarad
    function load(i, retry) {
      timers.forEach(clearTimeout); timers = []; gen++;
      qi = i; pz = queue[i];
      pos = new C.Position(pz.fen); pz.color = pos.turn;
      ply = 0; remaining = pz.n; solved = false;
      if (!retry) { firstTry = true; hints = 0; usedSol = false; recorded = false; }
      busy = false; onLine = true; cacheInfo = null;
      board.setOrientation(pos.turn); board.setPosition(pos, null, true); board.setArrows([]); board.setMarks({}); board.setInteractive(true);
      $('#pzTitle').textContent = tr('Feladat {i} / {n}', { i: i + 1, n: queue.length }) + (pz.title ? ' – ' + pz.title : '');
      var th = BC.PUZZLE_THEMES[pz.theme];
      $('#turnChip').innerHTML = '<span class="dot ' + (pos.turn ? 'b' : 'w') + '"></span>' + (pos.turn ? tr('Sötét') : tr('Világos')) + tr(' lép · <b>') + esc(th.name) + '</b>' + (pz.n > 1 && pz.theme !== 'mate2' ? ' · ' + pz.n + tr(' lépés') : '');
      var goal = pz.theme === 'mate1' ? tr('Adj mattot egy lépésben!') : pz.theme === 'mate2' ? tr('Adj mattot két lépésben!') : pz.theme === 'endgame' ? tr('Találd meg a nyerő folytatást!') : tr('Nyerj el egy figurát!');
      bob.say('<b>' + goal + '</b> ' + BC.Talk.line('puzzleStart', robert()), 'think');
      $('#bNext').disabled = false; $('#bNext').classList.remove('glow'); $('#bNext').textContent = i < queue.length - 1 ? tr('Kihagyom →') : tr('Vége');
    }

    function bestNow() {
      if (onLine && pz.sol[ply]) { var m = pos.moveFromUci(pz.sol[ply]); if (m) return Promise.resolve(m); }
      return BC.Engine.search(pos, { depth: 5, time: 900 }).then(function (r) { return r && r.move; });
    }

    // Bob elmondja, miért jó az épp meglépett lépés
    function whyHTML(p, m) {
      var mate = pz.theme === 'mate1' || pz.theme === 'mate2', w = A.because(A.describe(p, m, mate ? AI.MATE - 1 : null));
      return w ? ' <small class="why">' + esc(w) + '</small>' : '';
    }
    function finish(why) {
      solved = true; busy = false; board.setInteractive(false);
      var again = recorded, first = again ? false : S.recordPuzzle(pz, !usedSol, firstTry && !usedSol);
      recorded = true;
      var xp = usedSol || again ? 0 : first ? Math.max(5, (firstTry ? 22 + 6 * pz.level : 10) - 6 * hints) : 3;
      if (xp) giveXP(xp, tr('Feladat'));
      bob.say((usedSol ? tr('Most már látod a megoldást. Legközelebb egyedül is menni fog!') : BC.Talk.line('puzzleSolved', robert())) + (why || ''), usedSol ? 'wink' : 'laugh');
      if (!usedSol && firstTry && !again) confetti();
      $('#bNext').textContent = qi < queue.length - 1 ? tr('Következő →') : tr('Befejezés ✓');
      $('#bNext').classList.add('glow');
    }

    // Elfogadható-e a lépés? (a megadott megoldás, matt, vagy a motor szerint egyenértékű)
    function accepts(m) {
      var uci = C.moveToUci(m);
      if (onLine && pz.sol[ply] && pz.sol[ply] === uci) return Promise.resolve({ ok: true, line: true });
      var after = pos.clone(); after.make(m);
      if (after.status().reason === 'checkmate') return Promise.resolve({ ok: true, line: false });
      var mateTheme = pz.theme === 'mate1' || pz.theme === 'mate2';
      if (mateTheme) {
        if (remaining <= 1) return Promise.resolve({ ok: false });
        return BC.Engine.search(after, { depth: 2 * (remaining - 1) + 1, time: 1500 }).then(function (r) {
          return { ok: !!(r && AI.isMateScore(r.score) && r.score < 0 && AI.mateIn(r.score) <= remaining - 1), line: false };
        });
      }
      var fen = pos.fen();
      var p = cacheInfo && cacheInfo.fen === fen ? Promise.resolve(cacheInfo) : BC.Engine.analyze(pos, 4, 2500).then(function (info) { cacheInfo = info; return info; });
      return p.then(function (info) {
        var best = info.list[0].score, played = null;
        info.list.forEach(function (x) { if (A.sameMove(x.move, m)) played = x.score; });
        return { ok: played !== null && played >= best - 60, line: false };
      });
    }

    function onMove(m, noAnim) {
      if (busy || solved) return;
      board.setArrows([]); board.setMarks({});
      busy = true;
      var alive = aliveFn(), myGen = gen;
      pos.make(m);
      board.setPosition(pos, m, noAnim);
      pos.unmake();
      accepts(m).then(function (a) {
        if (!alive() || myGen !== gen) return;
        pos.make(m);
        if (!a.ok) {
          firstTry = false;
          board.flash(C.sqName(m.to), 'bad');
          pos.unmake(); var dg = A.danger(pos, m); pos.make(m);
          bob.say(BC.Talk.line('puzzleWrong', robert()) + (dg ? ' <small class="why">' + esc(dg) + '</small>' : ''), 'worried');
          T(function () { pos.unmake(); board.setPosition(pos, null, true); busy = false; }, 900);
          return;
        }
        if (!a.line) onLine = false;
        pos.unmake(); var why = whyHTML(pos, m); pos.make(m);
        ply++; remaining--;
        board.flash(C.sqName(m.to), 'good');
        if (pos.status().reason === 'checkmate' || remaining <= 0 || pos.status().over) { finish(why); return; }
        bob.say(BC.Talk.line('stepOk', robert()) + why + tr(' Most az ellenfél lép...'), 'happy');
        var reply = onLine && pz.sol[ply] ? pos.moveFromUci(pz.sol[ply]) : null;
        var wait = reply ? Promise.resolve(reply) : (onLine = false, BC.Engine.search(pos, { depth: 4, time: 800 }).then(function (r) { return r && r.move; }));
        wait.then(function (rep) {
          if (!alive() || myGen !== gen) return;
          T(function () {
            if (!alive() || myGen !== gen) return;
            if (!rep) { finish(why); return; }
            pos.make(rep); ply++;
            board.setPosition(pos, rep);
            busy = false;
            bob.say(BC.Talk.line('stepOk', robert()) + why + ' ' + tr('Folytasd! Mi a következő lépés?'), 'think');
          }, 500);
        });
      });
    }

    $('#bHint').onclick = function () {
      if (solved || busy) return;
      hints = Math.min(3, hints + 1);
      var alive = aliveFn(), myGen = gen, fen = pos.fen();
      bestNow().then(function (m) {
        if (!m || !alive() || myGen !== gen || busy || solved || pos.fen() !== fen) return;
        var mate = pz.theme === 'mate1' || pz.theme === 'mate2';
        var h = A.hint(pos, { list: [{ move: m, score: mate ? AI.MATE - 1 : 300 }] }, hints, robert());
        bob.say('💡 ' + esc(h.text), 'wink');
        if (h.square != null) { var mk = {}; mk[C.sqName(h.square)] = 'hint'; board.setMarks(mk); }
        if (h.arrow) board.setArrows([[h.arrow[0], h.arrow[1], 'green']]);
      });
    };
    $('#bSol').onclick = function () {
      if (solved || busy) return;
      var alive = aliveFn(), myGen = gen, fen = pos.fen();
      bestNow().then(function (m) {
        if (!m || !alive() || myGen !== gen || busy || solved || pos.fen() !== fen) return;
        usedSol = true;
        board.setArrows([[m.from, m.to, 'blue']]);
        bob.say(tr('A megoldás: <b>') + esc(A.plain(pos, m)) + tr('</b>. Lépd meg te!') + whyHTML(pos, m), 'wink');
      });
    };
    $('#bRetry').onclick = function () { load(qi, true); };
    $('#bNext').onclick = function () {
      if (!solved && !usedSol && !recorded) S.recordPuzzle(pz, false, false);
      if (qi < queue.length - 1) load(qi + 1);
      else {
        modal('<div class="done-modal">' + BC.Bob.svg(stage(), 'proud') + tr('<h2>Edzés vége!</h2><p>') + (robert() ? tr('Kitartó munka. A taktikai látásod élesedik.') : tr('Ügyes voltál! A bajuszom büszkén kunkorodik.')) + '</p></div>',
          [{ text: tr('Gyakorlás'), cls: 'ghost', onClick: function () { go('#/gyakorlas'); } }, { text: tr('Játék Bob ellen →'), cls: 'gold', onClick: function () { go('#/jatek'); } }]);
      }
    };
    load(0);
    return function () { timers.forEach(clearTimeout); document.body.classList.remove('focus-mode'); };
  });
  // ---------- Játék Bob ellen ----------
  var GAME_KEY = 'bobchess.current.v1', LAST_KEY = 'bobchess.lastgame.v1';
  function compactRes(r) {
    if (!r) return null;
    return { cls: r.cls, loss: Math.round(r.loss * 10) / 10, accuracy: Math.round(r.accuracy * 10) / 10, best: C.moveToUci(r.bestMove), bestSan: r.bestSan, ps: r.playedScore, bs: r.bestScore, tags: r.tags, ex: r.explain || '' };
  }
  function saveCurrent(g) {
    try {
      if (!g || g.over) { localStorage.removeItem(GAME_KEY); return; }
      localStorage.setItem(GAME_KEY, JSON.stringify({ start: g.start, pc: g.playerColor, level: g.level, help: g.liveHelp, undos: g.undos, moves: g.moves.map(function (e) { return { u: e.uci, s: e.san, by: e.by, r: e.cr || null }; }) }));
    } catch (e) { }
  }
  function loadCurrent() {
    try {
      var d = JSON.parse(localStorage.getItem(GAME_KEY) || 'null');
      if (!d) return null;
      var g = newGameObj(d.level, d.pc, d.help);
      g.undos = d.undos || 0;
      for (var i = 0; i < d.moves.length; i++) {
        var m = g.pos.moveFromUci(d.moves[i].u); if (!m) break;
        g.moves.push({ uci: d.moves[i].u, san: d.moves[i].s, by: d.moves[i].by, move: m, cr: d.moves[i].r });
        g.pos.make(m);
      }
      return g;
    } catch (e) { return null; }
  }
  function newGameObj(level, color, help) {
    return { start: C.START_FEN, pos: new C.Position(), moves: [], playerColor: color, level: level, liveHelp: help, over: false, result: null, undos: 0, hints: 0 };
  }
  App.game = null;

  route('jatek', function (arg) {
    if (!App.game) App.game = loadCurrent();
    if (arg === 'uj' || !App.game || App.game.over) return renderSetup();
    return renderGame();
  });

  function renderSetup() {
    var p = P(), st = p.settings;
    var avStage = [0, 0, 1, 2, 3], avMood = ['proud', 'happy', 'wink', 'think', 'proud'];
    var unfinished = App.game && !App.game.over && App.game.moves.length;
    view.innerHTML = tr('<section class="page"><div class="page-head"><h1>Játék Bob ellen</h1><p class="muted">Válaszd ki az ellenfeledet, a színedet, és hogy kérsz-e élő segítséget.</p></div>') +
      (unfinished ? '<div class="card resume"><span>' + tr('Van egy félbehagyott partid ({n} félépés).', { n: App.game.moves.length }) + tr('</span><a class="btn gold" href="#/jatek">Folytatás →</a></div>') : '') +
      tr('<div class="setup card"><h3>Ellenfél</h3><div class="lvl-grid">') +
      AI.LEVELS.map(function (L, i) {
        return '<button class="lvl-card' + (st.botLevel === L.id ? ' on' : '') + '" data-l="' + L.id + '"><div class="lvl-av">' + BC.Bob.svg(avStage[i], avMood[i]) + '</div><b>' + esc(L.name) + '</b><small>' + esc(L.desc) + '</small><em>' + '★'.repeat(L.id) + '<span>' + '★'.repeat(5 - L.id) + '</span> · ' + L.elo + '</em></button>';
      }).join('') + '</div>' +
      tr('<div class="setup-row"><div><h3>Színed</h3><div class="seg" id="seg">') +
      [['w', tr('♔ Világos')], ['r', tr('🎲 Véletlen')], ['b', tr('♚ Sötét')]].map(function (c) { return '<button data-c="' + c[0] + '" class="' + (st.color === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div></div>' +
      tr('<div><h3>Élő segítség</h3><label class="switch"><input type="checkbox" id="help"') + (st.liveHelp ? ' checked' : '') + tr('><span class="sl"></span><span class="sw-text">Lépésértékelés, tippek, visszavonás, „Mi lett volna jobb?”</span></label></div></div>') +
      tr('<button class="btn gold big float-start" id="start">Kezdés →</button></div></section>');
    $$('.lvl-card').forEach(function (b) { b.onclick = function () { $$('.lvl-card').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); st.botLevel = +b.dataset.l; S.save(); }; });
    $$('#seg button').forEach(function (b) { b.onclick = function () { $$('#seg button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); st.color = b.dataset.c; S.save(); }; });
    $('#help').onchange = function () { st.liveHelp = this.checked; S.save(); };
    $('#start').onclick = function () {
      var c = st.color === 'r' ? (Math.random() < 0.5 ? 0 : 1) : st.color === 'b' ? 1 : 0;
      App.game = newGameObj(st.botLevel, c, st.liveHelp);
      saveCurrent(App.game);
      if (location.hash === '#/jatek') render(); else go('#/jatek');
    };
    return null;
  }

  function capturedHTML(pos, color) {
    // a "color" által leütött ellenséges figurák (kezdőkészlethez képest)
    var start = [0, 8, 2, 2, 2, 1, 1], cnt = [0, 0, 0, 0, 0, 0, 0], b = pos.board, them = color ^ 1, matDiff = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      if (!b[sq]) continue;
      if ((b[sq] >> 3) === them) cnt[b[sq] & 7]++;
      matDiff += ((b[sq] >> 3) === color ? 1 : -1) * [0, 1, 3, 3, 5, 9, 0][b[sq] & 7];
    }
    var html = '';
    [5, 4, 3, 2, 1].forEach(function (t) { for (var i = 0; i < Math.max(0, start[t] - cnt[t]); i++) html += '<i style="background-image:' + BC.Pieces.url(them * 8 + t) + '"></i>'; });
    return html + (matDiff > 0 ? '<span class="adv">+' + matDiff + '</span>' : '');
  }

  function renderGame() {
    var gameGen = 0;
    var g = App.game, pos = g.pos, timers = [], busy = false, hintLevel = 0, hintFen = '', paused = false;
    var review = null, reviewing = false; // a játékos utolsó gyenge lépése: a buborékra koppintva megnézhető
    var L = AI.LEVELS[g.level - 1], avStage = [0, 0, 1, 2, 3][g.level - 1];
    function T(fn, ms) { timers.push(setTimeout(fn, ms)); }
    document.body.classList.add('game-mode');
    view.innerHTML = '<section class="arena game">' +
      '<div class="arena-board"><div class="pbar" id="barTop"><div class="pb-av">' + BC.Bob.svg(avStage, 'happy') + '</div><div class="pb-name"><b>' + esc(L.name) + '</b><small id="botState">' + L.elo + '</small></div><div class="pb-cap" id="capBot"></div></div>' +
      '<div class="boardbox"><div id="board"></div></div>' +
      '<div class="pbar" id="barBot"><div class="pb-av you">' + (g.playerColor ? '♚' : '♔') + tr('</div><div class="pb-name"><b>Te</b><small>') + (g.playerColor ? tr('Sötét') : tr('Világos')) + ' · ' + tr('{n}. szint', { n: P().level }) + '</small></div><div class="pb-cap" id="capMe"></div></div></div>' +
      '<aside class="arena-side card"><div id="bob"></div><div id="cls" class="cls-badge"></div>' +
      tr('<div class="side-btns" id="helpBtns"><button id="bHint" class="btn ghost">💡 Tipp</button><button id="bUndo" class="btn ghost">↶ Visszavonás</button></div>') +
      '<div class="movelist" id="moves"></div>' +
      tr('<div class="side-btns small"><button id="bFlip" class="btn ghost">⇅ Forgatás</button><button id="bResign" class="btn ghost red">🏳 Feladás</button><button id="bNew" class="btn ghost">＋ Új parti</button></div></aside></section>');
    var bob = new BobBox($('#bob'), { stage: stage() });
    var board = new BC.Board($('#board'), {
      orientation: g.playerColor, onMove: onPlayerMove,
      onSquareClick: function () { if (!reviewing) return false; closeReview(); return true; },
      movableColor: function () { return (!busy && !paused && !reviewing && !g.over && pos.turn === g.playerColor) ? g.playerColor : -1; }
    });
    board.setPosition(pos, g.moves.length ? g.moves[g.moves.length - 1].move : null, true);
    $('#helpBtns').style.display = g.liveHelp ? '' : 'none';

    function myTurn() { return !g.over && !busy && !paused && !reviewing && pos.turn === g.playerColor; }
    function bars() {
      $('#capBot').innerHTML = capturedHTML(pos, g.playerColor ^ 1);
      $('#capMe').innerHTML = capturedHTML(pos, g.playerColor);
    }
    function renderMoves() {
      var html = '', ms = g.moves, showCls = g.liveHelp || g.over;
      var startBlack = new C.Position(g.start).turn === 1;
      for (var i = 0; i < ms.length; i++) {
        var e = ms[i], ply = i + (startBlack ? 1 : 0);
        if (ply % 2 === 0) html += '<span class="mn">' + (Math.floor(ply / 2) + 1) + '.</span>';
        var c = e.cr && showCls && e.by === 'p' ? A.CLASSES[e.cr.cls] : null;
        html += '<span class="mv' + (e.by === 'p' ? ' me' : '') + (i === ms.length - 1 ? ' cur' : '') + '">' + esc(e.san) + (c ? '<em style="color:' + c.color + '">' + c.sym + '</em>' : '') + '</span>';
      }
      var el = $('#moves');
      el.innerHTML = html || tr('<span class="muted">A lépések itt jelennek meg.</span>');
      el.scrollTop = el.scrollHeight;
    }
    function historyUci() { return g.start === C.START_FEN ? g.moves.map(function (e) { return e.uci; }) : null; }
    function showCls(res) {
      var el = $('#cls');
      if (!res || !g.liveHelp) { el.innerHTML = ''; el.className = 'cls-badge'; return; }
      var c = A.CLASSES[res.cls];
      el.className = 'cls-badge on';
      el.innerHTML = '<span class="cb-ic" style="background:' + c.color + '">' + c.sym + '</span><b style="color:' + c.color + '">' + c.name + (res.cls === 'best' || res.cls === 'great' || res.cls === 'brilliant' ? '!' : '') + '</b>' +
        (res.cls !== 'best' && res.cls !== 'brilliant' && res.cls !== 'great' && res.bestSan ? tr('<small>Legjobb: ') + esc(res.bestSan) + '</small>' : '');
    }

    // ---------- „Mit kellett volna lépni?” – a buborékra koppintva a táblán ----------
    var bubble = $('.bubble', bob.el);
    function lastMove() { return g.moves.length ? g.moves[g.moves.length - 1].move : null; }
    // Bob lépése közben is nyitva maradhat: ilyenkor a táblát csak bezáráskor frissítjük az aktuális állásra
    function setReview(r) {
      if (reviewing) closeReview();
      review = r;
      bubble.classList.toggle('tappable', !!r);
      if (r) { bubble.setAttribute('role', 'button'); bubble.tabIndex = 0; }
      else { bubble.removeAttribute('role'); bubble.removeAttribute('tabindex'); bob.extra.innerHTML = ''; }
    }
    function sayReview() { bob.say(review.text, review.mood, '<div class="tap">👆 ' + tr('Koppints ide: megmutatom a jobb lépést, és azt is, miért jobb!') + '</div>'); }
    function openReview() {
      reviewing = true;
      board.setMarks({});
      board.setPosition(review.pos, review.prev, true);
      board.setArrows([[review.played.from, review.played.to, 'red'], [review.best.from, review.best.to, 'blue']]);
      if (board.el.scrollIntoView) board.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      bob.say(tr('Ezt lépted: <b>{played}</b> (piros nyíl).<br>Ezt kellett volna: <b>{best}</b> (kék nyíl).', { played: esc(A.plain(review.pos, review.played)), best: esc(A.plain(review.pos, review.best)) }) + (function (w) { return w ? ' <small class="why">' + esc(w) + '</small>' : ''; })(A.because(A.describe(review.pos, review.best, review.score)) || tr('A különbség itt csak pár lépés múlva látszik.')), 'think',
        '<div class="tap">↩ ' + tr('Koppints ide, és folytatjuk a partit!') + '</div>');
    }
    function closeReview() {
      reviewing = false;
      board.setArrows([]); board.setMarks({});
      board.setPosition(pos, lastMove(), true);
      sayReview();
    }
    bubble.onclick = function () { if (!review) return; if (reviewing) closeReview(); else openReview(); };
    bubble.onkeydown = function (e) { if (review && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); bubble.onclick(); } };

    function onPlayerMove(m, noAnim) {
      if (!myTurn()) return;
      setReview(null);
      board.setArrows([]); board.setMarks({});
      var snap = pos.clone(), san = pos.san(m);
      var prev = g.moves.length ? g.moves[g.moves.length - 1].move : null;
      pos.make(m);
      board.setPosition(pos, m, noAnim);
      var entry = { uci: C.moveToUci(m), san: san, by: 'p', move: m };
      g.moves.push(entry);
      saveCurrent(g); // azonnal, hogy az elemzés közben bezárt app se veszítse el a lépést
      busy = true; bars(); renderMoves();
      if (g.liveHelp) bob.say(tr('<span class="muted">Hmm, nézzük csak...</span>'), 'think');
      var gen = gameGen, alive = aliveFn();
      BC.Engine.analyze(snap, 3, 1500).then(function (info) {
        if (!alive() || gen !== gameGen || g.over) return;
        var res = A.classify(snap, info, m, prev);
        res.bestSan = A.plain(snap, res.bestMove);
        res.explain = A.explain(snap, res, m);
        var shortWhy = A.explain(snap, res, m, true);
        entry.res = res; entry.cr = compactRes(res);
        saveCurrent(g);
        renderMoves();
        var st = pos.status();
        if (st.over) { finish(st); return; }
        if (g.liveHelp) {
          showCls(res);
          var line = BC.Talk.line(res.cls, robert());
          if (res.isError) {
            // Nem blokkoló visszajelzés: a parti megy tovább, a jobb lépés a buborékra koppintva nézhető meg.
            setReview({ pos: snap, prev: prev, played: m, best: res.bestMove, score: res.bestScore, mood: BC.Talk.MOOD[res.cls], text: line + ' <small class="why">' + esc(shortWhy) + '</small>' });
            sayReview();
            botTurn();
            return;
          }
          if (res.cls === 'inaccuracy') {
            setReview({ pos: snap, prev: prev, played: m, best: res.bestMove, score: res.bestScore, mood: BC.Talk.MOOD[res.cls], text: line + (shortWhy ? ' <small class="why">' + esc(shortWhy) + '</small>' : '') });
            sayReview();
          } else bob.say(line + (res.explain ? ' <small class="why">' + esc(res.explain) + '</small>' : ''), BC.Talk.MOOD[res.cls]);
          if (res.cls === 'brilliant') confetti();
        } else if (m.captured && Math.random() < 0.6) bob.say(BC.Talk.line('playerCapture', robert()), 'worried');
        else if (pos.inCheck(pos.turn) && Math.random() < 0.7) bob.say(BC.Talk.line('playerCheck', robert()), 'shocked');
        botTurn();
      });
    }

    function botTurn() {
      if (g.over) return;
      var st0 = pos.status();
      if (st0.over) { finish(st0); return; } // pl. befejezett állás újratöltés után
      busy = true; board.setInteractive(true);
      $('#botState').innerHTML = tr('<span class="thinking">gondolkodik<i>.</i><i>.</i><i>.</i></span>');
      $('#barTop').classList.add('active');
      var gen = gameGen, alive = aliveFn(), t0 = Date.now(), minWait = g.moves.length < 2 ? 500 : 350;
      BC.Engine.choose(pos, g.level, historyUci()).then(function (r) { T(function () {
        if (!alive() || gen !== gameGen || g.over) return;
        if (!r || !r.move) { finish(pos.status()); return; }
        var m = r.move, san = pos.san(m);
        pos.make(m);
        g.moves.push({ uci: C.moveToUci(m), san: san, by: 'b', move: m });
        if (!reviewing) board.setPosition(pos, m);
        $('#botState').textContent = L.elo; $('#barTop').classList.remove('active');
        bars(); renderMoves(); saveCurrent(g);
        var st = pos.status();
        if (st.over) { finish(st); return; }
        // Élő segítségnél a buborék a játékos lépésének értékelését mutatja: Bob a saját lépését nem kommentálja.
        if (g.liveHelp) { /* marad az értékelés */ }
        else if (pos.inCheck(pos.turn) && Math.random() < 0.6) bob.say(BC.Talk.line('botCheck', robert()), 'wink');
        else if (m.captured && Math.random() < 0.5) bob.say(BC.Talk.line('botCapture', robert()), 'laugh');
        busy = false; hintLevel = 0;
      }, Math.max(0, minWait - (Date.now() - t0))); });
    }

    function rebuild() {
      pos = g.pos = new C.Position(g.start);
      g.moves.forEach(function (e) { pos.make(e.move); });
      board.setPosition(pos, g.moves.length ? g.moves[g.moves.length - 1].move : null, true);
      bars(); renderMoves(); saveCurrent(g);
    }
    // n = 1: csak a játékos utolsó lépése (ha még Bob nem lépett), egyébként Bob lépése + a játékosé
    function undo() {
      if (!g.moves.length) return;
      gameGen++; setReview(null);
      timers.forEach(clearTimeout); timers = [];
      if (g.moves[g.moves.length - 1].by === 'b') g.moves.pop();
      if (g.moves.length && g.moves[g.moves.length - 1].by === 'p') g.moves.pop();
      g.undos++; busy = false; paused = false; hintLevel = 0;
      $('#botState').textContent = L.elo; $('#barTop').classList.remove('active');
      board.setArrows([]); board.setMarks({}); showCls(null);
      rebuild();
      if (pos.turn !== g.playerColor) botTurn();
    }

    // Feladás; ha az állás már eldőlt (pl. épp mattot adtál), a valódi eredmény számít
    function giveUp() { timers.forEach(clearTimeout); var st = pos.status(); if (st.over) finish(st); else finish(null, true); }
    function finish(st, resigned) {
      if (g.over) return;
      setReview(null);
      g.over = true; busy = true; paused = false;
      board.setInteractive(false);
      var outcome;
      if (resigned) { g.result = g.playerColor ? '1-0' : '0-1'; g.reason = 'resign'; outcome = 'loss'; }
      else { g.result = st.result; g.reason = st.reason; outcome = st.result === '1/2-1/2' ? 'draw' : ((st.result === '1-0') === (g.playerColor === 0) ? 'win' : 'loss'); }
      g.outcome = outcome;
      var recs = g.moves.filter(function (e) { return e.by === 'p' && e.cr; }).map(function (e) { return e.cr; });
      var sum = A.summarize(recs);
      var tags = {};
      recs.forEach(function (r) {
        if (['inaccuracy', 'mistake', 'blunder'].indexOf(r.cls) < 0) return;
        (r.tags || []).forEach(function (t) {
          if ((t === 'opening' || t === 'endgame') && r.cls === 'inaccuracy') return;
          tags[t] = (tags[t] || 0) + 1;
        });
      });
      S.recordGame({ date: Date.now(), outcome: outcome, level: g.level, color: g.playerColor, accuracy: sum.accuracy, counts: sum.counts, tags: tags, n: g.moves.length, help: g.liveHelp });
      var last = { start: g.start, pc: g.playerColor, level: g.level, result: g.result, reason: g.reason, outcome: outcome, accuracy: sum.accuracy, counts: sum.counts, tags: tags, help: g.liveHelp,
        moves: g.moves.map(function (e) { return { u: e.uci, s: e.san, by: e.by, r: e.cr || null }; }) };
      App.lastGame = last;
      try { localStorage.setItem(LAST_KEY, JSON.stringify(last)); } catch (e) { }
      saveCurrent(g);
      renderMoves();
      // lépés nélkül feladott partiért nem jár XP
      var xp = !g.moves.some(function (e) { return e.by === 'p'; }) ? 0 : 20 + (outcome === 'win' ? 30 + 15 * g.level : outcome === 'draw' ? 10 + 5 * g.level : 0);
      giveXP(xp, outcome === 'win' ? tr('Győzelem') : outcome === 'draw' ? tr('Döntetlen') : tr('Lejátszott parti'));
      var reasonTxt = { checkmate: tr('Matt'), stalemate: tr('Patt'), fifty: tr('50 lépéses szabály'), material: tr('Kevés anyag'), repetition: tr('Háromszori ismétlés'), resign: tr('Feladás') }[g.reason] || '';
      var title = outcome === 'win' ? tr('Győztél!') : outcome === 'draw' ? tr('Döntetlen') : tr('Vereség');
      var mood = outcome === 'win' ? 'shocked' : outcome === 'draw' ? 'wink' : 'laugh';
      bob.say(BC.Talk.line(outcome === 'win' ? 'win' : outcome === 'draw' ? 'draw' : 'loss', robert()), mood);
      if (outcome === 'win') confetti();
      var aside = $('.arena-side');
      var card = document.createElement('div');
      card.className = 'result-card res-' + outcome;
      card.innerHTML = '<div class="rc-top"><span class="rc-icon">' + (outcome === 'win' ? '🏆' : outcome === 'draw' ? '🤝' : '🛡️') + '</span><div class="rc-title"><h2>' + title + '</h2><small class="muted">' + reasonTxt + ' · ' + g.result + (xp ? ' · +' + xp + ' XP' : '') + '</small></div>' +
        (recs.length ? '<div class="rc-acc">' + Math.round(sum.accuracy) + tr('%<small>pontosság</small></div>') : '') + '</div>' +
        tr('<div class="rc-btns"><a class="btn gold" href="#/elemzes">Parti elemzése →</a><a class="btn ghost" href="#/jatek/uj">Új parti</a></div><div class="support-ask"></div>');
      aside.insertBefore(card, aside.firstChild);
      $('#helpBtns').style.display = 'none';
      BC.Monet.offerReward(card.querySelector('.support-ask'), robert());
      T(function () { if (card.scrollIntoView) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 300);
    }

    $('#bHint').onclick = function () {
      if (reviewing) closeReview();
      if (!myTurn()) return;
      setReview(null);
      var fen = pos.fen();
      if (hintFen !== fen) { hintLevel = 0; hintFen = fen; }
      hintLevel = Math.min(3, hintLevel + 1); g.hints++;
      var hl = hintLevel, gen = gameGen, alive = aliveFn();
      bob.say(tr('<span class="muted">Hadd nézzem...</span>'), 'think');
      BC.Engine.analyze(pos, 3, 1500).then(function (info) {
      if (!alive() || gen !== gameGen || !myTurn()) return;
      var hintLevel = hl;
      var h = A.hint(pos, info, hintLevel, robert());
      bob.say('💡 ' + esc(h.text) + (hintLevel < 3 ? tr(' <small class="muted">(Kattints újra a pontosabb tippért.)</small>') : ''), 'wink');
      board.setMarks(h.square != null ? (function () { var o = {}; o[C.sqName(h.square)] = 'hint'; return o; })() : {});
      board.setArrows(h.arrow ? [[h.arrow[0], h.arrow[1], 'green']] : []);
      });
    };
    $('#bUndo').onclick = function () { if (!g.over && g.moves.some(function (e) { return e.by === 'p'; })) { undo(); bob.say(robert() ? tr('Visszavontuk. Gondold át alaposabban.') : tr('Semmi gond, visszacsináltuk! Mintha meg sem történt volna.'), 'wink'); } };
    $('#bFlip').onclick = function () { board.setOrientation(board.orientation ^ 1); };
    $('#bResign').onclick = function () {
      if (g.over) return;
      modal(tr('<h2>Feladod?</h2><p>') + (robert() ? tr('Egy király sosem adja fel... de egy bölcs uralkodó tudja, mikor kell.') : tr('Biztos? Még a bajuszom is reménykedik!')) + '</p>',
        [{ text: tr('Mégsem'), cls: 'ghost' }, { text: tr('Feladom'), cls: 'red', onClick: giveUp }]);
    };
    $('#bNew').onclick = function () {
      if (g.over || !g.moves.length) { go('#/jatek/uj'); return; }
      modal(tr('<h2>Új partit kezdesz?</h2><p>A mostani parti feladásnak számít.</p>'), [{ text: tr('Mégsem'), cls: 'ghost' }, { text: tr('Új parti'), cls: 'gold', onClick: function () { giveUp(); go('#/jatek/uj'); } }]);
    };

    bars(); renderMoves();
    if (!g.moves.length) bob.say(BC.Talk.line('gameStart', robert()), 'wink');
    else bob.say(robert() ? tr('Folytassuk, ahol abbahagytuk.') : tr('Hol is tartottunk? Ja igen, épp nyerni készültem!'), 'happy');
    if (!g.over && pos.turn !== g.playerColor) botTurn();
    return function () { timers.forEach(clearTimeout); document.body.classList.remove('game-mode'); };
  }
  // ---------- Parti utáni elemzés ----------
  route('elemzes', function () {
    var g = App.lastGame;
    if (!g) { try { g = JSON.parse(localStorage.getItem(LAST_KEY) || 'null'); } catch (e) { g = null; } App.lastGame = g; }
    if (!g) {
      view.innerHTML = '<section class="page"><div class="card empty"><div class="mini-av">' + BC.Bob.svg(stage(), 'think') + tr('</div><h2>Még nincs elemezhető parti</h2><p>Játssz egy partit Bob ellen, és utána együtt átnézzük!</p><a class="btn gold" href="#/jatek">Játék →</a></div></section>');
      return null;
    }
    var timers = [];
    // állások felépítése
    var positions = [], moves = [], p0 = new C.Position(g.start);
    for (var i = 0; i < g.moves.length; i++) {
      positions.push(p0.clone());
      var m = p0.moveFromUci(g.moves[i].u); if (!m) break;
      moves.push(m); p0.make(m);
    }
    positions.push(p0.clone());
    var mine = [];
    g.moves.forEach(function (e, i) { if (e.by === 'p' && e.r) mine.push({ i: i, e: e }); });
    var sum = A.summarize(mine.map(function (x) { return x.e.r; }));
    var title = g.outcome === 'win' ? tr('Győztél!') : g.outcome === 'draw' ? tr('Döntetlen') : tr('Vereség');
    var mood = g.outcome === 'win' ? 'laugh' : g.outcome === 'draw' ? 'wink' : 'think';
    var sub = g.outcome === 'win' ? (robert() ? tr('Méltó győzelem. Sok jó gondolatot láttam.') : tr('Szép játék! Sok jó ötletet láttam.')) : g.outcome === 'draw' ? tr('Kiegyenlített küzdelem volt.') : (robert() ? tr('Most nem sikerült – de nézzük, mit tanulhatunk.') : tr('Most nem jött össze, de nézzük meg, hol fordult a parti!'));
    var L = AI.LEVELS[g.level - 1];

    // főbb pillanatok
    var bad = mine.filter(function (x) { return x.e.r.cls === 'mistake' || x.e.r.cls === 'blunder' || x.e.r.cls === 'inaccuracy'; })
      .sort(function (a, b) { return b.e.r.loss - a.e.r.loss; }).slice(0, 5);
    var goodM = mine.filter(function (x) { return x.e.r.cls === 'brilliant' || x.e.r.cls === 'great'; }).slice(0, 2);
    var moments = bad.concat(goodM).sort(function (a, b) { return a.i - b.i; });
    var baseMoments = moments.slice(), momentFilter = null;

    // gyengeség-összegzés a partiból
    var tagTxt = Object.keys(g.tags || {}).filter(function (k) { return S.WEAK_META[k]; }).sort(function (a, b) { return g.tags[b] - g.tags[a]; });
    var advice = tagTxt.length ? (function () {
      var k = tagTxt[0], meta = S.WEAK_META[k];
      return '<div class="card advice"><div class="mini-av">' + BC.Bob.svg(stage(), 'think') + '</div><div><div class="reco-label">' + esc(bobName()) + tr(' tanácsa</div><p>Ebben a partiban <b>') + g.tags[k] + tr('×</b> fordult elő: <b>') + esc(meta.name.toLowerCase()) + '</b>. ' + esc(meta.tip) + '</p>' +
        '<a class="btn gold" href="#/feladat/tema-' + meta.themes[0] + tr('">Gyakoroljuk: ') + esc(BC.PUZZLE_THEMES[meta.themes[0]].name) + ' →</a> <a class="btn ghost" href="#/lecke/' + meta.lessons[0] + tr('">Lecke</a></div></div>');
    })() : '';

    // értékelés-görbe (a játékos nyerési esélye)
    var pts = mine.map(function (x) { return A.winPct(x.e.r.ps); });
    var spark = '';
    if (pts.length > 1) {
      var w = 300, h = 60;
      var d = pts.map(function (v, k) { return (k / (pts.length - 1) * w).toFixed(1) + ',' + (h - v / 100 * h).toFixed(1); }).join(' ');
      spark = '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><line x1="0" y1="' + h / 2 + '" x2="' + w + '" y2="' + h / 2 + '" class="mid"/><polyline points="0,' + h + ' ' + d + ' ' + w + ',' + h + '" class="area"/><polyline points="' + d + '" class="ln"/></svg>';
    }

    view.innerHTML = tr('<div class="crumb"><a href="#/jatek/uj">← Új parti</a></div><section class="page analysis">') +
      '<div class="an-head card res-' + g.outcome + '"><div class="mini-av big">' + BC.Bob.svg(stage(), mood) + '</div><div class="an-title"><span class="trophy">' + (g.outcome === 'win' ? '🏆' : g.outcome === 'draw' ? '🤝' : '🛡️') + '</span><div><h1>' + title + '</h1><p>' + sub + '</p><small class="muted">' + tr('{name} ellen · {color}', { name: esc(L.name), color: g.pc ? tr('sötéttel') : tr('világossal') }) + ' · ' + g.result + '</small></div></div></div>' +
      tr('<div class="an-stats card"><div class="acc"><small>Pontosság</small><b>') + Math.round(sum.accuracy) + '%</b></div><div class="cls-counts">' +
      A.ORDER.map(function (k) { var c = A.CLASSES[k]; return '<div class="cc' + (sum.counts[k] ? ' clickable' : '') + '" data-k="' + k + '"' + (sum.counts[k] ? ' role="button" tabindex="0"' : '') + '><span class="cb-ic" style="background:' + c.color + '">' + c.sym + '</span><b>' + sum.counts[k] + '</b><small>' + c.name + '</small></div>'; }).join('') + '</div>' + (spark ? tr('<div class="spark-wrap"><small>A te esélyeid a parti során</small>') + spark + '</div>' : '') + '</div>' +
      advice +
      tr('<div class="tabs"><button class="on" data-t="mom">Főbb pillanatok</button><button data-t="full">Teljes parti</button></div>') +
      '<div id="tabBody"></div></section>';

    var tabBody = $('#tabBody'), curBoard = null, kill = [];
    $$('.cc.clickable').forEach(function (c) {
      function open() { momentFilter = c.dataset.k; $$('.tabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.t === 'mom'); }); show('mom'); tabBody.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      c.onclick = open; c.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    });
    $$('.tabs button').forEach(function (b) { b.onclick = function () { $$('.tabs button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); show(b.dataset.t); }; });

    function show(t) {
      timers.forEach(clearTimeout); timers = [];
      kill.forEach(function (f) { f(); }); kill = [];
      if (t === 'mom') showMoments(); else showFull();
    }

    function showMoments() {
      moments = momentFilter ? mine.filter(function (x) { return x.e.r.cls === momentFilter; }).sort(function (a, b) { return a.i - b.i; }) : baseMoments;
      if (!moments.length) {
        tabBody.innerHTML = tr('<div class="card empty"><h3>Nem volt komoly hiba!</h3><p>') + (robert() ? tr('Fegyelmezett játék. Ritka az ilyen.') : tr('Ilyen tiszta partit ritkán látok. Leesett a bögrém!')) + '</p></div>';
        return;
      }
      var k = 0;
      tabBody.innerHTML = tr('<div class="moment card"><div class="mo-board"><div class="boardbox small"><div id="moBoard"></div></div></div><div class="mo-side"><div class="mo-nav"><button class="btn ghost small" id="moPrev">‹</button><span id="moCount"></span><button class="btn ghost small" id="moNext">›</button></div><h3 id="moTitle"></h3><p id="moText"></p><div id="moBob"></div><div class="side-btns"><button class="btn gold" id="moTry">Megpróbálom</button><button class="btn ghost" id="moShow">Mutasd a legjobb lépést</button><button class="btn ghost" id="moWhy">Miért rossz?</button></div></div></div>');
      if (momentFilter) {
        var fc = A.CLASSES[momentFilter];
        tabBody.insertAdjacentHTML('afterbegin', '<div class="mo-filter"><span class="cb-ic" style="background:' + fc.color + '">' + fc.sym + '</span><b>' + esc(fc.name) + '</b> (' + moments.length + ') <button class="btn ghost small" id="moAll">' + tr('Összes főbb pillanat') + '</button></div>');
        $('#moAll').onclick = function () { momentFilter = null; show('mom'); };
      }
      var mb = new BobBox($('#moBob'), { small: true });
      var trying = false, tryPos = null, cache = null;
      var board = new BC.Board($('#moBoard'), { onMove: onTry, movableColor: function () { return trying ? g.pc : -1; } });
      function load(n) {
        k = (n + moments.length) % moments.length; trying = false; whyRun++;
        var mo = moments[k], r = mo.e.r, c = A.CLASSES[r.cls];
        tryPos = positions[mo.i].clone(); cache = null;
        board.setOrientation(g.pc);
        board.setPosition(tryPos, mo.i > 0 ? moves[mo.i - 1] : null, true);
        board.setArrows([]); board.setMarks({});
        var num = Math.floor((mo.i + (new C.Position(g.start).turn ? 1 : 0)) / 2) + 1;
        $('#moCount').textContent = (k + 1) + ' / ' + moments.length;
        var positive = r.cls === 'brilliant' || r.cls === 'great';
        $('#moTitle').innerHTML = '<span class="cb-ic" style="background:' + c.color + '">' + c.sym + '</span> ' + (positive ? tr('Szép pillanat!') : r.cls === 'blunder' ? tr('Itt kezdődött a baj') : tr('Jobb lehetőség volt'));
        $('#moText').innerHTML = tr('A <b>{n}. lépésnél</b> ezt léptél: <b>{san}</b>', { n: num, san: esc(mo.e.s) }) + ' – <span style="color:' + c.color + '">' + c.name + '</span>.' + (r.ex ? '<br><span class="explain">' + esc(r.ex) + '</span>' : '') + (positive ? '' : tr('<br>Mit lépnél most?'));
        mb.say(positive ? BC.Talk.line(r.cls, robert()) : (robert() ? tr('Keresd a legjobb folytatást ebben az állásban.') : tr('Próbáld meg megtalálni a jobb lépést!')), positive ? 'laugh' : 'think');
        $('#moTry').style.display = positive ? 'none' : '';
        $('#moWhy').style.display = positive ? 'none' : '';
      }
      function onTry(m, noAnim) {
        if (!trying) return;
        var mo = moments[k], tp = tryPos, alive = aliveFn();
        trying = false;
        var san = tryPos.san(m);
        var p0 = tryPos.clone();
        tryPos.make(m); board.setPosition(tryPos, m, noAnim); tryPos.unmake();
        (cache ? Promise.resolve(cache) : BC.Engine.analyze(p0, 3, 1500)).then(function (info) {
        if (!alive() || tryPos !== tp) return; // közben másik állásra váltott
        cache = info; trying = true;
        var best = cache.list[0].score, played = null;
        cache.list.forEach(function (x) { if (A.sameMove(x.move, m)) played = x.score; });
        var loss = A.winPct(best) - A.winPct(played == null ? best : played);
        tryPos.make(m);
        if (loss <= 6 && C.moveToUci(m) !== mo.e.u) {
          trying = false; board.flash(C.sqName(m.to), 'good');
          mb.say(tr('Megtaláltad: <b>') + esc(san) + '</b>! ' + BC.Talk.line('puzzleSolved', robert()), 'laugh');
          var key = 'an:' + g.moves.map(function (x) { return x.u; }).join('') + ':' + mo.i;
          if (!App.anDone) App.anDone = {};
          if (!App.anDone[key]) { App.anDone[key] = 1; giveXP(8, tr('Kritikus állás')); }
        } else {
          board.flash(C.sqName(m.to), 'bad');
          mb.say(C.moveToUci(m) === mo.e.u ? tr('Ezt léptél a partiban is – keress jobbat!') : BC.Talk.line('puzzleWrong', robert()), 'worried');
          timers.push(setTimeout(function () { if (tryPos !== tp) return; tp.unmake(); board.setPosition(tp, null, true); }, 900));
        }
        });
      }
      $('#moPrev').onclick = function () { load(k - 1); };
      $('#moNext').onclick = function () { load(k + 1); };
      $('#moTry').onclick = function () { whyRun++; tryPos = positions[moments[k].i].clone(); board.setPosition(tryPos, null, true); board.setArrows([]); trying = true; mb.say(tr('Rajta! Lépj a táblán.'), 'happy'); };
      // „Miért rossz?”: Bob a táblán végigjátssza a következményt (a saját motorral, 4 fél lépés)
      var whyRun = 0;
      $('#moWhy').onclick = function () {
        var mo = moments[k], kk = k, run = ++whyRun, alive = aliveFn();
        var start = positions[mo.i], pos = start.clone();
        var played = pos.moveFromUci(mo.e.u);
        if (!played) return;
        trying = false; tryPos = start.clone(); board.setArrows([]); board.setMarks({});
        var before = AI.materialEval(start);
        board.setPosition(start, null, true);
        mb.say(tr('Nézd meg, mi történik ezután...'), 'think');
        function ok() { return alive() && run === whyRun && kk === k; }
        function step(n) {
          if (!ok()) return;
          if (n === 0) {
            pos.make(played); board.setPosition(pos, played);
            timers.push(setTimeout(function () { step(1); }, 900));
            return;
          }
          if (n > 3 || pos.status().over) { finish(); return; }
          BC.Engine.search(pos, { depth: 4, time: 500 }).then(function (r) {
            if (!ok()) return;
            if (!r || !r.move) { finish(); return; }
            var san = A.plain(pos, r.move); pos.make(r.move); board.setPosition(pos, r.move);
            mb.say(tr('Ekkor jön: <b>{san}</b>', { san: esc(san) }), 'worried');
            timers.push(setTimeout(function () { step(n + 1); }, 1100));
          });
        }
        function finish() {
          var st = pos.status();
          var diff = (pos.turn === start.turn ? 1 : -1) * AI.materialEval(pos) - before;
          var msg = st.reason === 'checkmate' ? tr('Ez matthoz vezet! Ezt a lépést kerüld.')
            : diff <= -250 ? tr('Nézd: pár lépés múlva figurát veszítesz (kb. {n} pontot). Ezért volt rossz.', { n: Math.round(-diff / 100) })
            : tr('Az állás romlik: az ellenfél szépen kihasználja a lépésedet. Próbáld a jobb lépést!');
          mb.say(msg, 'wink');
          timers.push(setTimeout(function () { if (ok()) { var bm = start.moveFromUci(mo.e.r.best); board.setPosition(start, null, true); if (bm) board.setArrows([[bm.from, bm.to, 'blue']]); } }, 2600));
        }
        step(0);
      };
      $('#moShow').onclick = function () {
        var mo = moments[k], pz = positions[mo.i];
        var bm = pz.moveFromUci(mo.e.r.best);
        trying = false; whyRun++;
        tryPos = pz.clone(); board.setPosition(tryPos, null, true);
        if (bm) { board.setArrows([[bm.from, bm.to, 'blue']]); mb.say(tr('A legjobb lépés: <b>') + esc(mo.e.r.bestSan || A.plain(pz, bm)) + '</b>. ' + (robert() ? tr('Gondold végig, mit fenyeget.') : tr('Látod, mit csinál?')), 'wink'); }
      };
      load(0);
    }

    function showFull() {
      var idx = positions.length - 1;
      tabBody.innerHTML = '<div class="full card"><div class="mo-board"><div class="boardbox"><div id="fBoard"></div></div><div class="nav-btns"><button class="btn ghost" data-n="first">⏮</button><button class="btn ghost" data-n="prev">◀</button><button class="btn ghost" data-n="next">▶</button><button class="btn ghost" data-n="last">⏭</button></div></div>' +
        '<div class="mo-side"><div id="fInfo" class="f-info"></div><div class="movelist tall" id="fMoves"></div></div></div>';
      var board = new BC.Board($('#fBoard'), { movableColor: function () { return -1; } });
      board.setOrientation(g.pc);
      var startBlack = new C.Position(g.start).turn === 1;
      function list() {
        var html = '';
        g.moves.forEach(function (e, i) {
          var ply = i + (startBlack ? 1 : 0);
          if (ply % 2 === 0) html += '<span class="mn">' + (Math.floor(ply / 2) + 1) + '.</span>';
          var c = e.by === 'p' && e.r ? A.CLASSES[e.r.cls] : null;
          html += '<span class="mv' + (e.by === 'p' ? ' me' : '') + (i === idx - 1 ? ' cur' : '') + '" data-i="' + (i + 1) + '">' + esc(e.s) + (c ? '<em style="color:' + c.color + '">' + c.sym + '</em>' : '') + '</span>';
        });
        $('#fMoves').innerHTML = html;
        $$('#fMoves .mv').forEach(function (s) { s.onclick = function () { set(+s.dataset.i); }; });
        var cur = $('#fMoves .cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
      }
      function set(n) {
        idx = Math.max(0, Math.min(positions.length - 1, n));
        board.setPosition(positions[idx], idx > 0 ? moves[idx - 1] : null, true);
        var e = idx > 0 ? g.moves[idx - 1] : null, arrows = [];
        var info = '';
        if (e && e.by === 'p' && e.r) {
          var c = A.CLASSES[e.r.cls];
          info = '<span class="cb-ic" style="background:' + c.color + '">' + c.sym + '</span><b>' + esc(e.s) + '</b> – <span style="color:' + c.color + '">' + c.name + '</span>';
          if (['best', 'brilliant', 'great'].indexOf(e.r.cls) < 0 && e.r.best) {
            var bm = positions[idx - 1].moveFromUci(e.r.best);
            if (bm) arrows.push([bm.from, bm.to, 'blue']);
          }
          if (e.r.ex) info += '<br><small class="explain">' + esc(e.r.ex) + (arrows.length ? tr(' (kék nyíl)') : '') + '</small>';
          else if (arrows.length) info += tr('<br><small>Jobb lett volna: <b>') + esc(e.r.bestSan || '') + tr('</b> (kék nyíl)</small>');
        } else if (e) info = '<b>' + esc(e.s) + tr('</b> <small class="muted">– Bob lépése</small>');
        else info = tr('<small class="muted">Kezdőállás</small>');
        board.setArrows(arrows);
        $('#fInfo').innerHTML = info;
        list();
      }
      $$('.nav-btns button', tabBody).forEach(function (b) {
        b.onclick = function () { var n = b.dataset.n; set(n === 'first' ? 0 : n === 'prev' ? idx - 1 : n === 'next' ? idx + 1 : positions.length - 1); };
      });
      function key(e) { if (e.key === 'ArrowLeft') set(idx - 1); else if (e.key === 'ArrowRight') set(idx + 1); }
      document.addEventListener('keydown', key);
      kill.push(function () { document.removeEventListener('keydown', key); });
      set(idx);
    }

    show('mom');
    return function () { timers.forEach(clearTimeout); kill.forEach(function (f) { f(); }); };
  });
  // ---------- Fejlődésem ----------
  route('fejlodes', function () {
    var p = P(), st = stage(), S0 = BC.Bob.STAGES[st], need = S.xpNeed(p.level), ws = S.weaknesses();
    var games = p.games.slice(-15), accs = games.filter(function (x) { return A.ORDER.some(function (k) { return x.counts && x.counts[k]; }); }).map(function (x) { return x.accuracy || 0; });
    var avgAcc = accs.length ? Math.round(accs.slice(-10).reduce(function (a, b) { return a + b; }, 0) / Math.min(10, accs.length)) : null;
    var spark = '';
    if (accs.length > 1) {
      var w = 300, h = 70;
      var d = accs.map(function (v, k) { return (k / (accs.length - 1) * w).toFixed(1) + ',' + (h - v / 100 * h).toFixed(1); }).join(' ');
      spark = '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline points="0,' + h + ' ' + d + ' ' + w + ',' + h + '" class="area"/><polyline points="' + d + '" class="ln"/></svg>';
    }
    var strengths = Object.keys(p.themeStats).filter(function (k) { var t = p.themeStats[k]; return t.ok >= 3 && t.ok / (t.ok + t.fail) >= 0.7; });
    var html = '<section class="page profile">' +
      '<div class="pf-head card"><div class="pf-av">' + BC.Bob.svg(st, 'proud') + tr('</div><div class="pf-info"><small class="muted">A tanítómestered</small><h1>') + esc(S0.name) + ' <span class="rank">' + esc(S0.title) + '</span></h1><p>' + esc(S0.desc) + '</p>' +
      tr('<div class="lc-top"><b>Szint ') + p.level + '</b><span>' + p.xp + ' / ' + need + tr(' XP · összesen ') + p.totalXp + ' XP</span></div><div class="xpbar big"><i style="width:' + Math.round(p.xp / need * 100) + '%"></i></div></div></div>' +
      tr('<h2 class="group-title">Bob → King Robert</h2><div class="evo-path">') +
      BC.Bob.STAGES.map(function (s) {
        var un = p.level >= s.minLevel;
        return '<div class="evo-step card' + (un ? '' : ' locked') + (s.id === st ? ' cur' : '') + '"><div class="es-av">' + BC.Bob.svg(s.id, un ? 'happy' : 'think') + '</div><b>' + esc(s.name) + '</b><small>' + esc(s.title) + ' · ' + tr('{n}. szinttől', { n: s.minLevel }) + '</small>' + (un ? '' : '<span class="lock">🔒</span>') + '</div>';
      }).join('') + '</div>' +
      '<div class="stat-grid">' +
      tr('<div class="stat card"><small>Partik</small><b>') + p.stats.games + '</b><em>' + p.stats.wins + tr(' gy · ') + p.stats.draws + tr(' d · ') + p.stats.losses + tr(' v</em></div>') +
      tr('<div class="stat card"><small>Feladatok</small><b>') + p.stats.puzzles + '</b><em>' + tr('megoldva') + '</em></div>' +
      tr('<div class="stat card"><small>Leckék</small><b>') + p.stats.lessons + ' / ' + BC.LESSONS.length + tr('</b><em>teljesítve</em></div>') +
      tr('<div class="stat card"><small>Átlagos pontosság</small><b>') + (avgAcc == null ? '–' : avgAcc + '%') + tr('</b><em>utolsó 10 parti</em></div>') +
      '</div>' +
      (spark ? tr('<div class="card trend"><h3>Pontosság alakulása</h3>') + spark + '</div>' : '') +
      tr('<div class="two-col"><div class="card"><h3>Visszatérő gyengeségek</h3>') +
      (ws.length ? ws.map(function (w) {
        var pct = Math.min(100, Math.round(w.score / 4 * 100));
        return '<div class="weak"><div class="wk-top"><b>' + esc(w.meta.name) + '</b><span class="sev">' + (w.score >= 3 ? tr('gyakori') : w.score >= 1.5 ? tr('visszatérő') : tr('alkalmi')) + '</span></div><div class="wbar"><i style="width:' + pct + '%"></i></div><p>' + esc(w.meta.desc) + ' <em>' + esc(w.meta.tip) + '</em></p>' +
          '<div class="wk-btns"><a class="btn small gold" href="#/feladat/tema-' + w.meta.themes[0] + tr('">Gyakorold</a><a class="btn small ghost" href="#/lecke/') + w.meta.lessons[0] + tr('">Lecke</a></div></div>');
      }).join('') : '<p class="muted">' + (p.stats.games || p.stats.puzzles ? tr('Jelenleg nincs visszatérő gyengeséged. Szép munka!') : tr('Játssz partikat és oldj meg feladatokat – Bob figyeli a játékodat, és itt jelzi, min érdemes dolgozni.')) + '</p>') +
      tr('</div><div class="card"><h3>Erősségek</h3>') +
      (strengths.length ? strengths.map(function (k) { var t = p.themeStats[k]; return '<div class="strong"><span>' + BC.PUZZLE_THEMES[k].icon + '</span><b>' + esc(BC.PUZZLE_THEMES[k].name) + '</b><em>' + Math.round(t.ok / (t.ok + t.fail) * 100) + tr('% elsőre</em></div>'); }).join('') : tr('<p class="muted">Oldj meg több feladatot, és itt megjelennek azok a témák, amelyekben már erős vagy.</p>')) +
      tr('<h3 class="mt">Utolsó partik</h3>') +
      (games.length ? '<div class="game-list">' + games.slice(-6).reverse().map(function (x) {
        return '<div class="gl res-' + x.outcome + '"><span>' + (x.outcome === 'win' ? tr('Győzelem') : x.outcome === 'draw' ? tr('Döntetlen') : tr('Vereség')) + '</span><small>' + esc(AI.LEVELS[x.level - 1].name) + '</small><b>' + Math.round(x.accuracy || 0) + '%</b></div>';
      }).join('') + '</div>' : tr('<p class="muted">Még nincs lejátszott parti.</p>')) +
      '</div></div>' +
      (BC.Monet.supportAvailable() ? tr('<div class="card links-card"><a class="btn ghost" href="#/beallitasok">⚙ Beállítások, offline és mentés</a><a class="btn ghost" href="#/tamogatas">♥ Támogasd a fejlesztést</a></div>')
        : '<div class="card links-card"><a class="btn ghost" href="#/beallitasok">⚙ ' + tr('Beállítások és mentés') + '</a></div>') +
      '</section>';
    view.innerHTML = html;
  });

  // ---------- Támogasd a fejlesztést ----------
  route('tamogatas', function () {
    if (!BC.Monet.supportAvailable()) { go('#/'); return; }
    var cfg = BC.CONFIG.support, M = BC.Monet, q = App.query(), sel = 3;
    var ent = M.entitlement(), active = M.isSupporter();
    if (ent && ent.tier) sel = ent.tier;
    function render2() {
      ent = M.entitlement(); active = M.isSupporter();
      var test = cfg.mode === 'test', stripeReady = cfg.mode === 'stripe' && cfg.paymentLinks[sel];
      var online = M.online();
      var html = tr('<section class="page support"><div class="page-head"><h1>Támogasd a fejlesztést</h1></div>') +
        '<div class="card sp-hero"><div class="mini-av big">' + BC.Bob.svg(stage(), 'proud') + '</div><div><p class="lead">' +
        (robert() ? tr('A királyság mindenkié. Minden lecke, feladat, parti és elemzés ingyenes – és az is marad.') : tr('Minden lecke, feladat, parti és elemzés ingyenes – és az is marad! Bajuszbecsületszó.')) +
        tr('</p><p>Ha szeretnéd, havi támogatással <b>reklámmentessé</b> teheted a Bob Chesst, és segíted a fejlesztést. Ennyi – nincs extra tartalom, erősebb motor vagy gyorsabb fejlődés: a támogatás nem ad előnyt a játékban.</p></div></div>');
      if (active) {
        html += tr('<div class="card sp-status ok"><b>✓ Aktív támogató') + (ent.mode === 'test' ? tr(' – TESZT (szimulált, nem valódi fizetés)') : '') + '</b><p>' + ent.tier + tr(' USD / hó · reklámmentes · érvényes eddig: ') + new Date(ent.until).toLocaleDateString(BC.I18N.locale()) + (ent.mode === 'stripe' ? tr(' (internet nélkül is)') : '') + '</p>' +
          (ent.mode === 'test' ? tr('<button class="btn small ghost red" id="spCancelTest">Teszt-támogatás kikapcsolása</button>') : (cfg.portalUrl ? '<a class="btn small ghost" target="_blank" rel="noopener" href="' + esc(cfg.portalUrl) + tr('">Előfizetés kezelése / lemondás (Stripe) ↗</a>') : '')) + '</div>';
      }
      if (test) html += tr('<div class="card test-note"><b>TESZTMÓD</b> – a fizetési szolgáltató még nincs beállítva. Az alábbi gomb <b>nem valódi fizetés</b>: csak szimulált támogatói állapotot kapcsol be, hogy kipróbálható legyen a reklámmentesség. Ez nem valódi támogatás, és bevételt sem termel.</div>');
      else if (cfg.mode === 'stripe' && !stripeReady) html += tr('<div class="card test-note">A fizetés még nincs teljesen beállítva ehhez az összeghez.</div>');
      html += tr('<h2 class="group-title">Válassz havi összeget</h2><div class="tier-grid">') +
        M.TIERS.map(function (t) {
          return '<button class="tier card' + (t === sel ? ' on' : '') + '" data-t="' + t + '"><b>' + t + tr(' USD</b><span>/ hó</span><small>Reklámmentesség<br>+ a fejlesztés támogatása</small></button>');
        }).join('') + '</div>' +
        tr('<p class="muted center">Mindhárom összeg pontosan ugyanazt adja. A különbség csak annyi, mennyivel szeretnéd támogatni a fejlesztést.</p>') +
        tr('<div class="card sp-summary"><div><small class="muted">Kiválasztva</small><b class="sp-amount">') + sel + tr(' USD / hó</b>') +
        tr('<p>Havonta automatikusan megújuló előfizetés. Bármikor lemondható; lemondás után a reklámmentesség a már kifizetett időszak végéig megmarad.</p>') +
        tr('<p class="muted"><b>Lemondás módja:</b> ') + (test ? tr('tesztmódban a „Teszt-támogatás kikapcsolása” gombbal.') : tr('a Stripe ügyfélportálon, a fizetéskor megadott e-mail címeddel bejelentkezve') + (cfg.portalUrl ? tr(' (link az „Előfizetés kezelése” gombon).') : '.')) + '</p></div>' +
        '<div class="sp-action">' +
        (test ? tr('<button class="btn gold big" id="spTest">Teszt-támogatás bekapcsolása (szimulált)</button>')
          : '<button class="btn gold big" id="spPay"' + (!online || !stripeReady ? ' disabled' : '') + tr('>Tovább a fizetéshez (Stripe) →</button>') + (!online ? tr('<small class="muted">A fizetéshez internet kell. A játék, a leckék és az elemzés internet nélkül is működnek.</small>') : '')) +
        '</div></div>' +
        tr('<div class="card"><h3>Gyakori kérdések</h3><p><b>Mi van, ha nem támogatok?</b> Minden oktatási és játékfunkció ugyanúgy elérhető. Online állapotban egy visszafogott reklámsáv jelenhet meg a képernyő alján, a meccsek után pedig Bob önkéntesen megkérdezheti, megnézel-e egy rövid reklámot (ez a Beállításokban kikapcsolható).</p>') +
        tr('<p><b>Kell regisztráció?</b> Játékhoz nem. Fizetésnél a szolgáltató kéri az e-mail címedet a számlázáshoz és a lemondáshoz.</p>') +
        tr('<p><b>Mi történik internet nélkül?</b> A korábban ellenőrzött támogatói állapot érvényes marad, az alkalmazás teljesen használható.</p></div></section>');
      view.innerHTML = html;
      $$('.tier').forEach(function (b) { b.onclick = function () { sel = +b.dataset.t; render2(); }; });
      var bt = $('#spTest'); if (bt) bt.onclick = function () { M.activateTestSupport(sel); toast(tr('Teszt-támogatás bekapcsolva (szimulált).'), 'xp'); render2(); };
      var bc = $('#spCancelTest'); if (bc) bc.onclick = function () { M.cancelTestSupport(); toast(tr('Teszt-támogatás kikapcsolva.')); render2(); };
      var bp = $('#spPay'); if (bp) bp.onclick = function () { var u = M.checkoutUrl(sel); if (u) location.href = u; };
    }
    if (q.session_id) {
      view.innerHTML = tr('<section class="page"><div class="card empty"><h2>Támogatás ellenőrzése…</h2></div></section>');
      M.verify({ session_id: q.session_id }).then(function (ok) {
        toast(ok ? tr('Köszönöm a támogatást! A reklámok eltűntek.') : tr('A fizetést még nem sikerült ellenőrizni. Próbáld újra később.'), ok ? 'level' : '');
        history.replaceState(null, '', '#/tamogatas'); render2();
      });
      return null;
    }
    render2();
    return null;
  });
  // ---------- Beállítások, offline állapot, mentés ----------
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function saveKeys() {
    var out = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('bobchess.') === 0 && !/support|install|offlineReady/.test(k)) out.push(k); }
    return out;
  }
  function exportData() {
    var data = {};
    saveKeys().forEach(function (k) { data[k] = localStorage.getItem(k); });
    var blob = new Blob([JSON.stringify({ app: 'bob-chess', v: 1, exported: new Date().toISOString(), data: data }, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bob-chess-mentes-' + new Date().toISOString().slice(0, 10) + '.json';
    a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var d;
      try { d = JSON.parse(reader.result); } catch (e) { d = null; }
      if (!d || d.app !== 'bob-chess' || !d.data || !d.data['bobchess.profile.v1']) { toast(tr('Ez nem érvényes Bob Chess mentésfájl.')); return; }
      try { JSON.parse(d.data['bobchess.profile.v1']); } catch (e) { toast(tr('A mentésfájl sérült.')); return; }
      modal(tr('<h2>Visszaállítod a mentést?</h2><p>A jelenlegi haladás helyére a ') + esc((d.exported || '').slice(0, 10)) + tr(' dátumú mentés kerül.</p>'),
        [{ text: tr('Mégsem'), cls: 'ghost' }, { text: tr('Visszaállítás'), cls: 'gold', onClick: function () {
          saveKeys().forEach(lsDel);
          Object.keys(d.data).forEach(function (k) { if (k.indexOf('bobchess.') === 0) localStorage.setItem(k, d.data[k]); });
          location.hash = '#/'; location.reload();
        } }]);
    };
    reader.readAsText(file);
  }
  route('beallitasok', function () {
    var p = P(), W = BC.PWA, M = BC.Monet, cfg = BC.CONFIG;
    function draw() {
      var st = W.state;
      var offTxt = st === 'ready' ? tr('<span class="ok-txt">✓ Készen áll az offline használatra.</span> Internet nélkül is indul, és minden lecke, feladat, játék és elemzés működik.')
        : st === 'installing' ? tr('Az offline fájlok letöltése folyamatban…')
        : st === 'file' ? tr('Közvetlenül fájlból megnyitva minden működik, de a telepítéshez és a megbízható offline gyorsítótárhoz webszerverről (https) kell megnyitni.')
        : tr('Ez a böngésző nem támogatja az offline gyorsítótárat.');
      var html = tr('<section class="page settings"><div class="page-head"><h1>Beállítások</h1></div>') +
        tr('<div class="card"><h3>Offline használat és telepítés</h3><p>') + offTxt + '</p>' +
        tr('<ul class="facts"><li>Internetkapcsolat: <b>') + (M.online() ? tr('van') : tr('nincs (offline mód)')) + '</b></li>' +
        tr('<li>Sakkmotor: <b>') + (BC.Engine.mode() === 'worker' ? tr('háttérszálon (nem akasztja meg a felületet)') : tr('fő szálon')) + tr('</b>, teljesen a készülékeden fut</li>') +
        tr('<li>Tartós helyi tárolás: <b>') + (W.persisted === true ? tr('engedélyezve') : W.persisted === false ? tr('a böngésző döntése szerint') : tr('ismeretlen')) + '</b></li></ul>' +
        (W.installEvent ? tr('<button class="btn gold" id="sInstall">📲 Telepítés erre az eszközre</button>') : '') + '</div>' +
        tr('<div class="card"><h3>Játék</h3>') +
        '<label class="switch"><input type="checkbox" id="sHelp"' + (p.settings.liveHelp ? ' checked' : '') + tr('><span class="sl"></span><span class="sw-text">Élő segítség alapértelmezésként (lépésértékelés, tippek, visszavonás)</span></label></div>') +
        tr('<div class="card"><h3>Mentés</h3><p class="muted">A haladás ezen az eszközön tárolódik, regisztráció nélkül. Mentsd fájlba, és állítsd vissza másik eszközön vagy újratelepítés után.</p>') +
        tr('<div class="side-btns"><button class="btn ghost" id="sExport">⬇ Mentés exportálása</button><label class="btn ghost" for="sImport">⬆ Mentés visszaállítása</label><input type="file" id="sImport" accept="application/json,.json" hidden></div></div>') +
        (cfg.ads.mode === 'off' && !M.supportAvailable() ? '' : tr('<div class="card"><h3>Reklám és támogatás</h3>') +
        (cfg.ads.mode === 'test' ? tr('<p class="test-inline">TESZTMÓD: a reklámok demók – nem valódi hirdetések, nem termelnek bevételt.</p>') : '') +
        '<label class="switch"><input type="checkbox" id="sReward"' + (p.settings.rewardAsk !== false ? ' checked' : '') + tr('><span class="sl"></span><span class="sw-text">Bob a meccsek után megkérdezheti, megnézel-e egy önkéntes támogató reklámot</span></label>') +
        (!M.supportAvailable() ? '</div>' : '<p>' + (M.isSupporter() ? tr('✓ Támogató vagy') + (M.isTestSupport() ? tr(' (teszt, szimulált)') : '') + tr(' – nincs reklám.') : tr('Reklámmentességért és a fejlesztés támogatásáért:')) + tr(' <a class="lnk" href="#/tamogatas">Támogasd a fejlesztést ♥</a></p></div>'))) +
        '<div class="card"><a class="btn ghost" id="sPrivacy" href="https://kozmagabor001-tech.github.io/bob-chess-privacy/privacy.html" target="_blank" rel="noopener">' + tr('Adatvédelmi nyilatkozat') + ' ↗</a>' + (M.privacyOptionsRequired() ? ' <button class="btn ghost" id="sConsent">' + tr('Hirdetési hozzájárulás módosítása') + '</button>' : '') + '</div>' +
        tr('<div class="card danger"><h3>Haladás törlése</h3><p class="muted">Minden szint, XP, statisztika és lecke-előrehaladás elvész ezen az eszközön.</p><button class="btn ghost red" id="sReset">Haladás törlése</button></div></section>');
      view.innerHTML = html;
      $('.settings .page-head').insertAdjacentHTML('afterend', '<div class="card"><h3>' + tr('Nyelv') + ' · Language · Sprache</h3><div class="lang-row">' + langButtons() + '</div><p class="muted">' + tr('Nyelvváltáskor az alkalmazás újratöltődik – a haladásod megmarad.') + '</p></div>');
      bindLang(view);
      $('#sHelp').onchange = function () { p.settings.liveHelp = this.checked; S.save(); };
      var rw = $('#sReward'); if (rw) rw.onchange = function () { p.settings.rewardAsk = this.checked; S.save(); toast(this.checked ? tr('Bob kérése bekapcsolva.') : tr('Bob nem kér többé reklámnézést.')); };
      $('#sExport').onclick = exportData;
      var pl = $('#sPrivacy'); if (pl) pl.onclick = function (e) { e.preventDefault(); window.open('https://kozmagabor001-tech.github.io/bob-chess-privacy/privacy.html', '_blank'); };
      var co = $('#sConsent'); if (co) co.onclick = function () { M.showPrivacyOptions().catch(function () { toast(tr('Most nem sikerült megnyitni. Próbáld újra később.')); }); };
      $('#sImport').onchange = function () { if (this.files[0]) importData(this.files[0]); this.value = ''; };
      var bi = $('#sInstall'); if (bi) bi.onclick = function () { W.install(); };
      $('#sReset').onclick = function () {
        modal(tr('<h2>Biztosan törlöd?</h2><p>Minden szint, XP, statisztika és lecke-előrehaladás elvész. Bob is visszaváltozik amatőrré.</p>'),
          [{ text: tr('Mégsem'), cls: 'ghost' }, { text: tr('Törlés'), cls: 'red', onClick: function () { S.reset(); lsDel(GAME_KEY); lsDel(LAST_KEY); App.game = null; App.lastGame = null; go('#/'); } }]);
      };
    }
    W.onChange = function () { if (location.hash.indexOf('#/beallitasok') === 0) draw(); };
    draw();
    return function () { W.onChange = null; };
  });
  // ---------- indítás ----------
  applyStatic();
  if (!BC.Monet.supportAvailable()) $$('.topbar [data-r=tamogatas]').forEach(function (a) { a.remove(); });
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = document.getElementById('modal'); if (m.classList.contains('on') && !m.querySelector('.done-modal')) { m.classList.remove('on'); m.innerHTML = ''; } } });
  render();
})(window);
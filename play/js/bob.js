/* Bob Chess – Bob karaktere: rajzolt (SVG) megjelenés hangulatokkal és fejlődési fokozatokkal */
(function (G) {
  'use strict';
  var tr = (G.BC && G.BC.I18N && G.BC.I18N.t) || function (s, v) { return v ? String(s).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; };
  var BC = G.BC = G.BC || {};

  var STAGES = [
    { id: 0, minLevel: 1, name: tr('Bob'), title: tr('Amatőr'), desc: tr('Kicsit ferde korona, egy bögre tea és rengeteg lelkesedés. Egyszerű, konkrét tanácsokat ad.') },
    { id: 1, minLevel: 5, name: tr('Klubjátékos Bob'), title: tr('Klubjátékos'), desc: tr('Kifésült bajusz, kitüntetés a mellén. Már terveket és megnyitásokat is magyaráz.') },
    { id: 2, minLevel: 10, name: tr('Robert herceg'), title: tr('Haladó'), desc: tr('Bíbor palást és aranylánc. Kérdésekkel tanít: rád bízza a felfedezést.') },
    { id: 3, minLevel: 15, name: 'King Robert', title: tr('Mester'), desc: tr('Pompás korona, jogar és monokli. Stratégiáról, tervekről és a játszma lelkéről beszél.') }
  ];
  function stageForLevel(level) {
    var s = 0;
    for (var i = 0; i < STAGES.length; i++) if (level >= STAGES[i].minLevel) s = i;
    return s;
  }

  var SKIN = '#f6c6a0', SKIN_D = '#e9a983', WHITE = '#fbfbfb', HAIR_S = '#d9dde3', GOLD = '#f4b632', GOLD_D = '#c98a12';

  function eyes(mood) {
    var L = 84, R = 116, Y = 87, s = '';
    function open(x, dx, dy, r) {
      r = r || 7;
      return '<ellipse cx="' + x + '" cy="' + Y + '" rx="' + (r - 1) + '" ry="' + r + '" fill="#fff" stroke="#3a2a22" stroke-width="1.6"/>' +
        '<circle cx="' + (x + dx) + '" cy="' + (Y + dy) + '" r="3.6" fill="#2b1d16"/>' +
        '<circle cx="' + (x + dx + 1.3) + '" cy="' + (Y + dy - 1.4) + '" r="1.2" fill="#fff"/>';
    }
    function closed(x, up) {
      return up ? '<path d="M' + (x - 7) + ' ' + (Y + 2) + ' Q' + x + ' ' + (Y - 7) + ' ' + (x + 7) + ' ' + (Y + 2) + '" fill="none" stroke="#3a2a22" stroke-width="2.6" stroke-linecap="round"/>'
        : '<path d="M' + (x - 7) + ' ' + (Y - 1) + ' Q' + x + ' ' + (Y + 6) + ' ' + (x + 7) + ' ' + (Y - 1) + '" fill="none" stroke="#3a2a22" stroke-width="2.6" stroke-linecap="round"/>';
    }
    switch (mood) {
      case 'laugh': s = closed(L, true) + closed(R, true); break;
      case 'wink': s = open(L, 0, 0) + closed(R, true); break;
      case 'think': s = open(L, -2, -3) + open(R, -2, -3); break;
      case 'shocked': s = open(L, 0, 0, 9) + open(R, 0, 0, 9); break;
      case 'proud': s = closed(L, false) + closed(R, false); break;
      case 'sad': s = open(L, 0, 2.5) + open(R, 0, 2.5); break;
      case 'worried': s = open(L, 1, 1) + open(R, -1, 1); break;
      default: s = open(L, 0, 0) + open(R, 0, 0);
    }
    return s;
  }

  function brows(mood) {
    var a = { // [bal belső y, bal külső y, jobb belső y, jobb külső y]
      happy: [72, 70, 72, 70], laugh: [70, 69, 70, 69], wink: [72, 70, 75, 73], think: [70, 74, 68, 64],
      shocked: [64, 64, 64, 64], proud: [73, 71, 73, 71], sad: [69, 75, 69, 75], worried: [68, 74, 68, 74]
    }[mood] || [72, 70, 72, 70];
    return '<path d="M93 ' + a[0] + ' Q84 ' + (Math.min(a[0], a[1]) - 5) + ' 74 ' + a[1] + '" fill="none" stroke="' + WHITE + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M107 ' + a[2] + ' Q116 ' + (Math.min(a[2], a[3]) - 5) + ' 126 ' + a[3] + '" fill="none" stroke="' + WHITE + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M93 ' + a[0] + ' Q84 ' + (Math.min(a[0], a[1]) - 5) + ' 74 ' + a[1] + '" fill="none" stroke="' + HAIR_S + '" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M107 ' + a[2] + ' Q116 ' + (Math.min(a[2], a[3]) - 5) + ' 126 ' + a[3] + '" fill="none" stroke="' + HAIR_S + '" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>';
  }

  function mouth(mood) {
    var Y = 123;
    switch (mood) {
      case 'laugh': return '<path d="M84 ' + (Y - 3) + ' Q100 ' + (Y + 22) + ' 116 ' + (Y - 3) + ' Z" fill="#7b2b2b"/><path d="M91 ' + (Y + 8) + ' Q100 ' + (Y + 16) + ' 109 ' + (Y + 8) + ' Q100 ' + (Y + 4) + ' 91 ' + (Y + 8) + 'Z" fill="#e5767a"/>';
      case 'shocked': return '<ellipse cx="100" cy="' + (Y + 5) + '" rx="7" ry="9" fill="#7b2b2b"/>';
      case 'sad': return '<path d="M89 ' + (Y + 8) + ' Q100 ' + (Y - 1) + ' 111 ' + (Y + 8) + '" fill="none" stroke="#7b2b2b" stroke-width="3" stroke-linecap="round"/>';
      case 'worried': return '<path d="M88 ' + (Y + 5) + ' q4 -4 8 0 t8 0 t8 0" fill="none" stroke="#7b2b2b" stroke-width="3" stroke-linecap="round"/>';
      case 'think': return '<path d="M95 ' + (Y + 4) + ' Q103 ' + (Y + 1) + ' 110 ' + (Y + 3) + '" fill="none" stroke="#7b2b2b" stroke-width="3" stroke-linecap="round"/>';
      case 'wink': case 'proud': return '<path d="M88 ' + (Y + 1) + ' Q100 ' + (Y + 10) + ' 113 ' + Y + '" fill="none" stroke="#7b2b2b" stroke-width="3" stroke-linecap="round"/>';
      default: return '<path d="M87 ' + Y + ' Q100 ' + (Y + 16) + ' 113 ' + Y + ' Z" fill="#7b2b2b"/><path d="M93 ' + (Y + 6) + ' Q100 ' + (Y + 11) + ' 107 ' + (Y + 6) + ' Q100 ' + (Y + 3) + ' 93 ' + (Y + 6) + 'Z" fill="#e5767a"/>';
    }
  }

  function crown(stage) {
    var gem = function (x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" stroke="#7a4a00" stroke-width="1"/><circle cx="' + (x - r / 3) + '" cy="' + (y - r / 3) + '" r="' + (r / 3) + '" fill="#fff" opacity=".7"/>'; };
    if (stage === 0) {
      return '<g transform="rotate(-9 100 50)"><path d="M70 58 L68 30 L82 44 L100 24 L118 44 L132 30 L130 58 Z" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<rect x="68" y="52" width="64" height="10" rx="3" fill="' + GOLD_D + '"/>' + gem(100, 57, 3.5, '#d63b3b') +
        '<circle cx="68" cy="30" r="3" fill="' + GOLD + '"/><circle cx="100" cy="24" r="3.4" fill="' + GOLD + '"/><circle cx="132" cy="30" r="3" fill="' + GOLD + '"/></g>';
    }
    if (stage === 1) {
      return '<g transform="rotate(-4 100 50)"><path d="M66 60 L63 28 L77 42 L88 22 L100 38 L112 22 L123 42 L137 28 L134 60 Z" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<rect x="64" y="52" width="72" height="11" rx="3" fill="' + GOLD_D + '"/>' + gem(82, 57, 3.2, '#2f7de1') + gem(100, 57, 4, '#d63b3b') + gem(118, 57, 3.2, '#27a35a') +
        [63, 88, 112, 137].map(function (x, i) { return '<circle cx="' + x + '" cy="' + (i % 3 === 0 ? 28 : 22) + '" r="3.2" fill="' + GOLD + '"/>'; }).join('') + '</g>';
    }
    var tall = stage === 3;
    var top = tall ? 8 : 16;
    var s = '<path d="M66 60 Q64 ' + (top + 20) + ' 100 ' + (top + 14) + ' Q136 ' + (top + 20) + ' 134 60 Z" fill="#9b1d3a"/>' +
      '<path d="M64 62 L60 ' + (top + 14) + ' L76 ' + (top + 30) + ' L88 ' + top + ' L100 ' + (top + 22) + ' L112 ' + top + ' L124 ' + (top + 30) + ' L140 ' + (top + 14) + ' L136 62 Z" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="61" y="52" width="78" height="13" rx="4" fill="' + GOLD_D + '"/>' +
      gem(76, 58, 3.4, '#27a35a') + gem(90, 58, 3.4, '#2f7de1') + gem(100, 58, 4.6, '#d63b3b') + gem(110, 58, 3.4, '#2f7de1') + gem(124, 58, 3.4, '#27a35a');
    [60, 88, 112, 140].forEach(function (x) { s += '<circle cx="' + x + '" cy="' + (x === 60 || x === 140 ? top + 14 : top) + '" r="3.6" fill="' + GOLD + '"/>'; });
    if (tall) s += '<rect x="97" y="' + (top - 16) + '" width="6" height="18" rx="2" fill="' + GOLD + '"/><rect x="91" y="' + (top - 11) + '" width="18" height="6" rx="2" fill="' + GOLD + '"/>' + gem(100, top - 8, 2.6, '#d63b3b');
    return s;
  }

  function body(stage) {
    var robe = ['#c0392b', '#b5312a', '#8e1b3a', '#6e1238'][stage];
    var robeD = ['#962d22', '#8c2620', '#6d142c', '#520c29'][stage];
    var tunic = ['#e8d6a8', '#2f5ea8', '#e9c46a', '#f1d27a'][stage];
    var s = '';
    s += '<path d="M22 222 C24 168 56 146 100 146 C144 146 176 168 178 222 Z" fill="' + robe + '"/>';
    s += '<path d="M22 222 C24 180 40 160 62 152 L70 222 Z" fill="' + robeD + '" opacity=".55"/><path d="M178 222 C176 180 160 160 138 152 L130 222 Z" fill="' + robeD + '" opacity=".55"/>';
    s += '<path d="M70 156 Q100 150 130 156 L124 222 L76 222 Z" fill="' + tunic + '"/>';
    if (stage >= 2) s += '<path d="M70 156 L76 222 M130 156 L124 222" stroke="' + GOLD + '" stroke-width="4"/>';
    // öv
    s += '<rect x="62" y="198" width="76" height="12" rx="3" fill="#5a3418"/><rect x="92" y="195" width="16" height="18" rx="3" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2"/>';
    // hermelin gallér
    s += '<path d="M44 160 Q100 128 156 160 Q150 176 128 172 Q100 182 72 172 Q50 176 44 160 Z" fill="#fdfdfd" stroke="#e1e1e1" stroke-width="1.5"/>';
    [[58, 162], [78, 168], [100, 170], [122, 168], [142, 162], [68, 156], [132, 156]].forEach(function (p) {
      s += '<path d="M' + p[0] + ' ' + (p[1] - 3) + ' l-2 5 l2 -1 l2 1 z" fill="#222"/>';
    });
    if (stage === 1) s += '<circle cx="132" cy="186" r="8" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2"/><path d="M128 174 L132 182 L136 174" fill="#2f7de1"/><text x="132" y="190" font-size="9" text-anchor="middle" fill="#7a4a00" font-weight="700">1</text>';
    if (stage >= 2) {
      s += '<path d="M72 172 Q100 200 128 172" fill="none" stroke="' + GOLD + '" stroke-width="3.5" stroke-dasharray="5 2"/>';
      s += '<circle cx="100" cy="190" r="9" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2"/><path d="M95 192 L95 186 L98 189 L100 184 L102 189 L105 186 L105 192 Z" fill="#7a4a00"/>';
    }
    return s;
  }

  function extras(stage, mood) {
    if (stage === 0) {
      // teásbögre
      return '<g transform="translate(140 176) rotate(8)"><rect x="0" y="0" width="26" height="30" rx="4" fill="#f3efe6" stroke="#9b8f7a" stroke-width="2"/><path d="M26 7 q11 0 11 9 q0 9 -11 9" fill="none" stroke="#9b8f7a" stroke-width="3"/>' +
        '<rect x="0" y="6" width="26" height="4" fill="#c0392b"/><path d="M8 -4 q-4 -6 2 -12 M16 -4 q-4 -6 2 -12" stroke="#cfd6df" stroke-width="2" fill="none" opacity=".8"/>' +
        '<ellipse cx="2" cy="16" rx="9" ry="8" fill="' + SKIN + '" stroke="' + SKIN_D + '" stroke-width="1.5"/></g>';
    }
    if (stage === 3) {
      return '<g transform="translate(30 120) rotate(-12)"><rect x="0" y="0" width="7" height="96" rx="3" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="1.5"/>' +
        '<circle cx="3.5" cy="-4" r="9" fill="' + GOLD + '" stroke="' + GOLD_D + '" stroke-width="2"/><circle cx="3.5" cy="-4" r="4.5" fill="#d63b3b"/>' +
        '<ellipse cx="4" cy="62" rx="10" ry="9" fill="' + SKIN + '" stroke="' + SKIN_D + '" stroke-width="1.5"/></g>';
    }
    return '';
  }

  function mustache(stage) {
    var curl = stage >= 2;
    var left = curl ? 'M100 108 C90 100 72 99 62 110 C56 116 52 108 56 102 C52 112 62 118 72 116 C86 116 94 113 100 112 Z'
      : 'M100 107 C88 99 70 100 57 113 C66 113 72 120 82 118 C91 117 96 113 100 112 Z';
    return '<path d="' + left + '" fill="' + WHITE + '" stroke="' + HAIR_S + '" stroke-width="1.4"/>' +
      '<path d="' + left + '" fill="' + WHITE + '" stroke="' + HAIR_S + '" stroke-width="1.4" transform="translate(200 0) scale(-1 1)"/>';
  }

  // Bob megrajzolása. mood: happy | laugh | wink | think | shocked | proud | sad | worried
  function svg(stage, mood) {
    stage = stage || 0; mood = mood || 'happy';
    var s = '<svg viewBox="0 0 200 222" xmlns="http://www.w3.org/2000/svg" class="bob-svg" role="img" aria-label="' + STAGES[stage].name + '">';
    if (stage === 3) s += '<defs><radialGradient id="aura3" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#ffd76a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#aura3)"/>';
    s += body(stage);
    // fülek, haj
    s += '<ellipse cx="57" cy="96" rx="8" ry="11" fill="' + SKIN + '" stroke="' + SKIN_D + '" stroke-width="1.5"/><ellipse cx="143" cy="96" rx="8" ry="11" fill="' + SKIN + '" stroke="' + SKIN_D + '" stroke-width="1.5"/>';
    s += '<ellipse cx="60" cy="76" rx="12" ry="14" fill="' + WHITE + '" stroke="' + HAIR_S + '"/><ellipse cx="140" cy="76" rx="12" ry="14" fill="' + WHITE + '" stroke="' + HAIR_S + '"/>';
    // fej
    s += '<circle cx="100" cy="94" r="43" fill="' + SKIN + '" stroke="' + SKIN_D + '" stroke-width="1.5"/>';
    // szakáll
    s += '<path d="M60 104 Q62 160 100 162 Q138 160 140 104 Q132 130 100 134 Q68 130 60 104 Z" fill="' + WHITE + '" stroke="' + HAIR_S + '" stroke-width="1.4"/>';
    s += '<ellipse cx="73" cy="107" rx="9" ry="6" fill="#f08e8e" opacity=".45"/><ellipse cx="127" cy="107" rx="9" ry="6" fill="#f08e8e" opacity=".45"/>';
    s += eyes(mood) + brows(mood);
    if (stage === 3) s += '<circle cx="116" cy="87" r="11" fill="none" stroke="' + GOLD + '" stroke-width="2.5"/><path d="M127 89 Q136 110 128 140" fill="none" stroke="' + GOLD + '" stroke-width="1.2"/>';
    s += mouth(mood);
    s += '<ellipse cx="100" cy="101" rx="10" ry="8.5" fill="#eea184" stroke="' + SKIN_D + '" stroke-width="1.2"/><ellipse cx="97" cy="98" rx="3" ry="2" fill="#fff" opacity=".5"/>';
    s += mustache(stage);
    s += crown(stage);
    s += extras(stage, mood);
    s += '</svg>';
    return s;
  }

  BC.Bob = { STAGES: STAGES, stageForLevel: stageForLevel, svg: svg };
})(typeof window !== 'undefined' ? window : globalThis);
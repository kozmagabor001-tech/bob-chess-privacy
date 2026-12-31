/* Bob Chess – saját SVG figurakészlet */
(function (G) {
  'use strict';
  var BC = G.BC = G.BC || {};
  var SHAPES = {
    1: '<path d="M22.5 8.5a5.2 5.2 0 0 0-3.2 9.3c-2.6 1.5-4.3 4.2-4.3 6.9 0 .9.2 1.7.5 2.5h14c.3-.8.5-1.6.5-2.5 0-2.7-1.7-5.4-4.3-6.9a5.2 5.2 0 0 0-3.2-9.3z"/><path d="M13.5 36.5c0-4.2 3-8 5-9.3h8c2 1.3 5 5.1 5 9.3z"/><rect x="10.5" y="35.5" width="24" height="4.5" rx="2"/>',
    2: '<path d="M13.5 39.5h20.5l-1-4.5c-1.3-5.2-1.7-9.6-.2-13.7 1.2-3.4.6-7.2-2-10.2-2.3-2.6-5.4-3.8-8.6-3.3l-1.2-2.8-2.2 3.3c-3.1 1.6-5.4 4.4-6.9 7.6l-4.4 7.2c-.9 1.6-.4 3.6 1.3 4.2l2 .6c1.1.3 2.2-.1 3-.9l2.6-2.6c1.6-.5 3.1-.6 4.2-1.6-.6 3.2-2.7 5.7-5.2 8.2-2.1 2.1-3.2 4.7-3.2 7.8z"/><circle cx="19" cy="14.8" r="1.5" class="d"/><path d="M11.2 24.3l1.5-.4" class="l"/>',
    3: '<rect x="10.5" y="35.5" width="24" height="4.5" rx="2"/><path d="M14.5 36c1.2-3 3.4-4.2 3.6-6.3h8.8c.2 2.1 2.4 3.3 3.6 6.3z"/><path d="M17.6 30.2c-3.3-3.1-4.4-7.4-2.3-11.6 1.6-3.2 4.6-5.8 7.2-7.3 2.6 1.5 5.6 4.1 7.2 7.3 2.1 4.2 1 8.5-2.3 11.6z"/><circle cx="22.5" cy="9" r="2.8"/><path d="M26 15.5l-4.5 6.5M19 26.5h7" class="l"/>',
    4: '<rect x="10.5" y="35.5" width="24" height="4.5" rx="2"/><path d="M13 36l1.8-4.5h15.4L32 36z"/><path d="M15.2 31.5V18h14.6v13.5z"/><path d="M13 18l1.8-3h15.4L32 18z"/><path d="M12.5 15V8.5h4.3v2.8h3.6V8.5h4.2v2.8h3.6V8.5h4.3V15z"/><path d="M15.2 22h14.6" class="l"/>',
    5: '<rect x="10.5" y="35.5" width="24" height="4.5" rx="2"/><path d="M12.5 36l2-6h16l2 6z"/><path d="M14.3 30L10 15.5l6.6 7.6-.4-11.6 4.4 10.7L22.5 9.5l1.9 12.7 4.4-10.7-.4 11.6 6.6-7.6L30.7 30z"/><circle cx="10" cy="14" r="2.2"/><circle cx="16.2" cy="10.2" r="2.2"/><circle cx="22.5" cy="8" r="2.4"/><circle cx="28.8" cy="10.2" r="2.2"/><circle cx="35" cy="14" r="2.2"/><path d="M14.3 30h16.4" class="l"/>',
    6: '<rect x="10.5" y="35.5" width="24" height="4.5" rx="2"/><path d="M12.5 36l1.5-6h17l1.5 6z"/><path d="M14 30c-3.6-4-3.8-9.6.2-11.6 3.2-1.6 6.3.1 8.3 3.4 2-3.3 5.1-5 8.3-3.4 4 2 3.8 7.6.2 11.6z"/><path d="M21 3.5h3v3.2h3.2v3H24V15h-3V9.7h-3.2v-3H21z"/><path d="M22.5 21.8V30M14 30h17" class="l"/>'
  };
  function svg(code) {
    var white = (code >> 3) === 0, t = code & 7;
    var fill = white ? '#fffdf7' : '#2c2622', stroke = white ? '#2a2420' : '#0c0a09', detail = white ? '#2a2420' : '#efe6d3';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><style>path,rect,circle{fill:' + fill + ';stroke:' + stroke + ';stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round}.l{fill:none;stroke:' + detail + ';stroke-width:1.4}.d{fill:' + detail + ';stroke:none}</style>' +
      '<g filter="none">' + SHAPES[t] + '</g></svg>';
  }
  var cache = {};
  function url(code) {
    if (!cache[code]) cache[code] = "url('data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(code)) + "')";
    return cache[code];
  }
  BC.Pieces = { svg: svg, url: url };
})(typeof window !== 'undefined' ? window : globalThis);
/* ============================================================
   Testoo · Bloom — focus the way Forest does it, under our tree.
   Pick a seed and a length, plant it, and it grows in real time.
   Stay on the page and it blooms; the flower then flies up and
   settles on the big tree's canopy. Leave the page (or give up)
   and it wilts. Finished rounds earn dew drops, and dew unlocks
   new seeds. Breaks are the night between days (see sky.js).
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'testoo.focus';
  var GRACE = 10000; // ms you may be away before the flower wilts
  var SPECIES = [
    { id: 'jasmine', latin: 'Jasminum officinale',   name: 'Jasmine',      price: 0,   type: 'radial', n: 5,  petal: 'M0 0 C -10 -8 -11 -27 0 -33 C 11 -27 10 -8 0 0Z', fill: '#fffaf0', fill2: '#f3e6c9', edge: '#e2d3b3', center: '#f2c94c', cr: 5.5, note: 'Free · sweet and simple' },
    { id: 'sunflower', latin: 'Helianthus annuus', name: 'Sunflower',    price: 30,  type: 'radial', n: 16, petal: 'M0 0 C -5 -10 -6 -31 0 -42 C 6 -31 5 -10 0 0Z', fill: '#f8c22e', fill2: '#e9a514', edge: '#c98a0c', center: '#5a3510', cr: 13, note: 'Follows the light' },
    { id: 'rose', latin: 'Rosa gallica',      name: 'Rose',         price: 60,  type: 'rose',   n: 6,  petal: 'M0 0 C -15 -6 -17 -25 0 -30 C 17 -25 15 -6 0 0Z', fill: '#e0435a', fill2: '#a71d36', edge: '#8c1529', center: '#7a1027', cr: 0, note: 'For long, deep rounds' },
    { id: 'lotus', latin: 'Nymphaea caerulea',     name: 'Blue lotus',   price: 100, type: 'radial', n: 9,  petal: 'M0 0 C -11 -12 -8 -32 0 -42 C 8 -32 11 -12 0 0Z', fill: '#a9c2ff', fill2: '#4a68d1', edge: '#3651b3', center: '#f2c94c', cr: 6, note: 'The flower of the Nile' },
    { id: 'lavender', latin: 'Lavandula angustifolia',  name: 'Lavender',     price: 150, type: 'spike',  n: 9,  fill: '#a78be0', fill2: '#7454c4', edge: '#5d3fa8', center: '#a78be0', cr: 0, note: 'Calm on a long night' },
    { id: 'golden', latin: 'Aurea testooensis',    name: 'Golden bloom', price: 250, type: 'radial', n: 11, petal: 'M0 0 C -9 -9 -10 -30 0 -38 C 10 -30 9 -9 0 0Z', fill: '#ffe08a', fill2: '#d99a2b', edge: '#b37a1c', center: '#fff6d8', cr: 7, note: "Testoo's own flower" }
  ];
  var SP = {}; SPECIES.forEach(function (s) { SP[s.id] = s; });
  var MARK = ['#3f6fb0', '#b0412f', '#5d8a2a', '#8a4fa8', '#c08a1f', '#2f8a86', '#a8543f', '#6b5a9e'];
  var SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Arabic', 'Geology', 'Mechanics'];
  var RENAMED = { Languages: 'English', History: 'Arabic', Geography: 'Geology', Arts: 'Mechanics' };
  var SOUNDS = [['off', 'Silence'], ['rain', 'Rain'], ['forest', 'Forest'], ['stream', 'Stream'], ['wind', 'Wind'], ['hearth', 'Hearth'], ['brown', 'Brown noise']];
  var LINES = ['Put the phone down. Your {f} is growing.', 'Stay here and it will bloom.', 'One problem at a time.', 'Roots grow in silence.', 'Close the other tabs. The tree is watching.', 'Breathe. Read the question twice.'];
  var NOTES = {
    break: ['Stand up and stretch your back.', 'Drink some water.', 'Look at something far away for 20 seconds.', 'Roll your shoulders, unclench your jaw.'],
    long: ['You earned this one. Walk away from the screen.', 'Eat something, get some air, come back fresh.']
  };
  var LABEL = { focus: 'Focus', break: 'Short break', long: 'Long break' };
  var CANOPY = [[493,190],[644,112],[590,237],[220,131],[1090,303],[771,120],[1123,159],[1059,224],[600,187],[372,89],[1000,339],[939,355],[826,213],[457,159],[498,376],[883,172],[602,139],[1190,97],[168,147],[1133,99],[1210,383],[162,309],[733,299],[1172,327],[133,233],[958,290],[371,152],[711,177],[1067,108],[290,103],[830,298],[1153,223],[551,113],[403,203],[655,343],[938,226],[1015,152],[456,250],[312,322],[249,258],[887,120],[767,239],[528,304],[704,360],[1203,268],[1037,272],[247,188],[410,342],[688,236],[818,147],[166,375],[365,267],[958,106],[1110,375],[571,353],[454,107],[792,355],[300,375],[1155,277],[880,268],[640,288],[203,345],[976,191],[349,207],[777,295],[1012,102],[700,128],[251,305],[1104,262],[1068,166],[525,236],[456,301],[1212,156],[180,267],[407,104],[565,182],[935,152],[1132,193],[1172,145],[859,334],[621,382],[748,190],[298,155],[851,241],[194,201],[1201,212],[1050,342],[1220,328],[909,192],[325,247]];

  window.__CANOPY = CANOPY;
  /* ---------------- storage ---------------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var S = load();
  if (S.cfg && S.cfg.sound === 'deep') S.cfg.sound = 'brown';
  S.cfg = Object.assign({ min: 25, b: 5, l: 15, n: 1, subject: null, sound: 'off', vol: 0.5, auto: true, chime: true, notify: false, strict: true, species: 'jasmine' }, S.cfg || {});
  if (S.cfg.f && !S.cfg.min) S.cfg.min = S.cfg.f;
  S.log = S.log || {};
  S.garden = S.garden || [];
  if (RENAMED[S.cfg.subject]) S.cfg.subject = RENAMED[S.cfg.subject];
  S.garden.forEach(function (e) { if (RENAMED[e.subj]) e.subj = RENAMED[e.subj]; });
  if (S.run && RENAMED[S.run.subject]) S.run.subject = RENAMED[S.run.subject];
  S.dew = S.dew || 0;
  S.owned = S.owned || ['jasmine'];
  S.run = S.run || null;
  if (S.run && !S.run.species) S.run = null; // a session from the old timer

  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addLog(min) {
    if (min <= 0) return;
    var k = dayKey(), e = S.log[k] || { m: 0, s: 0 };
    e.m += min; S.log[k] = e;
    var keys = Object.keys(S.log).sort(); while (keys.length > 120) delete S.log[keys.shift()];
  }

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function durOf(phase) { return (phase === 'focus' ? S.cfg.min : phase === 'break' ? S.cfg.b : S.cfg.l) * 60000; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var G = function () { return window.__gsap || null; };
  var live = $('[data-live]') || document.body.appendChild(el('div', 'sr-only'));
  if (!live.hasAttribute('aria-live')) live.setAttribute('aria-live', 'polite');
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

  var ICON = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
    sprout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-3.5 2.5-5.5 6.5-5.5 0 3.5-2.5 5.5-6.5 5.5z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>',
    skip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5 14 12l-9 6.5z"/><path d="M18.5 5.5v13"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>',
    min: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 9.5V18H9.5"/></svg>',
    garden: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="8" r="2.6"/><circle cx="17" cy="7" r="2.6"/><circle cx="12" cy="11.5" r="2.6"/><path d="M7 10.6V20M17 9.6V20M12 14.1V20M3 20h18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>',
    drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c3.6 4.6 6.5 8.4 6.5 11.8A6.5 6.5 0 0 1 5.5 14.3C5.5 10.9 8.4 7.1 12 2.5z" fill="url(#dewG)"/><path d="M9 14.5a3 3 0 0 0 3 3" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9.5" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 19 13 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };

  /* ---------------- the plant (procedural SVG) ---------------- */
  // headOnly: the open flower alone (for the canopy, garden and seed cards)
  function flowerHead(sp, uid) {
    var g = '', i;
    if (sp.type === 'spike') {
      for (i = 0; i < sp.n; i++) {
        var y = -i * 6.2, x = (i % 2 ? 4.2 : -4.2) * (1 - i / sp.n * .5), r = 5.6 - i * .32;
        g += '<ellipse class="p-pet" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (r * .78).toFixed(1) + '" ry="' + r.toFixed(1) + '" fill="url(#' + uid + 'g)" stroke="' + sp.edge + '" stroke-width=".8"/>';
      }
      return '<g class="p-petals p-spike">' + g + '</g>';
    }
    var rings = sp.type === 'rose' ? [[sp.n, 1, 0], [5, .72, 36], [4, .46, 12]] : [[sp.n, 1, 0]];
    rings.forEach(function (rg, k) {
      for (i = 0; i < rg[0]; i++) {
        var a = rg[2] + i * 360 / rg[0];
        g += '<g transform="rotate(' + a.toFixed(1) + ')"><path class="p-pet" d="' + sp.petal + '" transform="scale(' + rg[1] + ')" fill="url(#' + uid + 'g)" stroke="' + sp.edge + '" stroke-width="' + (1 / rg[1]).toFixed(2) + '" stroke-opacity=".7"/></g>';
      }
    });
    var c = sp.cr ? '<circle class="p-center" r="' + sp.cr + '" fill="' + sp.center + '"/>' + (sp.id === 'sunflower' ? '<circle r="' + (sp.cr - 3) + '" fill="none" stroke="#2e1a07" stroke-width="2" stroke-dasharray="1.5 2.5" opacity=".7"/>' : '<circle r="' + (sp.cr * .45) + '" fill="#fff" opacity=".45"/>') : '<path class="p-center" d="M0 -2c3 0 4 3 1 4s-5-2-3-5 7-2 7 2" fill="none" stroke="' + sp.center + '" stroke-width="1.6" stroke-linecap="round"/>';
    return '<g class="p-petals">' + g + '</g>' + c;
  }
  function gradDef(sp, uid) {
    return '<radialGradient id="' + uid + 'g" cx="50%" cy="80%" r="90%"><stop offset="0" stop-color="' + sp.fill2 + '"/><stop offset=".55" stop-color="' + sp.fill + '"/><stop offset="1" stop-color="' + sp.fill + '"/></radialGradient>';
  }
  var uidN = 0;
  function miniFlower(sp, size) {
    var uid = 'mf' + (++uidN);
    return '<svg viewBox="-48 -48 96 96" width="' + size + '" height="' + size + '" aria-hidden="true"><defs>' + gradDef(sp, uid) + '</defs>' + (sp.type === 'spike' ? '<g transform="translate(0 26)"><path d="M0 22V-30" stroke="#5f8a2c" stroke-width="3" stroke-linecap="round"/>' + flowerHead(sp, uid) + '</g>' : flowerHead(sp, uid)) + '</svg>';
  }
  function plantSVG(sp) {
    var uid = 'pl' + (++uidN);
    return '<svg class="plant" viewBox="0 0 200 230" aria-hidden="true"><defs>' + gradDef(sp, uid) +
      '<linearGradient id="' + uid + 's" x1="0" x2="1"><stop offset="0" stop-color="#4f7a22"/><stop offset=".5" stop-color="#7fae3c"/><stop offset="1" stop-color="#4f7a22"/></linearGradient>' +
      '<linearGradient id="' + uid + 'l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9cc65a"/><stop offset="1" stop-color="#4d7a1f"/></linearGradient>' +
      '<radialGradient id="' + uid + 'a"><stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/><stop offset=".45" stop-color="' + sp.fill + '" stop-opacity=".35"/><stop offset="1" stop-color="' + sp.fill + '" stop-opacity="0"/></radialGradient></defs>' +
      '<g class="p-all">' +
        '<ellipse class="p-seed" cx="100" cy="196" rx="7" ry="5" fill="#8a5a2b" stroke="#5e3b1c" stroke-width="1.2"/>' +
        '<path class="p-stem" d="M100 200 C 97 172, 104 146, 100 118 S 98 96, 100 86" fill="none" stroke="url(#' + uid + 's)" stroke-width="5.5" stroke-linecap="round"/>' +
        '<g class="p-leafL" transform="translate(99 168)"><g class="p-leaf-pop"><g class="p-leaf-in p-leaf-in--l"><path d="M0 0 C -10 -16 -36 -16 -46 -4 C -34 8 -12 8 0 0Z" fill="url(#' + uid + 'l)" stroke="#3f6619" stroke-width="1"/><path d="M0 0 C -14 -4 -26 -5 -40 -4" fill="none" stroke="#3f6619" stroke-width=".9" opacity=".7"/></g></g></g>' +
        '<g class="p-leafR" transform="translate(101 138)"><g class="p-leaf-pop"><g class="p-leaf-in p-leaf-in--r"><path d="M0 0 C 10 -16 36 -16 46 -4 C 34 8 12 8 0 0Z" fill="url(#' + uid + 'l)" stroke="#3f6619" stroke-width="1"/><path d="M0 0 C 14 -4 26 -5 40 -4" fill="none" stroke="#3f6619" stroke-width=".9" opacity=".7"/></g></g></g>' +
        '<g class="p-head" transform="translate(100 86)">' +
          '<g class="p-aura" opacity="0"><circle class="p-glow" r="40" fill="url(#' + uid + 'a)"/><g class="p-rays"><g class="p-rays-spin">' + rays() + '</g></g></g>' +
          '<g class="p-sepal"><path d="M-9 4 C -10 -6 -4 -12 0 -16 C 4 -12 10 -6 9 4 C 4 8 -4 8 -9 4Z" fill="#5f8a2c" stroke="#3f6619" stroke-width="1"/></g>' +
          '<g class="p-bloom"><g class="p-breathe">' + flowerHead(sp, uid) + '</g></g>' +
        '</g>' +
      '</g></svg>';
  }
  function rays() {
    var o = '';
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; o += '<path d="M' + (Math.cos(a) * 30).toFixed(1) + ' ' + (Math.sin(a) * 30).toFixed(1) + 'L' + (Math.cos(a - .06) * 70).toFixed(1) + ' ' + (Math.sin(a - .06) * 70).toFixed(1) + 'L' + (Math.cos(a + .06) * 70).toFixed(1) + ' ' + (Math.sin(a + .06) * 70).toFixed(1) + 'Z" fill="#fff3c9" opacity=".55"/>'; }
    return o;
  }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  // g: growth 0..1. Stage changes are smooth so it feels alive, not stepped.
  function setGrowth(root, g) {
    var svg = $('.plant', root); if (!svg) return;
    stageBeats(svg, g);
    var stem = $('.p-stem', svg);
    if (!stem._len) { stem._len = stem.getTotalLength(); stem.style.strokeDasharray = stem._len; }
    var seed = smooth(g / .05), sg = smooth((g - .04) / .4), l1 = smooth((g - .22) / .22), l2 = smooth((g - .34) / .22), hg = smooth((g - .5) / .26), og = smooth((g - .76) / .24);
    $('.p-seed', svg).setAttribute('transform', 'translate(100 196) scale(' + (seed * (1 - sg * .6)).toFixed(3) + ') translate(-100 -196)');
    stem.style.strokeDashoffset = (stem._len * (1 - sg)).toFixed(1);
    stem.style.opacity = sg > 0 ? 1 : 0;
    $('.p-leafL', svg).setAttribute('transform', 'translate(99 168) rotate(' + (24 - 24 * l1).toFixed(1) + ') scale(' + l1.toFixed(3) + ')');
    $('.p-leafR', svg).setAttribute('transform', 'translate(101 138) rotate(' + (-24 + 24 * l2).toFixed(1) + ') scale(' + l2.toFixed(3) + ')');
    var headY = 200 - (200 - 86) * sg;
    $('.p-head', svg).setAttribute('transform', 'translate(100 ' + headY.toFixed(1) + ') scale(' + (hg * (.42 + .58 * og)).toFixed(3) + ')');
    var bloom = $('.p-bloom', svg);
    bloom.style.opacity = (.25 + .75 * Math.min(1, hg * 1.6)).toFixed(2);
    // petals: closed bud (narrow, pointing up) -> open flower
    $$('.p-petals > g, .p-petals > .p-pet', bloom).forEach(function (n, i) {
      if (n.tagName === 'ellipse') { n.style.opacity = clamp(og * 9 - i * .9, 0, 1).toFixed(2); return; }
      var path = n.firstChild;
      if (n._a == null) { n._a = parseFloat((n.getAttribute('transform') || 'rotate(0)').replace(/[^0-9.\-]/g, '')) || 0; n._s = path.getAttribute('transform'); }
      var a = n._a;
      var shut = a > 180 ? a - 360 : a, ang = shut * (.08 + .92 * og);
      n.setAttribute('transform', 'rotate(' + ang.toFixed(1) + ')');
      path.setAttribute('transform', n._s + ' scale(' + (.38 + .62 * og).toFixed(3) + ' ' + (.7 + .3 * og).toFixed(3) + ')');
    });
    var ctr = $('.p-center', bloom); if (ctr) ctr.style.opacity = og.toFixed(2);
    $('.p-sepal', svg).style.opacity = (1 - og * .55).toFixed(2);
  }

  // Stage beats: when the plant crosses a stage it gets a short, springy moment
  // (the slow growth itself is continuous; these make each step feel alive).
  var STAGES = [[.05, 'sprout'], [.24, 'leafL'], [.36, 'leafR'], [.52, 'bud'], [.8, 'open']];
  function stageBeats(svg, g) {
    var last = svg._g == null ? g : svg._g; svg._g = g;
    var gs = G(); if (!gs || calm.matches || g <= last || g - last > .2) return; // no beats for jumps (reload, preview)
    STAGES.forEach(function (st) { if (last < st[0] && g >= st[0]) beat(svg, st[1], gs); });
  }
  function beat(svg, name, gs) {
    if (name === 'sprout') {
      gs.fromTo($('.p-seed', svg), { rotation: -14, transformOrigin: '50% 100%' }, { rotation: 0, duration: .9, ease: 'elastic.out(1.2,.3)' });
      soilPuff();
    } else if (name === 'leafL' || name === 'leafR') {
      gs.fromTo($('.' + (name === 'leafL' ? 'p-leafL' : 'p-leafR') + ' .p-leaf-pop', svg), { scale: .35 }, { scale: 1, duration: 1.4, ease: 'elastic.out(1,.35)', transformOrigin: '0 0' });
    } else if (name === 'bud') {
      gs.fromTo($('.p-bloom', svg), { scale: .2 }, { scale: 1, duration: 1.2, ease: 'back.out(2.4)', transformOrigin: '0 0' });
    } else if (name === 'open') {
      gs.fromTo($('.p-aura', svg), { opacity: 0 }, { opacity: .55, duration: 2.4, ease: 'sine.out' });
      gs.fromTo($('.p-breathe', svg), { rotation: -18 }, { rotation: 0, duration: 2.2, ease: 'elastic.out(1,.4)', transformOrigin: '0 0' });
    }
  }
  function soilPuff() {
    var box = plantBox.getBoundingClientRect(); if (!box.width) return;
    for (var i = 0; i < 9; i++) {
      var d = el('i', 'bloom__dust');
      d.style.left = (box.left + box.width / 2 + (Math.random() - .5) * 26) + 'px';
      d.style.top = (box.top + box.height * .86) + 'px';
      d.style.setProperty('--x', ((Math.random() - .5) * 70).toFixed(0) + 'px');
      d.style.setProperty('--y', (-20 - Math.random() * 30).toFixed(0) + 'px');
      document.body.appendChild(d); setTimeout(function (n) { n.remove(); }.bind(null, d), 1100);
    }
  }
  // pollen drifting up from an open flower
  var pollenT = null;
  function pollen(on) {
    clearInterval(pollenT); pollenT = null;
    if (!on || calm.matches) return;
    pollenT = setInterval(function () {
      if (!open || document.hidden) return;
      var h = $('.p-head', plantBox); if (!h) return;
      var r = h.getBoundingClientRect(); if (!r.width) return;
      var n = el('i', 'bloom__pollen');
      n.style.left = (r.left + r.width / 2 + (Math.random() - .5) * r.width * .6) + 'px';
      n.style.top = (r.top + r.height / 2 + (Math.random() - .5) * r.height * .4) + 'px';
      n.style.setProperty('--x', ((Math.random() - .5) * 60).toFixed(0) + 'px');
      n.style.setProperty('--d', (2.6 + Math.random() * 2).toFixed(2) + 's');
      document.body.appendChild(n); setTimeout(function () { n.remove(); }, 5000);
    }, 420);
  }

  /* ---------------- markup ---------------- */
  var navBtn = el('button', 'nav__focus');
  navBtn.type = 'button';
  navBtn.setAttribute('aria-haspopup', 'dialog');
  navBtn.innerHTML = '<span class="nav__focus-sun"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" fill="none" stroke="#8a5a2b33" stroke-width="2.4"/><circle data-ring cx="13" cy="13" r="11" fill="none" stroke="#c4862e" stroke-width="2.4" stroke-linecap="round" transform="rotate(-90 13 13)" stroke-dasharray="69.1" stroke-dashoffset="69.1"/><g transform="translate(6.5 6.5) scale(.54)" style="color:#5f8a2c">' + ICON.sprout.replace('<svg viewBox="0 0 24 24"', '<svg width="24" height="24" viewBox="0 0 24 24"') + '</g></svg></span><span class="nav__focus-label">Focus</span><span class="nav__focus-time" data-nav-time hidden></span>';
  var header = $('.nav');
  if (header) header.appendChild(navBtn);

  // shared gradient for the dew drop icon
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="dewG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#3f8fd6"/></linearGradient></defs></svg>');

  var R_RING = 146, C_RING = 2 * Math.PI * R_RING;
  var sky = el('section', 'sky');
  sky.hidden = true;
  sky.setAttribute('role', 'dialog');
  sky.setAttribute('aria-modal', 'true');
  sky.setAttribute('aria-label', 'Focus: grow a flower');
  sky.dataset.phase = 'focus';
  sky.dataset.view = 'setup';
  var ticks = '';
  for (var ti = 0; ti < 24; ti++) { var ta = ti * 15 * Math.PI / 180, r1 = R_RING - (ti % 3 ? 15 : 19), r2 = R_RING - 9; ticks += '<line x1="' + (160 + Math.sin(ta) * r1).toFixed(1) + '" y1="' + (160 - Math.cos(ta) * r1).toFixed(1) + '" x2="' + (160 + Math.sin(ta) * r2).toFixed(1) + '" y2="' + (160 - Math.cos(ta) * r2).toFixed(1) + '"/>'; }
  var vineLeaves = '';
  for (var li = 0; li < 24; li++) {
    var lm = (li + 1) * 5, la = lm / 120 * 360, side = li % 2 ? 1 : -1;
    vineLeaves += '<g class="bloom__leaf" data-m="' + lm + '" transform="rotate(' + la.toFixed(1) + ' 160 160) translate(160 ' + (160 - R_RING) + ') rotate(' + (side > 0 ? -58 : -122) + ')"><path d="M0 0 C 3 -4.5 10 -5.5 15 0 C 10 5.5 3 4.5 0 0 Z"/><path class="bloom__rib" d="M1.5 0 H 12.5"/></g>';
  }
  sky.innerHTML =
    '<div class="sky__bg"></div><div class="sky__fx" data-fx aria-hidden="true"></div>' +
    '<header class="sky__top">' +
      '<p class="sky__brand"><i></i><span>Bloom</span></p>' +
      '<div class="sky__tools">' +
        '<button type="button" class="sky__dew" data-garden-btn aria-label="Dew drops and your garden"><span class="sky__dew-ico">' + ICON.drop + '</span><b data-dew>0</b></button>' +
        '<button type="button" class="sky__icon" data-garden-open aria-label="My garden">' + ICON.garden + '</button>' +

        '<button type="button" class="sky__icon" data-min aria-label="Keep the timer running and go back to studying">' + ICON.min + '</button>' +

      '</div>' +
    '</header>' +
    '<div class="sky__pop" data-pop hidden role="group" aria-label="Background sound"><h3>Background sound</h3><div class="sky__sounds" role="radiogroup">' +
      SOUNDS.map(function (s) { return '<button type="button" class="sky__sound" role="radio" data-sound="' + s[0] + '">' + s[1] + '</button>'; }).join('') +
    '</div><label class="sky__vol">Volume <input type="range" min="0" max="1" step="0.05" data-vol></label></div>' +
    '<div class="ribbon" data-toast role="status" hidden></div>' +

    '<main class="bloom" data-bloom>' +
      '<button type="button" class="bloom__close" data-close aria-label="Close" title="Close">✕</button>' +
      '<p class="bloom__kicker" data-kicker></p>' +
      '<p class="bloom__line" data-line></p>' +
      '<div class="bloom__dial" data-dial>' +
        '<svg class="bloom__ring" viewBox="0 0 320 320" aria-hidden="true">' +
          '<defs><clipPath id="discClip"><circle cx="160" cy="160" r="128"/></clipPath>' +
          '<filter id="inkEdge" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>' +
          '<circle class="bloom__plate" cx="160" cy="160" r="128"/>' +
          '<g clip-path="url(#discClip)"><path class="bloom__mound" d="M40 236 C 80 214 124 208 160 208 C 200 208 242 214 282 236 L 282 300 L 40 300 Z"/>' +
          '<path class="bloom__ground" d="M44 234 C 84 214 126 209 160 209 C 196 209 238 214 278 234" filter="url(#inkEdge)"/>' +
          '<path class="bloom__grass" d="M70 226 l-3 -9 M76 224 l1 -10 M82 222 l4 -8 M236 222 l-4 -8 M242 224 l-1 -10 M248 226 l3 -9" /></g>' +
          '<circle class="bloom__plate-edge" cx="160" cy="160" r="128" filter="url(#inkEdge)"/>' +
          '<circle class="bloom__track" cx="160" cy="160" r="' + R_RING + '"/>' +
          '<g class="bloom__ticks">' + ticks + '</g>' +
          '<circle class="bloom__arc" data-arc cx="160" cy="160" r="' + R_RING + '" fill="none" stroke-linecap="round" transform="rotate(-90 160 160)" stroke-dasharray="' + C_RING.toFixed(1) + '" stroke-dashoffset="' + C_RING.toFixed(1) + '"/>' +
          '<g class="bloom__leaves" data-leaves>' + vineLeaves + '</g>' +
          '<g class="bloom__marks"><text x="160" y="' + (160 - R_RING - 10) + '">0</text><text x="' + (160 + R_RING + 12) + '" y="164">30</text><text x="160" y="' + (160 + R_RING + 18) + '">60</text><text x="' + (160 - R_RING - 12) + '" y="164">90</text></g>' +
        '</svg>' +
        '<div class="bloom__plant" data-plant role="button" tabindex="0" aria-label="Open my garden" title="Open my garden"></div>' +
        '<button type="button" class="bloom__knob" data-knob role="slider" aria-label="Focus length" aria-valuemin="5" aria-valuemax="120" aria-valuenow="25"><span>' + ICON.leaf + '</span></button>' +
        '<button type="button" class="bloom__seedbtn" data-seed-open aria-label="Choose a seed"><span data-seed-name>Jasmine</span> ▾</button>' +
      '</div>' +
      '<p class="bloom__time" data-time role="timer" aria-live="off">25:00</p>' +
      '<div class="bloom__meta"><button type="button" class="bloom__tag" data-tag-open><i></i><span data-tag-name>Pick a subject</span></button><span class="bloom__reward" data-reward></span></div>' +
      '<div class="bloom__actions">' +
        '<button type="button" class="bloom__plantbtn" data-plant-btn>' + ICON.sprout + '<span>Plant the seed</span></button>' +
        '<button type="button" class="bloom__giveup" data-giveup hidden>Give up</button>' +
        '<button type="button" class="bloom__sound" data-sound-btn aria-haspopup="true" aria-expanded="false" aria-label="Background sound" title="Background sound">' + ICON.sound + '</button>' +
        '<div class="bloom__breakctl" data-breakctl hidden>' +
          '<button type="button" class="sky__ctl" data-adj="-1" aria-label="One minute less">−1</button>' +
          '<button type="button" class="sky__ctl sky__play" data-play aria-label="Pause">' + ICON.pause + '</button>' +
          '<button type="button" class="sky__ctl" data-adj="1" aria-label="One minute more">+1</button>' +
          '<button type="button" class="sky__ctl" data-skip aria-label="End the break now">' + ICON.skip + '</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="bloom__opts" data-opts-open>' + ICON.gear + '<span data-opts-sum></span></button>' +
      '<div class="sky__breath" aria-hidden="true"><i></i><i></i><b data-breath>Breathe in</b></div>' +
      '<p class="sky__note" data-note hidden></p>' +
    '</main>' +

    // break picker
    '<div class="sky__pick" data-pick hidden role="group" aria-labelledby="sky-pick-h">' +
      '<div class="sky__pick-flower" data-pick-flower></div>' +
      '<p class="sky__kicker" data-pick-kicker></p>' +
      '<h2 id="sky-pick-h">How long is your break?</h2>' +
      '<div class="sky__chips" data-pick-chips role="radiogroup" aria-label="Break length"></div>' +
      '<button type="button" class="sky__btn" data-pick-go>' + ICON.play + '<span data-pick-label>Start the break</span></button>' +
      '<p class="sky__pick-note" data-pick-note></p>' +
    '</div>' +

    // result card (bloomed all rounds / wilted)
    '<div class="pressed" data-result hidden role="dialog" aria-labelledby="res-h">' +
      '<div class="pressed__sheet">' +
        '<span class="pressed__tape pressed__tape--a"></span><span class="pressed__tape pressed__tape--b"></span>' +
        '<div class="pressed__stamp" data-result-stamp aria-hidden="true"></div>' +
        '<div class="pressed__art" data-result-art></div>' +
        '<p class="pressed__latin" data-result-latin></p>' +
        '<h2 id="res-h" data-result-h></h2><p class="pressed__line" data-result-p></p>' +
        '<ul class="pressed__facts" data-result-facts></ul>' +
        '<div class="letter__acts"><button type="button" class="sky__btn" data-again>' + ICON.sprout + 'Plant another</button><button type="button" class="sky__btn sky__ghost" data-result-garden>' + ICON.garden + 'My garden</button></div>' +
      '</div>' +
    '</div>' +

    // sheets
    '<div class="sky__scrim" data-scrim hidden></div>' +
    '<section class="journal" data-sheet="seed" hidden role="dialog" aria-labelledby="j-seed"><button type="button" class="journal__seal" data-sheet-close aria-label="Close">✕</button><header class="journal__head"><p class="journal__kicker">The seed shop</p><h2 id="j-seed">Choose a seed</h2><div class="journal__rule" aria-hidden="true"></div><p class="journal__sub">Finish rounds to collect dew, then trade it for new seeds.</p></header>' +
    '<div class="packets" data-seeds></div>' +
    '</section>' +
    '<section class="journal" data-sheet="tag" hidden role="dialog" aria-labelledby="j-tag"><button type="button" class="journal__seal" data-sheet-close aria-label="Close">✕</button><header class="journal__head"><p class="journal__kicker">Bookmark this round</p><h2 id="j-tag">What are you studying?</h2><div class="journal__rule" aria-hidden="true"></div><p class="journal__sub">Your garden keeps time for every subject.</p></header>' +
    '<div class="marks" data-tags></div>' +
    '</section>' +
    '<section class="journal" data-sheet="opts" hidden role="dialog" aria-labelledby="j-opts"><button type="button" class="journal__seal" data-sheet-close aria-label="Close">✕</button><header class="journal__head"><p class="journal__kicker">The almanac</p><h2 id="j-opts">Your rhythm</h2><div class="journal__rule" aria-hidden="true"></div><p class="journal__sub">How many rounds, and how long the nights between them last.</p></header>' +
    '<div class="dials">' + step('n', 'Rounds') + step('b', 'Short night') + step('l', 'Long night') + '</div>' +
    '<div class="journal__switches">' + sw('strict', 'Deep focus', 'Leaving the page wilts the flower') + sw('auto', 'Flow', 'Start the next part by itself') + sw('chime', 'Bell', 'A soft bell when time is up') + sw('notify', 'Watchman', 'Warn me if I leave the page') + '</div>' +
    '<p class="journal__fine">' + ICON.leaf + 'Opening a Testoo book from the shelves does not count as leaving.</p>' +
    '</section>' +
    '<section class="journal journal--wide" data-sheet="garden" hidden role="dialog" aria-labelledby="j-garden"><button type="button" class="journal__seal" data-sheet-close aria-label="Close">✕</button><header class="journal__head"><p class="journal__kicker">Herbarium</p><h2 id="j-garden">My garden</h2><div class="journal__rule" aria-hidden="true"></div></header>' +
    '<div data-garden></div>' +
    '</section>' +
    '<section class="letter" data-sheet="giveup" hidden role="alertdialog" aria-labelledby="gu-h"><p class="journal__kicker">Before you go</p><h2 id="gu-h">Give up this round?</h2><div class="journal__rule" aria-hidden="true"></div><p class="letter__body" data-gu-p>Your flower will wilt.</p><div class="letter__acts"><button type="button" class="sky__btn" data-gu-keep>Keep growing</button><button type="button" class="sky__btn sky__danger" data-gu-yes>Let it wilt</button></div></section>';
  document.body.appendChild(sky);

  function step(k, label) { return '<div class="dial"><small>' + label + '</small><div class="dial__face"><button type="button" data-dec="' + k + '" aria-label="Less ' + label + '">−</button><output data-val="' + k + '"></output><button type="button" data-inc="' + k + '" aria-label="More ' + label + '">+</button></div><span class="dial__unit">' + (k === 'n' ? 'rounds' : 'minutes') + '</span></div>'; }
  function sw(k, label, hint) { return '<label class="leafswitch"><span><b>' + label + '</b><small>' + hint + '</small></span><input type="checkbox" data-sw="' + k + '"><i aria-hidden="true">' + ICON.leaf + '</i></label>'; }

  var pill = el('button', 'sky__pill');
  pill.type = 'button';
  pill.hidden = true;
  pill.innerHTML = '<span class="sky__pill-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#ffffff80" stroke="#8a5a2b33" stroke-width="3"/><circle data-pill-ring cx="20" cy="20" r="16" fill="none" stroke="#6f8f2a" stroke-width="3" stroke-linecap="round" transform="rotate(-90 20 20)" stroke-dasharray="100.5" stroke-dashoffset="100.5"/><g transform="translate(11 11) scale(.75)" style="color:#5f8a2c">' + ICON.sprout.replace('<svg viewBox="0 0 24 24"', '<svg width="24" height="24" viewBox="0 0 24 24"') + '</g></svg></span><span style="display:grid;text-align:left"><span data-pill-label>Growing</span><b data-pill-time>25:00</b></span>';
  document.body.appendChild(pill);

  /* ---------------- audio: generated soundscapes ----------------
     Everything is synthesised with Web Audio (no files), layered and
     placed in stereo with a small room reverb so it sounds natural:
     rain, forest (birds by day, crickets at night), stream, wind, hearth,
     brown noise. */
  var AC = null, master = null, comp = null, verb = null, bed = null;
  function ctx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
      comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(AC.destination);
      master = AC.createGain(); master.gain.value = 0; master.connect(comp);
      // a short, soft room: generated impulse response
      verb = AC.createConvolver();
      var len = AC.sampleRate * 2.4, ir = AC.createBuffer(2, len, AC.sampleRate);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 400 ? i / 400 : 1); }
      verb.buffer = ir;
      var vg = AC.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(master);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  var bufs = {};
  function noise(kind) {
    if (bufs[kind]) return bufs[kind];
    var len = AC.sampleRate * 4, buf = AC.createBuffer(2, len, AC.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
        else if (kind === 'pink') { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
        else d[i] = w;
      }
      // crossfade the loop seam
      for (var k = 0; k < 2000; k++) { var a = k / 2000; d[len - 2000 + k] = d[len - 2000 + k] * (1 - a) + d[k] * a; }
    }
    return (bufs[kind] = buf);
  }
  function loopSrc(kind, out, nodes) { var s = AC.createBufferSource(); s.buffer = noise(kind); s.loop = true; s.loopStart = 0; s.start(0, Math.random() * 3); s.connect(out); nodes.push(s); return s; }
  function filt(type, f, q, nodes) { var x = AC.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; nodes.push(x); return x; }
  function gain(v, nodes) { var g = AC.createGain(); g.gain.value = v; nodes.push(g); return g; }
  function chain(a) { for (var i = 0; i < a.length - 1; i++) a[i].connect(a[i + 1]); return a[a.length - 1]; }
  // slow, smooth random movement of an AudioParam (a "living" LFO)
  function wander(param, lo, hi, every, nodes) {
    var t = setInterval(function () { param.setTargetAtTime(lo + Math.random() * (hi - lo), AC.currentTime, every / 2.5); }, every * 1000);
    nodes.push({ stop: function () { clearInterval(t); } });
  }
  function every(ms, fn, nodes) { var t = setInterval(fn, ms); nodes.push({ stop: function () { clearInterval(t); } }); }
  function panTo(node, out, p) { var pn = AC.createStereoPanner ? AC.createStereoPanner() : null; if (!pn) { node.connect(out); return; } pn.pan.value = p; node.connect(pn); pn.connect(out); }
  // one short filtered noise grain (a raindrop, a crackle, a leaf)
  function grain(out, f, q, vol, dur, pan, type) {
    var t = AC.currentTime, s = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noise('white'); bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(bp); bp.connect(g); panTo(g, out, pan);
    s.start(t, Math.random() * 3, dur + .03);
  }
  // a pitched blip (water bubble, drip, bird syllable)
  function blip(out, f0, f1, vol, dur, pan, wave) {
    var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = wave || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.012, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); panTo(g, out, pan); o.start(t); o.stop(t + dur + .02);
  }
  function isNight() { return !!(S.run && S.run.phase !== 'focus'); }

  function buildBed(kind, out, wet) {
    var n = [];
    function layer(src, filters, vol, dest) {
      var g = gain(vol, n), head = filters.length ? filters[0] : g;
      if (filters.length) { chain(filters.concat([g])); }
      loopSrc(src, head, n); g.connect(dest || out); return g;
    }
    if (kind === 'rain') {
      var hiss = layer('pink', [filt('highpass', 420, .5, n), filt('lowpass', 6200, .4, n)], .34);
      wander(hiss.gain, .24, .42, 3, n);
      layer('brown', [filt('lowpass', 420, .7, n)], .55);
      var patter = gain(1, n); patter.connect(out); patter.connect(wet);
      every(28, function () {
        var k = Math.random() * 3 | 0;
        for (var i = 0; i < k; i++) grain(patter, 1800 + Math.random() * 5200, 6 + Math.random() * 8, .035 + Math.random() * .05, .012 + Math.random() * .03, Math.random() * 1.6 - .8);
        if (Math.random() < .045) blip(patter, 900 + Math.random() * 900, 520 + Math.random() * 300, .05, .09, Math.random() * 1.4 - .7); // drips from leaves
      }, n);
      every(1000, function () { if (Math.random() < .018) { // distant thunder
        var g = gain(0, n), t = AC.currentTime; chain([g]); var s = AC.createBufferSource(); s.buffer = noise('brown'); var lp = filt('lowpass', 110, .8, n);
        s.connect(lp); lp.connect(g); g.connect(out); g.connect(wet);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9, t + 1.2); g.gain.exponentialRampToValueAtTime(.0001, t + 6); s.start(t, Math.random() * 2, 6.2);
      } }, n);
    } else if (kind === 'forest') {
      // light breeze in the canopy, birds by day, crickets at night
      var air = layer('pink', [filt('bandpass', 700, .6, n)], .16); wander(air.gain, .08, .2, 4, n);
      var leaves = layer('white', [filt('highpass', 3200, .5, n)], .025); wander(leaves.gain, .005, .04, 2.5, n);
      var life = gain(1, n); life.connect(out); life.connect(wet);
      every(260, function () {
        if (isNight()) {
          if (Math.random() < .55) { var f = 4300 + Math.random() * 500, p = Math.random() * 1.4 - .7; for (var j = 0; j < 3; j++) setTimeout(function () { blip(life, f, f * .99, .018, .035, p, 'triangle'); }, j * 55); }
        } else if (Math.random() < .09) {
          // a bird phrase: 2–6 quick syllables
          var base = 2200 + Math.random() * 2400, syl = 2 + (Math.random() * 5 | 0), pp = Math.random() * 1.6 - .8, up = Math.random() < .5;
          for (var s2 = 0; s2 < syl; s2++) (function (k) { setTimeout(function () { var a = base * (1 + (Math.random() - .5) * .25); blip(life, up ? a : a * 1.35, up ? a * 1.4 : a, .03 + Math.random() * .025, .06 + Math.random() * .07, pp); }, k * (70 + Math.random() * 60)); })(s2);
        }
      }, n);
    } else if (kind === 'stream') {
      layer('pink', [filt('lowpass', 1700, .6, n)], .42);
      var bright = layer('white', [filt('bandpass', 2400, .9, n)], .05); wander(bright.gain, .02, .08, 1.2, n);
      var water = gain(1, n); water.connect(out); water.connect(wet);
      every(35, function () { var k = Math.random() * 2.2 | 0; for (var i = 0; i < k; i++) { var f = 320 + Math.random() * 650; blip(water, f, f * (1.5 + Math.random()), .028 + Math.random() * .03, .03 + Math.random() * .03, Math.random() * 1.6 - .8); } }, n);
    } else if (kind === 'wind') {
      var low = layer('brown', [filt('bandpass', 380, .7, n)], .9), high = layer('pink', [filt('bandpass', 1100, 1.4, n)], .18);
      wander(low.gain, .45, 1.15, 3.2, n); wander(high.gain, .06, .3, 2.2, n);
      var bp = n.filter(function (x) { return x.frequency; })[1]; if (bp) wander(bp.frequency, 700, 1700, 2.6, n);
      var rustle = layer('white', [filt('highpass', 2600, .5, n)], .0); wander(rustle.gain, 0, .05, 1.6, n);
      var whistle = AC.createOscillator(), wg = gain(0, n); whistle.type = 'sine'; whistle.frequency.value = 620; whistle.connect(wg); wg.connect(wet); whistle.start(); n.push(whistle);
      wander(whistle.frequency, 480, 900, 3, n); wander(wg.gain, 0, .012, 4, n);
    } else if (kind === 'hearth') {
      var roar = layer('brown', [filt('lowpass', 260, .7, n)], .85); wander(roar.gain, .6, 1, 1.4, n);
      var hissF = layer('white', [filt('highpass', 3600, .5, n)], .02); wander(hissF.gain, .008, .035, .5, n);
      var crack = gain(1, n); crack.connect(out); crack.connect(wet);
      every(70, function () {
        if (Math.random() < .28) grain(crack, 1200 + Math.random() * 3500, 1.5, .06 + Math.random() * .12, .004 + Math.random() * .012, Math.random() * 1.2 - .6, 'highpass');
        if (Math.random() < .03) grain(crack, 500 + Math.random() * 400, 3, .18, .05, Math.random() * .8 - .4); // a log pops
      }, n);
    } else if (kind === 'brown') {
      layer('brown', [filt('lowpass', 900, .6, n)], .7);
    }
    return n;
  }
  function stopBed() {
    if (!bed || !AC) return;
    var b = bed; bed = null;
    master.gain.cancelScheduledValues(AC.currentTime);
    master.gain.setTargetAtTime(0, AC.currentTime, .3);
    setTimeout(function () { b.nodes.forEach(function (x) { try { x.stop ? x.stop() : x.disconnect(); } catch (e) {} }); }, 1500);
  }
  function startBed(kind) {
    if (kind === 'deep') kind = 'brown';
    if (bed && bed.kind === kind) return;
    stopBed();
    if (kind === 'off' || !ctx()) return;
    var out = AC.createGain(); out.connect(master);
    var send = AC.createGain(); send.gain.value = 1; send.connect(verb);
    var nodes = buildBed(kind, out, send); nodes.push(out, send);
    bed = { kind: kind, nodes: nodes };
    master.gain.cancelScheduledValues(AC.currentTime);
    master.gain.setTargetAtTime(S.cfg.vol * .75, AC.currentTime, .8);
  }
  function setVol(v) { S.cfg.vol = v; if (AC && bed) master.gain.setTargetAtTime(v * .75, AC.currentTime, .1); }
  function bell(kind) {
    if (!S.cfg.chime || !ctx()) return;
    var notes = kind === 'focus' ? [659.25, 783.99, 1046.5] : kind === 'done' ? [523.25, 659.25, 783.99, 1046.5] : [1046.5, 783.99, 659.25];
    notes.forEach(function (fq, i) {
      var t = AC.currentTime + i * .22;
      [1, 2.76, 5.4].forEach(function (h, j) {
        var o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = fq * h;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime([.16, .05, .02][j], t + .015);
        g.gain.exponentialRampToValueAtTime(.0001, t + 2.6 - j * .6);
        o.connect(g); g.connect(comp); g.connect(verb); o.start(t); o.stop(t + 2.8);
      });
    });
  }

  /* ---------------- wake lock & notifications ---------------- */
  var lock = null;
  function wake(on) {
    if (!('wakeLock' in navigator)) return;
    if (on && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () {});
    if (!on && lock) { lock.release().catch(function () {}); lock = null; }
  }
  function notify(text) {
    if (!S.cfg.notify || !document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    try { new Notification('Testoo · Focus', { body: text, tag: 'testoo-focus', silent: true }); } catch (e) {}
  }


  function tone(freqs, dur, type, vol) {
    if (!ctx()) return;
    var t = AC.currentTime;
    freqs.forEach(function (f, i) {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f[0], t + i * .09); if (f[1]) o.frequency.exponentialRampToValueAtTime(f[1], t + i * .09 + dur);
      g.gain.setValueAtTime(0.0001, t + i * .09); g.gain.exponentialRampToValueAtTime(vol || .12, t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * .09 + dur);
      o.connect(g); g.connect(comp || AC.destination); o.start(t + i * .09); o.stop(t + i * .09 + dur + .05);
    });
  }
  function plantSound() { if (S.cfg.chime) tone([[320, 520], [480, 760]], .35, 'triangle', .09); }
  function wiltSound() { if (S.cfg.chime) tone([[440, 220], [330, 150]], .9, 'sine', .1); }
  function dewSound() { if (S.cfg.chime) tone([[1400, 2100], [1800, 2600]], .18, 'sine', .06); }

  /* ---------------- engine ---------------- */
  var view = 'setup', open = false, ticker = null, baseTitle = document.title, lastFocus = null, noteIdx = 0, lineIdx = 0;
  var dial = $('[data-dial]', sky), plantBox = $('[data-plant]', sky), arc = $('[data-arc]', sky);
  var shownSpecies = null;

  function mountPlant(id) {
    if (shownSpecies === id && plantBox.firstChild) return;
    shownSpecies = id;
    plantBox.innerHTML = plantSVG(SP[id] || SPECIES[0]);
    plantBox.classList.remove('is-wilted', 'is-bloomed');
  }

  function newRun() {
    var tot = durOf('focus');
    S.run = { phase: 'focus', round: 1, total: tot, left: tot, endsAt: 0, running: false, focused: 0, blooms: 0, species: S.cfg.species, subject: S.cfg.subject, seen: Date.now() };
  }
  function remaining() { var r = S.run; return r.running ? r.endsAt - Date.now() : r.left; }
  function start() {
    var r = S.run; if (!r || r.running) return;
    r.endsAt = Date.now() + r.left; r.running = true; r.seen = Date.now(); save();
    startBed(S.cfg.sound); wake(open); loop(); paint();
  }
  function pause() {
    var r = S.run; if (!r || !r.running || r.phase === 'focus') return; // a growing flower can't be paused
    r.left = Math.max(0, r.endsAt - Date.now()); r.running = false; save();
    stopBed(); wake(false); paint();
  }
  function toggle() { if (!S.run) return; ctx(); if (S.run.choosing) return chooseBreak(pickChoice); if (S.run.phase === 'focus') return; S.run.running ? pause() : start(); }

  function plant() {
    ctx();
    if (S.owned.indexOf(S.cfg.species) < 0) S.cfg.species = 'jasmine';
    newRun(); save();
    mountPlant(S.cfg.species);
    setView('run'); start();
    plantSound();
    var g = G();
    if (g && !calm.matches) {
      g.fromTo($('.p-seed', plantBox), { y: -120, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'bounce.out' });
      g.fromTo(dial, { scale: .96 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.5)' });
    }
    lineIdx = Math.floor(Math.random() * LINES.length);
    say('Planted a ' + SP[S.cfg.species].name.toLowerCase() + ' for ' + S.cfg.min + ' minutes.');
  }

  function reward(min) { return Math.max(1, Math.round(min / 5)); }

  function finishPhase(skipped) {
    var r = S.run, wasRunning = r.running;
    if (openSheetName === 'giveup') closeSheet(true);
    if (r.phase === 'focus') {
      var spent = Math.round(r.total / 60000);
      addLog(spent); r.focused += spent; r.blooms += 1;
      var drops = reward(spent);
      S.dew += drops; r.dewGot = (r.dewGot || 0) + drops;
      var entry = { t: Date.now(), sp: r.species, min: spent, subj: r.subject || null, ok: true };
      S.garden.push(entry); if (S.garden.length > 1500) S.garden.shift();
      save();
      celebrate(entry, drops);
    }
    var next, msg;
    if (r.phase === 'focus') {
      if (r.round >= S.cfg.n) { if (S.cfg.n === 1) return complete(); next = 'long'; msg = 'Round ' + r.round + ' bloomed. Time for a long break.'; }
      else { next = 'break'; msg = 'Round ' + r.round + ' bloomed. Take a short break.'; }
    } else if (r.phase === 'break') {
      next = 'focus'; r.round += 1; msg = 'Break over. Round ' + r.round + ' of ' + S.cfg.n + ': plant again.';
    } else return complete();
    r.phase = next; r.total = r.left = durOf(next); r.running = false;
    noteIdx = (noteIdx + 1) % 4;
    if (!skipped) { bell(next === 'focus' ? 'focus' : 'break'); notify(msg); try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) {} }
    say(msg);
    if (next !== 'focus') {
      r.choosing = true; save();
      stopBed(); wake(false);
      if (!open) show(); else setView('run');
      setTimeout(openPicker, calm.matches ? 0 : 3500);
      return;
    }
    // a new round: a fresh seed of the same species
    shownSpecies = null; mountPlant(r.species); r.seen = Date.now();
    save();
    if (S.cfg.auto && (wasRunning || skipped)) { start(); plantSound(); } else { stopBed(); wake(false); paint(); }
  }
  function complete() {
    var r = S.run, mins = r.focused, n = r.blooms, sp = SP[r.species], dewGot = r.dewGot || 0, subj = r.subject;
    S.run = null; save(); closePicker();
    stopBed(); wake(false); stopLoop();
    bell('done'); notify('Session complete: ' + mins + ' minutes of focus.');
    var wasOpen = open;
    if (!open) show();
    setTimeout(function () {
      showResult(true, sp, n === 1 ? 'Your ' + sp.name.toLowerCase() + ' bloomed' : n + ' flowers bloomed',
        n === 1 ? 'Pressed into your garden, and growing on the big tree now.' : 'Pressed into your garden. They are on the big tree now.', { min: mins, dew: dewGot, rounds: n, subj: subj });
    }, wasOpen && !calm.matches ? 3500 : 0);
    say('Session complete.');
    paint();
  }
  function wilt(reason) {
    var r = S.run; if (!r || r.phase !== 'focus') return;
    var sp = SP[r.species], spentMs = r.total - Math.max(0, remaining());
    addLog(Math.floor(spentMs / 60000));
    S.garden.push({ t: Date.now(), sp: r.species, min: Math.floor(spentMs / 60000), subj: r.subject || null, ok: false });
    S.run = null; save(); closePicker();
    stopBed(); wake(false); stopLoop();
    wiltSound();
    plantBox.classList.add('is-wilted');
    sky.dataset.wilting = '';
    setTimeout(function () { delete sky.dataset.wilting; }, calm.matches ? 0 : 1900);
    var g = G();
    if (g && !calm.matches) {
      var pets = $$('.p-pet', plantBox);
      g.to($('.p-all', plantBox), { rotation: 12, transformOrigin: '100px 200px', duration: 1.4, ease: 'power2.inOut' });
      g.to($('.p-head', plantBox), { rotation: 46, duration: 1.4, ease: 'power2.inOut' });
      pets.forEach(function (p, i) { if (i % 2) g.to(p, { y: 60 + Math.random() * 40, x: (Math.random() - .5) * 50, rotation: (Math.random() - .5) * 120, opacity: 0, duration: 1.6 + Math.random(), delay: .4 + Math.random() * .6, ease: 'power1.in' }); });
    }
    notify('Your ' + sp.name.toLowerCase() + ' wilted.');
    setTimeout(function () {
      showResult(false, sp, 'Your ' + sp.name.toLowerCase() + ' wilted', reason || 'It needed you here a little longer. Plant another and stay with it.', { min: Math.floor(spentMs / 60000), subj: r.subject });
    }, calm.matches ? 0 : 1800);
    say('The flower wilted.');
    paint();
  }

  /* ---------------- leaving the page ---------------- */
  var awayAt = 0, readingPass = false;
  document.addEventListener('click', function (e) {
    // opening one of our books in Drive is studying, not leaving
    var a = e.target.closest && e.target.closest('a[href*="drive.google.com"]');
    if (a) readingPass = true;
  }, true);
  document.addEventListener('visibilitychange', function () {
    var r = S.run;
    if (document.hidden) {
      if (lock) wake(false);
      if (r && r.phase === 'focus' && r.running && S.cfg.strict && !readingPass) {
        awayAt = Date.now();
        notify('Come back within 10 seconds or your ' + SP[r.species].name.toLowerCase() + ' wilts.');
      }
    } else {
      if (r && r.phase === 'focus' && r.running && awayAt) {
        var away = Date.now() - awayAt;
        if (away > GRACE && r.endsAt - awayAt > GRACE) { awayAt = 0; if (!open) show(); return wilt('You left the page for ' + Math.round(away / 1000) + ' seconds during deep focus.'); }
        if (away > 1500) toast('Phew — your flower held on.');
      }
      awayAt = 0; readingPass = false;
      if (S.run && S.run.running && open) wake(true);
      tick();
    }
  });

  /* ---------------- break picker ---------------- */
  var PICK = { break: [3, 5, 10, 15, 20], long: [15, 20, 25, 30, 45] }, pickTimer = null, pickChoice = 0;
  function openPicker() {
    var r = S.run; if (!r || !r.choosing) return;
    var opts = PICK[r.phase].slice(), def = r.phase === 'break' ? S.cfg.b : S.cfg.l;
    if (opts.indexOf(def) < 0) { opts.push(def); opts.sort(function (a, b) { return a - b; }); }
    pickChoice = def;
    $('[data-pick-flower]', sky).innerHTML = miniFlower(SP[r.species], 64);
    $('[data-pick-kicker]', sky).textContent = 'Round ' + r.round + ' bloomed · ' + (r.phase === 'long' ? 'the long night' : 'night is falling');
    opts = opts.filter(function (m, i) { return opts.indexOf(m) === i; }).sort(function (x, y) { return x - y; });
    var mx = opts[opts.length - 1];
    $('[data-pick-chips]', sky).innerHTML = opts.map(function (m) {
      // longer nights show a fuller moon
      var f = m / mx, sh = (1 - f) * 100;
      return '<button type="button" class="moon" role="radio" data-pick-min="' + m + '" aria-checked="' + (m === def) + '" aria-label="' + m + ' minutes" style="--shade:' + sh.toFixed(0) + '"><span class="moon__disc"></span><b>' + m + '</b><small>min</small></button>';
    }).join('');
    sky.dataset.choosing = '';
    $('[data-pick]', sky).hidden = false;
    clearInterval(pickTimer);
    if (S.cfg.auto) {
      var left = 20;
      var tickPick = function () { $('[data-pick-note]', sky).textContent = 'Starts by itself in ' + left + ' s'; if (left-- <= 0) chooseBreak(pickChoice); };
      tickPick(); pickTimer = setInterval(tickPick, 1000);
    } else $('[data-pick-note]', sky).textContent = '';
    paintPick(); paint();
    setTimeout(function () { var b = sky.querySelector('[data-pick-min][aria-checked=true]'); b && b.focus({ preventScroll: true }); }, 40);
  }
  function paintPick() {
    $$('[data-pick-min]', sky).forEach(function (b) { b.setAttribute('aria-checked', String(+b.dataset.pickMin === pickChoice)); });
    $('[data-pick-label]', sky).textContent = 'Start a ' + pickChoice + '-minute break';
  }
  function closePicker() { clearInterval(pickTimer); pickTimer = null; delete sky.dataset.choosing; $('[data-pick]', sky).hidden = true; }
  function chooseBreak(min) {
    var r = S.run; if (!r || !r.choosing) return closePicker();
    closePicker();
    r.choosing = false; r.total = r.left = min * 60000;
    if (r.phase === 'break') S.cfg.b = min; else S.cfg.l = min;
    save(); ctx(); start();
    say(min + '-minute break started.');
  }
  function adjustBreak(d) {
    var r = S.run; if (!r || r.phase === 'focus') return;
    var add = d * 60000, left = remaining();
    if (left + add < 60000) add = 60000 - left;
    r.total = Math.max(60000, r.total + add);
    if (r.running) r.endsAt += add; else r.left += add;
    save(); paint(); say('Break: ' + fmt(remaining()) + ' left.');
  }

  /* ---------------- celebration: the flower flies to the tree ---------------- */
  function celebrate(entry, drops) {
    var g = G();
    sky.dataset.celebrate = '';
    setTimeout(function () { delete sky.dataset.celebrate; paint(); }, calm.matches ? 0 : 3400);
    if (!open) { renderCanopy(entry); setTimeout(function () { popCanopy(entry.t); }, 300); paintDew(); return; }
    plantBox.classList.add('is-bloomed');
    renderCanopy(entry);
    var idx = weekBlooms().length - 1, spot = CANOPY[idx % CANOPY.length];
    var target = canopyScreen(spot), svg = $('.plant', plantBox);
    if (!g || calm.matches || !svg) { dewSound(); floatText('+' + drops, true); paintDew(true); popCanopy(entry.t); return; }

    var head = $('.p-head', svg), bloomG = $('.p-bloom', svg), breathe = $('.p-breathe', svg), aura = $('.p-aura', svg), glow = $('.p-glow', svg), raysG = $('.p-rays', svg);
    var tl = g.timeline();
    // 1. the flower gathers itself, then opens wide with a burst of light
    tl.to(breathe, { scale: .82, rotation: -10, duration: .35, ease: 'power2.in', transformOrigin: '0 0' })
      .to(breathe, { scale: 1.22, rotation: 8, duration: .55, ease: 'back.out(3)' })
      .add(function () { burst(); dewSound(); floatText('+' + drops, true); paintDew(true); })
      .fromTo(aura, { opacity: .55 }, { opacity: 1, duration: .25 }, '<')
      .fromTo(glow, { attr: { r: 30 } }, { attr: { r: 96 }, duration: 1.1, ease: 'power2.out' }, '<')
      .fromTo(raysG, { rotation: 0, scale: .6, transformOrigin: '0 0' }, { rotation: 40, scale: 1.25, duration: 1.4, ease: 'power1.out' }, '<')
      .to(breathe, { scale: 1, rotation: 0, duration: .9, ease: 'elastic.out(1,.45)' }, '-=1')
      .to(aura, { opacity: .45, duration: .6 }, '-=.4');
    if (!target) return;
    // 2. a copy lifts off and flies along a curve to its place on the canopy
    tl.add(function () {
      var hb = head.getBoundingClientRect();
      var sx = hb.left + hb.width / 2, sy = hb.top + hb.height / 2, ex = target.x, ey = target.y;
      var cx = (sx + ex) / 2 + (ex > sx ? -120 : 120), cy = Math.min(sy, ey) - 220;
      var fly = el('div', 'bloom__fly', miniFlower(SP[entry.sp], 70));
      fly.style.left = (sx - 35) + 'px'; fly.style.top = (sy - 35) + 'px';
      document.body.appendChild(fly);
      g.to(bloomG, { opacity: .25, duration: .4 });
      var o = { t: 0 }, lastSpark = 0;
      g.to(o, { t: 1, duration: 1.9, ease: 'power2.inOut', onUpdate: function () {
        var t = o.t, u = 1 - t;
        var x = u * u * sx + 2 * u * t * cx + t * t * ex, y = u * u * sy + 2 * u * t * cy + t * t * ey;
        var sc = 1 - .66 * t + Math.sin(t * Math.PI) * .25;
        fly.style.transform = 'translate(' + (x - sx).toFixed(1) + 'px,' + (y - sy).toFixed(1) + 'px) rotate(' + (t * 400).toFixed(0) + 'deg) scale(' + sc.toFixed(3) + ')';
        if (t - lastSpark > .025) { lastSpark = t; spark(x, y); }
      }, onComplete: function () {
        fly.remove(); popCanopy(entry.t); ripple(ex, ey);
        g.to(bloomG, { opacity: 1, duration: .5 });
      } });
    }, '-=.3');
  }
  function spark(x, y) {
    var s2 = el('i', 'bloom__spark'); s2.style.left = x + 'px'; s2.style.top = y + 'px';
    s2.style.setProperty('--x', ((Math.random() - .5) * 18).toFixed(0) + 'px');
    document.body.appendChild(s2); setTimeout(function () { s2.remove(); }, 1000);
  }
  function ripple(x, y) {
    var r = el('i', 'bloom__ripple'); r.style.left = x + 'px'; r.style.top = y + 'px';
    document.body.appendChild(r); setTimeout(function () { r.remove(); }, 1200);
  }
  function burst() {
    var fx = $('[data-fx]', sky), r = dial.getBoundingClientRect();
    if (calm.matches || !r.width) return;
    var cols = ['#ffe08a', '#a9c15a', '#fff7e2', '#f0b452'];
    for (var i = 0; i < 26; i++) {
      var p = el('i', 'bloom__petal');
      p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height * .42) + 'px';
      p.style.setProperty('--c', cols[i % 4]);
      var a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 170;
      p.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px'); p.style.setProperty('--y', (Math.sin(a) * d - 40).toFixed(0) + 'px');
      p.style.setProperty('--r', (Math.random() * 540 - 270).toFixed(0) + 'deg');
      fx.appendChild(p); setTimeout(function (n) { n.remove(); }.bind(null, p), 1500);
    }
  }
  function floatText(t, dew) {
    var n = el('div', 'bloom__float', (dew ? ICON.drop : '') + '<b>' + esc(t) + '</b>');
    var r = dial.getBoundingClientRect();
    n.style.left = (r.left + r.width / 2) + 'px'; n.style.top = (r.top + r.height * .25) + 'px';
    document.body.appendChild(n); setTimeout(function () { n.remove(); }, 2200);
  }
  var toastT = null;
  function toast(t) {
    var n = $('[data-toast]', sky); n.innerHTML = '<span>' + ICON.leaf + esc(t) + '</span>'; n.hidden = false;
    n.style.animation = 'none'; void n.offsetWidth; n.style.animation = '';
    clearTimeout(toastT); toastT = setTimeout(function () { n.hidden = true; }, 3200);
    if (!open) say(t);
  }

  function showResult(ok, sp, h, p, meta) {
    meta = meta || {};
    var art = $('[data-result-art]', sky);
    art.innerHTML = miniFlower(sp, 150);
    $('[data-result]', sky).classList.toggle('is-wilted', !ok);
    $('[data-result-h]', sky).textContent = h;
    $('[data-result-p]', sky).textContent = p;
    $('[data-result-latin]', sky).textContent = sp.latin || '';
    var d = new Date();
    $('[data-result-stamp]', sky).innerHTML = ok ? '<b>' + d.getDate() + '</b><span>' + d.toLocaleDateString('en', { month: 'short' }) + '</span><small>' + d.getFullYear() + '</small>' : '<b class="is-word">Wilted</b>';
    var facts = [];
    if (meta.min > 0) facts.push('<li><b>' + meta.min + '</b><span>minutes</span></li>');
    if (meta.dew) facts.push('<li><b>' + ICON.drop + meta.dew + '</b><span>dew</span></li>');
    if (meta.rounds > 1) facts.push('<li><b>' + meta.rounds + '</b><span>rounds</span></li>');
    if (meta.subj) facts.push('<li><b class="is-text">' + esc(meta.subj) + '</b><span>subject</span></li>');
    $('[data-result-facts]', sky).innerHTML = facts.join('');
    sky.dataset.result = ok ? 'bloom' : 'wilt';
    setView('result');
  }

  /* ---------------- the canopy: this week's flowers on the big tree ---------------- */
  var flora = el('div', 'flora');
  flora.setAttribute('aria-hidden', 'true');
  (document.querySelector('[data-stage]') || document.body).appendChild(flora);
  function weekBlooms() {
    var since = Date.now() - 7 * 864e5;
    return S.garden.filter(function (e) { return e.ok && e.t >= since; });
  }
  function renderCanopy(fresh) {
    var list = weekBlooms().slice(-CANOPY.length);
    flora.innerHTML = list.map(function (e, i) {
      var p = CANOPY[i], sp = SP[e.sp] || SPECIES[0], d = new Date(e.t);
      return '<span class="flora__f' + (fresh && e.t === fresh.t ? ' is-new' : '') + '" data-t="' + e.t + '" style="left:' + p[0] + 'px;top:' + p[1] + 'px;--d:' + (-(i * 0.73) % 5).toFixed(2) + 's" title="' + esc(sp.name + ' · ' + (e.subj || 'Focus') + ' · ' + e.min + ' min · ' + d.toLocaleDateString(undefined, { weekday: 'short' })) + '">' + miniFlower(sp, 44) + '</span>';
    }).join('');
  }
  function popCanopy(t) {
    var f = flora.querySelector('[data-t="' + t + '"]'); if (!f) return;
    f.classList.remove('is-new'); f.classList.add('is-pop');
    setTimeout(function () { f.classList.remove('is-pop'); }, 1200);
  }
  function canopyScreen(p) {
    var app = window.__testoo; if (!app || !app.pixi) return null;
    var root = app.pixi.sceneRoot, host = flora.parentNode.getBoundingClientRect();
    return { x: host.left + p[0] * root.scale.x + root.position.x, y: host.top + p[1] * root.scale.y + root.position.y };
  }
  var lastCam = '';
  function trackCamera() {
    var app = window.__testoo;
    if (app && app.pixi && app.pixi.sceneRoot) {
      var r = app.pixi.sceneRoot, key = r.position.x.toFixed(1) + ',' + r.position.y.toFixed(1) + ',' + r.scale.x.toFixed(4);
      if (key !== lastCam) { lastCam = key; flora.style.transform = 'translate(' + r.position.x.toFixed(1) + 'px,' + r.position.y.toFixed(1) + 'px) scale(' + r.scale.x.toFixed(4) + ')'; }
    }
    requestAnimationFrame(trackCamera);
  }
  requestAnimationFrame(trackCamera);

  /* ---------------- garden view (the Forest page) ---------------- */
  function gardenHTML() {
    var ok = S.garden.filter(function (e) { return e.ok; }), dead = S.garden.length - ok.length;
    var mins = ok.reduce(function (a, e) { return a + e.min; }, 0);
    var streak = 0, d0 = new Date();
    var dayHas = function (d) { var a = new Date(d); a.setHours(0, 0, 0, 0); var b = a.getTime() + 864e5; return ok.some(function (e) { return e.t >= a.getTime() && e.t < b; }); };
    if (!dayHas(d0)) d0.setDate(d0.getDate() - 1);
    while (dayHas(d0)) { streak++; d0.setDate(d0.getDate() - 1); }
    var counts = {}; ok.forEach(function (e) { counts[e.sp] = (counts[e.sp] || 0) + 1; });
    var fav = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var favSp = SP[fav] || SP[S.cfg.species] || SPECIES[0];

    // left page: the leather cover with the numbers engraved
    var html = '<div class="herb"><aside class="herb__cover" style="--tint:' + favSp.fill2 + '">' +
      '<div class="herb__orn" aria-hidden="true"></div>' +
      '<p class="herb__kick">The herbarium of</p><h3>Your focus</h3>' +
      '<div class="herb__emblem" aria-hidden="true">' + miniFlower(favSp, 84) + '</div>' +
      '<div class="herb__big"><b>' + ok.length + '</b><span>' + (ok.length === 1 ? 'bloom' : 'blooms') + '</span></div>' +
      '<ul class="herb__facts">' +
        '<li><b>' + (mins >= 120 ? (mins / 60).toFixed(1) + '<small>h</small>' : mins + '<small>m</small>') + '</b><span>focused</span></li>' +
        '<li><b>' + streak + '</b><span>day streak</span></li>' +
        '<li><b>' + S.dew + '</b><span>dew</span></li>' +
        '<li><b>' + dead + '</b><span>wilted</span></li>' +
      '</ul>' +
      '<p class="herb__motto">“Roots grow in silence.”</p>' +
    '</aside><section class="herb__page">';

    // this week: seven pots on a wooden shelf
    html += '<h4 class="herb__h"><span>This week</span></h4><div class="shelf">';
    var weekMax = 1, days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      var a = d.getTime(), b = a + 864e5, day = S.garden.filter(function (e) { return e.t >= a && e.t < b; });
      var m = day.filter(function (e) { return e.ok; }).reduce(function (s2, e) { return s2 + e.min; }, 0);
      weekMax = Math.max(weekMax, m); days.push({ d: d, day: day, m: m, today: i === 0 });
    }
    days.forEach(function (x) {
      var fl = x.day.slice(-7);
      html += '<div class="pot' + (x.today ? ' is-today' : '') + '"><div class="pot__bunch">' +
        (fl.length ? fl.map(function (e, k) {
          var ang = (k - (fl.length - 1) / 2) * 13, len = 26 + (k % 3) * 9;
          return '<span class="pot__stem' + (e.ok ? '' : ' is-wilted') + '" style="--a:' + ang.toFixed(0) + 'deg;--l:' + len + 'px"><i>' + miniFlower(SP[e.sp] || SPECIES[0], 24) + '</i></span>';
        }).join('') : '<span class="pot__seed"></span>') +
        '</div><svg class="pot__clay" viewBox="0 0 60 42" aria-hidden="true"><path d="M4 4h52l-3 7H7z" fill="#c8693f"/><path d="M8 11h44l-6 29H14z" fill="url(#potG)"/><path d="M4 4h52" stroke="#e8956b" stroke-width="1.4"/></svg><span class="pot__plank" aria-hidden="true"></span>' +
        '<b>' + x.d.toLocaleDateString('en', { weekday: 'short' }) + '</b><small>' + (x.m ? x.m + ' min' : '—') + '</small></div>';
    });
    html += '</div><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="potG" x1="0" x2="1"><stop offset="0" stop-color="#a24f2c"/><stop offset=".45" stop-color="#cf7646"/><stop offset="1" stop-color="#8e4324"/></linearGradient></defs></svg>';

    // time by subject: vines that grow longer with time
    var bySub = {};
    ok.forEach(function (e) { var k = e.subj || 'No subject'; bySub[k] = (bySub[k] || 0) + e.min; });
    var subs = Object.keys(bySub).sort(function (x, y) { return bySub[y] - bySub[x]; }), top = subs.length ? bySub[subs[0]] : 1;
    if (subs.length) {
      html += '<h4 class="herb__h"><span>Time by subject</span></h4><ul class="vines">' + subs.slice(0, 6).map(function (k) {
        var i2 = SUBJECTS.indexOf(k);
        return '<li style="--c:' + (i2 >= 0 ? MARK[i2 % MARK.length] : '#8a7258') + '"><span class="vines__name">' + esc(k) + '</span><span class="vines__track"><i style="--w:' + Math.max(6, Math.round(bySub[k] / top * 100)) + '%"></i></span><b>' + (bySub[k] >= 120 ? (bySub[k] / 60).toFixed(1) + ' h' : bySub[k] + ' min') + '</b></li>';
      }).join('') + '</ul>';
    }

    // specimens: pressed flowers with museum labels
    html += '<h4 class="herb__h"><span>Specimens</span></h4><div class="specimens">' + SPECIES.map(function (sp, k) {
      var n = counts[sp.id] || 0, own = S.owned.indexOf(sp.id) >= 0;
      return '<div class="specimen' + (own ? '' : ' is-locked') + (n ? '' : ' is-empty') + '" style="--tilt:' + ([-1.5, 1, -.5, 1.5, -1, .5][k]) + 'deg"><span class="specimen__tape"></span>' + miniFlower(sp, 46) + '<b>' + sp.name + '</b><i>' + sp.latin + '</i><small>' + (own ? (n ? n + ' pressed' : 'Not yet grown') : 'Locked · ' + sp.price + ' dew') + '</small></div>';
    }).join('') + '</div>';
    if (!S.garden.length) html += '<p class="herb__empty">Your herbarium is waiting for its first flower. Plant a seed and stay with it.</p>';
    return html + '</section></div>';
  }

  /* ---------------- seeds (shop) ---------------- */
  function seedsHTML() {
    return SPECIES.map(function (sp, k) {
      var own = S.owned.indexOf(sp.id) >= 0, sel = S.cfg.species === sp.id, can = S.dew >= sp.price;
      return '<button type="button" class="packet' + (sel ? ' is-sel' : '') + (own ? '' : ' is-locked') + (can && !own ? ' is-affordable' : '') + '" data-seed="' + sp.id + '" aria-pressed="' + sel + '"' + (own || can ? '' : ' aria-disabled="true"') + ' style="--tint:' + sp.fill + ';--tint2:' + sp.fill2 + ';--tilt:' + ([-2, 1.5, -1, 2, -1.5, 1][k]) + 'deg">' +
        '<span class="packet__flap" aria-hidden="true"></span>' +
        '<span class="packet__no">No. ' + String(k + 1).padStart(2, '0') + '</span>' +
        '<span class="packet__art">' + miniFlower(sp, 78) + '</span>' +
        '<b class="packet__name">' + sp.name + '</b><i class="packet__latin">' + sp.latin + '</i>' +
        '<span class="packet__foot">' + (own ? (sel ? '<em>Planting</em>' : '<em>In your pouch</em>') : '<span class="packet__price">' + ICON.drop + sp.price + '</span>' + (can ? '<em>Unlock</em>' : '<em>' + (sp.price - S.dew) + ' more dew</em>')) + '</span>' +
        (own ? '' : '<span class="packet__wax" aria-hidden="true">' + ICON.lock + '</span>') +
      '</button>';
    }).join('');
  }
  function pickSeed(id) {
    var sp = SP[id]; if (!sp) return;
    if (S.owned.indexOf(id) < 0) {
      if (S.dew < sp.price) { toast('You need ' + (sp.price - S.dew) + ' more dew for the ' + sp.name.toLowerCase() + '.'); return; }
      S.dew -= sp.price; S.owned.push(id); dewSound(); toast(sp.name + ' unlocked!');
    }
    S.cfg.species = id; save();
    $('[data-seeds]', sky).innerHTML = seedsHTML();
    if (!S.run) { shownSpecies = null; mountPlant(id); previewGrowth(); }
    paint(); paintDew();
    setTimeout(closeSheet, 250);
  }

  /* ---------------- sheets ---------------- */
  var openSheetName = null;
  function openSheet(name) {
    closeSheet(true);
    if (name === 'seed') $('[data-seeds]', sky).innerHTML = seedsHTML();
    if (name === 'tag') {
      var mins = {}; S.garden.forEach(function (e) { if (e.ok && e.subj) mins[e.subj] = (mins[e.subj] || 0) + e.min; });
      $('[data-tags]', sky).innerHTML = SUBJECTS.map(function (s, k) {
        return '<button type="button" class="mark" role="radio" data-subj="' + s + '" aria-checked="' + (S.cfg.subject === s) + '" style="--c:' + MARK[k % MARK.length] + '"><span class="mark__ribbon" aria-hidden="true"></span><b>' + s + '</b><small>' + (mins[s] ? mins[s] + ' min grown' : 'Nothing yet') + '</small></button>';
      }).join('');
    }
    if (name === 'opts') paintOpts();
    if (name === 'garden') $('[data-garden]', sky).innerHTML = gardenHTML();
    var sh = $('[data-sheet="' + name + '"]', sky); if (!sh) return;
    openSheetName = name; sh.hidden = false; $('[data-scrim]', sky).hidden = false;
    var g = G();
    if (g && !calm.matches) {
      g.fromTo(sh, { y: 40, rotation: -1.5, opacity: 0, scale: .97 }, { y: 0, rotation: 0, opacity: 1, scale: 1, duration: .55, ease: 'back.out(1.4)' });
      g.fromTo(sh.querySelectorAll('.packet,.mark,.pot,.specimen,.dial,.leafswitch,.herb__facts li'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .035, ease: 'power2.out', delay: .12 });
    }
    setTimeout(function () { var f = sh.querySelector('button:not([aria-disabled=true]),input'); f && f.focus({ preventScroll: true }); }, 40);
  }
  function closeSheet(quiet) {
    if (!openSheetName) return;
    var sh = $('[data-sheet="' + openSheetName + '"]', sky); sh.hidden = true; $('[data-scrim]', sky).hidden = true;
    openSheetName = null;
    if (!quiet) { var f = $('[data-plant-btn]', sky); f && !f.hidden && f.focus({ preventScroll: true }); }
  }
  function paintOpts() {
    ['n', 'b', 'l'].forEach(function (k) { $('[data-val="' + k + '"]', sky).textContent = S.cfg[k]; });
    $$('[data-sw]', sky).forEach(function (i) { i.checked = !!S.cfg[i.dataset.sw]; });
  }

  /* ---------------- the ring (drag to set minutes) ---------------- */
  var dragging = false;
  function angleToMin(clientX, clientY) {
    var r = dial.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var a = Math.atan2(clientX - cx, -(clientY - cy)); if (a < 0) a += Math.PI * 2;
    return clamp(Math.round(a / (Math.PI * 2) * 24) * 5, 5, 120) || 120;
  }
  function setMinutes(m) {
    if (S.run) return;
    m = clamp(m, 5, 120);
    if (m === S.cfg.min) return;
    S.cfg.min = m; save(); paint(); previewGrowth();
    try { navigator.vibrate && navigator.vibrate(4); } catch (e) {}
  }
  dial.addEventListener('pointerdown', function (e) {
    if (S.run) return;
    var r = dial.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) / (r.width / 2);
    if (d < .78 && !e.target.closest('[data-knob]')) return; // the middle is for the seed button
    dragging = true; dial.setPointerCapture(e.pointerId); setMinutes(angleToMin(e.clientX, e.clientY)); e.preventDefault();
  });
  dial.addEventListener('pointermove', function (e) { if (dragging) setMinutes(angleToMin(e.clientX, e.clientY)); });
  dial.addEventListener('pointerup', function () { dragging = false; });
  dial.addEventListener('pointercancel', function () { dragging = false; });
  $('[data-knob]', sky).addEventListener('keydown', function (e) {
    var d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 15, PageDown: -15 }[e.key];
    if (e.key === 'Home') d = 5 - S.cfg.min; if (e.key === 'End') d = 120 - S.cfg.min;
    if (d) { e.preventDefault(); setMinutes(S.cfg.min + d); }
  });
  // in setup the pot shows a preview of the grown flower, sized by the length you pick
  function previewGrowth() { if (!S.run && view === 'setup') setGrowth(plantBox, 1); }

  /* ---------------- paint ---------------- */
  function loop() { if (!ticker) ticker = setInterval(tick, 250); tick(); }
  function stopLoop() { clearInterval(ticker); ticker = null; document.title = baseTitle; }
  function tick() {
    var r = S.run;
    if (!r) return stopLoop();
    if (r.running) { r.seen = Date.now(); if (Date.now() % 5000 < 260) save(); }
    if (r.running && r.endsAt - Date.now() <= 0 && !r.choosing) return finishPhase(false);
    paint();
  }
  function paintDew(bump) {
    $('[data-dew]', sky).textContent = S.dew;
    var g = G(); if (bump && g && !calm.matches) g.fromTo('.sky__dew', { scale: 1.25 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.4)' });
  }
  function paint() {
    var r = S.run, active = !!r, c = S.cfg;
    var phase = active ? r.phase : 'focus';
    var total = active ? r.total : c.min * 60000, left = active ? remaining() : total;
    var p = active ? clamp(1 - left / total, 0, 1) : 0, t = fmt(left);
    var running = active && r.running;
    var sp = SP[active ? r.species : c.species] || SPECIES[0];

    sky.dataset.phase = phase;
    sky.dataset.state = !active ? 'idle' : phase === 'focus' ? 'growing' : 'resting';
    // living sky: focus is a day, a break is the night
    window.__skyState = active ? { mode: phase === 'focus' ? 'focus' : 'break', p: r.choosing ? 0 : p } : null;
    var skyName = active && window.__skyName ? window.__skyName(window.__skyState) : '';

    $('[data-time]', sky).textContent = t;
    var subj = active ? r.subject : c.subject;
    var cel = 'celebrate' in sky.dataset, wil = 'wilting' in sky.dataset;
    if (cel || wil) {
      $('[data-kicker]', sky).textContent = cel ? 'Round complete' : 'Deep focus broken';
      $('[data-line]', sky).textContent = cel ? 'It bloomed! Watch it find its place on the tree.' : 'Your ' + (SP[shownSpecies] || sp).name.toLowerCase() + ' is wilting…';
      $('[data-time]', sky).textContent = cel ? '00:00' : '—';
      $('[data-knob]', sky).hidden = true;
      return;
    }
    $('[data-kicker]', sky).textContent = !active ? '' : phase === 'focus' ? (c.n > 1 ? 'Round ' + r.round + ' of ' + c.n : '') + (skyName ? (c.n > 1 ? ', ' : '') + skyName.charAt(0).toUpperCase() + skyName.slice(1) : '') : LABEL[phase] + (skyName ? ', ' + skyName : '');
    $('[data-line]', sky).textContent = !active ? 'Pull the vine around to set your time.' : phase === 'focus' ? LINES[lineIdx % LINES.length].replace('{f}', sp.name.toLowerCase()) : NOTES[phase][noteIdx % NOTES[phase].length];
    $('[data-seed-name]', sky).textContent = sp.name;
    $('[data-tag-name]', sky).textContent = subj || 'Pick a subject';
    $('[data-tag-open]', sky).classList.toggle('is-set', !!subj);
    $('[data-reward]', sky).innerHTML = phase === 'focus' ? ICON.drop + '<span>+' + reward(Math.round(total / 60000)) + '</span>' : '';
    $('[data-opts-sum]', sky).textContent = c.n + (c.n === 1 ? ' round' : ' rounds') + (c.n > 1 ? ', ' + c.b + '-minute breaks' : '') + (c.strict ? ', deep focus' : '');

    // ring: in setup it shows the chosen time; while growing it empties like the day passing
    var frac = active ? ((r.total ? r.total / 60000 : c.min) / 120) * (1 - p) : c.min / 120;
    arc.style.strokeDashoffset = (C_RING * (1 - frac)).toFixed(1);
    var chosen = active ? (r.total ? r.total / 60000 : c.min) : c.min, left = frac * 120;
    $$('[data-m]', sky).forEach(function (g) { var m = +g.dataset.m; g.classList.toggle('is-on', m <= chosen + .01); g.classList.toggle('is-dry', active && m > left + .01 && m <= chosen + .01); });
    var ang = (c.min / 120) * Math.PI * 2, knob = $('[data-knob]', sky);
    knob.style.setProperty('--kx', (50 + Math.sin(ang) * 45.6).toFixed(2) + '%');
    knob.style.setProperty('--ky', (50 - Math.cos(ang) * 45.6).toFixed(2) + '%');
    knob.setAttribute('aria-valuenow', c.min); knob.setAttribute('aria-valuetext', c.min + ' minutes');
    knob.hidden = active;

    // plant
    if (active && phase === 'focus') { mountPlant(r.species); setGrowth(plantBox, p); }
    var wantPollen = open && ((active && phase === 'focus' && p > .8) || (!active && view === 'setup'));
    if (wantPollen !== !!pollenT) pollen(wantPollen);
    else if (!active && view === 'setup') { mountPlant(c.species); }

    // actions
    $('[data-plant-btn]', sky).hidden = active;
    $('[data-giveup]', sky).hidden = !(active && phase === 'focus');
    $('[data-breakctl]', sky).hidden = !(active && phase !== 'focus' && !r.choosing);
    $('[data-seed-open]', sky).disabled = active;
    $('[data-tag-open]', sky).disabled = active;
    $('[data-opts-open]', sky).hidden = active;
    var play = $('[data-play]', sky);
    play.innerHTML = running ? ICON.pause : ICON.play;
    play.setAttribute('aria-label', running ? 'Pause the break' : 'Resume the break');
    var note = $('[data-note]', sky); note.hidden = true;
    if (phase !== 'focus' && active) { var cyc = (Date.now() / 1000) % 8; $('[data-breath]', sky).textContent = cyc < 4 ? 'Breathe in' : 'Breathe out'; }

    // nav + pill
    var navTime = $('[data-nav-time]', navBtn);
    navTime.hidden = !active; navTime.textContent = t;
    navBtn.dataset.phase = phase;
    navBtn.setAttribute('aria-label', active ? (phase === 'focus' ? 'Growing a ' + sp.name.toLowerCase() : LABEL[phase]) + ', ' + t + ' left' : 'Open focus');
    $('[data-ring]', navBtn).style.strokeDashoffset = (69.1 * (1 - (active ? p : 0))).toFixed(1);
    pill.hidden = !active || open;
    pill.dataset.phase = phase;
    var bk = document.querySelector('[data-bank]');
    if (bk && !bk.hidden) pill.dataset.inbank = ''; else delete pill.dataset.inbank;
    $('[data-pill-time]', pill).textContent = t;
    $('[data-pill-label]', pill).textContent = phase === 'focus' ? 'Growing · ' + sp.name : (running ? '' : 'Paused · ') + LABEL[phase];
    $('[data-pill-ring]', pill).style.strokeDashoffset = (100.5 * (1 - p)).toFixed(1);
    pill.setAttribute('aria-label', 'Open focus: ' + t + ' left');
    document.title = active && running ? t + ' · ' + (phase === 'focus' ? sp.name + ' growing' : LABEL[phase]) + ' — Testoo' : baseTitle;
  }

  function setView(v) {
    view = v; sky.dataset.view = v;
    $('[data-result]', sky).hidden = v !== 'result';
    if (v === 'setup') { shownSpecies = null; mountPlant(S.cfg.species); previewGrowth(); }
    syncPause();
  }
  function syncPause() { window.__scenePause && window.__scenePause(open && view === 'result' ? false : false); }

  /* ---------------- open / close ---------------- */
  /* the strip above the scene shows the rest of the canopy, lined up with the painting, so there is no bar */
  function fitCanopy() {
    var T = window.__testoo, cv = document.querySelector('#tree canvas'); if (!T || !T.pixi || !cv) return;
    var R = T.pixi.sceneRoot, c = cv.getBoundingClientRect(), k = R.scale.x;
    sky.style.setProperty('--cx', (c.left + R.position.x - 440 * k).toFixed(1) + 'px');
    sky.style.setProperty('--cy', (c.top + R.position.y - 192 * k).toFixed(1) + 'px');
    sky.style.setProperty('--cw', (2224 * k).toFixed(1) + 'px');
    sky.classList.add('has-canopy');
  }
  addEventListener('resize', function () { if (!sky.hidden) setTimeout(fitCanopy, 80); });
  function show() {
    setTimeout(fitCanopy, 0);
    if (open) return;
    open = true; lastFocus = document.activeElement;
    sky.hidden = false; pill.hidden = true; document.documentElement.classList.add('sky-open');
    setView(S.run ? 'run' : view === 'result' ? 'result' : 'setup');
    paintSound(); paintDew(); paint(); paintTask();
    if (S.run && S.run.running) wake(true);
    var g = G();
    if (g && !calm.matches) { g.fromTo(sky, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power2.out' }); g.fromTo(dial, { scale: .9, opacity: 0 }, { scale: 1, opacity: 1, duration: .7, ease: 'back.out(1.6)', delay: .05 }); }
    setTimeout(function () { var f = sky.querySelector(S.run ? (S.run.choosing ? '[data-pick-min][aria-checked=true]' : '[data-giveup]:not([hidden]),[data-play]') : '[data-plant-btn]'); f && f.focus({ preventScroll: true }); }, 60);
  }
  // the planner can hand Bloom a task to work on
  var taskChip = el('div', 'sky__task'); taskChip.hidden = true; sky.appendChild(taskChip);
  function paintTask() {
    var t = window.__planner && window.__planner.active ? window.__planner.active() : null;
    taskChip.hidden = !t; if (t) taskChip.innerHTML = '<span>Working on</span><b>' + esc(t.title) + '</b>';
  }
  window.__bloom = {
    open: function (subject) { if (subject && SUBJECTS.indexOf(subject) >= 0 && !S.run) { S.cfg.subject = subject; save(); } show(); paint(); paintTask(); },
    subjects: SUBJECTS.slice(), colors: MARK.slice()
  };
  function hide() {
    if (!open) return;
    open = false; sky.hidden = true; $('[data-pop]', sky).hidden = true; closeSheet(true);
    document.documentElement.classList.remove('sky-open');
    wake(false);
    if (view === 'result') setView('setup');
    paint();
    var back = S.run ? pill : (lastFocus && document.contains(lastFocus) ? lastFocus : navBtn);
    try { back.focus({ preventScroll: true }); } catch (e) {}
  }
  function paintSound() {
    $$('[data-sound]', sky).forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.sound === S.cfg.sound)); });
    $('[data-vol]', sky).value = S.cfg.vol;
    var btn = $('[data-sound-btn]', sky);
    btn.innerHTML = S.cfg.sound === 'off' ? ICON.mute : ICON.sound;
    btn.setAttribute('aria-pressed', String(S.cfg.sound !== 'off'));
  }

  /* ---------------- events ---------------- */
  navBtn.addEventListener('click', show);
  pill.addEventListener('click', show);
  $('[data-close]', sky).addEventListener('click', hide);
  // Home and Dashboard in the Testoo bar leave Bloom (the timer keeps running)
  document.addEventListener('click', function (e) { if (sky.hidden) return; var t = e.target.closest('.nav a,.nav button'); if (!t) return; hide(); if (navBtn.contains(t)) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('[data-min]', sky).addEventListener('click', hide);
  $('[data-plant-btn]', sky).addEventListener('click', plant);
  $('[data-giveup]', sky).addEventListener('click', function () {
    $('[data-gu-p]', sky).textContent = 'Your ' + SP[S.run.species].name.toLowerCase() + ' will wilt, and this round will not count.';
    openSheet('giveup');
  });
  $('[data-gu-keep]', sky).addEventListener('click', function () { closeSheet(); });
  $('[data-gu-yes]', sky).addEventListener('click', function () { closeSheet(true); wilt('You gave up this round. That is fine — plant another when you are ready.'); });
  $('[data-play]', sky).addEventListener('click', toggle);
  $('[data-skip]', sky).addEventListener('click', function () { if (S.run && S.run.phase !== 'focus') finishPhase(true); });
  $('[data-breakctl]', sky).addEventListener('click', function (e) { var b = e.target.closest('[data-adj]'); if (b) adjustBreak(+b.dataset.adj); });
  $('[data-pick-go]', sky).addEventListener('click', function () { chooseBreak(pickChoice); });
  $('[data-pick-chips]', sky).addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick-min]'); if (!b) return;
    pickChoice = +b.dataset.pickMin; paintPick(); clearInterval(pickTimer); $('[data-pick-note]', sky).textContent = '';
  });
  $('[data-again]', sky).addEventListener('click', function () { setView('setup'); paint(); setTimeout(function () { $('[data-plant-btn]', sky).focus(); }, 30); });
  $('[data-result-garden]', sky).addEventListener('click', function () { openSheet('garden'); });
  $('[data-seed-open]', sky).addEventListener('click', function () { if (!S.run) openSheet('seed'); });
  $('[data-tag-open]', sky).addEventListener('click', function () { if (!S.run) openSheet('tag'); });
  $('[data-opts-open]', sky).addEventListener('click', function () { openSheet('opts'); });
  $('[data-garden-open]', sky).addEventListener('click', function () { openSheet('garden'); });
  $('[data-plant]', sky).addEventListener('click', function () { openSheet('garden'); });
  $('[data-plant]', sky).addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet('garden'); } });
  $('[data-garden-btn]', sky).addEventListener('click', function () { openSheet(S.run ? 'garden' : 'seed'); });
  $('[data-scrim]', sky).addEventListener('click', function () { closeSheet(); });
  sky.addEventListener('click', function (e) { if (e.target.closest('[data-sheet-close]')) closeSheet(); });
  $('[data-seeds]', sky).addEventListener('click', function (e) { var b = e.target.closest('[data-seed]'); if (b) pickSeed(b.dataset.seed); });
  $('[data-tags]', sky).addEventListener('click', function (e) {
    var b = e.target.closest('[data-subj]'); if (!b) return;
    S.cfg.subject = S.cfg.subject === b.dataset.subj ? null : b.dataset.subj; save(); paint(); setTimeout(closeSheet, 150);
  });
  sky.addEventListener('click', function (e) {
    var b = e.target.closest('[data-inc],[data-dec],[data-sound]'); if (!b) return;
    var c = S.cfg;
    if (b.dataset.inc || b.dataset.dec) {
      var k = b.dataset.inc || b.dataset.dec, d = b.dataset.inc ? 1 : -1;
      var lim = { n: [1, 8, 1], b: [1, 30, 1], l: [5, 45, 5] }[k];
      c[k] = clamp(c[k] + d * lim[2], lim[0], lim[1]); save(); paintOpts(); paint(); return;
    }
    c.sound = b.dataset.sound; ctx();
    if (S.run && S.run.running) startBed(c.sound); else if (c.sound !== 'off') { startBed(c.sound); setTimeout(function () { if (!(S.run && S.run.running)) stopBed(); }, 2500); } else stopBed();
    paintSound(); save();
  });
  sky.addEventListener('change', function (e) {
    var i = e.target.closest('[data-sw]'); if (!i) return;
    S.cfg[i.dataset.sw] = i.checked;
    if (i.dataset.sw === 'notify' && i.checked && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(function (p) { if (p !== 'granted') { S.cfg.notify = false; i.checked = false; save(); } });
    }
    save(); paint();
  });
  $('[data-vol]', sky).addEventListener('input', function (e) { setVol(+e.target.value); save(); });
  $('[data-sound-btn]', sky).addEventListener('click', function (e) { var pop = $('[data-pop]', sky), b = e.currentTarget.getBoundingClientRect(); pop.hidden = !pop.hidden; e.currentTarget.setAttribute('aria-expanded', String(!pop.hidden)); if (!pop.hidden) { pop.style.left = Math.max(10, Math.min(innerWidth - pop.offsetWidth - 10, b.left + b.width / 2 - pop.offsetWidth / 2)) + 'px'; pop.style.top = Math.max(10, b.top - pop.offsetHeight - 10) + 'px'; } });
  sky.addEventListener('pointerdown', function (e) {
    var pop = $('[data-pop]', sky);
    if (!pop.hidden && !e.target.closest('[data-pop],[data-sound-btn]')) { pop.hidden = true; $('[data-sound-btn]', sky).setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable);
    if (open) {
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        var pop = $('[data-pop]', sky); if (!pop.hidden) { pop.hidden = true; return; }
        if (openSheetName) { closeSheet(); return; }
        hide(); return;
      }
      if (e.key === ' ' && !typing && S.run && S.run.phase !== 'focus' && !e.target.closest('button')) { e.preventDefault(); toggle(); }
      if (e.key === 'Tab') {
        var scope = openSheetName ? $('[data-sheet="' + openSheetName + '"]', sky) : sky;
        var f = $$('button,input,[tabindex]:not([tabindex="-1"])', scope).filter(function (n) { return n.offsetParent !== null && !n.disabled; });
        if (f.length) { var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      }
    } else if (!typing && (e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('.tome:not([hidden])')) show();
  }, true);
  var bankEl = document.querySelector('[data-bank]');
  if (bankEl && 'MutationObserver' in window) new MutationObserver(paint).observe(bankEl, { attributes: true, attributeFilter: ['hidden'] });

  /* ---------------- resume after reload ---------------- */
  if (S.run) {
    var r0 = S.run, now = Date.now();
    if (r0.phase === 'focus' && r0.running && S.cfg.strict && now - (r0.seen || now) > GRACE && r0.endsAt - (r0.seen || now) > GRACE) {
      // the page was closed in the middle of a deep-focus round
      setTimeout(function () { show(); setView('run'); wilt('The page was closed while it was growing.'); }, 300);
    } else if (r0.running && r0.endsAt <= now && !r0.choosing) {
      var wasAuto = S.cfg.auto; S.cfg.auto = false; finishPhase(false); S.cfg.auto = wasAuto;
    } else if (r0.running) loop();
    if (S.run && S.run.choosing) setTimeout(function () { show(); openPicker(); }, 60);
  }
  renderCanopy();
  setView(S.run ? 'run' : 'setup');
  paintSound(); paintDew(); paint();
  setInterval(function () { if (S.run && S.run.running && S.run.phase !== 'focus' && open) paint(); }, 1000);
  save();
})();

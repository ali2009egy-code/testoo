/* Testoo · Classroom board
   A teaching whiteboard that opens from the "Designed by Ali Alaa" plate.
   Ink with pressure, shape magic, ruler snapping, text, sticky notes, equations,
   function graphs, circuit and lab stamps, the periodic table, images, pages,
   laser, spotlight, curtain, protractor, timer, PNG/PDF export, autosave. */
(function () {
  'use strict';
  var KEY = 'testoo.board';
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var css = getComputedStyle(document.documentElement);
  var FD = (css.getPropertyValue('--font-display') || 'Fraunces, Georgia, serif').trim();
  var FU = (css.getPropertyValue('--font-ui') || 'Nunito, system-ui, sans-serif').trim();
  var FM = '"Cambria Math", "STIX Two Math", "Times New Roman", serif';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(t, c, h) { var n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------- icons ---------------- */
  var I = {};
  function ic(d, extra) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>'; }
  I.select = ic('<path d="M5 3l14 7-6 2-2 6z"/>');
  I.hand = ic('<path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10m0-5.5a1.5 1.5 0 0 1 3 0V10m0-4a1.5 1.5 0 0 1 3 0v4m0-2a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-3-5a1.6 1.6 0 0 1 2.6-1.8L7 14"/>');
  I.pen = ic('<path d="M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z"/><path d="M14 6l3 3"/>');
  I.hl = ic('<path d="M9 15l-4 4h5l2-2"/><path d="M8 13l8-9 4 4-9 8z"/><path d="M3 21h18" stroke-opacity=".5"/>');
  I.eraser = ic('<path d="M8 20h12"/><path d="M5.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L13 18H8z"/><path d="M10 11l5 5"/>');
  I.shapes = ic('<rect x="3" y="12" width="8" height="8" rx="1"/><circle cx="16.5" cy="7.5" r="4.5"/>');
  I.text = ic('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>');
  I.note = ic('<path d="M4 4h16v11l-5 5H4z"/><path d="M15 20v-5h5"/>');
  I.laser = ic('<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>');
  I.plus = ic('<path d="M12 5v14M5 12h14"/>');
  I.teach = ic('<path d="M3 7l9-4 9 4-9 4z"/><path d="M7 9v5c0 1.7 2.2 3 5 3s5-1.3 5-3V9M21 7v6"/>');
  I.undo = ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>');
  I.redo = ic('<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>');
  I.pages = ic('<rect x="3" y="4" width="13" height="16" rx="2"/><path d="M19 7v13a1 1 0 0 1-1 1H7"/>');
  I.bg = ic('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke-opacity=".55"/>');
  I.down = ic('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>');
  I.play = ic('<path d="M7 4l13 8-13 8z"/>');
  I.close = ic('<path d="M6 6l12 12M18 6L6 18"/>');
  I.minus = ic('<path d="M5 12h14"/>');
  I.fit = ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>');
  I.trash = ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>');
  I.copy = ic('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>');
  I.front = ic('<rect x="8" y="3" width="13" height="13" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M3 8v11a2 2 0 0 0 2 2h11"/>');
  I.eq = ic('<path d="M4 7h7M4 7l4 10M8 17l3-6M14 9h6M14 15h6"/>');
  I.graph = ic('<path d="M4 3v18h17"/><path d="M6 17c3-9 6-9 8-4s4 4 6-4"/>');
  I.circuit = ic('<path d="M2 12h4l2-4 3 8 3-8 3 8 2-4h3"/>');
  I.flask = ic('<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3"/><path d="M7 15h10"/>');
  I.table = ic('<rect x="3" y="5" width="4" height="4"/><rect x="17" y="5" width="4" height="4"/><path d="M3 9h18v6H3zM7 15v4M11 15v4M15 15v4M3 19h18M7 9v6M11 9v6M15 9v6"/>');
  I.image = ic('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>');
  I.timer = ic('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>');
  I.spot = ic('<circle cx="12" cy="12" r="5"/><path d="M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20" stroke-dasharray="2 3"/>');
  I.curtain = ic('<path d="M3 3h18M5 3v12c2 0 3-2 3.5-4M19 3v12c-2 0-3-2-3.5-4M8.5 11c1 2 2 3 3.5 3s2.5-1 3.5-3"/><path d="M3 21h18" stroke-dasharray="2 2"/>');
  I.ruler = ic('<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>');
  I.protr = ic('<path d="M3 18a9 9 0 0 1 18 0z"/><path d="M12 18l5-6M12 18V12"/>');
  I.magic = ic('<path d="M4 20L16 8M15 4v2M19 8h2M18 5l1-1M13 7l4 4"/>');
  I.line = ic('<path d="M5 19L19 5"/>');
  I.arrow = ic('<path d="M5 19L19 5M10 5h9v9"/>');
  I.darrow = ic('<path d="M6 18L18 6M6 12v6h6M12 6h6v6"/>');
  I.rect = ic('<rect x="4" y="6" width="16" height="12" rx="1"/>');
  I.ellipse = ic('<ellipse cx="12" cy="12" rx="9" ry="6.5"/>');
  I.tri = ic('<path d="M12 4l9 16H3z"/>');
  I.axes = ic('<path d="M12 3v18M3 12h18M12 3l-2 2M12 3l2 2M21 12l-2-2M21 12l-2 2"/>');
  I.mini = ic('<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>');
  I.expand = ic('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>');
  I.keys = ic('<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>');
  I.gear = ic('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>');
  I.up = ic('<path d="M6 15l6-6 6 6"/>');
  I.dn = ic('<path d="M6 9l6 6 6-6"/>');
  I.newpage = ic('<path d="M6 3h9l4 4v14H6z"/><path d="M12 10v7M8.5 13.5h7"/>');
  I.leaf = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" fill="currentColor" fill-opacity=".9"/><path d="M5 19 13 11" stroke="#fff8" stroke-width="1.4" stroke-linecap="round"/></svg>';

  /* ---------------- state ---------------- */
  var B = load();
  // pictures used to sit inside the saved board; move them to the image store
  setTimeout(function () { if (window.__Assets) window.__Assets.migrate(B).then(function (ch) { if (ch) save(); }); }, 1500);
  function load() {
    var s; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || !s.pages || !s.pages.length) s = { title: 'Today\'s lesson', pages: [{ id: uid(), bg: 'grid', items: [] }], cur: 0 };
    s.cur = clamp(s.cur || 0, 0, s.pages.length - 1);
    return s;
  }
  var saveT = 0, warned = false;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(B, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })); }
      catch (e) { if (!warned) { warned = true; toast('This board is too big to keep on this device. Export it as a PDF to keep it.'); } }
    }, 500);
  }
  function page() { return B.pages[B.cur]; }

  var tool = 'pen', prevTool = 'pen';
  var style = { pen: { c: 'auto', w: 4 }, hl: { c: '#ffd54a', w: 22 }, shape: { c: 'auto', w: 4, fill: false }, text: { c: 'auto', size: 32 } };
  var shapeKind = 'rect', magic = false, miniPos = null, startMini = false;
  var DEF_BIG = ['select', 'hand', '|', 'pen', 'hl', 'eraser', 'shape', 'text', 'note', 'laser', '|', 'insert', 'teach', '|', 'clear', 'undo', 'redo'];
  var DEF_MINI = ['pen', 'hl', 'eraser', 'laser', '|', 'colors', '|', 'undo', 'clear'];
  var DEF_PAL = ['auto', '#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#1f78d1', '#8e44ad', '#ffffff'];
  var cfg = { big: DEF_BIG.slice(), mini: DEF_MINI.slice(), miniCols: [0, 1, 5, 4, 2], palette: DEF_PAL.slice(), pressure: true, smooth: 1, newBg: 'grid', startClean: false, hints: true, quickToasts: true, snapEdges: true, laser: '#ff3b3b', grid: 40, confirmClear: false };
  try { var _c = JSON.parse(localStorage.getItem(KEY + '.cfg') || 'null'); if (_c) Object.keys(cfg).forEach(function (k) { if (_c[k] != null) cfg[k] = _c[k]; }); } catch (e) {}
  function saveCfg() { try { localStorage.setItem(KEY + '.cfg', JSON.stringify(cfg)); } catch (e) {} }
  var cam = { x: 0, y: 0, z: 1 };
  var sel = [];             // selected item ids
  var undoStack = [], redoStack = [];

  var PALETTE = DEF_PAL.slice();
  var HL = ['#ffd54a', '#9be15d', '#6ec6ff', '#ff8fb1', '#ffb35c'];
  var WIDTHS = [2, 4, 7, 12];
  var BGS = [
    { id: 'plain', name: 'Paper' }, { id: 'grid', name: 'Grid' }, { id: 'lines', name: 'Lined' },
    { id: 'dots', name: 'Dots' }, { id: 'graphp', name: 'Graph paper' }, { id: 'chalk', name: 'Chalkboard' }, { id: 'night', name: 'Night' }
  ];
  function dark() { var b = page().bg; return b === 'chalk' || b === 'night'; }
  function ink(c) { return c === 'auto' ? (dark() ? '#f4f1e6' : '#2a1d12') : (c === '#ffffff' && !dark() ? '#ffffff' : c); }

  /* ---------------- undo ---------------- */
  function snap() { return JSON.stringify(page().items, function (k, v) { return k.charAt(0) === '_' ? undefined : v; }); }
  function commit(before) {
    undoStack.push({ p: B.cur, s: before }); if (undoStack.length > 120) undoStack.shift();
    redoStack.length = 0; save(); dirty(); thumbSoon(); syncUndo();
  }
  function undo() { var u = undoStack.pop(); if (!u) return; B.cur = u.p; redoStack.push({ p: u.p, s: snap() }); page().items = JSON.parse(u.s); sel = []; after(); }
  function redo() { var u = redoStack.pop(); if (!u) return; B.cur = u.p; undoStack.push({ p: u.p, s: snap() }); page().items = JSON.parse(u.s); sel = []; after(); }
  function after() { save(); dirty(); thumbSoon(); syncUndo(); renderPages(); syncBg(); if (graphEdit) { if (gItem()) renderGP(); else closeGraph(); } }

  /* ================================================================
     Math: a small expression compiler for graphs
     ================================================================ */
  var FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: function (v) { return Math.log10(v); }, exp: Math.exp, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign };
  function compile(src, env) {
    var params = {};
    var s = String(src).replace(/\s+/g, '').replace(/^y=/i, '').replace(/\*\*/g, '^').replace(/π/g, 'pi').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-'), i = 0;
    function peek() { return s.charAt(i); }
    function expr() { var a = term(); while (peek() === '+' || peek() === '-') { var o = s.charAt(i++), b = term(); a = o === '+' ? add(a, b) : sub(a, b); } return a; }
    function add(a, b) { return function (x) { return a(x) + b(x); }; }
    function sub(a, b) { return function (x) { return a(x) - b(x); }; }
    function term() {
      var a = unary();
      for (;;) {
        var c = peek();
        if (c === '*' || c === '/') { i++; var b = unary(); a = c === '*' ? mul(a, b) : div(a, b); }
        else if (c && /[0-9a-z(.]/i.test(c)) { a = mul(a, power()); }
        else return a;
      }
    }
    function mul(a, b) { return function (x) { return a(x) * b(x); }; }
    function div(a, b) { return function (x) { return a(x) / b(x); }; }
    function unary() { if (peek() === '-') { i++; var a = unary(); return function (x) { return -a(x); }; } if (peek() === '+') { i++; return unary(); } return power(); }
    function power() { var a = primary(); if (peek() === '^') { i++; var b = unary(); return function (x) { return Math.pow(a(x), b(x)); }; } return a; }
    function primary() {
      var c = peek(), m;
      if (c === '(') { i++; var e = expr(); if (peek() !== ')') throw new Error('Missing )'); i++; return e; }
      if ((m = /^[0-9]*\.?[0-9]+(e[-+]?[0-9]+)?/i.exec(s.slice(i))) && m[0]) { i += m[0].length; var v = parseFloat(m[0]); return function () { return v; }; }
      if ((m = /^[a-z]+/i.exec(s.slice(i)))) {
        var w = m[0].toLowerCase(), k;
        for (k = w.length; k > 0; k--) { var p = w.slice(0, k); if (FN[p] || p === 'pi' || p === 'e' || p === 'x') { w = p; break; } }
        if (!k) {
          if (env && /^[a-df-wz]$/.test(w.charAt(0))) { var pn = w.charAt(0); params[pn] = 1; i += 1; return function () { var v = env[pn]; return v == null ? 1 : v; }; }
          throw new Error('Unknown: ' + m[0]);
        }
        i += w.length;
        if (w === 'x') return function (x) { return x; };
        if (w === 'pi') return function () { return Math.PI; };
        if (w === 'e') return function () { return Math.E; };
        var f = FN[w], arg;
        if (peek() === '(') arg = primary(); else arg = power();
        return function (x) { return f(arg(x)); };
      }
      throw new Error(c ? 'Unexpected ' + c : 'Unfinished');
    }
    var out = expr(); if (i < s.length) throw new Error('Unexpected ' + s.charAt(i)); out.params = Object.keys(params); return out;
  }

  /* ================================================================
     Equations: a tiny TeX-like layout engine drawn straight to canvas
     ================================================================ */
  var SYM = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'ϕ', chi: 'χ', psi: 'ψ', omega: 'ω',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔', rightleftharpoons: '⇌', Rightarrow: '⇒', infty: '∞', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', equiv: '≡', propto: '∝', degree: '°', circ: '°', partial: '∂', nabla: '∇', int: '∫', sum: 'Σ', prod: 'Π', hbar: 'ℏ', angle: '∠', perp: '⊥', parallel: '∥', therefore: '∴', because: '∵', ldots: '…', cdots: '⋯', prime: '′', AA: 'Å', ohm: 'Ω', uparrow: '↑', downarrow: '↓', in: '∈', forall: '∀', exists: '∃' };
  var BIG = { int: 1, sum: 1, prod: 1 };
  function parseTeX(src) {
    var s = String(src), i = 0;
    function group() {
      while (s.charAt(i) === ' ') i++;
      if (s.charAt(i) === '{') { i++; var r = list('}'); i++; return r; }
      return list(null, true);
    }
    function list(end, one) {
      var out = [];
      while (i < s.length) {
        var c = s.charAt(i);
        if (end && c === end) break;
        if (c === '}') { if (!end) { i++; continue; } break; }
        var node;
        if (c === '\\') {
          i++; var m = /^[a-zA-Z]+/.exec(s.slice(i)), name = m ? m[0] : s.charAt(i);
          i += name.length;
          if (name === 'frac' || name === 'dfrac') node = { k: 'frac', n: group(), d: group() };
          else if (name === 'sqrt') { var idx = null; if (s.charAt(i) === '[') { var j = s.indexOf(']', i); idx = parseTeX(s.slice(i + 1, j)); i = j + 1; } node = { k: 'sqrt', b: group(), idx: idx }; }
          else if (name === 'vec' || name === 'overrightarrow') node = { k: 'vec', b: group() };
          else if (name === 'bar' || name === 'overline') node = { k: 'bar', b: group() };
          else if (name === 'hat') node = { k: 'hat', b: group() };
          else if (name === 'text' || name === 'mathrm' || name === 'rm') { var g = group(); node = { k: 'row', c: g.map(function (n) { if (n.k === 't') n.up = true; return n; }) }; }
          else if (name === ',' || name === ';' || name === 'quad' || name === ' ') node = { k: 'sp', w: name === 'quad' ? 1 : .25 };
          else if (name === 'left' || name === 'right') { continue; }
          else if (SYM[name]) node = { k: 't', s: SYM[name], up: !/^[a-z]+$/.test(name) || /^(to|times|cdot|div|pm|mp|infty|leq|le|geq|ge|neq|ne|approx|equiv|propto|degree|circ|partial|nabla|int|sum|prod|angle|perp|parallel|therefore|because|ldots|cdots|prime|rightarrow|leftarrow|leftrightarrow|rightleftharpoons|uparrow|downarrow|in|forall|exists)$/.test(name), op: /^(to|times|cdot|div|pm|mp|leq|le|geq|ge|neq|ne|approx|equiv|propto|rightarrow|leftarrow|leftrightarrow|rightleftharpoons|Rightarrow|in)$/.test(name), big: !!BIG[name] };
          else node = { k: 't', s: name, up: true };
        } else if (c === '{') { i++; node = { k: 'row', c: list('}') }; i++; }
        else if (c === '^' || c === '_') {
          i++; var arg = group(), prev = out.length ? out[out.length - 1] : { k: 't', s: '' };
          if (prev.k !== 'scr') { prev = { k: 'scr', b: prev }; if (out.length) out[out.length - 1] = prev; else out.push(prev); }
          if (c === '^') prev.sup = arg; else prev.sub = arg;
          if (one) return out;
          continue;
        } else if (c === ' ') { i++; continue; }
        else {
          i++;
          if (/[a-zA-Z]/.test(c)) node = { k: 't', s: c };
          else if (/[0-9.]/.test(c)) { var mm = /^[0-9.]+/.exec(s.slice(i - 1)); if (!one) { node = { k: 't', s: mm[0], up: true }; i += mm[0].length - 1; } else node = { k: 't', s: c, up: true }; }
          else { var lastN = out[out.length - 1], unary = (c === '-' || c === '+') && (!lastN || lastN.op); node = { k: 't', s: c === '-' ? '−' : c === '*' ? '·' : c, up: true, op: !unary && /[=+\-<>*]/.test(c) }; }
        }
        out.push(node);
        if (one) return out;
      }
      return out;
    }
    return list(null);
  }
  function layout(nodes, size, ctx) {
    var boxes = nodes.map(function (n) { return lay(n, size, ctx); });
    var w = 0, a = size * .7, d = size * .25;
    boxes.forEach(function (b) { w += b.w; a = Math.max(a, b.a); d = Math.max(d, b.d); });
    return { w: w, a: a, d: d, draw: function (c, x, y) { boxes.forEach(function (b) { b.draw(c, x, y); x += b.w; }); } };
  }
  function lay(n, size, ctx) {
    var axis = size * .28;
    if (n.k === 'row') return layout(n.c, size, ctx);
    if (n.k === 'sp') return { w: size * n.w, a: 0, d: 0, draw: function () {} };
    if (n.k === 't') {
      var sz = n.big ? size * 1.5 : size;
      var font = (n.up ? '' : 'italic ') + sz + 'px ' + FM;
      ctx.font = font; var tw = ctx.measureText(n.s).width, pad = n.op ? size * .22 : (n.up ? 0 : size * .03);
      return { w: tw + pad * 2, a: (n.big ? sz * .78 : size * .72), d: n.big ? sz * .28 : size * .22, draw: function (c, x, y) { c.font = font; c.fillText(n.s, x + pad, y + (n.big ? sz * .12 : 0)); } };
    }
    if (n.k === 'scr') {
      var b = lay(n.b, size, ctx), sp = n.sup ? layout(n.sup, size * .66, ctx) : null, sb = n.sub ? layout(n.sub, size * .66, ctx) : null;
      var up = Math.max(b.a - size * .3, size * .38), dn = size * .22;
      var w = b.w + Math.max(sp ? sp.w : 0, sb ? sb.w : 0) + size * .04;
      return { w: w, a: Math.max(b.a, sp ? up + sp.a : 0), d: Math.max(b.d, sb ? dn + sb.d : 0), draw: function (c, x, y) { b.draw(c, x, y); if (sp) sp.draw(c, x + b.w + size * .02, y - up); if (sb) sb.draw(c, x + b.w + size * .02, y + dn + size * .1); } };
    }
    if (n.k === 'frac') {
      var nu = layout(n.n, size * .86, ctx), de = layout(n.d, size * .86, ctx), fw = Math.max(nu.w, de.w) + size * .3, g = size * .14;
      return { w: fw + size * .16, a: axis + g + nu.d + nu.a, d: Math.max(0, de.a + de.d + g - axis), draw: function (c, x, y) {
        var ly = y - axis; c.fillRect(x + size * .08, ly - size * .03, fw, Math.max(1, size * .055));
        nu.draw(c, x + size * .08 + (fw - nu.w) / 2, ly - g - nu.d); de.draw(c, x + size * .08 + (fw - de.w) / 2, ly + g + de.a);
      } };
    }
    if (n.k === 'sqrt') {
      var r = layout(n.b, size, ctx), ix = n.idx ? layout(n.idx, size * .5, ctx) : null, h = r.a + r.d + size * .12, lw = Math.max(1, size * .06), pre = size * .55 + (ix ? ix.w * .5 : 0);
      return { w: r.w + pre + size * .1, a: r.a + size * .16, d: r.d, draw: function (c, x, y) {
        var top = y - r.a - size * .1, bot = y + r.d, x0 = x + (ix ? ix.w * .5 : 0);
        c.save(); c.lineWidth = lw; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle; c.beginPath();
        c.moveTo(x0 + size * .04, bot - h * .38); c.lineTo(x0 + size * .16, bot - h * .46); c.lineTo(x0 + size * .3, bot); c.lineTo(x0 + size * .5, top); c.lineTo(x + pre + r.w + size * .06, top); c.stroke(); c.restore();
        if (ix) ix.draw(c, x, bot - h * .5);
        r.draw(c, x + pre, y);
      } };
    }
    if (n.k === 'vec' || n.k === 'bar' || n.k === 'hat') {
      var bb = layout(n.b, size, ctx);
      return { w: bb.w, a: bb.a + size * .22, d: bb.d, draw: function (c, x, y) {
        bb.draw(c, x, y); var yy = y - bb.a - size * .08; c.save(); c.lineWidth = Math.max(1, size * .05); c.strokeStyle = c.fillStyle; c.lineCap = 'round'; c.beginPath();
        if (n.k === 'hat') { c.moveTo(x + bb.w * .25, yy + size * .06); c.lineTo(x + bb.w * .5, yy - size * .06); c.lineTo(x + bb.w * .75, yy + size * .06); }
        else { c.moveTo(x + size * .05, yy); c.lineTo(x + bb.w - size * .05, yy); if (n.k === 'vec') { c.moveTo(x + bb.w - size * .2, yy - size * .1); c.lineTo(x + bb.w - size * .05, yy); c.lineTo(x + bb.w - size * .2, yy + size * .1); } }
        c.stroke(); c.restore();
      } };
    }
    return { w: 0, a: 0, d: 0, draw: function () {} };
  }

  /* ================================================================
     Stamps: circuit symbols and lab glassware (unit box 120 x 60)
     ================================================================ */
  var STAMPS = {
    resistor: { name: 'Resistor', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-30, 0); for (var k = 0; k < 6; k++) c.lineTo(-25 + k * 10, k % 2 ? 12 : -12); c.lineTo(30, 0); c.lineTo(60, 0); } },
    cell: { name: 'Cell', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-6, 0); c.moveTo(-6, -22); c.lineTo(-6, 22); c.moveTo(6, 0); c.lineTo(60, 0); }, extra: function (c) { c.fillRect(3, -11, 6, 22); c.font = '700 16px ' + FU; c.fillText('+', -22, -14); c.fillText('−', 14, -14); } },
    battery: { name: 'Battery', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-18, 0); c.moveTo(-18, -22); c.lineTo(-18, 22); c.moveTo(2, -22); c.lineTo(2, 22); c.moveTo(18, 0); c.lineTo(60, 0); }, extra: function (c) { c.fillRect(-9, -11, 6, 22); c.fillRect(11, -11, 6, 22); } },
    bulb: { name: 'Lamp', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-20, 0); c.moveTo(20, 0); c.lineTo(60, 0); c.moveTo(20, 0); c.arc(0, 0, 20, 0, Math.PI * 2); c.moveTo(-14, -14); c.lineTo(14, 14); c.moveTo(14, -14); c.lineTo(-14, 14); } },
    switch: { name: 'Switch', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-22, 0); c.moveTo(22, 0); c.lineTo(60, 0); c.moveTo(-20, 0); c.lineTo(18, -20); }, extra: function (c) { dot(c, -20, 0); dot(c, 20, 0); } },
    capacitor: { name: 'Capacitor', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-7, 0); c.moveTo(-7, -22); c.lineTo(-7, 22); c.moveTo(7, -22); c.lineTo(7, 22); c.moveTo(7, 0); c.lineTo(60, 0); } },
    inductor: { name: 'Coil', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-32, 0); for (var k = 0; k < 4; k++) { c.moveTo(-32 + k * 16, 0); c.arc(-24 + k * 16, 0, 8, Math.PI, 0); } c.moveTo(32, 0); c.lineTo(60, 0); } },
    diode: { name: 'Diode', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-14, 0); c.moveTo(-14, -16); c.lineTo(-14, 16); c.lineTo(12, 0); c.closePath(); c.moveTo(12, -16); c.lineTo(12, 16); c.moveTo(12, 0); c.lineTo(60, 0); } },
    ammeter: { name: 'Ammeter', g: 'circuit', draw: meter, letter: 'A' },
    voltmeter: { name: 'Voltmeter', g: 'circuit', draw: meter, letter: 'V' },
    galvo: { name: 'Galvanometer', g: 'circuit', draw: meter, letter: 'G' },
    ac: { name: 'AC source', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-20, 0); c.moveTo(20, 0); c.lineTo(60, 0); c.moveTo(20, 0); c.arc(0, 0, 20, 0, Math.PI * 2); c.moveTo(-12, 0); c.bezierCurveTo(-6, -14, -2, -14, 0, 0); c.bezierCurveTo(2, 14, 6, 14, 12, 0); } },
    rheostat: { name: 'Rheostat', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(-30, 0); c.rect(-30, -9, 60, 18); c.moveTo(30, 0); c.lineTo(60, 0); c.moveTo(-26, 22); c.lineTo(24, -22); c.moveTo(14, -22); c.lineTo(24, -22); c.lineTo(22, -12); } },
    ground: { name: 'Earth', g: 'circuit', draw: function (c) { c.moveTo(0, -30); c.lineTo(0, 4); c.moveTo(-22, 4); c.lineTo(22, 4); c.moveTo(-14, 12); c.lineTo(14, 12); c.moveTo(-6, 20); c.lineTo(6, 20); } },
    wire: { name: 'Junction', g: 'circuit', draw: function (c) { c.moveTo(-60, 0); c.lineTo(60, 0); c.moveTo(0, 0); c.lineTo(0, 30); }, extra: function (c) { dot(c, 0, 0, 5); } },
    beaker: { name: 'Beaker', g: 'lab', h: 120, draw: function (c) { c.moveTo(-36, -52); c.lineTo(-30, -46); c.lineTo(-30, 46); c.quadraticCurveTo(-30, 52, -24, 52); c.lineTo(24, 52); c.quadraticCurveTo(30, 52, 30, 46); c.lineTo(30, -52); for (var k = 0; k < 4; k++) { c.moveTo(18, 30 - k * 18); c.lineTo(30, 30 - k * 18); } }, liquid: function (c) { c.rect(-30, 8, 60, 44); } },
    flask: { name: 'Conical flask', g: 'lab', h: 120, draw: function (c) { c.moveTo(-10, -56); c.lineTo(-10, -20); c.lineTo(-38, 44); c.quadraticCurveTo(-42, 54, -32, 54); c.lineTo(32, 54); c.quadraticCurveTo(42, 54, 38, 44); c.lineTo(10, -20); c.lineTo(10, -56); c.moveTo(-14, -56); c.lineTo(14, -56); }, liquid: function (c) { c.moveTo(-28, 22); c.lineTo(28, 22); c.lineTo(38, 44); c.quadraticCurveTo(42, 54, 32, 54); c.lineTo(-32, 54); c.quadraticCurveTo(-42, 54, -38, 44); c.closePath(); } },
    tube: { name: 'Test tube', g: 'lab', h: 120, draw: function (c) { c.moveTo(-12, -56); c.lineTo(-12, 40); c.arc(0, 40, 12, Math.PI, 0, true); c.lineTo(12, -56); c.moveTo(-16, -56); c.lineTo(16, -56); }, liquid: function (c) { c.moveTo(-12, 14); c.lineTo(12, 14); c.lineTo(12, 40); c.arc(0, 40, 12, 0, Math.PI); c.closePath(); } },
    burner: { name: 'Burner', g: 'lab', h: 120, draw: function (c) { c.moveTo(-8, -10); c.lineTo(-8, 44); c.moveTo(8, -10); c.lineTo(8, 44); c.moveTo(-30, 44); c.lineTo(30, 44); c.lineTo(26, 54); c.lineTo(-26, 54); c.closePath(); c.moveTo(0, -14); c.bezierCurveTo(-16, -30, -4, -44, 0, -58); c.bezierCurveTo(4, -44, 16, -30, 0, -14); } },
    stand: { name: 'Stand & clamp', g: 'lab', h: 120, draw: function (c) { c.moveTo(-40, 56); c.lineTo(30, 56); c.moveTo(-28, 56); c.lineTo(-28, -56); c.moveTo(-28, -20); c.lineTo(10, -20); c.moveTo(10, -28); c.lineTo(22, -28); c.lineTo(22, -12); c.lineTo(10, -12); } },
    funnel: { name: 'Funnel', g: 'lab', h: 120, draw: function (c) { c.moveTo(-38, -46); c.lineTo(38, -46); c.lineTo(6, 4); c.lineTo(6, 54); c.moveTo(-38, -46); c.lineTo(-6, 4); c.lineTo(-6, 54); } },
    magnet: { name: 'Magnet', g: 'lab', h: 60, draw: function (c) { c.rect(-56, -16, 112, 32); c.moveTo(0, -16); c.lineTo(0, 16); }, extra: function (c) { c.font = '800 18px ' + FU; c.textAlign = 'center'; c.fillText('N', -28, 7); c.fillText('S', 28, 7); c.textAlign = 'start'; } },
    lens: { name: 'Convex lens', g: 'lab', h: 120, draw: function (c) { c.moveTo(0, -56); c.quadraticCurveTo(20, 0, 0, 56); c.quadraticCurveTo(-20, 0, 0, -56); c.moveTo(-60, 0); c.lineTo(60, 0); } },
    prism: { name: 'Prism', g: 'lab', h: 120, draw: function (c) { c.moveTo(0, -50); c.lineTo(44, 40); c.lineTo(-44, 40); c.closePath(); } }
  };
  function meter(c) { c.moveTo(-60, 0); c.lineTo(-20, 0); c.moveTo(20, 0); c.lineTo(60, 0); c.moveTo(20, 0); c.arc(0, 0, 20, 0, Math.PI * 2); }
  function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r || 4, 0, Math.PI * 2); c.fill(); }

  /* ---------------- periodic table data ---------------- */
  var ELEM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
  function inSet(z, a) { return a.indexOf(z) >= 0; }
  function cat(z) {
    if (inSet(z, [3, 11, 19, 37, 55, 87])) return '#f7b6a8';
    if (inSet(z, [4, 12, 20, 38, 56, 88])) return '#f9d79b';
    if (inSet(z, [2, 10, 18, 36, 54, 86, 118])) return '#c7c3f2';
    if (inSet(z, [9, 17, 35, 53, 85, 117])) return '#a9e3e8';
    if (inSet(z, [5, 14, 32, 33, 51, 52])) return '#c9e3a6';
    if (inSet(z, [1, 6, 7, 8, 15, 16, 34])) return '#b8e6c2';
    if (z >= 57 && z <= 71) return '#f6c7e0';
    if (z >= 89 && z <= 103) return '#eab8d8';
    if ((z >= 21 && z <= 30) || (z >= 39 && z <= 48) || (z >= 72 && z <= 80) || (z >= 104 && z <= 112)) return '#f3e2a4';
    return '#d9d3c7';
  }
  function pos(z) {
    if (z === 1) return [0, 0]; if (z === 2) return [17, 0];
    if (z <= 18) { var p = z <= 10 ? 1 : 2, i = z - (p === 1 ? 3 : 11); return [i < 2 ? i : i + 10, p]; }
    if (z <= 54) { var p2 = z <= 36 ? 3 : 4; return [z - (p2 === 3 ? 19 : 37), p2]; }
    var base = z <= 86 ? 55 : 87, row = z <= 86 ? 5 : 6, k = z - base;
    if (k < 2) return [k, row];
    if (k <= 16) return [k - 2 + 2, row === 5 ? 8 : 9, 'f'];
    return [k - 14, row];
  }

  /* ================================================================
     Item geometry
     ================================================================ */
  var mctx = document.createElement('canvas').getContext('2d');
  function eqBox(it) { if (!it._lay || it._src !== it.src || it._sz !== it.size) { try { it._lay = layout(parseTeX(it.src), it.size, mctx); } catch (e) { it._lay = layout([{ k: 't', s: it.src, up: true }], it.size, mctx); } it._src = it.src; it._sz = it.size; } return it._lay; }
  function textLines(it) { return String(it.s || '').split('\n'); }
  function textBox(it) {
    mctx.font = '500 ' + it.size + 'px ' + FD;
    var w = 0; textLines(it).forEach(function (l) { w = Math.max(w, mctx.measureText(l || ' ').width); });
    return { w: Math.max(w, it.size * .5), h: textLines(it).length * it.size * 1.25 };
  }
  function stampSize(it) { var S = STAMPS[it.k] || STAMPS.resistor; return { w: 120 * it.s, h: (S.h || 60) * it.s }; }
  function bounds(it) {
    if (it._b && it._bv === it._v) return it._b;
    var b;
    if (it.t === 'ink') {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, p = it.pts;
      for (var k = 0; k < p.length; k += 3) { if (p[k] < x0) x0 = p[k]; if (p[k] > x1) x1 = p[k]; if (p[k + 1] < y0) y0 = p[k + 1]; if (p[k + 1] > y1) y1 = p[k + 1]; }
      var h = it.w; b = { x: x0 - h, y: y0 - h, w: x1 - x0 + h * 2, h: y1 - y0 + h * 2 };
    } else if (it.t === 'shape') {
      if (it.k === 'poly') { var xs = it.p.filter(function (v, i) { return !(i % 2); }), ys = it.p.filter(function (v, i) { return i % 2; }); b = { x: Math.min.apply(0, xs), y: Math.min.apply(0, ys) }; b.w = Math.max.apply(0, xs) - b.x; b.h = Math.max.apply(0, ys) - b.y; }
      else b = { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), w: Math.abs(it.x2 - it.x1), h: Math.abs(it.y2 - it.y1) };
      var m = it.w + (it.k === 'arrow' || it.k === 'darrow' ? 14 : 0); b = { x: b.x - m, y: b.y - m, w: b.w + m * 2, h: b.h + m * 2 };
    } else if (it.t === 'text') { var tb = textBox(it); b = { x: it.x, y: it.y, w: tb.w, h: tb.h }; }
    else if (it.t === 'eq') { var L = eqBox(it); b = { x: it.x, y: it.y, w: L.w, h: L.a + L.d }; }
    else if (it.t === 'stamp') { var ss = stampSize(it); b = { x: it.x - ss.w / 2, y: it.y - ss.h / 2, w: ss.w, h: ss.h }; }
    else if (it.t === 'ptable') b = { x: it.x, y: it.y, w: it.w, h: it.w * 10.4 / 18 + it.w * .05 };
    else b = { x: it.x, y: it.y, w: it.w, h: it.h };
    it._b = b; it._bv = it._v; return b;
  }
  function touch(it) { it._v = (it._v || 0) + 1; }
  function segDist(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0, ex = ax + t * dx - px, ey = ay + t * dy - py; return Math.sqrt(ex * ex + ey * ey); }
  function hit(it, x, y, tol) {
    var b = bounds(it);
    if (x < b.x - tol || y < b.y - tol || x > b.x + b.w + tol || y > b.y + b.h + tol) return false;
    if (it.t === 'ink') { var p = it.pts; if (p.length < 6) return true; for (var k = 3; k < p.length; k += 3) if (segDist(x, y, p[k - 3], p[k - 2], p[k], p[k + 1]) < tol + it.w / 2) return true; return false; }
    if (it.t === 'shape') {
      if (it.k === 'line' || it.k === 'arrow' || it.k === 'darrow') return segDist(x, y, it.x1, it.y1, it.x2, it.y2) < tol + it.w;
      if (it.fill) return true;
      if (it.k === 'rect') { var r = { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), w: Math.abs(it.x2 - it.x1), h: Math.abs(it.y2 - it.y1) }; return segDist(x, y, r.x, r.y, r.x + r.w, r.y) < tol + it.w || segDist(x, y, r.x + r.w, r.y, r.x + r.w, r.y + r.h) < tol + it.w || segDist(x, y, r.x, r.y + r.h, r.x + r.w, r.y + r.h) < tol + it.w || segDist(x, y, r.x, r.y, r.x, r.y + r.h) < tol + it.w; }
      if (it.k === 'ellipse') { var cx = (it.x1 + it.x2) / 2, cy = (it.y1 + it.y2) / 2, rx = Math.abs(it.x2 - it.x1) / 2 || 1, ry = Math.abs(it.y2 - it.y1) / 2 || 1, d = Math.sqrt(Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2)); return Math.abs(d - 1) * Math.min(rx, ry) < tol + it.w; }
      var pts = polyPts(it); for (var j = 0; j < pts.length; j += 2) { var n = (j + 2) % pts.length; if (segDist(x, y, pts[j], pts[j + 1], pts[n], pts[n + 1]) < tol + it.w) return true; } return false;
    }
    return true;
  }
  function polyPts(it) { if (it.k === 'poly') return it.p; var x0 = Math.min(it.x1, it.x2), x1 = Math.max(it.x1, it.x2), y0 = Math.min(it.y1, it.y2), y1 = Math.max(it.y1, it.y2); return [(x0 + x1) / 2, y0, x1, y1, x0, y1]; }
  function moveItem(it, dx, dy) {
    if (it.t === 'ink') { for (var k = 0; k < it.pts.length; k += 3) { it.pts[k] += dx; it.pts[k + 1] += dy; } }
    else if (it.t === 'shape') { if (it.k === 'poly') { for (var j = 0; j < it.p.length; j += 2) { it.p[j] += dx; it.p[j + 1] += dy; } } else { it.x1 += dx; it.x2 += dx; it.y1 += dy; it.y2 += dy; } }
    else { it.x += dx; it.y += dy; }
    touch(it);
  }
  function scaleItem(it, f, ox, oy) {
    function sx(v) { return ox + (v - ox) * f; } function sy(v) { return oy + (v - oy) * f; }
    if (it.t === 'ink') { for (var k = 0; k < it.pts.length; k += 3) { it.pts[k] = sx(it.pts[k]); it.pts[k + 1] = sy(it.pts[k + 1]); } }
    else if (it.t === 'shape') { if (it.k === 'poly') { for (var j = 0; j < it.p.length; j += 2) { it.p[j] = sx(it.p[j]); it.p[j + 1] = sy(it.p[j + 1]); } } else { it.x1 = sx(it.x1); it.x2 = sx(it.x2); it.y1 = sy(it.y1); it.y2 = sy(it.y2); } }
    else if (it.t === 'text' || it.t === 'eq') { it.x = sx(it.x); it.y = sy(it.y); it.size = clamp(it.size * f, 8, 400); }
    else if (it.t === 'stamp') { it.x = sx(it.x); it.y = sy(it.y); it.s = clamp(it.s * f, .2, 12); }
    else if (it.t === 'ptable') { it.x = sx(it.x); it.y = sy(it.y); it.w = clamp(it.w * f, 300, 6000); }
    else if (it.t === 'plane') { it.x = sx(it.x); it.y = sy(it.y); it.w *= f; it.h *= f; it.ox *= f; it.oy *= f; it.ux *= f; it.uy *= f; }
    else { it.x = sx(it.x); it.y = sy(it.y); it.w = Math.max(40, it.w * f); it.h = Math.max(30, it.h * f); }
    touch(it);
  }

  /* ================================================================
     Rendering
     ================================================================ */
  var images = {};
  function imgOf(src) {
    if (images[src]) return images[src];
    var im = new Image(); im.onload = function () { dirty(); thumbSoon(); }; images[src] = im;
    if (window.__Assets && window.__Assets.isRef(src)) window.__Assets.load(src).then(function (u) { im.src = u; }); else im.src = src;
    return im;
  }
  function drawBg(c, bg, x0, y0, x1, y1, z) {
    var col = { plain: '#fdfaf2', grid: '#fdfaf2', lines: '#fdfaf2', dots: '#fdfaf2', graphp: '#fbfdf8', chalk: '#24453a', night: '#15193a' }[bg] || '#fdfaf2';
    c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (bg === 'chalk') { // soft chalk dust
      var g = c.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 0, (x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) * .7);
      g.addColorStop(0, '#2f5a4b'); g.addColorStop(1, '#1b362d'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    var step = bg === 'graphp' ? Math.round(cfg.grid / 2) : cfg.grid;
    if (bg === 'plain' || bg === 'chalk') return;
    while (step * z < 14) step *= 2;
    var lw = 1 / z, sx = Math.floor(x0 / step) * step, sy = Math.floor(y0 / step) * step;
    c.lineWidth = lw;
    if (bg === 'dots') { c.fillStyle = '#b9a98a'; for (var x = sx; x < x1; x += step) for (var y = sy; y < y1; y += step) c.fillRect(x - lw, y - lw, lw * 2.4, lw * 2.4); return; }
    if (bg === 'lines') { c.strokeStyle = '#a9c3df'; c.beginPath(); for (var yy = sy; yy < y1; yy += step) { c.moveTo(x0, yy); c.lineTo(x1, yy); } c.stroke(); return; }
    var minor = bg === 'night' ? '#ffffff12' : bg === 'graphp' ? '#9fd0a855' : '#d9ccb066', major = bg === 'night' ? '#ffffff22' : bg === 'graphp' ? '#5fa86a88' : '#c9b48c88';
    c.strokeStyle = minor; c.beginPath();
    for (var gx = sx; gx < x1; gx += step) { c.moveTo(gx, y0); c.lineTo(gx, y1); }
    for (var gy = sy; gy < y1; gy += step) { c.moveTo(x0, gy); c.lineTo(x1, gy); }
    c.stroke();
    var M = step * 5; c.strokeStyle = major; c.beginPath();
    for (var mx = Math.floor(x0 / M) * M; mx < x1; mx += M) { c.moveTo(mx, y0); c.lineTo(mx, y1); }
    for (var my = Math.floor(y0 / M) * M; my < y1; my += M) { c.moveTo(x0, my); c.lineTo(x1, my); }
    c.stroke();
  }
  function hasPressure(p) { for (var k = 2; k < p.length; k += 3) if (p[k] !== .5) return true; return false; }
  function inkPaths(it) {
    if (it._p2 && it._p2v === it._v) return it._p2;
    var p = it.pts, out = {};
    if (it.hl || p.length < 9 || !hasPressure(p)) { var pa = new Path2D(); pa.moveTo(p[0], p[1]); if (p.length <= 6) pa.lineTo(p[p.length - 3] + .01, p[p.length - 2]); else { for (var k = 3; k < p.length - 3; k += 3) pa.quadraticCurveTo(p[k], p[k + 1], (p[k] + p[k + 3]) / 2, (p[k + 1] + p[k + 4]) / 2); pa.lineTo(p[p.length - 3], p[p.length - 2]); } out.line = pa; }
    else {
      // pressure: one filled outline whose width follows the pen
      var n = p.length / 3, L = [], Rt = [], rad = [];
      for (var i = 0; i < n; i++) {
        var a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], len = Math.hypot(dx, dy) || 1;
        var r = it.w * (.35 + p[i * 3 + 2] * 1.3) / 2, nx = -dy / len * r, ny = dx / len * r;
        L.push(p[i * 3] + nx, p[i * 3 + 1] + ny); Rt.push(p[i * 3] - nx, p[i * 3 + 1] - ny); rad.push(r);
      }
      var o = new Path2D(); o.moveTo(L[0], L[1]);
      for (var q = 2; q < L.length - 2; q += 2) o.quadraticCurveTo(L[q], L[q + 1], (L[q] + L[q + 2]) / 2, (L[q + 1] + L[q + 3]) / 2);
      o.lineTo(L[L.length - 2], L[L.length - 1]); o.lineTo(Rt[Rt.length - 2], Rt[Rt.length - 1]);
      for (var m = Rt.length - 4; m >= 2; m -= 2) o.quadraticCurveTo(Rt[m], Rt[m + 1], (Rt[m] + Rt[m - 2]) / 2, (Rt[m + 1] + Rt[m - 1]) / 2);
      o.lineTo(Rt[0], Rt[1]); o.closePath();
      var caps = new Path2D(); caps.moveTo(p[0] + rad[0], p[1]); caps.arc(p[0], p[1], rad[0], 0, Math.PI * 2);
      var e = p.length - 3; caps.moveTo(p[e] + rad[n - 1], p[e + 1]); caps.arc(p[e], p[e + 1], rad[n - 1], 0, Math.PI * 2);
      out.fill = o; out.caps = caps;
    }
    it._p2 = out; it._p2v = it._v; return out;
  }
  function drawInk(c, it) {
    var P = inkPaths(it); c.lineCap = 'round'; c.lineJoin = 'round';
    if (it.hl) { c.save(); c.globalAlpha = dark() ? .45 : .38; c.globalCompositeOperation = dark() ? 'screen' : 'multiply'; c.strokeStyle = it.c; c.lineWidth = it.w; c.lineCap = 'square'; c.stroke(P.line); c.restore(); return; }
    var col = ink(it.c);
    if (P.line) { c.strokeStyle = col; c.lineWidth = it.w; c.stroke(P.line); return; }
    c.fillStyle = col; c.fill(P.fill); c.fill(P.caps);
  }
  function arrowHead(c, x1, y1, x2, y2, w) {
    var a = Math.atan2(y2 - y1, x2 - x1), L = 12 + w * 2.2;
    c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - L * Math.cos(a - .42), y2 - L * Math.sin(a - .42)); c.lineTo(x2 - L * Math.cos(a + .42), y2 - L * Math.sin(a + .42)); c.closePath(); c.fill();
  }
  function drawShape(c, it) {
    var col = ink(it.c); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = it.w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    if (it.k === 'line' || it.k === 'arrow' || it.k === 'darrow') {
      var a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), cut = it.k === 'line' ? 0 : 8 + it.w;
      c.moveTo(it.x1 + (it.k === 'darrow' ? Math.cos(a) * cut : 0), it.y1 + (it.k === 'darrow' ? Math.sin(a) * cut : 0)); c.lineTo(it.x2 - Math.cos(a) * cut, it.y2 - Math.sin(a) * cut); c.stroke();
      if (it.k !== 'line') arrowHead(c, it.x1, it.y1, it.x2, it.y2, it.w);
      if (it.k === 'darrow') arrowHead(c, it.x2, it.y2, it.x1, it.y1, it.w);
      return;
    }
    if (it.k === 'rect') c.rect(Math.min(it.x1, it.x2), Math.min(it.y1, it.y2), Math.abs(it.x2 - it.x1), Math.abs(it.y2 - it.y1));
    else if (it.k === 'ellipse') c.ellipse((it.x1 + it.x2) / 2, (it.y1 + it.y2) / 2, Math.abs(it.x2 - it.x1) / 2 + .01, Math.abs(it.y2 - it.y1) / 2 + .01, 0, 0, Math.PI * 2);
    else { var p = polyPts(it); c.moveTo(p[0], p[1]); for (var k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); }
    if (it.fill) { c.save(); c.globalAlpha = .22; c.fill(); c.restore(); }
    c.stroke();
  }
  function wrapNote(c, s, w) {
    var out = []; String(s || '').split('\n').forEach(function (para) {
      var line = ''; para.split(' ').forEach(function (word) { var t = line ? line + ' ' + word : word; if (c.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }); out.push(line);
    }); return out;
  }
  var NOTE = { y: ['#fff3a8', '#f0d860'], g: ['#d7f3b5', '#a9d47a'], b: ['#cfe8ff', '#8ec0ef'], p: ['#ffd6e4', '#f2a3bf'], o: ['#ffe0bd', '#f2b673'] };
  function drawNote(c, it) {
    var col = NOTE[it.col] || NOTE.y;
    c.save(); c.shadowColor = '#0004'; c.shadowBlur = 18; c.shadowOffsetY = 8;
    c.fillStyle = col[0]; c.beginPath(); c.moveTo(it.x, it.y); c.lineTo(it.x + it.w, it.y); c.lineTo(it.x + it.w, it.y + it.h - 26); c.lineTo(it.x + it.w - 26, it.y + it.h); c.lineTo(it.x, it.y + it.h); c.closePath(); c.fill(); c.restore();
    c.fillStyle = col[1]; c.beginPath(); c.moveTo(it.x + it.w, it.y + it.h - 26); c.lineTo(it.x + it.w - 26, it.y + it.h - 26); c.lineTo(it.x + it.w - 26, it.y + it.h); c.closePath(); c.fill();
    c.fillStyle = '#ffffff99'; c.save(); c.translate(it.x + it.w / 2, it.y); c.rotate(-.04); c.fillRect(-34, -10, 68, 20); c.restore();
    if (it._editing) return;
    c.fillStyle = '#3a2817'; var fs = it.fs || 24; c.font = '600 ' + fs + 'px ' + FU;
    var lines = wrapNote(c, it.s, it.w - 32), y = it.y + 22 + fs;
    lines.forEach(function (l) { if (y < it.y + it.h - 8) c.fillText(l, it.x + 16, y); y += fs * 1.3; });
  }
  function niceStep(r) { var s = Math.pow(10, Math.floor(Math.log10(r / 8))), m = r / 8 / s; return s * (m > 5 ? 10 : m > 2 ? 5 : m > 1 ? 2 : 1); }
  var GCOL = ['#1f78d1', '#c0392b', '#27ae60', '#8e44ad'];
  function drawGraph(c, it) {
    var x0 = it.x, y0 = it.y, W = it.w, H = it.h, xr = it.xr, yr = it.yr, dk = dark();
    function X(v) { return x0 + (v - xr[0]) / (xr[1] - xr[0]) * W; } function Y(v) { return y0 + H - (v - yr[0]) / (yr[1] - yr[0]) * H; }
    c.save(); c.fillStyle = dk ? '#ffffff0d' : '#ffffffcc'; c.strokeStyle = dk ? '#ffffff40' : '#c9b48c'; c.lineWidth = 1.2;
    c.beginPath(); c.rect(x0, y0, W, H); c.fill(); c.stroke(); c.clip();
    var sx = niceStep(xr[1] - xr[0]), sy = niceStep(yr[1] - yr[0]);
    c.strokeStyle = dk ? '#ffffff18' : '#e6dcc6'; c.lineWidth = 1; c.beginPath();
    for (var gx = Math.ceil(xr[0] / sx) * sx; gx <= xr[1]; gx += sx) { c.moveTo(X(gx), y0); c.lineTo(X(gx), y0 + H); }
    for (var gy = Math.ceil(yr[0] / sy) * sy; gy <= yr[1]; gy += sy) { c.moveTo(x0, Y(gy)); c.lineTo(x0 + W, Y(gy)); }
    c.stroke();
    var axc = dk ? '#f4f1e6' : '#3a2817'; c.strokeStyle = axc; c.fillStyle = axc; c.lineWidth = 2; c.beginPath();
    var ax = clamp(Y(0), y0, y0 + H), ay = clamp(X(0), x0, x0 + W);
    c.moveTo(x0, ax); c.lineTo(x0 + W, ax); c.moveTo(ay, y0); c.lineTo(ay, y0 + H); c.stroke();
    c.font = '600 13px ' + FU; c.textAlign = 'center';
    for (var tx = Math.ceil(xr[0] / sx) * sx; tx <= xr[1]; tx += sx) { if (Math.abs(tx) < sx / 2 || X(tx) < x0 + 14 || X(tx) > x0 + W - 14) continue; c.fillRect(X(tx) - .75, ax - 4, 1.5, 8); c.fillText(+tx.toFixed(6), X(tx), ax + 18); }
    c.textAlign = 'right';
    for (var ty = Math.ceil(yr[0] / sy) * sy; ty <= yr[1]; ty += sy) { if (Math.abs(ty) < sy / 2 || Y(ty) < y0 + 12 || Y(ty) > y0 + H - 10) continue; c.fillRect(ay - 4, Y(ty) - .75, 8, 1.5); c.fillText(+ty.toFixed(6), ay - 7, Y(ty) + 4); }
    c.font = 'italic 600 16px ' + FM; c.textAlign = 'left'; c.fillText('x', x0 + W - 14, ax - 8); c.fillText('y', ay + 8, y0 + 16);
    (it.fns || []).forEach(function (fn, k) {
      if (!fn.src) return; var f; try { f = compile(fn.src); } catch (e) { return; }
      c.strokeStyle = fn.c || GCOL[k % 4]; c.lineWidth = 3; c.beginPath(); var pen = false, last = null;
      for (var px = 0; px <= W; px += 1.5) {
        var xv = xr[0] + px / W * (xr[1] - xr[0]), yv = f(xv);
        if (!isFinite(yv) || (last != null && Math.abs(yv - last) > (yr[1] - yr[0]) * 2)) { pen = false; last = null; continue; }
        var yy = Y(yv); if (!pen) { c.moveTo(x0 + px, yy); pen = true; } else c.lineTo(x0 + px, yy); last = yv;
      }
      c.stroke();
    });
    c.restore();
    // legend
    c.save(); c.textAlign = 'left'; c.font = '600 15px ' + FM;
    var ly = y0 + 10; (it.fns || []).forEach(function (fn, k) { if (!fn.src) return; c.fillStyle = fn.c || GCOL[k % 4]; c.fillRect(x0 + 10, ly + 6, 16, 4); c.fillText('y = ' + fn.src.replace(/^y=/i, ''), x0 + 32, ly + 13); ly += 22; });
    c.restore();
  }
  function drawPTable(c, it) {
    var u = it.w / 18, gap = u * .06, x0 = it.x, y0 = it.y;
    c.save(); c.textAlign = 'center';
    for (var z = 1; z <= 118; z++) {
      var p = pos(z), x = x0 + p[0] * u, y = y0 + p[1] * u + (p[1] >= 8 ? u * .4 : 0);
      c.fillStyle = cat(z); roundRect(c, x + gap, y + gap, u - gap * 2, u - gap * 2, u * .08); c.fill();
      c.fillStyle = '#3a2817'; c.font = '600 ' + (u * .2) + 'px ' + FU; c.fillText(z, x + u / 2, y + u * .28);
      c.font = '700 ' + (u * .38) + 'px ' + FD; c.fillText(ELEM[z - 1], x + u / 2, y + u * .72);
    }
    c.fillStyle = dark() ? '#f4f1e6' : '#3a2817'; c.font = '600 ' + (u * .42) + 'px ' + FD; c.textAlign = 'left'; c.fillText('The periodic table', x0 + u * 2.3, y0 + u * .62);
    c.font = '700 ' + (u * .2) + 'px ' + FU;
    for (var g = 1; g <= 18; g++) { if (g === 1 || g === 18 || (g >= 3 && g <= 12) || g === 2 || g >= 13) { } }
    c.restore();
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function drawStamp(c, it) {
    var S = STAMPS[it.k]; if (!S) return; var col = ink(it.c);
    c.save(); c.translate(it.x, it.y); c.scale(it.s, it.s); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
    if (S.liquid && it.liq !== false) { c.save(); c.beginPath(); S.liquid(c); c.fillStyle = it.lc || '#6ec6ff'; c.globalAlpha = .55; c.fill(); c.restore(); }
    c.beginPath(); S.draw(c); c.stroke();
    if (S.extra) S.extra(c);
    if (S.letter) { c.font = '800 20px ' + FU; c.textAlign = 'center'; c.fillText(S.letter, 0, 7); }
    c.restore();
  }
  function drawItem(c, it) {
    if (it.t === 'ink') drawInk(c, it);
    else if (it.t === 'shape') drawShape(c, it);
    else if (it.t === 'text') { if (it._editing) return; c.fillStyle = ink(it.c); c.font = '500 ' + it.size + 'px ' + FD; c.textBaseline = 'alphabetic'; textLines(it).forEach(function (l, k) { c.fillText(l, it.x, it.y + it.size * (1.25 * k + 1)); }); }
    else if (it.t === 'eq') { var L = eqBox(it); c.fillStyle = ink(it.c); L.draw(c, it.x, it.y + L.a); }
    else if (it.t === 'note') drawNote(c, it);
    else if (it.t === 'graph') drawGraph(c, it);
    else if (it.t === 'ptable') drawPTable(c, it);
    else if (it.t === 'stamp') drawStamp(c, it);
    else if (it.t === 'plane') drawPlane(c, it);
    else if (it.t === 'img') { var im = imgOf(it.src); c.save(); c.shadowColor = '#0003'; c.shadowBlur = 14; c.shadowOffsetY = 6; if (im.complete && im.naturalWidth) c.drawImage(im, it.x, it.y, it.w, it.h); else { c.fillStyle = '#eee'; c.fillRect(it.x, it.y, it.w, it.h); } c.restore(); }
  }
  function drawPage(c, pg, x0, y0, x1, y1, z) {
    var saved = B.cur; // ink() reads the current page's background
    var idx = B.pages.indexOf(pg); if (idx >= 0) B.cur = idx;
    curZ = z; drawBg(c, pg.bg, x0, y0, x1, y1, z);
    pg.items.forEach(function (it) { var b = bounds(it); if (b.x > x1 || b.y > y1 || b.x + b.w < x0 || b.y + b.h < y0) return; drawItem(c, it); });
    B.cur = saved;
  }

  /* ================================================================
     DOM
     ================================================================ */
  var root = el('section', 'wb');
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Classroom board'); root.hidden = true;
  function tb(id, icon, label, key) { return '<button type="button" class="wb__tool" data-tool="' + id + '" aria-label="' + label + (key ? ' (' + key + ')' : '') + '" title="' + label + (key ? ' · ' + key : '') + '">' + icon + '</button>'; }
  root.innerHTML =
    '<canvas class="wb__canvas" data-canvas></canvas>' +
    '<canvas class="wb__fx" data-fx aria-hidden="true"></canvas>' +
    '<div class="wb__curtain" data-curtain hidden><div class="wb__curtain-cloth"></div><button type="button" class="wb__curtain-grip" data-curtain-grip aria-label="Drag to reveal">' + I.curtain + '<span>Drag to reveal</span></button></div>' +
    '<div class="wb__ruler" data-ruler hidden><svg data-ruler-svg></svg><button type="button" class="wb__knob" data-ruler-rot aria-label="Rotate ruler"></button><output data-ruler-deg></output></div>' +
    '<div class="wb__protr" data-protr hidden><svg data-protr-svg viewBox="-200 -200 400 210"></svg><button type="button" class="wb__knob wb__knob--arm" data-protr-arm aria-label="Measure an angle"></button><button type="button" class="wb__knob" data-protr-rot aria-label="Rotate protractor"></button><output data-protr-deg>0°</output></div>' +
    '<div class="wb__editor" data-editor hidden></div>' +
    '<div class="wb__selbar" data-selbar hidden>' +
      '<button type="button" data-act="edit" aria-label="Edit">' + I.pen + '</button>' +
      '<button type="button" data-act="dup" aria-label="Duplicate (Ctrl+D)">' + I.copy + '</button>' +
      '<button type="button" data-act="front" aria-label="Bring to front">' + I.front + '</button>' +
      '<span class="wb__selcols" data-selcols></span>' +
      '<button type="button" data-act="del" aria-label="Delete">' + I.trash + '</button>' +
    '</div>' +

    // top bar
    '<header class="wb__top">' +
      '<div class="wb__brand"><span class="wb__leaf">' + I.leaf + '</span><div><small>Testoo · Classroom</small><input class="wb__title" data-title aria-label="Board title" maxlength="60"></div></div>' +
      '<div class="wb__topacts">' +
        '<button type="button" class="wb__chip" data-pop="bg">' + I.bg + '<span>Background</span></button>' +
        '<button type="button" class="wb__chip" data-pop="export">' + I.down + '<span>Export</span></button>' +
        '<button type="button" class="wb__chip" data-settings-open aria-label="Customise the board" title="Customise">' + I.gear + '<span>Customise</span></button>' +
        '<button type="button" class="wb__chip" data-keys aria-label="Keyboard shortcuts (?)" title="Shortcuts · ?">' + I.keys + '<span>Keys</span></button>' +
        '<button type="button" class="wb__chip" data-minimode aria-label="Clean screen (F)" title="Clean screen · F">' + I.mini + '<span>Clean screen</span></button>' +
        '<button type="button" class="wb__chip wb__chip--gold" data-present>' + I.play + '<span>Present</span></button>' +
        '<button type="button" class="wb__seal" data-close aria-label="Close the board">' + I.close + '</button>' +
      '</div>' +
    '</header>' +

    // pages
    '<aside class="wb__pages" data-pages-panel>' +
      '<button type="button" class="wb__pagetoggle" data-pages-toggle aria-expanded="true" aria-label="Pages">' + I.pages + '<b data-page-no>1 / 1</b></button>' +
      '<div class="wb__thumbs" data-thumbs></div>' +
      '<button type="button" class="wb__addpage" data-addpage>' + I.plus + '<span>New page</span></button>' +
    '</aside>' +

    // dock
    '<nav class="wb__dock" data-dock aria-label="Board tools"></nav>' +
    '<div class="wb__pop" data-popover hidden></div>' +

    // zoom
    '<div class="wb__zoom"><button type="button" data-zoom="-1" aria-label="Zoom out">' + I.minus + '</button><button type="button" data-zoom="0" class="wb__zoomval" aria-label="Reset zoom"><span data-zoomval>100%</span></button><button type="button" data-zoom="1" aria-label="Zoom in">' + I.plus + '</button><button type="button" data-fit aria-label="Fit to content">' + I.fit + '</button></div>' +

    // timer
    '<div class="wb__timer" data-timer hidden><div class="wb__timer-bar" data-timer-drag><span>' + I.timer + 'Timer</span><button type="button" data-timer-x aria-label="Close timer">' + I.close + '</button></div>' +
      '<div class="wb__timer-face"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="t-track"/><circle cx="60" cy="60" r="52" class="t-arc" data-timer-arc/></svg><output data-timer-out>05:00</output></div>' +
      '<div class="wb__timer-pre">' + [1, 3, 5, 10, 15].map(function (m) { return '<button type="button" data-tmin="' + m + '">' + m + 'm</button>'; }).join('') + '</div>' +
      '<div class="wb__timer-acts"><button type="button" class="wb__btn" data-timer-go>Start</button><button type="button" class="wb__btn wb__btn--ghost" data-timer-reset>Reset</button></div>' +
    '</div>' +

    // presenting
    '<div class="wb__present" data-presentbar hidden><button type="button" data-prev aria-label="Previous page">‹</button><b data-present-no></b><button type="button" data-next aria-label="Next page">›</button><button type="button" data-present-tool="laser" aria-label="Laser">' + I.laser + '</button><button type="button" data-present-tool="pen" aria-label="Pen">' + I.pen + '</button><button type="button" data-unpresent aria-label="Stop presenting">' + I.close + '</button></div>' +
    '<div class="wb__mini" data-mini hidden role="toolbar" aria-label="Board tools, compact"><span class="wb__mini-grip" data-mini-grip aria-hidden="true"><i></i><i></i><i></i></span><div class="wb__mini-items" data-mini-items></div><button type="button" data-minimode class="wb__mini-exp" aria-label="Show all tools (F)" title="Show all tools · F">' + I.expand + '</button></div>' +
    '<div class="wb__edge wb__edge--l" data-edge="left" aria-hidden="true"></div><div class="wb__edge wb__edge--r" data-edge="right" aria-hidden="true"></div>' +
    '<div class="wb__set" data-settings hidden role="dialog" aria-modal="true" aria-label="Board settings"></div>' +
    '<div class="wb__hud" data-hud aria-hidden="true"></div>' +
    '<div class="wb__keys" data-keysheet hidden role="dialog" aria-label="Keyboard shortcuts"></div>' +
    '<div class="wb__toast" data-toast role="status" hidden></div>' +
    '<input type="file" accept="image/*" data-file hidden multiple>';
  document.body.appendChild(root);

  var cv = $('[data-canvas]', root), ctx = cv.getContext('2d'), fx = $('[data-fx]', root), fctx = fx.getContext('2d');
  var W = 0, H = 0;
  function resize() {
    W = root.clientWidth; H = root.clientHeight;
    [cv, fx].forEach(function (k) { k.width = Math.round(W * DPR); k.height = Math.round(H * DPR); k.style.width = W + 'px'; k.style.height = H + 'px'; });
    dirty(); placeRuler(); placeProtr(); if (!mini.hidden) placeMini();
  }
  addEventListener('resize', function () { if (!root.hidden) resize(); });

  /* ================================================================
     Graph plane: live, GeoGebra-style graphing on the board
     ================================================================ */
  var ECOL = ['#1f78d1', '#c0392b', '#27ae60', '#8e44ad', '#e67e22', '#16a085', '#b8860b', '#34495e'];
  var graphEdit = null, trace = null, exporting = false, curZ = 1;
  function topComma(s2) { var d = 0; for (var k = 0; k < s2.length; k++) { var c = s2.charAt(k); if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 0) return k; } return -1; }
  function prep(src) { return String(src || '').replace(/\|([^|]+)\|/g, 'abs($1)').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt'); }
  function planeEnv(it) { if (!it._env) it._env = {}; var sl = it.sl || {}; Object.keys(sl).forEach(function (k) { it._env[k] = sl[k].v; }); return it._env; }
  function parseExpr(it, e) {
    if (e._P && e._src === e.src && e._envOf === it._env) return e._P;
    var env = planeEnv(it), src = prep(e.src).trim(), P, m;
    try {
      if (!src) P = { k: 'none' };
      else if ((m = /^(?:([A-Za-z]\w*)\s*=\s*)?\((.*)\)$/.exec(src)) && topComma(m[2]) >= 0) { var at = topComma(m[2]); P = { k: 'pt', name: m[1] || '', fx: compile(m[2].slice(0, at), env), fy: compile(m[2].slice(at + 1), env) }; }
      else if ((m = /^x\s*=\s*(.+)$/i.exec(src))) P = { k: 'vline', f: compile(m[1], env) };
      else if ((m = /^y\s*(<=|>=|<|>|≤|≥)\s*(.+)$/i.exec(src))) P = { k: 'ineq', op: m[1], f: compile(m[2], env) };
      else { var nm = /^([a-df-wz])\s*\(\s*x\s*\)\s*=/i.exec(src); P = { k: 'fn', f: compile(src.replace(/^(?:y|[a-z]\s*\(\s*x\s*\))\s*=\s*/i, ''), env), name: nm ? nm[1] : '' }; }
    } catch (err) { P = { k: 'err', msg: err.message }; }
    P.params = []; ['f', 'fx', 'fy'].forEach(function (k) { if (P[k] && P[k].params) P.params = P.params.concat(P[k].params); });
    e._P = P; e._src = e.src; e._envOf = it._env; return P;
  }
  function ensureSliders(it) {
    it.sl = it.sl || {}; var used = {};
    (it.ex || []).forEach(function (e) { parseExpr(it, e).params.forEach(function (p) { used[p] = 1; if (!it.sl[p]) it.sl[p] = { v: 1, min: -5, max: 5 }; }); });
    planeEnv(it); return Object.keys(used).sort();
  }
  function PX(it, v) { return it.x + it.ox + v * it.ux; }
  function PY(it, v) { return it.y + it.oy - v * it.uy; }
  function UX(it, wx) { return (wx - it.x - it.ox) / it.ux; }
  function UY(it, wy) { return (it.y + it.oy - wy) / it.uy; }
  function nice(raw) { var p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return p * (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10); }
  function fmt(v) { if (Math.abs(v) < 1e-9) return '0'; var a = Math.abs(v), t = a >= 10000 || a < .001 ? v.toPrecision(3) : String(Math.round(v * 100) / 100); return t.replace('-', '−'); }
  function bisect(f, a, b) { var fa = f(a); for (var k = 0; k < 40; k++) { var m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2; }
  function haloText(c, t, x, y, bg) { c.save(); c.lineJoin = 'round'; c.lineWidth = 4 / curZ; c.strokeStyle = bg; c.strokeText(t, x, y); c.restore(); c.fillText(t, x, y); }
  function drawPlane(c, it) {
    var dk = dark(), Z = curZ, x0 = it.x, y0 = it.y, w = it.w, h = it.h, bg = dk ? '#1c2a33' : '#fffdf8', now = performance.now();
    var used = ensureSliders(it); it._used = used;
    c.save();
    roundRect(c, x0, y0, w, h, 16); c.fillStyle = dk ? 'rgba(10,16,30,.55)' : '#fffdf8'; c.fill();
    c.lineWidth = 1.3 / Z; c.strokeStyle = dk ? '#ffffff2a' : '#dcc9a2'; c.stroke(); c.clip();
    var xmin = UX(it, x0), xmax = UX(it, x0 + w), ymin = UY(it, y0 + h), ymax = UY(it, y0);
    var sx = nice(72 / (it.ux * Z)), sy = nice(72 / (it.uy * Z)), k2;
    if (it.grid !== false) {
      var mx = sx / 5, my = sy / 5; c.lineWidth = 1 / Z; c.strokeStyle = dk ? '#ffffff0c' : '#f1e8d6'; c.beginPath();
      if (mx * it.ux * Z > 7) for (k2 = Math.ceil(xmin / mx) * mx; k2 <= xmax; k2 += mx) { c.moveTo(PX(it, k2), y0); c.lineTo(PX(it, k2), y0 + h); }
      if (my * it.uy * Z > 7) for (k2 = Math.ceil(ymin / my) * my; k2 <= ymax; k2 += my) { c.moveTo(x0, PY(it, k2)); c.lineTo(x0 + w, PY(it, k2)); }
      c.stroke(); c.strokeStyle = dk ? '#ffffff1f' : '#e3d3b0'; c.beginPath();
      for (k2 = Math.ceil(xmin / sx) * sx; k2 <= xmax; k2 += sx) { c.moveTo(PX(it, k2), y0); c.lineTo(PX(it, k2), y0 + h); }
      for (k2 = Math.ceil(ymin / sy) * sy; k2 <= ymax; k2 += sy) { c.moveTo(x0, PY(it, k2)); c.lineTo(x0 + w, PY(it, k2)); }
      c.stroke();
    }
    var ax = PY(it, 0), ay = PX(it, 0), axc = dk ? '#f4f1e6' : '#3a2817', A = 9 / Z;
    c.strokeStyle = axc; c.fillStyle = axc; c.lineWidth = 1.8 / Z; c.lineCap = 'round';
    if (ax >= y0 && ax <= y0 + h) { c.beginPath(); c.moveTo(x0, ax); c.lineTo(x0 + w - 2 / Z, ax); c.stroke(); c.beginPath(); c.moveTo(x0 + w - 1 / Z, ax); c.lineTo(x0 + w - A * 1.5, ax - A * .6); c.lineTo(x0 + w - A * 1.5, ax + A * .6); c.closePath(); c.fill(); }
    if (ay >= x0 && ay <= x0 + w) { c.beginPath(); c.moveTo(ay, y0 + h); c.lineTo(ay, y0 + 2 / Z); c.stroke(); c.beginPath(); c.moveTo(ay, y0 + 1 / Z); c.lineTo(ay - A * .6, y0 + A * 1.5); c.lineTo(ay + A * .6, y0 + A * 1.5); c.closePath(); c.fill(); }
    // tick labels sit on the axes, or on the edge when an axis is off screen
    c.font = '700 ' + (12 / Z) + 'px ' + FU; c.textBaseline = 'middle';
    var lyX = clamp(ax + 15 / Z, y0 + 12 / Z, y0 + h - 12 / Z), lxY = clamp(ay - 8 / Z, x0 + 34 / Z, x0 + w - 6 / Z);
    c.textAlign = 'center';
    for (k2 = Math.ceil(xmin / sx) * sx; k2 <= xmax; k2 += sx) { var X = PX(it, k2); if (Math.abs(k2) < sx / 2 || X < x0 + 16 / Z || X > x0 + w - 26 / Z) continue; c.fillRect(X - .7 / Z, ax - 4 / Z, 1.4 / Z, 8 / Z); haloText(c, fmt(k2), X, lyX, bg); }
    c.textAlign = 'right';
    for (k2 = Math.ceil(ymin / sy) * sy; k2 <= ymax; k2 += sy) { var Y = PY(it, k2); if (Math.abs(k2) < sy / 2 || Y < y0 + 26 / Z || Y > y0 + h - 10 / Z) continue; c.fillRect(ay - 4 / Z, Y - .7 / Z, 8 / Z, 1.4 / Z); haloText(c, fmt(k2), lxY, Y, bg); }
    if (ax >= y0 && ax <= y0 + h && ay >= x0 && ay <= x0 + w) haloText(c, '0', ay - 7 / Z, ax + 13 / Z, bg);
    c.font = 'italic 600 ' + (17 / Z) + 'px ' + FM; c.textAlign = 'right';
    if (ax >= y0 && ax <= y0 + h) haloText(c, 'x', x0 + w - 8 / Z, ax - 14 / Z, bg);
    c.textAlign = 'left'; if (ay >= x0 && ay <= x0 + w) haloText(c, 'y', ay + 10 / Z, y0 + 14 / Z, bg);
    c.textBaseline = 'alphabetic';
    // expressions
    var step = 1.4 / Z, kp = [], fns = [];
    (it.ex || []).forEach(function (e, ei) {
      var P = parseExpr(it, e); if (!e.on && e.on !== undefined) return; if (P.k === 'none' || P.k === 'err') return;
      var col = e.c || ECOL[ei % ECOL.length], pr = e._born ? Math.min(1, (now - e._born) / 700) : 1; if (pr < 1) animatePlane();
      var ease = 1 - Math.pow(1 - pr, 3);
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3.2 / Z; c.lineJoin = 'round'; c.lineCap = 'round';
      if (P.k === 'vline') { var vx; try { vx = P.f(0); } catch (er) { return; } var VX = PX(it, vx); c.beginPath(); c.moveTo(VX, y0 + h); c.lineTo(VX, y0 + h - h * ease); c.stroke(); label(c, it, 'x = ' + fmt(vx), VX + 8 / Z, y0 + 22 / Z, col, bg); return; }
      if (P.k === 'pt') { var pxv, pyv; try { pxv = P.fx(0); pyv = P.fy(0); } catch (er) { return; } if (!isFinite(pxv) || !isFinite(pyv)) return; var PXp = PX(it, pxv), PYp = PY(it, pyv); c.beginPath(); c.arc(PXp, PYp, 6.5 / Z * ease, 0, Math.PI * 2); c.fill(); c.lineWidth = 2 / Z; c.strokeStyle = bg; c.stroke(); kp.push({ x: pxv, y: pyv, c: col, kind: P.name || 'Point' }); label(c, it, (P.name ? P.name + ' ' : '') + '(' + fmt(pxv) + ', ' + fmt(pyv) + ')', PXp + 10 / Z, PYp - 12 / Z, col, bg); return; }
      // y = f(x) and y < f(x): sample across the visible width
      var xs = [], ys = [], seg = [], segs = [], f = P.f, lim = w * ease;
      for (var px = 0; px <= lim + step; px += step) {
        var xv = UX(it, x0 + Math.min(px, lim)), yv; try { yv = f(xv); } catch (er) { yv = NaN; }
        xs.push(xv); ys.push(yv);
        var Yp = PY(it, yv), prev = seg.length ? seg[seg.length - 1] : null;
        if (!isFinite(yv) || (prev && Math.abs(Yp - prev[1]) > h * 2 && (Yp < y0 || Yp > y0 + h || prev[1] < y0 || prev[1] > y0 + h))) { if (seg.length > 1) segs.push(seg); seg = []; if (!isFinite(yv)) continue; }
        seg.push([x0 + Math.min(px, lim), clamp(Yp, y0 - h * 3, y0 + h * 4)]);
      }
      if (seg.length > 1) segs.push(seg);
      if (P.k === 'ineq') {
        var up = /^>/.test(P.op) || P.op === '≥'; c.save(); c.globalAlpha = .13;
        segs.forEach(function (sg) { c.beginPath(); c.moveTo(sg[0][0], up ? y0 : y0 + h); sg.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.lineTo(sg[sg.length - 1][0], up ? y0 : y0 + h); c.closePath(); c.fill(); });
        c.restore(); if (!/=|≤|≥/.test(P.op)) c.setLineDash([9 / Z, 7 / Z]);
      }
      segs.forEach(function (sg) { c.beginPath(); c.moveTo(sg[0][0], sg[0][1]); for (var q = 1; q < sg.length; q++) c.lineTo(sg[q][0], sg[q][1]); c.stroke(); });
      c.setLineDash([]);
      if (pr >= 1 && P.k === 'fn') fns.push({ f: f, xs: xs, ys: ys, c: col });
      // a name tag near the right end of the curve
      if (pr >= 1) { for (var li = Math.floor(xs.length * .9); li > xs.length * .5; li--) { var ly = PY(it, ys[li]); if (isFinite(ly) && ly > y0 + 30 / Z && ly < y0 + h - 30 / Z) { label(c, it, (P.k === 'ineq' ? 'y ' + P.op + ' ' : (P.name ? P.name + '(x) = ' : 'y = ')) + prep(e.src).replace(/^(?:y|[a-z]\s*\(\s*x\s*\))\s*(=|<=|>=|<|>)\s*/i, ''), x0 + li * step - 6 / Z, ly - 16 / Z, col, bg, true); break; } } }
    });
    // key points: roots, turning points, y-intercepts, crossings
    if (it.kp !== false) {
      fns.forEach(function (F) {
        var xs = F.xs, ys = F.ys;
        for (var k = 1; k < xs.length; k++) {
          var a = ys[k - 1], b = ys[k]; if (!isFinite(a) || !isFinite(b)) continue;
          if (a === 0) kp.push({ x: xs[k - 1], y: 0, c: F.c, kind: 'Root' });
          else if (a * b < 0 && Math.abs(a - b) < (ymax - ymin)) { var r = bisect(F.f, xs[k - 1], xs[k]); kp.push({ x: r, y: 0, c: F.c, kind: 'Root' }); }
          if (k > 1 && isFinite(ys[k - 2])) { var d1 = a - ys[k - 2], d2 = b - a; if (d1 * d2 < 0 && Math.abs(d1) + Math.abs(d2) < (ymax - ymin) * .2) kp.push({ x: xs[k - 1], y: a, c: F.c, kind: d1 > 0 ? 'Maximum' : 'Minimum' }); }
        }
        if (xmin < 0 && xmax > 0) { var y0v; try { y0v = F.f(0); } catch (er) {} if (isFinite(y0v)) kp.push({ x: 0, y: y0v, c: F.c, kind: 'y-intercept' }); }
      });
      for (var i1 = 0; i1 < fns.length; i1++) for (var i2 = i1 + 1; i2 < fns.length; i2++) {
        var F1 = fns[i1], F2 = fns[i2], n2 = Math.min(F1.ys.length, F2.ys.length);
        for (var k3 = 1; k3 < n2; k3++) { var da = F1.ys[k3 - 1] - F2.ys[k3 - 1], db = F1.ys[k3] - F2.ys[k3]; if (isFinite(da) && isFinite(db) && da * db < 0 && Math.abs(da - db) < (ymax - ymin)) { var xr = bisect(function (x) { return F1.f(x) - F2.f(x); }, F1.xs[k3 - 1], F1.xs[k3]); kp.push({ x: xr, y: F1.f(xr), c: '#3a2817', kind: 'Crossing' }); } }
      }
      kp.forEach(function (K) { if (K.kind === 'Point') return; var X = PX(it, K.x), Y = PY(it, K.y); if (Y < y0 || Y > y0 + h) return; c.beginPath(); c.arc(X, Y, 4.6 / Z, 0, Math.PI * 2); c.fillStyle = bg; c.fill(); c.lineWidth = 2.2 / Z; c.strokeStyle = K.c; c.stroke(); });
    }
    it._kp = kp;
    c.restore();
    if (graphEdit === it.id && !exporting) {
      c.save(); c.setLineDash([8 / Z, 6 / Z]); c.strokeStyle = '#c4923a'; c.lineWidth = 2 / Z; roundRect(c, x0 - 5 / Z, y0 - 5 / Z, w + 10 / Z, h + 10 / Z, 20); c.stroke(); c.setLineDash([]);
      var hx = [clamp(x0 + w - 30 / Z, x0, x0 + w), clamp(ax, y0 + 30 / Z, y0 + h - 30 / Z)], hy = [clamp(ay, x0 + 30 / Z, x0 + w - 30 / Z), y0 + 30 / Z];
      it._hx = hx; it._hy = hy;
      [[hx, '↔'], [hy, '↕']].forEach(function (H) {
        var g = c.createRadialGradient(H[0][0] - 3 / Z, H[0][1] - 4 / Z, 1, H[0][0], H[0][1], 14 / Z); g.addColorStop(0, '#fff7da'); g.addColorStop(.6, '#e9c46a'); g.addColorStop(1, '#c4923a');
        c.beginPath(); c.arc(H[0][0], H[0][1], 13 / Z, 0, Math.PI * 2); c.fillStyle = g; c.shadowColor = '#0006'; c.shadowBlur = 8; c.fill(); c.shadowBlur = 0; c.lineWidth = 2 / Z; c.strokeStyle = '#fffaf0'; c.stroke();
        c.fillStyle = '#5e3b1c'; c.font = '800 ' + (15 / Z) + 'px ' + FU; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(H[1], H[0][0], H[0][1] + 1 / Z); c.textBaseline = 'alphabetic';
      });
      c.restore();
    }
  }
  function label(c, it, t, x, y, col, bg, right) {
    var Z = curZ; c.save(); c.font = 'italic 600 ' + (15 / Z) + 'px ' + FM; var tw = c.measureText(t).width + 16 / Z, hh = 24 / Z;
    var lx = right ? x - tw : x; lx = clamp(lx, it.x + 6 / Z, it.x + it.w - tw - 6 / Z); var ly = clamp(y - hh / 2, it.y + 6 / Z, it.y + it.h - hh - 6 / Z);
    roundRect(c, lx, ly, tw, hh, hh / 2); c.fillStyle = bg; c.globalAlpha = .92; c.fill(); c.globalAlpha = 1; c.lineWidth = 1.5 / Z; c.strokeStyle = col; c.stroke();
    c.fillStyle = col; c.textBaseline = 'middle'; c.fillText(t, lx + 8 / Z, ly + hh / 2 + 1 / Z); c.restore();
  }
  var animOn = false;
  function animatePlane() { if (animOn) return; animOn = true; requestAnimationFrame(function () { animOn = false; dirty(); }); }
  function planeHandle(it, w) { var r = 18 / cam.z; if (it._hx && Math.hypot(w[0] - it._hx[0], w[1] - it._hx[1]) < r) return 'x'; if (it._hy && Math.hypot(w[0] - it._hy[0], w[1] - it._hy[1]) < r) return 'y'; return null; }
  function inPlane(it, w) { return it && w[0] >= it.x && w[0] <= it.x + it.w && w[1] >= it.y && w[1] <= it.y + it.h; }
  function planeAt(w) { var a = page().items; for (var k = a.length - 1; k >= 0; k--) if (a[k].t === 'plane' && inPlane(a[k], w)) return a[k]; return null; }
  function traceAt(q) {
    var w = toWorld(q[0], q[1]), gp = (tool === 'select' || tool === 'hand' || graphEdit) ? planeAt(w) : null, best = null, bd = 1e9;
    if (gp) {
      (gp._kp || []).forEach(function (K) { var s2 = toScreen(PX(gp, K.x), PY(gp, K.y)), d = Math.hypot(s2[0] - q[0], s2[1] - q[1]); if (d < 14 && d < bd) { bd = d; best = { sx: s2[0], sy: s2[1], c: K.c, t: K.kind + '  (' + fmt(K.x) + ', ' + fmt(K.y) + ')' }; } });
      if (!best) (gp.ex || []).forEach(function (e) {
        var P = parseExpr(gp, e); if (P.k !== 'fn' || e.on === false) return; var xv = UX(gp, w[0]), yv; try { yv = P.f(xv); } catch (er) { return; } if (!isFinite(yv)) return;
        var s3 = toScreen(w[0], PY(gp, yv)), d = Math.abs(s3[1] - q[1]); if (d < 22 && d < bd) { bd = d; best = { sx: s3[0], sy: s3[1], c: e.c, t: '(' + fmt(xv) + ', ' + fmt(yv) + ')' }; }
      });
    }
    var key = best ? best.t + best.sx.toFixed(0) : '', old = trace ? trace.t + trace.sx.toFixed(0) : '';
    if (key !== old) { trace = best; fxDirty(); }
  }
  function drawTrace() {
    if (!trace) return; var T = trace;
    fctx.save(); fctx.beginPath(); fctx.arc(T.sx, T.sy, 7, 0, Math.PI * 2); fctx.fillStyle = '#fff'; fctx.fill(); fctx.lineWidth = 3; fctx.strokeStyle = T.c; fctx.stroke();
    fctx.font = '800 13px ' + FU; var tw = fctx.measureText(T.t).width + 20, lx = clamp(T.sx + 12, 6, W - tw - 6), ly = clamp(T.sy - 40, 6, H - 36);
    roundRect(fctx, lx, ly, tw, 28, 14); fctx.fillStyle = '#2a1d12ee'; fctx.fill(); fctx.fillStyle = '#fff7e2'; fctx.textBaseline = 'middle'; fctx.fillText(T.t, lx + 10, ly + 15); fctx.restore();
  }

  /* ---------------- the algebra panel ---------------- */
  var gpanel = el('aside', 'wb__gp'); gpanel.hidden = true; gpanel.setAttribute('aria-label', 'Graph expressions'); root.appendChild(gpanel);
  var gBurst = null, gT = 0, playing = {}, playRaf = 0;
  var GCHIPS = [['Straight line', 'y = m x + c'], ['Parabola', 'y = a x^2 + b x + c'], ['Wave', 'y = a sin(b x)'], ['Growth', 'y = e^x'], ['Hyperbola', 'y = 1/x'], ['Absolute', 'y = |x|'], ['Region', 'y > x - 1'], ['Point', 'A = (2, 3)'], ['Vertical line', 'x = 3']];
  function gChange() { if (!gBurst) gBurst = snap(); clearTimeout(gT); gT = setTimeout(flushG, 800); }
  function flushG() { clearTimeout(gT); if (gBurst) { var b = gBurst; gBurst = null; if (b !== snap()) commit(b); } }
  function gItem() { return graphEdit ? byId(graphEdit) : null; }
  function openGraph(it) {
    commitEditor(); closePop(); graphEdit = it.id; sel = [it.id];
    if (tool !== 'select' && tool !== 'hand') setTool('select');
    if (!it.ex || !it.ex.length || it.ex[it.ex.length - 1].src) { it.ex = it.ex || []; it.ex.push({ id: uid(), src: '', c: ECOL[it.ex.length % ECOL.length], on: true }); }
    gpanel.hidden = false; renderGP(); dirty();
    // keep the plane clear of the panel
    var pr = gpanel.getBoundingClientRect(), rr = root.getBoundingClientRect(), right = toScreen(it.x + it.w, it.y)[0], lim = pr.left - rr.left - 20;
    if (W > 760 && right > lim) { cam.x -= Math.min(right - lim, toScreen(it.x, 0)[0] - 210); dirty(); }
    var g = window.__gsap; if (g && !calm.matches) g.fromTo(gpanel, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: 'power3.out' });
    setTimeout(function () { var ins = $$('[data-esrc]', gpanel), last = ins[ins.length - 1]; if (last && innerWidth > 760) last.focus({ preventScroll: true }); }, 60);
  }
  function closeGraph() {
    var it = gItem(); if (it && it.ex) it.ex = it.ex.filter(function (e) { return String(e.src || '').trim(); });
    graphEdit = null; gpanel.hidden = true; stopPlay(); flushG(); trace = null; dirty(); fxDirty();
  }
  function rowHTML(e, k) {
    var P = e._P || {}, on = e.on !== false;
    return '<li class="wb__gp-row' + (on ? '' : ' is-off') + '" data-eid="' + e.id + '"><button type="button" class="wb__gp-dot" data-ecol style="--c:' + e.c + '" aria-label="Change colour"><i></i></button>' +
      '<div class="wb__gp-in"><input data-esrc value="' + esc(e.src || '') + '" placeholder="' + (k ? 'Add another…' : 'Type: y = 2x + 1') + '" spellcheck="false" autocomplete="off" aria-label="Expression ' + (k + 1) + '"><small data-eerr>' + (P.k === 'err' && e.src ? esc(P.msg) : '') + '</small></div>' +
      '<button type="button" class="wb__gp-ic" data-eye aria-label="' + (on ? 'Hide' : 'Show') + '" aria-pressed="' + on + '">' + (on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 2 12s4 7 10 7a9.6 9.6 0 0 0 4.4-1"/></svg>') + '</button>' +
      '<button type="button" class="wb__gp-ic" data-edel aria-label="Remove">' + I.close + '</button></li>';
  }
  function slidersHTML(it) {
    var used = ensureSliders(it);
    if (!used.length) return '<p class="wb__gp-empty">Use a letter like <b>a</b>, <b>m</b> or <b>k</b> in an expression and a slider appears here.</p>';
    return used.map(function (n) {
      var s2 = it.sl[n], stp = Math.max(.01, nice((s2.max - s2.min) / 200));
      return '<div class="wb__gp-sl" data-sl="' + n + '"><div class="wb__gp-slhead"><b><i>' + n + '</i> = <output data-slout="' + n + '">' + fmt(s2.v) + '</output></b><button type="button" class="wb__gp-play" data-play="' + n + '" aria-label="Animate ' + n + '" aria-pressed="' + !!playing[n] + '">' + (playing[n] ? '❚❚' : '▶') + '</button></div>' +
        '<input type="range" data-slv="' + n + '" min="' + s2.min + '" max="' + s2.max + '" step="' + stp + '" value="' + s2.v + '" aria-label="' + n + '">' +
        '<div class="wb__gp-mm"><input type="number" data-slmin="' + n + '" value="' + s2.min + '" aria-label="' + n + ' from"><span>to</span><input type="number" data-slmax="' + n + '" value="' + s2.max + '" aria-label="' + n + ' to"></div></div>';
    }).join('');
  }
  function renderGP() {
    var it = gItem(); if (!it) return;
    gpanel.innerHTML = '<header class="wb__gp-head"><span class="wb__gp-badge">' + I.graph + '</span><div><p class="wb__kick">Graph</p><h3>Expressions</h3></div><button type="button" class="wb__btn wb__gp-done" data-gdone>Done</button></header>' +
      '<ul class="wb__gp-list" data-glist>' + it.ex.map(rowHTML).join('') + '</ul>' +
      '<div class="wb__gp-chips">' + GCHIPS.map(function (g) { return '<button type="button" data-gchip="' + esc(g[1]) + '" title="' + esc(g[1]) + '">' + g[0] + '</button>'; }).join('') + '</div>' +
      '<h4 class="wb__gp-h">Sliders</h4><div data-gsl>' + slidersHTML(it) + '</div>' +
      '<h4 class="wb__gp-h">View</h4><div class="wb__gp-view">' +
        '<label class="wb__toggle wb__toggle--small"><input type="checkbox" data-gkp' + (it.kp !== false ? ' checked' : '') + '><i></i><span><b>Key points</b></span></label>' +
        '<label class="wb__toggle wb__toggle--small"><input type="checkbox" data-ggrid' + (it.grid !== false ? ' checked' : '') + '><i></i><span><b>Grid</b></span></label>' +
        '<button type="button" class="wb__btn wb__btn--ghost" data-gcentre>Centre</button><button type="button" class="wb__btn wb__btn--ghost" data-gsquare>Equal axes</button></div>' +
      '<p class="wb__hint">Drag the paper to move it. Drag the gold <b>↔</b> and <b>↕</b> to stretch an axis. Scroll to zoom, with Shift for x only or Alt for y only. Point at a curve to read it.</p>';
  }
  function syncRow(row, e) {
    var it = gItem(), P = parseExpr(it, e), err = $('[data-eerr]', row);
    err.textContent = P.k === 'err' && e.src.trim() ? P.msg : '';
    if (!e._shown && (P.k === 'fn' || P.k === 'ineq' || P.k === 'vline' || P.k === 'pt')) { e._shown = true; e._born = performance.now(); }
  }
  gpanel.addEventListener('input', function (e) {
    var it = gItem(); if (!it) return; var t = e.target;
    if (t.hasAttribute('data-esrc')) {
      var row = t.closest('[data-eid]'), ex = it.ex.filter(function (x) { return x.id === row.dataset.eid; })[0]; if (!ex) return;
      ex.src = t.value; touch(it); syncRow(row, ex); gChange();
      if (ex === it.ex[it.ex.length - 1] && t.value.trim()) { var n = { id: uid(), src: '', c: ECOL[it.ex.length % ECOL.length], on: true }; it.ex.push(n); $('[data-glist]', gpanel).insertAdjacentHTML('beforeend', rowHTML(n, it.ex.length - 1)); }
      refreshSliders(); dirty(); return;
    }
    var n2 = t.dataset.slv || t.dataset.slmin || t.dataset.slmax; if (!n2) return; var s2 = it.sl[n2], v = parseFloat(t.value); if (!isFinite(v)) return;
    if (t.dataset.slv) { s2.v = v; $('[data-slout="' + n2 + '"]', gpanel).textContent = fmt(v); }
    else { if (t.dataset.slmin) s2.min = Math.min(v, s2.max - .001); else s2.max = Math.max(v, s2.min + .001); s2.v = clamp(s2.v, s2.min, s2.max); var r = $('[data-slv="' + n2 + '"]', gpanel); r.min = s2.min; r.max = s2.max; r.value = s2.v; }
    planeEnv(it); touch(it); gChange(); dirty();
  });
  function refreshSliders() { var it = gItem(), box = $('[data-gsl]', gpanel); if (!it || !box) return; var key = ensureSliders(it).join(','); if (box.dataset.k !== key) { box.dataset.k = key; box.innerHTML = slidersHTML(it); } }
  gpanel.addEventListener('change', function (e) {
    var it = gItem(); if (!it) return; var t = e.target;
    if (t.hasAttribute('data-gkp')) { it.kp = t.checked; touch(it); gChange(); dirty(); }
    if (t.hasAttribute('data-ggrid')) { it.grid = t.checked; touch(it); gChange(); dirty(); }
  });
  gpanel.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.hasAttribute('data-esrc')) { e.preventDefault(); var ins = $$('[data-esrc]', gpanel), i = ins.indexOf(e.target); if (ins[i + 1]) ins[i + 1].focus(); }
  });
  gpanel.addEventListener('click', function (e) {
    var it = gItem(); if (!it) return; var b = e.target.closest('button'); if (!b) return;
    var row = b.closest('[data-eid]'), ex = row ? it.ex.filter(function (x) { return x.id === row.dataset.eid; })[0] : null;
    if (b.hasAttribute('data-gdone')) { closeGraph(); return; }
    if (b.hasAttribute('data-ecol') && ex) { var ci = (ECOL.indexOf(ex.c) + 1) % ECOL.length; ex.c = ECOL[ci]; b.style.setProperty('--c', ex.c); touch(it); gChange(); dirty(); return; }
    if (b.hasAttribute('data-eye') && ex) { ex.on = ex.on === false; row.outerHTML = rowHTML(ex, it.ex.indexOf(ex)); touch(it); gChange(); dirty(); return; }
    if (b.hasAttribute('data-edel') && ex) { if (it.ex.length > 1) { it.ex.splice(it.ex.indexOf(ex), 1); row.remove(); } else { ex.src = ''; $('[data-esrc]', row).value = ''; syncRow(row, ex); } if (!it.ex.length || it.ex[it.ex.length - 1].src) { var n = { id: uid(), src: '', c: ECOL[it.ex.length % ECOL.length], on: true }; it.ex.push(n); $('[data-glist]', gpanel).insertAdjacentHTML('beforeend', rowHTML(n, it.ex.length - 1)); } touch(it); refreshSliders(); gChange(); dirty(); return; }
    if (b.dataset.gchip) { var last = it.ex[it.ex.length - 1]; if (last && last.src) { last = { id: uid(), src: '', c: ECOL[it.ex.length % ECOL.length], on: true }; it.ex.push(last); } last.src = b.dataset.gchip; last._shown = true; last._born = performance.now(); var n3 = { id: uid(), src: '', c: ECOL[it.ex.length % ECOL.length], on: true }; it.ex.push(n3); touch(it); gChange(); var keep = $('[data-gsl]', gpanel); renderGP(); dirty(); return; }
    if (b.dataset.play) { var nm = b.dataset.play; if (playing[nm]) delete playing[nm]; else playing[nm] = 1; b.setAttribute('aria-pressed', String(!!playing[nm])); b.textContent = playing[nm] ? '❚❚' : '▶'; runPlay(); return; }
    if (b.hasAttribute('data-gcentre')) { var g = window.__gsap, to = { ox: it.w / 2, oy: it.h / 2, ux: 40, uy: 40 }; gChange(); if (g && !calm.matches) g.to(it, Object.assign({ duration: .6, ease: 'power3.inOut', onUpdate: function () { touch(it); dirty(); } }, to)); else { Object.assign(it, to); touch(it); dirty(); } return; }
    if (b.hasAttribute('data-gsquare')) { var u = Math.sqrt(it.ux * it.uy), g2 = window.__gsap; gChange(); if (g2 && !calm.matches) g2.to(it, { ux: u, uy: u, duration: .5, ease: 'power3.inOut', onUpdate: function () { touch(it); dirty(); } }); else { it.ux = it.uy = u; touch(it); dirty(); } return; }
  });
  var lastT = 0;
  function runPlay() {
    if (playRaf) return; lastT = performance.now();
    (function tick(t) {
      var it = gItem(), names = Object.keys(playing);
      if (!it || !names.length) { playRaf = 0; return; }
      var dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
      names.forEach(function (n) { var s2 = it.sl[n]; if (!s2) return; s2._d = s2._d || 1; s2.v += s2._d * (s2.max - s2.min) * dt / 4; if (s2.v > s2.max) { s2.v = s2.max; s2._d = -1; } if (s2.v < s2.min) { s2.v = s2.min; s2._d = 1; } var o = $('[data-slout="' + n + '"]', gpanel), r = $('[data-slv="' + n + '"]', gpanel); if (o) o.textContent = fmt(s2.v); if (r) r.value = s2.v; });
      planeEnv(it); touch(it); dirty(); save();
      playRaf = requestAnimationFrame(tick);
    })(lastT);
  }
  function stopPlay() { playing = {}; if (playRaf) cancelAnimationFrame(playRaf); playRaf = 0; }
  function newPlane(c0, open) {
    var it = addItem({ t: 'plane', x: c0[0] - 380, y: c0[1] - 250, w: 760, h: 500, ox: 380, oy: 250, ux: 40, uy: 40, ex: [], sl: {}, kp: true, grid: true });
    setTool('select'); if (open) openGraph(it); return it;
  }

  /* ---------------- render loop ---------------- */
  var need = false, live = null, laserPts = [], spotOn = false, spotX = -999, spotY = -999, marquee = null;
  var needFx = false;
  function dirty() { if (!need) { need = true; requestAnimationFrame(frame); } }
  // the effects layer (eraser ring, laser, spotlight) repaints alone, without redrawing the board
  function fxDirty() { if (need || needFx) return; needFx = true; requestAnimationFrame(function () { needFx = false; if (!need && !root.hidden) drawFx(); }); }
  function frame() {
    need = false; if (root.hidden) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * cam.x, DPR * cam.y);
    var x0 = -cam.x / cam.z, y0 = -cam.y / cam.z, x1 = x0 + W / cam.z, y1 = y0 + H / cam.z;
    drawPage(ctx, page(), x0, y0, x1, y1, cam.z);
    if (live) drawItem(ctx, live);
    // selection
    if (sel.length && tool !== 'select') sel = [];
    if (sel.length) {
      var bb = selBounds(); ctx.save(); ctx.strokeStyle = '#c4923a'; ctx.lineWidth = 1.6 / cam.z; ctx.setLineDash([6 / cam.z, 5 / cam.z]);
      ctx.strokeRect(bb.x - 6 / cam.z, bb.y - 6 / cam.z, bb.w + 12 / cam.z, bb.h + 12 / cam.z); ctx.setLineDash([]);
      var hx = bb.x + bb.w + 6 / cam.z, hy = bb.y + bb.h + 6 / cam.z, r = 8 / cam.z;
      ctx.fillStyle = '#fff7da'; ctx.strokeStyle = '#c4923a'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.arc(hx, hy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (marquee) { ctx.save(); ctx.fillStyle = '#c4923a1f'; ctx.strokeStyle = '#c4923a'; ctx.lineWidth = 1.4 / cam.z; var mx = Math.min(marquee.x0, marquee.x1), my = Math.min(marquee.y0, marquee.y1); ctx.fillRect(mx, my, Math.abs(marquee.x1 - marquee.x0), Math.abs(marquee.y1 - marquee.y0)); ctx.strokeRect(mx, my, Math.abs(marquee.x1 - marquee.x0), Math.abs(marquee.y1 - marquee.y0)); ctx.restore(); }
    drawFx();
    syncSelbar();
    $('[data-zoomval]', root).textContent = Math.round(cam.z * 100) + '%';
  }
  // effects layer: laser trail + spotlight (screen space)
  var fxRun = false;
  function laserRGBA(a) { var h = cfg.laser.replace('#', ''); return 'rgba(' + parseInt(h.slice(0, 2), 16) + ',' + parseInt(h.slice(2, 4), 16) + ',' + parseInt(h.slice(4, 6), 16) + ',' + a.toFixed(3) + ')'; }
  function drawFx() {
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0); fctx.clearRect(0, 0, W, H);
    var now = performance.now();
    if (spotOn) {
      fctx.fillStyle = 'rgba(8,10,20,.78)'; fctx.fillRect(0, 0, W, H);
      var r = spotR; fctx.globalCompositeOperation = 'destination-out';
      var g = fctx.createRadialGradient(spotX, spotY, r * .78, spotX, spotY, r);
      g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); fctx.fillStyle = g; fctx.beginPath(); fctx.arc(spotX, spotY, r, 0, Math.PI * 2); fctx.fill();
      fctx.globalCompositeOperation = 'source-over';
      fctx.strokeStyle = '#ffe9a866'; fctx.lineWidth = 2; fctx.beginPath(); fctx.arc(spotX, spotY, r * .9, 0, Math.PI * 2); fctx.stroke();
    }
    laserPts = laserPts.filter(function (p) { return now - p.t < 900; });
    if (laserPts.length) {
      fctx.lineCap = 'round'; fctx.lineJoin = 'round';
      for (var k = 1; k < laserPts.length; k++) {
        var a = laserPts[k - 1], b = laserPts[k], life = 1 - (now - b.t) / 900;
        fctx.strokeStyle = laserRGBA(life * .9); fctx.lineWidth = 2 + life * 6; fctx.shadowColor = cfg.laser; fctx.shadowBlur = 14 * life;
        fctx.beginPath(); fctx.moveTo(a.x, a.y); fctx.lineTo(b.x, b.y); fctx.stroke();
      }
      fctx.shadowBlur = 0;
    }
    if (tool === 'laser' && lp.x > -1) { fctx.fillStyle = cfg.laser; fctx.shadowColor = cfg.laser; fctx.shadowBlur = 18; fctx.beginPath(); fctx.arc(lp.x, lp.y, 6, 0, Math.PI * 2); fctx.fill(); fctx.fillStyle = '#fff'; fctx.shadowBlur = 0; fctx.beginPath(); fctx.arc(lp.x, lp.y, 2.2, 0, Math.PI * 2); fctx.fill(); }
    if ((laserPts.length || (tool === 'laser' && lp.x > -1)) && !fxRun) { fxRun = true; requestAnimationFrame(function () { fxRun = false; fxDirty(); }); }
    if (tool === 'eraser' && lp.x > -1) { fctx.strokeStyle = dark() ? '#ffffffaa' : '#3a281788'; fctx.lineWidth = 1.5; fctx.beginPath(); fctx.arc(lp.x, lp.y, ERASE, 0, Math.PI * 2); fctx.stroke(); }
    drawTrace();
  }
  var lp = { x: -9, y: -9 }, spotR = 150, ERASE = 16;

  /* ---------------- coordinates ---------------- */
  function toWorld(sx, sy) { return [(sx - cam.x) / cam.z, (sy - cam.y) / cam.z]; }
  function toScreen(wx, wy) { return [wx * cam.z + cam.x, wy * cam.z + cam.y]; }
  function zoomAt(f, sx, sy) { var nz = clamp(cam.z * f, .1, 8); f = nz / cam.z; cam.x = sx - (sx - cam.x) * f; cam.y = sy - (sy - cam.y) * f; cam.z = nz; dirty(); placeEditor(); }
  function pagePos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  /* ---------------- selection helpers ---------------- */
  function byId(id) { var a = page().items; for (var k = 0; k < a.length; k++) if (a[k].id === id) return a[k]; return null; }
  function selItems() { return sel.map(byId).filter(Boolean); }
  function selBounds() {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    selItems().forEach(function (it) { var b = bounds(it); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function topHit(x, y) { var a = page().items, tol = 8 / cam.z; for (var k = a.length - 1; k >= 0; k--) if (hit(a[k], x, y, tol)) return a[k]; return null; }
  var selbar = $('[data-selbar]', root);
  function syncSelbar() {
    if (!sel.length || tool !== 'select' || dragging || editing || graphEdit) { selbar.hidden = true; return; }
    var b = selBounds(), p = toScreen(b.x + b.w / 2, b.y);
    selbar.hidden = false;
    var its = selItems(), one = its.length === 1 ? its[0] : null;
    $('[data-act="edit"]', selbar).hidden = !(one && /^(text|note|eq|graph|stamp|plane)$/.test(one.t));
    var cols = $('[data-selcols]', selbar), canCol = its.some(function (it) { return it.t !== 'img' && it.t !== 'ptable' && it.t !== 'graph' && it.t !== 'plane'; });
    var key = canCol + (one && one.t === 'note' ? 'n' : '');
    if (cols.dataset.k !== key) {
      cols.dataset.k = key;
      cols.innerHTML = !canCol ? '' : one && one.t === 'note'
        ? Object.keys(NOTE).map(function (k) { return '<button type="button" data-ncol="' + k + '" style="--c:' + NOTE[k][0] + '" aria-label="Note colour"></button>'; }).join('')
        : PALETTE.slice(0, 7).map(function (c2) { return '<button type="button" data-scol="' + c2 + '" style="--c:' + (c2 === 'auto' ? (dark() ? '#f4f1e6' : '#2a1d12') : c2) + '" aria-label="Colour"></button>'; }).join('');
    }
    var bw = selbar.offsetWidth || 200;
    selbar.style.transform = 'translate(' + clamp(p[0] - bw / 2, 8, W - bw - 8).toFixed(0) + 'px,' + clamp(p[1] - 62, 70, H - 120).toFixed(0) + 'px)';
  }

  /* ---------------- shape magic ---------------- */
  function rdp(pts, eps) {
    if (pts.length < 3) return pts;
    var a = pts[0], b = pts[pts.length - 1], idx = 0, dm = 0;
    for (var k = 1; k < pts.length - 1; k++) { var d = segDist(pts[k][0], pts[k][1], a[0], a[1], b[0], b[1]); if (d > dm) { dm = d; idx = k; } }
    if (dm > eps) { var l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps); return l.slice(0, -1).concat(r); }
    return [a, b];
  }
  function recognise(it) {
    var p = it.pts, pts = []; for (var k = 0; k < p.length; k += 3) pts.push([p[k], p[k + 1]]);
    if (pts.length < 4) return null;
    var b = bounds(it), diag = Math.hypot(b.w, b.h), s = pts[0], e = pts[pts.length - 1];
    var len = 0; for (var j = 1; j < pts.length; j++) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
    var closed = Math.hypot(e[0] - s[0], e[1] - s[1]) < Math.max(28, diag * .22);
    var base = { id: it.id, t: 'shape', c: it.c, w: it.w };
    if (!closed) {
      var dev = 0; pts.forEach(function (q) { dev = Math.max(dev, segDist(q[0], q[1], s[0], s[1], e[0], e[1])); });
      var chord = Math.hypot(e[0] - s[0], e[1] - s[1]);
      if (dev < chord * .09) {
        var x2 = e[0], y2 = e[1], ang = Math.atan2(y2 - s[1], x2 - s[0]), sn = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
        if (Math.abs(ang - sn) < .07) { x2 = s[0] + Math.cos(sn) * chord; y2 = s[1] + Math.sin(sn) * chord; }
        return Object.assign(base, { k: 'line', x1: s[0], y1: s[1], x2: x2, y2: y2 });
      }
      // a line with a hook at the end → arrow
      var simp = rdp(pts, diag * .08);
      if (simp.length === 4 || simp.length === 5) {
        var shaft = Math.hypot(simp[1][0] - simp[0][0], simp[1][1] - simp[0][1]);
        if (shaft > diag * .55) return Object.assign(base, { k: 'arrow', x1: simp[0][0], y1: simp[0][1], x2: simp[1][0], y2: simp[1][1] });
      }
      return null;
    }
    var poly = rdp(pts, diag * .07); if (poly.length > 2 && Math.hypot(poly[0][0] - poly[poly.length - 1][0], poly[0][1] - poly[poly.length - 1][1]) < diag * .2) poly.pop();
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2, rs = pts.map(function (q) { return Math.hypot((q[0] - cx) / (b.w / 2 || 1), (q[1] - cy) / (b.h / 2 || 1)); });
    var mean = rs.reduce(function (a2, v) { return a2 + v; }, 0) / rs.length, varr = rs.reduce(function (a2, v) { return a2 + Math.abs(v - mean); }, 0) / rs.length;
    if (poly.length === 3) { var q = []; poly.forEach(function (v) { q.push(v[0], v[1]); }); return Object.assign(base, { k: 'poly', p: q }); }
    if (poly.length === 4 && varr > .07) {
      var axis = poly.every(function (v, i) { var n = poly[(i + 1) % 4], a3 = Math.abs(Math.atan2(n[1] - v[1], n[0] - v[0])) % (Math.PI / 2); return a3 < .3 || a3 > Math.PI / 2 - .3; });
      if (axis) { var xs = poly.map(function (v) { return v[0]; }), ys = poly.map(function (v) { return v[1]; }); return Object.assign(base, { k: 'rect', x1: Math.min.apply(0, xs), y1: Math.min.apply(0, ys), x2: Math.max.apply(0, xs), y2: Math.max.apply(0, ys) }); }
      var q2 = []; poly.forEach(function (v) { q2.push(v[0], v[1]); }); return Object.assign(base, { k: 'poly', p: q2 });
    }
    if (varr < .12) { var hw = it.w / 2, sq = Math.abs(b.w - b.h) < Math.max(b.w, b.h) * .12, ww = sq ? (b.w + b.h) / 2 : b.w, hh = sq ? ww : b.h; return Object.assign(base, { k: 'ellipse', x1: cx - ww / 2 + hw, y1: cy - hh / 2 + hw, x2: cx + ww / 2 - hw, y2: cy + hh / 2 - hw }); }
    if (poly.length >= 5 && poly.length <= 8) { var q3 = []; poly.forEach(function (v) { q3.push(v[0], v[1]); }); return Object.assign(base, { k: 'poly', p: q3 }); }
    return null;
  }

  /* ---------------- ruler ---------------- */
  var ruler = { on: false, x: 0, y: 0, a: -0.18, len: 640 }, rulerEl = $('[data-ruler]', root);
  function placeRuler() {
    if (!ruler.on) return;
    rulerEl.style.transform = 'translate(' + ruler.x + 'px,' + ruler.y + 'px) rotate(' + ruler.a + 'rad)';
    var deg = ((-ruler.a * 180 / Math.PI) % 360 + 360) % 360; $('[data-ruler-deg]', root).textContent = Math.round(deg > 180 ? deg - 360 : deg) + '°';
    $('[data-ruler-deg]', root).style.transform = 'rotate(' + (-ruler.a) + 'rad)';
  }
  function buildRuler() {
    var L = ruler.len, s = '<svg width="' + L + '" height="86" viewBox="0 0 ' + L + ' 86"><defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf3" stop-opacity=".93"/><stop offset="1" stop-color="#f1e2bb" stop-opacity=".9"/></linearGradient></defs><rect x="0" y="0" width="' + L + '" height="86" rx="8" fill="url(#rg)" stroke="#c4923a" stroke-width="1.5"/>';
    var mm = 3.78; // css px per mm
    for (var k = 0; k * mm < L - 10; k++) { var x = 10 + k * mm, h = k % 10 === 0 ? 22 : k % 5 === 0 ? 15 : 9; s += '<line x1="' + x.toFixed(1) + '" y1="0" x2="' + x.toFixed(1) + '" y2="' + h + '" stroke="#5e3b1c" stroke-width="' + (k % 10 ? .8 : 1.3) + '"/>'; if (k % 10 === 0) s += '<text x="' + x.toFixed(1) + '" y="38" text-anchor="middle" font-family="Nunito,sans-serif" font-size="12" font-weight="700" fill="#5e3b1c">' + (k / 10) + '</text>'; }
    s += '<text x="' + (L / 2) + '" y="70" text-anchor="middle" font-family="Fraunces,serif" font-style="italic" font-size="13" fill="#a0742f">Testoo · draw along the top edge</text></svg>';
    $('[data-ruler-svg]', root).outerHTML = s.replace('<svg', '<svg data-ruler-svg');
  }
  function rulerSnap(sx, sy) { // returns projected screen point if near the top edge
    var dx = Math.cos(ruler.a), dy = Math.sin(ruler.a), rx = sx - ruler.x, ry = sy - ruler.y, t = rx * dx + ry * dy, n = -rx * dy + ry * dx;
    if (t < -10 || t > ruler.len + 10 || n < -28 || n > 18) return null;
    return [ruler.x + dx * t, ruler.y + dy * t, t];
  }
  function projRuler(sx, sy) { var dx = Math.cos(ruler.a), dy = Math.sin(ruler.a), t = (sx - ruler.x) * dx + (sy - ruler.y) * dy; return [ruler.x + dx * t, ruler.y + dy * t]; }

  /* ---------------- protractor ---------------- */
  var protr = { on: false, x: 0, y: 0, a: 0, arm: 40 }, protrEl = $('[data-protr]', root);
  function buildProtr() {
    var s = '<defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf3" stop-opacity=".88"/><stop offset="1" stop-color="#f1e2bb" stop-opacity=".9"/></linearGradient></defs><path d="M-190 0A190 190 0 0 1 190 0Z" fill="url(#pg)" stroke="#c4923a" stroke-width="1.5"/><path d="M-70 0A70 70 0 0 1 70 0" fill="none" stroke="#c4923a66"/>';
    for (var d = 0; d <= 180; d++) {
      var a = Math.PI - d * Math.PI / 180, l = d % 10 === 0 ? 18 : d % 5 === 0 ? 12 : 7, c = Math.cos(a), sn = -Math.sin(a);
      s += '<line x1="' + (c * 190).toFixed(1) + '" y1="' + (sn * 190).toFixed(1) + '" x2="' + (c * (190 - l)).toFixed(1) + '" y2="' + (sn * (190 - l)).toFixed(1) + '" stroke="#5e3b1c" stroke-width="' + (d % 10 ? .7 : 1.2) + '"/>';
      if (d % 10 === 0) { s += '<text x="' + (c * 160).toFixed(1) + '" y="' + (sn * 160 + 4).toFixed(1) + '" text-anchor="middle" font-family="Nunito,sans-serif" font-size="11" font-weight="700" fill="#5e3b1c">' + d + '</text><text x="' + (c * 140).toFixed(1) + '" y="' + (sn * 140 + 4).toFixed(1) + '" text-anchor="middle" font-family="Nunito,sans-serif" font-size="9" fill="#a0742f">' + (180 - d) + '</text>'; }
    }
    s += '<line x1="-190" y1="0" x2="190" y2="0" stroke="#5e3b1c" stroke-width="1.4"/><circle r="4" fill="#c4923a"/><line data-protr-line x1="0" y1="0" x2="180" y2="0" stroke="#c0392b" stroke-width="2.2" stroke-linecap="round"/>';
    $('[data-protr-svg]', root).innerHTML = s;
  }
  function placeProtr() {
    if (!protr.on) return;
    protrEl.style.transform = 'translate(' + protr.x + 'px,' + protr.y + 'px) rotate(' + protr.a + 'rad)';
    var a = Math.PI - protr.arm * Math.PI / 180, ln = $('[data-protr-line]', root);
    if (ln) { ln.setAttribute('x2', (Math.cos(a) * 185).toFixed(1)); ln.setAttribute('y2', (-Math.sin(a) * 185).toFixed(1)); }
    var arm = $('[data-protr-arm]', root); arm.style.left = (200 + Math.cos(a) * 185) + 'px'; arm.style.top = (200 - Math.sin(a) * 185) + 'px';
    $('[data-protr-deg]', root).textContent = Math.round(protr.arm) + '°';
  }

  /* ================================================================
     Pointer input
     ================================================================ */
  var pointers = {}, dragging = null, penSeen = false, holdT = 0, lastMoveT = 0;
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', function (e) { if (pointers[e.pointerId]) up(e); });
  cv.addEventListener('pointerleave', function () { lp.x = -9; fxDirty(); if (spotOn) { spotX = spotY = -999; } });
  cv.addEventListener('dblclick', function (e) { if (tool !== 'select' && tool !== 'text') return; var q = pagePos(e), w = toWorld(q[0], q[1]), it = topHit(w[0], w[1]); if (it) { sel = [it.id]; edit(it); } else if (tool === 'select' || tool === 'text') { startText(w[0], w[1]); } });
  cv.addEventListener('wheel', function (e) {
    e.preventDefault(); closePop();
    if (graphEdit && !e.ctrlKey && !e.metaKey) {
      var gq = pagePos(e), gw = toWorld(gq[0], gq[1]), gp = byId(graphEdit);
      if (gp && inPlane(gp, gw)) {
        var dl = e.deltaY || e.deltaX, f = Math.exp(-dl * .0016), lx = gw[0] - gp.x, ly = gw[1] - gp.y;
        if (!e.altKey) { gp.ox = lx - (lx - gp.ox) * f; gp.ux = clamp(gp.ux * f, 1, 6000); }
        if (!e.shiftKey) { gp.oy = ly - (ly - gp.oy) * f; gp.uy = clamp(gp.uy * f, 1, 6000); }
        touch(gp); trace = null; gChange(); dirty(); return;
      }
    }
    if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * .01), pagePos(e)[0], pagePos(e)[1]);
    else { cam.x -= e.deltaX; cam.y -= e.deltaY; dirty(); placeEditor(); }
  }, { passive: false });

  var space = false;
  function down(e) {
    closePop(); commitEditor();
    var ae = document.activeElement; if (ae && ae !== document.body && root.contains(ae) && !ed.contains(ae) && !(gpanel && gpanel.contains(ae))) ae.blur();
    if (e.isPrimary) pointers = {};
    if (e.pointerType === 'pen') penSeen = true;
    cv.setPointerCapture(e.pointerId);
    var q = pagePos(e); pointers[e.pointerId] = { x: q[0], y: q[1], type: e.pointerType };
    var ids = Object.keys(pointers);
    if (ids.length === 2) { // pinch
      if (live && live.t === 'ink' && live.pts.length < 30) live = null;
      var a = pointers[ids[0]], b = pointers[ids[1]];
      dragging = { k: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return;
    }
    if (ids.length > 2) return;
    var w = toWorld(q[0], q[1]);
    var t = tool;
    if (space || e.button === 1 || (penSeen && e.pointerType === 'touch' && /^(pen|hl|eraser|shape|laser)$/.test(t))) t = 'hand';
    if (e.button === 2) return;
    if (graphEdit && (t === 'select' || t === 'hand')) {
      var gp = byId(graphEdit);
      if (gp && inPlane(gp, w) || (gp && planeHandle(gp, w))) {
        var hd = planeHandle(gp, w);
        if (hd) dragging = { k: 'gstretch', axis: hd, id: gp.id, before: snap(), d0: hd === 'x' ? w[0] - (gp.x + gp.ox) : (gp.y + gp.oy) - w[1], u0: hd === 'x' ? gp.ux : gp.uy };
        else { dragging = { k: 'gpan', id: gp.id, before: snap(), sx: w[0], sy: w[1], ox: gp.ox, oy: gp.oy }; root.classList.add('is-grabbing'); }
        return;
      }
      closeGraph();
    }
    if (t === 'hand') { dragging = { k: 'pan', sx: q[0], sy: q[1], cx: cam.x, cy: cam.y }; root.classList.add('is-grabbing'); return; }
    if (t === 'laser') { laserPts.push({ x: q[0], y: q[1], t: performance.now() }); dragging = { k: 'laser' }; dirty(); return; }
    if (t === 'pen' || t === 'hl') {
      var st = style[t], sp = ruler.on ? rulerSnap(q[0], q[1]) : null;
      live = { id: uid(), t: 'ink', c: st.c, w: st.w / (t === 'hl' ? 1 : 1), hl: t === 'hl', pts: [] };
      dragging = { k: 'ink', snap: !!sp, before: snap() };
      addPt(e, q); lastMoveT = performance.now(); armHold(); dirty(); return;
    }
    if (t === 'eraser') { dragging = { k: 'erase', before: snap(), n: 0, lx: w[0], ly: w[1] }; eraseAt(w[0], w[1]); return; }
    if (t === 'shape') { live = { id: uid(), t: 'shape', k: shapeKind, c: style.shape.c, w: style.shape.w, fill: style.shape.fill, x1: w[0], y1: w[1], x2: w[0], y2: w[1] }; if (shapeKind === 'tri') { live.k = 'poly'; live._tri = true; live.p = [w[0], w[1], w[0], w[1], w[0], w[1]]; } dragging = { k: 'shape', before: snap() }; return; }
    if (t === 'text') { var hitT = topHit(w[0], w[1]); if (hitT && hitT.t === 'text') { sel = [hitT.id]; edit(hitT); } else startText(w[0], w[1]); return; }
    if (t === 'note') { addItem({ t: 'note', x: w[0] - 110, y: w[1] - 30, w: 240, h: 200, s: '', col: noteCol }, true); setTool('select'); return; }
    if (t === 'select') {
      // resize handle?
      if (sel.length) {
        var bb = selBounds(), hx = bb.x + bb.w + 6 / cam.z, hy = bb.y + bb.h + 6 / cam.z;
        if (Math.hypot(w[0] - hx, w[1] - hy) < 14 / cam.z) { dragging = { k: 'scale', before: snap(), ox: bb.x, oy: bb.y, d0: Math.hypot(hx - bb.x, hy - bb.y), f: 1 }; return; }
      }
      var h = topHit(w[0], w[1]);
      if (h) {
        if (sel.indexOf(h.id) < 0) sel = e.shiftKey ? sel.concat(h.id) : [h.id];
        dragging = { k: 'move', before: snap(), wx: w[0], wy: w[1], moved: false };
      } else { sel = []; marquee = { x0: w[0], y0: w[1], x1: w[0], y1: w[1] }; dragging = { k: 'marquee' }; }
      dirty();
    }
  }
  function addPt(e, q) {
    var x = q[0], y = q[1];
    if (dragging && dragging.snap) { var pr = projRuler(x, y); x = pr[0]; y = pr[1]; }
    var w = toWorld(x, y), pr2 = cfg.pressure && e.pointerType === 'pen' && e.pressure ? e.pressure : .5, p = live.pts, n = p.length;
    if (n >= 3) { var dx = w[0] - p[n - 3], dy = w[1] - p[n - 2]; if (dx * dx + dy * dy < Math.pow(.8 / cam.z, 2)) return; }
    // light smoothing
    var sm = [0, .25, .5][cfg.smooth] || 0; if (sm && n >= 3 && !(dragging && dragging.snap)) { w[0] = p[n - 3] * sm + w[0] * (1 - sm); w[1] = p[n - 2] * sm + w[1] * (1 - sm); }
    p.push(w[0], w[1], pr2); touch(live);
  }
  function armHold() { clearTimeout(holdT); holdT = setTimeout(function () { if (dragging && dragging.k === 'ink' && !live.hl && live.pts.length > 12) { var r = recognise(live); if (r) { live = r; dragging.shaped = true; dirty(); pulse(); } } }, 520); }
  function move(e) {
    var q = pagePos(e);
    lp.x = q[0]; lp.y = q[1];
    if (spotOn) { spotX = q[0]; spotY = q[1]; }
    if (pointers[e.pointerId]) { pointers[e.pointerId].x = q[0]; pointers[e.pointerId].y = q[1]; }
    if (!dragging) { if (tool === 'eraser' || tool === 'laser' || spotOn) fxDirty(); hoverCursor(q); traceAt(q); return; }
    var w = toWorld(q[0], q[1]);
    switch (dragging.k) {
      case 'pinch': {
        var ids = Object.keys(pointers); if (ids.length < 2) return; var a = pointers[ids[0]], b = pointers[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        cam.x += cx - dragging.cx; cam.y += cy - dragging.cy; zoomAt(d / dragging.d, cx, cy); dragging.d = d; dragging.cx = cx; dragging.cy = cy; return;
      }
      case 'pan': cam.x = dragging.cx + q[0] - dragging.sx; cam.y = dragging.cy + q[1] - dragging.sy; dirty(); placeEditor(); return;
      case 'laser': laserPts.push({ x: q[0], y: q[1], t: performance.now() }); fxDirty(); return;
      case 'ink':
        if (dragging.shaped) return;
        var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        evs.forEach(function (ev) { addPt(ev, pagePos(ev)); });
        if (Math.hypot(e.movementX || 0, e.movementY || 0) > 1.5) armHold();
        dirty(); return;
      case 'erase': {
        var ex = dragging.lx, ey = dragging.ly, dd = Math.hypot(w[0] - ex, w[1] - ey), stp = Math.max(1, Math.ceil(dd / (ERASE / cam.z * .5)));
        for (var es = 1; es <= stp; es++) eraseAt(ex + (w[0] - ex) * es / stp, ey + (w[1] - ey) * es / stp);
        dragging.lx = w[0]; dragging.ly = w[1]; fxDirty(); return;
      }
      case 'shape':
        var x1 = live.x1, y1 = live.y1, x2 = w[0], y2 = w[1];
        if (e.shiftKey) { if (live.k === 'line' || live.k === 'arrow' || live.k === 'darrow') { var ang = Math.round(Math.atan2(y2 - y1, x2 - x1) / (Math.PI / 12)) * (Math.PI / 12), L = Math.hypot(x2 - x1, y2 - y1); x2 = x1 + Math.cos(ang) * L; y2 = y1 + Math.sin(ang) * L; } else { var m = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); x2 = x1 + m * Math.sign(x2 - x1 || 1); y2 = y1 + m * Math.sign(y2 - y1 || 1); } }
        if (live._tri) { live.p = [(x1 + x2) / 2, Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2), Math.min(x1, x2), Math.max(y1, y2)]; }
        else { live.x2 = x2; live.y2 = y2; }
        touch(live); dirty(); return;
      case 'move':
        var dx = w[0] - dragging.wx, dy = w[1] - dragging.wy; if (!dx && !dy) return;
        dragging.moved = true; selItems().forEach(function (it) { moveItem(it, dx, dy); }); dragging.wx = w[0]; dragging.wy = w[1]; dirty(); return;
      case 'scale':
        var d2 = Math.hypot(w[0] - dragging.ox, w[1] - dragging.oy), f = Math.max(.05, d2 / dragging.d0), step = f / dragging.f;
        dragging.f = f; selItems().forEach(function (it) { scaleItem(it, step, dragging.ox, dragging.oy); }); dirty(); return;
      case 'marquee': marquee.x1 = w[0]; marquee.y1 = w[1]; dirty(); return;
      case 'gpan': { var g1 = byId(dragging.id); if (!g1) return; g1.ox = dragging.ox + w[0] - dragging.sx; g1.oy = dragging.oy + w[1] - dragging.sy; touch(g1); trace = null; dirty(); return; }
      case 'gstretch': { var g2 = byId(dragging.id); if (!g2) return; var dd2 = dragging.axis === 'x' ? w[0] - (g2.x + g2.ox) : (g2.y + g2.oy) - w[1];
        if (Math.abs(dragging.d0) > 4 && dd2 * dragging.d0 > 0) { var u = clamp(dragging.u0 * dd2 / dragging.d0, 1, 6000); if (dragging.axis === 'x') g2.ux = u; else g2.uy = u; touch(g2); dirty(); } return; }
    }
  }
  function up(e) {
    delete pointers[e.pointerId];
    clearTimeout(holdT);
    root.classList.remove('is-grabbing');
    if (!dragging) return;
    var d = dragging; dragging = null;
    if (d.k === 'pinch') { if (Object.keys(pointers).length) dragging = null; return; }
    if (d.k === 'ink' && live) {
      if (!d.shaped && magic && !live.hl) { var r = recognise(live); if (r) live = r; }
      if (live.t === 'ink' && live.pts.length === 3) live.pts.push(live.pts[0] + .1, live.pts[1], live.pts[2]);
      page().items.push(live); live = null; commit(d.before); return;
    }
    if (d.k === 'shape' && live) {
      var b = bounds(live); if (b.w < 6 && b.h < 6) { live = null; dirty(); return; }
      if (live._tri) { delete live._tri; delete live.x1; delete live.y1; delete live.x2; delete live.y2; }
      page().items.push(live); live = null; commit(d.before); return;
    }
    if (d.k === 'erase') { if (d.n) commit(d.before); return; }
    if (d.k === 'gpan' || d.k === 'gstretch') { if (d.before !== snap()) commit(d.before); return; }
    if (d.k === 'move' || d.k === 'scale') { if (d.k === 'scale' || d.moved) commit(d.before); dirty(); return; }
    if (d.k === 'marquee') {
      var x0 = Math.min(marquee.x0, marquee.x1), y0 = Math.min(marquee.y0, marquee.y1), x1 = Math.max(marquee.x0, marquee.x1), y1 = Math.max(marquee.y0, marquee.y1);
      sel = page().items.filter(function (it) { var bb = bounds(it); return bb.x >= x0 && bb.y >= y0 && bb.x + bb.w <= x1 && bb.y + bb.h <= y1; }).map(function (it) { return it.id; });
      marquee = null; dirty();
    }
  }
  var eraseMode = 'part';
  function eraseAt(x, y) {
    var tol = ERASE / cam.z, a = page().items, out = [], changed = false;
    for (var k = 0; k < a.length; k++) {
      var it = a[k];
      if (it.t !== 'ink' && it.t !== 'shape') { out.push(it); continue; }
      var b = bounds(it);
      if (x < b.x - tol || y < b.y - tol || x > b.x + b.w + tol || y > b.y + b.h + tol) { out.push(it); continue; }
      if (it.t === 'shape' || eraseMode === 'whole' || it.pts.length <= 6) { if (hit(it, x, y, tol)) { changed = true; dragging.n++; continue; } out.push(it); continue; }
      // rub out only the part under the eraser
      var p = it.pts, r = tol + it.w / 2, parts = [], cur = [], hitAny = false;
      for (var i = 0; i < p.length; i += 3) {
        var inside = Math.hypot(p[i] - x, p[i + 1] - y) < r;
        if (!inside && cur.length && segDist(x, y, cur[cur.length - 3], cur[cur.length - 2], p[i], p[i + 1]) < r) inside = 'seg';
        if (inside) { hitAny = true; if (cur.length >= 6) parts.push(cur); cur = inside === 'seg' ? [p[i], p[i + 1], p[i + 2]] : []; continue; }
        cur.push(p[i], p[i + 1], p[i + 2]);
      }
      if (!hitAny) { out.push(it); continue; }
      if (cur.length >= 6) parts.push(cur);
      changed = true; dragging.n++;
      parts.forEach(function (pts, n) { var c2 = { id: n ? uid() : it.id, t: 'ink', c: it.c, w: it.w, hl: it.hl, pts: pts }; out.push(c2); });
    }
    if (changed) { page().items = out; dirty(); }
  }
  function hoverCursor(q) {
    if (graphEdit && (tool === 'select' || tool === 'hand')) { var gw = toWorld(q[0], q[1]), gp = byId(graphEdit), hd = gp && planeHandle(gp, gw); cv.style.cursor = hd === 'x' ? 'ew-resize' : hd === 'y' ? 'ns-resize' : gp && inPlane(gp, gw) ? 'grab' : ''; return; }
    if (tool !== 'select') return;
    var w = toWorld(q[0], q[1]), c = '';
    if (sel.length) { var bb = selBounds(); if (Math.hypot(w[0] - (bb.x + bb.w + 6 / cam.z), w[1] - (bb.y + bb.h + 6 / cam.z)) < 14 / cam.z) c = 'nwse-resize'; }
    if (!c && topHit(w[0], w[1])) c = 'move';
    cv.style.cursor = c;
  }
  function pulse() { if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} }

  /* ---------------- items ---------------- */
  function addItem(it, editNow) {
    var before = snap(); it.id = uid(); page().items.push(it); sel = [it.id]; commit(before);
    if (editNow) setTimeout(function () { edit(it); }, 30);
    return it;
  }
  function center() { return toWorld(W / 2, H / 2 - 30); }
  var noteCol = 'y';

  /* ---------------- inline editors ---------------- */
  var ed = $('[data-editor]', root), editing = null;
  function startText(x, y) {
    var st = style.text, it = { t: 'text', x: x, y: y - st.size * .6, s: '', c: st.c, size: st.size };
    var before = snap(); it.id = uid(); page().items.push(it); sel = [it.id]; it._new = before; edit(it);
  }
  function edit(it) {
    if (it.t === 'plane') { openGraph(it); return; }
    commitEditor(); editing = it; it._before = it._new || snap(); delete it._new;
    ed.hidden = false; ed.className = 'wb__editor wb__editor--' + it.t;
    if (it.t === 'text' || it.t === 'note') {
      it._editing = true;
      ed.innerHTML = '<textarea data-ta spellcheck="true" aria-label="' + (it.t === 'note' ? 'Note' : 'Text') + '"></textarea>';
      var ta = $('[data-ta]', ed); ta.value = it.s || '';
      ta.addEventListener('input', function () { it.s = ta.value; touch(it); fitTA(); dirty(); });
      ta.addEventListener('keydown', function (e) { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); e.stopPropagation(); commitEditor(); } });
      placeEditor(); setTimeout(function () { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0); dirty(); return;
    }
    if (it.t === 'eq') { eqEditor(it); return; }
    if (it.t === 'graph') { graphEditor(it); return; }
    if (it.t === 'stamp') { stampEditor(it); return; }
    ed.hidden = true; editing = null;
  }
  function fitTA() {
    var ta = $('[data-ta]', ed); if (!ta || !editing) return; var it = editing;
    if (it.t === 'text') { var tb2 = textBox(it); ta.style.width = (tb2.w * cam.z + it.size * cam.z * 1.2) + 'px'; ta.style.height = (tb2.h * cam.z + 6) + 'px'; }
  }
  function placeEditor() {
    if (!editing || ed.hidden) return; var it = editing, p = toScreen(it.x, it.y);
    if (it.t === 'text') {
      var ta = $('[data-ta]', ed); ed.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      ta.style.font = '500 ' + (it.size * cam.z) + 'px/' + 1.25 + ' ' + FD; ta.style.color = ink(it.c); fitTA();
    } else if (it.t === 'note') {
      var t2 = $('[data-ta]', ed); ed.style.transform = 'translate(' + (p[0] + 16 * cam.z) + 'px,' + (p[1] + 22 * cam.z) + 'px)';
      t2.style.width = ((it.w - 32) * cam.z) + 'px'; t2.style.height = ((it.h - 44) * cam.z) + 'px'; t2.style.font = '600 ' + ((it.fs || 24) * cam.z) + 'px/1.3 ' + FU;
    } else {
      var b = bounds(it), a = toScreen(b.x, b.y), z = toScreen(b.x + b.w, b.y + b.h), ew = ed.offsetWidth || 380, eh = ed.offsetHeight || 320, x, y;
      if (z[1] + 16 + eh < H - 90) { x = (a[0] + z[0]) / 2 - ew / 2; y = z[1] + 16; }
      else if (a[1] - 16 - eh > 80) { x = (a[0] + z[0]) / 2 - ew / 2; y = a[1] - 16 - eh; }
      else if (z[0] + 16 + ew < W - 10) { x = z[0] + 16; y = (a[1] + z[1]) / 2 - eh / 2; }
      else if (a[0] - 16 - ew > 10) { x = a[0] - 16 - ew; y = (a[1] + z[1]) / 2 - eh / 2; }
      else { x = W - ew - 14; y = H - eh - 90; }
      ed.style.transform = 'translate(' + clamp(x, 10, W - ew - 10).toFixed(0) + 'px,' + clamp(y, 76, H - eh - 86).toFixed(0) + 'px)';
    }
  }
  function commitEditor() {
    if (!editing) return; var it = editing, before = it._before; editing = null;
    delete it._editing; delete it._before;
    ed.hidden = true; ed.innerHTML = '';
    if ((it.t === 'text') && !String(it.s || '').trim()) { page().items = page().items.filter(function (x) { return x !== it; }); sel = []; }
    touch(it);
    if (before !== snap()) commit(before); else dirty();
  }
  var EQ_PICKS = [['\\frac{a}{b}', 'a/b'], ['x^{2}', 'x²'], ['x_{1}', 'x₁'], ['\\sqrt{x}', '√'], ['\\vec{F}', 'F⃗'], ['\\Delta', 'Δ'], ['\\theta', 'θ'], ['\\lambda', 'λ'], ['\\mu', 'μ'], ['\\pi', 'π'], ['\\omega', 'ω'], ['\\Omega', 'Ω'], ['\\times', '×'], ['\\pm', '±'], ['\\to', '→'], ['\\rightleftharpoons', '⇌'], ['\\leq', '≤'], ['\\geq', '≥'], ['\\approx', '≈'], ['\\infty', '∞'], ['^{\\circ}', '°'], ['\\int', '∫'], ['\\sum', 'Σ']];
  var EQ_TEMPL = [['Newton\'s 2nd', 'F = ma'], ['Kinetic energy', 'KE = \\frac{1}{2}mv^{2}'], ['Ohm\'s law', 'V = IR'], ['Coulomb', 'F = k\\frac{q_{1}q_{2}}{r^{2}}'], ['Quadratic', 'x = \\frac{-b \\pm \\sqrt{b^{2} - 4ac}}{2a}'], ['Ideal gas', 'PV = nRT'], ['Waves', 'v = f\\lambda'], ['Photosynthesis', '6CO_{2} + 6H_{2}O \\to C_{6}H_{12}O_{6} + 6O_{2}']];
  function eqEditor(it) {
    ed.innerHTML = '<div class="wb__card"><p class="wb__kick">Equation</p><canvas data-eqprev class="wb__eqprev"></canvas>' +
      '<input data-eqsrc class="wb__input" spellcheck="false" aria-label="Equation, TeX style">' +
      '<div class="wb__picks">' + EQ_PICKS.map(function (p) { return '<button type="button" data-ins="' + esc(p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      '<details class="wb__tmpl"><summary>Ready equations</summary><div>' + EQ_TEMPL.map(function (t) { return '<button type="button" data-tmpl="' + esc(t[1]) + '">' + t[0] + '</button>'; }).join('') + '</div></details>' +
      '<p class="wb__hint">Write like <code>v^{2} = u^{2} + 2as</code> or <code>\\frac{1}{2}</code>.</p>' +
      '<div class="wb__row"><button type="button" class="wb__btn" data-done>Done</button></div></div>';
    var inp = $('[data-eqsrc]', ed), pv = $('[data-eqprev]', ed);
    function prev() { it.src = inp.value; touch(it); dirty(); var L = eqBox(it), sc = Math.min(1, 330 / (L.w + 20), 90 / (L.a + L.d + 10)); pv.width = 340 * DPR; pv.height = 100 * DPR; var c = pv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, 340, 100); c.translate(170 - L.w * sc / 2, 50 - (L.a + L.d) * sc / 2 + L.a * sc); c.scale(sc, sc); c.fillStyle = '#2a1d12'; L.draw(c, 0, 0); }
    inp.value = it.src || ''; inp.addEventListener('input', prev);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commitEditor(); } });
    card().addEventListener('click', edClick);
    prev(); placeEditor(); setTimeout(function () { inp.focus(); }, 0);
  }
  function card() { return ed.firstElementChild; }
  function edClick(e) {
    var b = e.target.closest('button'); if (!b || !editing) return;
    if (b.hasAttribute('data-done')) { commitEditor(); return; }
    var inp = $('[data-eqsrc]', ed);
    if (b.dataset.ins != null && inp) { var s = inp.selectionStart, v = inp.value; inp.value = v.slice(0, s) + b.dataset.ins + v.slice(inp.selectionEnd); inp.focus(); var k = s + b.dataset.ins.length; inp.setSelectionRange(k, k); inp.dispatchEvent(new Event('input')); }
    if (b.dataset.tmpl != null && inp) { inp.value = b.dataset.tmpl; inp.dispatchEvent(new Event('input')); }
  }
  function graphEditor(it) {
    ed.innerHTML = '<div class="wb__card"><p class="wb__kick">Graph</p>' +
      [0, 1, 2].map(function (k) { var f = it.fns[k] || { src: '', c: GCOL[k] }; return '<label class="wb__fn"><i style="background:' + (f.c || GCOL[k]) + '"></i><span>y =</span><input data-fn="' + k + '" class="wb__input" spellcheck="false" placeholder="' + ['2x + 1', 'x^2 - 3', 'sin(x)'][k] + '" value="' + esc((f.src || '').replace(/^y=/i, '')) + '"></label>'; }).join('') +
      '<p class="wb__err" data-gerr></p>' +
      '<div class="wb__ranges"><label>x from <input type="number" data-r="x0" value="' + it.xr[0] + '"></label><label>to <input type="number" data-r="x1" value="' + it.xr[1] + '"></label><label>y from <input type="number" data-r="y0" value="' + it.yr[0] + '"></label><label>to <input type="number" data-r="y1" value="' + it.yr[1] + '"></label></div>' +
      '<p class="wb__hint">Use x, + − × ÷, ^, sin, cos, tan, sqrt, ln, log, abs, pi, e.</p>' +
      '<div class="wb__row"><button type="button" class="wb__btn" data-done>Done</button></div></div>';
    function upd() {
      var err = '';
      it.fns = [0, 1, 2].map(function (k) { var v = $('[data-fn="' + k + '"]', ed).value.trim(); if (v) { try { compile(v); } catch (e) { err = 'y = ' + v + ': ' + e.message; } } return { src: v, c: GCOL[k] }; }).filter(function (f) { return f.src; });
      var r = {}; $$('[data-r]', ed).forEach(function (i2) { r[i2.dataset.r] = parseFloat(i2.value); });
      if (r.x1 > r.x0) it.xr = [r.x0, r.x1]; if (r.y1 > r.y0) it.yr = [r.y0, r.y1];
      $('[data-gerr]', ed).textContent = err; touch(it); dirty();
    }
    card().addEventListener('input', upd); card().addEventListener('click', edClick);
    card().addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); commitEditor(); } });
    placeEditor(); setTimeout(function () { var i3 = $('[data-fn="0"]', ed); i3.focus(); }, 0);
  }
  function stampEditor(it) {
    var S = STAMPS[it.k];
    ed.innerHTML = '<div class="wb__card"><p class="wb__kick">' + S.name + '</p>' +
      (S.liquid ? '<p class="wb__label">Liquid</p><div class="wb__swatches">' + ['none', '#6ec6ff', '#ff8a80', '#b9f6ca', '#fff59d', '#ce93d8', '#ffcc80'].map(function (c) { return '<button type="button" data-liq="' + c + '" style="--c:' + (c === 'none' ? 'transparent' : c) + '" aria-label="' + c + '"' + (c === 'none' ? ' class="is-none"' : '') + '></button>'; }).join('') + '</div>' : '') +
      '<p class="wb__label">Turn</p><div class="wb__row wb__row--start"><button type="button" class="wb__btn wb__btn--ghost" data-rot="-1">↺ 90°</button><button type="button" class="wb__btn wb__btn--ghost" data-rot="1">↻ 90°</button></div>' +
      '<div class="wb__row"><button type="button" class="wb__btn" data-done>Done</button></div></div>';
    card().addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.liq) { if (b.dataset.liq === 'none') it.liq = false; else { it.liq = true; it.lc = b.dataset.liq; } touch(it); dirty(); }
      if (b.dataset.rot) { rotateStamp(it, +b.dataset.rot); }
      if (b.hasAttribute('data-done')) commitEditor();
    });
    placeEditor();
  }
  function rotateStamp(it, dir) { it.r = ((it.r || 0) + dir * 90 + 360) % 360; touch(it); dirty(); }
  // stamps support rotation
  var _drawStamp = drawStamp;
  drawStamp = function (c, it) { if (!it.r) return _drawStamp(c, it); c.save(); c.translate(it.x, it.y); c.rotate(it.r * Math.PI / 180); c.translate(-it.x, -it.y); _drawStamp(c, it); c.restore(); };
  var _stampSize = stampSize;
  stampSize = function (it) { var s = _stampSize(it); return it.r === 90 || it.r === 270 ? { w: s.h, h: s.w } : s; };

  /* ---------------- selection bar ---------------- */
  selbar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var before = snap(), its = selItems();
    if (b.dataset.act === 'del') { delSel(); return; }
    if (b.dataset.act === 'dup') { dupSel(); return; }
    if (b.dataset.act === 'front') { var a = page().items; its.forEach(function (it) { a.splice(a.indexOf(it), 1); a.push(it); }); commit(before); return; }
    if (b.dataset.act === 'edit') { if (its[0]) edit(its[0]); return; }
    if (b.dataset.scol) { its.forEach(function (it) { if ('c' in it || it.t === 'stamp') { it.c = b.dataset.scol; touch(it); } }); commit(before); return; }
    if (b.dataset.ncol) { its.forEach(function (it) { if (it.t === 'note') { it.col = b.dataset.ncol; noteCol = it.col; touch(it); } }); commit(before); }
  });
  function delSel() { if (!sel.length) return; var before = snap(); page().items = page().items.filter(function (it) { return sel.indexOf(it.id) < 0; }); sel = []; commit(before); }
  function dupSel() { if (!sel.length) return; var before = snap(), out = []; selItems().forEach(function (it) { var c = JSON.parse(JSON.stringify(it, function (k, v) { return k.charAt(0) === '_' ? undefined : v; })); c.id = uid(); moveItem(c, 24, 24); page().items.push(c); out.push(c.id); }); sel = out; commit(before); }

  /* ================================================================
     Popovers (tool options, insert, teach, background, export)
     ================================================================ */
  var pop = $('[data-popover]', root), popFor = null;
  function closePop() { if (pop.hidden) return; pop.hidden = true; popFor = null; $$('[aria-expanded="true"][data-pop],[data-tool][aria-expanded]', root).forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
  function openPop(kind, anchor) {
    if (popFor === kind) { closePop(); return; }
    closePop(); popFor = kind; pop.innerHTML = popHTML(kind); pop.hidden = false; pop.dataset.kind = kind;
    anchor.setAttribute('aria-expanded', 'true');
    var r = anchor.getBoundingClientRect(), rr = root.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var top = r.top - rr.top > H / 2 ? r.top - rr.top - ph - 12 : r.bottom - rr.top + 12;
    pop.style.left = clamp(r.left - rr.left + r.width / 2 - pw / 2, 10, W - pw - 10) + 'px'; pop.style.top = clamp(top, 10, H - ph - 10) + 'px';
    var g = window.__gsap; if (g && !calm.matches) g.fromTo(pop, { y: top < r.top - rr.top ? 10 : -10, opacity: 0, scale: .96 }, { y: 0, opacity: 1, scale: 1, duration: .28, ease: 'back.out(1.6)' });
    var f = pop.querySelector('button,input'); f && f.focus({ preventScroll: true });
  }
  function swatches(list, cur, attr) { return '<div class="wb__swatches">' + list.map(function (c) { var shown = c === 'auto' ? (dark() ? '#f4f1e6' : '#2a1d12') : c; return '<button type="button" ' + attr + '="' + c + '" style="--c:' + shown + '" aria-label="' + (c === 'auto' ? 'Ink' : c) + '" aria-pressed="' + (c === cur) + '"' + (c === 'auto' ? ' class="is-auto"' : '') + '></button>'; }).join('') + '</div>'; }
  function widths(cur, attr, list) { return '<div class="wb__widths">' + (list || WIDTHS).map(function (w) { return '<button type="button" ' + attr + '="' + w + '" aria-label="Width ' + w + '" aria-pressed="' + (w === cur) + '"><i style="--w:' + Math.min(w, 18) + 'px"></i></button>'; }).join('') + '</div>'; }
  function popHTML(kind) {
    if (kind === 'pen') return '<p class="wb__kick">Pen</p>' + swatches(PALETTE, style.pen.c, 'data-pc') + widths(style.pen.w, 'data-pw') +
      '<label class="wb__toggle"><input type="checkbox" data-magic ' + (magic ? 'checked' : '') + '><i>' + I.magic + '</i><span><b>Shape magic</b><small>Turn rough drawings into clean shapes. Or hold the pen still at the end of a line.</small></span></label>';
    if (kind === 'hl') return '<p class="wb__kick">Highlighter</p>' + swatches(HL, style.hl.c, 'data-hc') + widths(style.hl.w, 'data-hw', [14, 22, 34]);
    if (kind === 'shape') return '<p class="wb__kick">Shapes</p><div class="wb__grid">' + [['line', I.line, 'Line'], ['arrow', I.arrow, 'Arrow'], ['darrow', I.darrow, 'Two-way'], ['rect', I.rect, 'Rectangle'], ['ellipse', I.ellipse, 'Circle'], ['tri', I.tri, 'Triangle']].map(function (s) { return '<button type="button" data-sk="' + s[0] + '" aria-pressed="' + (shapeKind === s[0]) + '">' + s[1] + '<span>' + s[2] + '</span></button>'; }).join('') + '</div>' +
      swatches(PALETTE, style.shape.c, 'data-sc') + widths(style.shape.w, 'data-sw') + '<label class="wb__toggle wb__toggle--small"><input type="checkbox" data-sfill ' + (style.shape.fill ? 'checked' : '') + '><i></i><span><b>Fill</b></span></label><p class="wb__hint">Hold Shift for straight angles and perfect squares.</p>';
    if (kind === 'text') return '<p class="wb__kick">Text</p>' + swatches(PALETTE, style.text.c, 'data-tc') + '<div class="wb__sizes">' + [20, 32, 48, 72].map(function (s) { return '<button type="button" data-ts="' + s + '" aria-pressed="' + (style.text.size === s) + '" style="font-size:' + (10 + s / 5) + 'px">Aa</button>'; }).join('') + '</div><p class="wb__hint">Click the board to type. Double-click text to change it.</p>';
    if (kind === 'eraser') return '<p class="wb__kick">Eraser</p><div class="wb__seg"><button type="button" data-em="part" aria-pressed="' + (eraseMode === 'part') + '">Rub out a part</button><button type="button" data-em="whole" aria-pressed="' + (eraseMode === 'whole') + '">Whole strokes</button></div><div class="wb__sizes">' + [10, 16, 30, 50].map(function (s) { return '<button type="button" data-es="' + s + '" aria-pressed="' + (ERASE === s) + '"><i class="wb__dotsz" style="--s:' + (s / 2.4) + 'px"></i></button>'; }).join('') + '</div><div class="wb__clears"><button type="button" class="wb__btn wb__btn--danger" data-clear>' + I.trash + 'Clear page</button><button type="button" class="wb__btn wb__btn--ghost" data-clearall>Clear every page</button></div><p class="wb__hint">Shortcut: X clears the page. Undo brings it back.</p>';
    if (kind === 'note') return '<p class="wb__kick">Sticky note</p><div class="wb__swatches">' + Object.keys(NOTE).map(function (k) { return '<button type="button" data-nc="' + k + '" style="--c:' + NOTE[k][0] + '" aria-pressed="' + (noteCol === k) + '"></button>'; }).join('') + '</div><p class="wb__hint">Click the board to stick a note.</p>';
    if (kind === 'insert') return '<p class="wb__kick">Insert</p><div class="wb__menu">' +
      mi('eq', I.eq, 'Equation', 'Fractions, powers, Greek, arrows') + mi('graph', I.graph, 'Graph', 'Plot up to three functions') +
      mi('circuit', I.circuit, 'Circuit symbols', 'Cells, lamps, meters, resistors') + mi('lab', I.flask, 'Lab glassware', 'Beakers, flasks, burners, lenses') +
      mi('ptable', I.table, 'Periodic table', 'All 118 elements, by family') + mi('axes', I.axes, 'Axes', 'Blank x and y axes to draw on') + mi('image', I.image, 'Picture', 'From your device, or paste one') + '</div>';
    if (kind === 'circuit' || kind === 'lab') return '<p class="wb__kick">' + (kind === 'lab' ? 'Lab glassware' : 'Circuit symbols') + '</p><div class="wb__stamps">' + Object.keys(STAMPS).filter(function (k) { return STAMPS[k].g === kind; }).map(function (k) { return '<button type="button" data-stamp="' + k + '"><canvas data-sprev="' + k + '" width="' + (96 * DPR) + '" height="' + (64 * DPR) + '"></canvas><span>' + STAMPS[k].name + '</span></button>'; }).join('') + '</div>';
    if (kind === 'teach') return '<p class="wb__kick">Teaching tools</p><div class="wb__menu">' +
      mi('spot', I.spot, 'Spotlight', 'Dim everything but one spot', spotOn) + mi('curtain', I.curtain, 'Curtain', 'Hide the answer, then reveal it', !$('[data-curtain]', root).hidden) +
      mi('ruler', I.ruler, 'Ruler', 'Draw straight along its edge', ruler.on) + mi('protr', I.protr, 'Protractor', 'Measure and draw angles', protr.on) +
      mi('timer', I.timer, 'Timer', 'Count down an exercise', !$('[data-timer]', root).hidden) + '</div>';
    if (kind === 'bg') return '<p class="wb__kick">Background</p><div class="wb__bgs">' + BGS.map(function (b) { return '<button type="button" data-bg="' + b.id + '" aria-pressed="' + (page().bg === b.id) + '"><i class="wb__bgprev wb__bgprev--' + b.id + '"></i><span>' + b.name + '</span></button>'; }).join('') + '</div><label class="wb__toggle wb__toggle--small"><input type="checkbox" data-bgall checked><i></i><span><b>Use on every page</b></span></label>';
    if (kind === 'export') return '<p class="wb__kick">Export</p><div class="wb__menu">' + mi('png', I.image, 'This page as a picture', 'PNG, sharp and ready to share') + mi('pdf', I.pages, 'All pages as a PDF', B.pages.length + ' page' + (B.pages.length > 1 ? 's' : '') + ', one per sheet') + '</div>';
    return '';
  }
  function mi(id, icon, title, sub, on) { return '<button type="button" class="wb__mi' + (on ? ' is-on' : '') + '" data-mi="' + id + '"><span class="wb__mi-ic">' + icon + '</span><span><b>' + title + '</b><small>' + sub + '</small></span>' + (on != null ? '<em>' + (on ? 'On' : '') + '</em>' : '') + '</button>'; }
  function stampPreviews() {
    $$('[data-sprev]', pop).forEach(function (cnv) { var c = cnv.getContext('2d'), k = cnv.dataset.sprev, S = STAMPS[k], sc = S.h ? .46 : .7; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.translate(48, 32); c.scale(sc, sc); c.translate(-48, -32); drawStamp(c, { k: k, x: 48, y: 32, s: 1, c: '#3a2817' }); });
  }
  pop.addEventListener('click', function (e) {
    var b = e.target.closest('button,input'); if (!b) return; var d = b.dataset;
    if (d.pc) { style.pen.c = d.pc; refresh(); } if (d.pw) { style.pen.w = +d.pw; refresh(); }
    if (d.hc) { style.hl.c = d.hc; refresh(); } if (d.hw) { style.hl.w = +d.hw; refresh(); }
    if (d.sc) { style.shape.c = d.sc; refresh(); } if (d.sw) { style.shape.w = +d.sw; refresh(); } if (d.sk) { shapeKind = d.sk; refresh(); }
    if (d.tc) { style.text.c = d.tc; refresh(); } if (d.ts) { style.text.size = +d.ts; refresh(); }
    if (d.es) { ERASE = +d.es; refresh(); } if (d.nc) { noteCol = d.nc; refresh(); }
    if (b.hasAttribute('data-magic')) { magic = b.checked; savePrefs(); }
    if (b.hasAttribute('data-sfill')) { style.shape.fill = b.checked; savePrefs(); }
    if (b.hasAttribute('data-clear')) { closePop(); clearPage(); }
    if (b.hasAttribute('data-clearall')) { closePop(); clearBoard(); }
    if (d.em) { eraseMode = d.em; refresh(); }
    if (d.bg) { var all = $('[data-bgall]', pop); var bf = snap(); if (all && all.checked) B.pages.forEach(function (p) { p.bg = d.bg; }); else page().bg = d.bg; save(); syncBg(); dirty(); thumbAll(); refresh(); }
    if (d.stamp) { var c0 = center(); addItem({ t: 'stamp', k: d.stamp, x: c0[0], y: c0[1], s: STAMPS[d.stamp].g === 'lab' ? 1.6 : 1.4, c: 'auto', liq: !!STAMPS[d.stamp].liquid, lc: '#6ec6ff' }); setTool('select'); closePop(); }
    if (d.mi) menu(d.mi, b);
    function refresh() { savePrefs(); var k = popFor; pop.innerHTML = popHTML(k); if (k === 'circuit' || k === 'lab') stampPreviews(); syncDock(); }
  });
  function menu(id, b) {
    var c = center();
    if (id === 'eq') { closePop(); setTool('select'); addItem({ t: 'eq', x: c[0] - 120, y: c[1] - 30, src: 'F = ma', c: 'auto', size: 48 }, true); }
    else if (id === 'graph') { closePop(); newPlane(c, true); }
    else if (id === 'axes') { closePop(); newPlane(c, false); setTool('pen'); }
    else if (id === 'ptable') { closePop(); setTool('select'); addItem({ t: 'ptable', x: c[0] - 450, y: c[1] - 260, w: 900 }); }
    else if (id === 'image') { closePop(); $('[data-file]', root).click(); }
    else if (id === 'circuit' || id === 'lab') { var anchor = $('[data-pop="insert"]', root); popFor = null; openPop(id, anchor); stampPreviews(); }
    else if (id === 'spot') { spotOn = !spotOn; spotX = W / 2; spotY = H / 2; dirty(); closePop(); if (spotOn) toast('Spotlight on. Scroll with Alt to resize it.'); syncDock(); }
    else if (id === 'curtain') { toggleCurtain(); closePop(); }
    else if (id === 'ruler') { ruler.on = !ruler.on; rulerEl.hidden = !ruler.on; if (ruler.on) { buildRuler(); ruler.x = W / 2 - ruler.len / 2; ruler.y = H / 2 + 40; ruler.a = -0.18; placeRuler(); setTool('pen'); } closePop(); syncDock(); }
    else if (id === 'protr') { protr.on = !protr.on; protrEl.hidden = !protr.on; if (protr.on) { buildProtr(); protr.x = W / 2 - 200; protr.y = H / 2 - 120; placeProtr(); } closePop(); syncDock(); }
    else if (id === 'timer') { var tm = $('[data-timer]', root); tm.hidden = !tm.hidden; closePop(); syncDock(); }
    else if (id === 'png') { closePop(); exportPNG(); }
    else if (id === 'pdf') { closePop(); exportPDF(); }
  }

  /* ---------------- dock ---------------- */
  var POPTOOLS = { pen: 1, hl: 1, shape: 1, text: 1, eraser: 1, note: 1 };
  /* ---------------- bars built from the teacher's own layout ---------------- */
  var ITEMS = {
    select: { k: 'tool', icon: 'select', label: 'Select', key: 'V' }, hand: { k: 'tool', icon: 'hand', label: 'Move the board', key: 'H' },
    pen: { k: 'tool', icon: 'pen', label: 'Pen', key: 'P' }, hl: { k: 'tool', icon: 'hl', label: 'Highlighter', key: 'I' }, eraser: { k: 'tool', icon: 'eraser', label: 'Eraser', key: 'E' },
    shape: { k: 'tool', icon: 'shapes', label: 'Shapes', key: 'S' }, text: { k: 'tool', icon: 'text', label: 'Text', key: 'T' }, note: { k: 'tool', icon: 'note', label: 'Sticky note', key: 'N' }, laser: { k: 'tool', icon: 'laser', label: 'Laser pointer', key: 'L' },
    insert: { k: 'pop', icon: 'plus', label: 'Insert', wide: 1 }, teach: { k: 'pop', icon: 'teach', label: 'Teach', wide: 1 },
    colors: { k: 'colors', icon: 'bg', label: 'Colours' },
    eq: { k: 'act', icon: 'eq', label: 'Equation' }, graph: { k: 'act', icon: 'graph', label: 'Graph' }, ptable: { k: 'act', icon: 'table', label: 'Periodic table' },
    circuit: { k: 'act', icon: 'circuit', label: 'Circuit symbols' }, lab: { k: 'act', icon: 'flask', label: 'Lab glassware' }, image: { k: 'act', icon: 'image', label: 'Picture' },
    ruler: { k: 'act', icon: 'ruler', label: 'Ruler' }, protr: { k: 'act', icon: 'protr', label: 'Protractor' }, timer: { k: 'act', icon: 'timer', label: 'Timer' },
    spot: { k: 'act', icon: 'spot', label: 'Spotlight' }, curtain: { k: 'act', icon: 'curtain', label: 'Curtain' },
    newpage: { k: 'act', icon: 'newpage', label: 'New page' }, present: { k: 'act', icon: 'play', label: 'Present' }, settings: { k: 'act', icon: 'gear', label: 'Customise' },
    clear: { k: 'clear', icon: 'trash', label: 'Clear the page', key: 'X' }, undo: { k: 'undo', icon: 'undo', label: 'Undo', key: 'Ctrl Z' }, redo: { k: 'redo', icon: 'redo', label: 'Redo', key: 'Ctrl Y' }
  };
  function itemBtn(id, big) {
    if (id === '|') return big ? '<span class="wb__sep"></span>' : '<span class="wb__mini-sep"></span>';
    var it = ITEMS[id]; if (!it) return '';
    if (it.k === 'colors') return '<span class="wb__barcols" data-barcols></span>';
    var lab = it.label + (it.key ? ' (' + it.key + ')' : ''), tip = it.label + (it.key ? ' · ' + it.key : '');
    var attr = it.k === 'tool' ? 'data-tool="' + id + '"' : it.k === 'pop' ? 'data-pop="' + id + '"' : it.k === 'act' ? 'data-act="' + id + '"' : it.k === 'clear' ? 'data-clearbtn' : it.k === 'undo' ? 'data-undo' : 'data-redo';
    var cls = big ? 'wb__tool' + (it.wide ? ' wb__tool--wide' : '') + (it.k === 'clear' ? ' wb__tool--danger' : '') : (it.k === 'clear' ? 'is-danger' : '');
    return '<button type="button" class="' + cls + '" ' + attr + ' aria-label="' + lab + '" title="' + tip + '">' + I[it.icon] + (big && it.wide ? '<span>' + it.label + '</span>' : '') + '</button>';
  }
  function renderBars() {
    $('[data-dock]', root).innerHTML = cfg.big.map(function (id) { return itemBtn(id, true); }).join('');
    $('[data-mini-items]', root).innerHTML = cfg.mini.map(function (id) { return itemBtn(id, false); }).join('');
    syncDock(); syncUndo();
  }
  function paintCols() {
    var cur = tool === 'hl' ? null : curStyle().c;
    $$('[data-barcols]', root).forEach(function (box) {
      box.innerHTML = cfg.miniCols.map(function (i) { var c = PALETTE[i]; if (c == null) return ''; return '<button type="button" data-mc="' + c + '" style="--c:' + (c === 'auto' ? (dark() ? '#f4f1e6' : '#2a1d12') : c) + '" aria-label="' + (NAMES[c] || 'Colour') + '" aria-pressed="' + (c === cur) + '"></button>'; }).join('');
    });
  }
  function barClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) { var t = b.dataset.tool; if (tool === t && POPTOOLS[t]) openPop(t, b); else { setTool(t); closePop(); } }
    else if (b.dataset.pop) openPop(b.dataset.pop, b);
    else if (b.dataset.act) act(b.dataset.act, b);
    else if (b.dataset.mc) applyColor(b.dataset.mc);
    else if (b.hasAttribute('data-undo')) undo();
    else if (b.hasAttribute('data-redo')) redo();
    else if (b.hasAttribute('data-clearbtn')) clearPage();
    else if (b.hasAttribute('data-minimode')) setMini(false);
  }
  function act(id, b) {
    if (id === 'circuit' || id === 'lab') { popFor = null; openPop(id, b); stampPreviews(); return; }
    if (id === 'newpage') { $('[data-addpage]', root).click(); hud('New page'); return; }
    if (id === 'present') { present(true); return; }
    if (id === 'settings') { openSettings(); return; }
    menu(id, b);
  }
  $('[data-dock]', root).addEventListener('click', barClick);
  $('.wb__topacts', root).addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pop) openPop(b.dataset.pop, b);
    if (b.hasAttribute('data-close')) hide();
    if (b.hasAttribute('data-present')) present(true);
    if (b.hasAttribute('data-keys')) toggleKeys();
    if (b.hasAttribute('data-minimode')) setMini(true);
    if (b.hasAttribute('data-settings-open')) openSettings();
  });
  function setTool(t) {
    if (t !== tool) prevTool = tool; tool = t; commitEditor();
    if (t !== 'select') sel = [];
    root.dataset.mode = t; cv.style.cursor = ''; syncDock(); dirty(); savePrefs();
  }
  function syncDock() {
    $$('[data-tool]', root).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === tool)); });
    paintCols();
    $$('[data-tool="pen"]', root).forEach(function (b) { b.style.setProperty('--dot', ink(style.pen.c)); });
    $$('[data-tool="hl"]', root).forEach(function (b) { b.style.setProperty('--dot', style.hl.c); });
    $$('[data-tool="shape"]', root).forEach(function (b) { b.style.setProperty('--dot', ink(style.shape.c)); });
    var live = { spot: spotOn, ruler: ruler.on, protr: protr.on, curtain: !$('[data-curtain]', root).hidden, timer: !$('[data-timer]', root).hidden };
    $$('[data-pop="teach"]', root).forEach(function (b) { b.classList.toggle('is-live', live.spot || live.ruler || live.protr || live.curtain || live.timer); });
    $$('[data-act]', root).forEach(function (b) { if (b.dataset.act in live) b.setAttribute('aria-pressed', String(live[b.dataset.act])); });
  }
  function syncUndo() { $$('[data-undo]', root).forEach(function (b) { b.disabled = !undoStack.length; }); $$('[data-redo]', root).forEach(function (b) { b.disabled = !redoStack.length; }); }
  function syncBg() { root.dataset.bg = page().bg; root.classList.toggle('is-dark', dark()); syncDock(); }
  function savePrefs() { try { localStorage.setItem(KEY + '.prefs', JSON.stringify({ style: style, shapeKind: shapeKind, magic: magic, tool: tool, noteCol: noteCol, erase: ERASE, em: eraseMode, mini: root.classList.contains('is-mini'), miniPos: miniPos })); } catch (e) {} }
  (function () { try { var p = JSON.parse(localStorage.getItem(KEY + '.prefs') || 'null'); if (p) { Object.keys(p.style || {}).forEach(function (k) { Object.assign(style[k], p.style[k]); }); shapeKind = p.shapeKind || shapeKind; magic = !!p.magic; noteCol = p.noteCol || noteCol; ERASE = p.erase || ERASE; eraseMode = p.em || eraseMode; if (p.miniPos) miniPos = p.miniPos; startMini = !!p.mini; if (p.tool && p.tool !== 'laser') tool = p.tool; } } catch (e) {} })();

  /* ---------------- pages ---------------- */
  var thumbs = $('[data-thumbs]', root), thumbT = 0;
  function renderPages() {
    thumbs.innerHTML = B.pages.map(function (p, k) { return '<div class="wb__thumb' + (k === B.cur ? ' is-cur' : '') + '"><button type="button" class="wb__thumb-go" data-goto="' + k + '" aria-label="Page ' + (k + 1) + '" aria-current="' + (k === B.cur) + '"><canvas data-th="' + k + '"></canvas><b>' + (k + 1) + '</b></button>' + (B.pages.length > 1 ? '<button type="button" class="wb__thumb-x" data-delpage="' + k + '" aria-label="Delete page ' + (k + 1) + '">' + I.close + '</button>' : '') + '</div>'; }).join('');
    $('[data-page-no]', root).textContent = (B.cur + 1) + ' / ' + B.pages.length;
    $('[data-present-no]', root).textContent = (B.cur + 1) + ' / ' + B.pages.length;
    thumbAll();
  }
  function thumbSoon() { clearTimeout(thumbT); thumbT = setTimeout(function () { var c = $('[data-th="' + B.cur + '"]', thumbs); if (c) drawThumb(c, B.cur); }, 350); }
  function thumbAll() { $$('[data-th]', thumbs).forEach(function (c) { drawThumb(c, +c.dataset.th); }); }
  function contentBox(pg) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pg.items.forEach(function (it) { var b = bounds(it); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    if (x0 > x1) return null; return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function viewBox() { return { x: -cam.x / cam.z, y: -cam.y / cam.z, w: W / cam.z, h: H / cam.z }; }
  function drawThumb(c, k) {
    var pg = B.pages[k]; if (!pg) return; var tw = 148, th = 92; c.width = tw * DPR; c.height = th * DPR; var x = c.getContext('2d');
    var box = k === B.cur ? viewBox() : (pg._view || contentBox(pg) || { x: 0, y: 0, w: 1280, h: 800 });
    var s = Math.min(tw / box.w, th / box.h), ox = (tw - box.w * s) / 2 - box.x * s, oy = (th - box.h * s) / 2 - box.y * s;
    x.setTransform(DPR * s, 0, 0, DPR * s, DPR * ox, DPR * oy);
    drawPage(x, pg, box.x - (tw / s - box.w), box.y - (th / s - box.h), box.x + box.w + tw / s, box.y + box.h + th / s, s);
  }
  function goPage(k) {
    if (k < 0 || k >= B.pages.length || k === B.cur) return;
    commitEditor(); page()._view = viewBox(); page()._cam = { x: cam.x, y: cam.y, z: cam.z };
    B.cur = k; sel = []; var c = page()._cam; if (c) { cam.x = c.x; cam.y = c.y; cam.z = c.z; } else { cam.x = 0; cam.y = 0; cam.z = 1; }
    save(); syncBg(); renderPages(); dirty();
    var g = window.__gsap; if (g && !calm.matches) g.fromTo(cv, { opacity: .35 }, { opacity: 1, duration: .35, ease: 'power2.out' });
  }
  thumbs.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]'), d = e.target.closest('[data-delpage]');
    if (d) { var k = +d.dataset.delpage, pg = B.pages[k]; if (pg.items.length && !confirmDel(k)) return; B.pages.splice(k, 1); if (B.cur >= B.pages.length) B.cur = B.pages.length - 1; else if (k < B.cur) B.cur--; undoStack = undoStack.filter(function (u) { return u.p !== k; }).map(function (u) { if (u.p > k) u.p--; return u; }); redoStack.length = 0; save(); syncBg(); renderPages(); dirty(); return; }
    if (g) goPage(+g.dataset.goto);
  });
  var delArm = -1, delT = 0;
  function confirmDel(k) { if (delArm === k) { delArm = -1; return true; } delArm = k; clearTimeout(delT); delT = setTimeout(function () { delArm = -1; }, 2500); toast('Tap × again to delete page ' + (k + 1) + '.'); return false; }
  $('[data-addpage]', root).addEventListener('click', function () { commitEditor(); page()._view = viewBox(); page()._cam = { x: cam.x, y: cam.y, z: cam.z }; var p = { id: uid(), bg: cfg.newBg || page().bg, items: [] }; B.pages.splice(B.cur + 1, 0, p); undoStack.forEach(function (u) { if (u.p > B.cur) u.p++; }); B.cur++; cam.x = 0; cam.y = 0; cam.z = 1; sel = []; save(); syncBg(); renderPages(); dirty(); });
  $('[data-pages-toggle]', root).addEventListener('click', function (e) { var open = root.classList.toggle('pages-closed'); e.currentTarget.setAttribute('aria-expanded', String(!open)); });

  /* ---------------- zoom ---------------- */
  $('.wb__zoom', root).addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-fit')) { fit(); return; }
    var z = +b.dataset.zoom; if (z === 0) { zoomAt(1 / cam.z, W / 2, H / 2); } else zoomAt(z > 0 ? 1.25 : .8, W / 2, H / 2);
  });
  function fit() { var b = contentBox(page()); if (!b) { cam.x = 0; cam.y = 0; cam.z = 1; dirty(); return; } var z = clamp(Math.min((W - 200) / b.w, (H - 220) / b.h), .1, 3); cam.z = z; cam.x = W / 2 - (b.x + b.w / 2) * z; cam.y = H / 2 - 10 - (b.y + b.h / 2) * z; dirty(); }

  /* ---------------- images ---------------- */
  $('[data-file]', root).addEventListener('change', function (e) { Array.prototype.forEach.call(e.target.files || [], addImageFile); e.target.value = ''; });
  root.addEventListener('dragover', function (e) { e.preventDefault(); });
  root.addEventListener('drop', function (e) { e.preventDefault(); Array.prototype.forEach.call(e.dataTransfer.files || [], function (f) { if (/^image\//.test(f.type)) addImageFile(f); }); });
  document.addEventListener('paste', function (e) {
    if (root.hidden || editing) return;
    var items = (e.clipboardData || {}).items || [];
    for (var k = 0; k < items.length; k++) if (/^image\//.test(items[k].type)) { addImageFile(items[k].getAsFile()); e.preventDefault(); return; }
    var t = e.clipboardData && e.clipboardData.getData('text/plain'); if (t) { var c = center(); addItem({ t: 'text', x: c[0] - 100, y: c[1], s: t.slice(0, 2000), c: style.text.c, size: style.text.size }); }
  });
  var imgN = 0;
  function addImageFile(f) {
    if (!f) return; var r = new FileReader();
    r.onload = function () {
      var im = new Image(); im.onload = function () {
        var M = 1600, s = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        var url = c.toDataURL(f.type === 'image/png' ? 'image/png' : 'image/jpeg', .86);
        var w = Math.min(640, c.width), h = w * c.height / c.width, ce = center(), off = (imgN++ % 5) * 24;
        var place = function (src) { setTool('select'); addItem({ t: 'img', x: ce[0] - w / 2 + off, y: ce[1] - h / 2 + off, w: w, h: h, src: src }); };
        if (window.__Assets) window.__Assets.put(url).then(place); else place(url);
      }; im.src = r.result;
    };
    r.readAsDataURL(f);
  }

  /* ---------------- curtain ---------------- */
  var curt = $('[data-curtain]', root), curtY = .55;
  function toggleCurtain() { curt.hidden = !curt.hidden; curtY = .5; placeCurtain(); syncDock(); }
  function placeCurtain() { curt.style.top = (curtY * 100) + '%'; }
  dragEl($('[data-curtain-grip]', root), function (dx, dy, s) { curtY = clamp(s.y0 + dy / H, .06, 1.02); placeCurtain(); if (curtY > 1) { curt.hidden = true; syncDock(); } }, function () { return { y0: curtY }; });

  /* ---------------- ruler & protractor dragging ---------------- */
  dragEl(rulerEl, function (dx, dy, s) { ruler.x = s.x + dx; ruler.y = s.y + dy; placeRuler(); }, function () { return { x: ruler.x, y: ruler.y }; }, '[data-ruler-rot]');
  dragEl($('[data-ruler-rot]', root), function (dx, dy, s, e) { var r = root.getBoundingClientRect(); var a = Math.atan2(e.clientY - r.top - ruler.y, e.clientX - r.left - ruler.x); var snapA = Math.round(a / (Math.PI / 12)) * (Math.PI / 12); ruler.a = Math.abs(a - snapA) < .04 ? snapA : a; placeRuler(); });
  dragEl(protrEl, function (dx, dy, s) { protr.x = s.x + dx; protr.y = s.y + dy; placeProtr(); }, function () { return { x: protr.x, y: protr.y }; }, '[data-protr-arm],[data-protr-rot]');
  dragEl($('[data-protr-rot]', root), function (dx, dy, s, e) { var r = root.getBoundingClientRect(), cx = protr.x + 200, cy = protr.y + 200; protr.a = Math.atan2(e.clientY - r.top - cy, e.clientX - r.left - cx) - Math.PI * .02; placeProtr(); });
  dragEl($('[data-protr-arm]', root), function (dx, dy, s, e) {
    var r = root.getBoundingClientRect(), cx = protr.x + 200, cy = protr.y + 200, a = Math.atan2(e.clientY - r.top - cy, e.clientX - r.left - cx) - protr.a;
    var deg = 180 - (-a * 180 / Math.PI); deg = ((deg % 360) + 360) % 360; if (deg > 270) deg = 0; protr.arm = clamp(deg, 0, 180); placeProtr();
  });
  function dragEl(node, onMove, start, skip, onEnd) {
    node.addEventListener('pointerdown', function (e) {
      if (skip && e.target.closest(skip)) return; if (e.target !== node && e.target.closest('button') && e.target.closest('button') !== node) return;
      e.preventDefault(); e.stopPropagation(); node.setPointerCapture(e.pointerId);
      var sx = e.clientX, sy = e.clientY, st = start ? start() : {};
      function mv(ev) { onMove(ev.clientX - sx, ev.clientY - sy, st, ev); }
      function done() { node.removeEventListener('pointermove', mv); node.removeEventListener('pointerup', done); node.removeEventListener('pointercancel', done); if (onEnd) onEnd(); }
      node.addEventListener('pointermove', mv); node.addEventListener('pointerup', done); node.addEventListener('pointercancel', done);
    });
  }
  rulerEl.addEventListener('wheel', function (e) { e.preventDefault(); e.stopPropagation(); ruler.a += e.deltaY * .002; placeRuler(); }, { passive: false });

  /* ---------------- timer ---------------- */
  var tmr = { total: 300, left: 300, run: false, end: 0, iv: 0 }, tEl = $('[data-timer]', root);
  function tPaint() {
    var s = Math.max(0, Math.ceil(tmr.left)); $('[data-timer-out]', root).textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    var C = 2 * Math.PI * 52; $('[data-timer-arc]', root).style.strokeDasharray = C.toFixed(1); $('[data-timer-arc]', root).style.strokeDashoffset = (C * (1 - tmr.left / tmr.total)).toFixed(1);
    $('[data-timer-go]', root).textContent = tmr.run ? 'Pause' : tmr.left < tmr.total && tmr.left > 0 ? 'Resume' : 'Start';
    tEl.classList.toggle('is-low', tmr.run && tmr.left <= 10);
  }
  function tTick() { tmr.left = (tmr.end - Date.now()) / 1000; if (tmr.left <= 0) { tmr.left = 0; tmr.run = false; clearInterval(tmr.iv); ding(); tEl.classList.add('is-done'); setTimeout(function () { tEl.classList.remove('is-done'); }, 2600); } tPaint(); }
  tEl.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tmin) { tmr.total = tmr.left = +b.dataset.tmin * 60; tmr.run = false; clearInterval(tmr.iv); tPaint(); }
    if (b.hasAttribute('data-timer-go')) { if (tmr.run) { tmr.run = false; clearInterval(tmr.iv); } else { if (tmr.left <= 0) tmr.left = tmr.total; tmr.run = true; tmr.end = Date.now() + tmr.left * 1000; tmr.iv = setInterval(tTick, 200); } tPaint(); }
    if (b.hasAttribute('data-timer-reset')) { tmr.run = false; clearInterval(tmr.iv); tmr.left = tmr.total; tPaint(); }
    if (b.hasAttribute('data-timer-x')) { tEl.hidden = true; syncDock(); }
  });
  var tPos = { x: 0, y: 0 };
  dragEl($('[data-timer-drag]', root), function (dx, dy, s) { tPos.x = s.x + dx; tPos.y = s.y + dy; tEl.style.transform = 'translate(' + tPos.x + 'px,' + tPos.y + 'px)'; }, function () { return { x: tPos.x, y: tPos.y }; }, '[data-timer-x]');
  var actx = null;
  function ding() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); var t = actx.currentTime;
      [880, 1320, 1760].forEach(function (f, k) { var o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + k * .18); g.gain.linearRampToValueAtTime(.18, t + k * .18 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + k * .18 + 1.4); o.connect(g).connect(actx.destination); o.start(t + k * .18); o.stop(t + k * .18 + 1.5); });
    } catch (e) {}
  }

  /* ---------------- present ---------------- */
  var presenting = false;
  function present(on) {
    presenting = on; root.classList.toggle('is-presenting', on); $('[data-presentbar]', root).hidden = !on; closePop(); commitEditor(); sel = [];
    if (on) { setTool('laser'); fit(); try { if (root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen().catch(function () {}); } catch (e) {} }
    else { setTool(prevTool === 'laser' ? 'pen' : prevTool); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} }
    renderPages(); dirty();
  }
  $('[data-presentbar]', root).addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-prev')) { goPage(B.cur - 1); fit(); }
    if (b.hasAttribute('data-next')) { goPage(B.cur + 1); fit(); }
    if (b.dataset.presentTool) setTool(b.dataset.presentTool);
    if (b.hasAttribute('data-unpresent')) present(false);
  });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && presenting) present(false); setTimeout(resize, 60); });

  /* ---------------- export ---------------- */
  function renderPageCanvas(pg, maxW) {
    var box = pg === page() ? (contentBox(pg) || viewBox()) : (contentBox(pg) || { x: 0, y: 0, w: 1280, h: 800 });
    var pad = 60, bw = box.w + pad * 2, bh = box.h + pad * 2, ratio = 297 / 210;
    if (bw / bh < ratio) { var nw = bh * ratio; box.x -= (nw - bw) / 2; bw = nw; } else { var nh = bw / ratio; box.y -= (nh - bh) / 2; bh = nh; }
    var s = Math.min(maxW / bw, 4), c = document.createElement('canvas'); c.width = Math.round(bw * s); c.height = Math.round(bh * s);
    var x = c.getContext('2d'); x.setTransform(s, 0, 0, s, -(box.x - pad) * s, -(box.y - pad) * s);
    exporting = true; drawPage(x, pg, box.x - pad, box.y - pad, box.x - pad + bw, box.y - pad + bh, s); exporting = false;
    x.setTransform(1, 0, 0, 1, 0, 0); x.font = '600 ' + Math.round(c.height * .018) + 'px ' + FD; x.fillStyle = B.pages.indexOf(pg) >= 0 && (pg.bg === 'chalk' || pg.bg === 'night') ? '#ffffff88' : '#8a725899'; x.textAlign = 'right';
    x.fillText((B.title || 'Testoo') + ' · Testoo', c.width - c.height * .03, c.height - c.height * .03);
    return c;
  }
  function download(blob, name, okMsg) {
    if (window.__Assets) { window.__Assets.saveFile(blob, name).then(function (r) { if (r === 'saved' && okMsg) toast(okMsg); else if (r === 'busy') toast('One moment, then try again.'); else if (r === 'host') toast('Open this page in a browser to save files.'); }); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); if (okMsg) toast(okMsg);
  }
  function fname(ext) { return (B.title || 'Testoo board').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) + ext; }
  function exportPNG() { var c = renderPageCanvas(page(), 2400); c.toBlob(function (b) { download(b, fname(' - page ' + (B.cur + 1) + '.png'), 'Saved this page as a picture.'); }, 'image/png'); }
  function exportPDF() {
    toast('Preparing your PDF…');
    setTimeout(function () {
      var jpgs = B.pages.map(function (pg) { var c = renderPageCanvas(pg, 2000), d = atob(c.toDataURL('image/jpeg', .9).split(',')[1]), u = new Uint8Array(d.length); for (var k = 0; k < d.length; k++) u[k] = d.charCodeAt(k); return { w: c.width, h: c.height, data: u }; });
      download(buildPDF(jpgs), fname('.pdf'), 'Saved ' + B.pages.length + ' page' + (B.pages.length > 1 ? 's' : '') + ' as a PDF.');
    }, 30);
  }
  function buildPDF(imgs) { // minimal PDF: one JPEG per A4-landscape page
    var parts = [], off = 0, xref = [], enc = new TextEncoder();
    function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); off += b.length; }
    function obj(n, body) { xref[n] = off; push(n + ' 0 obj\n'); body.forEach(push); push('\nendobj\n'); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    var PW = 842, PH = 595, n = imgs.length, kids = [];
    for (var k = 0; k < n; k++) kids.push((3 + k * 3) + ' 0 R');
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, ['<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>']);
    imgs.forEach(function (im, k) {
      var p = 3 + k * 3, s = Math.min(PW / im.w, PH / im.h), dw = im.w * s, dh = im.h * s, dx = (PW - dw) / 2, dy = (PH - dh) / 2;
      var cs = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ' cm /Im0 Do Q';
      obj(p, ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>']);
      obj(p + 1, ['<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream']);
      obj(p + 2, ['<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.data.length + ' >>\nstream\n', im.data, '\nendstream']);
    });
    var total = 3 + n * 3, xo = off, x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var j = 1; j < total; j++) x += String(xref[j]).padStart(10, '0') + ' 00000 n \n';
    push(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }

  /* ---------------- clean screen (mini bar) ---------------- */
  var mini = $('[data-mini]', root);
  function setMini(on) {
    root.classList.toggle('is-mini', on); mini.hidden = !on; closePop();
    if (on) { renderBars(); requestAnimationFrame(placeMini); if (/^(select|hand|text|note|shape)$/.test(tool) && cfg.mini.indexOf(tool) < 0) setTool('pen'); }
    syncDock(); savePrefs(); hud(on ? (matchMedia('(pointer: fine)').matches ? 'Clean screen · F brings the tools back' : 'Clean screen · the gold button brings the tools back') : 'All tools');
  }
  function curStyle() { return tool === 'hl' ? style.hl : tool === 'shape' ? style.shape : tool === 'text' ? style.text : style.pen; }
  function paintMini() { paintCols(); }
  function placeMini() {
    var side = miniPos && miniPos.side;
    mini.classList.toggle('is-vertical', !!side);
    var w = mini.offsetWidth || 420, h = mini.offsetHeight || 56;
    var p = miniPos || { x: (W - w) / 2, y: H - h - 18 };
    var x = side === 'left' ? 10 : side === 'right' ? W - w - 10 : clamp(p.x, 6, W - w - 6);
    miniPos = { x: x, y: clamp(p.y, 6, H - h - 6), side: side || null };
    mini.style.transform = 'translate(' + miniPos.x + 'px,' + miniPos.y + 'px)';
  }
  $('[data-mini]', root).addEventListener('click', barClick);
  var edgeNear = null;
  dragEl($('[data-mini-grip]', root), function (dx, dy, st, ev) {
    var r = root.getBoundingClientRect(), px = ev.clientX - r.left, near = !cfg.snapEdges ? null : px < 56 ? 'left' : px > W - 56 ? 'right' : null;
    if (near !== edgeNear) { edgeNear = near; $$('[data-edge]', root).forEach(function (n) { n.classList.toggle('is-on', n.dataset.edge === near); }); }
    if (st.side && !near) { // pulled away from the edge: back to a row
      miniPos = { x: px - 30, y: st.y + dy, side: null }; st.side = null; mini.classList.remove('is-vertical'); st.x = px - 30 - dx; placeMini(); return;
    }
    miniPos = { x: st.x + dx, y: st.y + dy, side: st.side || null }; placeMini();
  }, function () { return { x: miniPos.x, y: miniPos.y, side: miniPos.side }; }, null, function () {
    if (edgeNear) { miniPos.side = edgeNear; placeMini(); hud('Small bar docked ' + edgeNear); }
    edgeNear = null; $$('[data-edge]', root).forEach(function (n) { n.classList.remove('is-on'); }); savePrefs();
  });

  /* ---------------- colours from keys or the mini bar ---------------- */
  var NAMES = { auto: 'Ink', '#c0392b': 'Red', '#e67e22': 'Orange', '#f1c40f': 'Yellow', '#27ae60': 'Green', '#1f78d1': 'Blue', '#8e44ad': 'Purple', '#ffffff': 'White' };
  var HLMAP = { auto: '#ffd54a', '#c0392b': '#ff8fb1', '#e67e22': '#ffb35c', '#f1c40f': '#ffd54a', '#27ae60': '#9be15d', '#1f78d1': '#6ec6ff', '#8e44ad': '#ff8fb1', '#ffffff': '#ffd54a' };
  var HLNAMES = { '#ffd54a': 'Yellow', '#9be15d': 'Green', '#6ec6ff': 'Blue', '#ff8fb1': 'Pink', '#ffb35c': 'Orange' };
  function applyColor(c) {
    var nm = NAMES[c] || 'Colour', hlc = HLMAP[c] || c;
    if (tool === 'select' && sel.length) { var before = snap(); selItems().forEach(function (it) { if ('c' in it) { it.c = it.hl ? hlc : c; touch(it); } }); commit(before); hud('Colour · ' + nm, c === 'auto' ? ink('auto') : c); return; }
    if (tool === 'hl') { style.hl.c = hlc; hud('Highlighter · ' + (HLNAMES[hlc] || 'Colour'), hlc); }
    else {
      if (!/^(pen|shape|text)$/.test(tool)) setTool('pen');
      curStyle().c = c; hud(LABELS[tool] + ' · ' + nm, c === 'auto' ? ink('auto') : c);
    }
    savePrefs(); syncDock(); if (popFor && POPTOOLS[popFor]) { pop.innerHTML = popHTML(popFor); }
  }
  function applySize(n) {
    var lists = { pen: WIDTHS, shape: WIDTHS, hl: [14, 22, 34, 48], text: [20, 32, 48, 72], eraser: [10, 16, 30, 50] };
    var L = lists[tool]; if (!L) return; var v = L[clamp(n, 1, 4) - 1];
    if (tool === 'eraser') ERASE = v; else if (tool === 'text') style.text.size = v; else curStyle().w = v;
    hud(LABELS[tool] + ' · size ' + n); savePrefs(); syncDock(); if (popFor === tool) pop.innerHTML = popHTML(tool);
  }
  var LABELS = { select: 'Select', hand: 'Move', pen: 'Pen', hl: 'Highlighter', eraser: 'Eraser', shape: 'Shapes', text: 'Text', note: 'Sticky note', laser: 'Laser' };
  var SHAPES = ['line', 'arrow', 'darrow', 'rect', 'ellipse', 'tri'], SHAPENAMES = { line: 'Line', arrow: 'Arrow', darrow: 'Two-way arrow', rect: 'Rectangle', ellipse: 'Circle', tri: 'Triangle' };

  /* ---------------- HUD: what the keys just did ---------------- */
  var hudEl = $('[data-hud]', root), hudT = 0;
  function hud(t, col) {
    if (!cfg.hints) return;
    hudEl.innerHTML = (col ? '<i style="--c:' + col + '"></i>' : '') + esc(t); hudEl.classList.remove('is-on'); void hudEl.offsetWidth; hudEl.classList.add('is-on');
    clearTimeout(hudT); hudT = setTimeout(function () { hudEl.classList.remove('is-on'); }, 1300);
  }

  /* ---------------- keyboard cheat sheet ---------------- */
  var sheet = $('[data-keysheet]', root);
  function kbd(k) { return k.split(' ').map(function (x) { return '<kbd>' + x + '</kbd>'; }).join(''); }
  function row(k, t) { return '<li>' + kbd(k) + '<span>' + t + '</span></li>'; }
  function toggleKeys(on) {
    if (on == null) on = sheet.hidden; sheet.hidden = !on; if (!on) return; closePop();
    sheet.innerHTML = '<div class="wb__keys-card"><button type="button" class="wb__seal wb__keys-x" data-keys-x aria-label="Close">' + I.close + '</button>' +
      '<p class="wb__kick">Keyboard</p><h3>Teach without the mouse</h3><p class="wb__keys-sub">Pick a tool with one letter, then its colour with another: <b>P</b> then <b>R</b> is a red pen.</p>' +
      '<div class="wb__keys-cols">' +
        '<section><h4>Tools</h4><ul>' + row('P', 'Pen') + row('I', 'Highlighter') + row('E', 'Eraser') + row('S', 'Shapes · press again to change shape') + row('T', 'Text') + row('N', 'Sticky note') + row('L', 'Laser pointer') + row('V', 'Select') + row('H', 'Move the board') + '</ul></section>' +
        '<section><h4>Colours</h4><ul class="wb__keys-colors">' + [['K', 'auto', 'Ink'], ['R', '#c0392b', 'Red'], ['O', '#e67e22', 'Orange'], ['Y', '#f1c40f', 'Yellow'], ['G', '#27ae60', 'Green'], ['B', '#1f78d1', 'Blue'], ['U', '#8e44ad', 'Purple'], ['W', '#ffffff', 'White']].map(function (c) { return '<li>' + kbd(c[0]) + '<i style="--c:' + (c[1] === 'auto' ? '#2a1d12' : c[1]) + '"></i><span>' + c[2] + '</span></li>'; }).join('') + '</ul>' +
          '<h4>Size</h4><ul>' + row('1 2 3 4', 'Thin to thick') + '</ul></section>' +
        '<section><h4>Board</h4><ul>' + row('X', 'Clear the page') + row('F', 'Clean screen') + row('M', 'Shape magic on / off') + row('Ctrl Z', 'Undo') + row('Ctrl Y', 'Redo') + row('Del', 'Delete selected') + row('Ctrl D', 'Duplicate') + row('Space', 'Hold and drag to move') + row('PgUp PgDn', 'Previous / next page') + row('Shift N', 'New page') + row('Ctrl 0', 'Fit to content') + row('?', 'This list') + '</ul></section>' +
      '</div></div>';
  }
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target.closest('[data-keys-x]')) toggleKeys(false); });

  /* ================================================================
     Settings: the teacher's toolbox
     ================================================================ */
  var setEl = $('[data-settings]', root), setTab = 'big';
  var KEYLETTER = ['K', 'R', 'O', 'Y', 'G', 'B', 'U', 'W'];
  function openSettings(tab) {
    closePop(); commitEditor(); if (tab) setTab = tab;
    setEl.hidden = false; paintSettings(true);
    var g = window.__gsap; if (g && !calm.matches) { var box = $('.wb__set-box', setEl); g.fromTo(box, { y: 30, opacity: 0, rotationX: -8 }, { y: 0, opacity: 1, rotationX: 0, duration: .5, ease: 'back.out(1.3)' }); }
    setTimeout(function () { var f = $('[data-set-tab="' + setTab + '"]', setEl); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeSettings() { setEl.hidden = true; }
  function previewBar(list, mini) {
    return '<div class="wb__set-bar' + (mini ? ' wb__set-bar--mini' : '') + '">' + (mini ? '<span class="wb__mini-grip"><i></i><i></i><i></i></span>' : '') +
      list.map(function (id) {
        if (id === '|') return '<span class="wb__set-sep"></span>';
        var it = ITEMS[id]; if (!it) return '';
        if (it.k === 'colors') return '<span class="wb__set-pcols">' + cfg.miniCols.map(function (i) { var c = PALETTE[i]; return c ? '<i style="--c:' + (c === 'auto' ? '#2a1d12' : c) + '"></i>' : ''; }).join('') + '</span>';
        return '<span class="wb__set-pb' + (it.wide && !mini ? ' is-wide' : '') + (id === tool ? ' is-on' : '') + '">' + I[it.icon] + (it.wide && !mini ? '<em>' + it.label + '</em>' : '') + '</span>';
      }).join('') + (mini ? '<span class="wb__set-pb is-gold">' + I.expand + '</span>' : '') + '</div>';
  }
  function listEditor(which) {
    var list = cfg[which], max = which === 'mini' ? 12 : 22;
    var rows = list.map(function (id, k) {
      var it = ITEMS[id], isSep = id === '|';
      return '<li class="wb__set-row' + (isSep ? ' is-sep' : '') + '">' +
        '<span class="wb__set-ic">' + (isSep ? '<i class="wb__set-line"></i>' : I[it.icon]) + '</span>' +
        '<span class="wb__set-name">' + (isSep ? 'Divider' : it.label) + (it && it.key ? '<kbd>' + it.key.split(' ').pop() + '</kbd>' : '') + '</span>' +
        '<span class="wb__set-acts"><button type="button" data-mv="' + which + ':' + k + ':-1" aria-label="Move up"' + (k ? '' : ' disabled') + '>' + I.up + '</button><button type="button" data-mv="' + which + ':' + k + ':1" aria-label="Move down"' + (k < list.length - 1 ? '' : ' disabled') + '>' + I.dn + '</button><button type="button" class="is-x" data-rm="' + which + ':' + k + '" aria-label="Remove">' + I.close + '</button></span></li>';
    }).join('');
    var avail = Object.keys(ITEMS).filter(function (id) { return list.indexOf(id) < 0; });
    return '<div class="wb__set-split"><div><h4 class="wb__set-h">On the bar <small>' + list.filter(function (x) { return x !== '|'; }).length + ' items</small></h4><ul class="wb__set-list">' + rows + '</ul></div>' +
      '<div><h4 class="wb__set-h">Add to the bar</h4><div class="wb__set-add">' + avail.map(function (id) { var it = ITEMS[id]; return '<button type="button" data-add="' + which + ':' + id + '"' + (list.length >= max ? ' disabled' : '') + '><span class="wb__set-ic">' + I[it.icon] + '</span><b>' + it.label + '</b><span class="wb__set-plus">' + I.plus + '</span></button>'; }).join('') +
      '<button type="button" data-add="' + which + ':|"><span class="wb__set-ic"><i class="wb__set-line"></i></span><b>Divider</b><span class="wb__set-plus">' + I.plus + '</span></button></div>' +
      '<button type="button" class="wb__btn wb__btn--ghost wb__set-reset" data-reset="' + which + '">Back to the original bar</button></div></div>';
  }
  function tog(key, title, sub) { return '<label class="wb__set-tog"><input type="checkbox" data-cfg="' + key + '"' + (cfg[key] ? ' checked' : '') + '><i>' + I.leaf + '</i><span><b>' + title + '</b><small>' + sub + '</small></span></label>'; }
  function segs(key, opts) { return '<div class="wb__seg">' + opts.map(function (o) { return '<button type="button" data-cfgv="' + key + ':' + o[0] + '" aria-pressed="' + (String(cfg[key]) === String(o[0])) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function paintSettings(full) {
    var body;
    if (setTab === 'big') body = '<div class="wb__set-stage"><span class="wb__set-label">Your big bar</span>' + previewBar(cfg.big) + '</div>' + listEditor('big');
    else if (setTab === 'mini') body = '<div class="wb__set-stage wb__set-stage--mini"><span class="wb__set-label">Your small bar</span>' + previewBar(cfg.mini, true) + '</div>' + listEditor('mini') +
      '<h4 class="wb__set-h">Colours on the small bar</h4><div class="wb__set-colpick">' + PALETTE.map(function (c, i) { return '<button type="button" data-mcol="' + i + '" aria-pressed="' + (cfg.miniCols.indexOf(i) >= 0) + '" style="--c:' + (c === 'auto' ? '#2a1d12' : c) + '"><i></i><kbd>' + KEYLETTER[i] + '</kbd></button>'; }).join('') + '</div>' +
      tog('snapEdges', 'Stick to the screen edges', 'Drag the small bar to the left or right edge and it stands up straight.');
    else if (setTab === 'pens') body = '<h4 class="wb__set-h">Your eight colours <small>Each one has a letter: press P, then the letter.</small></h4><div class="wb__set-pal">' +
      PALETTE.map(function (c, i) { return '<label class="wb__set-swatch' + (i === 0 ? ' is-ink' : '') + '"><span style="--c:' + (c === 'auto' ? (dark() ? '#f4f1e6' : '#2a1d12') : c) + '">' + (i ? '<input type="color" data-palette="' + i + '" value="' + c + '" aria-label="Colour ' + KEYLETTER[i] + '">' : '') + '</span><kbd>' + KEYLETTER[i] + '</kbd><small>' + (i ? (NAMES[DEF_PAL[i]] || '') : 'Ink, follows the board') + '</small></label>'; }).join('') + '</div>' +
      '<button type="button" class="wb__link" data-resetpal>Use the original colours</button>' +
      '<div class="wb__set-grid2"><div><h4 class="wb__set-h">Smoothing</h4>' + segs('smooth', [[0, 'Off'], [1, 'Soft'], [2, 'Strong']]) + '</div><div><h4 class="wb__set-h">Laser colour</h4><div class="wb__set-lasers">' + ['#ff3b3b', '#2ee06d', '#ffc93b', '#3bb4ff', '#ff4fd8'].map(function (c) { return '<button type="button" data-laser="' + c + '" style="--c:' + c + '" aria-pressed="' + (cfg.laser === c) + '" aria-label="Laser ' + c + '"></button>'; }).join('') + '</div></div></div>' +
      tog('pressure', 'Pen pressure', 'A stylus draws thicker when you press harder.');
    else body = '<div class="wb__set-grid2"><div><h4 class="wb__set-h">New pages start on</h4><div class="wb__set-bgs">' + BGS.map(function (b) { return '<button type="button" data-newbg="' + b.id + '" aria-pressed="' + (cfg.newBg === b.id) + '"><i class="wb__bgprev wb__bgprev--' + b.id + '"></i><span>' + b.name + '</span></button>'; }).join('') + '</div></div>' +
      '<div><h4 class="wb__set-h">Grid size</h4>' + segs('grid', [[24, 'Small'], [40, 'Medium'], [64, 'Large']]) + '</div></div>' +
      '<div class="wb__set-togs">' + tog('startClean', 'Open in clean screen', 'Start with only the small bar showing.') + tog('hints', 'Show what a key did', 'A small label like “Pen · Red” after each shortcut.') +
      tog('quickToasts', 'Quick messages', 'Messages like “Page cleared” leave after two seconds.') + tog('confirmClear', 'Ask before clearing', 'Clearing a page needs a second press.') + '</div>';
    var tabs = [['big', 'Big bar', I.select], ['mini', 'Small bar', I.mini], ['pens', 'Pens & colours', I.pen], ['board', 'Board', I.bg]];
    if (full || !$('[data-set-body]', setEl)) {
      setEl.innerHTML = '<div class="wb__set-box"><header class="wb__set-lid"><span class="wb__set-rivet"></span><span class="wb__set-rivet"></span><span class="wb__set-gear">' + I.gear + '</span><div><p>Testoo · Classroom</p><h3>Your toolbox</h3></div><button type="button" class="wb__seal" data-set-x aria-label="Close settings">' + I.close + '</button></header>' +
        '<nav class="wb__set-tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-set-tab="' + t[0] + '" aria-selected="' + (setTab === t[0]) + '">' + t[2] + '<span>' + t[1] + '</span></button>'; }).join('') + '</nav>' +
        '<div class="wb__set-body" data-set-body></div>' +
        '<footer class="wb__set-foot"><button type="button" class="wb__link" data-resetall>Reset everything</button><button type="button" class="wb__btn" data-set-x>Done</button></footer></div>';
    }
    $$('[data-set-tab]', setEl).forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.setTab === setTab)); });
    var bd = $('[data-set-body]', setEl), st = bd.scrollTop; bd.innerHTML = body; bd.scrollTop = st;
  }
  function changed() { saveCfg(); renderBars(); if (!mini.hidden) requestAnimationFrame(placeMini); paintSettings(); dirty(); }
  setEl.addEventListener('click', function (e) {
    if (e.target === setEl) { closeSettings(); return; }
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
    if (b.hasAttribute('data-set-x')) { closeSettings(); return; }
    if (d.setTab) { setTab = d.setTab; paintSettings(); $('[data-set-body]', setEl).scrollTop = 0; return; }
    if (d.mv) { var a = d.mv.split(':'), L = cfg[a[0]], k = +a[1], n = k + (+a[2]); if (n < 0 || n >= L.length) return; var t = L[k]; L[k] = L[n]; L[n] = t; changed(); return; }
    if (d.rm) { var r = d.rm.split(':'); cfg[r[0]].splice(+r[1], 1); changed(); return; }
    if (d.add) { var q = d.add.split(':'); cfg[q[0]].push(q[1]); changed(); var lst = $('.wb__set-list', setEl); if (lst) lst.lastElementChild && lst.lastElementChild.scrollIntoView({ block: 'nearest' }); return; }
    if (d.reset) { cfg[d.reset] = (d.reset === 'big' ? DEF_BIG : DEF_MINI).slice(); changed(); return; }
    if (d.mcol != null) { var i = +d.mcol, at = cfg.miniCols.indexOf(i); if (at >= 0) cfg.miniCols.splice(at, 1); else { cfg.miniCols.push(i); cfg.miniCols.sort(function (x, y) { return x - y; }); } changed(); return; }
    if (d.cfgv) { var v = d.cfgv.split(':'); cfg[v[0]] = isNaN(+v[1]) ? v[1] : +v[1]; changed(); return; }
    if (d.laser) { cfg.laser = d.laser; changed(); return; }
    if (d.newbg) { cfg.newBg = d.newbg; changed(); return; }
    if (b.hasAttribute('data-resetpal')) { cfg.palette = DEF_PAL.slice(); syncPalette(); changed(); return; }
    if (b.hasAttribute('data-resetall')) { var keep = JSON.stringify(cfg); ['big', 'mini'].forEach(function (k) { cfg[k] = (k === 'big' ? DEF_BIG : DEF_MINI).slice(); }); cfg.miniCols = [0, 1, 5, 4, 2]; cfg.palette = DEF_PAL.slice(); Object.assign(cfg, { pressure: true, smooth: 1, newBg: 'grid', startClean: false, hints: true, quickToasts: true, snapEdges: true, laser: '#ff3b3b', grid: 40, confirmClear: false }); syncPalette(); changed(); toast('Everything is back to the start.', 'Undo', function () { Object.assign(cfg, JSON.parse(keep)); syncPalette(); changed(); }); }
  });
  setEl.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.cfg) { cfg[t.dataset.cfg] = t.checked; changed(); }
  });
  setEl.addEventListener('input', function (e) {
    var t = e.target; if (t.dataset.palette) { var i = +t.dataset.palette; cfg.palette[i] = t.value; syncPalette(); saveCfg(); renderBars(); t.parentNode.style.setProperty('--c', t.value); var pv = $('.wb__set-stage', setEl); if (pv) pv.innerHTML = pv.innerHTML; dirty(); }
  });
  function syncPalette() {
    var old = PALETTE.slice();
    for (var i = 0; i < 8; i++) PALETTE[i] = cfg.palette[i] || DEF_PAL[i];
    ['pen', 'shape', 'text'].forEach(function (k) { var at = old.indexOf(style[k].c); if (at > 0) style[k].c = PALETTE[at]; });
    PALETTE.forEach(function (c, i) { if (i && !NAMES[c]) NAMES[c] = NAMES[DEF_PAL[i]] || 'Colour'; if (i && !HLMAP[c]) HLMAP[c] = HLMAP[DEF_PAL[i]]; });
  }

  /* ---------------- toast ---------------- */
  var toastT = 0;
  var toastFn = null;
  function toast(t, act, fn) {
    var n = $('[data-toast]', root); toastFn = fn || null; hudEl.classList.remove('is-on'); clearTimeout(hudT);
    n.innerHTML = '<span>' + I.leaf + esc(t) + (act ? '<button type="button" data-toast-act>' + esc(act) + '</button>' : '') + '</span>'; n.hidden = false;
    n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(function () { n.hidden = true; toastFn = null; }, cfg.quickToasts ? (act ? 1400 : 1000) : (act ? 3500 : 2500));
  }
  $('[data-toast]', root).addEventListener('click', function (e) { if (e.target.closest('[data-toast-act]') && toastFn) { var f = toastFn; toastFn = null; $('[data-toast]', root).hidden = true; f(); } });
  var clearArm = false;
  function clearPage() {
    commitEditor();
    if (!page().items.length) { toast('This page is already empty.'); return; }
    if (cfg.confirmClear && !clearArm) { clearArm = true; setTimeout(function () { clearArm = false; }, 2000); toast('Press clear again to wipe this page.'); return; }
    clearArm = false;
    var before = snap(); page().items = []; sel = []; commit(before);
    toast('Page cleared.', 'Undo', undo);
  }
  function clearBoard() {
    commitEditor();
    if (!B.pages.some(function (pg) { return pg.items.length; })) { toast('The board is already empty.'); return; }
    var keep = JSON.stringify(B, function (k, v) { return k.charAt(0) === '_' ? undefined : v; });
    B.pages = [{ id: uid(), bg: page().bg, items: [] }]; B.cur = 0; sel = []; undoStack.length = 0; redoStack.length = 0; cam.x = 0; cam.y = 0; cam.z = 1;
    save(); syncBg(); renderPages(); syncUndo(); dirty();
    toast('Every page cleared.', 'Undo', function () { var o = JSON.parse(keep); B.pages = o.pages; B.cur = clamp(o.cur || 0, 0, o.pages.length - 1); save(); syncBg(); renderPages(); dirty(); });
  }

  /* ---------------- keyboard ---------------- */
  var KEYS = { v: 'select', h: 'hand', p: 'pen', i: 'hl', e: 'eraser', s: 'shape', t: 'text', n: 'note', l: 'laser' };
  function isTyping() {
    var a = document.activeElement; if (!a || a === document.body) return false;
    if (a.isContentEditable || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') return true;
    return a.tagName === 'INPUT' && /^(text|search|number|email|url|tel|password|)$/i.test(a.type || '');
  }
  addEventListener('blur', function () { space = false; root.classList.remove('is-panning'); pointers = {}; });
  document.addEventListener('visibilitychange', function () { space = false; pointers = {}; });
  // capture phase: while the board is open its keys win over the rest of the site
  window.addEventListener('keydown', function (e) {
    if (root.hidden) return;
    var typing = isTyping();
    if (!typing && e.key !== 'Tab') e.stopPropagation();
    if (e.repeat && /^(Key|Digit)/.test(e.code || '')) return;
    if (typing && e.key === 'Escape') return;
    if (e.key === 'Escape') { if (!setEl.hidden) { closeSettings(); return; } if (graphEdit) { closeGraph(); return; } if (!sheet.hidden) { toggleKeys(false); return; } if (!pop.hidden) { closePop(); e.preventDefault(); return; } if (editing) { commitEditor(); return; } if (presenting) { present(false); return; } if (sel.length) { sel = []; dirty(); } return; }
    if (typing || !setEl.hidden) return;
    var mod = e.ctrlKey || e.metaKey, cd = e.code || '', k = /^Key[A-Z]$/.test(cd) ? cd.slice(3).toLowerCase() : /^Digit[0-9]$/.test(cd) ? cd.slice(5) : /^Numpad[0-9]$/.test(cd) ? cd.slice(6) : e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && k === 'y') { e.preventDefault(); redo(); return; }
    if (mod && k === 'd') { e.preventDefault(); dupSel(); return; }
    if (mod && k === 'a') { e.preventDefault(); setTool('select'); sel = page().items.map(function (it) { return it.id; }); dirty(); return; }
    if (mod && (k === '=' || k === '+')) { e.preventDefault(); zoomAt(1.25, W / 2, H / 2); return; }
    if (mod && k === '-') { e.preventDefault(); zoomAt(.8, W / 2, H / 2); return; }
    if (mod && k === '0') { e.preventDefault(); fit(); return; }
    if (mod) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel.length) { e.preventDefault(); delSel(); return; }
    if (e.key === ' ' && !space) { space = true; root.classList.add('is-panning'); e.preventDefault(); return; }
    if (e.key === 'PageDown' || (presenting && e.key === 'ArrowRight')) { e.preventDefault(); goPage(B.cur + 1); if (presenting) fit(); hud('Page ' + (B.cur + 1) + ' of ' + B.pages.length); return; }
    if (e.key === 'PageUp' || (presenting && e.key === 'ArrowLeft')) { e.preventDefault(); goPage(B.cur - 1); if (presenting) fit(); hud('Page ' + (B.cur + 1) + ' of ' + B.pages.length); return; }
    if (e.key === '?' || ((cd === 'Slash' || e.key === '/' || e.key === '؟') && e.shiftKey) || e.key === '؟') { toggleKeys(); return; }
    if (sel.length && /^Arrow/.test(e.key)) { e.preventDefault(); var st = e.shiftKey ? 10 : 1, before = snap(); selItems().forEach(function (it) { moveItem(it, e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0); }); commit(before); return; }
    if (spotOn && (e.key === '[' || e.key === ']')) { spotR = clamp(spotR + (e.key === ']' ? 20 : -20), 60, 480); fxDirty(); return; }
    if (e.altKey) return;
    if (e.shiftKey && k === 'n') { $('[data-addpage]', root).click(); hud('New page'); return; }
    if (k in COLKEYS) { applyColor(PALETTE[COLKEYS[k]]); return; }
    if (/^[1-4]$/.test(k)) { applySize(+k); return; }
    if (k === 'x') { clearPage(); return; }
    if (k === 'f') { setMini(!root.classList.contains('is-mini')); return; }
    if (k === 'm') { magic = !magic; savePrefs(); hud('Shape magic ' + (magic ? 'on' : 'off')); return; }
    if (k === 's' && tool === 'shape') { shapeKind = SHAPES[(SHAPES.indexOf(shapeKind) + 1) % SHAPES.length]; savePrefs(); hud('Shapes · ' + SHAPENAMES[shapeKind]); return; }
    if (KEYS[k]) { setTool(KEYS[k]); closePop(); var st2 = KEYS[k] === 'hl' ? style.hl : /^(pen|shape|text)$/.test(KEYS[k]) ? style[KEYS[k]] : null; hud(LABELS[KEYS[k]] + (KEYS[k] === 'shape' ? ' · ' + SHAPENAMES[shapeKind] : st2 ? ' · ' + (KEYS[k] === 'hl' ? HLNAMES[st2.c] || '' : NAMES[st2.c] || '') : ''), st2 ? (st2.c === 'auto' ? ink('auto') : st2.c) : null); }
  }, true);
  var COLKEYS = { k: 0, r: 1, o: 2, y: 3, g: 4, b: 5, u: 6, w: 7 };
  window.addEventListener('keyup', function (e) { if (e.key === ' ') { space = false; root.classList.remove('is-panning'); } }, true);
  cv.addEventListener('wheel', function (e) { if (spotOn && e.altKey) { spotR = clamp(spotR - e.deltaY * .3, 60, 480); fxDirty(); } }, { passive: true });
  // keep keyboard focus inside the board
  root.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return; var f = $$('button:not([disabled]):not([hidden]),input:not([hidden]),textarea,[tabindex="0"]', root).filter(function (n) { return n.offsetParent !== null; });
    if (!f.length) return; var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  document.addEventListener('pointerdown', function (e) { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('[data-pop],[data-tool]')) closePop(); }, true);

  /* ---------------- title ---------------- */
  var titleIn = $('[data-title]', root);
  titleIn.addEventListener('input', function () { B.title = titleIn.value; save(); });
  titleIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') titleIn.blur(); });

  /* ================================================================
     Open / close from the credit plate
     ================================================================ */
  if (innerWidth < 760) { root.classList.add('pages-closed'); $('[data-pages-toggle]', root).setAttribute('aria-expanded', 'false'); }
  var opener = null, lastFocus = null;
  function show() {
    if (!root.hidden) return; lastFocus = document.activeElement;
    root.hidden = false; document.documentElement.classList.add('wb-open');
    if (window.__scenePause) try { window.__scenePause(true); } catch (e) {}
    resize(); titleIn.value = B.title || ''; syncPalette(); renderBars(); if (startMini || (cfg.startClean && !root.dataset.opened)) { startMini = false; root.classList.add('is-mini'); mini.hidden = false; paintMini(); requestAnimationFrame(placeMini); } root.dataset.opened = '1'; syncBg(); renderPages(); syncUndo(); setTool(tool === 'laser' ? 'pen' : tool);
    var c = page()._cam; if (!c && !page().items.length) { cam.x = 0; cam.y = 0; cam.z = 1; }
    var pl = opener && opener.getBoundingClientRect();
    if (pl && !calm.matches) {
      root.style.setProperty('--ox', (pl.left + pl.width / 2) + 'px'); root.style.setProperty('--oy', (pl.top + pl.height / 2) + 'px');
      root.classList.add('is-opening'); void root.offsetWidth; root.classList.add('is-open');
      setTimeout(function () { root.classList.remove('is-opening'); }, 800);
    } else root.classList.add('is-open');
    tPaint(); dirty();
    setTimeout(function () { var f = $('[data-tool="' + tool + '"]', root); f && f.focus({ preventScroll: true }); }, 80);
  }
  function hide() {
    if (root.hidden) return; commitEditor(); closePop(); if (presenting) present(false);
    page()._cam = { x: cam.x, y: cam.y, z: cam.z }; save();
    root.classList.remove('is-open'); root.classList.add('is-closing');
    setTimeout(function () { root.classList.remove('is-closing'); root.hidden = true; document.documentElement.classList.remove('wb-open'); if (window.__scenePause) try { window.__scenePause(false); } catch (e) {} if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }, calm.matches ? 0 : 380);
  }
  function wire() {
    var plate = document.querySelector('.credit__plate'); if (!plate) return false;
    if (plate.dataset.wb) return true; plate.dataset.wb = '1'; opener = plate;
    plate.setAttribute('role', 'button'); plate.setAttribute('tabindex', '0'); plate.setAttribute('aria-label', 'Open the classroom board, designed by Ali Alaa'); plate.title = 'Open the classroom board';
    plate.classList.add('credit__plate--board');
    var cue = el('span', 'credit__cue', I.pen + '<span>Board</span>'); cue.setAttribute('aria-hidden', 'true'); plate.appendChild(cue);
    plate.addEventListener('click', function (e) { e.stopPropagation(); show(); });
    plate.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    plate.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
    return true;
  }
  if (!wire()) { var tries = 0, iv = setInterval(function () { if (wire() || ++tries > 80) clearInterval(iv); }, 250); }
  window.__board = { open: show, close: hide, state: function () { return B; },
    _dbg: function () { var it = gItem(); return it && it._hx ? toScreen(it._hx[0], it._hx[1]).map(function (v, i) { return v + (i ? cv.getBoundingClientRect().top : cv.getBoundingClientRect().left); }) : null; },
    _dbgCurve: function () { var it = gItem() || page().items.filter(function (i) { return i.t === 'plane'; })[0]; if (!it) return null; var e = it.ex.filter(function (x) { return x._P && x._P.k === 'fn'; })[1]; if (!e) return null; var xv = 1.2, yv = e._P.f(xv), s2 = toScreen(PX(it, xv), PY(it, yv)), r = cv.getBoundingClientRect(); return [s2[0] + r.left, s2[1] + r.top]; } };
})();

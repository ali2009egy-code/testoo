/* Testoo · Notes — a calm, Notion-style block editor used by the Hollow.
   Blocks: text, three headings, to-do, bullets, numbers, toggles, quote, callout,
   code, divider, image, table, sub-page links and a table of contents.
   Hover a block for + and ⋮⋮, type / for blocks, @ or [[ to mention, select
   text for the style bar, Tab to nest, drag ⋮⋮ to move, Ctrl+Z to undo. */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(t, c, h) { var n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var TEXTY = { p: 1, h1: 1, h2: 1, h3: 1, todo: 1, bullet: 1, num: 1, toggle: 1, quote: 1, callout: 1, code: 1 };
  var COLORS = [['default', ''], ['gold', '#a0742f'], ['red', '#b0412f'], ['green', '#4f7a1f'], ['blue', '#2e5e8f'], ['purple', '#7b4fa0'], ['gray', '#8a7258']];
  var BGS = [['default', ''], ['gold', '#fbf0cf'], ['red', '#fbe3df'], ['green', '#e9f3d9'], ['blue', '#e3eef9'], ['purple', '#efe5f6'], ['gray', '#f0e9dc']];
  var CALLOUT_ICONS = ['💡', '📌', '⚠️', '✅', '🧪', '📘', '🌱', '⭐', '❓', '🔥'];

  /* ---------------- block catalogue ---------------- */
  var CAT = [
    ['Basic', [['p', 'Text', 'Just start writing', 'Aa'], ['h1', 'Heading 1', 'Big section title', 'H1', '#'], ['h2', 'Heading 2', 'Medium title', 'H2', '##'], ['h3', 'Heading 3', 'Small title', 'H3', '###'],
      ['todo', 'To-do list', 'Track steps with a checkbox', '☐', '[]'], ['bullet', 'Bulleted list', 'A simple list', '•', '-'], ['num', 'Numbered list', 'A list with numbers', '1.', '1.'],
      ['toggle', 'Toggle list', 'Hide things inside it', '▸', '>'], ['quote', 'Quote', 'Something worth keeping', '❝', '"'], ['callout', 'Callout', 'A soft box that stands out', '💡'], ['divider', 'Divider', 'A quiet line between parts', '—', '---']]],
    ['Study', [['code', 'Equation or code', 'Monospace, for formulas', '∑', '```'], ['table', 'Table', 'Rows and columns', '▦'], ['image', 'Image', 'Upload a picture', '▣']]],
    ['Pages', [['page', 'Sub-page', 'A new page inside this one', '📄'], ['link', 'Link to page', 'Point to another page', '↗'], ['toc', 'Table of contents', 'Jump to each heading', '☰']]],
    ['Inline', [['@today', 'Date: today', 'Insert today’s date', '📅'], ['@tomorrow', 'Date: tomorrow', 'Insert tomorrow’s date', '📅']]]
  ];
  var FLAT = []; CAT.forEach(function (g) { g[1].forEach(function (b) { FLAT.push({ t: b[0], name: b[1], sub: b[2], ico: b[3], md: b[4] || '', g: g[0] }); }); });
  function nameOf(t) { var f = FLAT.filter(function (x) { return x.t === t; })[0]; return f ? f.name : 'Text'; }

  /* ---------------- safe HTML for inline styles ---------------- */
  var OK = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', CODE: 'code', A: 'a', SPAN: 'span', FONT: 'span', BR: 'br', MARK: 'span' };
  function cleanStyle(n) {
    var out = [], s = n.style || {}, col = s.color || n.getAttribute && n.getAttribute('color'), bg = s.backgroundColor;
    if (col && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(col.trim())) out.push('color:' + col.trim());
    if (bg && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(bg.trim()) && !/rgba\(0, 0, 0, 0\)/.test(bg)) out.push('background-color:' + bg.trim());
    return out.join(';');
  }
  function sanitize(html) {
    var box = document.createElement('div'), out = document.createElement('div'); box.innerHTML = html || '';
    (function walk(node, into) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) { into.appendChild(document.createTextNode(c.data)); return; }
        if (c.nodeType !== 1) return;
        var tag = OK[c.tagName];
        if (c.tagName === 'SPAN' && c.dataset && c.dataset.ref) { var m = document.createElement('span'); m.className = 'n-m'; m.setAttribute('data-ref', c.dataset.ref); m.setAttribute('contenteditable', 'false'); m.textContent = c.textContent; into.appendChild(m); return; }
        if (c.tagName === 'DIV' || c.tagName === 'P') { if (into.childNodes.length) into.appendChild(document.createElement('br')); walk(c, into); return; }
        if (!tag) { walk(c, into); return; }
        var n = document.createElement(tag);
        if (tag === 'a') { var h = c.getAttribute('href') || ''; if (/^(https?:|mailto:)/i.test(h)) { n.setAttribute('href', h); n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); } else { walk(c, into); return; } }
        if (tag === 'span') { var st = cleanStyle(c); if (!st) { walk(c, into); return; } n.setAttribute('style', st); }
        if (tag !== 'br') walk(c, n);
        into.appendChild(n);
      });
    })(box, out);
    return out.innerHTML.replace(/\u200b/g, '').replace(/(<br>)+$/, '');
  }
  function textLen(elx) { return (elx.textContent || '').length; }
  function caretOffset(elx) { var s = getSelection(); if (!s.rangeCount) return 0; var r = s.getRangeAt(0); if (!elx.contains(r.endContainer)) return 0; var pre = r.cloneRange(); pre.selectNodeContents(elx); pre.setEnd(r.endContainer, r.endOffset); return pre.toString().length; }
  function setCaret(elx, off) {
    if (!elx) return; elx.focus(); var s = getSelection(), r = document.createRange(), left = Math.max(0, off == null ? 1e9 : off), done = false;
    (function walk(n) { if (done) return; if (n.nodeType === 3) { if (left <= n.data.length) { r.setStart(n, left); done = true; } else left -= n.data.length; return; } for (var k = 0; k < n.childNodes.length && !done; k++) { if (n.childNodes[k].getAttribute && n.childNodes[k].getAttribute('contenteditable') === 'false') { var L = n.childNodes[k].textContent.length; if (left <= L) { r.setStartAfter(n.childNodes[k]); done = true; } else left -= L; continue; } walk(n.childNodes[k]); } })(elx);
    if (!done) { r.selectNodeContents(elx); r.collapse(false); } else r.collapse(true);
    s.removeAllRanges(); s.addRange(r);
  }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent || ''; }
  window.__notesPlain = plain;

  /* ================================================================
     The editor
     ================================================================ */
  function mount(host, owner, opts) {
    opts = opts || {};
    owner.blocks = owner.blocks || [];
    owner.blocks.forEach(function (b) { if (b.html == null) b.html = esc(b.text || ''); delete b.text; b.lv = b.lv || 0; });
    if (!owner.blocks.length) owner.blocks.push({ id: uid(), t: 'p', html: '', lv: 0 });
    var B = owner.blocks, doc = el('div', 'n-doc'), undo = [], redo = [], burst = 0, selIds = [];
    host.innerHTML = ''; host.appendChild(doc);
    var menu = el('div', 'n-menu'); menu.hidden = true; document.body.appendChild(menu);
    var bar = el('div', 'n-bar'); bar.hidden = true; document.body.appendChild(bar);
    var gutter = el('div', 'n-gutter', '<button type="button" class="n-gplus" aria-label="Add a block below" title="Add a block">+</button><button type="button" class="n-ghandle" aria-label="Drag to move, click for options" title="Drag to move · click for options"><svg viewBox="0 0 10 16" fill="currentColor"><circle cx="2.5" cy="3" r="1.4"/><circle cx="7.5" cy="3" r="1.4"/><circle cx="2.5" cy="8" r="1.4"/><circle cx="7.5" cy="8" r="1.4"/><circle cx="2.5" cy="13" r="1.4"/><circle cx="7.5" cy="13" r="1.4"/></svg></button>');
    gutter.hidden = true; host.appendChild(gutter);
    var dropLine = el('div', 'n-drop'); dropLine.hidden = true; host.appendChild(dropLine);
    var hoverId = null;

    function changed(structural) {
      owner.updated = Date.now();
      if (opts.onChange) opts.onChange(structural);
    }
    function snapshot() { undo.push(JSON.stringify(B)); if (undo.length > 80) undo.shift(); redo.length = 0; }
    function restore(json) { var arr = JSON.parse(json); B.length = 0; arr.forEach(function (b) { B.push(b); }); render(); changed(true); }
    function idx(id) { for (var k = 0; k < B.length; k++) if (B[k].id === id) return k; return -1; }
    function kidsEnd(i) { var lv = B[i].lv || 0, j = i + 1; while (j < B.length && (B[j].lv || 0) > lv) j++; return j; } // block i and its nested children: [i, j)
    function hiddenBy(i) { var lv = B[i].lv || 0; for (var k = i - 1; k >= 0; k--) { var L = B[k].lv || 0; if (L < lv) { if (B[k].t === 'toggle' && !B[k].open) return true; lv = L; } if (lv === 0) break; } return false; }

    /* ---------------- render ---------------- */
    function blockHTML(b, num) {
      var lv = b.lv || 0, style = '--lv:' + lv + (b.c ? ';color:' + b.c : '') + (b.bg ? ';--bg:' + b.bg : '');
      var cls = 'n-b n-b--' + b.t + (b.checked ? ' is-checked' : '') + (b.bg ? ' has-bg' : '') + (selIds.indexOf(b.id) >= 0 ? ' is-sel' : '') + (b.t === 'toggle' && b.open ? ' is-open' : '');
      var ph = { p: opts.placeholder || 'Write, or press / for blocks', h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3', todo: 'To-do', bullet: 'List', num: 'List', toggle: 'Toggle', quote: 'Quote', callout: 'Write a note', code: 'x = (−b ± √(b² − 4ac)) / 2a' }[b.t] || '';
      var txt = TEXTY[b.t] ? '<div class="n-t" contenteditable="true" spellcheck="true" data-ph="' + ph + '">' + (b.html || '') + '</div>' : '';
      var pre = '';
      if (b.t === 'todo') pre = '<button type="button" class="n-box' + (b.checked ? ' is-on' : '') + '" data-check aria-label="Done" aria-pressed="' + !!b.checked + '"></button>';
      else if (b.t === 'bullet') pre = '<span class="n-dot">' + ['•', '◦', '▪', '•', '◦'][lv % 5] + '</span>';
      else if (b.t === 'num') pre = '<span class="n-num">' + (lv % 3 === 1 ? String.fromCharCode(96 + num) : lv % 3 === 2 ? ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'][(num - 1) % 10] : num) + '.</span>';
      else if (b.t === 'toggle') pre = '<button type="button" class="n-tog" data-tog aria-label="' + (b.open ? 'Close' : 'Open') + '" aria-expanded="' + !!b.open + '"><svg viewBox="0 0 12 12"><path d="M4 2.5l4 3.5-4 3.5" fill="currentColor"/></svg></button>';
      else if (b.t === 'callout') pre = '<button type="button" class="n-cico" data-cico aria-label="Change icon">' + (b.icon || '💡') + '</button>';
      var inner = pre + txt;
      if (b.t === 'divider') inner = '<hr>';
      if (b.t === 'image') inner = b.src ? '<figure><img ' + (window.__Assets ? window.__Assets.imgAttrs(b.src) : 'src="' + b.src + '"') + ' alt=""><figcaption class="n-t" contenteditable="true" data-ph="Add a caption">' + (b.html || '') + '</figcaption></figure>' : '<button type="button" class="n-upload" data-upload>▣ Choose an image</button>';
      if (b.t === 'table') { var rows = b.rows || [['', ''], ['', '']]; inner = '<div class="n-tablewrap"><table><tbody>' + rows.map(function (r, ri) { return '<tr>' + r.map(function (c, ci) { return '<td><div class="n-cell" contenteditable="true" data-r="' + ri + '" data-c="' + ci + '">' + (c || '') + '</div></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table><button type="button" class="n-tadd n-tadd--row" data-trow aria-label="Add a row">+</button><button type="button" class="n-tadd n-tadd--col" data-tcol aria-label="Add a column">+</button></div>'; }
      if (b.t === 'page' || b.t === 'link') { var p = opts.page ? opts.page(b.ref) : null; inner = '<button type="button" class="n-pagelink" data-goto="' + (b.ref || '') + '"><span>' + (p ? p.icon || '📄' : '📄') + '</span><b>' + esc(p ? p.title || 'Untitled' : 'Missing page') + '</b>' + (b.t === 'link' ? '<em>↗</em>' : '') + '</button>'; }
      if (b.t === 'toc') { inner = '<nav class="n-toc">' + (B.filter(function (x) { return /^h[123]$/.test(x.t) && plain(x.html).trim(); }).map(function (h) { return '<button type="button" data-jump="' + h.id + '" class="n-toc--' + h.t + '">' + esc(plain(h.html)) + '</button>'; }).join('') || '<small>Add headings and they appear here.</small>') + '</nav>'; }
      return '<div class="' + cls + '" data-id="' + b.id + '" style="' + style + '">' + inner + '</div>';
    }
    function render(focusId, off) {
      var counters = [], html = '';
      B.forEach(function (b, i) {
        var lv = b.lv || 0; counters.length = lv + 1;
        if (b.t === 'num') counters[lv] = (counters[lv] || 0) + 1; else counters[lv] = 0;
        if (hiddenBy(i)) return;
        html += blockHTML(b, counters[lv]);
      });
      doc.innerHTML = html;
      if (opts.onRender) opts.onRender();
      if (focusId) { var t = $('[data-id="' + focusId + '"] .n-t', doc); if (t) setCaret(t, off); else { var w = $('[data-id="' + focusId + '"]', doc); w && w.focus && w.focus(); } }
    }
    render();

    function blockOf(node) { var w = node && node.closest && node.closest('[data-id]'); if (!w || !doc.contains(w)) return null; var i = idx(w.dataset.id); return i < 0 ? null : { b: B[i], i: i, w: w, t: $('.n-t', w) }; }
    function readText(x) { if (x && x.t) x.b.html = sanitize(x.t.innerHTML); }

    /* ---------------- typing ---------------- */
    var slashFrom = -1, mentionFrom = -1;
    doc.addEventListener('input', function (e) {
      var cell = e.target.closest('.n-cell');
      if (cell) { var xc = blockOf(cell); xc.b.rows[+cell.dataset.r][+cell.dataset.c] = sanitize(cell.innerHTML); changed(); return; }
      var x = blockOf(e.target); if (!x || !x.t) return;
      if (Date.now() - burst > 900) snapshot(); burst = Date.now();
      var txt = x.t.textContent;
      // block markdown at the start of a text line
      if (x.b.t !== 'code' && x.b.t !== 'callout') {
        var m = /^(###|##|#|\[\]|\[ \]|-|\*|\+|1\.|a\.|>|"|```|---)\s?/.exec(txt), map = { '#': 'h1', '##': 'h2', '###': 'h3', '[]': 'todo', '[ ]': 'todo', '-': 'bullet', '*': 'bullet', '+': 'bullet', '1.': 'num', 'a.': 'num', '>': 'toggle', '"': 'quote', '```': 'code', '---': 'divider' };
        if (m && (m[0].length > m[1].length || m[1] === '[]' || m[1] === '---' || m[1] === '```') && txt === m[0]) {
          x.b.t = map[m[1]]; x.b.html = ''; if (x.b.t === 'toggle') x.b.open = true;
          if (x.b.t === 'divider') { var nb = { id: uid(), t: 'p', html: '', lv: x.b.lv }; B.splice(x.i + 1, 0, nb); render(nb.id, 0); } else render(x.b.id, 0);
          changed(true); return;
        }
      }
      inlineMarkdown(x.t);
      readText(x);
      // slash and mention menus
      var off = caretOffset(x.t), before = txt.slice(0, off);
      if (e.data === '/' ) { slashFrom = off - 1; openMenu('slash', x, ''); }
      else if (e.data === '@' || /\[\[$/.test(before)) { mentionFrom = off - (e.data === '@' ? 1 : 2); openMenu('mention', x, ''); }
      else if (menuKind === 'slash' && slashFrom >= 0) { var q = before.slice(slashFrom + 1); if (off <= slashFrom || /\s{2}|\n/.test(q) || q.length > 24) closeMenu(); else filterMenu(q); }
      else if (menuKind === 'mention' && mentionFrom >= 0) { var q2 = before.slice(mentionFrom).replace(/^@|^\[\[/, ''); if (off <= mentionFrom || q2.length > 30) closeMenu(); else filterMenu(q2); }
      changed();
    });
    function inlineMarkdown(t) {
      var s = getSelection(); if (!s.rangeCount) return; var node = s.anchorNode, off = s.anchorOffset; if (!node || node.nodeType !== 3 || !t.contains(node)) return;
      var before = node.data.slice(0, off), m, tag;
      if ((m = /\*\*([^*]+)\*\*$/.exec(before))) tag = 'b'; else if ((m = /(?:^|[^*])\*([^*\s][^*]*)\*$/.exec(before))) { tag = 'i'; m = [m[0].replace(/^[^*]/, ''), m[1]]; }
      else if ((m = /`([^`]+)`$/.exec(before))) tag = 'code'; else if ((m = /~~([^~]+)~~$/.exec(before)) || (m = /~([^~]+)~$/.exec(before))) tag = 's';
      if (!tag) return;
      var r = document.createRange(); r.setStart(node, off - m[0].length); r.setEnd(node, off); r.deleteContents();
      var n = document.createElement(tag); n.textContent = m[1]; r.insertNode(n);
      var after = document.createTextNode('​'); n.parentNode.insertBefore(after, n.nextSibling);
      var r2 = document.createRange(); r2.setStart(after, 1); r2.collapse(true); s.removeAllRanges(); s.addRange(r2);
    }
    doc.addEventListener('keydown', function (e) {
      if (e.target.closest('.n-cell')) { if (e.key === 'Tab') { e.preventDefault(); var cs = $$('.n-cell', e.target.closest('table')), ci = cs.indexOf(e.target), nx = cs[ci + (e.shiftKey ? -1 : 1)]; if (nx) setCaret(nx); } return; }
      var x = blockOf(e.target); if (!x) return;
      if (!menu.hidden && menuKind) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); moveMenu(e.key === 'ArrowDown' ? 1 : -1); return; }
        if (e.key === 'Enter' || e.key === 'Tab') { if (menuItems.length) { e.preventDefault(); pickMenu(); return; } }
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); return; }
      }
      var mod = e.ctrlKey || e.metaKey, code = e.code || '';
      if (mod && !e.shiftKey && code === 'KeyZ') { e.preventDefault(); doUndo(); return; }
      if (mod && (code === 'KeyY' || (e.shiftKey && code === 'KeyZ'))) { e.preventDefault(); doRedo(); return; }
      if (mod && code === 'KeyD') { e.preventDefault(); duplicate(x.i); return; }
      if (mod && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); move(x.i, e.key === 'ArrowUp' ? -1 : 1); return; }
      if (mod && e.key === 'Enter') { e.preventDefault(); if (x.b.t === 'todo') { snapshot(); x.b.checked = !x.b.checked; render(x.b.id, caretOffset(x.t)); changed(true); } else if (x.b.t === 'toggle') { x.b.open = !x.b.open; render(x.b.id, caretOffset(x.t)); changed(true); } return; }
      if (mod && /^(KeyB|KeyI|KeyU)$/.test(code)) { e.preventDefault(); document.execCommand({ KeyB: 'bold', KeyI: 'italic', KeyU: 'underline' }[code]); readText(x); changed(); return; }
      if (mod && e.shiftKey && code === 'KeyS') { e.preventDefault(); document.execCommand('strikeThrough'); readText(x); changed(); return; }
      if (mod && code === 'KeyE') { e.preventDefault(); wrapCode(); readText(x); changed(); return; }
      if (e.key === 'Escape' && x.t) { e.preventDefault(); e.stopPropagation(); x.t.blur(); selectBlocks([x.b.id]); return; }
      if (!x.t) return;
      var off = caretOffset(x.t), len = textLen(x.t);
      if (e.key === 'Tab') { e.preventDefault(); snapshot(); var end = kidsEnd(x.i), d = e.shiftKey ? -1 : 1, maxLv = x.i ? (B[x.i - 1].lv || 0) + 1 : 0; var nl = Math.max(0, Math.min(Math.min(4, maxLv), (x.b.lv || 0) + d)), diff = nl - (x.b.lv || 0); for (var k = x.i; k < end; k++) B[k].lv = Math.max(0, (B[k].lv || 0) + diff); render(x.b.id, off); changed(true); return; }
      if (e.key === 'Enter' && e.shiftKey && x.b.t !== 'code') { e.preventDefault(); document.execCommand('insertLineBreak'); readText(x); changed(); return; }
      if (e.key === 'Enter' && x.b.t === 'code' && !mod) { if (!e.shiftKey) { e.preventDefault(); document.execCommand('insertLineBreak'); readText(x); changed(); } return; }
      if (e.key === 'Enter') {
        e.preventDefault(); snapshot(); readText(x);
        var list = /^(todo|bullet|num|toggle)$/.test(x.b.t);
        if (list && !len) { if (x.b.lv) { x.b.lv--; } else x.b.t = 'p'; render(x.b.id, 0); changed(true); return; }
        // split the rich text at the caret
        var s = getSelection(), r = s.getRangeAt(0).cloneRange(); r.deleteContents(); var tail = document.createRange(); tail.setStart(r.endContainer, r.endOffset); tail.setEnd(x.t, x.t.childNodes.length);
        var frag = tail.extractContents(), tmp = document.createElement('div'); tmp.appendChild(frag);
        x.b.html = sanitize(x.t.innerHTML);
        var nt = list ? x.b.t : 'p', nlv = x.b.lv || 0; if (x.b.t === 'toggle' && x.b.open) { nt = 'p'; nlv++; }
        if (/^h[123]$/.test(x.b.t) && off === 0 && len) { // Enter at the start of a heading pushes it down
          var up = { id: uid(), t: 'p', html: '', lv: nlv }; x.b.html = sanitize(tmp.innerHTML) || x.b.html; B.splice(x.i, 0, up); render(x.b.id, 0); changed(true); return;
        }
        var nb = { id: uid(), t: nt, html: sanitize(tmp.innerHTML), lv: nlv }; if (nt === 'toggle') nb.open = false;
        B.splice(x.b.t === 'toggle' && !x.b.open ? kidsEnd(x.i) : x.i + 1, 0, nb); render(nb.id, 0); changed(true); return;
      }
      if (e.key === 'Backspace' && off === 0 && !getSelection().toString()) {
        e.preventDefault(); snapshot(); readText(x);
        if (x.b.t !== 'p' && x.b.t !== 'code') { x.b.t = 'p'; render(x.b.id, 0); changed(true); return; }
        if (x.b.lv) { x.b.lv--; render(x.b.id, 0); changed(true); return; }
        var pi = x.i - 1; while (pi >= 0 && hiddenBy(pi)) pi--;
        if (pi < 0) { undo.pop(); return; }
        var prev = B[pi];
        if (!TEXTY[prev.t]) { B.splice(pi, 1); render(x.b.id, 0); changed(true); return; }
        var pl = plain(prev.html).length; prev.html = sanitize((prev.html || '') + (x.b.html || '')); B.splice(x.i, 1); render(prev.id, pl); changed(true); return;
      }
      if (e.key === 'Delete' && off === len && x.i < B.length - 1 && TEXTY[B[x.i + 1].t]) { e.preventDefault(); snapshot(); readText(x); x.b.html = sanitize(x.b.html + B[x.i + 1].html); B.splice(x.i + 1, 1); render(x.b.id, off); changed(true); return; }
      if (e.key === 'ArrowUp' && caretAtTop(x.t)) { var ts = $$('.n-t', doc), k2 = ts.indexOf(x.t); if (k2 > 0) { e.preventDefault(); setCaret(ts[k2 - 1], Math.min(off, textLen(ts[k2 - 1]))); } }
      if (e.key === 'ArrowDown' && caretAtBottom(x.t)) { var ts2 = $$('.n-t', doc), k3 = ts2.indexOf(x.t); if (k3 >= 0 && k3 < ts2.length - 1) { e.preventDefault(); setCaret(ts2[k3 + 1], Math.min(off, textLen(ts2[k3 + 1]))); } }
    });
    function caretRect() { var s = getSelection(); if (!s.rangeCount) return null; var r = s.getRangeAt(0).cloneRange(); r.collapse(true); var rc = r.getClientRects()[0]; if (!rc) { var sp = document.createElement('span'); sp.textContent = '​'; r.insertNode(sp); rc = sp.getBoundingClientRect(); sp.remove(); } return rc; }
    function caretAtTop(t) { var c = caretRect(), b = t.getBoundingClientRect(); return !c || c.top - b.top < 14; }
    function caretAtBottom(t) { var c = caretRect(), b = t.getBoundingClientRect(); return !c || b.bottom - c.bottom < 14; }
    function wrapCode() { var s = getSelection(); if (!s.rangeCount || s.isCollapsed) return; var r = s.getRangeAt(0), n = document.createElement('code'); try { n.appendChild(r.extractContents()); r.insertNode(n); } catch (e) {} }
    doc.addEventListener('paste', function (e) {
      if (e.target.closest('.n-cell')) { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); return; }
      var x = blockOf(e.target); if (!x || !x.t) return; e.preventDefault();
      var cd = e.clipboardData || window.clipboardData, files = cd.files || [];
      if (files.length && /^image\//.test(files[0].type)) { imageFile(files[0], function (src) { snapshot(); var nb = { id: uid(), t: 'image', src: src, html: '', lv: x.b.lv }; B.splice(x.i + 1, 0, nb); render(); changed(true); }); return; }
      var text = cd.getData('text/plain') || '', lines = text.replace(/\r/g, '').split('\n');
      if (lines.length === 1) { document.execCommand('insertText', false, text); readText(x); changed(); return; }
      snapshot(); document.execCommand('insertText', false, lines[0]); readText(x); var at = x.i, last = x.b.id;
      lines.slice(1).forEach(function (l) { var m = /^\s*([-*•]|\d+[.)]|\[[ x]?\])\s+/.exec(l), t = m ? (/\[/.test(m[1]) ? 'todo' : /\d/.test(m[1]) ? 'num' : 'bullet') : (/^(todo|bullet|num)$/.test(x.b.t) ? x.b.t : 'p'); var nb = { id: uid(), t: t, html: esc(m ? l.slice(m[0].length) : l), lv: x.b.lv }; B.splice(++at, 0, nb); last = nb.id; });
      render(last); changed(true);
    });

    /* ---------------- clicks ---------------- */
    doc.addEventListener('click', function (e) {
      var b = e.target.closest('button'), x = blockOf(e.target); if (!x) return;
      if (b && b.hasAttribute('data-check')) { snapshot(); x.b.checked = !x.b.checked; b.classList.toggle('is-on', x.b.checked); x.w.classList.toggle('is-checked', x.b.checked); changed(true); if (x.b.checked) sparkle(b); return; }
      if (b && b.hasAttribute('data-tog')) { x.b.open = !x.b.open; render(); changed(true); if (x.b.open && kidsEnd(x.i) === x.i + 1) { var nb = { id: uid(), t: 'p', html: '', lv: (x.b.lv || 0) + 1 }; B.splice(x.i + 1, 0, nb); render(nb.id); } return; }
      if (b && b.hasAttribute('data-cico')) { snapshot(); var k = CALLOUT_ICONS.indexOf(x.b.icon || '💡'); x.b.icon = CALLOUT_ICONS[(k + 1) % CALLOUT_ICONS.length]; b.textContent = x.b.icon; changed(true); return; }
      if (b && b.hasAttribute('data-upload')) { pickImage(function (src) { snapshot(); x.b.src = src; render(); changed(true); }); return; }
      if (b && b.hasAttribute('data-trow')) { snapshot(); var cols = x.b.rows[0].length, row = []; for (var c = 0; c < cols; c++) row.push(''); x.b.rows.push(row); render(); changed(true); return; }
      if (b && b.hasAttribute('data-tcol')) { snapshot(); x.b.rows.forEach(function (r) { r.push(''); }); render(); changed(true); return; }
      if (b && b.dataset.goto) { if (opts.openPage) opts.openPage(b.dataset.goto); return; }
      if (b && b.dataset.jump) { var h = $('[data-id="' + b.dataset.jump + '"]', doc); if (h) { h.scrollIntoView({ behavior: 'smooth', block: 'center' }); h.classList.add('is-flash'); setTimeout(function () { h.classList.remove('is-flash'); }, 1200); } return; }
      var m = e.target.closest('.n-m'); if (m && opts.openRef) { opts.openRef(m.dataset.ref); return; }
      if (selIds.length && !e.shiftKey) clearSel();
    });
    // a click on the empty space under the last block continues writing there
    host.addEventListener('mousedown', function (e) {
      if (e.target !== host && e.target !== doc) return;
      var last = B[B.length - 1]; e.preventDefault();
      if (last && TEXTY[last.t] && !plain(last.html) && last.t === 'p') { setCaret($('[data-id="' + last.id + '"] .n-t', doc), 0); return; }
      snapshot(); var nb = { id: uid(), t: 'p', html: '', lv: 0 }; B.push(nb); render(nb.id); changed(true);
    });

    /* ---------------- gutter: + and ⋮⋮ ---------------- */
    /* the + and ⋮⋮ wait for you: they linger after you leave, and don't jump to another line while you head toward them */
    var hideT = 0, moveT = 0;
    function keepGutter() { clearTimeout(hideT); }
    function hideGutterSoon() { clearTimeout(hideT); hideT = setTimeout(function () { if (!drag && !gutter.matches(':hover')) gutter.hidden = true; }, 900); }
    doc.addEventListener('mousemove', function (e) {
      if (drag) return; keepGutter(); var w = e.target.closest('[data-id]'); if (!w || !doc.contains(w)) return;
      if (hoverId === w.dataset.id && !gutter.hidden) { clearTimeout(moveT); return; }
      var near = !gutter.hidden && e.clientX < w.getBoundingClientRect().left + 48;
      clearTimeout(moveT);
      if (near) { moveT = setTimeout(function () { if (!gutter.matches(':hover')) { hoverId = w.dataset.id; placeGutter(w); } }, 450); return; }
      hoverId = w.dataset.id; placeGutter(w);
    });
    host.addEventListener('mouseleave', hideGutterSoon);
    host.addEventListener('mouseenter', keepGutter);
    gutter.addEventListener('mouseenter', function () { keepGutter(); clearTimeout(moveT); });
    gutter.addEventListener('mouseleave', hideGutterSoon);
    function placeGutter(w) {
      var hb = host.getBoundingClientRect(), r = w.getBoundingClientRect(), line = $('.n-t', w), lh = line ? Math.min(r.height, parseFloat(getComputedStyle(line).lineHeight) || 26) : Math.min(r.height, 28);
      gutter.hidden = false; gutter.style.top = (r.top - hb.top + host.scrollTop + (lh - 24) / 2) + 'px'; gutter.style.left = (r.left - hb.left - 52) + 'px';
    }
    gutter.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !hoverId) return; var i = idx(hoverId); if (i < 0) return;
      if (b.classList.contains('n-gplus')) { snapshot(); var nb = { id: uid(), t: 'p', html: '', lv: B[i].lv || 0 }; B.splice(kidsEnd(i), 0, nb); render(nb.id); changed(true); var t = $('[data-id="' + nb.id + '"] .n-t', doc); document.execCommand('insertText', false, '/'); slashFrom = 0; openMenu('slash', blockOf(t), ''); return; }
      if (b.classList.contains('n-ghandle') && !dragMoved) blockMenu(B[i], b);
    });
    /* drag to move */
    var drag = null, dragMoved = false;
    gutter.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.n-ghandle') || !hoverId) return; dragMoved = false;
      drag = { id: hoverId, sy: e.clientY, sx: e.clientX };
      e.target.closest('.n-ghandle').setPointerCapture(e.pointerId);
    });
    gutter.addEventListener('pointermove', function (e) {
      if (!drag) return; if (!dragMoved && Math.abs(e.clientY - drag.sy) < 5) return;
      if (!dragMoved) { dragMoved = true; var w = $('[data-id="' + drag.id + '"]', doc); if (w) w.classList.add('is-dragging'); document.body.classList.add('n-dragging'); }
      var ws = $$('.n-b', doc), hb = host.getBoundingClientRect(), best = null;
      ws.forEach(function (w) { var r = w.getBoundingClientRect(), mid = r.top + r.height / 2; if (e.clientY < mid && !best) best = { w: w, before: true, y: r.top }; });
      if (!best && ws.length) { var lw = ws[ws.length - 1], r2 = lw.getBoundingClientRect(); best = { w: lw, before: false, y: r2.bottom }; }
      drag.to = best; if (best) { dropLine.hidden = false; dropLine.style.top = (best.y - hb.top + host.scrollTop - 2) + 'px'; dropLine.style.left = (best.w.getBoundingClientRect().left - hb.left) + 'px'; dropLine.style.width = best.w.getBoundingClientRect().width + 'px'; }
    });
    gutter.addEventListener('pointerup', function () {
      if (!drag) return; var d = drag; drag = null; dropLine.hidden = true; document.body.classList.remove('n-dragging');
      if (!dragMoved || !d.to) { $$('.is-dragging', doc).forEach(function (w) { w.classList.remove('is-dragging'); }); return; }
      var from = idx(d.id), end = kidsEnd(from), chunk = B.slice(from, end), target = d.to.w.dataset.id;
      if (chunk.some(function (b) { return b.id === target; })) { render(); return; }
      snapshot(); B.splice(from, end - from); var ti = idx(target); if (!d.to.before) ti = kidsEnd(ti);
      var baseLv = chunk[0].lv || 0, newLv = ti < B.length ? (d.to.before ? (B[ti] ? B[ti].lv || 0 : 0) : (B[ti - 1] ? B[ti - 1].lv || 0 : 0)) : 0;
      chunk.forEach(function (b) { b.lv = Math.max(0, (b.lv || 0) - baseLv + newLv); });
      Array.prototype.splice.apply(B, [ti, 0].concat(chunk)); render(); changed(true); setTimeout(function () { dragMoved = false; }, 0);
      var w = $('[data-id="' + chunk[0].id + '"]', doc); if (w) { w.classList.add('is-flash'); setTimeout(function () { w.classList.remove('is-flash'); }, 900); }
    });

    /* ---------------- block selection (Esc) ---------------- */
    function selectBlocks(ids) { selIds = ids; $$('.n-b', doc).forEach(function (w) { w.classList.toggle('is-sel', ids.indexOf(w.dataset.id) >= 0); }); }
    function clearSel() { selectBlocks([]); }
    document.addEventListener('keydown', function (e) {
      if (!selIds.length || !document.contains(doc) || e.target.closest && e.target.closest('input,textarea,[contenteditable=true]')) return;
      var i = idx(selIds[0]); if (i < 0) return;
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); snapshot(); var end = kidsEnd(i); B.splice(i, end - i); if (!B.length) B.push({ id: uid(), t: 'p', html: '', lv: 0 }); selIds = []; render(B[Math.max(0, i - 1)].id); changed(true); }
      else if (e.key === 'Enter') { e.preventDefault(); var id = selIds[0]; clearSel(); render(id); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); if (e.shiftKey || e.ctrlKey || e.metaKey) { move(i, e.key === 'ArrowUp' ? -1 : 1); selectBlocks([B[idx(selIds[0])].id]); } else { var n = B[Math.max(0, Math.min(B.length - 1, i + (e.key === 'ArrowUp' ? -1 : 1)))]; selectBlocks([n.id]); var w = $('[data-id="' + n.id + '"]', doc); w && w.scrollIntoView({ block: 'nearest' }); } }
      else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD') { e.preventDefault(); duplicate(i); }
      else if (e.key === 'Escape') clearSel();
    });

    /* ---------------- operations ---------------- */
    function duplicate(i) { snapshot(); var end = kidsEnd(i), copy = JSON.parse(JSON.stringify(B.slice(i, end))); copy.forEach(function (b) { b.id = uid(); }); Array.prototype.splice.apply(B, [end, 0].concat(copy)); render(copy[0].id); changed(true); }
    function move(i, d) {
      var end = kidsEnd(i), chunk = B.slice(i, end); snapshot();
      if (d < 0) { var p = i - 1; if (p < 0) return; var lv = B[i].lv || 0; while (p > 0 && (B[p].lv || 0) > lv) p--; B.splice(i, chunk.length); Array.prototype.splice.apply(B, [p, 0].concat(chunk)); }
      else { if (end >= B.length) return; var nEnd = kidsEnd(end); B.splice(i, chunk.length); var at = nEnd - chunk.length; Array.prototype.splice.apply(B, [at, 0].concat(chunk)); }
      render(chunk[0].id); changed(true);
    }
    function remove(i) { snapshot(); var end = kidsEnd(i); B.splice(i, end - i); if (!B.length) B.push({ id: uid(), t: 'p', html: '', lv: 0 }); render(); changed(true); }
    function turnInto(b, t) {
      snapshot();
      if (t === 'divider') { b.t = 'divider'; b.html = ''; }
      else if (t === 'table') { b.t = 'table'; b.rows = b.rows || [[b.html || '', ''], ['', '']]; }
      else if (t === 'image') { b.t = 'image'; }
      else { if (!TEXTY[b.t]) b.html = ''; b.t = t; }
      render(b.id); changed(true);
    }
    function doUndo() { if (!undo.length) return; redo.push(JSON.stringify(B)); restore(undo.pop()); }
    function doRedo() { if (!redo.length) return; undo.push(JSON.stringify(B)); restore(redo.pop()); }

    /* ---------------- ⋮⋮ menu ---------------- */
    function blockMenu(b, anchor) {
      closeMenu(); menuKind = 'block'; var i = idx(b.id);
      menu.innerHTML = '<p>' + nameOf(b.t) + '</p>' +
        '<button type="button" data-bm="dup"><span>⧉</span>Duplicate<kbd>Ctrl D</kbd></button><button type="button" data-bm="up"><span>↑</span>Move up</button><button type="button" data-bm="down"><span>↓</span>Move down</button>' +
        '<details><summary><span>↻</span>Turn into</summary><div class="n-sub">' + FLAT.filter(function (f) { return f.g !== 'Inline' && f.g !== 'Pages'; }).map(function (f) { return '<button type="button" data-into="' + f.t + '"' + (f.t === b.t ? ' aria-current="true"' : '') + '><span class="n-ico">' + f.ico + '</span>' + f.name + '</button>'; }).join('') + '</div></details>' +
        '<details><summary><span>◐</span>Colour</summary><div class="n-sub n-sub--cols"><small>Text</small>' + COLORS.map(function (c) { return '<button type="button" data-tc="' + c[1] + '" title="' + c[0] + '"><i style="color:' + (c[1] || '#3a2817') + '">A</i></button>'; }).join('') + '<small>Background</small>' + BGS.map(function (c) { return '<button type="button" data-bgc="' + c[1] + '" title="' + c[0] + '"><i style="background:' + (c[1] || '#fffdf8') + '"></i></button>'; }).join('') + '</div></details>' +
        '<button type="button" data-bm="del" class="is-danger"><span>✕</span>Delete<kbd>Del</kbd></button>';
      placeMenu(anchor.getBoundingClientRect());
      menu.onclick = function (e) {
        var x = e.target.closest('button'); if (!x) return;
        if (x.dataset.bm === 'dup') duplicate(i); if (x.dataset.bm === 'up') move(i, -1); if (x.dataset.bm === 'down') move(i, 1); if (x.dataset.bm === 'del') remove(i);
        if (x.dataset.into) turnInto(b, x.dataset.into);
        if (x.dataset.tc != null) { snapshot(); b.c = x.dataset.tc || null; render(); changed(true); }
        if (x.dataset.bgc != null) { snapshot(); b.bg = x.dataset.bgc || null; render(); changed(true); }
        if (x.dataset.bm || x.dataset.into || x.dataset.tc != null || x.dataset.bgc != null) closeMenu();
      };
    }

    /* ---------------- slash and mention menu ---------------- */
    var menuKind = null, menuFor = null, menuItems = [], menuIdx = 0;
    function openMenu(kind, x, q) { menuKind = kind; menuFor = x; filterMenu(q); var rc = caretRect(); placeMenu(rc || x.t.getBoundingClientRect()); }
    function filterMenu(q) {
      q = (q || '').toLowerCase().trim();
      if (menuKind === 'slash') menuItems = FLAT.filter(function (f) { return !q || f.name.toLowerCase().indexOf(q) >= 0 || f.t.indexOf(q) === 0 || (f.md && f.md === q); });
      else {
        var items = [{ k: 'date', v: 0, name: 'Today', sub: dstr(0), ico: '📅' }, { k: 'date', v: 1, name: 'Tomorrow', sub: dstr(1), ico: '📅' }];
        (opts.pages ? opts.pages() : []).forEach(function (p) { items.push({ k: 'page', v: p.id, name: p.title || 'Untitled', sub: 'Page', ico: p.icon || '📄' }); });
        (opts.tasks ? opts.tasks() : []).forEach(function (t) { items.push({ k: 'task', v: t.id, name: t.title, sub: 'Task', ico: '☑' }); });
        menuItems = items.filter(function (it) { return !q || it.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 12);
      }
      menuIdx = 0; paintMenu(q);
      if (!menuItems.length && q.length > 3) closeMenu();
    }
    function paintMenu(q) {
      if (!menuKind) return; menu.hidden = false; menu.onclick = null;
      if (menuKind === 'slash') {
        var g = ''; menu.innerHTML = menuItems.length ? menuItems.map(function (f, k) { var head = f.g !== g ? '<p>' + f.g + '</p>' : ''; g = f.g; return head + '<button type="button" role="option" data-mi="' + k + '" aria-selected="' + (k === menuIdx) + '"><span class="n-ico">' + f.ico + '</span><span class="n-mt"><b>' + f.name + '</b><small>' + f.sub + '</small></span>' + (f.md ? '<kbd>' + esc(f.md) + '</kbd>' : '') + '</button>'; }).join('') : '<p>No block called “' + esc(q) + '”</p>';
      } else menu.innerHTML = '<p>Mention</p>' + (menuItems.length ? menuItems.map(function (it, k) { return '<button type="button" role="option" data-mi="' + k + '" aria-selected="' + (k === menuIdx) + '"><span class="n-ico">' + esc(it.ico) + '</span><span class="n-mt"><b>' + esc(it.name) + '</b><small>' + esc(it.sub) + '</small></span></button>'; }).join('') : '<p>Nothing found</p>');
      var cur = $('[aria-selected="true"]', menu); if (cur) cur.scrollIntoView({ block: 'nearest' });
    }
    function moveMenu(d) { if (!menuItems.length) return; menuIdx = (menuIdx + d + menuItems.length) % menuItems.length; paintMenu(); }
    function placeMenu(rc) { menu.hidden = false; var mh = Math.min(menu.scrollHeight, 360), top = rc.bottom + 8; if (top + mh > innerHeight - 10) top = Math.max(10, rc.top - mh - 8); menu.style.top = top + 'px'; menu.style.left = Math.max(10, Math.min(rc.left, innerWidth - 300)) + 'px'; }
    function closeMenu() { menu.hidden = true; menuKind = null; menuFor = null; slashFrom = -1; mentionFrom = -1; menu.onclick = null; }
    menu.addEventListener('mousedown', function (e) { var b = e.target.closest('[data-mi]'); if (b && menuKind !== 'block') { e.preventDefault(); menuIdx = +b.dataset.mi; pickMenu(); } else if (menuKind === 'block' && !e.target.closest('summary')) e.preventDefault(); });
    function dstr(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' }); }
    function eraseTrigger(x, from) { var t = x.t, off = caretOffset(t); setCaret(t, from); var s = getSelection(), r = s.getRangeAt(0); var r2 = document.createRange(); r2.setStart(r.startContainer, r.startOffset); setCaret(t, off); var r3 = getSelection().getRangeAt(0); r2.setEnd(r3.endContainer, r3.endOffset); r2.deleteContents(); s.removeAllRanges(); s.addRange(r2); }
    function pickMenu() {
      var x = menuFor, item = menuItems[menuIdx]; if (!x || !item) { closeMenu(); return; }
      x = blockOf(x.t) || x;
      if (menuKind === 'slash') {
        var from = slashFrom; closeMenu(); snapshot(); eraseTrigger(x, from); readText(x);
        var t = item.t;
        if (t === '@today' || t === '@tomorrow') { insertChip('date:' + (t === '@today' ? 0 : 1), '📅 ' + dstr(t === '@today' ? 0 : 1)); readText(x); changed(true); return; }
        var empty = !plain(x.b.html).trim();
        if (t === 'page' || t === 'link') {
          var ref = null;
          if (t === 'page') { var np = opts.newChild ? opts.newChild() : null; if (!np) return; ref = np.id; }
          else { var ps = opts.pages ? opts.pages() : []; ref = ps.length ? ps[0].id : null; }
          var nb = { id: uid(), t: t, ref: ref, lv: x.b.lv || 0 };
          if (empty) B.splice(x.i, 1, nb); else B.splice(x.i + 1, 0, nb);
          render(); changed(true);
          if (t === 'page' && opts.openPage) opts.openPage(ref, true);
          if (t === 'link') pickLink(nb);
          return;
        }
        if (t === 'table') { var tb = { id: uid(), t: 'table', rows: [['', '', ''], ['', '', ''], ['', '', '']], lv: x.b.lv || 0 }; if (empty) B.splice(x.i, 1, tb); else B.splice(x.i + 1, 0, tb); render(); changed(true); var c0 = $('[data-id="' + tb.id + '"] .n-cell', doc); if (c0) setCaret(c0, 0); return; }
        if (t === 'image') { pickImage(function (src) { var ib = { id: uid(), t: 'image', src: src, html: '', lv: x.b.lv || 0 }; if (empty) B.splice(x.i, 1, ib); else B.splice(x.i + 1, 0, ib); render(); changed(true); }); return; }
        if (t === 'divider' || t === 'toc') { var db = { id: uid(), t: t, lv: 0 }, after = { id: uid(), t: 'p', html: '', lv: x.b.lv || 0 }; if (empty) B.splice(x.i, 1, db, after); else B.splice(x.i + 1, 0, db, after); render(after.id); changed(true); return; }
        if (empty) { x.b.t = t; if (t === 'toggle') x.b.open = true; render(x.b.id, 0); }
        else { var nb2 = { id: uid(), t: t, html: '', lv: x.b.lv || 0 }; if (t === 'toggle') nb2.open = true; B.splice(x.i + 1, 0, nb2); render(nb2.id, 0); }
        changed(true); return;
      }
      if (menuKind === 'mention') {
        var from2 = mentionFrom; closeMenu(); snapshot(); eraseTrigger(x, from2);
        if (item.k === 'date') insertChip('date:' + item.v, '📅 ' + item.sub);
        else insertChip(item.k + ':' + item.v, (item.k === 'page' ? item.ico + ' ' : '☑ ') + item.name);
        readText(x); changed(true);
      }
    }
    function insertChip(ref, label) {
      var s = getSelection(); if (!s.rangeCount) return; var r = s.getRangeAt(0), m = document.createElement('span'); m.className = 'n-m'; m.dataset.ref = ref; m.setAttribute('contenteditable', 'false'); m.textContent = label;
      r.insertNode(m); var sp = document.createTextNode(' '); m.parentNode.insertBefore(sp, m.nextSibling); var r2 = document.createRange(); r2.setStart(sp, 1); r2.collapse(true); s.removeAllRanges(); s.addRange(r2);
    }
    function pickLink(nb) {
      var ps = opts.pages ? opts.pages() : []; menuKind = 'block';
      menu.innerHTML = '<p>Link to which page?</p>' + ps.map(function (p) { return '<button type="button" data-lk="' + p.id + '"><span class="n-ico">' + (p.icon || '📄') + '</span>' + esc(p.title || 'Untitled') + '</button>'; }).join('');
      var w = $('[data-id="' + nb.id + '"]', doc); placeMenu(w.getBoundingClientRect());
      menu.onclick = function (e) { var b = e.target.closest('[data-lk]'); if (!b) return; nb.ref = b.dataset.lk; render(); changed(true); closeMenu(); };
    }

    /* ---------------- the style bar on selected text ---------------- */
    function showBar() {
      var s = getSelection(); if (!s.rangeCount || s.isCollapsed) { bar.hidden = true; return; }
      var r = s.getRangeAt(0), t = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode;
      if (!doc.contains(t) || !t.closest('.n-t,.n-cell')) { bar.hidden = true; return; }
      var rc = r.getBoundingClientRect(); if (!rc.width) { bar.hidden = true; return; }
      if (bar.hidden) {
        bar.innerHTML = '<button type="button" data-cmd="bold" title="Bold · Ctrl B"><b>B</b></button><button type="button" data-cmd="italic" title="Italic · Ctrl I"><i>i</i></button><button type="button" data-cmd="underline" title="Underline · Ctrl U"><u>U</u></button><button type="button" data-cmd="strikeThrough" title="Strike · Ctrl Shift S"><s>S</s></button><button type="button" data-cmd="code" title="Code · Ctrl E"><code>&lt;/&gt;</code></button><button type="button" data-cmd="link" title="Link">🔗</button><span class="n-bar__sep"></span>' +
          COLORS.slice(1).map(function (c) { return '<button type="button" data-fc="' + c[1] + '" title="' + c[0] + '"><i style="background:' + c[1] + '"></i></button>'; }).join('') + '<button type="button" data-hl="#fbe9a6" title="Highlight"><i class="n-bar__hl"></i></button><button type="button" data-cmd="clear" title="Clear style">⌫</button>';
      }
      bar.hidden = false; var bw = bar.offsetWidth; bar.style.left = Math.max(8, Math.min(rc.left + rc.width / 2 - bw / 2, innerWidth - bw - 8)) + 'px'; bar.style.top = Math.max(8, rc.top - 46) + 'px';
    }
    var barT = 0;
    document.addEventListener('selectionchange', function () { if (!document.contains(doc) || bar.contains(document.activeElement)) return; clearTimeout(barT); barT = setTimeout(showBar, 120); });
    bar.addEventListener('mousedown', function (e) {
      if (e.target.closest('input')) return;
      e.preventDefault(); var b = e.target.closest('button'); if (!b) return; var s = getSelection(); if (!s.rangeCount) return;
      var x = blockOf(s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode)), cell = s.anchorNode && s.anchorNode.parentNode && s.anchorNode.parentNode.closest && s.anchorNode.parentNode.closest('.n-cell'); snapshot();
      document.execCommand('styleWithCSS', false, true);
      var c = b.dataset.cmd;
      if (c === 'code') wrapCode();
      else if (c === 'link') { linkInput(s.getRangeAt(0).cloneRange(), x, cell); return; }
      else if (c === 'clear') document.execCommand('removeFormat');
      else if (c) { document.execCommand('styleWithCSS', false, false); document.execCommand(c); }
      if (b.dataset.fc) document.execCommand('foreColor', false, b.dataset.fc);
      if (b.dataset.hl) document.execCommand('hiliteColor', false, b.dataset.hl);
      if (cell) { var xc = blockOf(cell); xc.b.rows[+cell.dataset.r][+cell.dataset.c] = sanitize(cell.innerHTML); }
      else if (x) readText(x);
      changed(true); setTimeout(showBar, 30);
    });

    function linkInput(range, x, cell) {
      bar.innerHTML = '<input type="url" class="n-bar__url" placeholder="Paste a link, then Enter" aria-label="Link address">'; var inp = $('input', bar); inp.focus();
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bar.hidden = true; return; }
        if (e.key !== 'Enter') return; e.preventDefault(); var u = inp.value.trim(); if (u && !/^(https?:|mailto:)/i.test(u)) u = 'https://' + u;
        var s2 = getSelection(); s2.removeAllRanges(); s2.addRange(range);
        if (u) { document.execCommand('styleWithCSS', false, false); document.execCommand('createLink', false, u); if (cell) { var xc = blockOf(cell); xc.b.rows[+cell.dataset.r][+cell.dataset.c] = sanitize(cell.innerHTML); } else if (x) readText(x); changed(true); }
        bar.hidden = true;
      });
    }
    /* ---------------- images ---------------- */
    function pickImage(cb) { var inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = function () { if (inp.files[0]) imageFile(inp.files[0], cb); }; inp.click(); }
    function imageFile(f, cb) {
      var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var M = 1400, s = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var d = c.toDataURL('image/jpeg', .85); if (window.__Assets) window.__Assets.put(d).then(cb); else cb(d); }; im.src = r.result; }; r.readAsDataURL(f);
    }
    function sparkle(node) {
      var r = node.getBoundingClientRect();
      for (var k = 0; k < 7; k++) { var p = el('i', 'n-spark'); p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height / 2) + 'px'; var a = Math.PI * 2 * k / 7; p.style.setProperty('--x', Math.cos(a) * 20 + 'px'); p.style.setProperty('--y', Math.sin(a) * 20 + 'px'); document.body.appendChild(p); setTimeout(function (q) { return function () { q.remove(); }; }(p), 600); }
    }
    document.addEventListener('mousedown', function (e) { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); if (!gutter.contains(e.target) && !doc.contains(e.target) && selIds.length) clearSel(); }, true);

    return {
      destroy: function () { menu.remove(); bar.remove(); },
      focusEnd: function () { var ts = $$('.n-t', doc), t = ts[ts.length - 1]; if (t) setCaret(t); },
      focusStart: function () { var t = $('.n-t', doc); if (t) setCaret(t, 0); },
      render: render,
      words: function () { var txt = B.map(function (b) { return TEXTY[b.t] ? plain(b.html) : ''; }).join(' '); var w = (txt.match(/\S+/g) || []).length; return { words: w, chars: txt.replace(/\s/g, '').length }; },
      undo: doUndo, redo: doRedo
    };
  }
  window.__Notes = { mount: mount, plain: plain, sanitize: sanitize };
})();

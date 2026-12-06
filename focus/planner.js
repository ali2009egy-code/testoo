/* Testoo · The Hollow — a planner inside the tree.
   To-do list with smart quick-add, a weekly calendar, and Notion-style pages.
   Tasks link to subjects, to the test banks (questions answered), to Bloom
   (focus minutes). */
(function () {
  'use strict';
  var KEY = 'testoo.planner';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(t, c, h) { var n = document.createElement(t); if (c) n.className = c; if (h != null) n.innerHTML = h; return n; }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function G() { return window.__gsap || null; }

  /* ---------------- subjects and banks ---------------- */
  var SUBJ = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Languages', 'History', 'Geography', 'Arts'];
  var SCOL = ['#3f6fb0', '#b0412f', '#5d8a2a', '#8a4fa8', '#c08a1f', '#2f8a86', '#a8543f', '#6b5a9e'];
  var SWORDS = [
    [/\b(math|maths|mathematics|calc|algebra)\b|رياض|رياضة|جبر|تفاضل/i, 'Mathematics'],
    [/\b(physics|phys)\b|فيزي/i, 'Physics'],
    [/\b(chem|chemistry)\b|كيمي/i, 'Chemistry'],
    [/\b(bio|biology)\b|احياء|أحياء/i, 'Biology'],
    [/\b(english|french|arabic|language|languages)\b|انجليزي|إنجليزي|عربي|فرنساوي|لغ/i, 'Languages'],
    [/\b(history)\b|تاريخ/i, 'History'],
    [/\b(geography|geo|geology)\b|جغرافيا|جيولوجيا/i, 'Geography'],
    [/\b(art|arts|drawing)\b|رسم|فنون/i, 'Arts']
  ];
  var BANKS = { Physics: [{ id: 'physics-g11-s1', name: 'Physics · G11 · S1', key: 'testoo-phys-tb-v1' }], Biology: [{ id: 'biology-g11-s1', name: 'Biology · G11 · S1', key: 'bionexus-g2-tb-v1' }] };
  function bankById(id) { for (var s in BANKS) for (var k = 0; k < BANKS[s].length; k++) if (BANKS[s][k].id === id) return BANKS[s][k]; return null; }
  function answered(id) { var b = bankById(id); if (!b) return 0; try { var st = JSON.parse(localStorage.getItem(b.key) || '{}'), n = 0; for (var q in st) if (st[q] && st[q].r) n++; return n; } catch (e) { return 0; } }
  function scol(s) { var i = SUBJ.indexOf(s); return i >= 0 ? SCOL[i] : '#8a7258'; }

  /* ---------------- dates ---------------- */
  function dkey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dparse(k) { var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function weekStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 1) % 7)); return x; } // weeks start on Saturday
  function dlabel(k) {
    if (!k) return ''; var d = dparse(k), t = today(), diff = Math.round((d - t) / 864e5);
    if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff === -1) return 'Yesterday';
    if (diff > 1 && diff < 7) return d.toLocaleDateString('en', { weekday: 'long' });
    return d.toLocaleDateString('en', { day: 'numeric', month: 'short' });
  }
  var WD = [['sat', 'saturday', 'السبت', 6], ['sun', 'sunday', 'الحد', 0], ['sun', 'sunday', 'الأحد', 0], ['mon', 'monday', 'الاتنين', 1], ['mon', 'monday', 'الاثنين', 1], ['tue', 'tuesday', 'التلات', 2], ['tue', 'tuesday', 'الثلاثاء', 2], ['wed', 'wednesday', 'الاربع', 3], ['wed', 'wednesday', 'الأربعاء', 3], ['thu', 'thursday', 'الخميس', 4], ['fri', 'friday', 'الجمعة', 5]];

  /* ---------------- smart quick-add ---------------- */
  function parseQuick(raw) {
    var s = ' ' + raw + ' ', out = { title: raw.trim(), due: null, pri: 0, subj: null, q: 0, mins: 0 }, m, t = today();
    function cut(re) { s = s.replace(re, ' '); }
    if ((m = /\s(!{1,3})\s*$/.exec(s))) { out.pri = m[1].length; cut(/\s!{1,3}\s*$/); }
    if (/\s(today|tonight|النهارده|انهارده|النهاردة)\s/i.test(s)) { out.due = dkey(t); cut(/\s(today|tonight|النهارده|انهارده|النهاردة)(?=\s)/ig); }
    else if (/\s(tomorrow|tmr|بكره|بكرة)\s/i.test(s)) { out.due = dkey(addDays(t, 1)); cut(/\s(tomorrow|tmr|بكره|بكرة)(?=\s)/ig); }
    else if ((m = /\sin\s+(\d+)\s+days?\s/i.exec(s)) || (m = /\sبعد\s+(\d+)\s+(?:يوم|أيام|ايام)\s/.exec(s))) { out.due = dkey(addDays(t, +m[1])); cut(/\s(in\s+\d+\s+days?|بعد\s+\d+\s+(?:يوم|أيام|ايام))(?=\s)/ig); }
    else if ((m = /\s(\d{1,2})\/(\d{1,2})\s/.exec(s))) { var dd = new Date(t.getFullYear(), +m[2] - 1, +m[1]); if (dd < t) dd.setFullYear(dd.getFullYear() + 1); out.due = dkey(dd); cut(/\s\d{1,2}\/\d{1,2}(?=\s)/); }
    else {
      for (var k = 0; k < WD.length; k++) {
        var re = new RegExp('\\s(?:on\\s+|يوم\\s+)?(' + WD[k][1] + '|' + WD[k][0] + '|' + WD[k][2] + ')(?=\\s)', 'i');
        if (re.test(s)) { var diff = (WD[k][3] - t.getDay() + 7) % 7 || 7; out.due = dkey(addDays(t, diff)); s = s.replace(re, ' '); break; }
      }
    }
    if ((m = /(\d+)\s*(?:[^\d\s]+\s+){0,2}(questions|question|qs|سؤال|أسئلة|اسئلة|مسألة|مسائل)(?=\s)/i.exec(s))) out.q = +m[1];
    if ((m = /(\d+)\s*(minutes|minute|mins|min|دقيقة|دقايق|دقائق)\b/i.exec(s))) out.mins = +m[1];
    else if ((m = /(\d+(?:\.\d+)?)\s*(hours|hour|hrs|hr|ساعة|ساعات)/i.exec(s))) out.mins = Math.round(+m[1] * 60);
    for (var j = 0; j < SWORDS.length; j++) if (SWORDS[j][0].test(s)) { out.subj = SWORDS[j][1]; break; }
    out.title = s.replace(/\s+/g, ' ').trim() || raw.trim();
    return out;
  }

  /* ---------------- state ---------------- */
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  var S = load() || {};
  S.tasks = S.tasks || []; S.pages = S.pages || []; S.view = S.view || 'list'; S.active = S.active || null; S.filter = S.filter || null;
  if (!S.seeded) { S.seeded = true; seed(); }
  var LC = ['#6f8f2a', '#c4862e', '#4f7fa8', '#9a5aa8', '#b0412f', '#3f8f7a'];
  S.lists = S.lists && S.lists.length ? S.lists : [{ id: 'main', name: 'My tasks', c: LC[0] }];
  S.sort = S.sort || 'date'; if (S.listId === undefined) S.listId = null;
  S.tasks.forEach(function (t) { if (!t.list || !S.lists.some(function (L) { return L.id === t.list; })) t.list = S.lists[0].id; if (!t.subs) t.subs = []; if (t.ord == null) t.ord = t.created || 0; });
  function homeList() { return S.lists[0] ? S.lists[0].id : 'main'; }
  function listById(id) { for (var k = 0; k < S.lists.length; k++) if (S.lists[k].id === id) return S.lists[k]; return null; }
  function inView(t) { if (S.listId === '*') return !!t.star; if (S.listId) return t.list === S.listId; return true; }
  var REP = { daily: 'Every day', weekdays: 'School days (Sun–Thu)', weekly: 'Every week', monthly: 'Every month' };
  function nextDue(t) {
    var d = t.due ? dparse(t.due) : today(), r = t.rep;
    if (d < today()) d = today();
    if (r === 'daily') d = addDays(d, 1);
    else if (r === 'weekdays') { do { d = addDays(d, 1); } while (d.getDay() === 5 || d.getDay() === 6); }
    else if (r === 'weekly') d = addDays(d, 7);
    else if (r === 'monthly') { d = new Date(d); d.setMonth(d.getMonth() + 1); }
    return dkey(d);
  }
  function tlabel(t) { if (!t.time) return ''; var q = t.time.split(':'), h = +q[0]; return (h % 12 || 12) + (q[1] !== '00' ? ':' + q[1] : '') + (h < 12 ? ' AM' : ' PM'); }
  var saveT = 0;
  function save(now) { clearTimeout(saveT); var f = function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }; if (now) f(); else saveT = setTimeout(f, 250); }
  function seed() {
    var t = today();
    S.tasks.push(
      { id: uid(), title: 'Solve 20 physics questions', subj: 'Physics', due: dkey(t), pri: 2, created: Date.now(), bank: { id: 'physics-g11-s1', n: 20, base: answered('physics-g11-s1') }, blocks: [] },
      { id: uid(), title: 'Read the biology chapter on cells', subj: 'Biology', due: dkey(addDays(t, 1)), pri: 1, created: Date.now(), notes: 'Chapter 3. Write a one-page summary at the end.', subs: [{ id: uid(), title: 'Cell membrane' }, { id: uid(), title: 'Organelles' }, { id: uid(), title: 'Make a summary page' }], blocks: [] },
      { id: uid(), title: 'Plan the week', due: null, pri: 0, star: true, starAt: Date.now(), rep: 'weekly', created: Date.now(), blocks: [] }
    );
    S.pages.push({ id: uid(), icon: '🌱', title: 'Welcome to the Hollow', cover: { k: 'paint', v: '50% 18%' }, updated: Date.now(), created: Date.now(), blocks: [
      { id: uid(), t: 'p', text: 'This is a page. Write anything here, like in Notion.' },
      { id: uid(), t: 'h2', text: 'Try these' },
      { id: uid(), t: 'bullet', text: 'Type / on an empty line to pick a block.' },
      { id: uid(), t: 'bullet', text: 'Start a line with # for a heading, - for a list, [] for a checkbox, > for a quote.' },
      { id: uid(), t: 'todo', text: 'Make my first revision plan' },
      { id: uid(), t: 'callout', text: 'Pages can belong to a task too: open any task and write under it.' }
    ] });
  }
  function byId(id) { for (var k = 0; k < S.tasks.length; k++) if (S.tasks[k].id === id) return S.tasks[k]; return null; }
  function pageById(id) { for (var k = 0; k < S.pages.length; k++) if (S.pages[k].id === id) return S.pages[k]; return null; }

  /* ---------------- links: banks, Bloom, tree ---------------- */
  function bankProgress(t) { if (!t.bank) return null; var got = Math.max(0, answered(t.bank.id) - (t.bank.base || 0)); return { got: Math.min(got, t.bank.n), n: t.bank.n }; }
  function syncLinks() {
    var changed = false;
    S.tasks.forEach(function (t) { var p = bankProgress(t); if (p && !t.done && p.got >= p.n) { t.done = true; t.doneAt = Date.now(); t.auto = true; changed = true; } });
    // focus minutes from Bloom's garden, counted for the active task
    if (S.active) {
      var t2 = byId(S.active.id);
      if (t2) { var g = []; try { g = (JSON.parse(localStorage.getItem('testoo.focus') || '{}').garden) || []; } catch (e) {} var mins = g.filter(function (e) { return e.ok && e.t >= S.active.since; }).reduce(function (a, e) { return a + (e.min || 0); }, 0); var tot = (S.active.base || 0) + mins; if (t2.focused !== tot) { t2.focused = tot; changed = true; } }
    }
    if (changed) save();
    return changed;
  }
  function focusOn(t) {
    if (S.active && S.active.id !== t.id) syncLinks();
    S.active = { id: t.id, since: Date.now(), base: t.focused || 0 }; save(true);
    close(true);
    setTimeout(function () { if (window.__bloom) window.__bloom.open(t.subj); }, 380);
  }
  window.__planner = {
    open: function () { open(); },
    close: function () { close(); },
    active: function () { syncLinks(); var t = S.active && byId(S.active.id); return t && !t.done ? t : null; }
  };

  function paintFruit() {}

  /* ================================================================
     DOM
     ================================================================ */
  var I = {
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
    week: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/></svg>',
    page: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-5L16 4a2 2 0 0 1 3 3L8 18z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 21V4h11l-2 4 2 4H7v9z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    bank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V6a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2zM8 8h6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" fill="currentColor"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>'
  };
  I.star = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>';
  I.dots = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5.5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="18.5" r="1.8"/></svg>';
  I.plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  I.rep = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>';
  var root = el('section', 'hollow'); root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'The Hollow, your planner');
  root.innerHTML =
    '<div class="hollow__room">' +
      '<header class="hollow__top">' +
        '<div class="hollow__brand"><span class="hollow__knot" aria-hidden="true">' + I.leaf + '</span><div><small>Inside the tree</small><h2>The Hollow</h2></div></div>' +
        '<div class="hollow__meta" data-meta></div>' +
        '<button type="button" class="hollow__seal" data-close aria-label="Close the Hollow">' + I.close + '</button>' +
      '</header>' +
      '<main class="hollow__main" data-main></main>' +
    '</div>' +
    '<aside class="hollow__drawer" data-drawer hidden aria-label="Task details"></aside>' +
    '<div class="hollow__toast" data-toast role="status" hidden></div>';
  document.body.appendChild(root);
  var main = $('[data-main]', root), drawer = $('[data-drawer]', root);

  /* ---------------- shared bits ---------------- */
  function chipSubj(s) { return s ? '<span class="h-chip h-chip--subj" style="--c:' + scol(s) + '"><i></i>' + esc(s) + '</span>' : ''; }
  function chipDue(t) { if (!t.due) return ''; var d = dparse(t.due), late = !t.done && d < today(); return '<span class="h-chip' + (late ? ' is-late' : '') + (t.due === dkey(today()) ? ' is-today' : '') + '">' + I.cal + dlabel(t.due) + '</span>'; }
  function chipPri(p) { return p ? '<span class="h-pri h-pri--' + p + '" title="Priority ' + p + '">' + I.flag + '</span>' : ''; }
  function chipBank(t) { var p = bankProgress(t); if (!p) return ''; return '<span class="h-chip h-chip--bank" title="' + esc(bankById(t.bank.id) ? bankById(t.bank.id).name : '') + '">' + I.bank + p.got + '/' + p.n + '<i class="h-bar"><b style="width:' + Math.round(p.got / p.n * 100) + '%"></b></i></span>'; }
  function chipFocus(t) { var a = S.active && S.active.id === t.id; if (!t.focused && !t.mins && !a) return ''; return '<span class="h-chip h-chip--focus' + (a ? ' is-active' : '') + '">' + I.clock + (t.focused || 0) + (t.mins ? '/' + t.mins : '') + ' min</span>'; }
  function check(t) { return '<button type="button" class="h-leaf' + (t.done ? ' is-done' : '') + '" data-done="' + t.id + '" aria-label="' + (t.done ? 'Mark as not done' : 'Mark as done') + '" aria-pressed="' + !!t.done + '"><span aria-hidden="true"></span></button>'; }
  function blocksCount(t) { var b = t.blocks || [], todo = b.filter(function (x) { return x.t === 'todo'; }), d = todo.filter(function (x) { return x.checked; }).length; return todo.length ? '<span class="h-chip">' + d + '/' + todo.length + ' steps</span>' : b.some(function (x) { return x.text || (x.html && window.__Notes.plain(x.html).trim()); }) ? '<span class="h-chip">' + I.note + 'Notes</span>' : ''; }
  function props(t) {
    var out = [], p = bankProgress(t), b = t.blocks || [], todo = b.filter(function (x) { return x.t === 'todo'; }), late = t.due && !t.done && dparse(t.due) < today();
    if (t.subj) out.push('<span class="h-p h-p--subj" style="--c:' + scol(t.subj) + '"><i></i>' + esc(t.subj) + '</span>');
    if (t.due) out.push('<span class="h-p' + (late ? ' is-late' : '') + '">' + dlabel(t.due) + (t.time ? ', ' + tlabel(t) : '') + '</span>');
    if (t.rep) out.push('<span class="h-p h-p--rep" title="' + REP[t.rep] + '">' + I.rep + '</span>');
    if ((t.subs || []).length) out.push('<span class="h-p" title="Subtasks">' + t.subs.filter(function (x) { return x.done; }).length + '/' + t.subs.length + '</span>');
    if (p) out.push('<span class="h-p h-p--bank" title="Questions answered in the bank"><i class="h-mini"><b style="width:' + Math.round(p.got / p.n * 100) + '%"></b></i>' + p.got + '/' + p.n + '</span>');
    if (t.focused || t.mins || (S.active && S.active.id === t.id)) out.push('<span class="h-p' + (S.active && S.active.id === t.id ? ' is-focus' : '') + '">' + (t.focused || 0) + (t.mins ? '/' + t.mins : '') + ' min</span>');
    if (todo.length) out.push('<span class="h-p">' + todo.filter(function (x) { return x.checked; }).length + '/' + todo.length + ' steps</span>');
    if (t.pri) out.push('<span class="h-p h-p--pri h-p--' + t.pri + '" title="Priority">' + ['', '!', '!!', '!!!'][t.pri] + '</span>');
    return out.join('');
  }
  function taskRow(t) {
    var order = S.sort === 'order' && !t.done, subs = t.subs || [], note = (t.notes || '').split('\n')[0];
    return '<li class="h-r' + (t.done ? ' is-done' : '') + (S.active && S.active.id === t.id ? ' is-active' : '') + '" data-task="' + t.id + '" style="--c:' + scol(t.subj) + '"><div class="h-r__line">' +
      (order ? '<span class="h-r__grip" data-grip="' + t.id + '" title="Drag to reorder">' + I.grip + '</span>' : '') + check(t) +
      '<div class="h-r__main"><button type="button" class="h-r__t" data-open="' + t.id + '">' + esc(t.title) + '</button>' + (note ? '<p class="h-r__d">' + esc(note) + '</p>' : '') + '<span class="h-r__mprops">' + props(t) + '</span></div>' +
      '<span class="h-r__props">' + props(t) + '</span>' +
      '<span class="h-r__acts">' + (t.done ? '' : '<button type="button" class="h-ra" data-focus="' + t.id + '" aria-label="Focus on this task" title="Focus on this">' + I.play + '</button>') + '<button type="button" class="h-ra" data-tmenu="' + t.id + '" aria-label="More options" title="More">' + I.dots + '</button></span>' +
      '<button type="button" class="h-star' + (t.star ? ' is-on' : '') + '" data-star="' + t.id + '" aria-pressed="' + !!t.star + '" aria-label="' + (t.star ? 'Unstar' : 'Star') + ' task" title="' + (t.star ? 'Starred' : 'Star') + '">' + I.star + '</button></div>' +
      (subs.length && !t.done ? '<ul class="h-subs">' + subs.map(function (x) { return '<li class="h-sub' + (x.done ? ' is-done' : '') + '">' + subCheck(t, x) + '<button type="button" class="h-sub__t" data-open="' + t.id + '">' + esc(x.title) + '</button></li>'; }).join('') + '</ul>' : '') + '</li>';
  }
  function subCheck(t, x) { return '<button type="button" class="h-leaf h-leaf--sm' + (x.done ? ' is-done' : '') + '" data-subdone="' + t.id + ':' + x.id + '" aria-pressed="' + !!x.done + '" aria-label="' + (x.done ? 'Mark step as not done' : 'Mark step as done') + '"><span aria-hidden="true"></span></button>'; }
  function setMeta() {
    var t = today(), dt = dkey(t), due = S.tasks.filter(function (x) { return !x.done && x.due && x.due <= dt; }).length, wk = weekStart(t).getTime(), done = S.tasks.filter(function (x) { return x.done && x.doneAt >= wk; }).length;
    $('[data-meta]', root).innerHTML = '<span><b>' + due + '</b> for today</span>';
  }

  /* ---------------- view: To-do ---------------- */
  function groupOf(t) {
    if (t.done) return 'done';
    if (!t.due) return 'someday';
    var d = dparse(t.due), td = today(), diff = Math.round((d - td) / 864e5);
    return diff < 0 ? 'late' : diff === 0 ? 'today' : diff === 1 ? 'tomorrow' : diff < 7 ? 'week' : 'later';
  }
  var GROUPS = [['late', 'Overdue'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['week', 'This week'], ['later', 'Later'], ['someday', 'Someday'], ['done', 'Done']];
  var openGroups = { done: false };
  function pageHead(icon, title, sub, cover) {
    return (cover ? '<div class="h-cover h-cover--slim" style="' + coverStyle(cover) + '"></div>' : '') +
      '<div class="h-phead h-phead--fixed' + (cover ? ' has-cover' : '') + '"><span class="h-picon h-picon--static">' + icon + '</span><h1 class="h-ptitle">' + title + '</h1><p class="h-psub">' + sub + '</p></div>';
  }
  function vineHTML() {
    var dt = dkey(today()), t0 = today().getTime();
    var day = S.tasks.filter(function (t) { return t.done ? t.doneAt >= t0 : t.due && t.due <= dt; }).sort(function (a, b) { return (b.done ? 1 : 0) - (a.done ? 1 : 0) || (a.doneAt || 0) - (b.doneAt || 0); });
    if (!day.length) return '';
    var got = day.filter(function (t) { return t.done; }).length, shown = day.slice(0, 14);
    return '<div class="h-vine" role="img" aria-label="' + got + ' of ' + day.length + ' done today"><svg class="h-vine__stem" viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 5 Q 12 1 25 5 T 50 5 T 75 5 T 100 5"/></svg>' +
      shown.map(function (t, i) { return '<i class="h-vine__leaf' + (t.done ? ' is-on' : '') + (i % 2 ? ' is-down' : '') + '" title="' + esc(t.title) + '"></i>'; }).join('') +
      '<span class="h-vine__txt">' + (got === day.length ? 'Today’s vine is full' : got + ' of ' + day.length + ' leaves grown today') + '</span></div>';
  }
  var compose = { due: null, star: false };
  var SORTS = [['order', 'My order'], ['date', 'Date'], ['starred', 'Starred recently'], ['title', 'Title']];
  function viewList() {
    var td = today(), dt = dkey(td), real = S.listId && S.listId !== '*' ? listById(S.listId) : null;
    if (S.listId && S.listId !== '*' && !real) S.listId = null;
    var base = S.tasks.filter(function (t) { return inView(t) && (!S.filter || t.subj === S.filter); });
    var open = base.filter(function (t) { return !t.done; }), doneL = base.filter(function (t) { return t.done; }).sort(function (a, b) { return b.doneAt - a.doneAt; });
    var nToday = open.filter(function (t) { return t.due && t.due <= dt; }).length;
    var icon = S.listId === '*' ? '⭐' : real ? '<i class="h-ldot h-ldot--big" style="--c:' + real.c + '"></i>' : '🍃', name = S.listId === '*' ? 'Starred' : real ? real.name : 'All tasks';
    var sortName = SORTS.filter(function (x) { return x[0] === S.sort; })[0][1];
    var html = '<article class="h-paper h-paper--tasks"><div class="h-pbody h-pbody--wide">' +
      '<div class="h-cover h-cover--slim" style="' + coverStyle({ k: 'paint', v: '50% 14%' }) + '"></div>' +
      '<div class="h-phead h-phead--fixed has-cover"><span class="h-picon h-picon--static">' + icon + '</span>' +
      '<div class="h-lhead"><h1 class="h-ptitle"' + (real ? ' contenteditable="true" spellcheck="false" data-ltitle' : '') + '>' + esc(name) + '</h1><button type="button" class="h-lmenu" data-lmenu aria-label="List options" title="List options">' + I.dots + '</button></div>' +
      '<p class="h-psub">' + td.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + (nToday ? nToday + ' for today' : 'nothing due today') + ' · ' + open.length + ' open</p></div>' +
      (S.listId ? '' : vineHTML()) +
      '<div class="h-tf">' + ['All'].concat(SUBJ.filter(function (sb) { return S.tasks.some(function (t) { return t.subj === sb; }); })).map(function (sb) { var on = sb === 'All' ? !S.filter : S.filter === sb; return '<button type="button" class="h-tf__b" data-filter="' + (sb === 'All' ? '' : sb) + '" aria-pressed="' + on + '"' + (sb !== 'All' ? ' style="--c:' + scol(sb) + '"' : '') + '>' + (sb !== 'All' ? '<i></i>' : '') + sb + '</button>'; }).join('') +
      '<button type="button" class="h-sortb" data-lmenu>Sort: ' + sortName + ' <svg viewBox="0 0 12 12"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>';
    var sections = [];
    if (S.sort === 'date') GROUPS.forEach(function (g) { if (g[0] === 'done') return; var items = open.filter(function (t) { return groupOf(t) === g[0]; }).sort(function (a, b) { return String(a.due || '').localeCompare(String(b.due || '')) || String(a.time || '99').localeCompare(String(b.time || '99')) || (b.pri || 0) - (a.pri || 0) || a.created - b.created; }); if (items.length || g[0] === 'today') sections.push([g[0], g[1], items]); });
    else {
      var cmp = S.sort === 'order' ? function (a, b) { return a.ord - b.ord; } : S.sort === 'starred' ? function (a, b) { return (b.star ? b.starAt || 1 : 0) - (a.star ? a.starAt || 1 : 0) || a.ord - b.ord; } : function (a, b) { return a.title.localeCompare(b.title); };
      sections.push(['flat', null, open.slice().sort(cmp)]);
    }
    sections.forEach(function (sec) {
      var openG = openGroups[sec[0]] !== false, items = sec[2];
      html += '<section class="h-g h-g--' + sec[0] + '">' + (sec[1] ? '<button type="button" class="h-g__head" data-group="' + sec[0] + '" aria-expanded="' + openG + '"><span class="h-g__chev"><svg viewBox="0 0 12 12"><path d="M4 2.5l4 3.5-4 3.5" fill="currentColor"/></svg></span><h3>' + sec[1] + '</h3><small>' + items.length + '</small></button>' : '') +
        (openG || !sec[1] ? (items.length ? '<ul class="h-rs" data-rs="' + sec[0] + '">' + items.map(taskRow).join('') + '</ul>' : '<div class="h-empty h-empty--leaf"><i></i><p>' + (S.listId === '*' ? 'No starred tasks. Tap the star on a task to keep it here.' : open.length ? 'A clear day. Tap + to add a task.' : 'All done here. Nicely done.') + '</p></div>') : '') + '</section>';
    });
    if (doneL.length) {
      var od = openGroups.done === true;
      html += '<section class="h-g h-g--done"><button type="button" class="h-g__head" data-group="done" aria-expanded="' + od + '"><span class="h-g__chev"><svg viewBox="0 0 12 12"><path d="M4 2.5l4 3.5-4 3.5" fill="currentColor"/></svg></span><h3>Completed</h3><small>' + doneL.length + '</small></button>' +
        (od ? '<ul class="h-rs">' + doneL.slice(0, 50).map(taskRow).join('') + '</ul>' : '') + '</section>';
    }
    return html + '</div></article>';
  }

  /* ---------------- view: Week ---------------- */
  var weekOff = 0;
  function viewWeek() {
    var ws = addDays(weekStart(today()), weekOff * 7), we = addDays(ws, 6), dt = dkey(today());
    var range = ws.toLocaleDateString('en', { day: 'numeric', month: 'short' }) + ' – ' + we.toLocaleDateString('en', { day: 'numeric', month: 'short' });
    var html = '<article class="h-paper h-paper--week"><div class="h-pbody h-pbody--wide">' +
      pageHead('🗓️', weekOff === 0 ? 'This week' : weekOff === 1 ? 'Next week' : weekOff === -1 ? 'Last week' : 'Week of ' + ws.toLocaleDateString('en', { day: 'numeric', month: 'short' }), range + ' · drag a task to another day', null) +
      '<div class="h-wnav"><button type="button" class="h-tf__b" data-wk="-1" aria-label="Previous week">‹</button><button type="button" class="h-tf__b" data-wk="0" aria-pressed="' + (weekOff === 0) + '">Today</button><button type="button" class="h-tf__b" data-wk="1" aria-label="Next week">›</button></div>' +
      '<div class="h-days">';
    for (var k = 0; k < 7; k++) {
      var d = addDays(ws, k), key = dkey(d), items = S.tasks.filter(function (t) { return t.due === key; }).sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (b.pri || 0) - (a.pri || 0); });
      var mins = items.reduce(function (a, t) { return a + (t.mins || 0); }, 0);
      html += '<section class="h-day' + (key === dt ? ' is-today' : '') + (key < dt ? ' is-past' : '') + '" data-day="' + key + '"><header><small>' + d.toLocaleDateString('en', { weekday: 'short' }) + '</small><b>' + d.getDate() + '</b>' + (mins ? '<em>' + mins + 'm</em>' : '') + '</header><ul>' +
        items.map(function (t) { return '<li class="h-card' + (t.done ? ' is-done' : '') + '" data-card="' + t.id + '" style="--c:' + scol(t.subj) + '">' + check(t) + '<span data-open="' + t.id + '">' + esc(t.title) + '</span></li>'; }).join('') +
        '</ul><button type="button" class="h-day__add" data-dayadd="' + key + '">+ New</button></section>';
    }
    html += '</div>';
    var undated = S.tasks.filter(function (t) { return !t.due && !t.done; });
    html += '<section class="h-tray"><h4>No date yet</h4><ul>' + (undated.length ? undated.map(function (t) { return '<li class="h-card" data-card="' + t.id + '" style="--c:' + scol(t.subj) + '">' + check(t) + '<span data-open="' + t.id + '">' + esc(t.title) + '</span></li>'; }).join('') : '<li class="h-empty">Every task has a day.</li>') + '</ul></section></div></article>';
    return html;
  }

  /* ---------------- view: Pages (Notion-style) ---------------- */
  var curPage = null, editor = null, openTree = S.openTree || (S.openTree = {});
  var TEMPLATES = [
    ['Revision plan', '🗓️', [['h2', 'Goal'], ['p', 'What I must know by the exam:'], ['h2', 'Topics'], ['todo', 'Topic 1'], ['todo', 'Topic 2'], ['todo', 'Topic 3'], ['h2', 'Past papers'], ['todo', 'Paper 1'], ['callout', 'Review mistakes every evening.']]],
    ['Lesson notes', '📘', [['callout', 'Date, teacher and lesson in one line.'], ['h2', 'Key ideas'], ['bullet', ''], ['h2', 'Equations'], ['code', ''], ['h2', 'Worked example'], ['toggle', 'Show the solution'], ['h2', 'Questions to ask'], ['todo', '']]],
    ['Mistakes log', '🩹', [['callout', 'Every mistake you write here is one you will not make again.'], ['h2', 'Mistake'], ['p', ''], ['h2', 'Why it happened'], ['p', ''], ['h2', 'The right way'], ['p', '']]],
    ['Exam checklist', '✅', [['todo', 'Calculator and spare battery'], ['todo', 'Pens and pencils'], ['todo', 'ID card'], ['todo', 'Water'], ['todo', 'Sleep 8 hours']]],
    ['Formula sheet', '∑', [['h2', 'Physics'], ['code', 'v = u + at'], ['code', 's = ut + ½at²'], ['h2', 'Chemistry'], ['code', 'PV = nRT'], ['callout', 'Write each formula with its units.']]]
  ];
  var COVERS = [
    ['Canopy', 'paint', '50% 18%'], ['Owl', 'paint', '30% 42%'], ['Lantern', 'paint', '74% 66%'], ['Meadow', 'paint', '50% 96%'], ['Shelves', 'paint', '0% 60%'],
    ['Parchment', 'grad', 'linear-gradient(120deg,#f6ecd3,#e9d3a6 55%,#d9b97c)'], ['Moss', 'grad', 'linear-gradient(120deg,#cfe0a8,#8fb04a 60%,#55711f)'], ['Dusk', 'grad', 'linear-gradient(120deg,#f6c58a,#d77a61 50%,#6b4a8a)'],
    ['Night', 'grad', 'radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 60%,#fff,transparent),radial-gradient(1.2px 1.2px at 45% 20%,#fff,transparent),linear-gradient(160deg,#1b2350,#0b0f24)'],
    ['Ember', 'grad', 'linear-gradient(120deg,#ffe0a3,#e3963a 55%,#9b4a1f)'], ['Sea', 'grad', 'linear-gradient(120deg,#d9ecf7,#7fb3d9 55%,#2e5e8f)'], ['Ink', 'grad', 'linear-gradient(120deg,#5a3a24,#2a1a0f)']
  ];
  var EMOJI = ['📄', '🌱', '🌳', '🍃', '📘', '📗', '📕', '📙', '🧪', '⚛️', '🧬', '🧮', '📐', '📏', '🌍', '🧭', '🎨', '🗓️', '✅', '🩹', '💡', '⭐', '🔥', '🎯', '🧠', '📝', '🔬', '🔭', '⚡', '🧲', '🦉', '🏮', '🍎', '☕', '🎧', '🏆'];
  function coverStyle(cv) {
    if (!cv) return '';
    if (cv.k === 'paint') return 'background:url(assets/original/testoo_aboveground_original.jpg) ' + cv.v + '/cover no-repeat';
    if (cv.k === 'img') return 'background:url(' + cv.v + ') center/cover no-repeat';
    return 'background:' + cv.v;
  }
  function live() { return S.pages.filter(function (p) { return !p.trashed; }); }
  function kids(id) { return live().filter(function (p) { return (p.parent || null) === id; }); }
  function crumbs(p) { var out = [], q = p, guard = 0; while (q && q.parent && guard++ < 20) { q = pageById(q.parent); if (q) out.unshift(q); } return out; }
  function treeHTML(parent, depth) {
    return kids(parent).map(function (p) {
      var ch = kids(p.id), op = !!openTree[p.id];
      return '<li><div class="h-row' + (S.view === 'pages' && p.id === curPage ? ' is-cur' : '') + '" style="--d:' + depth + '">' +
        '<button type="button" class="h-row__arrow' + (ch.length ? '' : ' is-leaf') + '" data-tree="' + p.id + '" aria-label="' + (op ? 'Collapse' : 'Expand') + '" aria-expanded="' + op + '"><svg viewBox="0 0 12 12"><path d="M4 2.5l4 3.5-4 3.5" fill="currentColor"/></svg></button>' +
        '<button type="button" class="h-row__go" data-page="' + p.id + '"' + (S.view === 'pages' && p.id === curPage ? ' aria-current="true"' : '') + '><span>' + (p.icon || '📄') + '</span><b>' + esc(p.title || 'Untitled') + '</b></button>' +
        '<span class="h-row__acts"><button type="button" data-pmenu="' + p.id + '" aria-label="More">⋯</button><button type="button" data-addchild="' + p.id + '" aria-label="Add a page inside">+</button></span></div>' +
        (op && ch.length ? '<ul>' + treeHTML(p.id, depth + 1) + '</ul>' : '') + '</li>';
    }).join('');
  }
  function backlinks(p) { var ref = 'page:' + p.id; return live().filter(function (q) { return q.id !== p.id && (q.blocks || []).some(function (b) { return (b.html || '').indexOf(ref) >= 0 || ((b.t === 'link' || b.t === 'page') && b.ref === p.id); }); }); }
  function rel(ts) { var m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(ts).toLocaleDateString('en', { day: 'numeric', month: 'short' }); }
  function sideHTML() {
    var L = live(), favs = L.filter(function (p) { return p.fav; }), trash = S.pages.filter(function (p) { return p.trashed; }).length, dt = dkey(today());
    var nS = S.tasks.filter(function (t) { return !t.done && t.star; }).length, nT = S.tasks.filter(function (t) { return !t.done && t.due && t.due <= dt; }).length, nW = S.tasks.filter(function (t) { var w0 = dkey(weekStart(today())), w1 = dkey(addDays(weekStart(today()), 6)); return !t.done && t.due && t.due >= w0 && t.due <= w1; }).length;
    return '<aside class="h-side"><button type="button" class="h-find" data-find><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><span>Search</span><kbd>Ctrl K</kbd></button>' +
      '<button type="button" class="h-nav" data-go="list" data-lid="" aria-current="' + (S.view === 'list' && !S.listId) + '"><span>🍃</span><b>All tasks</b>' + (nT ? '<small>' + nT + '</small>' : '') + '</button>' +
      '<button type="button" class="h-nav" data-go="list" data-lid="*" aria-current="' + (S.view === 'list' && S.listId === '*') + '"><span>⭐</span><b>Starred</b>' + (nS ? '<small class="is-quiet">' + nS + '</small>' : '') + '</button>' +
      '<button type="button" class="h-nav" data-go="week" aria-current="' + (S.view === 'week') + '"><span>🗓️</span><b>This week</b>' + (nW ? '<small>' + nW + '</small>' : '') + '</button>' +
      '<h4>Lists</h4>' + S.lists.map(function (L) { var n = S.tasks.filter(function (t) { return t.list === L.id && !t.done; }).length; return '<div class="h-lrow"><button type="button" class="h-nav h-nav--list" data-go="list" data-lid="' + L.id + '" aria-current="' + (S.view === 'list' && S.listId === L.id) + '"><span><i class="h-ldot" style="--c:' + L.c + '"></i></span><b>' + esc(L.name) + '</b>' + (n ? '<small class="is-quiet">' + n + '</small>' : '') + '</button><button type="button" class="h-lrow__more" data-lsmenu="' + L.id + '" aria-label="Options for ' + esc(L.name) + '" title="Rename, colour, delete">⋯</button></div>'; }).join('') +
      '<button type="button" class="h-quiet h-quiet--list" data-newlist>+ New list</button>' +
      (favs.length ? '<h4>Favourites</h4><ul class="h-tree">' + favs.map(function (p) { return '<li><div class="h-row' + (S.view === 'pages' && p.id === curPage ? ' is-cur' : '') + '" style="--d:0"><span class="h-row__arrow is-leaf"></span><button type="button" class="h-row__go" data-page="' + p.id + '"><span>' + (p.icon || '📄') + '</span><b>' + esc(p.title || 'Untitled') + '</b></button></div></li>'; }).join('') + '</ul>' : '') +
      '<h4>Pages</h4><ul class="h-tree">' + treeHTML(null, 0) + '</ul>' +
      '<button type="button" class="h-quiet" data-newpage>+ New page</button>' +
      (trash ? '<button type="button" class="h-quiet h-quiet--trash" data-trash>Trash · ' + trash + '</button>' : '') + '</aside>';
  }
  function viewPages() {
    var L = live(); if (!curPage || !pageById(curPage) || pageById(curPage).trashed) curPage = L[0] ? L[0].id : null;
    var p = pageById(curPage);
    if (!p) return '<article class="h-paper h-paper--empty"><p class="h-empty">No pages yet.</p><button type="button" class="h-quiet" data-newpage>+ Start a page</button></article>';
    var empty = (p.blocks || []).every(function (b) { return (b.t === 'p') && !window.__Notes.plain(b.html || b.text || '').trim(); });
    var bl = backlinks(p);
    var art = '<article class="h-paper' + (p.full ? ' is-full' : '') + (p.small ? ' is-small' : '') + (p.quiet ? ' is-quiet' : '') + ' font-' + (p.font || 'serif') + '">' +
      (p.cover ? '<div class="h-cover" style="' + coverStyle(p.cover) + '"><span class="h-cover__acts"><button type="button" data-cover-pick>Change cover</button><button type="button" data-cover-x>Remove</button></span></div>' : '') +
      '<div class="h-ptop"><nav class="h-crumbs">' + crumbs(p).map(function (q) { return '<button type="button" data-page="' + q.id + '">' + (q.icon || '📄') + ' ' + esc(q.title || 'Untitled') + '</button><i>/</i>'; }).join('') + '<span>' + (p.icon || '📄') + ' ' + esc(p.title || 'Untitled') + '</span></nav>' +
        '<span class="h-ptop__r"><small>Edited ' + rel(p.updated || Date.now()) + '</small><button type="button" class="h-star' + (p.fav ? ' is-on' : '') + '" data-fav aria-label="' + (p.fav ? 'Remove from favourites' : 'Add to favourites') + '" aria-pressed="' + !!p.fav + '">' + (p.fav ? '★' : '☆') + '</button><button type="button" class="h-dots" data-pagemenu aria-label="Page options">⋯</button></span></div>' +
      '<div class="h-pbody"><div class="h-phead' + (p.cover ? ' has-cover' : '') + '">' +
        '<div class="h-phead__add">' + (p.icon ? '' : '<button type="button" data-icon-pick>☺ Add icon</button>') + (p.cover ? '' : '<button type="button" data-cover-pick>▭ Add cover</button>') + '</div>' +
        (p.icon ? '<button type="button" class="h-picon" data-icon-pick aria-label="Change icon">' + p.icon + '</button>' : '') +
        '<h1 class="h-ptitle" contenteditable="true" spellcheck="true" data-ptitle data-ph="Untitled">' + esc(p.title || '') + '</h1>' +
        (bl.length ? '<details class="h-backl"><summary>' + bl.length + ' backlink' + (bl.length > 1 ? 's' : '') + '</summary>' + bl.map(function (q) { return '<button type="button" data-page="' + q.id + '">' + (q.icon || '📄') + ' ' + esc(q.title || 'Untitled') + '</button>'; }).join('') + '</details>' : '') +
      '</div>' +
      (empty ? '<div class="h-starts" data-starts><small>Press Enter to write, or begin with</small>' + TEMPLATES.map(function (t, k) { return '<button type="button" data-tpl="' + k + '"><span>' + t[1] + '</span>' + t[0] + '</button>'; }).join('') + '</div>' : '') +
      '<div class="h-doc-host" data-dochost></div></div><nav class="h-outline" data-outline aria-label="On this page"></nav></article>';
    return art;
  }
  function mountPage() {
    if (editor) { editor.destroy(); editor = null; }
    var p = pageById(curPage), host = $('[data-dochost]', main); if (!p || !host) return;
    editor = window.__Notes.mount(host, p, {
      onChange: function () { p.updated = Date.now(); save(); var st = $('[data-starts]', main); if (st && p.blocks.some(function (b) { return b.t !== 'p' || window.__Notes.plain(b.html).trim(); })) st.remove(); },
      onRender: outlineSoon,
      pages: function () { return live().filter(function (q) { return q.id !== p.id; }); },
      tasks: function () { return S.tasks.filter(function (t) { return !t.done; }); },
      page: function (id) { return pageById(id); },
      newChild: function () { var np = mkPage({ parent: p.id }); openTree[p.id] = true; return np; },
      openPage: function (id, fresh) { if (!pageById(id)) return; curPage = id; render(); if (fresh) focusTitle(); },
      openRef: function (ref) { var k = ref.split(':'); if (k[0] === 'page') { curPage = k[1]; render(); } else if (k[0] === 'task') openDrawer(k[1]); }
    });
    outlineSoon();
  }
  var outT = 0;
  function outlineSoon() { clearTimeout(outT); outT = setTimeout(paintOutline, 60); }
  function paintOutline() {
    var nav = $('[data-outline]', main), p = pageById(curPage); if (!nav || !p) return;
    var hs = p.blocks.filter(function (b) { return /^h[123]$/.test(b.t) && window.__Notes.plain(b.html).trim(); });
    nav.hidden = hs.length < 2; var ar = $('.h-paper', main).getBoundingClientRect(); nav.style.left = (ar.right - 34) + 'px'; nav.style.right = 'auto'; nav.style.top = (ar.top + ar.height * .38) + 'px';
    nav.innerHTML = '<div class="h-outline__lines">' + hs.map(function (h) { return '<i class="is-' + h.t + '"></i>'; }).join('') + '</div><div class="h-outline__list">' + hs.map(function (h) { return '<button type="button" data-jump-h="' + h.id + '" class="is-' + h.t + '">' + esc(window.__Notes.plain(h.html)) + '</button>'; }).join('') + '</div>';
  }
  function mkPage(o) {
    var p = Object.assign({ id: uid(), icon: '', title: '', created: Date.now(), updated: Date.now(), blocks: [{ id: uid(), t: 'p', html: '', lv: 0 }], parent: null }, o || {});
    S.pages.unshift(p); save(); return p;
  }
  function focusTitle() { setTimeout(function () { var ti = $('[data-ptitle]', main); if (ti) { ti.focus(); var r = document.createRange(); r.selectNodeContents(ti); r.collapse(false); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } }, 40); }
  function newPage(o) { var p = mkPage(o); S.view = 'pages'; curPage = p.id; if (p.parent) openTree[p.parent] = true; render(); focusTitle(); return p; }
  function useTemplate(k) {
    var p = pageById(curPage), t = TEMPLATES[k]; if (!p) return;
    p.blocks.length = 0; t[2].forEach(function (b) { p.blocks.push({ id: uid(), t: b[0], html: esc(b[1]), lv: b[0] === 'p' && t[2].indexOf(b) > 0 && t[2][t[2].indexOf(b) - 1][0] === 'toggle' ? 1 : 0, open: b[0] === 'toggle' ? false : undefined }); });
    if (!p.title) p.title = t[0]; if (!p.icon) p.icon = t[1]; p.updated = Date.now(); save(); render();
  }
  function trashPage(id) {
    var p = pageById(id); if (!p) return; var ids = [id], grow = true;
    while (grow) { grow = false; S.pages.forEach(function (q) { if (q.parent && ids.indexOf(q.parent) >= 0 && ids.indexOf(q.id) < 0) { ids.push(q.id); grow = true; } }); }
    ids.forEach(function (i) { var q = pageById(i); if (q) { q.trashed = Date.now(); } }); if (ids.indexOf(curPage) >= 0) curPage = p.parent || null; save(); render();
    toastUndo('Moved to Trash.', function () { ids.forEach(function (i) { var q = pageById(i); if (q) delete q.trashed; }); curPage = id; save(); render(); });
  }
  function dupPage(id) { var p = pageById(id); if (!p) return; var c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.title = (p.title || 'Untitled') + ' (copy)'; c.fav = false; c.created = c.updated = Date.now(); c.blocks.forEach(function (b) { b.id = uid(); }); S.pages.splice(S.pages.indexOf(p) + 1, 0, c); curPage = c.id; save(); render(); }
  function toMarkdown(p) {
    var P = window.__Notes.plain, n = 0;
    return '# ' + (p.icon ? p.icon + ' ' : '') + (p.title || 'Untitled') + '\n\n' + p.blocks.map(function (b) {
      var pad = new Array((b.lv || 0) + 1).join('  '), t = P(b.html || ''); n = b.t === 'num' ? n + 1 : 0;
      return pad + ({ h1: '# ' + t, h2: '## ' + t, h3: '### ' + t, todo: '- [' + (b.checked ? 'x' : ' ') + '] ' + t, bullet: '- ' + t, num: n + '. ' + t, toggle: '- ' + t, quote: '> ' + t, callout: '> ' + (b.icon || '💡') + ' ' + t, code: '```\n' + t + '\n```', divider: '---', table: (b.rows || []).map(function (r, i) { return '| ' + r.map(P).join(' | ') + ' |' + (i ? '' : '\n|' + r.map(function () { return ' --- '; }).join('|') + '|'); }).join('\n'), page: '[' + ((pageById(b.ref) || {}).title || 'Page') + ']', link: '[' + ((pageById(b.ref) || {}).title || 'Page') + ']', image: '![image]', toc: '' }[b.t] || t);
    }).join('\n');
  }
  /* small floating menus for the page chrome */
  var pop = el('div', 'h-pop'); pop.hidden = true; root.appendChild(pop);
  function openPop(anchor, html, onClick, wide) {
    pop.innerHTML = html; pop.hidden = false; pop.classList.toggle('is-wide', !!wide);
    var r = anchor.getBoundingClientRect(), rr = root.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(8, Math.min(r.right - rr.left - pw, rr.width - pw - 8)); if (r.left - rr.left + pw < rr.width - 8 && anchor.closest('.h-side,.h-phead,.h-cover')) left = r.left - rr.left;
    var top = r.bottom - rr.top + 6; if (top + ph > rr.height - 8) top = Math.max(8, r.top - rr.top - ph - 6);
    pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.onclick = onClick;
    var g = G(); if (g && !calm.matches) g.fromTo(pop, { y: -4, opacity: 0 }, { y: 0, opacity: 1, duration: .18 });
  }
  function closePop() { pop.hidden = true; pop.onclick = null; }
  document.addEventListener('mousedown', function (e) { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('[data-pagemenu],[data-pmenu],[data-icon-pick],[data-cover-pick],[data-trash],[data-tmenu],[data-lmenu],[data-lsmenu]')) closePop(); }, true);
  function pageMenu(anchor, p) {
    var w = editor ? editor.words() : { words: 0, chars: 0 };
    openPop(anchor, '<div class="h-fonts">' + [['serif', 'Ag', 'Book'], ['sans', 'Ag', 'Clean'], ['mono', 'Ag', 'Mono']].map(function (f) { return '<button type="button" data-font="' + f[0] + '" aria-pressed="' + ((p.font || 'serif') === f[0]) + '" class="font-' + f[0] + '"><b>' + f[1] + '</b><small>' + f[2] + '</small></button>'; }).join('') + '</div>' +
      tg('small', 'Small text', p.small) + tg('full', 'Full width', p.full) + tg('quiet', 'Quiet writing', p.quiet, 'Fades everything but the line you are on') +
      '<hr><button type="button" class="h-pop__i" data-pm="dup">⧉ Duplicate</button><button type="button" class="h-pop__i" data-pm="md">⎘ Copy as Markdown</button><button type="button" class="h-pop__i" data-pm="dl">⤓ Download .md</button><button type="button" class="h-pop__i is-danger" data-pm="trash">🗑 Move to Trash</button>' +
      '<hr><small class="h-pop__foot">' + w.words + ' words · ' + Math.max(1, Math.round(w.words / 200)) + ' min read<br>Created ' + new Date(p.created || Date.now()).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }) + '</small>', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.font) { p.font = b.dataset.font; save(); render(); pageMenu($('[data-pagemenu]', main), p); return; }
      if (b.dataset.tg) { p[b.dataset.tg] = !p[b.dataset.tg]; save(); render(); pageMenu($('[data-pagemenu]', main), p); return; }
      if (b.dataset.pm === 'dup') { closePop(); dupPage(p.id); }
      if (b.dataset.pm === 'md') { var md = toMarkdown(p); try { navigator.clipboard.writeText(md).then(function () { toastUndo('Copied as Markdown.'); }, function () { toastUndo('Could not reach the clipboard here.'); }); } catch (er) { toastUndo('Could not reach the clipboard here.'); } closePop(); }
      if (b.dataset.pm === 'dl') { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toMarkdown(p)], { type: 'text/markdown' })); a.download = (p.title || 'Untitled').replace(/[\\/:*?"<>|]+/g, '') + '.md'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 1000); closePop(); }
      if (b.dataset.pm === 'trash') { closePop(); trashPage(p.id); }
    });
  }
  function tg(k, name, on, sub) { return '<button type="button" class="h-pop__tg" data-tg="' + k + '" aria-pressed="' + !!on + '"><span><b>' + name + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><i></i></button>'; }
  function iconPicker(anchor, p) {
    openPop(anchor, '<div class="h-pop__head"><b>Icon</b><span><button type="button" data-ic-rand>Random</button>' + (p.icon ? '<button type="button" data-ic-x>Remove</button>' : '') + '</span></div><div class="h-emojigrid">' + EMOJI.map(function (e) { return '<button type="button" data-ic="' + e + '">' + e + '</button>'; }).join('') + '</div>', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ic) p.icon = b.dataset.ic; else if (b.hasAttribute('data-ic-rand')) p.icon = EMOJI[Math.floor(Math.random() * EMOJI.length)]; else if (b.hasAttribute('data-ic-x')) p.icon = ''; else return;
      p.updated = Date.now(); save(); closePop(); render();
    }, true);
  }
  function coverPicker(anchor, p) {
    openPop(anchor, '<div class="h-pop__head"><b>Cover</b><span><button type="button" data-cv-up>Upload</button>' + (p.cover ? '<button type="button" data-cv-x>Remove</button>' : '') + '</span></div><small class="h-pop__sec">From the Living Tree</small><div class="h-covers">' +
      COVERS.filter(function (c) { return c[1] === 'paint'; }).map(function (c, k) { return '<button type="button" data-cv="' + COVERS.indexOf(c) + '" style="' + coverStyle({ k: c[1], v: c[2] }) + '"><span>' + c[0] + '</span></button>'; }).join('') + '</div><small class="h-pop__sec">Colours</small><div class="h-covers">' +
      COVERS.filter(function (c) { return c[1] === 'grad'; }).map(function (c) { return '<button type="button" data-cv="' + COVERS.indexOf(c) + '" style="' + coverStyle({ k: c[1], v: c[2] }) + '"><span>' + c[0] + '</span></button>'; }).join('') + '</div>', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cv != null) { var c = COVERS[+b.dataset.cv]; p.cover = { k: c[1], v: c[2] }; }
      else if (b.hasAttribute('data-cv-x')) p.cover = null;
      else if (b.hasAttribute('data-cv-up')) { var inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = function () { var f = inp.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { var im = new Image(); im.onload = function () { var s2 = Math.min(1, 1600 / im.width), c2 = document.createElement('canvas'); c2.width = Math.round(im.width * s2); c2.height = Math.round(im.height * s2); c2.getContext('2d').drawImage(im, 0, 0, c2.width, c2.height); p.cover = { k: 'img', v: c2.toDataURL('image/jpeg', .82) }; save(); render(); }; im.src = r.result; }; r.readAsDataURL(f); }; inp.click(); closePop(); return; }
      else return;
      p.updated = Date.now(); save(); closePop(); render();
    }, true);
  }
  function treeMenu(anchor, p) {
    openPop(anchor, '<button type="button" class="h-pop__i" data-tm="fav">' + (p.fav ? '★ Remove from favourites' : '☆ Add to favourites') + '</button><button type="button" class="h-pop__i" data-tm="child">+ Add a page inside</button><button type="button" class="h-pop__i" data-tm="dup">⧉ Duplicate</button><button type="button" class="h-pop__i is-danger" data-tm="trash">🗑 Move to Trash</button>', function (e) {
      var b = e.target.closest('button'); if (!b) return; closePop();
      if (b.dataset.tm === 'fav') { p.fav = !p.fav; save(); render(); }
      if (b.dataset.tm === 'child') newPage({ parent: p.id });
      if (b.dataset.tm === 'dup') dupPage(p.id);
      if (b.dataset.tm === 'trash') trashPage(p.id);
    });
  }
  function trashList(anchor) {
    var T = S.pages.filter(function (p) { return p.trashed; });
    openPop(anchor, '<div class="h-pop__head"><b>Trash</b></div>' + (T.length ? T.map(function (p) { return '<div class="h-trashrow"><span>' + (p.icon || '📄') + ' ' + esc(p.title || 'Untitled') + '</span><button type="button" data-rs="' + p.id + '" title="Restore">↺</button><button type="button" data-rm="' + p.id + '" title="Delete for ever">✕</button></div>'; }).join('') : '<small class="h-pop__foot">Trash is empty.</small>'), function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.rs) { var p = pageById(b.dataset.rs); delete p.trashed; if (p.parent && (!pageById(p.parent) || pageById(p.parent).trashed)) p.parent = null; curPage = p.id; save(); closePop(); render(); }
      if (b.dataset.rm) { S.pages.splice(S.pages.indexOf(pageById(b.dataset.rm)), 1); save(); trashList(anchor); render(); }
    });
  }
  /* quick find (Ctrl/Cmd K) */
  var finder = el('div', 'h-finder', '<div class="h-finder__box"><div class="h-finder__in"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input placeholder="Search pages and tasks…" aria-label="Search"></div><div class="h-finder__list" role="listbox"></div><small class="h-finder__foot">↑↓ to move · Enter to open · Esc to close</small></div>');
  finder.hidden = true; root.appendChild(finder);
  var fIdx = 0, fItems = [];
  function openFinder() { finder.hidden = false; var i = $('input', finder); i.value = ''; findList(''); setTimeout(function () { i.focus(); }, 20); }
  function closeFinder() { finder.hidden = true; }
  function findList(q) {
    q = q.toLowerCase().trim(); var P = window.__Notes.plain;
    fItems = live().map(function (p) { var body = (p.blocks || []).map(function (b) { return P(b.html || ''); }).join(' '), hit = !q || (p.title || '').toLowerCase().indexOf(q) >= 0 ? '' : body.toLowerCase().indexOf(q) >= 0 ? body.substr(Math.max(0, body.toLowerCase().indexOf(q) - 30), 80) : null; return hit === null ? null : { k: 'page', id: p.id, ico: p.icon || '📄', name: p.title || 'Untitled', sub: hit || (p.parent ? (pageById(p.parent) || {}).title || '' : 'Page'), t: p.updated || 0 }; }).filter(Boolean)
      .concat(S.tasks.filter(function (t) { return !q || t.title.toLowerCase().indexOf(q) >= 0; }).map(function (t) { return { k: 'task', id: t.id, ico: t.done ? '✓' : '○', name: t.title, sub: 'Task' + (t.due ? ' · ' + dlabel(t.due) : ''), t: t.created || 0 }; }))
      .sort(function (a, b) { return b.t - a.t; }).slice(0, 14);
    fIdx = 0; paintFinder(q);
  }
  function paintFinder(q) { $('.h-finder__list', finder).innerHTML = fItems.length ? fItems.map(function (it, k) { return '<button type="button" role="option" data-fi="' + k + '" aria-selected="' + (k === fIdx) + '"><span>' + esc(it.ico) + '</span><b>' + esc(it.name) + '</b><small>' + esc(it.sub) + '</small></button>'; }).join('') : '<p class="h-empty">Nothing matches “' + esc(q) + '”.</p>'; }
  function pickFinder() { var it = fItems[fIdx]; if (!it) return; closeFinder(); if (it.k === 'page') { S.view = 'pages'; curPage = it.id; save(); render(); } else { openDrawer(it.id); } }
  finder.addEventListener('input', function (e) { findList(e.target.value); });
  finder.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!fItems.length) return; fIdx = (fIdx + (e.key === 'ArrowDown' ? 1 : -1) + fItems.length) % fItems.length; paintFinder(); var c = $('[aria-selected="true"]', finder); c && c.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); pickFinder(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeFinder(); } });
  finder.addEventListener('click', function (e) { if (e.target === finder) { closeFinder(); return; } var b = e.target.closest('[data-fi]'); if (b) { fIdx = +b.dataset.fi; pickFinder(); } });
  /* page chrome events */
  main.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset, p = S.view === 'pages' ? pageById(curPage) : null;
    if (d.tree) { openTree[d.tree] = !openTree[d.tree]; save(); render(); return; }
    if (d.addchild) { newPage({ parent: d.addchild }); return; }
    if (d.pmenu) { treeMenu(b, pageById(d.pmenu)); return; }
    if (b.hasAttribute('data-newpage')) { newPage(); return; }
    if (b.hasAttribute('data-trash')) { trashList(b); return; }
    if (b.hasAttribute('data-find')) { openFinder(); return; }
    if (!p) return;
    if (b.hasAttribute('data-fav')) { p.fav = !p.fav; save(); render(); return; }
    if (b.hasAttribute('data-pagemenu')) { pageMenu(b, p); return; }
    if (b.hasAttribute('data-icon-pick')) { iconPicker(b, p); return; }
    if (b.hasAttribute('data-cover-pick')) { coverPicker(b, p); return; }
    if (b.hasAttribute('data-cover-x')) { p.cover = null; save(); render(); return; }
    if (d.tpl != null) { useTemplate(+d.tpl); return; }
    if (d.jumpH) { var h = main.querySelector('[data-id="' + d.jumpH + '"]'); if (h) { h.scrollIntoView({ behavior: 'smooth', block: 'center' }); h.classList.add('is-flash'); setTimeout(function () { h.classList.remove('is-flash'); }, 1200); } return; }
  });

  /* ---------------- render ---------------- */
  function render() {
    syncLinks(); setMeta();
    main.dataset.view = S.view;
    var stage = S.view === 'week' ? viewWeek() : S.view === 'pages' ? viewPages() : viewList(), side = $('.h-side', main), sc = side ? side.scrollTop : 0;
    main.innerHTML = '<div class="h-pages">' + sideHTML() + stage + (S.view === 'list' ? '<button type="button" class="h-fab" data-fab aria-label="Add a task" title="Add a task">' + I.plus + '</button>' : '') + '</div>';
    var s2 = $('.h-side', main); if (s2) s2.scrollTop = sc;
    if (S.view === 'pages') mountPage(); else if (editor) { editor.destroy(); editor = null; }
  }

  function closeSlash() {}

  /* ================================================================
     Task drawer (properties + notes)
     ================================================================ */
  var drawerId = null;
  var drEditor = null;
  var moreOpen = false;
  function openDrawer(id, quiet) {
    var t = byId(id); if (!t) return; drawerId = id; t.blocks = t.blocks || [];
    var banks = (BANKS[t.subj] || []).concat(Object.keys(BANKS).filter(function (s) { return s !== t.subj; }).reduce(function (a, s) { return a.concat(BANKS[s]); }, []));
    var p = bankProgress(t);
    drawer.innerHTML = '<div class="h-dr" style="--c:' + scol(t.subj) + '"><div class="h-dr__ribbon"></div>' +
      '<div class="h-dr__top">' + check(t) + '<button type="button" class="h-star h-star--dr' + (t.star ? ' is-on' : '') + '" data-star="' + t.id + '" aria-pressed="' + !!t.star + '" aria-label="' + (t.star ? 'Unstar' : 'Star') + ' task">' + I.star + '</button><button type="button" class="hollow__seal hollow__seal--sm" data-drclose aria-label="Close task">' + I.close + '</button></div>' +
      '<h2 class="h-dr__title" contenteditable="true" spellcheck="true" data-ttitle data-ph="Task name">' + esc(t.title) + '</h2>' +
      '<textarea class="h-dr__det" data-prop="notes" rows="1" placeholder="Add details" aria-label="Details">' + esc(t.notes || '') + '</textarea>' +
      '<details class="h-more" data-more' + (moreOpen ? ' open' : '') + '><summary>More options</summary><div class="h-props">' +
        prop('List', '<select data-prop="list">' + S.lists.map(function (L) { return '<option value="' + L.id + '"' + (t.list === L.id ? ' selected' : '') + '>' + esc(L.name) + '</option>'; }).join('') + '</select>') +
        prop('Subject', '<select data-prop="subj"><option value="">None</option>' + SUBJ.map(function (s) { return '<option' + (t.subj === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>') +
        prop('Date', '<input type="date" data-prop="due" value="' + (t.due || '') + '"><input type="time" data-prop="time" value="' + (t.time || '') + '" aria-label="Time"><span class="h-quick"><button type="button" data-qd="0">Today</button><button type="button" data-qd="1">Tomorrow</button><button type="button" data-qd="x">Clear</button></span>') +
        prop('Repeat', '<select data-prop="rep"><option value="">Does not repeat</option>' + Object.keys(REP).map(function (k) { return '<option value="' + k + '"' + (t.rep === k ? ' selected' : '') + '>' + REP[k] + '</option>'; }).join('') + '</select>' + (t.rep ? '<small class="h-note">When you finish it, the next one appears by itself.</small>' : '')) +
        prop('Priority', '<span class="h-seg">' + [0, 1, 2, 3].map(function (n) { return '<button type="button" data-pri="' + n + '" aria-pressed="' + ((t.pri || 0) === n) + '">' + (n ? '<span class="h-pri h-pri--' + n + '">' + I.flag + '</span>' + ['', 'Low', 'Medium', 'High'][n] : 'None') + '</button>'; }).join('') + '</span>') +
        prop('Test bank', '<select data-prop="bank"><option value="">Not linked</option>' + banks.map(function (b) { return '<option value="' + b.id + '"' + (t.bank && t.bank.id === b.id ? ' selected' : '') + '>' + b.name + '</option>'; }).join('') + '</select>' + (t.bank ? '<label class="h-inl">Goal <input type="number" min="1" max="500" data-prop="bankn" value="' + t.bank.n + '"> questions</label><div class="h-prog"><i style="width:' + Math.round(p.got / p.n * 100) + '%"></i></div><small class="h-note">' + p.got + ' answered since you linked it. It ticks itself when you reach the goal.</small><button type="button" class="h-btn h-btn--ghost" data-openbank="' + t.bank.id + '">' + I.bank + 'Open the bank</button>' : '')) +
        prop('Focus', '<label class="h-inl">Plan <input type="number" min="0" max="600" step="5" data-prop="mins" value="' + (t.mins || '') + '" placeholder="0"> min</label><span class="h-note">' + (t.focused || 0) + ' min focused so far</span>' + (t.done ? '' : '<button type="button" class="h-btn" data-focus="' + t.id + '">' + I.play + 'Focus on this</button>')) +
      '</div></details>' +
      '<h4 class="h-dr__h">Subtasks</h4><ul class="h-dr__subs">' + (t.subs || []).map(function (x) { return '<li class="h-sub' + (x.done ? ' is-done' : '') + '">' + subCheck(t, x) + '<input data-subedit="' + x.id + '" value="' + esc(x.title) + '" aria-label="Subtask"><button type="button" class="h-ra h-ra--x" data-subdel="' + t.id + ':' + x.id + '" aria-label="Remove subtask" title="Remove">' + I.close + '</button></li>'; }).join('') + '</ul>' +
      '<form class="h-subform" data-subform autocomplete="off"><span aria-hidden="true">' + I.plus + '</span><input data-subadd placeholder="Add a subtask" aria-label="Add a subtask"></form>' +
      '<h4 class="h-dr__h">Notes and steps</h4><div class="h-dr__doc" data-drdoc></div>' +
      '<div class="h-dr__foot"><button type="button" class="h-btn h-btn--danger" data-del="' + t.id + '">' + I.trash + 'Delete task</button><small>Created ' + new Date(t.created || Date.now()).toLocaleDateString('en', { day: 'numeric', month: 'short' }) + '</small></div></div>';
    drawer.hidden = false; root.classList.add('has-drawer');
    if (drEditor) drEditor.destroy();
    drEditor = window.__Notes.mount($('[data-drdoc]', drawer), t, { placeholder: 'Add notes, or / for steps and more', onChange: function () { save(); refreshRowSoon(); }, pages: function () { return live(); }, tasks: function () { return S.tasks.filter(function (x) { return x.id !== t.id; }); }, page: function (id) { return pageById(id); }, openPage: function (id) { closeDrawer(); S.view = 'pages'; curPage = id; render(); }, openRef: function (ref) { var k = ref.split(':'); if (k[0] === 'page') { closeDrawer(); S.view = 'pages'; curPage = k[1]; render(); } else openDrawer(k[1]); } });
    var det = $('[data-prop="notes"]', drawer); if (det) fitArea(det);
    var mo = $('[data-more]', drawer); if (mo) mo.addEventListener('toggle', function () { moreOpen = mo.open; });
    var g = G(); if (!quiet && g && !calm.matches) g.fromTo(drawer, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: .4, ease: 'power3.out' });
  }
  function fitArea(a) { a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px'; }
  function prop(name, body) { return '<div class="h-prop"><span class="h-prop__k">' + name + '</span><div class="h-prop__v">' + body + '</div></div>'; }
  function closeDrawer() { drawer.hidden = true; drawerId = null; root.classList.remove('has-drawer'); render(); }
  var rowT = 0;
  function refreshRowSoon() { clearTimeout(rowT); rowT = setTimeout(function () { if (S.view !== 'pages') { var pp = $('.h-paper', main), sc = pp ? pp.scrollTop : 0; render(); pp = $('.h-paper', main); if (pp) pp.scrollTop = sc; } }, 400); }
  drawer.addEventListener('input', function (e) {
    var t = byId(drawerId); if (!t) return;
    if (e.target.hasAttribute('data-ttitle')) { t.title = e.target.innerText.trim(); save(); refreshRowSoon(); }
    if (e.target.dataset.prop === 'bankn') { var n = parseInt(e.target.value, 10); if (n > 0 && t.bank) { t.bank.n = n; save(); refreshRowSoon(); } }
    if (e.target.dataset.prop === 'mins') { t.mins = parseInt(e.target.value, 10) || 0; save(); refreshRowSoon(); }
    if (e.target.dataset.prop === 'notes') { t.notes = e.target.value; fitArea(e.target); save(); refreshRowSoon(); }
    if (e.target.dataset.subedit) { var x = (t.subs || []).filter(function (y) { return y.id === e.target.dataset.subedit; })[0]; if (x) { x.title = e.target.value; save(); refreshRowSoon(); } }
  });
  drawer.addEventListener('submit', function (e) {
    if (!e.target.hasAttribute('data-subform')) return; e.preventDefault(); var t = byId(drawerId), inp = $('[data-subadd]', drawer), v = inp.value.trim(); if (!t || !v) return;
    t.subs = t.subs || []; t.subs.push({ id: uid(), title: v }); save(); openDrawer(t.id, true); render(); var i2 = $('[data-subadd]', drawer); if (i2) i2.focus();
  });
  drawer.addEventListener('keydown', function (e) {
    if (e.target.dataset && e.target.dataset.subedit && e.key === 'Enter') { e.preventDefault(); var i3 = $('[data-subadd]', drawer); if (i3) i3.focus(); return; } if (e.target.hasAttribute('data-ttitle') && e.key === 'Enter') { e.preventDefault(); if (drEditor) drEditor.focusStart(); } });
  drawer.addEventListener('change', function (e) {
    var t = byId(drawerId); if (!t) return; var pr = e.target.dataset.prop;
    if (pr === 'subj') { t.subj = e.target.value || null; save(); openDrawer(t.id, true); render(); }
    if (pr === 'due') { t.due = e.target.value || null; save(); render(); }
    if (pr === 'time') { t.time = e.target.value || null; save(); render(); }
    if (pr === 'rep') { t.rep = e.target.value || null; if (t.rep && !t.due) t.due = dkey(today()); save(); openDrawer(t.id, true); render(); }
    if (pr === 'list') { t.list = e.target.value; save(); render(); }
    if (pr === 'bank') { var id = e.target.value; t.bank = id ? { id: id, n: (t.bank && t.bank.n) || 20, base: answered(id) } : null; if (id && !t.subj) { for (var s in BANKS) if (BANKS[s].some(function (b) { return b.id === id; })) t.subj = s; } save(); openDrawer(t.id, true); render(); }
  });
  drawer.addEventListener('click', function (e) {
    var t = byId(drawerId), b = e.target.closest('button'); if (!t || !b) return;
    if (b.hasAttribute('data-drclose')) { closeDrawer(); return; }
    if (b.dataset.qd) { t.due = b.dataset.qd === 'x' ? null : dkey(addDays(today(), +b.dataset.qd)); save(); openDrawer(t.id, true); render(); return; }
    if (b.dataset.pri) { t.pri = +b.dataset.pri; save(); openDrawer(t.id, true); render(); return; }
    if (b.dataset.openbank) { openBank(b.dataset.openbank); return; }
  });
  function openBank(id) { close(true); setTimeout(function () { location.hash = '#bank-' + id; }, 360); }

  /* ================================================================
     Events
     ================================================================ */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button,[data-open]'); if (!b) return; var d = b.dataset;
    if (b.hasAttribute('data-close')) { close(); return; }
    if (d.star) { var ts = byId(d.star); if (ts) { ts.star = !ts.star; ts.starAt = ts.star ? Date.now() : null; save(); if (ts.star) burst(b, '#e3a73a', 8); render(); if (drawerId === ts.id) openDrawer(ts.id, true); } return; }
    if (d.subdone) { var sp = d.subdone.split(':'), tt = byId(sp[0]), sx = tt && (tt.subs || []).filter(function (y) { return y.id === sp[1]; })[0]; if (sx) { sx.done = !sx.done; save(); b.classList.toggle('is-done', sx.done); b.setAttribute('aria-pressed', String(sx.done)); var li = b.closest('.h-sub'); if (li) li.classList.toggle('is-done', sx.done); if (sx.done) burst(b, scol(tt.subj), 8); setTimeout(function () { if (drawerId === tt.id) openDrawer(tt.id, true); refreshRowSoon(); }, 300); if (sx.done && tt.subs.every(function (y) { return y.done; }) && !tt.done) toastUndo('Every step is done. Tick the task too?', function () { toggleDone(tt.id, $('[data-done="' + tt.id + '"]', main) || b); }, 'Tick it'); } return; }
    if (d.subdel) { var sq = d.subdel.split(':'), tq = byId(sq[0]); if (tq) { tq.subs = (tq.subs || []).filter(function (y) { return y.id !== sq[1]; }); save(); openDrawer(tq.id, true); render(); } return; }
    if (d.tmenu) { taskMenu(b, byId(d.tmenu)); return; }
    if (b.hasAttribute('data-fab')) { newInline(); return; }
    if (d.lsmenu) { sideListMenu(b, listById(d.lsmenu)); return; }
    if (b.hasAttribute('data-lmenu')) { listMenu(b); return; }
    if (b.hasAttribute('data-newlist')) { var L = { id: uid(), name: 'New list', c: LC[S.lists.length % LC.length] }; S.lists.push(L); S.view = 'list'; S.listId = L.id; save(); render(); setTimeout(function () { var h = $('[data-ltitle]', main); if (h) { h.focus(); var r = document.createRange(); r.selectNodeContents(h); var sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); } }, 30); return; }
    if (d.nd != null) { var nk = dkey(addDays(today(), +d.nd)); compose.due = compose.due === nk ? null : nk; paintCompose(); return; }
    if (b.hasAttribute('data-nstar')) { compose.star = !compose.star; paintCompose(); return; }
    if (b.hasAttribute('data-newgo')) { var ni = $('[data-add-in]', main); if (ni) { b.closest('.h-new').classList.add('is-on'); if (ni.value.trim()) ni.form.requestSubmit(); else ni.focus(); } return; }
    if (d.go) { S.view = d.go; if (d.lid != null) S.listId = d.lid || null; save(); closePop(); render(); var pp = $('.h-paper', main); if (pp) pp.scrollTop = 0; return; }
    if (d.done) { toggleDone(d.done, b); return; }
    if (d.focus) { var t = byId(d.focus); if (t) focusOn(t); return; }
    if (d.del) { delTask(d.del); return; }
    if (d.open && !e.target.closest('[contenteditable]')) { openDrawer(d.open); return; }
    if (d.filter != null && (b.classList.contains('h-filter') || b.classList.contains('h-tf__b'))) { S.filter = d.filter || null; save(); render(); return; }
    if (d.group) { openGroups[d.group] = b.getAttribute('aria-expanded') !== 'true'; render(); return; }
    if (d.open && b.classList.contains('h-sub__t')) { openDrawer(d.open); return; }
    if (d.wk != null) { weekOff = d.wk === '0' ? 0 : weekOff + (+d.wk); render(); return; }
    if (d.dayadd) { quickDay(d.dayadd, b); return; }
    if (d.page) { S.view = 'pages'; curPage = d.page; save(); closePop(); render(); return; }
  });
  main.addEventListener('submit', function (e) {
    if (!e.target.hasAttribute('data-add')) return; e.preventDefault();
    var inp = $('[data-add-in]', e.target), det = $('[data-add-det]', e.target), v = inp.value.trim(); if (!v) { inp.focus(); return; }
    var q = parseQuick(v); if (!q.due && compose.due) q.due = compose.due; q.star = compose.star || S.listId === '*'; q.notes = det.value.trim();
    q.list = S.listId && S.listId !== '*' ? S.listId : homeList();
    compose = { due: null, star: false }; addTask(q);
    setTimeout(function () { var i2 = $('[data-add-in]', main); if (i2) { i2.focus(); i2.closest('.h-new').classList.add('is-on'); } }, 0);
  });
  main.addEventListener('input', function (e) {
    if (e.target.hasAttribute('data-add-in')) {
      var q = parseQuick(e.target.value), bits = [];
      if (q.subj) bits.push(chipSubj(q.subj)); if (q.due) bits.push('<span class="h-chip is-today">' + I.cal + dlabel(q.due) + '</span>'); if (q.pri) bits.push(chipPri(q.pri) + '<span class="h-chip">Priority ' + ['', 'low', 'medium', 'high'][q.pri] + '</span>');
      if (q.q && q.subj && BANKS[q.subj]) bits.push('<span class="h-chip h-chip--bank">' + I.bank + q.q + ' questions in the bank</span>'); if (q.mins) bits.push('<span class="h-chip">' + I.clock + q.mins + ' min</span>');
      $('[data-parse]', main).innerHTML = e.target.value.trim() && bits.length ? '<small>I understood</small>' + bits.join('') : '';
    }
    if (e.target.hasAttribute('data-ltitle')) { var Lc = listById(S.listId); if (Lc) { Lc.name = e.target.innerText.trim() || 'Untitled list'; save(); $$('[data-lid="' + Lc.id + '"] b', main).forEach(function (s3) { s3.textContent = Lc.name; }); } }
    if (e.target.hasAttribute('data-ptitle')) { var p = pageById(curPage); if (p) { p.title = e.target.innerText.trim(); p.updated = Date.now(); save(); $$('[data-page="' + p.id + '"] b', main).forEach(function (s2) { s2.textContent = p.title || 'Untitled'; }); var cr = $('.h-crumbs > span', main); if (cr) cr.textContent = (p.icon || '📄') + ' ' + (p.title || 'Untitled'); } }
  });
  function paintCompose() {
    var dt = dkey(today()), f = $('.h-new', main); if (!f) return; f.classList.add('is-on');
    $$('[data-nd]', f).forEach(function (c) { c.setAttribute('aria-pressed', String(compose.due === dkey(addDays(today(), +c.dataset.nd)))); });
    var pk = $('[data-nd-pick]', f); pk.value = compose.due || ''; pk.parentNode.classList.toggle('is-on', !!compose.due && compose.due !== dt && compose.due !== dkey(addDays(today(), 1)));
    $('[data-nstar]', f).setAttribute('aria-pressed', String(compose.star || S.listId === '*'));
    var i = $('[data-add-in]', f); if (i) i.focus();
  }
  main.addEventListener('change', function (e) { if (e.target.hasAttribute('data-nd-pick')) { compose.due = e.target.value || null; paintCompose(); } });
  main.addEventListener('focusin', function (e) { var f = e.target.closest && e.target.closest('.h-new'); if (f && e.target.hasAttribute('data-add-in') && f.dataset.armed) f.classList.add('is-on'); });
  main.addEventListener('pointerdown', function (e) { var f = e.target.closest('.h-new'); if (f) { f.dataset.armed = '1'; f.classList.add('is-on'); } }, true);
  main.addEventListener('focusout', function (e) { var f = e.target.closest && e.target.closest('.h-new'); if (!f) return; setTimeout(function () { if (!f.contains(document.activeElement) && !$('[data-add-in]', f).value && !$('[data-add-det]', f).value && !compose.due && !compose.star) f.classList.remove('is-on'); }, 150); });
  main.addEventListener('keydown', function (e) {
    if (e.target.hasAttribute('data-ltitle') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); return; }
    if (e.target.hasAttribute('data-add-in') && e.key === 'Escape' && $('.h-new.is-on', main)) { e.stopPropagation(); e.target.value = ''; compose = { due: null, star: false }; $('.h-new', main).classList.remove('is-on'); e.target.blur(); }
  }, true);
  main.addEventListener('keydown', function (e) { if (e.target.hasAttribute('data-ptitle') && (e.key === 'Enter' || e.key === 'ArrowDown')) { e.preventDefault(); var st = $('[data-starts]', main); if (st) st.remove(); if (editor) editor.focusStart(); } });

  function addTask(q, silent) {
    var t = { id: uid(), title: q.title, subj: q.subj, due: q.due, pri: q.pri, mins: q.mins || 0, created: Date.now(), blocks: [], subs: [], list: q.list || (S.listId && S.listId !== '*' ? S.listId : homeList()), notes: q.notes || '', star: !!q.star, starAt: q.star ? Date.now() : null };
    t.ord = Math.min.apply(null, S.tasks.map(function (x) { return x.ord || 0; }).concat([0])) - 1;
    if (q.q && q.subj && BANKS[q.subj]) { var bk = BANKS[q.subj][0]; t.bank = { id: bk.id, n: q.q, base: answered(bk.id) }; }
    S.tasks.push(t); save(); render();
    var row = $('[data-task="' + t.id + '"],[data-card="' + t.id + '"]', main), g = G();
    if (row && g && !calm.matches) g.fromTo(row, { y: -10, opacity: 0, scale: .98 }, { y: 0, opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.6)' });
    return t;
  }
  function quickDay(key, btn) {
    var box = el('form', 'h-dayform'); box.innerHTML = '<input placeholder="New task" aria-label="New task for ' + dlabel(key) + '">';
    btn.replaceWith(box); var inp = box.firstChild; inp.focus();
    function done(keep) { var v = inp.value.trim(); if (keep && v) { var q = parseQuick(v); q.due = key; addTask(q); } else render(); }
    box.addEventListener('submit', function (e) { e.preventDefault(); done(true); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (document.contains(inp)) done(true); }, 120); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); inp.value = ''; done(false); } });
  }
  function toggleDone(id, btn) {
    var t = byId(id); if (!t) return; t.done = !t.done; t.doneAt = t.done ? Date.now() : null; t.auto = false;
    var spawned = null;
    if (t.done && t.rep && !t.repNext) { spawned = JSON.parse(JSON.stringify(t)); spawned.id = uid(); spawned.done = false; spawned.doneAt = null; spawned.focused = 0; spawned.star = t.star; spawned.due = nextDue(t); spawned.created = Date.now(); spawned.subs = (spawned.subs || []).map(function (x) { return { id: uid(), title: x.title }; }); (spawned.blocks || []).forEach(function (b2) { if (b2.t === 'todo') b2.checked = false; }); if (spawned.bank) spawned.bank.base = answered(spawned.bank.id); delete spawned.repNext; t.repNext = spawned.id; S.tasks.push(spawned); }
    if (!t.done && t.repNext) { var nx = byId(t.repNext); if (nx && !nx.done) S.tasks.splice(S.tasks.indexOf(nx), 1); delete t.repNext; }
    if (t.done && S.active && S.active.id === t.id) { syncLinks(); S.active = null; }
    save();
    if (t.done) { burst(btn, scol(t.subj), 14); paintFruit(t.id); }
    else paintFruit();
    var row = btn.closest('.h-r,.h-card'); if (row) row.classList.toggle('is-done', t.done);
    btn.classList.toggle('is-done', t.done); btn.setAttribute('aria-pressed', String(t.done));
    setTimeout(function () { var pp = $('.h-paper', main), sc = pp ? pp.scrollTop : 0; render(); pp = $('.h-paper', main); if (pp) pp.scrollTop = sc; if (drawerId === id) openDrawer(id); }, t.done ? 650 : 0);
    if (t.done) toastUndo(spawned ? 'Done. The next one is ' + (/^(Today|Tomorrow)$/.test(dlabel(spawned.due)) ? dlabel(spawned.due).toLowerCase() : 'on ' + dlabel(spawned.due)) + '.' : 'Done. Nice work.', function () { t.done = false; t.doneAt = null; if (t.repNext) { var nx2 = byId(t.repNext); if (nx2) S.tasks.splice(S.tasks.indexOf(nx2), 1); delete t.repNext; } save(); render(); });
  }
  function delTask(id) {
    var t = byId(id); if (!t) return; var i = S.tasks.indexOf(t); S.tasks.splice(i, 1); if (S.active && S.active.id === id) S.active = null; save();
    if (drawerId === id) closeDrawer(); else render(); paintFruit();
    toastUndo('Task deleted.', function () { S.tasks.splice(i, 0, t); save(); render(); paintFruit(); });
  }
  /* drag cards between days (pointer based, works with touch) */
  var drag = null;
  main.addEventListener('pointerdown', function (e) {
    var card = e.target.closest('[data-card]'); if (!card || e.target.closest('[data-done]') || S.view !== 'week') return;
    drag = { id: card.dataset.card, card: card, sx: e.clientX, sy: e.clientY, on: false };
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on && Math.hypot(dx, dy) > 6) { drag.on = true; drag.ghost = drag.card.cloneNode(true); drag.ghost.className += ' is-ghost'; drag.ghost.style.width = drag.card.offsetWidth + 'px'; root.appendChild(drag.ghost); drag.card.classList.add('is-lifted'); }
    if (!drag.on) return; e.preventDefault();
    var rr = root.getBoundingClientRect(); drag.ghost.style.transform = 'translate(' + (e.clientX - rr.left - 20) + 'px,' + (e.clientY - rr.top - 18) + 'px) rotate(-3deg)';
    $$('.h-day', main).forEach(function (d) { var r = d.getBoundingClientRect(); d.classList.toggle('is-drop', e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom); });
    var tr = $('.h-tray', main); if (tr) { var r2 = tr.getBoundingClientRect(); tr.classList.toggle('is-drop', e.clientY >= r2.top && e.clientY <= r2.bottom && e.clientX >= r2.left && e.clientX <= r2.right); }
  }, { passive: false });
  addEventListener('pointerup', function () {
    if (!drag) return; var d = drag; drag = null; if (!d.on) return;
    d.ghost.remove(); var tgt = $('.h-day.is-drop', main), tray = $('.h-tray.is-drop', main), t = byId(d.id);
    if (t && (tgt || tray)) { t.due = tgt ? tgt.dataset.day : null; save(); }
    render();
    var row = $('[data-card="' + d.id + '"]', main), g = G(); if (row && g && !calm.matches) g.fromTo(row, { scale: 1.08 }, { scale: 1, duration: .4, ease: 'back.out(2)' });
  });

  /* little celebrations and messages */
  function burst(node, col, n) {
    if (calm.matches || !node) return; var r = node.getBoundingClientRect(), rr = root.getBoundingClientRect();
    for (var k = 0; k < n; k++) {
      var p = el('i', 'h-spark'); p.style.left = (r.left - rr.left + r.width / 2) + 'px'; p.style.top = (r.top - rr.top + r.height / 2) + 'px'; p.style.setProperty('--c', k % 3 ? col : '#e9c46a');
      var a = Math.PI * 2 * k / n + Math.random() * .4, d = 26 + Math.random() * 30; p.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px'); p.style.setProperty('--y', (Math.sin(a) * d).toFixed(0) + 'px');
      root.appendChild(p); setTimeout(function (q) { return function () { q.remove(); }; }(p), 700);
    }
  }
  var toastT = 0, toastFn = null, toastEl = $('[data-toast]', root);
  /* the round + : a fresh line at the top of the list, type and press Enter */
  function newInline() {
    var anchor = $('.h-tf', main); if (!anchor) return; var ex = $('.h-r--new', main); if (ex) { $('input', ex).focus(); return; }
    var ul = el('ul', 'h-rs h-rs--new', '<li class="h-r h-r--new"><div class="h-r__line"><span class="h-leaf" aria-hidden="true"><span></span></span><input data-new-in placeholder="New task" aria-label="New task" autocomplete="off"></div></li>');
    anchor.parentNode.insertBefore(ul, anchor.nextSibling);
    var inp = $('input', ul), gone = false, pp = $('.h-paper', main);
    if (pp && ul.getBoundingClientRect().top < pp.getBoundingClientRect().top + 40) pp.scrollTop = Math.max(0, anchor.offsetTop - 120);
    inp.focus({ preventScroll: true });
    function finish(again) {
      if (gone) return; gone = true; var v = inp.value.trim();
      if (v) { var q = parseQuick(v); if (S.listId === '*') q.star = true; q.list = S.listId && S.listId !== '*' ? S.listId : homeList(); var pp2 = $('.h-paper', main), sc = pp2 ? pp2.scrollTop : 0; addTask(q); pp2 = $('.h-paper', main); if (pp2) pp2.scrollTop = sc; if (again) newInline(); }
      else ul.remove();
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); inp.value = ''; finish(false); } });
    inp.addEventListener('blur', function () { setTimeout(function () { finish(false); }, 120); });
  }
  /* add subtasks right under the task, one after another */
  function subInline(t) {
    var li = $('[data-task="' + t.id + '"]', main); if (!li || t.done) { openDrawer(t.id); return; }
    var ul = $('.h-subs', li); if (!ul) { ul = el('ul', 'h-subs'); li.appendChild(ul); }
    var row = el('li', 'h-sub h-sub--new', '<span class="h-leaf h-leaf--sm" aria-hidden="true"><span></span></span><input placeholder="Subtask" aria-label="New subtask">');
    ul.appendChild(row); var inp = $('input', row), gone = false; inp.focus();
    function finish(again) {
      if (gone) return; gone = true; var v = inp.value.trim();
      if (v) { t.subs = t.subs || []; t.subs.push({ id: uid(), title: v }); save(); }
      var pp = $('.h-paper', main), sc = pp ? pp.scrollTop : 0; render(); pp = $('.h-paper', main); if (pp) pp.scrollTop = sc;
      if (again && v) subInline(t);
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); inp.value = ''; finish(false); } });
    inp.addEventListener('blur', function () { setTimeout(function () { finish(false); }, 80); });
  }
  function taskMenu(anchor, t) {
    if (!t) return;
    openPop(anchor, '<button type="button" class="h-pop__i" data-tm="sub">' + I.plus + 'Add a subtask</button>' +
      '<button type="button" class="h-pop__i" data-tm="star">' + I.star + (t.star ? 'Remove star' : 'Star it') + '</button>' +
      '<button type="button" class="h-pop__i" data-tm="today">' + I.cal + 'Do it today</button>' +
      '<hr><small class="h-pop__k">Move to</small>' + S.lists.map(function (L) { return '<button type="button" class="h-pop__i" data-tm="mv" data-to="' + L.id + '"><i class="h-ldot" style="--c:' + L.c + '"></i>' + esc(L.name) + (t.list === L.id ? '<span class="h-pop__ok">✓</span>' : '') + '</button>'; }).join('') +
      '<hr><button type="button" class="h-pop__i is-danger" data-tm="del">' + I.trash + 'Delete</button>', function (e) {
      var b = e.target.closest('[data-tm]'); if (!b) return; var k = b.dataset.tm; closePop();
      if (k === 'sub') subInline(t);
      else if (k === 'star') { t.star = !t.star; t.starAt = t.star ? Date.now() : null; save(); render(); }
      else if (k === 'today') { t.due = dkey(today()); save(); render(); }
      else if (k === 'mv') { t.list = b.dataset.to; save(); render(); toastUndo('Moved to ' + listById(t.list).name + '.'); }
      else if (k === 'del') delTask(t.id);
    });
  }
  function deleteList(L) {
    if (!L || S.lists.length < 2) return; var at = S.lists.indexOf(L), gone = S.tasks.filter(function (t) { return t.list === L.id; }), wasHere = S.listId === L.id;
    S.lists.splice(at, 1); S.tasks = S.tasks.filter(function (t) { return t.list !== L.id; }); if (wasHere) S.listId = null; save(); render();
    toastUndo('“' + L.name + '” deleted' + (gone.length ? ' with ' + gone.length + ' task' + (gone.length > 1 ? 's' : '') : '') + '.', function () { S.lists.splice(at, 0, L); S.tasks = S.tasks.concat(gone); if (wasHere) S.listId = L.id; save(); render(); });
  }
  /* the ⋯ next to a list in the sidebar, like the pages */
  function sideListMenu(anchor, L) {
    if (!L) return; var n = S.tasks.filter(function (t) { return t.list === L.id; }).length;
    openPop(anchor, '<button type="button" class="h-pop__i" data-sl="ren">Rename</button>' +
      '<small class="h-pop__k">Colour</small><div class="h-pop__dots">' + LC.map(function (c) { return '<button type="button" data-sl="c" data-v="' + c + '" style="--c:' + c + '" aria-label="Colour" aria-pressed="' + (L.c === c) + '"><i class="h-ldot"></i></button>'; }).join('') + '</div><hr>' +
      (S.lists.length > 1 ? '<button type="button" class="h-pop__i is-danger" data-sl="del">' + I.trash + 'Delete list' + (n ? ' and its ' + n + ' task' + (n > 1 ? 's' : '') : '') + '</button>' : '<small class="h-pop__foot">Your only list stays. Make another to delete this one.</small>'), function (e) {
      var b = e.target.closest('[data-sl]'); if (!b) return; var k = b.dataset.sl; closePop();
      if (k === 'c') { L.c = b.dataset.v; save(); render(); }
      else if (k === 'del') deleteList(L);
      else if (k === 'ren') { S.view = 'list'; S.listId = L.id; save(); render(); setTimeout(function () { var h = $('[data-ltitle]', main); if (h) { h.focus(); var r = document.createRange(); r.selectNodeContents(h); var sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); } }, 30); }
    });
  }
  function listMenu(anchor) {
    var real = S.listId && S.listId !== '*' ? listById(S.listId) : null, nDone = S.tasks.filter(function (t) { return t.done && inView(t); }).length;
    openPop(anchor, '<small class="h-pop__k">Sort by</small>' + SORTS.map(function (x) { return '<button type="button" class="h-pop__i" data-lm="sort" data-v="' + x[0] + '">' + x[1] + (S.sort === x[0] ? '<span class="h-pop__ok">✓</span>' : '') + '</button>'; }).join('') +
      (real ? '<hr><small class="h-pop__k">Colour</small><div class="h-pop__dots">' + LC.map(function (c) { return '<button type="button" data-lm="c" data-v="' + c + '" style="--c:' + c + '" aria-label="Colour" aria-pressed="' + (real.c === c) + '"><i class="h-ldot"></i></button>'; }).join('') + '</div>' +
        '<button type="button" class="h-pop__i" data-lm="ren">Rename list</button>' + (S.lists.length > 1 ? '<button type="button" class="h-pop__i is-danger" data-lm="dellist">Delete list</button>' : '') : '') +
      '<hr><button type="button" class="h-pop__i' + (nDone ? '' : ' is-off') + '" data-lm="clear"' + (nDone ? '' : ' disabled') + '>Delete all completed tasks' + (nDone ? ' (' + nDone + ')' : '') + '</button>', function (e) {
      var b = e.target.closest('[data-lm]'); if (!b) return; var k = b.dataset.lm; closePop();
      if (k === 'sort') { S.sort = b.dataset.v; save(); render(); }
      else if (k === 'c') { real.c = b.dataset.v; save(); render(); }
      else if (k === 'ren') { var h = $('[data-ltitle]', main); if (h) { h.focus(); var r = document.createRange(); r.selectNodeContents(h); var sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); } }
      else if (k === 'dellist') { deleteList(real); }
      else if (k === 'dellist-old') { var at = S.lists.indexOf(real), gone = S.tasks.filter(function (t) { return t.list === real.id; }); S.lists.splice(at, 1); S.tasks = S.tasks.filter(function (t) { return t.list !== real.id; }); S.listId = null; save(); render(); toastUndo('List deleted' + (gone.length ? ' with ' + gone.length + ' task' + (gone.length > 1 ? 's' : '') : '') + '.', function () { S.lists.splice(at, 0, real); S.tasks = S.tasks.concat(gone); S.listId = real.id; save(); render(); }); }
      else if (k === 'clear') { var old = S.tasks.filter(function (t) { return t.done && inView(t); }); S.tasks = S.tasks.filter(function (t) { return !(t.done && inView(t)); }); save(); render(); toastUndo(old.length + ' completed task' + (old.length > 1 ? 's' : '') + ' deleted.', function () { S.tasks = S.tasks.concat(old); save(); render(); }); }
    });
  }
  /* reorder in "My order" (pointer based, works with touch) */
  var rdrag = null;
  main.addEventListener('pointerdown', function (e) { var g = e.target.closest('[data-grip]'); if (!g) return; e.preventDefault(); var li = g.closest('.h-r'); rdrag = { li: li, ul: li.parentNode }; li.classList.add('is-lift'); });
  addEventListener('pointermove', function (e) {
    if (!rdrag) return; var li = rdrag.li, after = null, sibs = Array.prototype.filter.call(rdrag.ul.children, function (x) { return x !== li; });
    for (var k = 0; k < sibs.length; k++) { var r = sibs[k].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { after = sibs[k]; break; } }
    if (li.nextSibling !== after) rdrag.ul.insertBefore(li, after);
  });
  addEventListener('pointerup', function () { if (!rdrag) return; Array.prototype.forEach.call(rdrag.ul.children, function (x, k) { var t = byId(x.dataset.task); if (t) t.ord = k; }); rdrag.li.classList.remove('is-lift'); rdrag = null; save(); });
  function toastUndo(t, fn, label) {
    toastFn = fn; toastEl.innerHTML = '<span>' + esc(t) + (fn ? '<button type="button" data-tundo>' + (label || 'Undo') + '</button>' : '') + '</span>'; toastEl.hidden = false;
    toastEl.style.animation = 'none'; void toastEl.offsetWidth; toastEl.style.animation = '';
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; toastFn = null; }, label ? 4000 : 2200);
  }
  toastEl.addEventListener('click', function (e) { if (e.target.closest('[data-tundo]') && toastFn) { var f = toastFn; toastFn = null; toastEl.hidden = true; f(); } });

  /* ================================================================
     Open / close (zooming out of the hollow in the tree)
     ================================================================ */
  var isOpen = false, lastFocus = null;
  function hollowScreen() {
    var app = window.__testoo; if (!app || !app.pixi || !app.pixi.sceneRoot) return null;
    var r = app.pixi.sceneRoot, host = (document.querySelector('[data-stage]') || document.body).getBoundingClientRect();
    return [host.left + 750 * r.scale.x + r.position.x, host.top + 592 * r.scale.y + r.position.y];
  }
  function open() {
    if (isOpen) return; isOpen = true; lastFocus = document.activeElement;
    var c = hollowScreen() || [innerWidth / 2, innerHeight / 2];
    root.style.setProperty('--ox', c[0] + 'px'); root.style.setProperty('--oy', c[1] + 'px');
    root.hidden = false; document.documentElement.classList.add('hollow-open'); render();
    if (window.__scenePause) try { window.__scenePause(true); } catch (e) {}
    if (!calm.matches) { root.classList.add('is-opening'); void root.offsetWidth; root.classList.add('is-open'); setTimeout(function () { root.classList.remove('is-opening'); }, 900); } else root.classList.add('is-open');
    setTimeout(function () { var f = $('[data-add-in]', main) || $('[data-view="' + S.view + '"]', root); f && f.focus({ preventScroll: true }); }, 500);
  }
  function close(quick) {
    if (!isOpen) return; isOpen = false; closeSlash(); if (drawerId) { drawer.hidden = true; drawerId = null; root.classList.remove('has-drawer'); }
    save(true); paintFruit();
    root.classList.remove('is-open'); root.classList.add('is-closing');
    setTimeout(function () { root.classList.remove('is-closing'); root.hidden = true; document.documentElement.classList.remove('hollow-open'); if (window.__scenePause) try { window.__scenePause(false); } catch (e) {} if (!quick && lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }, calm.matches ? 0 : 380);
  }
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyK' || e.code === 'KeyP')) { e.preventDefault(); openFinder(); return; }
    if (e.key === 'Escape') { if (!finder.hidden) { closeFinder(); return; } if (!pop.hidden) { closePop(); return; } if (document.querySelector('.n-menu:not([hidden])')) return; if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.n-doc')) return; if (drawerId) { closeDrawer(); return; } close(); }
    if (e.key === 'Tab') { var f = $$('button:not([disabled]),input,select,[contenteditable=true],[tabindex="0"]', root).filter(function (n) { return n.offsetParent !== null; }); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  addEventListener('storage', function (e) { if (isOpen && (e.key === 'testoo.focus' || /-tb-v1$/.test(e.key || ''))) { if (syncLinks()) render(); } });
  addEventListener('focus', function () { if (syncLinks()) { if (isOpen) render(); paintFruit(); } });
  // the bank lives in an iframe on the same page: check progress when it closes
  addEventListener('hashchange', function () { if (syncLinks()) paintFruit(); if (location.hash === '#planner') { history.replaceState(null, '', location.pathname + location.search); open(); } });
  if (location.hash === '#planner') setTimeout(open, 1500);
})();

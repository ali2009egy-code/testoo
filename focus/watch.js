/* Testoo · Videos — look up any concept on YouTube and keep the good videos with it */
(function () {
  'use strict';
  var KEY = 'testoo.watch';
  var SUBJ = [
    ['physics', 'Physics', 'فيزياء'], ['chemistry', 'Chemistry', 'كيمياء'], ['biology', 'Biology', 'أحياء'],
    ['mathematics', 'Mathematics', 'رياضيات'], ['mechanics', 'Mechanics', 'ميكانيكا'], ['geology', 'Geology', 'جيولوجيا'],
    ['english', 'English', 'لغة إنجليزية'], ['arabic', 'Arabic', 'لغة عربية']
  ];
  // the tree's subject ids that differ from the subject names
  var TREE = { languages: 'english', history: 'arabic', geography: 'geology', arts: 'mechanics', math: 'mathematics' };

  var S = load();
  function load() {
    var d; try { d = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { d = {}; }
    return { saved: Array.isArray(d.saved) ? d.saved : [], recent: Array.isArray(d.recent) ? d.recent : [], lang: d.lang === 'ar' ? 'ar' : 'en', subject: d.subject || '', term: d.term || '' };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function subj(id) { for (var i = 0; i < SUBJ.length; i++) if (SUBJ[i][0] === id) return SUBJ[i]; return null; }
  function isArabic(t) { return /[؀-ۿ]/.test(t); }

  function query(concept, lang, sid) {
    var s = subj(sid), c = concept.trim();
    if (lang === 'ar') return 'شرح ' + c + (s ? ' ' + s[2] : '');
    return c + (s ? ' ' + s[1].toLowerCase() : '') + ' explained';
  }
  // sorted by view count, so the most watched explanations come first
  function ytSearch(q) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&sp=CAM%253D'; }
  function parseVideo(url) {
    var m = String(url || '').trim().match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/))([\w-]{11})/);
    if (!m) { m = String(url || '').trim().match(/^([\w-]{11})$/); if (!m) return null; }
    var t = String(url).match(/[?&#](?:t|start)=(\d+(?:h\d+)?(?:m\d+)?s?|\d+)/), start = 0;
    if (t) { var v = t[1]; if (/^\d+$/.test(v)) start = +v; else { var h = v.match(/(\d+)h/), mi = v.match(/(\d+)m/), se = v.match(/(\d+)s/); start = (h ? +h[1] * 3600 : 0) + (mi ? +mi[1] * 60 : 0) + (se ? +se[1] : 0); } }
    return { vid: m[1], start: start };
  }
  /* ---------- picked videos ---------- */
  function LIB() { return window.TESTOO_VIDEOS || []; }
  function norm(t) {
    return String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[’'`]s\b/g, '').replace(/[’'`]/g, '').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
  }
  var STOP = { the: 1, of: 1, and: 1, a: 1, an: 1, in: 1, on: 1, to: 1, what: 1, is: 1, vs: 1, explained: 1, شرح: 1, في: 1, من: 1, ال: 1 };
  function match(q, sid) {
    var nq = norm(q); if (nq.length < 3) return null;
    var toks = nq.split(' ').filter(function (w) { return w.length > 1 && !STOP[w]; });
    if (!toks.length) return null;
    var best = null, bestScore = 0;
    LIB().forEach(function (it) {
      var nt = norm(it.t), hay = ' ' + nt + ' ' + norm(it.title) + ' ' + norm(it.k) + ' ', hit = 0, score = 0;
      toks.forEach(function (w) {
        if (w.length > 4 && w.slice(-1) === 's' && hay.indexOf(' ' + w + ' ') < 0) w = w.slice(0, -1);
        if (hay.indexOf(' ' + w + ' ') >= 0) { hit++; score += 2 + w.length / 4; }
        else if (w.length >= 4 && hay.indexOf(' ' + w) >= 0) { hit++; score += 1 + w.length / 6; }
      });
      if (!hit || hit / toks.length < 0.6) return;
      if (nt === nq) score += 12; else if (nt.indexOf(nq) >= 0 || nq.indexOf(nt) >= 0) score += 6;
      if (sid && it.s === sid) score += 1.5;
      if (sid && it.s === sid && termOf(it) === S.term) score += 0.5;
      if (score > bestScore) { bestScore = score; best = it; }
    });
    return best;
  }

  function currentSubject() {
    var h = location.hash.match(/^#subject-([\w-]+)/);
    if (!h) return '';
    var id = TREE[h[1]] || h[1];
    return subj(id) ? id : '';
  }

  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"/></svg>',
    del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
  };

  /* ---------- nav button ---------- */
  var links = document.querySelector('.nav__links');
  var navBtn = document.createElement('button');
  navBtn.type = 'button';
  navBtn.className = 'nav__watch';
  navBtn.setAttribute('aria-haspopup', 'dialog');
  navBtn.innerHTML = ICON.play + '<span>Videos</span>';
  if (links) links.appendChild(navBtn);

  /* ---------- dialog ---------- */
  var root = document.createElement('section');
  root.className = 'reel';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'reel-title');
  root.innerHTML =
    '<div class="reel__scrim" data-close></div>' +
    '<div class="reel__sheet">' +
      '<button type="button" class="reel__close" data-close aria-label="Close" title="Close">✕</button>' +
      '<div class="reel__find" data-find>' +
        '<h2 class="reel__title" id="reel-title">Find a video</h2>' +
        '<p class="reel__lead">Type the concept you’re stuck on. If it’s from your curriculum, a picked video from a trusted channel plays right here.</p>' +
        '<form class="reel__search" data-search autocomplete="off">' +
          '<label class="reel__field"><span class="sr-only">Concept</span>' + ICON.search +
            '<input type="search" name="q" data-q placeholder="e.g. Coulomb’s law, meiosis, limits" maxlength="120" enterkeyhint="search"></label>' +
          '<button type="submit" class="reel__go">Search YouTube</button>' +
        '</form>' +
        '<div class="reel__subjects" role="radiogroup" aria-label="Subject" data-subjects></div>' +
        '<div class="reel__pick" data-pick aria-live="polite"></div>' +
        '<p class="reel__preview" data-preview></p>' +
        '<div class="reel__recent" data-recent></div>' +
        '<div class="reel__browse" data-browse></div>' +
        '<form class="reel__keep" data-keep autocomplete="off">' +
          '<p class="reel__keep-title">Found a good one? Keep it with its concept.</p>' +
          '<div class="reel__keep-row">' +
            '<input type="text" data-keep-concept placeholder="Concept" maxlength="80" aria-label="Concept for this video">' +
            '<input type="url" data-keep-url placeholder="Paste the YouTube link" aria-label="YouTube link" inputmode="url">' +
            '<button type="submit">Keep</button>' +
          '</div>' +
          '<p class="reel__msg" data-msg role="status"></p>' +
        '</form>' +
        '<div class="reel__shelf" data-shelf></div>' +
      '</div>' +
      '<div class="reel__player" data-player hidden>' +
        '<button type="button" class="reel__back" data-back>' + ICON.back + 'All videos</button>' +
        '<div class="reel__screen" data-screen></div>' +
        '<div class="reel__now"><div><p class="reel__now-concept" data-now-concept></p><p class="reel__now-title" data-now-title dir="auto"></p><p class="reel__now-ch" data-now-ch dir="auto"></p></div>' +
        '<div class="reel__nowact"><div class="reel__step" data-step hidden><button type="button" data-prev aria-label="Previous video">‹</button><span data-step-n></span><button type="button" data-next aria-label="Next video">›</button></div>' +
        '<button type="button" class="reel__more" data-more aria-expanded="false" hidden></button>' +
        '<button type="button" class="reel__adv" data-adv aria-pressed="false" hidden></button>' +
        '<a class="reel__out" data-now-out target="_blank" rel="noopener">' + ICON.out + 'Open on YouTube</a></div></div>' +
        '<div class="reel__lists" data-list hidden></div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  function $(s) { return root.querySelector(s); }
  var qIn = $('[data-q]'), lastFocus = null;

  function renderSubjects() {
    $('[data-subjects]').innerHTML = SUBJ.map(function (s) {
      var on = S.subject === s[0];
      return '<button type="button" role="radio" aria-checked="' + on + '" data-subj="' + s[0] + '">' + esc(s[1]) + '</button>';
    }).join('');
  }
  function langOf(c) { return isArabic(c) ? 'ar' : 'en'; }
  function renderLang() {
  }
  function renderPreview() {
    var c = qIn.value.trim();
    $('[data-preview]').innerHTML = c ? 'Searching for “<b dir="auto"' + (langOf(c) === 'ar' ? ' lang="ar"' : '') + '>' + esc(query(c, langOf(c), S.subject)) + '</b>”' : '';
  }
  var current = null;
  function renderPick() {
    var box = $('[data-pick]'), go = $('.reel__go');
    current = match(qIn.value, S.subject);
    if (!current) {
      box.innerHTML = ''; box.hidden = true; go.textContent = 'Search YouTube'; $('[data-preview]').hidden = false;
      return;
    }
    $('[data-preview]').hidden = true;
    go.textContent = 'Play video';
    var sj = subj(current.s);
    box.hidden = false;
    box.innerHTML = '<button type="button" class="reel__pickcard" data-lib="' + LIB().indexOf(current) + '">' +
      '<span class="reel__thumb"><img src="' + thumb({ vid: current.v }) + '" alt="" width="320" height="180" onerror="this.classList.add(\'is-broken\')"><span class="reel__playmark" aria-hidden="true"></span></span>' +
      '<span class="reel__pickbody"><span class="reel__pickkicker">Best match' + (sj ? ' · ' + esc(sj[1]) + (current.g ? ' G' + current.g + ' S' + current.sem : '') + ' · ' + esc(current.lo) : '') + '</span>' +
      '<span class="reel__picktopic">' + esc(current.t) + '</span>' +
      '<span class="reel__pickmeta">' + esc(current.title) + (current.ch ? ' — ' + esc(current.ch) : '') + '</span></span></button>' +
      '<button type="button" class="reel__alt" data-alt>Search YouTube instead</button>';
  }
  function termOf(it) { return it.g + '-' + it.sem; }
  function termName(k) { var p = k.split('-'); return 'Grade ' + p[0] + ' · Semester ' + p[1]; }
  function renderBrowse() {
    var box = $('[data-browse]'), sid = S.subject;
    var all = LIB().filter(function (it) { return it.s === sid; });
    if (!sid || !all.length) {
      var sj = subj(sid);
      box.innerHTML = sid ? '<p class="reel__soon">Picked videos for ' + esc(sj ? sj[1] : '') + ' are coming with its curriculum plan. Search YouTube for now.</p>' : '';
      return;
    }
    var terms = [];
    all.forEach(function (it) { var k = termOf(it); if (terms.indexOf(k) < 0) terms.push(k); });
    terms.sort();
    var term = terms.indexOf(S.term) >= 0 ? S.term : (terms.indexOf('11-1') >= 0 ? '11-1' : terms[0]);
    var items = all.filter(function (it) { return termOf(it) === term; });
    var los = [], by = {};
    items.forEach(function (it) { if (!by[it.lo]) { by[it.lo] = []; los.push(it.lo); } by[it.lo].push(it); });
    box.innerHTML = '<details class="reel__lib"' + (qIn.value.trim() ? '' : ' open') + '><summary>All picked ' + esc(subj(sid)[1]) + ' videos <span>' + all.length + ' concepts</span></summary>' +
      (terms.length === 1 && terms[0] === '0-0' ? '' : '<div class="reel__terms" role="radiogroup" aria-label="Grade and semester">' + terms.map(function (k) {
        var p = k.split('-');
        return '<button type="button" role="radio" aria-checked="' + (k === term) + '" data-term="' + k + '" title="' + termName(k) + '">G' + p[0] + '<small>S' + p[1] + '</small></button>';
      }).join('') + '</div>') +
      los.map(function (lo) {
        return '<div class="reel__lo"><h4>' + esc(lo) + '</h4><ul>' + by[lo].map(function (it) {
          return '<li><button type="button" data-lib="' + LIB().indexOf(it) + '"><span class="reel__lotopic">' + esc(it.t) + '</span><span class="reel__loch" dir="auto">' + esc(it.ch) + '</span></button></li>';
        }).join('') + '</ul></div>';
      }).join('') + '</details>';
  }

  function renderRecent() {
    var r = S.recent.slice(0, 8);
    $('[data-recent]').innerHTML = r.length ? '<span class="reel__label">Recent</span>' + r.map(function (x, i) {
      return '<button type="button" data-again="' + i + '"' + (isArabic(x.c) ? ' lang="ar"' : '') + '>' + esc(x.c) + '</button>';
    }).join('') : '';
  }
  function thumb(v) { return 'https://i.ytimg.com/vi/' + v.vid + '/mqdefault.jpg'; }
  function renderShelf() {
    var box = $('[data-shelf]');
    if (!S.saved.length) { box.innerHTML = '<p class="reel__empty">Videos you keep show up here, sorted by concept.</p>'; return; }
    var groups = {}, order = [];
    S.saved.slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (v) {
      var k = v.concept.toLowerCase();
      if (!groups[k]) { groups[k] = []; order.push(k); }
      groups[k].push(v);
    });
    box.innerHTML = '<h3 class="reel__shelf-title">Your videos</h3>' + order.map(function (k) {
      var g = groups[k], s = subj(g[0].subject);
      return '<section class="reel__group"><h4' + (isArabic(g[0].concept) ? ' lang="ar"' : '') + '>' + esc(g[0].concept) + (s ? '<span>' + esc(s[1]) + '</span>' : '') + '</h4><ul>' +
        g.map(function (v) {
          return '<li><button type="button" class="reel__card" data-play="' + esc(v.id) + '"><span class="reel__thumb"><img src="' + thumb(v) + '" alt="" loading="lazy" width="320" height="180" onerror="this.classList.add(\'is-broken\')"></span><span class="reel__card-title">' + esc(v.title || 'YouTube video') + '</span></button>' +
            '<button type="button" class="reel__remove" data-remove="' + esc(v.id) + '" aria-label="Remove ' + esc(v.title || 'video') + '" title="Remove">' + ICON.del + '</button></li>';
        }).join('') + '</ul></section>';
    }).join('');
  }
  function renderAll() { renderSubjects(); renderLang(); renderPreview(); renderPick(); renderRecent(); renderBrowse(); renderShelf(); }

  function msg(t, bad) { var m = $('[data-msg]'); m.textContent = t; m.classList.toggle('is-bad', !!bad); }

  function remember(c) {
    S.recent = [{ c: c, s: S.subject }].concat(S.recent.filter(function (x) { return x.c.toLowerCase() !== c.toLowerCase(); })).slice(0, 12);
    save(); renderRecent();
  }
  function search(c, forceYT) {
    c = (c || '').trim();
    if (!c) { qIn.focus(); return; }
    var m = !forceYT && match(c, S.subject);
    if (m) { remember(c); return playLib(m); }
    var url = ytSearch(query(c, langOf(c), S.subject));
    remember(c);
    $('[data-keep-concept]').value = c;
    var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    root.classList.add('is-searched');
  }

  function keep() {
    var concept = $('[data-keep-concept]').value.trim() || qIn.value.trim();
    var p = parseVideo($('[data-keep-url]').value);
    if (!p) { msg('That doesn’t look like a YouTube link. Copy it from the Share button or the address bar.', true); $('[data-keep-url]').focus(); return; }
    if (!concept) { msg('Add the concept this video explains.', true); $('[data-keep-concept]').focus(); return; }
    if (S.saved.some(function (v) { return v.vid === p.vid && v.concept.toLowerCase() === concept.toLowerCase(); })) { msg('This video is already kept under “' + concept + '”.', true); return; }
    var v = { id: 'v' + Date.now().toString(36), vid: p.vid, start: p.start, concept: concept, subject: S.subject, title: '', at: Date.now() };
    S.saved.push(v); save();
    $('[data-keep-url]').value = '';
    msg('Kept under “' + concept + '”.');
    renderShelf();
    fetchTitle(v);
  }
  function fetchTitle(v) {
    if (!window.fetch) return;
    fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v.vid))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.title) { v.title = d.title; save(); renderShelf(); } })
      .catch(function () {});
  }

  /* every picked video for one concept: the main lesson first, then 3D animations, experiments and other lessons */
  var reel = null;
  /* simple channels first; university / medical lectures only when "Advanced" is on */
  var CH_ORDER = ['Amoeba Sisters', 'FuseSchool - Global Education', 'Tyler DeWitt', 'Bozeman Science', 'Khan Academy', 'Professor Dave Explains',
    'Flipping Physics', 'NancyPi', 'Peekaboo Kidz', 'TED-Ed', 'CrashCourse', 'Kurzgesagt', 'The Organic Chemistry Tutor', '3Blue1Brown', 'Nucleus Medical Media', 'Ninja Nerd'];
  var ADV = /\b(mcat|nclex|usmle|clinical|etiology|pathophysiology|diagnos[ie]s|treatments?|surgery|surgical|procedure|repair|replacement|injur\w*|fractures?|hernia|anesthesia|syndromes?|pharmacolog\w*|mechanism of action|contraindications?|adverse|college (physics|chemistry)|university|calculus|derivatives?|integrals?|integration|multivariable|eigen\w*|linear algebra|vector spaces?|differential equations?|laplace|fourier|schr[oö]dinger|dirac|quantum (field|electrodynamics|chromodynamics)|organometallic|iit|jee|gre|graduate)\b/i;
  function isAdv(x) { return x.ch === 'Ninja Nerd' || ADV.test(x.title || ''); }
  function advOn() { try { return localStorage.getItem('testoo.watch.adv') === '1'; } catch (e) { return false; } }
  /* the same lesson uploaded twice by one channel (re-uploads, "Updated" versions, other capitalisation) counts once */
  function dupKey(ch, t) {
    return (ch || '') + '|' + String(t || '').toLowerCase().replace(/\(?\bupdated?\b( version| \d{4})?\)?/g, '').replace(/\s*\|.*$/, '').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
  }
  function chRank(c) { var i = CH_ORDER.indexOf(c); return i < 0 ? CH_ORDER.length : i; }
  function playlistFor(it) {
    var out = [{ v: it.v, ch: it.ch, title: it.title, k: 'Lesson', r: 0 }], seen = {}, same = {};
    seen[it.v] = 1; same[dupKey(it.ch, it.title)] = 1;
    (window.TESTOO_MORE || []).forEach(function (m) {
      if (m.s !== it.s || !m.re.test(it.t)) return;
      m.list.forEach(function (x) {
        var key = dupKey(x[1], x[2]);
        if (seen[x[0]] || same[key]) return;
        seen[x[0]] = 1; same[key] = 1;
        out.push({ v: x[0], ch: x[1], title: x[2], k: x[3] || 'Lesson', r: x[4] ? 1 : 0, g: typeof x[4] === 'string' ? x[4] : '', n: out.length });
      });
    });
    var rest = out.slice(1), adv = rest.filter(isAdv).length;
    if (!advOn()) rest = rest.filter(function (x) { return !isAdv(x); });
    var rank = { '3D': 0, Experiment: 1, Lesson: 2 };
    var top = function (x) { return x.k === 'Lesson' || x.ch === 'Nucleus Medical Media' ? 1 : 0; };
    rest.sort(function (a, b) { return (a.r - b.r) || (top(a) - top(b)) || (chRank(a.ch) - chRank(b.ch)) || (rank[a.k] - rank[b.k]) || (a.n - b.n); });
    /* Start here: main lesson, simplest explainer, a visual one, a deeper one, a practice one */
    var picked = [out[0]], used = {};
    used[out[0].v] = 1;
    function take(test) { for (var i = 0; i < rest.length; i++) { var x = rest[i]; if (!used[x.v] && test(x)) { used[x.v] = 1; picked.push(x); return; } } }
    var own = function (x) { return !x.r; };
    take(function (x) { return own(x) && chRank(x.ch) <= 4; });
    take(function (x) { return x.k === '3D' || x.k === 'Experiment' || /^(Kurzgesagt|TED-Ed|Peekaboo Kidz)$/.test(x.ch); });
    take(function (x) { return own(x) && /^(Professor Dave Explains|Khan Academy|CrashCourse|The Organic Chemistry Tutor|Flipping Physics|Bozeman Science)$/.test(x.ch); });
    take(function (x) { return /practice|problems?\b|examples?\b|worked|exercise|quiz|review/i.test(x.title || ''); });
    while (picked.length < 5) { var before = picked.length; take(own); if (picked.length === before) take(function () { return true; }); if (picked.length === before) break; }
    picked.forEach(function (x) { x.sec = 'p'; });
    var same = rest.filter(function (x) { return !used[x.v] && !x.r; }), rel = rest.filter(function (x) { return !used[x.v] && x.r; });
    same.forEach(function (x) { x.sec = 's'; }); rel.forEach(function (x) { x.sec = 'r'; });
    var list = picked.concat(same, rel); list.adv = adv;
    return list;
  }
  function playLib(it) { reel = { it: it, list: playlistFor(it), i: 0, chan: '', topic: '', openS: false, openR: false }; playReel(0); }
  function playReel(i) {
    var r = reel, x = r.list[i]; r.i = i;
    show({ vid: x.v, start: 0, title: x.title, concept: r.it.t, ch: x.ch, keepReel: true });
    refreshReel();
  }
  function refreshReel() {
    var r = reel, i = r.i;
    var many = r.list.length > 1;
    $('[data-step]').hidden = !many; $('[data-more]').hidden = true;
    var o = order(), at = o.indexOf(i);
    $('[data-step-n]').textContent = (at + 1) + ' / ' + o.length;
    $('[data-prev]').disabled = at <= 0; $('[data-next]').disabled = at >= o.length - 1;
    var kinds = {}; r.list.forEach(function (y) { kinds[y.k] = (kinds[y.k] || 0) + 1; });
    $('[data-more]').innerHTML = r.list.length + ' videos' + (kinds['3D'] ? ' · ' + kinds['3D'] + ' 3D' : '') + (kinds.Experiment ? ' · ' + kinds.Experiment + ' lab' : '');
    var ab = $('[data-adv]'), on = advOn();
    ab.hidden = !r.list.adv; ab.setAttribute('aria-pressed', String(on));
    ab.textContent = on ? 'Advanced on' : '+' + r.list.adv + ' advanced';
    ab.title = on ? 'Hide university and medical lectures' : 'Show university and medical lectures';
    renderLists();
  }
  function visible(y) { return (!reel.chan || y.ch === reel.chan) && (y.sec !== 'r' || !reel.topic || y.g === reel.topic); }
  function order() { var o = []; reel.list.forEach(function (y, j) { if (visible(y)) o.push(j); }); if (o.indexOf(reel.i) < 0) o.push(reel.i); return o.sort(function (a, b) { return a - b; }); }
  function itemHtml(y, j) {
    return '<li><button type="button" data-reel="' + j + '"' + (j === reel.i ? ' aria-current="true"' : '') + '><img src="' + thumb({ vid: y.v }) + '" alt="" width="96" height="54" loading="lazy" onerror="this.classList.add(\'is-broken\')"><span><b dir="auto">' + esc(y.title) + '</b><small>' + (y.k !== 'Lesson' ? '<em class="reel__kind reel__kind--' + (y.k === '3D' ? 'td' : 'lab') + '">' + (y.k === '3D' ? '3D' : 'Experiment') + '</em>' : '') + esc(y.ch || 'YouTube') + (y.g ? ' · ' + esc(y.g) : '') + '</small></span></button></li>';
  }
  function chips(attr, label, counts, cur) {
    var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    if (keys.length < 2) return '';
    var total = 0; keys.forEach(function (k) { total += counts[k]; });
    return '<div class="reel__chips" role="group" aria-label="' + label + '"><button type="button" ' + attr + '=""' + (cur ? '' : ' aria-pressed="true"') + '>All <span>' + total + '</span></button>' +
      keys.map(function (k) { return '<button type="button" ' + attr + '="' + esc(k) + '"' + (cur === k ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + esc(k) + ' <span>' + counts[k] + '</span></button>'; }).join('') + '</div>';
  }
  function renderLists() {
    var r = reel, byCh = {}, byTopic = {}, P = [], Sm = [], Rl = [];
    r.list.forEach(function (y) { byCh[y.ch || 'YouTube'] = (byCh[y.ch || 'YouTube'] || 0) + 1; if (y.sec === 'r' && (!r.chan || y.ch === r.chan)) byTopic[y.g || 'Other'] = (byTopic[y.g || 'Other'] || 0) + 1; });
    r.list.forEach(function (y, j) { if (!visible(y)) return; (y.sec === 'p' ? P : y.sec === 's' ? Sm : Rl).push(itemHtml(y, j)); });
    var nS = 0, nR = 0; r.list.forEach(function (y) { if (!r.chan || y.ch === r.chan) { if (y.sec === 's') nS++; if (y.sec === 'r') nR++; } });
    $('[data-list]').innerHTML = chips('data-chan', 'Filter by channel', byCh, r.chan) +
      (P.length ? '<section class="reel__sec"><h4>Start here</h4><ol class="reel__list">' + P.join('') + '</ol></section>' : '') +
      (nS ? '<details class="reel__sec" data-sec="s"' + (r.openS ? ' open' : '') + '><summary>More on this concept <span>' + nS + '</span></summary><ol class="reel__list">' + Sm.join('') + '</ol></details>' : '') +
      (nR ? '<details class="reel__sec" data-sec="r"' + (r.openR ? ' open' : '') + '><summary>Related topics <span>' + nR + '</span></summary>' + chips('data-topic', 'Filter by topic', byTopic, r.topic) + '<ol class="reel__list">' + Rl.join('') + '</ol></details>' : '');
    $('[data-list]').hidden = r.list.length < 2;
  }
  function play(id) {
    var v = S.saved.filter(function (x) { return x.id === id; })[0];
    if (v) show(v);
  }
  function show(v) {
    if (!v.keepReel) { reel = null; $('[data-step]').hidden = true; $('[data-more]').hidden = true; $('[data-adv]').hidden = true; $('[data-list]').hidden = true; $('[data-more]').setAttribute('aria-expanded', 'false'); }
    var src = 'https://www.youtube-nocookie.com/embed/' + v.vid + '?rel=0&modestbranding=1&autoplay=1' + (v.start ? '&start=' + v.start : '');
    var yt = 'https://www.youtube.com/watch?v=' + v.vid + (v.start ? '&t=' + v.start + 's' : '');
    if ((window.TESTOO_NOEMBED || {})[v.vid]) {
      $('[data-screen]').innerHTML = '<div class="reel__away" style="background-image:url(https://i.ytimg.com/vi/' + v.vid + '/hqdefault.jpg)"><div><p>' + esc(v.ch || 'This channel') + ' only lets this video play on YouTube.</p><a href="' + yt + '" target="_blank" rel="noopener">' + ICON.out + 'Watch on YouTube</a></div></div>';
    } else
    $('[data-screen]').innerHTML = '<iframe src="' + src + '" title="' + esc(v.title || v.concept) + '" allow="autoplay; accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    $('[data-now-concept]').textContent = v.concept;
    $('[data-now-title]').textContent = v.title || '';
    $('[data-now-ch]').textContent = v.ch ? 'From ' + v.ch : '';
    $('[data-keep-concept]').value = v.concept || '';
    $('[data-now-out]').href = 'https://www.youtube.com/watch?v=' + v.vid + (v.start ? '&t=' + v.start + 's' : '');
    var wasOpen = !$('[data-player]').hidden;
    $('[data-find]').hidden = true; $('[data-player]').hidden = false;
    if (!wasOpen) $('[data-back]').focus();
  }
  function stopPlayer() { $('[data-screen]').innerHTML = ''; $('[data-player]').hidden = true; $('[data-find]').hidden = false; }

  function open() {
    if (!root.hidden) return;
    lastFocus = document.activeElement;
    var cs = currentSubject(); if (cs) S.subject = cs;
    root.classList.remove('is-searched');
    stopPlayer(); msg(''); renderAll();
    root.hidden = false;
    document.documentElement.classList.add('reel-open');
    navBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { root.classList.add('is-in'); qIn.focus(); });
  }
  function close() {
    if (root.hidden) return;
    stopPlayer();
    root.classList.remove('is-in');
    root.hidden = true;
    document.documentElement.classList.remove('reel-open');
    navBtn.setAttribute('aria-expanded', 'false');
    if (lastFocus && document.contains(lastFocus) && lastFocus !== document.body) lastFocus.focus(); else navBtn.focus();
  }

  navBtn.addEventListener('click', function () { root.hidden ? open() : close(); });
  // other nav links close the sheet
  document.addEventListener('click', function (e) {
    if (root.hidden) return;
    var t = e.target.closest('.nav a,.nav button');
    if (t && !navBtn.contains(t)) close();
  }, true);

  root.addEventListener('toggle', function (e) {
    var d = e.target; if (!reel || !d.matches || !d.matches('[data-sec]')) return;
    if (d.getAttribute('data-sec') === 's') reel.openS = d.open; else reel.openR = d.open;
  }, true);
  root.addEventListener('click', function (e) {
    var t = e.target.closest('button,[data-close]');
    if (!t) return;
    if (t.hasAttribute('data-close')) return close();
    if (t.hasAttribute('data-prev') && reel) { var o1 = order(), a1 = o1.indexOf(reel.i); if (a1 > 0) playReel(o1[a1 - 1]); return; }
    if (t.hasAttribute('data-next') && reel) { var o2 = order(), a2 = o2.indexOf(reel.i); if (a2 < o2.length - 1) playReel(o2[a2 + 1]); return; }
    if (t.hasAttribute('data-chan') && reel) { reel.chan = t.getAttribute('data-chan'); reel.topic = ''; refreshReel(); var c1 = $('[data-list] [data-chan][aria-pressed="true"]'); if (c1) c1.focus(); return; }
    if (t.hasAttribute('data-topic') && reel) { reel.topic = t.getAttribute('data-topic'); reel.openR = true; refreshReel(); var c2 = $('[data-list] [data-topic][aria-pressed="true"]'); if (c2) c2.focus(); return; }
    if (t.dataset.reel && reel) { playReel(+t.dataset.reel); return; }
    if (t.hasAttribute('data-adv') && reel) {
      try { localStorage.setItem('testoo.watch.adv', advOn() ? '0' : '1'); } catch (e2) {}
      var cur = reel.list[reel.i].v;
      reel.list = playlistFor(reel.it);
      var j = 0; reel.list.forEach(function (y, k) { if (y.v === cur) j = k; });
      if (reel.list[j].v === cur) { reel.i = j; refreshReel(); } else playReel(0);
      t.focus(); return;
    }
    if (t.hasAttribute('data-more')) { var L = $('[data-list]'); L.hidden = !L.hidden; t.setAttribute('aria-expanded', String(!L.hidden)); return; }
    if (t.dataset.term) { S.term = t.dataset.term; save(); renderBrowse(); var b = $('[data-term="' + S.term + '"]'); if (b) b.focus(); return; }
    if (t.dataset.subj) { S.subject = S.subject === t.dataset.subj ? '' : t.dataset.subj; save(); renderSubjects(); renderPreview(); renderPick(); renderBrowse(); return; }
    if (t.dataset.again != null) {
      var r = S.recent[+t.dataset.again]; if (!r) return;
      qIn.value = r.c; S.subject = r.s || ''; save(); renderSubjects(); renderLang(); renderPreview(); renderPick(); renderBrowse();
      return search(r.c);
    }
    if (t.dataset.play) return play(t.dataset.play);
    if (t.dataset.lib != null) { var it = LIB()[+t.dataset.lib]; if (it) { if (qIn.value.trim()) remember(qIn.value.trim()); playLib(it); } return; }
    if (t.hasAttribute('data-alt')) return search(qIn.value, true);
    if (t.dataset.remove) {
      S.saved = S.saved.filter(function (v) { return v.id !== t.dataset.remove; }); save(); renderShelf();
      var first = root.querySelector('[data-play]'); (first || qIn).focus();
      return;
    }
    if (t.hasAttribute('data-back')) { stopPlayer(); var p = root.querySelector('[data-play]'); (p || qIn).focus(); }
  });
  $('[data-search]').addEventListener('submit', function (e) { e.preventDefault(); search(qIn.value); });
  $('[data-keep]').addEventListener('submit', function (e) { e.preventDefault(); keep(); });
  qIn.addEventListener('input', function () { renderPreview(); renderPick(); });
  // arrow keys inside the two radio groups
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.stopPropagation(); if (!$('[data-player]').hidden) { stopPlayer(); qIn.focus(); } else close(); return; }
    var g = e.target.closest('[role=radiogroup]');
    if (g && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
      var bs = [].slice.call(g.querySelectorAll('[role=radio]')), i = bs.indexOf(e.target);
      if (i < 0) return;
      e.preventDefault();
      var n = bs[(i + (/Right|Down/.test(e.key) ? 1 : -1) + bs.length) % bs.length]; n.focus();
    }
    if (e.key === 'Tab') { // keep focus inside the sheet
      var f = [].slice.call(root.querySelectorAll('button,input,a[href],iframe')).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  window.__watch = { open: open, close: close, query: query, parse: parseVideo, match: match, state: function () { return S; } };
})();

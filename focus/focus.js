/* ============================================================
   Testoo · Sun Focus
   A Pomodoro timer told as a day in the tree's sky:
   focus  → the sun crosses the sky
   break  → dusk, with a breathing guide
   long   → night and stars
   Timing is based on wall-clock end times, so it stays correct in
   background tabs and survives a page reload.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'testoo.focus';
  var PRESETS = {
    sprout: { f: 25, b: 5, l: 15, n: 4 },
    branch: { f: 50, b: 10, l: 20, n: 3 },
    root:   { f: 90, b: 15, l: 30, n: 2 }
  };
  var SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Languages', 'History', 'Geography', 'Arts'];
  var SOUNDS = [['off', 'Silence'], ['rain', 'Rain'], ['wind', 'Wind'], ['hearth', 'Hearth'], ['deep', 'Deep hum']];
  var NOTES = {
    break: ['Stand up and stretch your back.', 'Drink some water.', 'Look at something far away for 20 seconds.', 'Roll your shoulders, unclench your jaw.'],
    long: ['You earned this one. Walk away from the screen.', 'Eat something, get some air, come back fresh.']
  };
  var LABEL = { focus: 'Focus', break: 'Short break', long: 'Long break' };

  /* ---------------- storage ---------------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  var S = load();
  S.cfg = Object.assign({ preset: 'sprout', f: 25, b: 5, l: 15, n: 4, subject: null, sound: 'off', vol: 0.5, auto: true, chime: true, notify: false }, S.cfg || {});
  S.log = S.log || {};
  S.run = S.run || null; // {phase, round, endsAt, left, total, running, task, focused}

  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addLog(min, leaf) {
    if (min <= 0 && !leaf) return;
    var k = dayKey(), e = S.log[k] || { m: 0, s: 0 };
    e.m += min; if (leaf) e.s += 1;
    S.log[k] = e;
    var keys = Object.keys(S.log).sort();
    while (keys.length > 60) delete S.log[keys.shift()];
  }

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function fmt(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60);
    return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function durOf(phase) { return (phase === 'focus' ? S.cfg.f : phase === 'break' ? S.cfg.b : S.cfg.l) * 60000; }
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var live = $('[data-live]') || document.body.appendChild(el('div', 'sr-only'));
  if (!live.hasAttribute('aria-live')) live.setAttribute('aria-live', 'polite');
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

  var ICON = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>',
    skip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5 14 12l-9 6.5z"/><path d="M18.5 5.5v13"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>',
    min: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 9.5V18H9.5"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 19 13 11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    sprout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-3.5 2.5-5.5 6.5-5.5 0 3.5-2.5 5.5-6.5 5.5z"/></svg>',
    branch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9M12 14l-5-4M12 11l5-4"/><circle cx="6" cy="8.5" r="2.2"/><circle cx="18" cy="5.5" r="2.2"/><circle cx="12" cy="6" r="2.2"/></svg>',
    root: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9M12 12c-2 3-5 4-7 8M12 12c2 3 5 4 7 8M12 12v9"/><path d="M12 6c-2-2-4-2-6-1M12 6c2-2 4-2 6-1"/></svg>'
  };

  /* ---------------- markup ---------------- */
  var navBtn = el('button', 'nav__focus');
  navBtn.type = 'button';
  navBtn.setAttribute('aria-haspopup', 'dialog');
  navBtn.innerHTML = '<span class="nav__focus-sun"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" fill="none" stroke="#8a5a2b33" stroke-width="2.4"/><circle data-ring cx="13" cy="13" r="11" fill="none" stroke="#c4862e" stroke-width="2.4" stroke-linecap="round" transform="rotate(-90 13 13)" stroke-dasharray="69.1" stroke-dashoffset="69.1"/><g transform="translate(6.5 6.5) scale(.54)" style="color:#c4862e">' + ICON.sun.replace('<svg viewBox="0 0 24 24"', '<svg width="24" height="24" viewBox="0 0 24 24"') + '</g></svg></span><span class="nav__focus-label">Focus</span><span class="nav__focus-time" data-nav-time hidden></span>';
  var header = $('.nav');
  if (header) header.appendChild(navBtn);

  var sky = el('section', 'sky');
  sky.hidden = true;
  sky.setAttribute('role', 'dialog');
  sky.setAttribute('aria-modal', 'true');
  sky.setAttribute('aria-label', 'Focus timer');
  sky.dataset.phase = 'focus';
  sky.dataset.view = 'setup';
  sky.innerHTML =
    '<div class="sky__bg"></div><div class="sky__stars"></div><div class="sky__fall" data-fall></div>' +
    '<header class="sky__top">' +
      '<p class="sky__brand"><i></i><span>Testoo · Focus under the tree</span></p>' +
      '<div class="sky__tools">' +
        '<button type="button" class="sky__icon" data-sound-btn aria-haspopup="true" aria-expanded="false" aria-label="Background sound">' + ICON.sound + '</button>' +
        '<button type="button" class="sky__icon" data-min aria-label="Keep the timer running and go back to studying">' + ICON.min + '</button>' +
        '<button type="button" class="sky__seal" data-close aria-label="Close">✕</button>' +
      '</div>' +
    '</header>' +
    '<div class="sky__pop" data-pop hidden role="group" aria-label="Background sound"><h3>Background sound</h3><div class="sky__sounds" role="radiogroup">' +
      SOUNDS.map(function (s) { return '<button type="button" class="sky__sound" role="radio" data-sound="' + s[0] + '">' + s[1] + '</button>'; }).join('') +
    '</div><label class="sky__vol">Volume <input type="range" min="0" max="1" step="0.05" data-vol></label></div>' +
    '<div class="sky__stage">' +

      '<form class="sky__setup" data-setup novalidate>' +
        '<h2>Plant a focus session</h2>' +
        '<p class="sky__lede">The sun crosses the sky while you study. Every finished round grows a leaf.</p>' +
        '<span class="sky__label" id="sky-rhythm">Rhythm</span>' +
        '<div class="sky__opts" role="radiogroup" aria-labelledby="sky-rhythm">' +
          opt('sprout', 'Sprout', '25 · 5', 'Classic') + opt('branch', 'Branch', '50 · 10', 'Longer') + opt('root', 'Deep root', '90 · 15', 'Exam prep') +
        '</div>' +
        '<div class="sky__steps" style="margin-top:8px">' + step('f', 'Focus min') + step('b', 'Break min') + step('n', 'Rounds') + '</div>' +
        '<span class="sky__label" id="sky-subj">Studying</span>' +
        '<div class="sky__subjects" role="radiogroup" aria-labelledby="sky-subj">' + SUBJECTS.map(function (s) { return '<button type="button" class="sky__subj" role="radio" data-subj="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
        '<div class="sky__switches">' +
          sw('auto', 'Start the next part by itself') + sw('chime', 'Ring a soft bell when time is up') + sw('notify', 'Alert me when this tab is in the background') +
        '</div>' +
        '<ul class="sky__today"><li><b data-t-min>0</b><span>Minutes today</span></li><li><b data-t-leaf>0</b><span>Leaves today</span></li><li><b data-t-streak>0</b><span>Day streak</span></li><li><div class="sky__week" data-week aria-hidden="true"></div><span>This week</span></li></ul>' +
        '<button type="submit" class="sky__btn">' + ICON.sun + 'Start focusing</button>' +
      '</form>' +

      '<div class="sky__center">' +
        '<p class="sky__kicker" data-kicker></p>' +
        '<p class="sky__time" data-time role="timer" aria-live="off">25:00</p>' +
        '<div class="sky__intent"><span class="sky__chip" data-chip hidden></span><input class="sky__task" data-task maxlength="60" placeholder="What are you working on?" aria-label="What are you working on?"></div>' +
        '<div class="sky__breath" aria-hidden="true"><i></i><i></i><b data-breath>Breathe in</b></div>' +
        '<p class="sky__note" data-note hidden></p>' +
        '<div class="sky__adj" data-adjrow hidden><button type="button" data-adj="-1" aria-label="One minute less break">− 1 min</button><button type="button" data-adj="1" aria-label="One minute more break">+ 1 min</button></div>' +
        '<ol class="sky__leaves" data-leaves aria-label="Rounds"></ol>' +
      '</div>' +

      '<div class="sky__pick" data-pick hidden role="group" aria-labelledby="sky-pick-h">' +
        '<p class="sky__kicker" data-pick-kicker></p>' +
        '<h2 id="sky-pick-h">How long is your break?</h2>' +
        '<div class="sky__chips" data-pick-chips role="radiogroup" aria-label="Break length"></div>' +
        '<button type="button" class="sky__btn" data-pick-go>' + ICON.play + '<span data-pick-label>Start the break</span></button>' +
        '<p class="sky__pick-note" data-pick-note></p>' +
      '</div>' +
      '<div class="sky__done" data-done hidden>' +
        '<h2>The day is done.</h2><p data-done-text></p>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button type="button" class="sky__btn" data-again>' + ICON.sprout + 'Plant another</button><button type="button" class="sky__btn sky__ghost" data-back>Back to the tree</button></div>' +
      '</div>' +
    '</div>' +
    '<footer class="sky__controls">' +
      '<button type="button" class="sky__ctl" data-stop aria-label="End the session">' + ICON.stop + '</button>' +
      '<button type="button" class="sky__ctl sky__play" data-play aria-label="Pause">' + ICON.pause + '</button>' +
      '<button type="button" class="sky__ctl" data-skip aria-label="Skip to the next part">' + ICON.skip + '</button>' +
    '</footer>';
  document.body.appendChild(sky);

  function opt(k, name, time, tag) { return '<button type="button" class="sky__opt" role="radio" data-preset="' + k + '">' + ICON[k] + '<b>' + name + '</b><span>' + time + '</span><em>' + tag + '</em></button>'; }
  function step(k, label) { return '<div class="sky__step"><small>' + label + '</small><div><button type="button" data-dec="' + k + '" aria-label="Less ' + label + '">−</button><output data-val="' + k + '"></output><button type="button" data-inc="' + k + '" aria-label="More ' + label + '">+</button></div></div>'; }
  function sw(k, label) { return '<label class="sky__switch">' + label + '<input type="checkbox" data-sw="' + k + '"></label>'; }

  var pill = el('button', 'sky__pill');
  pill.type = 'button';
  pill.hidden = true;
  pill.innerHTML = '<span class="sky__pill-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#ffffff80" stroke="#8a5a2b33" stroke-width="3"/><circle data-pill-ring cx="20" cy="20" r="16" fill="none" stroke="#c4862e" stroke-width="3" stroke-linecap="round" transform="rotate(-90 20 20)" stroke-dasharray="100.5" stroke-dashoffset="100.5"/><g transform="translate(11 11) scale(.75)" style="color:#c4862e">' + ICON.sun.replace('<svg viewBox="0 0 24 24"', '<svg width="24" height="24" viewBox="0 0 24 24"') + '</g></svg></span><span style="display:grid;text-align:left"><span data-pill-label>Focus</span><b data-pill-time>25:00</b></span>';
  document.body.appendChild(pill);

  /* ---------------- audio ---------------- */
  var AC = null, master = null, bed = null;
  function ctx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
      master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  function noiseBuf(kind) {
    var len = AC.sampleRate * 3, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }
  function src(kind) { var s = AC.createBufferSource(); s.buffer = noiseBuf(kind); s.loop = true; s.start(); return s; }
  function stopBed() {
    if (!bed) return;
    var b = bed; bed = null;
    master.gain.cancelScheduledValues(AC.currentTime);
    master.gain.setTargetAtTime(0, AC.currentTime, 0.25);
    setTimeout(function () { b.nodes.forEach(function (n) { try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} }); clearInterval(b.timer); }, 1200);
  }
  function startBed(kind) {
    if (bed && bed.kind === kind) return;
    stopBed();
    if (kind === 'off' || !ctx()) return;
    var nodes = [], timer = null, out = AC.createGain(); out.connect(master); nodes.push(out);
    function f(type, freq, q) { var x = AC.createBiquadFilter(); x.type = type; x.frequency.value = freq; if (q) x.Q.value = q; nodes.push(x); return x; }
    if (kind === 'rain') {
      var w = src('white'), hp = f('highpass', 500), lp = f('lowpass', 7000), g = AC.createGain(); g.gain.value = 0.16;
      w.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); nodes.push(w, g);
      var br = src('brown'), lp2 = f('lowpass', 300), g2 = AC.createGain(); g2.gain.value = 0.5;
      br.connect(lp2); lp2.connect(g2); g2.connect(out); nodes.push(br, g2);
      timer = setInterval(function () { if (Math.random() < 0.7) drop(out, 2500 + Math.random() * 3500, 0.05 + Math.random() * 0.06, 0.03); }, 90);
    } else if (kind === 'wind') {
      var b2 = src('brown'), bp = f('bandpass', 500, 0.7), g3 = AC.createGain(); g3.gain.value = 0.9;
      var lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 320; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
      var lfo2 = AC.createOscillator(), lg2 = AC.createGain(); lfo2.frequency.value = 0.11; lg2.gain.value = 0.35; lfo2.connect(lg2); lg2.connect(g3.gain); lfo2.start();
      b2.connect(bp); bp.connect(g3); g3.connect(out); nodes.push(b2, g3, lfo, lg, lfo2, lg2);
    } else if (kind === 'hearth') {
      var b3 = src('brown'), lp3 = f('lowpass', 420), g4 = AC.createGain(); g4.gain.value = 0.7;
      b3.connect(lp3); lp3.connect(g4); g4.connect(out); nodes.push(b3, g4);
      timer = setInterval(function () { if (Math.random() < 0.35) drop(out, 1800 + Math.random() * 2500, 0.08 + Math.random() * 0.12, 0.012 + Math.random() * 0.02); }, 120);
    } else if (kind === 'deep') {
      var b4 = src('brown'), lp4 = f('lowpass', 900), g5 = AC.createGain(); g5.gain.value = 0.55;
      b4.connect(lp4); lp4.connect(g5); g5.connect(out); nodes.push(b4, g5);
    }
    bed = { kind: kind, nodes: nodes, timer: timer };
    master.gain.cancelScheduledValues(AC.currentTime);
    master.gain.setTargetAtTime(S.cfg.vol * 0.6, AC.currentTime, 0.6);
  }
  function drop(dest, freq, vol, dur) {
    var t = AC.currentTime, s = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = dropBuf || (dropBuf = noiseBuf('white'));
    bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 6;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(dest);
    s.start(t, Math.random() * 2, dur + 0.02);
  }
  var dropBuf = null;
  function setVol(v) { S.cfg.vol = v; if (AC && bed) master.gain.setTargetAtTime(v * 0.6, AC.currentTime, 0.1); }
  function bell(kind) {
    if (!S.cfg.chime || !ctx()) return;
    var notes = kind === 'focus' ? [659.25, 783.99, 1046.5] : kind === 'done' ? [523.25, 659.25, 783.99, 1046.5] : [1046.5, 783.99, 659.25];
    notes.forEach(function (fq, i) {
      var t = AC.currentTime + i * 0.22;
      [1, 2.76, 5.4].forEach(function (h, j) {
        var o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = fq * h;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime([0.16, 0.05, 0.02][j], t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6 - j * 0.6);
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 2.8);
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

  /* ---------------- engine ---------------- */
  var view = 'setup', open = false, ticker = null, baseTitle = document.title, lastFocus = null, noteIdx = 0;

  function newRun(task) {
    var tot = durOf('focus');
    S.run = { phase: 'focus', round: 1, total: tot, left: tot, endsAt: 0, running: false, task: task || '', focused: 0, leaves: 0 };
  }
  function remaining() { var r = S.run; return r.running ? r.endsAt - Date.now() : r.left; }
  function start() {
    var r = S.run; if (!r || r.running) return;
    r.endsAt = Date.now() + r.left; r.running = true; save();
    startBed(S.cfg.sound); wake(open); loop(); paint();
  }
  function pause() {
    var r = S.run; if (!r || !r.running) return;
    r.left = Math.max(0, r.endsAt - Date.now()); r.running = false; save();
    stopBed(); wake(false); paint();
  }
  function toggle() { if (!S.run) return; ctx(); if (S.run.choosing) return chooseBreak(pickChoice); S.run.running ? pause() : start(); }

  function finishPhase(skipped) {
    var r = S.run, wasRunning = r.running;
    if (r.phase === 'focus') {
      var spent = Math.round((r.total - Math.max(0, remaining())) / 60000);
      addLog(spent, !skipped);
      r.focused += spent;
      if (!skipped) r.leaves = (r.leaves || 0) + 1;
    }
    var next, msg;
    if (r.phase === 'focus') {
      if (r.round >= S.cfg.n) { next = 'long'; msg = 'Round ' + r.round + ' done. Time for a long break.'; }
      else { next = 'break'; msg = 'Round ' + r.round + ' done. Take a short break.'; }
    } else if (r.phase === 'break') {
      next = 'focus'; r.round += 1; msg = 'Break over. Round ' + r.round + ' of ' + S.cfg.n + '.';
    } else {
      return complete();
    }
    r.phase = next; r.total = r.left = durOf(next); r.running = false;
    noteIdx = (noteIdx + 1) % 4;
    if (!skipped) { bell(next === 'focus' ? 'focus' : 'break'); notify(msg); try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) {} }
    say(msg);
    if (next !== 'focus') {
      // the student decides how long the night lasts
      r.choosing = true; r.pickAt = Date.now(); save();
      stopBed(); wake(false);
      if (!open) show(); else setView('run');
      openPicker();
      return;
    }
    save();
    if (S.cfg.auto && (wasRunning || skipped)) start(); else { stopBed(); wake(false); paint(); }
  }
  function complete() {
    var r = S.run, mins = r.focused, leaves = r.leaves || 0;
    S.run = null; save();
    stopBed(); wake(false); stopLoop();
    bell('done'); notify('Session complete: ' + mins + ' minutes of focus.');
    $('[data-done-text]', sky).textContent = 'You focused for ' + mins + ' minute' + (mins === 1 ? '' : 's') + '. ' +
      (leaves === 0 ? 'Finish a full round without skipping to grow a leaf.' : leaves === 1 ? 'One new leaf grew on your tree.' : leaves + ' new leaves grew on your tree.');
    setView('done'); if (!open) show();
    leafRain();
    say('Session complete.');
    paint();
  }
  /* ---------------- break picker ---------------- */
  var PICK = { break: [3, 5, 10, 15, 20], long: [15, 20, 25, 30, 45] }, pickTimer = null, pickChoice = 0;
  function openPicker() {
    var r = S.run; if (!r) return;
    var opts = PICK[r.phase].slice(), def = r.phase === 'break' ? S.cfg.b : S.cfg.l;
    if (opts.indexOf(def) < 0) { opts.push(def); opts.sort(function (a, b) { return a - b; }); }
    pickChoice = def;
    $('[data-pick-kicker]', sky).textContent = 'Round ' + r.round + ' done · ' + (r.phase === 'long' ? 'the long night' : 'night is falling');
    $('[data-pick-chips]', sky).innerHTML = opts.map(function (m) { return '<button type="button" class="sky__chipbtn" role="radio" data-pick-min="' + m + '" aria-checked="' + (m === def) + '"><b>' + m + '</b><span>min</span></button>'; }).join('');
    sky.dataset.choosing = '';
    $('[data-pick]', sky).hidden = false;
    clearInterval(pickTimer);
    if (S.cfg.auto) {
      var left = 20;
      var tickPick = function () {
        $('[data-pick-note]', sky).textContent = 'Starts by itself in ' + left + ' s';
        if (left-- <= 0) chooseBreak(pickChoice);
      };
      tickPick(); pickTimer = setInterval(tickPick, 1000);
    } else $('[data-pick-note]', sky).textContent = '';
    paintPick(); paint();
    setTimeout(function () { var b = sky.querySelector('[data-pick-min][aria-checked=true]'); b && b.focus({ preventScroll: true }); }, 40);
  }
  function paintPick() {
    sky.querySelectorAll('[data-pick-min]').forEach(function (b) { b.setAttribute('aria-checked', String(+b.dataset.pickMin === pickChoice)); });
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
    setTimeout(function () { var f = $('[data-play]', sky); f && f.focus({ preventScroll: true }); }, 40);
  }
  function adjustBreak(d) {
    var r = S.run; if (!r || r.phase === 'focus') return;
    var add = d * 60000, left = remaining();
    if (left + add < 60000) add = 60000 - left;
    r.total = Math.max(60000, r.total + add);
    if (r.running) r.endsAt += add; else r.left += add;
    save(); paint();
    say('Break: ' + fmt(remaining()) + ' left.');
  }

  function endSession() {
    var r = S.run; if (!r) return;
    if (r.phase === 'focus') addLog(Math.round((r.total - Math.max(0, remaining())) / 60000), false);
    S.run = null; save(); closePicker();
    stopBed(); wake(false); stopLoop();
    setView('setup'); say('Session ended.'); paint();
  }

  function loop() { if (!ticker) ticker = setInterval(tick, 250); tick(); }
  function stopLoop() { clearInterval(ticker); ticker = null; document.title = baseTitle; }
  function tick() {
    var r = S.run;
    if (!r) return stopLoop();
    if (r.running && r.endsAt - Date.now() <= 0) return finishPhase(false);
    paint();
  }

  /* ---------------- paint ---------------- */
  function paint() {
    var r = S.run, active = !!r;
    var left = active ? remaining() : durOf('focus'), total = active ? r.total : durOf('focus'), p = view === 'done' ? 1 : Math.min(1, Math.max(0, 1 - left / total));
    var phase = active ? r.phase : 'focus', t = fmt(left);

    sky.dataset.phase = phase;
    $('[data-time]', sky).textContent = t;
    $('[data-time]', sky).classList.toggle('is-paused', active && !r.running && left < total);
    window.__skyState = active ? { mode: phase === 'focus' ? 'focus' : 'break', p: p } : null;
    var skyName = active && window.__skyName ? window.__skyName(window.__skyState) : '';
    $('[data-kicker]', sky).textContent = active ? (LABEL[phase] + (phase === 'focus' ? ' · Round ' + r.round + ' of ' + S.cfg.n : '') + (skyName ? ' · ' + skyName : '')) : 'Focus';

    var play = $('[data-play]', sky), running = active && r.running;
    play.innerHTML = running ? ICON.pause : ICON.play;
    play.setAttribute('aria-label', running ? 'Pause' : (left < total ? 'Resume' : 'Start'));

    var chip = $('[data-chip]', sky);
    chip.hidden = !S.cfg.subject; chip.textContent = S.cfg.subject || '';
    $('[data-task]', sky).style.display = phase === 'focus' ? '' : 'none';
    $('[data-adjrow]', sky).hidden = !(active && phase !== 'focus' && !r.choosing);
    var note = $('[data-note]', sky);
    note.hidden = phase === 'focus';
    if (phase !== 'focus') note.textContent = NOTES[phase][noteIdx % NOTES[phase].length];
    if (phase !== 'focus') { var cyc = (Date.now() / 1000) % 8; $('[data-breath]', sky).textContent = cyc < 4 ? 'Breathe in' : 'Breathe out'; }

    var lv = $('[data-leaves]', sky), html = '';
    for (var i = 1; i <= S.cfg.n; i++) {
      var cls = active ? (i < r.round || (i === r.round && phase !== 'focus') ? 'is-done' : i === r.round ? 'is-now' : '') : '';
      html += '<li class="' + cls + '" aria-label="Round ' + i + (cls === 'is-done' ? ' done' : '') + '">' + ICON.leaf + '</li>';
    }
    if (lv.innerHTML !== html) lv.innerHTML = html;

    // nav + pill
    var navTime = $('[data-nav-time]', navBtn);
    navTime.hidden = !active; navTime.textContent = t;
    navBtn.dataset.phase = phase;
    navBtn.setAttribute('aria-label', active ? LABEL[phase] + ', ' + t + ' left' + (running ? '' : ', paused') : 'Open focus timer');
    $('[data-ring]', navBtn).style.strokeDashoffset = (69.1 * (1 - (active ? p : 0))).toFixed(1);
    pill.hidden = !active || open;
    var bk = document.querySelector('[data-bank]');
    if (bk && !bk.hidden) pill.dataset.inbank = ''; else delete pill.dataset.inbank;
    pill.dataset.phase = phase;
    $('[data-pill-time]', pill).textContent = t;
    $('[data-pill-label]', pill).textContent = (running ? '' : 'Paused · ') + LABEL[phase];
    $('[data-pill-ring]', pill).style.strokeDashoffset = (100.5 * (1 - p)).toFixed(1);
    pill.setAttribute('aria-label', 'Open focus timer: ' + LABEL[phase] + ', ' + t + ' left');

    document.title = active && running ? t + ' · ' + LABEL[phase] + ' — Testoo' : baseTitle;
  }

  function paintSetup() {
    var c = S.cfg;
    sky.querySelectorAll('[data-preset]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.preset === c.preset)); });
    ['f', 'b', 'n'].forEach(function (k) { $('[data-val="' + k + '"]', sky).textContent = c[k]; });
    sky.querySelectorAll('[data-subj]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.subj === c.subject)); });
    sky.querySelectorAll('[data-sw]').forEach(function (i) { i.checked = !!c[i.dataset.sw]; });
    var today = S.log[dayKey()] || { m: 0, s: 0 };
    $('[data-t-min]', sky).textContent = today.m;
    $('[data-t-leaf]', sky).textContent = today.s;
    var streak = 0, d = new Date();
    if (!(S.log[dayKey(d)] || {}).m) d.setDate(d.getDate() - 1);
    while ((S.log[dayKey(d)] || {}).m > 0) { streak++; d.setDate(d.getDate() - 1); }
    $('[data-t-streak]', sky).textContent = streak;
    var wk = [], mx = 1;
    for (var i = 6; i >= 0; i--) { var x = new Date(); x.setDate(x.getDate() - i); var m = (S.log[dayKey(x)] || {}).m || 0; wk.push(m); mx = Math.max(mx, m); }
    $('[data-week]', sky).innerHTML = wk.map(function (m, i) { return '<i class="' + (i === 6 ? 'is-today' : '') + '" style="height:' + Math.max(8, Math.round(m / mx * 100)) + '%"></i>'; }).join('');
  }
  function paintSound() {
    sky.querySelectorAll('[data-sound]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.sound === S.cfg.sound)); });
    $('[data-vol]', sky).value = S.cfg.vol;
    var btn = $('[data-sound-btn]', sky);
    btn.innerHTML = S.cfg.sound === 'off' ? ICON.mute : ICON.sound;
    btn.setAttribute('aria-pressed', String(S.cfg.sound !== 'off'));
  }

  function syncPause() {
    // the scene keeps living (and changing light) while a session runs; it rests behind the setup card
    window.__scenePause && window.__scenePause(open && view !== 'run');
  }
  function setView(v) {
    view = v; sky.dataset.view = v; syncPause();
    $('[data-setup]', sky).hidden = v !== 'setup';
    $('[data-done]', sky).hidden = v !== 'done';
    if (v === 'setup') paintSetup();
  }

  function leafRain() {
    var box = $('[data-fall]', sky); box.innerHTML = '';
    if (calm.matches) return;
    var cols = ['#a9c15a', '#e3b95a', '#7c9a34', '#f0b452'];
    for (var i = 0; i < 36; i++) {
      var n = el('i');
      n.style.left = Math.random() * 100 + '%';
      n.style.setProperty('--c', cols[i % 4]);
      n.style.setProperty('--d', (5 + Math.random() * 4) + 's');
      n.style.setProperty('--w', (Math.random() * 2.5) + 's');
      n.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
      box.appendChild(n);
    }
    setTimeout(function () { box.innerHTML = ''; }, 11000);
  }

  /* ---------------- open / close ---------------- */
  function show() {
    if (open) return;
    open = true; lastFocus = document.activeElement;
    sky.hidden = false; pill.hidden = true; document.documentElement.classList.add('sky-open');
    setView(S.run ? 'run' : view === 'done' ? 'done' : 'setup');
    paintSound(); paint();
    if (S.run && S.run.running) wake(true);
    setTimeout(function () { var f = sky.querySelector(view === 'setup' ? '.sky__opt[aria-checked=true]' : '[data-play]'); f && f.focus({ preventScroll: true }); }, 30);
  }
  function hide() {
    if (!open) return;
    open = false; sky.hidden = true; $('[data-pop]', sky).hidden = true; document.documentElement.classList.remove('sky-open');
    syncPause();
    wake(false);
    if (view === 'done') setView('setup');
    paint();
    var back = S.run ? pill : (lastFocus && document.contains(lastFocus) ? lastFocus : navBtn);
    try { back.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------------- events ---------------- */
  navBtn.addEventListener('click', show);
  pill.addEventListener('click', show);
  $('[data-close]', sky).addEventListener('click', hide);
  $('[data-min]', sky).addEventListener('click', hide);
  $('[data-play]', sky).addEventListener('click', toggle);
  $('[data-skip]', sky).addEventListener('click', function () { if (S.run) finishPhase(true); });
  $('[data-stop]', sky).addEventListener('click', endSession);
  $('[data-pick-go]', sky).addEventListener('click', function () { chooseBreak(pickChoice); });
  $('[data-pick-chips]', sky).addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick-min]'); if (!b) return;
    pickChoice = +b.dataset.pickMin; paintPick();
    clearInterval(pickTimer); $('[data-pick-note]', sky).textContent = '';
  });
  $('[data-adjrow]', sky).addEventListener('click', function (e) { var b = e.target.closest('[data-adj]'); if (b) adjustBreak(+b.dataset.adj); });
  $('[data-back]', sky).addEventListener('click', hide);
  $('[data-again]', sky).addEventListener('click', function () { setView('setup'); setTimeout(function () { var f = sky.querySelector('.sky__opt[aria-checked=true]'); f && f.focus(); }, 30); });
  $('[data-task]', sky).addEventListener('input', function (e) { if (S.run) { S.run.task = e.target.value; save(); } });

  $('[data-setup]', sky).addEventListener('submit', function (e) {
    e.preventDefault();
    ctx();
    newRun('');
    $('[data-task]', sky).value = '';
    setView('run'); start();
    say('Focus started: ' + S.cfg.f + ' minutes.');
    setTimeout(function () { $('[data-task]', sky).focus({ preventScroll: true }); }, 60);
  });
  sky.addEventListener('click', function (e) {
    var b = e.target.closest('[data-preset],[data-inc],[data-dec],[data-subj],[data-sound]');
    if (!b) return;
    var c = S.cfg;
    if (b.dataset.preset) { Object.assign(c, PRESETS[b.dataset.preset]); c.preset = b.dataset.preset; }
    else if (b.dataset.inc || b.dataset.dec) {
      var k = b.dataset.inc || b.dataset.dec, d = b.dataset.inc ? 1 : -1;
      var lim = { f: [5, 120, 5], b: [1, 30, 1], n: [1, 8, 1] }[k];
      c[k] = Math.min(lim[1], Math.max(lim[0], c[k] + d * lim[2]));
      c.l = Math.min(30, Math.max(15, c.b * 3));
      var match = null; Object.keys(PRESETS).forEach(function (p) { var q = PRESETS[p]; if (q.f === c.f && q.b === c.b && q.n === c.n) match = p; });
      c.preset = match || 'custom';
    }
    else if (b.dataset.subj) { c.subject = c.subject === b.dataset.subj ? null : b.dataset.subj; }
    else if (b.dataset.sound) { c.sound = b.dataset.sound; ctx(); if (S.run && S.run.running) startBed(c.sound); else if (c.sound !== 'off') { startBed(c.sound); setTimeout(function () { if (!(S.run && S.run.running)) stopBed(); }, 2500); } else stopBed(); paintSound(); save(); return; }
    save(); paintSetup(); paint();
  });
  sky.addEventListener('change', function (e) {
    var i = e.target.closest('[data-sw]'); if (!i) return;
    S.cfg[i.dataset.sw] = i.checked;
    if (i.dataset.sw === 'notify' && i.checked && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(function (p) { if (p !== 'granted') { S.cfg.notify = false; i.checked = false; save(); } });
    }
    save();
  });
  $('[data-vol]', sky).addEventListener('input', function (e) { setVol(+e.target.value); save(); });
  $('[data-sound-btn]', sky).addEventListener('click', function (e) {
    var pop = $('[data-pop]', sky); pop.hidden = !pop.hidden; e.currentTarget.setAttribute('aria-expanded', String(!pop.hidden));
  });
  sky.addEventListener('pointerdown', function (e) {
    var pop = $('[data-pop]', sky);
    if (!pop.hidden && !e.target.closest('[data-pop],[data-sound-btn]')) { pop.hidden = true; $('[data-sound-btn]', sky).setAttribute('aria-expanded', 'false'); }
  });

  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable);
    if (open) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); var pop = $('[data-pop]', sky); if (!pop.hidden) { pop.hidden = true; return; } hide(); return; }
      if (e.key === ' ' && !typing && view === 'run' && !e.target.closest('button')) { e.preventDefault(); toggle(); }
      if (e.key === 'Tab') { // keep focus inside the dialog
        var f = Array.from(sky.querySelectorAll('button,input,[tabindex]:not([tabindex="-1"])')).filter(function (n) { return n.offsetParent !== null && !n.disabled; });
        if (f.length) { var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      }
    } else if (!typing && (e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('.tome:not([hidden])')) {
      show();
    }
  }, true);

  var bankEl = document.querySelector('[data-bank]');
  if (bankEl && 'MutationObserver' in window) new MutationObserver(paint).observe(bankEl, { attributes: true, attributeFilter: ['hidden'] });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (lock) wake(false); }
    else { if (S.run && S.run.running && open) wake(true); tick(); }
  });

  /* ---------------- resume after reload ---------------- */
  if (S.run) {
    var r = S.run;
    if (r.running && r.endsAt <= Date.now()) {
      // time ran out while the page was closed: count it and wait on the next part
      var wasAuto = S.cfg.auto; S.cfg.auto = false;
      finishPhase(false);
      S.cfg.auto = wasAuto;
      if (S.run) say('Your timer finished while you were away. Ready for the next part.');
    } else if (r.running) {
      loop();
      if (S.cfg.sound !== 'off') {
        // browsers block sound until the next tap; start it then
        var resume = function () { if (S.run && S.run.running) startBed(S.cfg.sound); document.removeEventListener('pointerdown', resume, true); };
        document.addEventListener('pointerdown', resume, true);
      }
    }
    if (S.run && S.run.running) loop();
  }
  if (S.run && S.run.task) $('[data-task]', sky).value = S.run.task;
  if (S.run && S.run.choosing) setTimeout(function () { show(); openPicker(); }, 50);
  setView(S.run ? 'run' : 'setup');
  paintSound(); paint();
  setInterval(function () { if (!S.run || !S.run.running) return; if (S.run.phase !== 'focus' && open) paint(); }, 1000);
  save();
})();

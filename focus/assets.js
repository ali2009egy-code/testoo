/* Testoo · image store
   Pictures (page images, covers, whiteboard images) live in IndexedDB as real files,
   not inside localStorage, so they no longer eat the ~5 MB that localStorage gives
   each site. Data only keeps a short reference like "asset:k3x9a2b". */
(function () {
  'use strict';
  var DB = 'testoo-assets', ST = 'img', db = null, ready = null, cache = {}, pending = {};
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var MISSING = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" rx="12" fill="#f3e7c9"/><text x="160" y="96" font-family="sans-serif" font-size="14" fill="#a8916f" text-anchor="middle">Picture not on this device</text></svg>');

  function open() {
    if (ready) return ready;
    ready = new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore(ST); };
        rq.onsuccess = function () { db = rq.result; res(db); };
        rq.onerror = function () { rej(rq.error); };
      } catch (e) { rej(e); }
    });
    return ready;
  }
  function store(mode) { return db.transaction(ST, mode).objectStore(ST); }
  function isRef(s) { return typeof s === 'string' && s.indexOf('asset:') === 0; }
  function toBlob(d) {
    var m = /^data:([^;,]+)?(;base64)?,([\s\S]*)$/.exec(d); if (!m) return null;
    var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: m[1] || 'application/octet-stream' });
  }
  /* save a data: URL, get back a reference. If IndexedDB is not available the data: URL comes back unchanged. */
  function put(dataUrl) {
    if (!/^data:/.test(dataUrl || '')) return Promise.resolve(dataUrl);
    return open().then(function () {
      var blob = toBlob(dataUrl); if (!blob) return dataUrl;
      var id = 'asset:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      return new Promise(function (res, rej) {
        var r = store('readwrite').put({ b: blob, t: Date.now() }, id);
        r.onsuccess = function () { cache[id] = URL.createObjectURL(blob); res(id); };
        r.onerror = function () { rej(r.error); };
      });
    }).catch(function () { return dataUrl; });
  }
  function url(ref) { return isRef(ref) ? cache[ref] || null : ref; }
  function load(ref) {
    if (!isRef(ref)) return Promise.resolve(ref);
    if (cache[ref]) return Promise.resolve(cache[ref]);
    if (pending[ref]) return pending[ref];
    pending[ref] = open().then(function () {
      return new Promise(function (res) {
        var r = store('readonly').get(ref);
        r.onsuccess = function () { var v = r.result; if (v && v.b) { cache[ref] = URL.createObjectURL(v.b); res(cache[ref]); } else res(MISSING); };
        r.onerror = function () { res(MISSING); };
      });
    }).catch(function () { return MISSING; });
    return pending[ref];
  }
  /* markup helpers: <img ...> and style backgrounds fill themselves in when the file is read */
  function imgAttrs(src) {
    if (!isRef(src)) return 'src="' + String(src || '').replace(/"/g, '&quot;') + '"';
    return 'src="' + (cache[src] || BLANK) + '" data-asset="' + src + '"';
  }
  function hydrate(root) {
    if (!root || !root.querySelectorAll) return;
    var list = Array.prototype.slice.call(root.querySelectorAll('[data-asset],[data-asset-bg]'));
    if (root.matches && root.matches('[data-asset],[data-asset-bg]')) list.push(root);
    list.forEach(function (n) {
      var ref = n.getAttribute('data-asset') || n.getAttribute('data-asset-bg');
      if (n.__asset === ref) return; n.__asset = ref;
      load(ref).then(function (u) {
        if (n.hasAttribute('data-asset')) n.src = u;
        else n.style.backgroundImage = 'url("' + u + '")';
      });
    });
  }
  var queued = false;
  new MutationObserver(function () {
    if (queued) return; queued = true;
    Promise.resolve().then(function () { queued = false; hydrate(document.body); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* move big data: images out of an object (the planner's or the board's saved state) */
  function migrate(obj) {
    var jobs = [];
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) {
        if (k.charAt(0) === '_') return;
        var v = o[k];
        if (typeof v === 'string' && v.length > 3000 && /^data:image\//.test(v)) jobs.push(put(v).then(function (ref) { if (isRef(ref) && o[k] === v) { o[k] = ref; return true; } return false; }));
        else if (v && typeof v === 'object') walk(v);
      });
    })(obj);
    return Promise.all(jobs).then(function (r) { return r.some(Boolean); });
  }
  /* tidy up: pictures no saved data points to any more (kept a day, in case of undo) */
  function gc() {
    open().then(function () {
      var used = '';
      for (var i = 0; i < localStorage.length; i++) { var v = localStorage.getItem(localStorage.key(i)) || ''; if (v.indexOf('asset:') >= 0) used += v; }
      var rq = store('readwrite').openCursor();
      rq.onsuccess = function () { var c = rq.result; if (!c) return; if (used.indexOf(c.key) < 0 && Date.now() - ((c.value && c.value.t) || 0) > 864e5) c.delete(); c.continue(); };
    }).catch(function () {});
  }
  setTimeout(gc, 60000);

  /* saving a file for the viewer. Inside Claude the page asks through the "downloads"
     permission (Claude shows a small confirmation); on the normal website it is a plain download. */
  var dlNs = null, dlAsked = null;
  function dlReady() { if (!dlAsked) dlAsked = (window.claude && window.claude.use ? Promise.resolve(window.claude.use('downloads')).catch(function () { return null; }) : Promise.resolve(null)).then(function (n) { dlNs = n; return n; }); return dlAsked; }
  setTimeout(dlReady, 0);
  function plain(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function saveFile(blob, name) {
    var go = function (ns) {
      if (!ns) { plain(blob, name); return Promise.resolve('saved'); }
      return ns.save({ filename: name, data: blob }).then(function (r) { return r && r.status || 'saved'; }, function (e) {
        var c = e && e.code;
        if (c === 'declined') return 'declined';
        if (c === 'rate_limited') return 'busy';
        if (c === 'host_unavailable') return 'host';
        plain(blob, name); return 'saved';
      });
    };
    return dlNs ? go(dlNs) : dlReady().then(go);
  }

  window.__Assets = { saveFile: saveFile, put: put, url: url, load: load, isRef: isRef, imgAttrs: imgAttrs, hydrate: hydrate, migrate: migrate };
})();

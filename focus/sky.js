/* ============================================================
   Testoo · Living Sky
   A day/night cycle for the tree scene, drawn in one WebGL pass:
   - sky replacement through a hand-made sky mask (keeps cloud detail)
   - sun / moon discs and glow that sit behind the canopy
   - screen-space ray marching toward the light for god rays
     (volumetric light scattering through the gaps in the leaves)
   - photographic grade per time of day: exposure, lift / gamma / gain,
     saturation, contrast, vignette
   - night: stars, fireflies, the lantern lit, and the owl asleep
   Driven by window.__skyState = { mode: 'focus' | 'break' | 'long', p: 0..1 }.
   ============================================================ */
(function () {
  'use strict';

  var SRC_W = 1344, SRC_H = 756;

  /* ---------------- looks (keyframes) ----------------
     ws / wn: how much of the painted sunset / night look to apply.
     Those two looks are local colour-transfer maps fitted offline from
     hand-finished sunset and night paintings of this exact scene, so the
     tree keeps its own detail while taking their light. */
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function K(o) {
    return {
      ws: o.ws || 0, wn: o.wn || 0, expo: o.expo || 1, sat: o.sat || 1, con: o.con || 1,
      top: hex(o.top || '#000000'), hor: hex(o.hor || '#000000'), sky: o.sky || 0,
      sun: o.sun || [1, 1, 1], size: o.size || 30, rays: o.rays || 0, bloom: o.bloom == null ? .45 : o.bloom,
      night: o.night || 0, stars: o.stars || 0, vig: o.vig || 0, name: o.name || ''
    };
  }
  var LOOK = {
    neutral: K({}),
    dawn:    K({ name: 'Dawn',        ws: .3,  wn: .42, expo: 1.0,  sat: .96, sky: .55, top: '#4a5490', hor: '#f6a48c', sun: [1, .62, .46], size: 34, rays: .45, stars: .08, night: .3, vig: .28 }),
    morning: K({ name: 'Morning',     ws: .16, expo: 1.02, sat: 1.04, con: 1.03, sun: [1, .9, .72], size: 30, rays: .35, vig: .14 }),
    noon:    K({ name: 'Noon',        expo: 1.05, sat: 1.1, con: 1.06, sun: [1, .98, .9], size: 28, rays: .28, vig: .1 }),
    golden:  K({ name: 'Golden hour', ws: .6,  expo: 1.03, sat: 1.08, con: 1.04, sun: [1, .76, .42], size: 32, rays: .45, bloom: .35, vig: .2 }),
    sunset:  K({ name: 'Sunset',      ws: 1,   sun: [1, .7, .38], size: 33, rays: .32, bloom: .22, vig: .22 }),
    dusk:    K({ name: 'Dusk',        ws: .5,  wn: .62, expo: .96, sat: .95, sun: [.95, .5, .42], size: 34, rays: .1, bloom: .2, night: .6, stars: .35, vig: .3 }),
    night:   K({ name: 'Night',       wn: 1,   sun: [.9, .92, 1], size: 29, rays: .12, bloom: .08, night: 1, stars: .75, vig: .28 }),
    predawn: K({ name: 'Before dawn', ws: .14, wn: .86, sky: .28, top: '#1a2352', hor: '#6c5084', sun: [.9, .6, .6], size: 30, rays: .08, night: .8, stars: .4, vig: .3 })
  };
  var FOCUS = [[0, 'dawn'], [.12, 'morning'], [.45, 'noon'], [.72, 'golden'], [.88, 'sunset'], [1, 'dusk']];
  var BREAK = [[0, 'dusk'], [.25, 'night'], [.72, 'night'], [.9, 'predawn'], [1, 'dawn']];
  var SUNSET = [1255, 567], MOON = [1288, 467];

  function mixA(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function mixLook(a, b, t) {
    var o = {};
    for (var k in a) o[k] = Array.isArray(a[k]) ? mixA(a[k], b[k], t) : typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : (t < .5 ? a[k] : b[k]);
    return o;
  }
  function sample(track, p) {
    for (var i = 1; i < track.length; i++) {
      if (p <= track[i][0]) {
        var a = track[i - 1], b = track[i], t = (p - a[0]) / Math.max(1e-6, b[0] - a[0]);
        t = t * t * (3 - 2 * t);
        return mixLook(LOOK[a[1]], LOOK[b[1]], t);
      }
    }
    return LOOK[track[track.length - 1][1]];
  }
  // returns [x, y, discAlpha]
  function lightPos(st) {
    if (st.mode === 'focus') {
      var p = st.p;
      if (p <= .88) {
        var t = p / .88;
        return [140 + (SUNSET[0] - 140) * t, 600 + (SUNSET[1] - 600) * t - Math.sin(t * Math.PI) * 540, 0]; // no sun disc: the painted light carries the day
      }
      var k = (p - .88) / .12; // sinks behind the hill
      return [SUNSET[0] + 20 * k, SUNSET[1] + 70 * k, 0];
    }
    var q = st.p;
    if (q < .85) return [MOON[0], MOON[1], 0]; // no moon disc: the night light is in the painted look
    var r = (q - .85) / .15;
    return [140, 650 - 50 * r, 0];
  }

  window.__skyName = function (st) {
    if (!st) return '';
    var track = st.mode === 'focus' ? FOCUS : BREAK, best = track[0];
    for (var i = 0; i < track.length; i++) if (st.p >= track[i][0] - .04) best = track[i];
    return LOOK[best[1]].name;
  };

  /* ---------------- shader ---------------- */
  var VERT = [
    'in vec2 aPosition;', 'out vec2 vTextureCoord;',
    'uniform vec4 uInputSize;', 'uniform vec4 uOutputFrame;', 'uniform vec4 uOutputTexture;',
    'void main(void){',
    '  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;',
    '  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;',
    '  position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;',
    '  gl_Position = vec4(position, 0.0, 1.0);',
    '  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);',
    '}'].join('\n');

  var FRAG = [
    'precision highp float;',
    'in vec2 vTextureCoord;', 'out vec4 finalColor;',
    'uniform sampler2D uTexture;', 'uniform sampler2D uSky;',
    'uniform sampler2D uSA;', 'uniform sampler2D uSB;', 'uniform sampler2D uNA;', 'uniform sampler2D uNB;',
    'uniform highp vec4 uInputSize;', 'uniform highp vec4 uOutputFrame;',
    'uniform vec3 uCam;', 'uniform vec2 uScreen;', 'uniform vec3 uLight;', 'uniform vec3 uLightCol;', 'uniform float uLightSize;', 'uniform float uBloom;',
    'uniform float uWs;', 'uniform float uWn;', 'uniform float uExpo;', 'uniform float uSat;', 'uniform float uCon;',
    'uniform vec3 uTop;', 'uniform vec3 uHor;', 'uniform float uSkyAmt;', 'uniform float uRays;', 'uniform float uStars;', 'uniform float uVig;',
    'uniform float uTime;', 'uniform float uSteps;', 'uniform float uMix;',
    'const vec2 SRC = vec2(1344.0, 756.0);',
    'float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }',
    'float skyAt(vec2 src){ vec2 uv = src / SRC; if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) return 0.0; return texture(uSky, uv).r; }',
    'vec3 look(sampler2D A, sampler2D B, vec2 uv, vec3 c){ return texture(A, uv).rgb * 3.0 * c + (texture(B, uv).rgb * 2.5 - 1.25); }',
    'void main(){',
    '  vec4 c = texture(uTexture, vTextureCoord);',
    '  if(c.a <= 0.0){ finalColor = c; return; }',
    '  vec3 base = c.rgb / c.a;',
    '  vec2 scr = vTextureCoord * uInputSize.xy + uOutputFrame.xy;',
    '  vec2 src = (scr - uCam.yz) / uCam.x;',
    '  vec2 uv = clamp(src / SRC, vec2(0.001), vec2(0.999));',
    '  float sky = skyAt(src);',
    // painted looks
    '  vec3 col = base;',
    '  if(uWs > 0.001) col = mix(col, look(uSA, uSB, uv, base), uWs);',
    '  if(uWn > 0.001) col = mix(col, look(uNA, uNB, uv, base), uWn);',
    // extra sky colour for dawn / before dawn
    '  if(uSkyAmt > 0.001){',
    '    float h = clamp((src.y - 300.0) / 340.0, 0.0, 1.0);',
    '    float l = dot(col, vec3(0.299, 0.587, 0.114));',
    '    vec3 g = mix(uTop, uHor, pow(h, 0.8)) * (0.7 + 0.6 * l);',
    '    col = mix(col, g, sky * uSkyAmt);',
    '  }',
    // sun or moon: crisp disc and soft bloom, only where the sky shows
    '  float d = distance(src, uLight.xy);',
    '  float disc = smoothstep(uLightSize + 1.5, uLightSize - 1.0, d);',
    '  float bloom = (exp(-d / (uLightSize * 1.3)) * 0.8 + exp(-d / (uLightSize * 5.0)) * 0.25) * uBloom;',
    '  vec3 lightC = uLightCol * (disc * 1.15 + bloom) * uLight.z;',
    '  float crater = 0.88 + 0.12 * hash(floor((src - uLight.xy) * 0.35));',
    '  col = mix(col, max(col, uLightCol * 1.05 * mix(1.0, crater, step(uLightCol.r, 0.95))), disc * sky * uLight.z);',
    '  col += lightC * sky * (1.0 - disc) * 0.9;',
    // stars
    '  vec2 cell = floor(src * 0.5);',
    '  float st = step(0.9955, hash(cell));',
    '  float tw = 0.6 + 0.4 * sin(uTime * (1.5 + hash(cell + 3.1) * 3.0) + hash(cell) * 40.0);',
    '  col += vec3(0.9, 0.93, 1.0) * st * tw * uStars * sky * smoothstep(640.0, 380.0, src.y);',
    // grade
    '  col *= uExpo;',
    '  float L = dot(col, vec3(0.2126, 0.7152, 0.0722));',
    '  col = mix(vec3(L), col, uSat);',
    '  col = (col - 0.5) * uCon + 0.5;',
    // volumetric light: march toward the light through the canopy gaps
    '  if(uRays > 0.001 && uLight.z > 0.01){',
    '    vec2 dir = uLight.xy - src;',
    '    float n = uSteps;',
    '    vec2 stepv = dir / n * 0.94;',
    '    vec2 p = src + stepv * hash(scr + fract(uTime * 0.37));',
    '    float acc = 0.0; float w = 1.0; float wsum = 0.0;',
    '    for(int i = 0; i < 24; i++){',
    '      if(float(i) >= n) break;',
    '      p += stepv;',
    '      float s = skyAt(p) * exp(-distance(p, uLight.xy) / (uLightSize * 9.0));',
    '      acc += s * w; wsum += w; w *= 0.965;',
    '    }',
    '    acc /= max(wsum, 1.0);',
    '    col += uLightCol * acc * uRays * uLight.z * 1.2 * (1.0 - sky * 0.7);',
    '  }',
    // lens vignette
    '  vec2 q = scr / uScreen - 0.5;',
    '  col *= 1.0 - uVig * smoothstep(0.18, 0.75, dot(q, q) * 2.2);',
    '  col = mix(base, clamp(col, 0.0, 1.0), uMix);',
    '  finalColor = vec4(col * c.a, c.a);',
    '}'].join('\n');

  /* ---------------- runtime ---------------- */
  var IMGS = { sky: 'assets/runtime/sky_mask.png', sa: 'assets/runtime/look_sunset_a.png', sb: 'assets/runtime/look_sunset_b.png', na: 'assets/runtime/look_night_a.png', nb: 'assets/runtime/look_night_b.png' };
  var img = {}, pending = 0, maskReady = false;
  // if the graphics card drops the page, switch the living sky off for this visit
  addEventListener('webglcontextlost', function () { window.__skyOff = true; }, true);
  Object.keys(IMGS).forEach(function (k) { pending++; var im = new Image(); im.onload = function () { if (--pending === 0) maskReady = true; }; im.src = IMGS[k]; img[k] = im; });

  var cur = null, U2 = null, filter2 = null, amount = 0, lastT = performance.now(), litByUs = false, filter = null, U = null, coarse = matchMedia('(pointer: coarse)').matches;

  function build(R) {
    var PX = window.__PX;
    function tex(im) { var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0); return PX.Texture.from(cv).source; }
    function group() { return new PX.UniformGroup({
      uCam: { value: new Float32Array(3), type: 'vec3<f32>' },
      uScreen: { value: new Float32Array(2), type: 'vec2<f32>' },
      uLight: { value: new Float32Array(3), type: 'vec3<f32>' },
      uLightCol: { value: new Float32Array(3), type: 'vec3<f32>' },
      uLightSize: { value: 30, type: 'f32' }, uBloom: { value: .4, type: 'f32' },
      uWs: { value: 0, type: 'f32' }, uWn: { value: 0, type: 'f32' },
      uExpo: { value: 1, type: 'f32' }, uSat: { value: 1, type: 'f32' }, uCon: { value: 1, type: 'f32' },
      uTop: { value: new Float32Array(3), type: 'vec3<f32>' }, uHor: { value: new Float32Array(3), type: 'vec3<f32>' },
      uSkyAmt: { value: 0, type: 'f32' }, uRays: { value: 0, type: 'f32' }, uStars: { value: 0, type: 'f32' }, uVig: { value: 0, type: 'f32' },
      uTime: { value: 0, type: 'f32' }, uSteps: { value: coarse ? 16 : 24, type: 'f32' }, uMix: { value: 0, type: 'f32' }
    }); }
    U = group(); U2 = group(); U2.uniforms.uSteps = 0;
    var res = (R.app && R.app.renderer && R.app.renderer.resolution) || 1;
    var prog = PX.GlProgram.from({ vertex: VERT, fragment: FRAG, name: 'testoo-living-sky' });
    var T = { uSky: tex(img.sky), uSA: tex(img.sa), uSB: tex(img.sb), uNA: tex(img.na), uNB: tex(img.nb) };
    var opts = function (g) { return { glProgram: prog, resources: Object.assign({ skyUniforms: g }, T), resolution: coarse ? Math.min(res, 1.5) : res }; };
    filter = new PX.Filter(opts(U));
    filter2 = new PX.Filter(opts(U2));
  }

  function set3(a, v) { a[0] = v[0]; a[1] = v[1]; a[2] = v[2]; }

  // put the painted layers in their own container so the bookshelves are not run through the painting's maps
  var frameCM = null;
  function split(R) {
    if (R.__paint) return;
    var root = R.sceneRoot, Ctor = root.constructor;
    var paint = new Ctor({ label: 'living-sky-paint' });
    var layers = [R.base, R.leaves, R.vinesLayer, R.monkeysLayer, R.stormLayer].filter(Boolean);
    var at = root.getChildIndex(layers[0]);
    root.addChildAt(paint, at);
    layers.forEach(function (l) { paint.addChild(l); });
    R.__paint = paint;
    R.__frame = [R.extension, R.shelves && R.shelves.root].filter(Boolean);
    frameCM = new window.__PX.ColorMatrix();
  }
  var SUN_MUL = [1.04, .8, .62], NIGHT_MUL = [.4, .5, .78];
  function frameGrade(look, mix) {
    var m = [1, 1, 1];
    for (var i = 0; i < 3; i++) {
      var v = 1 + (SUN_MUL[i] - 1) * look.ws;
      v = v + (NIGHT_MUL[i] - v) * look.wn;
      m[i] = 1 + (v * look.expo - 1) * mix * .35; // the shelves are the room you sit in: they only catch a little of the outside light
    }
    frameCM.matrix = [m[0], 0, 0, 0, 0, 0, m[1], 0, 0, 0, 0, 0, m[2], 0, 0, 0, 0, 0, 1, 0];
  }

  /* called by the scene renderer on every frame (replaces its night filter while active) */
  window.__skyGrade = function (R, sceneNight) {
    var now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
    var st = window.__skyState;
    var target = st ? 1 : 0;
    amount += (target - amount) * (1 - Math.exp(-dt * 1.6));
    if (Math.abs(target - amount) < .002) amount = target;

    var app = window.__testoo;
    if (amount <= 0 || !maskReady || !window.__PX || window.__skyOff) {
      if (R.__skyOn) { R.__skyOn = false; R.nightOn = undefined; R.__paint.filters = null; if (R.extension) R.extension.filters = null; if (R.shelves) R.shelves.root.filters = null; restoreNight(app); }
      // outside focus sessions the owl follows the lantern's night
      sleepOwl(app, R, app && app.scene && app.scene.night > .5 ? 1 : 0, dt, app && app.scene ? app.scene.night : 0);
      return false;
    }
    if (!filter) { try { build(R); } catch (e) { console.warn('Living sky unavailable', e); window.__skyGrade = null; return false; } }
    if (!R.__skyOn) { split(R); R.sceneRoot.filters = null; R.__paint.filters = [filter]; if (R.extension) R.extension.filters = [filter2]; if (R.shelves) R.shelves.root.filters = [frameCM]; R.__skyOn = true; }

    if (st) cur = { mode: st.mode, p: Math.max(0, Math.min(1, st.p)) };
    var look = cur ? sample(cur.mode === 'focus' ? FOCUS : BREAK, cur.p) : LOOK.neutral;
    var lp = cur ? lightPos(cur) : [672, 120, 0];
    var u = U.uniforms, root = R.sceneRoot, scr = R.app.screen;
    u.uCam[0] = root.scale.x; u.uCam[1] = root.position.x; u.uCam[2] = root.position.y;
    u.uScreen[0] = scr.width; u.uScreen[1] = scr.height;
    u.uLight[0] = lp[0]; u.uLight[1] = lp[1]; u.uLight[2] = lp.length > 2 ? lp[2] : 0;
    set3(u.uLightCol, cur && cur.mode !== 'focus' ? LOOK.night.sun : look.sun); u.uLightSize = cur && cur.mode !== 'focus' ? LOOK.night.size : look.size; u.uBloom = cur && cur.mode !== 'focus' ? LOOK.night.bloom : look.bloom;
    u.uWs = look.ws; u.uWn = look.wn; u.uExpo = look.expo; u.uSat = look.sat; u.uCon = look.con;
    set3(u.uTop, look.top); set3(u.uHor, look.hor);
    u.uSkyAmt = look.sky; u.uRays = look.rays; u.uStars = look.stars; u.uVig = look.vig;
    u.uTime = now / 1000; u.uMix = amount;
    frameGrade(look, amount);
    var u2 = U2.uniforms;
    for (var key in u) if (key !== 'uSteps') { if (u[key] && u[key].length) u2[key].set(u[key]); else u2[key] = u[key]; }
    u2.uRays = 0;
    U2.update();
    U.update();

    // night life: fireflies, lantern, owl
    if (app && app.scene) {
      var nightLevel = look.night * amount, ln = app.scene.lantern;
      var autoLit = nightLevel > .5;
      if (ln) {
        // the lantern lights itself at nightfall; a tap on it always wins until the sky changes again
        if (autoLit !== lastAuto) { userLit = null; lastAuto = autoLit; }
        if (ln.night !== expectLit && expectLit !== null) userLit = ln.night;
        var lit = userLit !== null ? userLit : autoLit;
        if (ln.night !== lit) ln.toggle();
        expectLit = lit; litByUs = lit;
        app.scene.night = lit ? Math.max(nightLevel, .9) : nightLevel * .3;
      } else app.scene.night = nightLevel;
      sleepOwl(app, R, nightLevel > .5 ? 1 : 0, dt, Math.max(nightLevel, app.scene.night * .6));
    }
    return true;
  };

  var userLit = null, lastAuto = null, expectLit = null;
  var lastDim = '';
  /* The owl falls asleep and wakes like a real one: eyes grow heavy, it nods off and
     catches itself, droops again, then settles; asleep it breathes slowly and now and
     then peeks. Waking, it stirs, blinks the sleep away, looks around and stretches. */
  var KEYS = ['lid', 'tilt', 'drop', 'px', 'py', 'tuft', 'tuft2', 'ruffle'];
  var FALL = [
    [1.8, { lid: .4, drop: 1, py: 1.2, tilt: .008 }], [.5, {}],
    [.4, { lid: .1, drop: -.5, py: -.3, tuft: .22, tuft2: .16, tilt: -.012 }],
    [1.1, { lid: .18, drop: 0, py: .3, tuft: 0, tuft2: 0, tilt: 0 }],
    [2.3, { lid: .7, drop: 1.9, py: 1.6, tilt: .022 }], [.45, { lid: .58, drop: 1.4 }],
    [.8, { lid: .86, drop: 2.5 }], [.35, { lid: .78 }],
    [1.8, { lid: 1, drop: 3.1, tilt: .034, py: 2, tuft: -.16, tuft2: -.2 }]
  ];
  var WAKE = [
    [.5, { ruffle: .03, tuft: .12, tuft2: -.06 }], [.7, { lid: .82, ruffle: 0 }], [.5, { lid: .93 }],
    [1.1, { lid: .5, drop: 1.5, tilt: .016, py: .8 }], [.12, { lid: 1 }], [.2, { lid: .4 }],
    [.7, { lid: .36, px: -1.7, py: .3 }], [.8, { px: 1.7, lid: .3 }], [.12, { lid: 1 }], [.22, { lid: .16 }],
    [.9, { lid: .05, px: 0, py: 0, drop: 0, tilt: 0 }],
    [.6, { tuft: .32, tuft2: .3, ruffle: .035, drop: -.6 }], [.9, { tuft: 0, tuft2: 0, ruffle: 0, lid: 0, drop: 0 }]
  ];
  var PEEK = [[.6, { lid: .84, tuft: .08 }], [.5, {}], [.9, { lid: 1, tuft: 0 }]];
  var owl = { cur: { lid: 0, tilt: 0, drop: 0, px: 0, py: 0, tuft: 0, tuft2: 0, ruffle: 0 }, target: 0, seq: null, k: 0, t: 0, from: null, clock: 0, settled: 0, nextPeek: 18 };
  var calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function play(seq) { owl.seq = seq; owl.k = 0; owl.t = 0; owl.from = Object.assign({}, owl.cur); }
  function sleepOwl(app, R, target, dt, night) {
    // the flowers on the canopy dim with the night too
    var dim = (1 - .5 * Math.min(1, night || 0)).toFixed(2);
    if (dim !== lastDim) { lastDim = dim; document.documentElement.style.setProperty('--flora-light', dim); }
    dt = Math.min(dt || 0, .1); owl.clock += dt;
    if (target !== owl.target) {
      owl.target = target; owl.settled = 0;
      if (calmMotion.matches) play([[3, target ? { lid: 1, drop: 1.5 } : { lid: 0, drop: 0, tilt: 0, py: 0, px: 0, tuft: 0, tuft2: 0, ruffle: 0 }]]);
      else play(target ? FALL : WAKE);
    }
    if (owl.seq) {
      var step = owl.seq[owl.k]; owl.t += dt;
      var u = Math.min(1, owl.t / step[0]), e = u * u * (3 - 2 * u);
      KEYS.forEach(function (key) { if (step[1][key] != null) owl.cur[key] = owl.from[key] + (step[1][key] - owl.from[key]) * e; });
      if (u >= 1) { owl.k++; owl.t = 0; owl.from = Object.assign({}, owl.cur); if (owl.k >= owl.seq.length) owl.seq = null; }
    } else if (owl.target === 1) {
      owl.settled += dt;
      if (!calmMotion.matches && owl.settled > owl.nextPeek) { owl.settled = 0; owl.nextPeek = 16 + Math.random() * 20; play(PEEK); }
    }
    var asleep = owl.target === 1 && owl.cur.lid > .97;
    var br = owl.target === 1 || owl.cur.lid > .5 ? Math.sin(owl.clock * 2 * Math.PI / 4.4) : 0, deep = Math.min(1, owl.cur.lid);
    window.__owlSleep = owl.cur.lid < .005 ? 0 : owl.cur.lid;
    window.__owlPose = (owl.cur.lid < .005 && !owl.seq) ? null : {
      lid: owl.cur.lid, tilt: owl.cur.tilt, drop: owl.cur.drop + br * .35 * deep, px: owl.cur.px, py: owl.cur.py,
      tuft: owl.cur.tuft, tuft2: owl.cur.tuft2, ruffle: owl.cur.ruffle + br * .008 * deep, breath: br * .011 * deep
    };
    if (app && app.scene) placeZzz(app, R, asleep && !owl.seq && owl.settled > .8);
  }
  function restoreNight(app) {
    userLit = null; lastAuto = null; expectLit = null;
    if (!app || !app.scene) return;
    var ln = app.scene.lantern;
    if (ln && litByUs && ln.night) ln.toggle();
    litByUs = false;
    app.scene.night = ln && ln.night ? 1 : 0;
    placeZzz(app, null, false);
  }

  /* ---------------- the sleeping owl ---------------- */
  var zzz = null;
  function placeZzz(app, R, on) {
    if (!zzz) {
      zzz = document.createElement('div');
      zzz.className = 'owl-zzz';
      zzz.setAttribute('aria-hidden', 'true');
      zzz.innerHTML = '<i>z</i><i>z</i><i>Z</i>';
      var host = document.querySelector('[data-stage]') || document.body;
      host.appendChild(zzz);
    }
    zzz.classList.toggle('is-on', !!on);
    if (!on || !R || !app.scene.owl) return;
    var e = app.scene.owl.eyeCenter, root = R.sceneRoot;
    var x = e[0] * root.scale.x + root.position.x, y = e[1] * root.scale.y + root.position.y;
    zzz.style.transform = 'translate(' + (x + 24 * root.scale.x).toFixed(1) + 'px,' + (y - 46 * root.scale.y).toFixed(1) + 'px) scale(' + Math.max(.7, Math.min(1.4, root.scale.x)).toFixed(2) + ')';
  }
})();

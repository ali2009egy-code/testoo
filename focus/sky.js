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

  /* ---------------- looks (keyframes) ---------------- */
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function K(o) {
    return {
      lift: o.lift, gain: o.gain, gamma: o.gamma, sat: o.sat, expo: o.expo, con: o.con,
      top: hex(o.top), hor: hex(o.hor), sky: o.sky, sun: o.sun, rays: o.rays,
      night: o.night || 0, stars: o.stars || 0, vig: o.vig, size: o.size || 38, name: o.name
    };
  }
  var LOOK = {
    neutral: K({ name: '', lift: [0, 0, 0], gain: [1, 1, 1], gamma: 1, sat: 1, expo: 1, con: 1, top: '#6aa3dc', hor: '#fde6bf', sky: 0, sun: [1, 1, 1], rays: 0, vig: 0 }),
    dawn:    K({ name: 'Dawn',        lift: [.05, .02, .07], gain: [1.02, .80, .80], gamma: 1.06, sat: .82, expo: .84, con: 1.00, top: '#3a4677', hor: '#f7a27c', sky: .9,  sun: [1.0, .52, .36], rays: .55, night: .25, stars: .05, vig: .35, size: 44 }),
    morning: K({ name: 'Morning',     lift: [.02, .015, 0], gain: [1.05, 1.00, .93], gamma: 1.00, sat: 1.05, expo: 1.0, con: 1.03, top: '#5f9bd8', hor: '#f6dcb6', sky: .6, sun: [.95, .78, .55], rays: .5, vig: .18, size: 30 }),
    noon:    K({ name: 'Noon',        lift: [0, 0, .01],    gain: [1.02, 1.02, 1.00], gamma: .97, sat: 1.12, expo: 1.08, con: 1.08, top: '#4b92e0', hor: '#d3e8f8', sky: .4,  sun: [1.0, .97, .88], rays: .45, vig: .12, size: 32 }),
    golden:  K({ name: 'Golden hour', lift: [.035, .015, 0], gain: [1.13, .95, .74], gamma: 1.00, sat: 1.14, expo: 1.00, con: 1.06, top: '#6b8dc8', hor: '#ffc96c', sky: .65, sun: [1.0, .70, .30], rays: .85, vig: .25, size: 40 }),
    sunset:  K({ name: 'Sunset',      lift: [.06, .02, .05], gain: [1.10, .72, .62], gamma: 1.06, sat: 1.06, expo: .82, con: 1.05, top: '#3b3d77', hor: '#ff7a48', sky: .9,  sun: [1.0, .45, .22], rays: .9,  night: .15, vig: .38, size: 48 }),
    dusk:    K({ name: 'Dusk',        lift: [.02, .03, .09], gain: [.55, .60, .86], gamma: 1.12, sat: .70, expo: .70, con: 1.00, top: '#131a3c', hor: '#6b5a90', sky: .92, sun: [.85, .42, .52], rays: .12, night: .65, stars: .45, vig: .5, size: 46 }),
    night:   K({ name: 'Night',       lift: [0, .025, .08], gain: [.38, .47, .78], gamma: 1.14, sat: .55, expo: .68, con: 1.02, top: '#04071a', hor: '#1b2552', sky: .96, sun: [.62, .72, 1.0], rays: .16, night: 1, stars: 1, vig: .6, size: 22 }),
    predawn: K({ name: 'Before dawn', lift: [.02, .02, .08], gain: [.45, .48, .78], gamma: 1.12, sat: .6,  expo: .66, con: 1.00, top: '#0d1433', hor: '#5a4a7e', sky: .95, sun: [.9, .5, .55], rays: .08, night: .8, stars: .6, vig: .5, size: 30 })
  };
  // focus: one day; breaks: the night between days
  var FOCUS = [[0, 'dawn'], [.12, 'morning'], [.45, 'noon'], [.72, 'golden'], [.88, 'sunset'], [1, 'dusk']];
  var BREAK = [[0, 'dusk'], [.25, 'night'], [.72, 'night'], [.9, 'predawn'], [1, 'dawn']];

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
  function lightPos(st) {
    // the sun rises bottom-left, peaks above the canopy, sets bottom-right
    if (st.mode === 'focus') {
      var a = st.p;
      return [80 + a * 1184, 650 - Math.sin(a * Math.PI) * 590];
    }
    // the moon arcs across the night, the sun waits under the left horizon
    var q = st.p;
    if (q < .82) { var m = q / .82; return [1180 - m * 980, 560 - Math.sin(m * Math.PI) * 400]; }
    return [80, 700 - (q - .82) / .18 * 50];
  }

  /* public: label for the current sky */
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
    'uniform highp vec4 uInputSize;', 'uniform highp vec4 uOutputFrame;',
    'uniform vec3 uCam;', 'uniform vec2 uScreen;', 'uniform vec2 uLight;', 'uniform vec3 uLightCol;', 'uniform float uLightSize;',
    'uniform vec3 uLift;', 'uniform vec3 uGain;', 'uniform float uGamma;', 'uniform float uSat;', 'uniform float uExpo;', 'uniform float uCon;',
    'uniform vec3 uTop;', 'uniform vec3 uHor;', 'uniform float uSkyAmt;', 'uniform float uRays;', 'uniform float uStars;', 'uniform float uVig;',
    'uniform float uTime;', 'uniform float uSteps;', 'uniform float uMix;',
    'const vec2 SRC = vec2(1344.0, 756.0);',
    'float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }',
    'float skyAt(vec2 src){ vec2 uv = src / SRC; if(uv.x<0.0||uv.y<0.0||uv.x>1.0||uv.y>1.0) return 0.0; return texture(uSky, uv).r; }',
    'void main(){',
    '  vec4 c = texture(uTexture, vTextureCoord);',
    '  if(c.a <= 0.0){ finalColor = c; return; }',
    '  vec3 base = c.rgb / c.a;',
    '  vec3 col = base;',
    '  vec2 scr = vTextureCoord * uInputSize.xy + uOutputFrame.xy;',
    '  vec2 src = (scr - uCam.yz) / uCam.x;',
    '  float sky = skyAt(src);',
    // sky: new gradient, keep the painted clouds as luminance detail
    '  float h = clamp((src.y - 300.0) / 340.0, 0.0, 1.0);',
    '  vec3 grad = mix(uTop, uHor, pow(h, 0.85));',
    '  float l = dot(base, vec3(0.299, 0.587, 0.114));',
    '  vec3 skyCol = grad * (0.62 + 0.75 * l);',
    '  float d = distance(src, uLight);',
    '  float disc = smoothstep(uLightSize, uLightSize * 0.82, d);',
    '  float halo = exp(-d / (uLightSize * 3.0)) * 0.5 + exp(-d / (uLightSize * 10.0)) * 0.22;',
    '  skyCol += uLightCol * (disc * 1.3 + halo);',
    '  skyCol = skyCol / (1.0 + 0.45 * max(skyCol - 0.78, 0.0));',
    '  float st = step(0.9965, hash(floor(src * 0.55))) * (0.55 + 0.45 * sin(uTime * 2.3 + hash(floor(src * 0.55)) * 40.0));',
    '  skyCol += vec3(st) * uStars * (1.0 - h * 0.7);',
    '  col = mix(col, skyCol, sky * uSkyAmt);',
    // photographic grade
    '  col *= uExpo;',
    '  col = col * uGain + uLift * (1.0 - col);',
    '  col = pow(max(col, 0.0), vec3(uGamma));',
    '  float L = dot(col, vec3(0.2126, 0.7152, 0.0722));',
    '  col = mix(vec3(L), col, uSat);',
    '  col = (col - 0.5) * uCon + 0.5;',
    // god rays: march from this pixel toward the light, collecting lit sky through the leaves
    '  if(uRays > 0.001){',
    '    vec2 dir = uLight - src;',
    '    float n = uSteps;',
    '    vec2 stepv = dir / n * 0.92;',
    '    vec2 p = src + stepv * hash(scr + fract(uTime));',
    '    float acc = 0.0; float w = 1.0; float wsum = 0.0;',
    '    for(int i = 0; i < 48; i++){',
    '      if(float(i) >= n) break;',
    '      p += stepv;',
    '      float s = skyAt(p);',
    '      float near = exp(-distance(p, uLight) / (uLightSize * 7.0));',
    '      acc += s * (0.35 + near) * w; wsum += w; w *= 0.97;',
    '    }',
    '    acc /= max(wsum, 1.0);',
    '    float fall = exp(-length(dir) / 900.0);',
    '    col += uLightCol * acc * uRays * (0.55 + 0.9 * fall) * (1.0 - sky * 0.5);',
    '  }',
    // vignette
    '  vec2 q = scr / uScreen - 0.5;',
    '  col *= 1.0 - uVig * smoothstep(0.25, 0.85, dot(q, q) * 2.0);',
    '  col = mix(base, clamp(col, 0.0, 1.0), uMix);',
    '  finalColor = vec4(col * c.a, c.a);',
    '}'].join('\n');

  /* ---------------- runtime ---------------- */
  var mask = new Image(), maskReady = false;
  mask.onload = function () { maskReady = true; };
  mask.src = 'assets/runtime/sky_mask.png';

  var cur = null, amount = 0, lastT = performance.now(), litByUs = false, filter = null, U = null, coarse = matchMedia('(pointer: coarse)').matches;

  function build(R) {
    var PX = window.__PX;
    var cv = document.createElement('canvas'); cv.width = mask.naturalWidth; cv.height = mask.naturalHeight;
    cv.getContext('2d').drawImage(mask, 0, 0);
    var tex = PX.Texture.from(cv);
    U = new PX.UniformGroup({
      uCam: { value: new Float32Array(3), type: 'vec3<f32>' },
      uScreen: { value: new Float32Array(2), type: 'vec2<f32>' },
      uLight: { value: new Float32Array(2), type: 'vec2<f32>' },
      uLightCol: { value: new Float32Array(3), type: 'vec3<f32>' },
      uLightSize: { value: 38, type: 'f32' },
      uLift: { value: new Float32Array(3), type: 'vec3<f32>' },
      uGain: { value: new Float32Array([1, 1, 1]), type: 'vec3<f32>' },
      uGamma: { value: 1, type: 'f32' }, uSat: { value: 1, type: 'f32' }, uExpo: { value: 1, type: 'f32' }, uCon: { value: 1, type: 'f32' },
      uTop: { value: new Float32Array(3), type: 'vec3<f32>' }, uHor: { value: new Float32Array(3), type: 'vec3<f32>' },
      uSkyAmt: { value: 0, type: 'f32' }, uRays: { value: 0, type: 'f32' }, uStars: { value: 0, type: 'f32' }, uVig: { value: 0, type: 'f32' },
      uTime: { value: 0, type: 'f32' }, uSteps: { value: coarse ? 24 : 40, type: 'f32' }, uMix: { value: 0, type: 'f32' }
    });
    var res = (R.app && R.app.renderer && R.app.renderer.resolution) || 1;
    filter = new PX.Filter({
      glProgram: PX.GlProgram.from({ vertex: VERT, fragment: FRAG, name: 'testoo-living-sky' }),
      resources: { skyUniforms: U, uSky: tex.source },
      resolution: coarse ? Math.min(res, 1.5) : res
    });
  }

  function set3(a, v) { a[0] = v[0]; a[1] = v[1]; a[2] = v[2]; }

  /* called by the scene renderer on every frame (replaces its night filter while active) */
  window.__skyGrade = function (R, sceneNight) {
    var now = performance.now(), dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
    var st = window.__skyState;
    var target = st ? 1 : 0;
    amount += (target - amount) * (1 - Math.exp(-dt * 1.6));
    if (Math.abs(target - amount) < .002) amount = target;

    var app = window.__testoo;
    if (amount <= 0 || !maskReady || !window.__PX) {
      if (R.__skyOn) { R.__skyOn = false; R.nightOn = undefined; restoreNight(app); }
      window.__owlSleep = 0;
      return false;
    }
    if (!filter) { try { build(R); } catch (e) { console.warn('Living sky unavailable', e); window.__skyGrade = null; return false; } }
    if (!R.__skyOn) { R.sceneRoot.filters = [filter]; R.__skyOn = true; }

    if (st) cur = { mode: st.mode, p: Math.max(0, Math.min(1, st.p)) };
    var look = cur ? sample(cur.mode === 'focus' ? FOCUS : BREAK, cur.p) : LOOK.neutral;
    var lp = cur ? lightPos(cur) : [672, 120];
    var u = U.uniforms, root = R.sceneRoot, scr = R.app.screen;
    u.uCam[0] = root.scale.x; u.uCam[1] = root.position.x; u.uCam[2] = root.position.y;
    u.uScreen[0] = scr.width; u.uScreen[1] = scr.height;
    u.uLight[0] = lp[0]; u.uLight[1] = lp[1];
    set3(u.uLightCol, look.sun); u.uLightSize = look.size;
    set3(u.uLift, look.lift); set3(u.uGain, look.gain);
    u.uGamma = look.gamma; u.uSat = look.sat; u.uExpo = look.expo; u.uCon = look.con;
    set3(u.uTop, look.top); set3(u.uHor, look.hor);
    u.uSkyAmt = look.sky; u.uRays = look.rays; u.uStars = look.stars; u.uVig = look.vig;
    u.uTime = now / 1000; u.uMix = amount;
    U.update();

    // night life: fireflies, lantern, owl
    if (app && app.scene) {
      var nightLevel = look.night * amount;
      app.scene.night = Math.max(nightLevel, app.scene.lantern && app.scene.lantern.night && !litByUs ? 1 : 0);
      var ln = app.scene.lantern;
      if (ln) {
        if (nightLevel > .55 && !ln.night) { ln.toggle(); litByUs = true; }
        else if (nightLevel < .4 && ln.night && litByUs) { ln.toggle(); litByUs = false; }
      }
      var sleep = st && st.mode !== 'focus' ? 1 : 0;
      window.__owlSleep += (sleep - (window.__owlSleep || 0)) * (1 - Math.exp(-dt * 1.2));
      if (window.__owlSleep < .02 && !sleep) window.__owlSleep = 0;
      placeZzz(app, R, sleep && amount > .5);
    }
    return true;
  };

  function restoreNight(app) {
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

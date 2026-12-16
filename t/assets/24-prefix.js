/* 24-prefix.js - THE 83, one compact screen (1207). His words 2026-12-07: «no need for this to take a full page - optimising ... I want it
   smaller and like the intro animations, exactly the same. Steal the ground of N2 and the font of N1» · «signature is particles».
   (1) THE 83 IN LIT LAMPS (1209, his words: «the dots are so basic ... make a new one with our new dot system - way more premium»): the
       numeral is sampled once in the display face on a hex grid; every point is a lamp = a pre-rendered sprite (warm-white core, brand-orange
       body, soft halo; size and brightness by stroke thickness and depth), added light on ONE 2D canvas. When the section enters, the lamps
       STREAM in (QStreams' silk: the 8 from the left, the 3 from the right, each head with a fading trail) and land with a flash; then the
       numeral lives: a slow breath, a wave of light, rare sparks, a faint drift. A dim ambient stream flows behind; a few out-of-focus lamps
       give depth; a soft orange bloom and a pool of light on a dark ground sit under it (pre-painted once). No floor grid, no reflection.
       PERF: drawImage only (no shadowBlur, no gradients per frame, no allocations per frame), DPR <= 2, drawn only on screen (QC.loop),
       60 fps while the stream flies, 30 fps once it rests; reduced motion / #still = the final frame, drawn once. Test: ?pxt=1.2 freezes the clock.
   (2) "See your new number": a local tool. The number never leaves the page: no form, no fetch, no storage.
   THE RULE (QCell's campaign art + PURA's national plan, live since 4 September 2026): old 3XX XXXX -> 83 3XX XXXX, old 5XX XXXX -> 83 5XX XXXX. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('prefix'), QC = W.QC;
  if (!sec || !QC) return;
  var $ = function (s) { return sec.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  var RULE = { prefix: '83', starts: ['3', '5'], len: 7 };

  if (W.QSound && W.QSound.define) {
    W.QSound.define('px-tick', function (k, t) { k.osc(t, 'sine', 900, 1340, .05, .004, .15, .07); k.noise(t, .014, 'bandpass', 3200, 2600, 2, .07, .001); });
    W.QSound.define('px-chime', function (k, t) { k.bell(t, 783.99, .2, .9, -.25); k.bell(t + .11, 987.77, .18, 1, 0); k.bell(t + .22, 1174.66, .18, 1.2, .25); k.bell(t + .36, 1567.98, .12, 1.5, 0); });
    W.QSound.define('px-conf', function (k, t) { for (var i = 0; i < 7; i++) k.bell(t + i * .055 + k.rnd() * .03, 1800 + k.rnd() * 2400, .05, .35, k.rnd() * 1.4 - .7); });
  }

  /* ================= 1. the 83 in lit lamps (2D canvas, pre-rendered sprites) ================= */
  var M = Math;
  function rng(s) { var a = s >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = M.imul(a ^ a >>> 15, 1 | a); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* a sprite = one radial gradient painted once into a small canvas; every frame only drawImage()s it (no shadowBlur, no per-frame gradients) */
  function sprite(sz, stops) {
    var c = d.createElement('canvas'), x = c.getContext('2d'), r = sz / 2, g;
    c.width = c.height = sz; if (!x) return c;
    g = x.createRadialGradient(r, r, 0, r, r, r);
    for (var i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    x.fillStyle = g; x.fillRect(0, 0, sz, sz); return c;
  }
  var SB = 0.2;                                                                          // the bead body = 20% of the sprite's radius; the rest is halo
  function sprites() {
    return {
      lamp: sprite(96, [0, 'rgba(255,240,214,1)', .045, 'rgba(255,214,140,1)', .1, 'rgba(255,152,40,1)', .16, 'rgba(255,116,0,1)', .2, 'rgba(214,66,6,.95)',
        .215, 'rgba(232,74,6,.36)', .3, 'rgba(232,74,6,.16)', .5, 'rgba(210,60,6,.05)', 1, 'rgba(180,50,6,0)']),
      deep: sprite(64, [0, 'rgba(255,150,50,1)', .1, 'rgba(250,104,10,1)', .19, 'rgba(196,52,6,.9)', .22, 'rgba(210,56,6,.26)', .4, 'rgba(190,50,6,.07)', 1, 'rgba(160,40,6,0)']),
      glow: sprite(64, [0, 'rgba(255,110,14,.3)', .35, 'rgba(240,84,8,.13)', .7, 'rgba(200,56,6,.03)', 1, 'rgba(180,50,6,0)']),
      core: sprite(64, [0, 'rgba(255,250,236,1)', .1, 'rgba(255,232,184,.9)', .22, 'rgba(255,170,70,.35)', .5, 'rgba(255,120,20,.08)', 1, 'rgba(255,110,10,0)']),
      soft: sprite(64, [0, 'rgba(255,128,34,.55)', .5, 'rgba(250,110,24,.42)', .68, 'rgba(240,96,16,.16)', 1, 'rgba(230,86,10,0)'])
    };
  }

  QC.ready(function () {
    var scene = $('.px-scene'), cv = $('.px-cv'), cx2 = null;
    if (!scene || !cv) return;
    try { cx2 = cv.getContext('2d');   /* 1216e: a see-through canvas - the light lands on the fixed ground (15-ground.js), no black or navy slab */ } catch (e) { /* */ }
    if (!cx2) { sec.classList.add('px-nogl'); return; }
    var TEST = /[?&]pxt=([\d.]+)/.exec(location.search), calm = (QC.reduced || QC.still) && !TEST;
    var SP = sprites(), bloom = d.createElement('canvas'), bx = bloom.getContext('2d');
    var N = 0, NA = 0, TG = { g: .05, ay: .78 }, w = 1, h = 1, dpr = 1, W2 = 1, H2 = 1, ox = 0, oy = 0, S = 100, END = 3;
    /* per lamp (normalised, filled once): home, depth, thickness, phase, delay, which side it streams in from, the stream's own lane */
    var nX, nY, nZ, nK, nP, nD, nSide, nLane, nLift;
    /* per lamp (device px, at every layout): home, start, bend, size */
    var hX, hY, sX, sY, cX, cY, rD;
    /* the ambient stream: dim lamps flowing through the scene behind the numeral (QStreams' silk), + a few out-of-focus lamps (depth) */
    var aU, aS, aY, aZ, aP, NB = 7, bX, bY, bR, bA;

    function sample(want) {
      var cw = 560, ch = 400, c2 = d.createElement('canvas'), x2 = null, pts = [];
      c2.width = cw; c2.height = ch;
      try { x2 = c2.getContext('2d', { willReadFrequently: true }); } catch (e) { /* */ }
      if (!x2) return pts;
      x2.fillStyle = '#000'; x2.fillRect(0, 0, cw, ch); x2.fillStyle = '#fff'; x2.textAlign = 'center'; x2.textBaseline = 'alphabetic';
      x2.font = '800 330px "Satoshi","Arial Black","Segoe UI",system-ui,sans-serif';
      try { x2.letterSpacing = '10px'; } catch (e) { /* */ }
      var mt = x2.measureText('83'), asc = mt.actualBoundingBoxAscent || 240, desc = mt.actualBoundingBoxDescent || 0;
      x2.fillText('83', cw / 2, ch / 2 + (asc - desc) / 2);
      var im = x2.getImageData(0, 0, cw, ch).data, area = 0, x0 = cw, x1 = 0, y0 = ch, y1 = 0, x, y;
      var inside = function (px, py) { px = px | 0; py = py | 0; return px >= 0 && py >= 0 && px < cw && py < ch && im[(py * cw + px) * 4] > 127; };
      for (y = 0; y < ch; y += 2) for (x = 0; x < cw; x += 2) if (im[(y * cw + x) * 4] > 127) { area += 4; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (area < 2000) return pts;
      var gp = M.sqrt(area / (0.866 * want)), row = 0, DIR = [1, 0, .5, .866, -.5, .866, -1, 0, -.5, -.866, .5, -.866];
      for (y = y0 - gp; y <= y1 + gp; y += gp * .866, row++) {
        for (x = x0 - gp + (row % 2 ? gp * .5 : 0); x <= x1 + gp; x += gp) {
          if (!inside(x, y)) continue;
          var k = 0;
          for (var q = 0; q < 12; q += 2) { if (inside(x + DIR[q] * gp * 1.15, y + DIR[q + 1] * gp * 1.15)) k++; if (inside(x + DIR[q] * gp * 2.3, y + DIR[q + 1] * gp * 2.3)) k++; }
          pts.push(x, y, k / 12);
        }
      }
      var half = (x1 - x0) / 2, mx0 = (x0 + x1) / 2, my0 = (y0 + y1) / 2;
      TG.g = gp / half; TG.ay = (y1 - y0) / 2 / half;
      for (var i = 0; i < pts.length; i += 3) { pts[i] = (pts[i] - mx0) / half; pts[i + 1] = (pts[i + 1] - my0) / half; }
      return pts;
    }
    function F(n) { return new Float32Array(n); }
    function fill() {
      var r = rng(8383), pts = sample(QC.touch ? 290 : 400), i, side;
      N = pts.length / 3; if (!N) return;
      nX = F(N); nY = F(N); nZ = F(N); nK = F(N); nP = F(N); nD = F(N); nSide = F(N); nLane = F(N); nLift = F(N);
      hX = F(N); hY = F(N); sX = F(N); sY = F(N); cX = F(N); cY = F(N); rD = F(N);
      END = 0;
      for (i = 0; i < N; i++) {
        nX[i] = pts[i * 3]; nY[i] = pts[i * 3 + 1]; nK[i] = pts[i * 3 + 2];
        nZ[i] = r() * 2 - 1; nP[i] = r() * 6.2832;
        nX[i] += (r() - .5) * TG.g * .22; nY[i] += (r() - .5) * TG.g * .22;          // a touch off the grid: hand-set lamps, not an LED sign
        side = nX[i] < 0 ? -1 : 1; nSide[i] = side;                                    // the 8 streams in from the left, the 3 from the right
        nLane[i] = (r() + r() + r()) / 3 - .5; nLift[i] = r() * 2 - 1;
        /* the far end of each digit fills first: the stream runs through the near end to reach it */
        var reach = (1 - side * nX[i]) / 2;                                            // 0 = at the entry edge .. 1 = far side
        nD[i] = .12 + (1 - reach) * .95 + r() * .32 + (side > 0 ? .16 : 0);
        if (nD[i] + 1.15 > END) END = nD[i] + 1.15;
      }
      NA = QC.touch ? 34 : 54; aU = F(NA); aS = F(NA); aY = F(NA); aZ = F(NA); aP = F(NA);
      for (i = 0; i < NA; i++) { aU[i] = r(); aS[i] = .018 + r() * .03; aY[i] = (r() + r() - 1) * .5; aZ[i] = r(); aP[i] = r() * 6.2832; }
      bX = F(NB); bY = F(NB); bR = F(NB); bA = F(NB);
      for (i = 0; i < NB; i++) { bX[i] = (i + .3 + r() * .4) / NB; bY[i] = r() < .5 ? .08 + r() * .22 : .7 + r() * .26; bR[i] = 16 + r() * 26; bA[i] = .06 + r() * .1; }
      layout();
    }
    function paintBloom() {
      bloom.width = W2; bloom.height = H2; if (!bx) return;
      var g, s = S * dpr, cy = oy, cxp = ox;
      bx.clearRect(0, 0, W2, H2);
      bx.save(); bx.translate(cxp, cy); bx.scale(1.25, .78);                             // the warm air around the numeral
      g = bx.createRadialGradient(0, 0, 0, 0, 0, s * 1.5);
      g.addColorStop(0, 'rgba(255,104,12,.2)'); g.addColorStop(.35, 'rgba(232,74,6,.1)'); g.addColorStop(.7, 'rgba(160,44,8,.035)'); g.addColorStop(1, 'rgba(120,30,6,0)');
      bx.fillStyle = g; bx.fillRect(-s * 1.6, -s * 1.6, s * 3.2, s * 3.2); bx.restore();
      var fy = cy + TG.ay * s + 10 * dpr;                                                // the pool of light the numeral throws on a dark ground
      bx.save(); bx.translate(cxp, fy); bx.scale(1, .16);
      g = bx.createRadialGradient(0, 0, 0, 0, 0, s * 1.3);
      g.addColorStop(0, 'rgba(255,128,30,.34)'); g.addColorStop(.3, 'rgba(240,90,10,.14)'); g.addColorStop(1, 'rgba(200,60,6,0)');
      bx.fillStyle = g; bx.fillRect(-s * 1.4, -s * 1.4, s * 2.8, s * 2.8); bx.restore();
      g = bx.createLinearGradient(cxp - s * 1.25, 0, cxp + s * 1.25, 0);                // a hairline horizon where the light meets the ground
      g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(.5, 'rgba(255,170,90,.3)'); g.addColorStop(1, 'rgba(255,150,60,0)');
      bx.fillStyle = g; bx.fillRect(cxp - s * 1.25, fy - .5 * dpr, s * 2.5, dpr);
    }
    function layout() {
      w = scene.clientWidth || 1; h = scene.clientHeight || 1; dpr = M.min(W.devicePixelRatio || 1, 2);
      W2 = M.round(w * dpr); H2 = M.round(h * dpr);
      if (cv.width !== W2 || cv.height !== H2) { cv.width = W2; cv.height = H2; }
      var numH = M.max(140, M.min(200, h * .66));
      S = numH / 2 / TG.ay; ox = w / 2 * dpr; oy = (M.max(8, h * .04) + numH / 2) * dpr;
      if (!N) return;
      var s = S * dpr, gpx = TG.g * s, i, side, lane;
      for (i = 0; i < N; i++) {
        side = nSide[i]; lane = nLane[i];
        hX[i] = ox + nX[i] * s; hY[i] = oy + nY[i] * s;
        rD[i] = gpx * (.2 + .15 * nK[i]) * (1 + .24 * nZ[i]) / SB * 2;                // sprite size (device px): body by thickness and depth
        /* the stream: enters low on its own side as a narrow silk band, swings wide, curls up into place */
        sX[i] = side < 0 ? -24 * dpr : W2 + 24 * dpr; sY[i] = H2 * (side < 0 ? .78 : .2) + lane * 26 * dpr;
        cX[i] = ox + side * (s * .35 + nLift[i] * s * .25); cY[i] = H2 * (side < 0 ? .98 : .02) + lane * 40 * dpr;
      }
      paintBloom();
      if (calm || TEST || !alive) draw(performance.now(), 0, true);
    }

    var alive = !!TEST, t0 = 0, time = TEST ? +TEST[1] : 0, acc = 0, shown = false, chimed = calm || !!TEST;
    function lamp(img, x, y, sz, a) { if (a < .01) return; cx2.globalAlpha = a > 1 ? 1 : a; cx2.drawImage(img, x - sz / 2, y - sz / 2, sz, sz); }
    function draw(now, dt, force) {
      if (!N) return;
      var el = 0, i;
      if (calm) el = END + 4; else if (TEST) el = time; else if (alive) el = (now - t0) / 1000;
      var settled = el > END + .5;
      if (!force && !TEST) {                                                            // 60 fps while the stream flies, 30 fps once it rests
        time += dt / 1000; acc += dt;
        if ((settled || !alive) && acc < 32) return;
        acc = 0;
      }
      var T = calm ? 6 : time;
      var lit = M.min(1, M.max(0, (el - .3) / (END - .3))); lit = lit * lit * (3 - 2 * lit);
      cx2.globalCompositeOperation = 'source-over'; cx2.globalAlpha = 1;
      cx2.clearRect(0, 0, W2, H2);                                                    // 1216e: no navy slab - the ground under the canvas is the fixed ground (15-ground.js), the canvas draws only its light
      cx2.globalCompositeOperation = 'lighter';
      if (lit > .01) { cx2.globalAlpha = lit * (.9 + .1 * M.sin(T * .7)); cx2.drawImage(bloom, 0, 0); }
      /* depth: big out-of-focus lamps far behind and near the lens */
      for (i = 0; i < NB; i++) lamp(SP.soft, bX[i] * W2 + M.sin(T * .11 + i * 2.1) * 8 * dpr, bY[i] * H2 + M.cos(T * .09 + i) * 6 * dpr, bR[i] * 2 * dpr, bA[i] * (.35 + .65 * lit));
      /* the ambient stream: small lamps flowing through, behind the numeral */
      var ay0 = oy + TG.ay * S * dpr * .35;
      for (i = 0; i < NA; i++) {
        var u = (aU[i] + T * aS[i]) % 1, ux = -.08 + u * 1.16;
        var yy = ay0 + (aY[i] * 70 + M.sin(ux * 5.2 + T * .25 + aP[i] * .3) * 22 - (ux - .5) * 50) * dpr;
        var z = aZ[i], sz = (3 + z * 5) * dpr * 4.4;
        lamp(z < .3 ? SP.soft : SP.lamp, ux * W2, yy, z < .3 ? sz * .55 : sz, (.16 + .3 * z) * M.sin(u * 3.1416) * (.45 + .55 * lit));
      }
      /* the numeral: each lamp streams in along its curve, lands with a flash, then lives (breath, a slow wave of light, rare sparks, a faint drift) */
      var wave = ((T * .16) % 1.6) - .3;
      for (i = 0; i < N; i++) {
        var p = (el - nD[i]) / 1.05, x, y, a, sz2 = rD[i], hot = 0, dz = nZ[i], ph = nP[i];
        if (p <= 0) continue;
        var base = (.7 + .22 * nK[i]) * (.78 + .22 * dz);
        if (p < 1) {
          var e = 1 - (1 - p) * (1 - p) * (1 - p), q, m, bxp, byp;
          for (var k = 3; k >= 0; k--) {                                                 // the head and its fading trail along the same curve
            q = e - k * .045; if (q < 0) continue; m = 1 - q;
            bxp = m * m * sX[i] + 2 * m * q * cX[i] + q * q * hX[i]; byp = m * m * sY[i] + 2 * m * q * cY[i] + q * q * hY[i];
            if (k) lamp(SP.core, bxp, byp, sz2 * (.62 - k * .1), (.5 - k * .13) * M.min(1, p * 5));
            else { x = bxp; y = byp; }
          }
          a = base * M.min(1, p * 4); sz2 *= .7 + .3 * e; hot = .5 * (1 - e);
        } else {
          var since = (p - 1) * 1.05, arr = M.exp(-since * 3.2);
          x = hX[i] + M.sin(T * .5 + ph) * .55 * dpr; y = hY[i] + M.cos(T * .43 + ph * 1.3) * .55 * dpr;
          var wv = M.exp(-M.pow((nX[i] * .5 + .5 - wave) * 5, 2));
          var spark = M.pow(M.max(0, M.sin(T * .37 + ph * 9.7)), 40);
          a = base * (.88 + .12 * M.sin(T * 1.1 + ph * 3)) + .35 * wv + .5 * arr;
          hot = .85 * arr + .55 * wv * nK[i] + .9 * spark;
          sz2 *= 1 + .12 * arr + .06 * wv + .22 * spark;
        }
        var deep = nK[i] < .5 || dz < -.55, key = (1 - nY[i]) * .5 * nK[i];             // the stroke's heart and its top run hot; edges and the back run deep
        if (p >= 1 && (i % 4) === 0) lamp(SP.glow, x, y, rD[i] * 2.6, .55 * lit);       // the bloom that follows the shape
        lamp(deep ? SP.deep : SP.lamp, x, y, deep ? sz2 * .66 : sz2, deep ? a * .8 : a);
        hot += deep ? 0 : .5 * key * key + (dz > .5 && nK[i] > .75 ? .35 : 0);
        if (hot > .04) lamp(SP.core, x, y, sz2 * .5, hot);
      }
      if (!chimed && el > END * .8) { chimed = true; QC.sfx('px-conf', { gain: .5 }); }
      if (!shown) { shown = true; cv.classList.add('px-live'); }
    }
    fill();
    if (d.fonts && d.fonts.load) { try { d.fonts.load('800 100px "Satoshi"', '83').then(function () { fill(); }, function () { }); } catch (e) { /* */ } }
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(scene); } catch (e) { /* */ } } else W.addEventListener('resize', layout);
    W.__pxScene = function () { return { lamps: N, ambient: NA, end: END, alive: alive, dpr: dpr, w: W2, h: H2, spacing: TG.g * S }; };
    if (calm || TEST) return;
    QC.inview(scene, function (v) { if (v && !alive) { alive = true; t0 = performance.now(); } }, '0px 0px -22% 0px');
    QC.loop(scene, draw);
  });

  /* ================= 2. the tool ================= */
  QC.ready(function () {
    var card = $('.px-card'), input = $('.px-in'), slots = $$('.px-n'), msg = $('#px-msg'), say = $('#px-say'), clr = $('.px-clear'), tryB = $('.px-try');
    if (!card || !input || slots.length !== RULE.len) return;
    var shown = '', state = '', demo = false, timers = [];

    function text(key, vars) {
      var s = msg.getAttribute('data-' + key) || '';
      for (var v in vars) s = s.replace('{' + v + '}', vars[v]);
      return s;
    }
    function pretty(n) { return RULE.prefix + ' ' + n.slice(0, 3) + ' ' + n.slice(3); }
    function setMsg(key, vars, warn) { var s = text(key, vars); if (msg.textContent !== s) msg.textContent = s; msg.classList.toggle('px-warn', !!warn); }
    function paint(n, quiet) {                               // n = the old digits to show (0..7)
      for (var i = 0; i < RULE.len; i++) {
        var ch = n.charAt(i), el = slots[i];
        if (el.textContent === ch) continue;
        el.textContent = ch;
        el.classList.remove('px-pop');
        if (ch && !quiet) { void el.offsetWidth; el.classList.add('px-pop'); QC.sfx('px-tick', { rate: 1 + i * .06, gain: demo ? .7 : 1 }); }
      }
      card.classList.toggle('px-on', n.length > 0);
      shown = n;
    }
    function finish(n, key, quiet) {
      if (state === 'done:' + n) return;
      state = 'done:' + n;
      setMsg(key, { n: pretty(n) });
      say.textContent = 'Your new number is ' + pretty(n) + '.';
      if (quiet) return;
      card.classList.remove('px-done'); void card.offsetWidth; card.classList.add('px-done');
      QC.sfx('px-chime');
    }
    // what was typed -> what to show. Digits only; "+220" in front is dropped; an "83..." number of nine digits is already new.
    function read(raw, quiet) {
      var v = raw.replace(/\D/g, '');
      if (v.length > 9 && v.indexOf('220') === 0) v = v.slice(3);
      clr.hidden = !v.length;
      if (!v.length) { paint('', true); state = ''; say.textContent = ''; setMsg('idle'); return ''; }
      if (v.charAt(0) === '8') {                              // the new form, typed in full
        var ok83 = v.slice(0, 2) === RULE.prefix.slice(0, v.length < 2 ? 1 : 2), rest = v.slice(2, 9);
        if (ok83 && (!rest.length || RULE.starts.indexOf(rest.charAt(0)) > -1)) {
          paint(rest, quiet);
          if (rest.length === RULE.len) finish(rest, 'new', quiet); else { state = ''; setMsg('more', { k: RULE.len - rest.length }); }
          return v.slice(0, 2) + (rest.length ? ' ' + rest.slice(0, 3) + (rest.length > 3 ? ' ' + rest.slice(3) : '') : '');
        }
      }
      if (RULE.starts.indexOf(v.charAt(0)) < 0) {             // not a QCell range
        paint('', true); say.textContent = '';
        if (state !== 'other') { state = 'other'; if (!quiet) QC.sfx('drop', { gain: .6 }); }
        setMsg('other', null, true);
        return v.slice(0, 3) + (v.length > 3 ? ' ' + v.slice(3, 7) : '');
      }
      var n = v.slice(0, RULE.len);
      paint(n, quiet);
      if (n.length === RULE.len) finish(n, demo ? 'demo' : 'ok', quiet); else { state = ''; say.textContent = ''; setMsg('more', { k: RULE.len - n.length }); }
      return n.slice(0, 3) + (n.length > 3 ? ' ' + n.slice(3) : '');
    }
    function stopDemo() { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }
    function clearAll() { stopDemo(); demo = false; input.value = ''; card.classList.remove('px-done'); read('', true); }
    function runDemo(n, quiet) {
      stopDemo(); demo = true; state = ''; card.classList.remove('px-done');
      if (quiet) { input.value = read(n, true); return; }
      input.value = ''; read('', true); setMsg('demo');
      for (var i = 1; i <= n.length; i++) (function (i) {
        timers.push(setTimeout(function () { input.value = read(n.slice(0, i)); if (i < n.length) setMsg('demo'); }, 260 + i * 170));
      })(i);
    }

    input.addEventListener('input', function () {
      if (demo) { stopDemo(); demo = false; }
      var atEnd = input.selectionStart == null || input.selectionStart >= input.value.length;
      var f = read(input.value);
      if (atEnd && f !== input.value) input.value = f;
    });
    input.addEventListener('focus', function () { if (demo) clearAll(); });
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') input.blur(); });
    clr.addEventListener('click', function () { clearAll(); });
    tryB.addEventListener('click', function () { runDemo(tryB.getAttribute('data-n') || '3003779'); });

    // the first time the card is seen it shows itself once, with QCell's own QFiber line (the visitor has typed nothing yet)
    var seen = false;
    if (QC.still || QC.reduced) runDemo(tryB.getAttribute('data-n') || '3003779', true);
    else QC.inview(card, function (v) {
      if (!v || seen) return; seen = true;
      if (!input.value && d.activeElement !== input) runDemo(tryB.getAttribute('data-n') || '3003779');
    }, '0px 0px -28% 0px');
  });
})(window);

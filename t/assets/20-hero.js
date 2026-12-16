document.documentElement.classList.add('hdr-mist');   // 1216a: navy header ink over the reel's pale air (20-hero.css)
/* 20-hero.js - 1216a INTRO «THE REEL ITSELF» (job-1216a). The MotionSites «intelligent-operations» hero film, streamed from its CloudFront
   URL (crossorigin, the design's own production source), drawn by the design's own player: one canvas, DPR <= 2, object-cover math, the view
   eased with lerp .12. Law 22: no pin, no scrub - a clock plays it from load (the film's own clock at RATE), then it rests on the sphere.
   THE CAMERA: on a phone the 375 px crop follows the hanging cables and the fan, then eases out to frame the finished sphere in the upper
   half (the reel's air fills the rest, feathered); on a desk the sphere settles right of the words.
   THE LOGO OF LIGHT: as the reel's core warms (film 8.2 - 9.7 s) the QCell mark develops over it - the 97 dots of assets/orb.svg rendered in
   Blender as orange-gold lamps (img/20-hero/v1216a/logo-sprite.webp: 16 frames, lighting from the centre out), placed on the core in the
   film's own coordinates, so it moves with every crop. At rest the last frame is cached and the stream let go.
   Reduced motion / save-data / ?still=1 / ?rest=1 / a page opened lower down / a refused or failed film = the end still (end.webp = the
   reel's last frame + the lit mark, grabbed in this page by __hx.grab). A tap on the stage jumps to the end.
   1216e THE EYE OF THE GAMBIA (job-1216e-eye; his words 2026-12-16: «this is like the eye of a Q cell, and they are looking at the whole of
   the Gambia country ... it's looking at it from above»). The film above stays 1:1. As the sphere forms (film 6 - 9.5 s) the Gambia fades in
   around it (img/20-hero/v1216e/map-<MAP>-<phone|desk>.webp, cover, a feathered hole where the sphere is): the eye opens over the country.
   At rest the ground is the map and the sphere is an EYEBALL: its outline circle never moves, its surface turns toward what it looks at - the
   core and the QCell lamps (the pupil) travel up to 28% of the radius, the leading side foreshortens, the trailing side stretches. 2D canvas,
   no new WebGL context: the disc is redrawn as concentric rings (even steps in depth z), each ring the exact sphere rotation at its own
   radius (a pattern transform), then the map's soft rim over it. Centred = the film's own pixels. The gaze: desk = the pointer over #top
   (a critically damped spring, ~0.2 s), home slowly when it leaves; phone = a touch-drag over #top, else the eye looks around by itself
   (2.5-4 s holds, ~0.35 s moves; an Android tilt nudges it). Reduced motion = the still end + the map, the gaze centred.
   ?map=v1|v2|v3|ph and ?lit=1 try a variant live.
   1216e-B3 FINISHED (job-1216e-finish, round 2 of the piece intro-eye): V3 = the real Gambia from orbit in his colour look (warm gold land,
   lifted violet-blue water and shadows, peach haze, the 14 5G places as warm lamps) + its LIT twin (every lamp blazing, gold threads along the
   main roads and the river) - the gaze lights the country where the eye looks (only the boxes the lit spot moves through are redrawn). The
   map clears in from the sphere outward (a soft front, no ring). At rest the eye lives: it looks around by itself, place to place (the lamps
   and the towns along the river), now and then back at you - a phone between touches, a desk once the pointer has been still ~4 s (or never
   came) - and the pupil breathes (the core's glow +-6 percent, a 5.6 s cycle). Reduced motion: none of it. */
(function (W) {
  'use strict';
  var d = document, M = Math;
  var REEL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260729_102822_0e6c87e8-c141-4744-bf32-ad30db296371.mp4';
  var DIR = 'img/20-hero/v1216a/';
  var VW = 1920, VH = 1080;                  // the reel's frame
  var RATE = 1.3;                            // MotionSites' own preview runs the film at 1.27x
  var END = 9.96;                            // film s: the sphere at rest, its core fully warm
  var CORE = [991, 535], SPH = 730;          // the sphere's core and its diameter on the end frame (film px, measured)
  var LOGO = 450, L0 = 8.2, L1 = 9.7;        // the mark's diameter (film px) and the film seconds it develops over
  var NF = 16, FS = 576, FM = 0.8;           // the sprite: 16 frames of 576 px, 4 per row; the mark spans 0.8 of a frame
  var AIR = [172, 190, 205];                 // the reel's air (measured at its edges)
  var PX = [[0, 1015], [0.9, 1000], [1.3, 905], [2.0, 895], [2.4, 965], [2.9, 1060], [3.4, 1000], [4.5, 995], [7, 991]];   // phone crop centre: the cables
  /* 1216e THE SWITCH - the Gambia behind the eye */
  var MAP = 'v3';                            // 'v1' | 'v2' | 'v3' = img/20-hero/v1216e/map-<MAP>-<phone|desk>.webp (the map helper's renders; a missing file falls back to 'ph'); 'ph' = our flat placeholder
  var LIT = true;                            // true once map-<MAP>-<phone|desk>-lit.webp exists: the country lights up where the eye looks
  var EDIR = 'img/20-hero/v1216e/';
  var EYE = [980, 558], ER = 372;            // the eyeball's outline circle on the end frame (film px, measured: the sphere spans x 604-1356, y 181-939)
  var FE0 = 0.965, FE1 = 1.03;               // its soft edge (x ER): the disc melts into the map between these radii
  var PUP = 0.28;                            // the pupil travels up to 28% of the radius
  var MAP0 = 6, MAP1 = 9.5;                  // film s: the Gambia clears in around the forming sphere
  var BREATH = 5.6, BAMP = 0.06;             // the pupil breathes: the core's glow +-6 percent over 5.6 s
  var SPOT = { phone: [[0.429,0.598],[0.311,0.585],[0.294,0.590],[0.313,0.603],[0.280,0.598],[0.265,0.606],[0.244,0.616],[0.221,0.639],[0.274,0.621],[0.319,0.662],[0.343,0.702],[0.241,0.741],[0.470,0.582]],
    desk: [[0.117,0.492],[0.087,0.479],[0.085,0.492],[0.070,0.510],[0.064,0.532],[0.089,0.554],[0.095,0.594],[0.069,0.632],[0.127,0.476],[0.267,0.474],[0.268,0.616],[0.436,0.506],[0.416,0.432],[0.497,0.359],[0.635,0.377],[0.670,0.451],[0.706,0.507],[0.839,0.575],[0.940,0.524]] };   // where the eye looks by itself: the 5G lamps + the towns (0..1 of the map file, finish16e.py spots.json)
  (function (q) { var m = /[?&]map=(v[1-3]|ph)\b/.exec(q); if (m) MAP = m[1]; if (/[?&]lit=1/.test(q)) LIT = true; if (/[?&]lit=0/.test(q)) LIT = false; })(location.search);
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function key(t) {
    for (var i = 1; i < PX.length; i++) if (t < PX[i][0]) return lerp(PX[i - 1][1], PX[i][1], ss(PX[i - 1][0], PX[i][0], t));
    return PX[PX.length - 1][1];
  }
  function rgba(a) { return 'rgba(' + AIR[0] + ',' + AIR[1] + ',' + AIR[2] + ',' + a + ')'; }
  function cvs(a, b) { var c = document.createElement('canvas'); c.width = M.max(1, M.round(a)); c.height = M.max(1, M.round(b)); return c; }
  function blit(x, s, sx, sy, sw, sh, dx, dy) {            // a 1:1 copy of a box of s into x at (dx, dy), clipped to s (never an out-of-range source box)
    var x0 = M.max(0, sx), y0 = M.max(0, sy), x1 = M.min(s.width, sx + sw), y1 = M.min(s.height, sy + sh);
    if (x1 > x0 && y1 > y0) x.drawImage(s, x0, y0, x1 - x0, y1 - y0, dx + x0 - sx, dy + y0 - sy, x1 - x0, y1 - y0);
  }
  function soft(x, cx, cy, r0, r1, inv) {                  // a smooth radial ramp: alpha 0 inside r0 -> 1 outside r1 (inv: 1 -> 0)
    var gr = x.createRadialGradient(cx, cy, M.max(0, r0), cx, cy, r1);
    for (var i = 0; i <= 6; i++) { var f = i / 6, a = f * f * (3 - 2 * f); gr.addColorStop(f, 'rgba(0,0,0,' + (inv ? 1 - a : a).toFixed(4) + ')'); }
    return gr;
  }
  function now() { return W.performance ? W.performance.now() : Date.now(); }

  function boot() {
    var sec = d.getElementById('top');
    if (!sec || !sec.classList.contains('hx16')) return;
    var v = sec.querySelector('.hx-vid'), cv = sec.querySelector('.hx-cv'), g = cv && cv.getContext && cv.getContext('2d');
    if (!g) return;
    var q = location.search, c = navigator.connection, mm = W.matchMedia;
    var reduce = (mm && mm('(prefers-reduced-motion: reduce)').matches) || /[?&](rest|still)=1/.test(q);
    var save = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
    var grabMode = /[?&]grab=1/.test(q);
    var w = 0, h = 0, dpr = 1, phone = true, cam = null, src = null, done = false, raf = 0, last = 0, live = true, t = 0;
    var spr = new Image(), sprite = null; spr.decoding = 'async';
    spr.onload = function () {                                  // decoded off the main thread, long before the core warms (no sync decode mid-film)
      if (W.createImageBitmap) W.createImageBitmap(spr).then(function (bm) { sprite = bm; }, function () { sprite = spr; });
      else if (spr.decode) spr.decode().then(function () { sprite = spr; }, function () { sprite = spr; }); else sprite = spr;
    };
    spr.src = DIR + 'logo-sprite.webp';
    /* 1216e state: the map (dim / lit) as drawn at this size, the map with the sphere's hole (film time), the film's own end at this size,
       the eye at rest (E), the gaze (css px from the eye's centre) and its spring */
    var fmt = '', mapI = null, litI = null, mapAt = 0, gC = null, lC = null, hC = null, hb = null, fC = null, bC = null, gL = null, sC = null, E = null;
    var fine = !!(mm && mm('(hover:hover) and (pointer:fine)').matches);
    var Gz = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, w: 18 };
    var PM = (W.DOMMatrix && W.CanvasPattern && W.CanvasPattern.prototype.setTransform) ? new W.DOMMatrix() : null;

    function target(tt) {
      var cov = M.max(w / VW, h / VH), z = ss(3.0, 7.0, tt), o = {};
      if (phone) {
        o.s = lerp(cov, M.min(cov, 0.86 * w / SPH, 0.52 * h / SPH), z); o.ax = 0.5; o.ay = lerp(0.5, 0.37, z);
        o.cx = lerp(key(tt), CORE[0], z); o.cy = lerp(VH / 2, CORE[1], z);
      } else {
        o.s = lerp(cov, M.min(cov, 0.6 * h / SPH), z); o.ax = lerp(0.5, 0.68, z); o.ay = 0.5;
        o.cx = lerp(VW / 2, CORE[0], z); o.cy = lerp(VH / 2, CORE[1], z);
      }
      if (VW * o.s >= w) o.cx = cl(o.cx, o.ax * w / o.s, VW - (1 - o.ax) * w / o.s);   // never show past the film's side while it covers
      return o;
    }
    function size() {
      var r = sec.getBoundingClientRect();
      w = M.max(1, r.width); h = M.max(1, r.height); dpr = M.min(2, W.devicePixelRatio || 1);
      phone = !(mm && mm('(min-width:760px) and (min-aspect-ratio:4/5)').matches);
      var nw = M.round(w * dpr), nh = M.round(h * dpr); if (cv.width !== nw) cv.width = nw; if (cv.height !== nh) cv.height = nh;   // the same size keeps the picture (a phone's bar sliding fires resize)
      cam = target(t);
    }
    function feather(x0, y0, dw, dh) {
      var Wd = cv.width, Hd = cv.height, f = M.round(0.09 * M.min(dw, dh)), gr;
      function band(x, y, bw, bh, gx0, gy0, gx1, gy1) { gr = g.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, rgba(1)); gr.addColorStop(0.5, rgba(0.45)); gr.addColorStop(1, rgba(0)); g.fillStyle = gr; g.fillRect(x, y, bw, bh); }
      if (y0 > 0) band(0, y0 - 1, Wd, f, 0, y0 - 1, 0, y0 + f);
      if (y0 + dh < Hd) band(0, y0 + dh - f, Wd, f + 1, 0, y0 + dh + 1, 0, y0 + dh - f);
      if (x0 > 0) band(x0 - 1, 0, f, Hd, x0 - 1, 0, x0 + f, 0);
      if (x0 + dw < Wd) band(x0 + dw - f, 0, f + 1, Hd, x0 + dw + 1, 0, x0 + dw - f, 0);
    }
    function logo(ctx, tt, x0, y0, s, full) {
      if (!sprite) return;
      var p = full ? 1 : cl((tt - L0) / (L1 - L0), 0, 1); if (p <= 0) return;
      var f = p * (NF - 1), i = M.floor(f), k = f - i, side = LOGO / FM * s, x = x0 + CORE[0] * s - side / 2, y = y0 + CORE[1] * s - side / 2;
      function put(n, a) { ctx.globalAlpha = a; ctx.drawImage(sprite, (n % 4) * FS, (n >> 2) * FS, FS, FS, x, y, side, side); }
      put(i, 1); if (k > 0.01 && i + 1 < NF) put(i + 1, k);
      ctx.globalAlpha = 1;
    }
    function film(img, tt, withLogo) {                         // the 1216a frame, as it was
      var s = cam.s * dpr, x0 = (cam.ax * w - cam.cx * cam.s) * dpr, y0 = (cam.ay * h - cam.cy * cam.s) * dpr, dw = VW * s, dh = VH * s;
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (x0 > 0 || y0 > 0 || x0 + dw < cv.width || y0 + dh < cv.height) { g.fillStyle = rgba(1); g.fillRect(0, 0, cv.width, cv.height); }
      g.drawImage(img, x0, y0, dw, dh);
      feather(x0, y0, dw, dh);
      if (withLogo) logo(g, tt, x0, y0, s);
    }
    /* 1216e THE GAMBIA: cover-drawn at this canvas size, faded in over the film's ground as the sphere forms (a feathered hole where it is) */
    function mapIn() { return gC ? cl((now() - mapAt) / 700, 0, 1) : 0; }
    function cover(im, old) {
      var o = old && old.width === cv.width && old.height === cv.height ? old : cvs(cv.width, cv.height), x = o.getContext('2d');
      var k = M.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
      x.drawImage(im, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh); return o;
    }
    var aC = null;
    function draw(img, tt, withLogo) {                         // 1216e-B3 THE AIR CLEARS: one radial mask = the sphere's soft hole x a soft front
      film(img, tt, withLogo);                                  // that runs from the sphere out past the farthest corner (no sheet fade, no ring)
      if (done || !gC) return;
      var p = ss(MAP0, MAP1, tt), k = mapIn(); if (p * k < 0.004) return;
      var s = cam.s * dpr, cx = (cam.ax * w + (EYE[0] - cam.cx) * cam.s) * dpr, cy = (cam.ay * h + (EYE[1] - cam.cy) * cam.s) * dpr;
      var R = ER * s * lerp(1.1, 1, ss(6.5, 8.6, tt));          // the forming sphere is wider than its end: the hole closes with it
      var fx = M.max(cx, cv.width - cx), fy = M.max(cy, cv.height - cy), D = M.sqrt(fx * fx + fy * fy), band = 0.8 * D;
      var F = lerp(R * 0.95, D + band, p), T = M.max(F, R * FE1) + 2, rr = [], i, x, gr;
      for (i = 0; i <= 5; i++) rr.push(lerp(R * FE0, R * FE1, i / 5));
      for (i = 0; i <= 14; i++) rr.push(F - band + band * i / 14);
      rr.push(0, T); rr = rr.filter(function (r) { return r >= 0 && r <= T; }).sort(function (a, b) { return a - b; });
      if (!aC || aC.width !== cv.width || aC.height !== cv.height) aC = cvs(cv.width, cv.height);
      x = aC.getContext('2d'); gr = x.createRadialGradient(cx, cy, 0, cx, cy, T);
      for (i = 0; i < rr.length; i++) gr.addColorStop(rr[i] / T, 'rgba(0,0,0,' + (ss(R * FE0, R * FE1, rr[i]) * (1 - ss(F - band, F, rr[i])) * k).toFixed(4) + ')');
      x.globalCompositeOperation = 'copy'; x.drawImage(gC, 0, 0);
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = gr; x.fillRect(0, 0, aC.width, aC.height);
      x.globalCompositeOperation = 'source-over'; g.drawImage(aC, 0, 0);
    }
    function loadMap() {
      if (grabMode) return;
      var f = phone ? 'phone' : 'desk'; if (f === fmt) { if (mapI) gC = cover(mapI, gC); if (litI) lC = cover(litI, lC); return; }
      fmt = f; mapI = litI = gC = lC = hC = null;
      function name(vv, lit) { return EDIR + (vv === 'ph' ? 'ph-' : 'map-' + vv + '-') + f + (lit ? '-lit' : '') + '.webp'; }
      function get(u, ok, bad) {
        var im = new Image(); im.decoding = 'async';
        im.onload = function () { var p = im.decode ? im.decode() : null; (p || Promise.resolve()).then(null, function () {}).then(function () { if (fmt === f) ok(im); }); };
        im.onerror = function () { if (fmt === f && bad) bad(); };
        im.src = u;
      }
      function got(vv) {
        return function (im) {
          mapI = im; gC = cover(im); mapAt = (reduce || !cv.classList.contains('on')) ? now() - 1e4 : now();
          if (LIT) get(name(vv, 1), function (li) { litI = li; lC = cover(li); if (E) paint(true); });
          if (E) { paint(true); kick(); }
        };
      }
      get(name(MAP), got(MAP), MAP === 'ph' ? null : function () { get(name('ph'), got('ph')); });
    }
    /* 1216e THE EYEBALL at rest: the disc = the film's own end at this size (pixel for pixel), redrawn as rings turned toward the gaze */
    function restBuild() {
      E = null; SB = null; if (!src) return;
      var s = cam.s * dpr, x0 = (cam.ax * w - cam.cx * cam.s) * dpr, y0 = (cam.ay * h - cam.cy * cam.s) * dpr;
      if (!fC || fC.width !== cv.width || fC.height !== cv.height) fC = cvs(cv.width, cv.height);
      var g0 = g; g = fC.getContext('2d'); film(src, END, src !== still.img); g = g0;
      var cx = x0 + EYE[0] * s, cy = y0 + EYE[1] * s, R = ER * s, r = R * FE1 + 2;
      var bx = M.floor(cx - r), by = M.floor(cy - r), bw = M.ceil(cx + r) - bx, bh = M.ceil(cy + r) - by;
      var dC = cvs(bw, bh); blit(dC.getContext('2d'), fC, bx, by, bw, bh, 0, 0);
      var rings = [], N = phone ? 32 : 40, a = 0, j, z, b, m;
      if (!W.Path2D) N = 0;
      for (j = 1; j <= N; j++) { z = 1 - j / N; b = M.sqrt(1 - z * z) * R; if (b - a >= 1.5 || j === N) { rings.push([a, b]); a = b; } }
      rings.push([a, r + 1]);                                   // the soft rim turns with the surface's edge (z = 0)
      for (j = 0; j < rings.length; j++) { m = M.min(1, (rings[j][0] + rings[j][1]) / 2 / R); rings[j].push(M.sqrt(1 - m * m), W.Path2D ? ringPath(cx, cy, rings[j][0], rings[j][1]) : null); }
      E = { bx: bx, by: by, bw: bw, bh: bh, cx: cx, cy: cy, R: R, dC: dC, rC: cvs(bw, bh), rg: null, pat: PM ? g.createPattern(dC, 'no-repeat') : null, rings: rings };
    }
    function ringPath(cx, cy, a, b) {                          // one ring's path, built once per size: the centre a disc; a ring = its middle circle,
      var p = new W.Path2D();                                   // stroked to its width (pattern) - or, without pattern transforms, the annulus to clip
      if (a < 0.5) p.arc(cx, cy, b, 0, 6.2832);
      else if (PM) p.arc(cx, cy, (a - 1 + b) / 2, 0, 6.2832);
      else { p.arc(cx, cy, b, 0, 6.2832); p.moveTo(cx + a - 1, cy); p.arc(cx, cy, a - 1, 0, 6.2832, true); }
      return p;
    }
    function turn(path, a, b, e, x, y) { g.save(); g.clip(path); g.setTransform(a, b, b, e, x, y); g.drawImage(E.dC, 0, 0); g.restore(); }
    function ground() {                                         // the map (faded in over the film's own end if it came late); the film's end if no map
      if (!gC) return fC;
      var k = mapIn(); if (k >= 1 || !fC) return gC;
      if (!bC || bC.width !== cv.width || bC.height !== cv.height) bC = cvs(cv.width, cv.height);
      var x = bC.getContext('2d'); x.globalAlpha = 1; x.drawImage(fC, 0, 0); x.globalAlpha = k; x.drawImage(gC, 0, 0); x.globalAlpha = 1; return bC;
    }
    var SB = null;                                              // the lit spot's box on the canvas now [x, y, n, n] (canvas px)
    function spot() {                                           // the lit country under the gaze: a soft circle of the LIT twin, built in sC
      if (!(LIT && lC)) return null;
      var rs = M.max(8, M.round(0.22 * M.min(w, h) * dpr)), n = 2 * rs, sx = M.round(E.cx + Gz.x * dpr) - rs, sy = M.round(E.cy + Gz.y * dpr) - rs;
      if (SB && SB[0] === sx && SB[1] === sy && SB[2] === n && sC && sC.width === n) return SB;   // it has not moved: the same pixels
      if (!sC || sC.width !== n) sC = cvs(n, n);
      var y = sC.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, n, n); blit(y, lC, sx, sy, n, n, 0, 0);
      y.globalCompositeOperation = 'destination-in'; y.fillStyle = soft(y, rs, rs, 0, rs, true); y.fillRect(0, 0, n, n); y.globalCompositeOperation = 'source-over';
      return [sx, sy, n, n];
    }
    function rim(gr, b) {                                       // the ground (+ the lit spot where it reaches) over the disc's edge: a soft outline
      var hit = !!b && b[0] < E.bx + E.bw && b[0] + b[2] > E.bx && b[1] < E.by + E.bh && b[1] + b[3] > E.by, same = E.rg === gr && gr !== bC;
      if (same && !hit && !E.rh) return;
      if (same && hit && E.rh && E.rb === b) return;
      var x = E.rC.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, E.bw, E.bh);
      blit(x, gr, E.bx, E.by, E.bw, E.bh, 0, 0);
      if (hit) x.drawImage(sC, b[0] - E.bx, b[1] - E.by);
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = soft(x, E.cx - E.bx, E.cy - E.by, E.R * FE0, E.R * FE1, false); x.fillRect(0, 0, E.bw, E.bh);
      x.globalCompositeOperation = 'source-over'; E.rg = gr; E.rh = hit; E.rb = b;
    }
    function pupil() {                                          // the gaze point -> the pupil's offset (x R): up to PUP, eased in (tanh) with the distance
      var k = 0.4 * M.min(w, h), D = M.sqrt(Gz.x * Gz.x + Gz.y * Gz.y); if (D < 0.01) return [0, 0];
      var e2 = M.exp(-2 * D / k), f = PUP * (1 - e2) / (1 + e2) / D; return [Gz.x * f, Gz.y * f];
    }
    function disc() {
      var p = pupil(), sn = M.sqrt(p[0] * p[0] + p[1] * p[1]);
      if (sn * E.R < 0.3 || !W.Path2D) { g.drawImage(E.dC, E.bx, E.by); return; }       // centred: the film's own pixels
      /* the eyeball turned by asin(sn) toward u: a point at radius r (depth z) shows the surface point A.p - u.z.sn (A = cos along u), i.e.
         ring by ring the pattern maps the disc with A^-1 (1/cos along u) and moves it along u by z.sn.R/cos - exact on each ring's middle */
      var ux = p[0] / sn, uy = p[1] / sn, co = M.sqrt(1 - sn * sn), k = 1 / co - 1, a = 1 + k * ux * ux, b = k * ux * uy, e = 1 + k * uy * uy;
      var px = E.cx - E.bx, py = E.cy - E.by, ex = E.cx - a * px - b * py, ey = E.cy - b * px - e * py, rs = E.rings, i, r, sh;
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      for (i = rs.length - 1; i >= 0; i--) {                    // outside in: each ring tucks its inner edge under the next
        r = rs[i]; sh = r[2] * sn * E.R / co;
        if (PM) {
          PM.a = a; PM.b = b; PM.c = b; PM.d = e; PM.e = ex + ux * sh; PM.f = ey + uy * sh; E.pat.setTransform(PM);
          if (r[0] < 0.5) { g.fillStyle = E.pat; g.fill(r[3]); } else { g.lineWidth = r[1] - r[0] + 1; g.strokeStyle = E.pat; g.stroke(r[3]); }
        } else turn(r[3], a, b, e, ex + ux * sh, ey + uy * sh);
      }
    }
    function breathe() {                                        // the pupil breathes: the core's glow rises (light added) and falls (a veil) +-BAMP
      if (reduce || grabMode) return;
      var b = BAMP * M.sin(now() / 1000 * 6.2832 / BREATH); if (M.abs(b) < 0.003) return;
      var p = pupil(), sn = M.min(0.99, M.sqrt(p[0] * p[0] + p[1] * p[1])), co = M.sqrt(1 - sn * sn), s = cam.s * dpr;
      var cx = E.cx + (CORE[0] - EYE[0]) * s + p[0] / co * E.R, cy = E.cy + (CORE[1] - EYE[1]) * s + p[1] / co * E.R, r = LOGO * 0.58 * s;
      var gr = g.createRadialGradient(cx, cy, 0, cx, cy, r), c = b > 0 ? '255,192,116,' : '0,0,0,', a = M.abs(b);
      gr.addColorStop(0, 'rgba(' + c + a.toFixed(4) + ')'); gr.addColorStop(0.45, 'rgba(' + c + (a * 0.85).toFixed(4) + ')'); gr.addColorStop(1, 'rgba(' + c + '0)');
      g.globalCompositeOperation = b > 0 ? 'lighter' : 'source-over'; g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over';
    }
    function paint(full) {                                      // the rest: the ground (+ the lit spot), the turned eyeball, its breath, its soft rim
      if (!E) return;
      var gr = ground(), b, mv;
      if (gr === bC) full = true;
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      b = spot(); mv = b !== SB;
      if (full) g.drawImage(gr, 0, 0);
      else if (SB && mv) blit(g, gr, SB[0], SB[1], SB[2], SB[3], SB[0], SB[1]);   // only the box the spot left goes back to the ground
      if (b && (full || mv)) g.drawImage(sC, b[0], b[1]);
      SB = b;
      rim(gr, b); disc(); breathe(); g.drawImage(E.rC, E.bx, E.by);
    }
    function rest(moved) { if (!E || moved > 0.05) { restBuild(); paint(true); kick(); } else paint(true); }
    /* 1216e THE GAZE: a critically damped spring on the point the eye looks at (exact step, any frame rate) */
    var gRaf = 0, gl = 0, base = [0, 0], tilt = [0, 0], touching = false, inside = false, idleT = 0, seed = 11, ang = 0, nth = 0, bt = 0, lastPtr = 0, lastSpot = -1;
    function gstep(tm) {
      gRaf = 0; var dt = gl ? M.min(0.05, (tm - gl) / 1000) : 1 / 60; gl = tm;
      var om = Gz.w, ex = M.exp(-om * dt), yx = Gz.x - Gz.tx, yy = Gz.y - Gz.ty, kx = Gz.vx + om * yx, ky = Gz.vy + om * yy;
      Gz.x = Gz.tx + (yx + kx * dt) * ex; Gz.y = Gz.ty + (yy + ky * dt) * ex; Gz.vx = (Gz.vx - om * kx * dt) * ex; Gz.vy = (Gz.vy - om * ky * dt) * ex;
      var moving = M.abs(Gz.x - Gz.tx) + M.abs(Gz.y - Gz.ty) > 0.2 || M.abs(Gz.vx) + M.abs(Gz.vy) > 3, fading = !!gC && mapIn() < 1;
      if (!moving) { Gz.x = Gz.tx; Gz.y = Gz.ty; Gz.vx = Gz.vy = 0; }
      if (moving || fading || tm - bt > 32) { paint(fading); bt = tm; }       // the breath alone: ~30 fps is plenty
      if (live && (moving || fading || !reduce)) gRaf = W.requestAnimationFrame(gstep); else gl = 0;
    }
    function kick() { if (!gRaf && done && E && live && !reduce && !grabMode) { gl = 0; gRaf = W.requestAnimationFrame(gstep); } }
    function retarget() { var k = 0.4 * M.min(w, h); Gz.tx = base[0] + tilt[0] * k; Gz.ty = base[1] + tilt[1] * k; kick(); }
    function aimAt(x, y, om) { base = [x, y]; Gz.w = om; retarget(); }
    function eyeAt() { return E ? [E.cx / dpr, E.cy / dpr] : [w * (phone ? 0.5 : 0.68), h * (phone ? 0.37 : 0.5)]; }
    function rnd() { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }
    function spotsNow() {                                       // the places on screen now (css px from the eye), not under the disc, not under the header
      var f = phone ? SPOT.phone : SPOT.desk, iw = phone ? 1080 : 1920, ih = phone ? 2340 : 1080, k = M.max(w / iw, h / ih), o = eyeAt(), R = E ? E.R / dpr : 0.3 * M.min(w, h), out = [];
      for (var i = 0; i < f.length; i++) {
        var x = (w - iw * k) / 2 + f[i][0] * iw * k, y = (h - ih * k) / 2 + f[i][1] * ih * k, dx = x - o[0], dy = y - o[1];
        if (x > 14 && x < w - 14 && y > 76 && y < h - 14 && dx * dx + dy * dy > R * R * 1.06) out.push([dx, dy, i]);   // just past the rim counts
      }
      return out;
    }
    function idle() {                                           // the eye's own look-around: place to place (a lamp, a town), a glance aside, now and then
      clearTimeout(idleT); idleT = 0;                           // back at you - a phone between touches, a desk once the pointer has been still ~4 s
      if (reduce || !done || grabMode) return;
      if (fine && lastPtr && inside && now() - lastPtr < 3900) { idleT = setTimeout(idle, 4000 - (now() - lastPtr)); return; }
      if (!touching && live) {
        nth++; var t = nth % 2 ? spotsNow() : [], j = 0, n = 0;
        if (nth % 5 === 0) aimAt(0, 0, 10);
        else if (t.length) { do { j = M.floor(rnd() * t.length); } while (t.length > 1 && t[j][2] === lastSpot && ++n < 6); lastSpot = t[j][2]; aimAt(t[j][0], t[j][1], 10); }
        else { ang += 1.7 + rnd() * 2.2; var r = 0.4 * M.min(w, h) * (0.8 + rnd() * 1.3); aimAt(M.cos(ang) * r, M.sin(ang) * r * 1.15, 10); }
      }
      idleT = setTimeout(idle, 2600 + rnd() * 1600);
    }
    function startEye() { if (reduce || grabMode) return; kick(); if (!idleT) idleT = setTimeout(idle, fine ? 4000 : 1600); }
    function watch() {                                          // the still path has no film to pause: the eye rests while the hero is off screen
      if ('IntersectionObserver' in W) new IntersectionObserver(function (es) { live = es[0].isIntersecting; if (live) kick(); }, { threshold: 0.1 }).observe(sec);
    }
    if (!reduce && !grabMode) {
      ang = rnd() * 6.2832;
      W.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = sec.getBoundingClientRect();
        if (e.clientY < r.top || e.clientY > r.bottom || r.bottom <= 0) { if (inside) { inside = false; aimAt(0, 0, 4.5); } return; }
        inside = true; lastPtr = now(); var o = eyeAt(); aimAt(e.clientX - r.left - o[0], e.clientY - r.top - o[1], 18);
      }, { passive: true });
      d.addEventListener('mouseout', function (e) { if (!e.relatedTarget && inside) { inside = false; aimAt(0, 0, 4.5); } });
      W.addEventListener('blur', function () { if (inside) { inside = false; aimAt(0, 0, 4.5); } });
      var touchAt = function (e) {
        var p = e.touches && e.touches[0]; if (!p) return;
        touching = true; clearTimeout(idleT); idleT = 0;
        var r = sec.getBoundingClientRect(), o = eyeAt(); aimAt(p.clientX - r.left - o[0], p.clientY - r.top - o[1], 18);
      };
      var untouch = function () { touching = false; clearTimeout(idleT); idleT = 0; if (done) idleT = setTimeout(idle, 1400); };
      sec.addEventListener('touchstart', touchAt, { passive: true }); sec.addEventListener('touchmove', touchAt, { passive: true });
      sec.addEventListener('touchend', untouch, { passive: true }); sec.addEventListener('touchcancel', untouch, { passive: true });
      if (!fine && 'DeviceOrientationEvent' in W && typeof W.DeviceOrientationEvent.requestPermission !== 'function') {
        var g0 = null, b0 = null;                               // Android: the tilt nudges the gaze (no prompt); the rest pose follows the hand slowly
        W.addEventListener('deviceorientation', function (e) {
          if (e.gamma == null || e.beta == null) return;
          if (g0 === null) { g0 = e.gamma; b0 = e.beta; }
          g0 += (e.gamma - g0) * 0.004; b0 += (e.beta - b0) * 0.004;
          var tx = cl((e.gamma - g0) / 18, -1, 1) * 1.2, ty = cl((e.beta - b0) / 18, -1, 1) * 1.2;
          if (M.abs(tx - tilt[0]) + M.abs(ty - tilt[1]) > 0.01) { tilt = [tx, ty]; if (done && !touching) retarget(); }
        }, { passive: true });
      }
    }
    function ease(dt) {                                         // the design's lerp .12 (per 60 Hz frame), on the view
      var tg = target(t), k = 1 - M.pow(0.88, M.min(4, dt * 60)), moved = 0;
      for (var n in tg) { var dl = tg[n] - cam[n]; cam[n] += dl * k; moved = M.max(moved, M.abs(dl) * (n === 's' ? 1000 : 1)); }
      return moved;
    }
    function on() { cv.classList.add('on'); sec.classList.add('hx-run'); }
    function finish() {
      if (done) return; done = true; t = END;
      try {                                                     // the rest frame cached, the stream let go
        var oc = d.createElement('canvas'); oc.width = VW; oc.height = VH; oc.getContext('2d').drawImage(v, 0, 0, VW, VH); src = oc;
        if (!grabMode) { v.pause(); setTimeout(function () { v.removeAttribute('src'); v.load(); }, 1500); }   // let the stream go once the rest is painted
      } catch (e) { src = v; }
      sec.classList.add('hx-end'); sec.classList.remove('hx-run'); hC = null; hb = null; loop(); startEye();
    }
    function tick(now) {
      raf = 0; var dt = last ? (now - last) / 1000 : 0.016; last = now;
      if (!done) {
        t = v.currentTime || 0;
        if (v.readyState < 2) { if (live) raf = W.requestAnimationFrame(tick); return; }   // nothing decoded yet: the poster stays
        if (!cv.classList.contains('on') && t > 0) on();                                     // the first real frame turns the canvas on
        if (t >= END || v.ended) finish();
      }
      var moved = ease(dt);
      if (done && src) rest(moved); else draw(src || v, t, src !== still.img);
      if (live && (!done || moved > 0.3)) raf = W.requestAnimationFrame(tick);
    }
    function loop() { if (!raf && live) { last = 0; raf = W.requestAnimationFrame(tick); } }
    function still() {
      done = true; t = END; sec.classList.add('hx-end'); sec.classList.remove('hx-run');
      if (/[?&]still=1/.test(q)) sec.classList.add('hx-still');
      if (v && v.parentNode) { v.removeAttribute('src'); try { v.load(); } catch (e) {} v.parentNode.removeChild(v); }
      var im = still.img = new Image(); im.decoding = 'async';
      im.onload = function () { src = im; size(); loadMap(); cam = target(END); restBuild(); paint(true); on(); watch(); startEye(); };
      im.src = DIR + 'end.webp';
    }
    size(); loadMap();
    W.addEventListener('resize', function () {
      var ow = cv.width, oh = cv.height, op = phone; size(); if (cv.width === ow && cv.height === oh && phone === op) return;
      loadMap(); hC = null; hb = null;
      if (done && src) { cam = target(t); restBuild(); paint(true); } else if (src) { cam = target(t); draw(src, t, src !== still.img); }
    });
    W.__hx = {
      state: function () { return { t: t, vt: v && v.currentTime, d: v && v.duration, paused: v && v.paused, rs: v && v.readyState, done: done, phone: phone, cam: cam, on: cv.classList.contains('on') }; },
      geo: function () { var r = cv.getBoundingClientRect(); return { cx: r.left + cam.ax * w + (CORE[0] - cam.cx) * cam.s, cy: r.top + cam.ay * h + (CORE[1] - cam.cy) * cam.s, R: SPH / 2 * cam.s }; },
      eye: function () { var p = pupil(), o = eyeAt(); return { done: done, ready: !!E, map: MAP, ground: gC ? (mapI && mapI.src.split('/').pop()) : 'film', lit: !!(LIT && lC), cx: o[0], cy: o[1], R: E ? E.R / dpr : 0, gaze: [Gz.x, Gz.y], target: [Gz.tx, Gz.ty], pupil: p, rings: E ? E.rings.length : 0, pattern: !!PM, breath: !reduce && !grabMode, spot: SB, spots: E ? spotsNow().length : 0 }; },
      same: function () {                                       // the disc on screen vs the 1216a end frame at this size (max channel difference inside the rim)
        if (!E || !fC) return null;
        var R = M.floor(E.R * FE0) - 2, x0 = M.round(E.cx - R), y0 = M.round(E.cy - R), n = 2 * R, A = g.getImageData(x0, y0, n, n).data, B = fC.getContext('2d').getImageData(x0, y0, n, n).data, mx = 0, k = 0;
        for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) { if ((xx - R) * (xx - R) + (yy - R) * (yy - R) > R * R) continue; var i = (yy * n + xx) * 4; k++; mx = M.max(mx, M.abs(A[i] - B[i]), M.abs(A[i + 1] - B[i + 1]), M.abs(A[i + 2] - B[i + 2])); }
        return { max: mx, px: k, pupil: pupil() };
      },
      grab: function (tt, full) {                               // the film's frame at tt (+ the mark as it stands then) as a 1920x1080 webp data URL
        return new Promise(function (res, rej) {
          function go() { var oc = d.createElement('canvas'); oc.width = VW; oc.height = VH; var x = oc.getContext('2d'); x.drawImage(v, 0, 0, VW, VH); logo(x, tt, 0, 0, 1, full); res(oc.toDataURL('image/webp', 0.9)); }
          v.pause(); if (M.abs(v.currentTime - tt) < 0.001 && v.readyState > 1) return go();
          v.addEventListener('seeked', function f() { v.removeEventListener('seeked', f); setTimeout(go, 60); }); v.addEventListener('error', rej); v.currentTime = tt;
        });
      }
    };
    if (!grabMode && (reduce || save || !v || !v.canPlayType || !v.canPlayType('video/mp4') || sec.getBoundingClientRect().bottom < 0)) { still(); return; }
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.defaultPlaybackRate = RATE;
    v.addEventListener('loadedmetadata', function () { v.playbackRate = RATE; });
    v.addEventListener('playing', function () { v.playbackRate = RATE; on(); loop(); });
    v.addEventListener('error', function () { if (!done) still(); });
    v.crossOrigin = 'anonymous'; v.src = REEL;
    if (grabMode) { v.preload = 'auto'; return; }
    var pr = v.play(); loop();
    if (pr && pr.catch) pr.catch(function () { if (!cv.classList.contains('on')) still(); });
    sec.addEventListener('click', function (e) {
      if (e.target.closest('a') || done || !(v.readyState > 1)) return;
      v.addEventListener('seeked', function f() { v.removeEventListener('seeked', f); finish(); }); v.pause(); v.currentTime = END;
    });
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) {
      live = es[0].isIntersecting;
      if (!live) { if (!done && !v.paused) v.pause(); }
      else { if (!done && v.paused && v.readyState > 1) v.play().catch(function () {}); loop(); kick(); }
    }, { threshold: 0.1 }).observe(sec);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

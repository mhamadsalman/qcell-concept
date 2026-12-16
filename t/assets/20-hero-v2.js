document.documentElement.classList.add('hdr-mist');   // 1216a/c: navy header ink over the reel's pale air (20-hero.css)
/* 20-hero.js - 1216c INTRO «OURS, THEN THE EYE» (job-1216c, his words 2026-12-16: «use our own version ... on the first chapter of the
   intro ... when the second chapter, when they become an eye, we leave it at the same»). A drop-in for 1216a's player, one canvas, two films:
   CHAPTER 1 = OCULO (Volte demo 4, our Blender Cycles render), its own frames 0-96 1:1 from the proven pack (brand/volte/work/oculo/pack,
     phone 750x1624 / desk 1600x1000), the studio grey graded to the reel's air in the pack (_look/h-intro/v1216c/src/grade_pack.py):
     the dark cables come down with their gold beads, gather, burst and fan into the gold arch. Streamed in one GET, frames decoded just
     ahead (a small window of bitmaps, closed behind), played by a clock (law 22: no pin, no scrub) that never outruns the frames it has.
   THE HAND-OVER = a match-cut on matched positions: Oculo's arch (frame 90) lies on the reel's crown (film 3.5 s) through A (oculo px ->
     film px, fitted on their outlines: src/fit.py, fit2.py), so both films are drawn through ONE camera in the reel's coordinates. Oculo
     slows 30 -> 10 fps into its arch, the reel plays from 2.98 s and the dissolve follows the reel's own clock (Oculo 86 -> 94 while the
     reel runs 2.98 -> 4.02 s), so the pair stays matched whatever the stream's start-up delay.
   CHAPTER 2 = 1216a exactly: the MotionSites reel (CloudFront, crossorigin) from its fan to its rest - the bloom, the eye, the QCell logo
     of light developing in the core at film 8.2-9.7 s - the camera easing to 1216a's end framing (phone: the sphere in the upper half;
     desk: right of the words). At rest the last frame is cached and the stream let go.
   THE MOUSE-EYE HOOK: every layer goes through view() = one transform per frame (cam + __hx.eye {dx, dy, ds}); set __hx.eye to move it.
   Reduced motion / save-data / ?still=1 / ?rest=1 / a page opened lower down / a refused film = the end still (1216a end.webp).
   The pack fails = 1216a's own reel from 0 (?a=1 forces it). The reel fails mid-chapter = Oculo's arch dissolves into the end still.
   A tap on the stage jumps to the end. */
(function (W) {
  'use strict';
  var d = document, M = Math;
  var REEL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260729_102822_0e6c87e8-c141-4744-bf32-ad30db296371.mp4';
  var DIR = 'img/20-hero/v1216a/';           // the reel's logo of light + end still (1216a, unchanged)
  var DIRC = 'img/20-hero/v1216c/';          // chapter 1: Oculo's graded frame packs + first-paint posters
  var VW = 1920, VH = 1080;                  // the reel's frame = the camera's world
  var RATE = 1.3;                            // MotionSites' own preview runs the film at 1.27x
  var END = 9.96;                            // film s: the sphere at rest, its core fully warm
  var CORE = [991, 535], SPH = 730;          // the sphere's core and its diameter on the end frame (film px, measured)
  var LOGO = 450, L0 = 8.2, L1 = 9.7;        // the mark's diameter (film px) and the film seconds it develops over
  var NF = 16, FS = 576, FM = 0.8;           // the sprite: 16 frames of 576 px, 4 per row; the mark spans 0.8 of a frame
  var AIR = [172, 190, 205];                 // the reel's air (measured at its edges); Oculo's studio is graded to it
  // OCULO in the reel's world: film = (bx, by) + a * oculo px (fitted: Oculo 90 on the reel at 3.5 s)
  var OC = { p: { a: 1.188, bx: 547.4, by: -109.6, fw: 750, fh: 1624, f: 'oc-p' }, d: { a: 0.72, bx: 412, by: 155, fw: 1600, fh: 1000, f: 'oc-d' } };
  var FPS = 30, F_SLOW = 76, F_X = 86, F_LAST = 94, F_MAX = 96, FPS_X = 10;   // Oculo's clock: 30 fps, easing to 10 fps over 76-86, the dissolve 86-94
  var TA = F_SLOW / FPS, TB = TA + 2 * (F_X - F_SLOW) / (FPS + FPS_X);         // 2.53 s, 3.03 s
  var TX0 = 2.98, TX1 = 4.02;                // the reel's film seconds across the dissolve (0.8 s at RATE)
  var START_N = 18, LOOK = 8;                // frames in hand before the clock starts; bitmaps decoded ahead
  var DESK_AX = 0.62;                        // desk: Oculo sits right of the words (the poster shifts the same 12 %)
  var PX = [[0, 1015], [0.9, 1000], [1.3, 905], [2.0, 895], [2.4, 965], [2.9, 1060], [3.4, 1000], [4.5, 995], [7, 991]];   // 1216a's phone crop (fallback path)
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function key(t) {
    for (var i = 1; i < PX.length; i++) if (t < PX[i][0]) return lerp(PX[i - 1][1], PX[i][1], ss(PX[i - 1][0], PX[i][0], t));
    return PX[PX.length - 1][1];
  }
  function rgba(a) { return 'rgba(' + AIR[0] + ',' + AIR[1] + ',' + AIR[2] + ',' + a + ')'; }
  function fOf(tau) {                                           // Oculo's frame at chapter time tau (velocity continuous)
    if (tau <= TA) return FPS * tau;
    var u = tau - TA, du = TB - TA, acc = (FPS - FPS_X) / du;
    if (u <= du) return F_SLOW + FPS * u - acc * u * u / 2;
    return M.min(F_MAX, F_X + FPS_X * (u - du));
  }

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
    var mode = /[?&]a=1/.test(q) ? 'a' : 'c';                   // 'c' = Oculo then the reel; 'a' = 1216a's reel alone (the fallback)
    var phase = 0, tau = 0, f = 0, k = 0, asked = false, moving = false, xImg = null, xT0 = 0, failT = 0;
    var eye = { dx: 0, dy: 0, ds: 1 };
    var spr = new Image(), sprite = null; spr.decoding = 'async';
    spr.onload = function () {                                  // decoded off the main thread, long before the core warms
      if (W.createImageBitmap) W.createImageBitmap(spr).then(function (bm) { sprite = bm; }, function () { sprite = spr; });
      else if (spr.decode) spr.decode().then(function () { sprite = spr; }, function () { sprite = spr; }); else sprite = spr;
    };
    spr.src = DIR + 'logo-sprite.webp';
    var kind = (mm && mm('(min-width:760px) and (min-aspect-ratio:4/5)').matches) ? 'd' : 'p', P = OC[kind];
    var lay = null, lg = null;                                  // the dissolve's Oculo layer

    /* ---------- the Oculo pack: one streamed GET, frames cut as their bytes land, a few bitmaps decoded ahead ---------- */
    var blob = [], dec = {}, pend = {}, inflight = 0, nHave = 0, packDone = false, packFail = false, idx = null;
    function pack() {
      fetch(DIRC + P.f + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        idx = j.frames; var lf = idx[idx.length - 1], total = lf[0] + lf[1], buf = new Uint8Array(total), pos = 0, n = 0;
        function cut() { while (n < idx.length && idx[n][0] + idx[n][1] <= pos) { blob[n] = new Blob([buf.subarray(idx[n][0], idx[n][0] + idx[n][1])], { type: 'image/webp' }); n++; nHave = n; } pump(); }
        return fetch(DIRC + P.f + '.bin').then(function (r) {
          if (!r.ok) throw 0;
          if (r.body && r.body.getReader) {
            var rd = r.body.getReader();
            return (function rx() { return rd.read().then(function (x) { if (x.done) { packDone = true; return cut(); } buf.set(x.value, pos); pos += x.value.length; cut(); return rx(); }); })();
          }
          return r.arrayBuffer().then(function (ab) { buf.set(new Uint8Array(ab)); pos = total; packDone = true; cut(); });
        });
      }).catch(function () { packFail = true; if (phase === 0 && !done) toA(); });
    }
    function bitmap(b) {
      if (W.createImageBitmap) return W.createImageBitmap(b);
      return new Promise(function (res, rej) { var u = URL.createObjectURL(b), im = new Image(); im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { res(im); }, function () { res(im); }); URL.revokeObjectURL(u); }; im.onerror = rej; im.src = u; });
    }
    function drop(j) { var b = dec[j]; if (b && b.close) b.close(); delete dec[j]; }
    function pump() {
      if (phase > 1 || done) return;
      var base = M.floor(f);
      for (var j in dec) if (j < base - 1 || j > base + LOOK + 2) drop(+j);
      for (var i = base; i <= M.min(base + LOOK, F_MAX) && inflight < 2; i++) {
        if (!blob[i] || dec[i] || pend[i]) continue;
        pend[i] = 1; inflight++;
        (function (i) {
          bitmap(blob[i]).then(function (bm) { inflight--; delete pend[i]; if (phase > 1 || i < M.floor(f) - 1) { if (bm.close) bm.close(); } else dec[i] = bm; pump(); loop(); },
            function () { inflight--; delete pend[i]; packFail = true; });
        })(i);
      }
    }
    function freeOc() { for (var j in dec) drop(+j); blob = []; lay = lg = null; }

    /* ---------- the camera (the reel's film px): chapter 1 frames Oculo, then eases to 1216a's end framing ---------- */
    function endCam() {
      var cov = M.max(w / VW, h / VH);
      if (phone) return { s: M.min(cov, 0.86 * w / SPH, 0.52 * h / SPH), ax: 0.5, ay: 0.37, cx: CORE[0], cy: CORE[1] };
      return { s: M.min(cov, 0.6 * h / SPH), ax: 0.68, ay: 0.5, cx: CORE[0], cy: CORE[1] };
    }
    function ocCam(ff) {
      var cov = M.max(w / P.fw, h / P.fh), so = phone ? cov : lerp(cov, 0.64 * cov, ss(50, 84, ff));   // desk: pulls back as the cables burst
      return { s: so / P.a, ax: phone ? 0.5 : DESK_AX, ay: 0.5, cx: P.bx + P.a * P.fw / 2, cy: P.by + P.a * P.fh / 2 };
    }
    function targetA(tt) {                                      // 1216a's camera, verbatim (the fallback path)
      var cov = M.max(w / VW, h / VH), z = ss(3.0, 7.0, tt), o = {};
      if (phone) {
        o.s = lerp(cov, M.min(cov, 0.86 * w / SPH, 0.52 * h / SPH), z); o.ax = 0.5; o.ay = lerp(0.5, 0.37, z);
        o.cx = lerp(key(tt), CORE[0], z); o.cy = lerp(VH / 2, CORE[1], z);
      } else {
        o.s = lerp(cov, M.min(cov, 0.6 * h / SPH), z); o.ax = lerp(0.5, 0.68, z); o.ay = 0.5;
        o.cx = lerp(VW / 2, CORE[0], z); o.cy = lerp(VH / 2, CORE[1], z);
      }
      if (VW * o.s >= w) o.cx = cl(o.cx, o.ax * w / o.s, VW - (1 - o.ax) * w / o.s);
      return o;
    }
    function target(tt) {
      if (mode === 'a') return targetA(tt);
      var a = ocCam(phase < 2 ? f : F_LAST), b = endCam(), z = ss(3.5, 7.0, tt), o = {};
      for (var n in a) o[n] = lerp(a[n], b[n], z);
      return o;
    }
    function size() {
      var r = sec.getBoundingClientRect();
      w = M.max(1, r.width); h = M.max(1, r.height); dpr = M.min(2, W.devicePixelRatio || 1);
      phone = !(mm && mm('(min-width:760px) and (min-aspect-ratio:4/5)').matches);
      cv.width = M.round(w * dpr); cv.height = M.round(h * dpr);
      if (lay) { lay.width = cv.width; lay.height = cv.height; }
      cam = target(t);
    }
    function view() {                                           // ONE transform per frame (CSS px): film px -> screen = x0 + X * s
      var s = cam.s * eye.ds;
      return { s: s, x0: cam.ax * w + eye.dx - cam.cx * s, y0: cam.ay * h + eye.dy - cam.cy * s };
    }

    /* ---------- drawing ---------- */
    function feather(ctx, x0, y0, dw, dh) {
      var Wd = cv.width, Hd = cv.height, fz = M.round(0.09 * M.min(dw, dh)), gr;
      function band(x, y, bw, bh, gx0, gy0, gx1, gy1) { gr = ctx.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, rgba(1)); gr.addColorStop(0.5, rgba(0.45)); gr.addColorStop(1, rgba(0)); ctx.fillStyle = gr; ctx.fillRect(x, y, bw, bh); }
      if (y0 > 0) band(0, y0 - 1, Wd, fz, 0, y0 - 1, 0, y0 + fz);
      if (y0 + dh < Hd) band(0, y0 + dh - fz, Wd, fz + 1, 0, y0 + dh + 1, 0, y0 + dh - fz);
      if (x0 > 0) band(x0 - 1, 0, fz, Hd, x0 - 1, 0, x0 + fz, 0);
      if (x0 + dw < Wd) band(x0 + dw - fz, 0, fz + 1, Hd, x0 + dw + 1, 0, x0 + dw - fz, 0);
    }
    function ground(ctx, x0, y0, dw, dh) {
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (x0 > 0 || y0 > 0 || x0 + dw < cv.width || y0 + dh < cv.height) { ctx.fillStyle = rgba(1); ctx.fillRect(0, 0, cv.width, cv.height); }
    }
    function logo(ctx, tt, x0, y0, s, full) {
      if (!sprite) return;
      var p = full ? 1 : cl((tt - L0) / (L1 - L0), 0, 1); if (p <= 0) return;
      var fi = p * (NF - 1), i = M.floor(fi), kk = fi - i, side = LOGO / FM * s, x = x0 + CORE[0] * s - side / 2, y = y0 + CORE[1] * s - side / 2;
      function put(n, a) { ctx.globalAlpha = a; ctx.drawImage(sprite, (n % 4) * FS, (n >> 2) * FS, FS, FS, x, y, side, side); }
      put(i, 1); if (kk > 0.01 && i + 1 < NF) put(i + 1, kk);
      ctx.globalAlpha = 1;
    }
    function reelLayer(ctx, V, img, tt, withLogo) {
      var s = V.s * dpr, x0 = V.x0 * dpr, y0 = V.y0 * dpr, dw = VW * s, dh = VH * s;
      ground(ctx, x0, y0, dw, dh); ctx.drawImage(img, x0, y0, dw, dh); feather(ctx, x0, y0, dw, dh);
      if (withLogo) logo(ctx, tt, x0, y0, s);
    }
    function have(ff) { var i = M.floor(ff); while (i > 0 && !dec[i]) i--; return dec[i] ? i : -1; }
    function ocLayer(ctx, V, ff) {                              // Oculo frame ff (two-frame dissolve between whole frames)
      var i = have(ff); if (i < 0) return false;
      var s = V.s * P.a * dpr, x0 = (V.x0 + P.bx * V.s) * dpr, y0 = (V.y0 + P.by * V.s) * dpr, dw = P.fw * s, dh = P.fh * s, kk = ff - i;
      ground(ctx, x0, y0, dw, dh); ctx.drawImage(dec[i], x0, y0, dw, dh);
      if (kk > 0.02 && dec[i + 1]) { ctx.globalAlpha = kk; ctx.drawImage(dec[i + 1], x0, y0, dw, dh); ctx.globalAlpha = 1; }
      feather(ctx, x0, y0, dw, dh); return true;
    }
    function draw() {
      var V = view();
      if (mode === 'a' || phase >= 2) { reelLayer(g, V, src || v, t, src !== still.img); return; }
      if (k <= 0) { ocLayer(g, V, f); return; }
      reelLayer(g, V, xImg || v, xImg ? END : t, !xImg);   // end.webp carries its lit mark
      if (!lay) { lay = d.createElement('canvas'); lay.width = cv.width; lay.height = cv.height; lg = lay.getContext('2d'); }
      if (ocLayer(lg, V, f)) { g.globalAlpha = 1 - ss(0, 1, k); g.drawImage(lay, 0, 0); g.globalAlpha = 1; }
    }

    /* ---------- the clock ---------- */
    function ease(dt) {                                         // the design's lerp .12 (per 60 Hz frame), on the view
      var tg = target(t), kk = 1 - M.pow(0.88, M.min(4, dt * 60)), moved = 0;
      for (var n in tg) { var dl = tg[n] - cam[n]; cam[n] += dl * kk; moved = M.max(moved, M.abs(dl) * (n === 's' ? 1000 : 1)); }
      return moved;
    }
    function on() { if (!cv.classList.contains('on')) { cv.classList.add('on'); sec.classList.add('hx-run'); } }
    function finish() {
      if (done) return; done = true; t = END; phase = 2; freeOc();
      try {                                                     // the rest frame cached, the stream let go
        var oc = d.createElement('canvas'); oc.width = VW; oc.height = VH; oc.getContext('2d').drawImage(v, 0, 0, VW, VH); src = oc;
        if (!grabMode) { v.pause(); setTimeout(function () { v.removeAttribute('src'); v.load(); }, 1500); }
      } catch (e) { src = v; }
      sec.classList.add('hx-end'); sec.classList.remove('hx-run'); loop();
    }
    function askReel() {                                        // the reel from its fan: it was parked at TX0 while Oculo played
      if (asked) return; asked = true;
      if (M.abs(v.currentTime - TX0) > 0.05 && v.readyState > 0) v.currentTime = TX0;
      v.playbackRate = RATE; var pr = v.play(); if (pr && pr.catch) pr.catch(function () { toStill(); });
    }
    function toStill() {                                        // the reel refused mid-chapter: Oculo's arch dissolves into the end still
      if (done || xImg || mode === 'a') { if (mode === 'a' && !cv.classList.contains('on')) still(); return; }
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { xImg = im; xT0 = 0; t = END; loop(); };
      im.src = DIR + 'end.webp';
    }
    function tick(now) {
      raf = 0; var dt = last ? M.min(0.05, (now - last) / 1000) : 0.016; last = now;
      if (!done && mode === 'a') {                              // 1216a, verbatim
        t = v.currentTime || 0;
        if (v.readyState < 2) { if (live) raf = W.requestAnimationFrame(tick); return; }
        if (t > 0) on();
        if (t >= END || v.ended) finish();
      } else if (!done) {
        if (phase === 0) {                                      // the poster holds until frames are in hand
          if (dec[0] && (nHave >= START_N || packDone)) { phase = 1; f = 0; draw(); on(); }
          else { pump(); if (live) raf = W.requestAnimationFrame(tick); return; }
        }
        if (phase === 1) {
          var nt = tau + dt, nf = fOf(nt), need = M.min(M.ceil(nf), F_MAX);
          if (dec[M.floor(nf)] && (dec[need] || need >= nHave && packDone)) { tau = nt; }   // never outrun the frames in hand
          if (fOf(tau) >= F_X - 1.5 || packFail) askReel();
          if (xImg && (fOf(tau) >= F_X - 1.5 || packFail)) { xT0 = xT0 || now; k = cl((now - xT0) / 800, 0, 1); }
          else if (asked && !v.paused && v.readyState > 1 && v.currentTime > TX0 + 0.01) { moving = true; t = v.currentTime; k = cl((t - TX0) / (TX1 - TX0), 0, 1); }
          f = fOf(tau);
          if (k > 0 && !xImg) f = M.min(F_MAX, M.max(f, F_X + (F_LAST - F_X) * k));
          if (asked && !moving && !xImg && fOf(tau) >= F_MAX) { failT = failT || now; if (now - failT > 6000) toStill(); }
          pump();
          if (k >= 1) {
            if (xImg) { done = true; src = xImg; still.img = xImg; t = END; phase = 2; freeOc(); sec.classList.add('hx-end'); sec.classList.remove('hx-run'); }
            else { phase = 2; freeOc(); }
          }
        }
        if (phase === 2 && !done) { t = v.currentTime || t; if (t >= END || v.ended) finish(); }
      }
      var moved = ease(dt);
      draw();
      if (live && (!done || moved > 0.3)) raf = W.requestAnimationFrame(tick);
    }
    function loop() { if (!raf && live) { last = 0; raf = W.requestAnimationFrame(tick); } }
    function still() {
      done = true; t = END; phase = 2; freeOc(); sec.classList.add('hx-end'); sec.classList.remove('hx-run');
      if (/[?&]still=1/.test(q)) sec.classList.add('hx-still');
      if (v && v.parentNode) { v.removeAttribute('src'); try { v.load(); } catch (e) {} v.parentNode.removeChild(v); }
      var im = still.img = new Image(); im.decoding = 'async';
      im.onload = function () { src = im; size(); cam = target(END); draw(); on(); };
      im.src = DIR + 'end.webp';
    }
    function toA() {                                            // the pack failed before it played: 1216a's reel from 0
      mode = 'a'; phase = 2; freeOc(); t = 0; cam = target(0);
      v.currentTime = 0; v.playbackRate = RATE; var pr = v.play(); loop();
      if (pr && pr.catch) pr.catch(function () { if (!cv.classList.contains('on')) still(); });
    }
    size();
    W.addEventListener('resize', function () { size(); if (done || src) { cam = target(t); draw(); } });
    /* 1216b THE EYE (his words 2026-12-16: «The intro should move when the mouse move. It's like an eye that look at the mouse»): the film's canvas
       (the logo of light is drawn in it, so it moves with it) turns toward the pointer - up to 2.5% across and 2deg of perspective turn, eased by
       lerp .06, back to centre when the pointer leaves. It opens as the sphere forms (never while the cables fall: it never fights the film). On a
       phone the same from the device tilt, only where the tilt comes without a prompt. Never under reduced motion. Centred = the 1216a frame exactly. */
    (function () {
      if (reduce || grabMode) return;
      var fine = mm && mm('(hover:hover) and (pointer:fine)').matches;
      var E = { x: 0, y: 0, tx: 0, ty: 0 }, er = 0, el = 0, g0 = null, b0 = null;
      function amt() { return done ? 1 : ss(5.2, END - 0.6, t); }
      function put() {
        var a = amt(), x = E.x * a, y = E.y * a, m = M.max(M.abs(x), M.abs(y));
        cv.style.transform = m < 1e-4 ? '' : 'perspective(1400px) translate3d(' + (x * 2.5).toFixed(3) + '%,' + (y * 2.5).toFixed(3) + '%,0) rotateY(' +
          (x * 2).toFixed(3) + 'deg) rotateX(' + (-y * 2).toFixed(3) + 'deg) scale(' + (1 + m * 0.07).toFixed(4) + ')';
      }
      function step(now) {
        er = 0; var dt = el ? M.min(0.1, (now - el) / 1000) : 0.016, k = 1 - M.pow(0.94, dt * 60); el = now;
        E.x += (E.tx - E.x) * k; E.y += (E.ty - E.y) * k; put();
        if (M.abs(E.tx - E.x) > 0.0008 || M.abs(E.ty - E.y) > 0.0008 || (!done && M.abs(E.tx) + M.abs(E.ty) > 0)) er = W.requestAnimationFrame(step); else el = 0;
      }
      function go() { if (!er) { el = 0; er = W.requestAnimationFrame(step); } }
      function home() { E.tx = 0; E.ty = 0; go(); }
      function seen() { return sec.getBoundingClientRect().bottom > 0; }
      if (fine) {
        W.addEventListener('pointermove', function (e) {
          if (e.pointerType === 'touch' || !seen()) return;
          var r = sec.getBoundingClientRect();
          E.tx = cl((e.clientX - r.left - r.width / 2) / (r.width / 2), -1, 1); E.ty = cl((e.clientY - r.top - r.height / 2) / (r.height / 2), -1, 1); go();
        }, { passive: true });
        d.addEventListener('mouseout', function (e) { if (!e.relatedTarget) home(); });
        W.addEventListener('blur', home);
      } else if ('DeviceOrientationEvent' in W && typeof W.DeviceOrientationEvent.requestPermission !== 'function') {
        W.addEventListener('deviceorientation', function (e) {
          if (e.gamma == null || e.beta == null || !seen()) return;
          if (g0 === null) { g0 = e.gamma; b0 = e.beta; }
          g0 += (e.gamma - g0) * 0.004; b0 += (e.beta - b0) * 0.004;      // the rest pose follows, slowly, the way the phone is held
          E.tx = cl((e.gamma - g0) / 18, -1, 1); E.ty = cl((e.beta - b0) / 18, -1, 1); go();
        }, { passive: true });
      }
    })();
    W.__hx = {
      eye: eye,                                                 // the mouse-eye hook: set dx / dy (CSS px) and ds (scale), one transform for every layer
      state: function () { return { mode: mode, phase: phase, f: +f.toFixed(2), k: +k.toFixed(3), tau: +tau.toFixed(2), have: nHave, decoded: Object.keys(dec).length, t: t, vt: v && v.currentTime, d: v && v.duration, paused: v && v.paused, rs: v && v.readyState, done: done, phone: phone, kind: kind, cam: cam, on: cv.classList.contains('on') }; },
      geo: function () { var r = cv.getBoundingClientRect(), V = view(); return { cx: r.left + V.x0 + CORE[0] * V.s, cy: r.top + V.y0 + CORE[1] * V.s, R: SPH / 2 * V.s }; },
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
    v.addEventListener('loadedmetadata', function () { v.playbackRate = RATE; if (mode === 'c' && phase < 2 && !grabMode) v.currentTime = TX0; });   // parked on the fan
    v.addEventListener('playing', function () { v.playbackRate = RATE; if (mode === 'a') on(); loop(); });
    v.addEventListener('error', function () { if (done) return; if (mode === 'a' || phase === 2) still(); else toStill(); });
    v.crossOrigin = 'anonymous'; v.src = REEL;
    if (grabMode) { v.preload = 'auto'; return; }
    if (mode === 'a') { toA(); } else { v.preload = 'auto'; try { v.load(); } catch (e) {} pack(); loop(); }
    sec.addEventListener('click', function (e) {
      if (e.target.closest('a') || done) return;
      if (!(v.readyState > 0)) { still(); return; }
      phase = 2; freeOc(); k = 1;
      v.addEventListener('seeked', function f2() { v.removeEventListener('seeked', f2); finish(); }); v.pause(); v.currentTime = END;
    });
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) {
      live = es[0].isIntersecting;
      if (!live) { if (!done && !v.paused) v.pause(); }
      else { if (!done && (mode === 'a' || asked) && v.paused && v.readyState > 1) v.play().catch(function () {}); loop(); }
    }, { threshold: 0.1 }).observe(sec);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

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
   reel's last frame + the lit mark, grabbed in this page by __hx.grab). A tap on the stage jumps to the end. */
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
  function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ss(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function key(t) {
    for (var i = 1; i < PX.length; i++) if (t < PX[i][0]) return lerp(PX[i - 1][1], PX[i][1], ss(PX[i - 1][0], PX[i][0], t));
    return PX[PX.length - 1][1];
  }
  function rgba(a) { return 'rgba(' + AIR[0] + ',' + AIR[1] + ',' + AIR[2] + ',' + a + ')'; }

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
      cv.width = M.round(w * dpr); cv.height = M.round(h * dpr);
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
    function draw(img, tt, withLogo) {
      var s = cam.s * dpr, x0 = (cam.ax * w - cam.cx * cam.s) * dpr, y0 = (cam.ay * h - cam.cy * cam.s) * dpr, dw = VW * s, dh = VH * s;
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (x0 > 0 || y0 > 0 || x0 + dw < cv.width || y0 + dh < cv.height) { g.fillStyle = rgba(1); g.fillRect(0, 0, cv.width, cv.height); }
      g.drawImage(img, x0, y0, dw, dh);
      feather(x0, y0, dw, dh);
      if (withLogo) logo(g, tt, x0, y0, s);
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
      sec.classList.add('hx-end'); sec.classList.remove('hx-run'); loop();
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
      draw(src || v, t, src !== still.img);
      if (live && (!done || moved > 0.3)) raf = W.requestAnimationFrame(tick);
    }
    function loop() { if (!raf && live) { last = 0; raf = W.requestAnimationFrame(tick); } }
    function still() {
      done = true; t = END; sec.classList.add('hx-end'); sec.classList.remove('hx-run');
      if (/[?&]still=1/.test(q)) sec.classList.add('hx-still');
      if (v && v.parentNode) { v.removeAttribute('src'); try { v.load(); } catch (e) {} v.parentNode.removeChild(v); }
      var im = still.img = new Image(); im.decoding = 'async';
      im.onload = function () { src = im; size(); cam = target(END); draw(im, END, false); on(); };
      im.src = DIR + 'end.webp';
    }
    size();
    W.addEventListener('resize', function () { size(); if (done || src) { cam = target(t); draw(src || v, t, src !== still.img); } });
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
      state: function () { return { t: t, vt: v && v.currentTime, d: v && v.duration, paused: v && v.paused, rs: v && v.readyState, done: done, phone: phone, cam: cam, on: cv.classList.contains('on') }; },
      geo: function () { var r = cv.getBoundingClientRect(); return { cx: r.left + cam.ax * w + (CORE[0] - cam.cx) * cam.s, cy: r.top + cam.ay * h + (CORE[1] - cam.cy) * cam.s, R: SPH / 2 * cam.s }; },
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
      else { if (!done && v.paused && v.readyState > 1) v.play().catch(function () {}); loop(); }
    }, { threshold: 0.1 }).observe(sec);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

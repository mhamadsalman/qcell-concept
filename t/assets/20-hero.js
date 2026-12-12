/* 20-hero.js - 1212f: THE HERO = the loved strike film, then the loved orb (his words 12-12: «the full animation one when it strike and
   it go to all the country ... make it better and make it smooth» + «after the animation we come to the ball we have»).
   The orb itself (the header/footer QOrb.mount and the hero's QOrb.overlay) lives in 21-orb.js. This file: the hero's sound moments and
   the film -> orb hand-off (boot). The copy lives in parts/20-hero.html. History: the 1211a video hero, the 1211b orb first screen. */
(function (W) {
  'use strict';
  var d = document, M = Math, QC = W.QC;
  if (!QC) return;
  var clamp = QC.clamp || function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ================= sound: three small warm moments ================= */
  if (W.QSound && W.QSound.define) {
    W.QSound.define('hero-dive', function (k, t) {                // soft rising air as the camera goes in
      k.noise(t, 1.5, 'bandpass', 240, 1900, 0.9, 0.15, 0.95, 0);
      k.osc(t, 'sine', 98, 196, 1.3, 0.6, 0.09, 0.8);
    });
    W.QSound.define('hero-bloom', function (k, t) {               // a warm low bloom and a soft bell as the light takes the screen
      k.osc(t, 'sine', 73.4, 110, 0.9, 0.25, 0.26, 1.7);
      k.osc(t, 'sine', 146.8, 220, 0.9, 0.3, 0.1, 1.4);
      k.noise(t, 1.1, 'lowpass', 480, 1400, 0.7, 0.09, 0.5, 0);
      k.bell(t + 0.32, 880, 0.2, 2.2, -0.1); k.bell(t + 0.5, 1318.5, 0.11, 2.4, 0.14);
    });
    W.QSound.define('hero-land', function (k, t) {                // the dots land as the 83: two small glass notes
      k.bell(t, 1174.7, 0.16, 1.6, -0.12); k.bell(t + 0.11, 1760, 0.12, 2.0, 0.12);
    });
  }

  /* ================= THE HERO (1212f): the strike film, then the loved orb =================
     1. The film (img/20-hero/v1212f, H.264, 30 fps, 6 s) autoplays muted inline from second 0. Its frames are read with
        requestVideoFrameCallback; f = mediaTime x 24 (the film's own units - film-p.json / film-d.json were exported at 24).
        The struck places' names ride their strikes (interpolated between the 24-unit samples, never stepped).
     2. At the broadcast (f IGN) the 1211b WebGL orb (21-orb.js QOrb.overlay) ignites exactly over the film's orb: the film json gives
        the orb's centre (orb[f]) and radius (orbr[f], film-height units) per frame, mapped with the video's own cover fit.
     3. When the camera rests (f HAND) the hand-off: over HT ms the film melts into the 1211b night (.hfr-on) and the live orb glides and
        grows from the mast top to its 1211b home (the 1211b layout below), easing into its float. The words land with it.
     ?rest=1 / reduced motion / save-data: no film - the 1211b orb screen at once. ?still=1: the film's first frame only. */
  function boot() {
    var sec = d.getElementById('top'); if (!sec || !sec.classList.contains('hfr')) return;
    var stage = sec.querySelector('.hero-stage'), safe = sec.querySelector('.pin-safe'), words = sec.querySelector('.hero-words');
    var vid = sec.querySelector('.hseq-vid'), poster = sec.querySelector('.hseq-poster'), cv = sec.querySelector('.hero-cv'), fb = sec.querySelector('.hero-fb');
    var STILL = sec.classList.contains('hfr-still'), REST = !vid && !STILL;
    var IGN = 97, HAND = 116, HT = 1500, FPS = 24;
    var me = d.querySelector('script[src*="20-hero.js"]');
    var mqD = W.matchMedia('(min-width:760px) and (min-aspect-ratio:4/5)'), mqW = W.matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)');
    var desk = vid ? /hero-d/.test(vid.currentSrc || '') || mqD.matches : mqD.matches;
    var film = null;

    /* ---- the 1211b home of the orb (its layout, unchanged) ---- */
    var sw = 1, sh = 1, home = [0, 0, 100];
    function layout() {
      sw = stage.clientWidth || 1; sh = stage.clientHeight || 1; var safeH = safe ? safe.clientHeight || sh : sh;
      if (mqW.matches) home = [sw * 0.735, safeH * 0.52, M.min(0.38 * safeH, 0.24 * sw)];
      else { var top = words ? words.offsetTop : safeH * 0.6, hd = 54, av = M.max(140, top - hd + 26), R = M.min(0.47 * sw, 0.6 * av); home = [sw / 2, hd + M.max(R, av * 0.5) - 4, R]; }
      if (fb) { var s = home[2] * 2.3; fb.style.width = fb.style.height = s + 'px'; fb.style.left = (home[0] - s / 2) + 'px'; fb.style.top = (home[1] - s / 2) + 'px'; }
      nbox = null;
    }
    /* ---- the film's frame -> stage CSS px (the video's cover fit: phone top-anchored, desk centred) ---- */
    function fit(x, y) {
      var el = vid || poster, ew = (el && el.clientWidth) || sw, eh = (el && el.clientHeight) || sh;   // the film's own box (it may run past the hero's foot)
      var bw = film.w, bh = film.h, s = M.max(ew / bw, eh / bh), ox = (ew - bw * s) / 2, oy = (eh - bh * s) * (desk ? 0.5 : 0);
      return [ox + x * bw * s, oy + y * bh * s, bh * s];
    }
    function filmOrb(f) {                              // the film's orb at film time f (interpolated), or null
      if (!film || !film.orb) return null;
      var n = film.orb.length, i = M.max(0, M.min(n - 1, M.floor(f))), j = M.min(n - 1, i + 1), u = M.max(0, M.min(1, f - i));
      var a = film.orb[i], b = film.orb[j] || a, ra = film.orbr[i], rb = film.orbr[j] || ra; if (!a || ra == null) return null;
      var p = fit(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u);
      return [p[0], p[1], (ra + (rb - ra) * u) * p[2]];
    }

    /* ---- the names ---- */
    var names = [], nbox = null, nmax = 1e9;
    function mkNames() {
      if (!film || !film.names || names.length) return;
      var box = d.createElement('div'); box.className = 'hseq-names'; box.setAttribute('aria-hidden', 'true');
      film.names.forEach(function (t) {
        var el = d.createElement('span'); el.className = 'hseq-nm'; el.innerHTML = '<i></i>' + t.t.charAt(0) + t.t.slice(1).toLowerCase();
        box.appendChild(el); names.push({ el: el, t: t, o: -1 });
      });
      stage.insertBefore(box, fb || cv);
    }
    function placeNames(f) {
      if (!names.length) return;
      if (!nbox) { nbox = 1; nmax = words ? words.offsetTop + (safe ? safe.offsetTop : 0) - 28 : sh; }
      for (var k = 0; k < names.length; k++) {
        var n = names[k], t = n.t, fi = f - t.f0, i = M.floor(fi), u = fi - i, j = M.min(i + 1, t.x.length - 1), a = 0, p = null;
        if (i >= 0 && i < t.x.length) {
          p = fit(t.x[i] + (t.x[j] - t.x[i]) * u, t.y[i] + (t.y[j] - t.y[i]) * u);
          var x = p[0] / sw, y = p[1] / sh;
          if (x > 0.06 && x < 0.9 && y > 0.12 && p[1] < nmax) a = clamp((f - t.s + 2) / 3, 0, 1) * clamp((M.max(0, t.s) + 24 - f) / 5, 0, 1);
        }
        a = +a.toFixed(2);
        if (a !== n.o) { n.el.style.opacity = a; n.o = a; }
        if (a > 0) n.el.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)';
      }
    }

    /* ---- the orb ---- */
    var orb = null, tHand = 0, from = null, ff = 0, raf = 0, vis = true;
    function ease(x) { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }   // smootherstep: no speed jump at either end
    function mkOrb() {
      if (orb || !W.QOrb || !W.QOrb.overlay || !cv) return;
      orb = W.QOrb.overlay(cv, { calm: QC.reduced ? true : undefined, host: sec, t0: REST ? undefined : performance.now(), onLive: function () { sec.classList.add('hero-on'); } });
      if (!orb) { sec.classList.add('hero-nogl'); return; }
      orb.rings(REST ? 1 : 0);
      loop();
    }
    function handOff(now) {                            // the camera rests: the film melts into the 1211b night, the orb goes home
      if (tHand) return; tHand = now || performance.now();
      from = filmOrb(HAND) || [home[0], home[1], home[2] * 0.36];
      if (vid) vid.pause();                            // the film holds its rest frame (the camera's climb never shows) while it melts away
      sec.classList.add('hfr-on'); W.setTimeout(function () { sec.classList.add('hero-cue'); }, HT + 300);
      if (!orb) mkOrb();
    }
    function frame(now) {
      raf = 0; if (!orb) return;
      var g = home, free = 1;
      if (!REST) {
        if (!tHand) { var p = filmOrb(ff); if (p) g = p; free = 0; }
        else {
          var k = ease((now - tHand) / HT);
          g = [from[0] + (home[0] - from[0]) * k, from[1] + (home[1] - from[1]) * k, M.exp(M.log(from[2]) + (M.log(home[2]) - M.log(from[2])) * k)];
          free = k; orb.rings(k);
        }
      }
      orb.set(g[0], g[1], g[2], 0, 0, free);
      orb.draw(now);
      W.__heroGeo = { cx: g[0], cy: g[1], R: g[2], f: ff, home: tHand || REST ? 1 : 0 };
      if (vis) raf = W.requestAnimationFrame(frame);
    }
    function loop() { if (!raf && vis && orb) raf = W.requestAnimationFrame(frame); }

    layout();
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(stage); } catch (e) { W.addEventListener('resize', layout); } } else W.addEventListener('resize', layout);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    new IntersectionObserver(function (es) {           // off screen: no orb frames, no film decode
      vis = es[0].isIntersecting;
      if (vis) loop();
      if (vid && !tHand) { if (!vis && !vid.paused) vid.pause(); else if (vis && vid.paused && vid.currentTime > 0) kick(); }
    }).observe(sec);
    function withOrb(fn) { if (W.QOrb && W.QOrb.overlay) fn(); else (W.__qorbQ = W.__qorbQ || []).push(fn); }

    if (STILL) return;
    if (REST) { withOrb(mkOrb); W.setTimeout(function () { sec.classList.add('hero-cue'); }, 1800); return; }

    /* ---- the film ---- */
    fetch(new URL('../img/20-hero/film-' + (desk ? 'd' : 'p') + '.json?v=' + ((d.querySelector('meta[name="build"]') || {}).content || ''), me ? me.src : d.baseURI + 'assets/').href)
      .then(function (r) { return r.json(); }).then(function (j) { film = j; mkNames(); }).catch(function () {});
    function apply(f) {                                // f = the film frame on screen (24-units)
      ff = f;
      if (!tHand) placeNames(f);
      if (film && f >= IGN && !orb) withOrb(mkOrb);
      if (f >= HAND) handOff();
    }
    var hasRVFC = 'requestVideoFrameCallback' in vid, chain = false, vraf = 0, lastCb = 0;
    function onFrame(now, meta) {
      chain = false; lastCb = performance.now();
      apply((meta && meta.mediaTime != null ? meta.mediaTime : vid.currentTime) * FPS);
      if (!tHand) { chain = true; vid.requestVideoFrameCallback(onFrame); }
    }
    function onVraf() { vraf = 0; apply(vid.currentTime * FPS); if (!tHand && !vid.paused) vraf = W.requestAnimationFrame(onVraf); }
    function follow() { if (tHand) return; if (hasRVFC) { if (!chain) { chain = true; vid.requestVideoFrameCallback(onFrame); } } else if (!vraf) vraf = W.requestAnimationFrame(onVraf); }
    vid.addEventListener('playing', function () { vid.classList.add('on'); follow(); });
    vid.addEventListener('ended', function () { handOff(); });
    vid.addEventListener('timeupdate', function () { if (!tHand && performance.now() - lastCb > 400) apply(vid.currentTime * FPS); });
    function kick() {                                  // autoplay refused (iOS Low Power Mode): straight to the orb screen; a touch is not needed
      var pr = vid.play && vid.play(); if (pr && pr.catch) pr.catch(function () { if (!tHand && vid.paused && vid.currentTime === 0) handOff(); });
    }
    if (vid.readyState >= 2 && !vid.paused) { vid.classList.add('on'); follow(); } else kick();
    W.setTimeout(function () { if (!tHand && vid.paused && vid.currentTime === 0) handOff(); }, 3000);   // the film never started: the orb screen
    W.__hero = function () { return { f: ff, hand: !!tHand, orb: orb ? orb.state() : null, geo: W.__heroGeo, home: home }; };
  }
  if (QC.ready) QC.ready(boot); else boot();
})(window);

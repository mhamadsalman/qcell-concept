/* 20-hero.js - 1212h: THE HERO = ONE MADE FILM OF THE COMPANY (filmBoot below): a Cycles opening on the logo orb + the loved 1212f strike
   film + a living rest loop, the live 1211b orb (21-orb.js) on the film's orb, the Dot Light lamps (22-dotfilm.js film mode) IN the land,
   one clock = the film's own frames. ?rest=1 / reduced motion / save-data = the 1212g orb rest (dotBoot). Before 1212h: 1212g: THE DOT FILM (22-dotfilm.js), the loved orb, the snake. Before (1212f): the loved strike film, then the loved orb (his words 12-12: «the full animation one when it strike and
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

  /* ================= THE HERO (1212g): THE DOT FILM, then the loved orb, then the snake =================
     22-dotfilm.js plays QCell's short film in Dot Light lamps on one canvas (.df-cv, hero top -> the third plan card). This file:
     1. the 1211b home of the orb (layout, unchanged) and the snake's path, measured from the page (the scroll cue, the bundles title,
        the cards' gauges) in css px from the hero top - the canvas scrolls with the page, nothing follows the scroll number;
     2. the clock: the loved 1211b orb (21-orb.js QOrb.overlay, unchanged) is created at the gather (GATHER s) with its own ignition, so
        its beads lock as the last lamps land; the words land at 5.55 s (.hfr-on); the struck towns' names ride their strikes;
     3. the first swipe pours the snake (df.snake()); each card's gauge lights as the head passes it (bx-on).
     ?rest=1 / reduced motion / save-data: the orb screen at once, the rings alive. ?still=1: one frame of the film (all the country lit). */
  function boot() {
    var sec = d.getElementById('top'); if (!sec || !sec.classList.contains('hdf')) return;
    if (sec.classList.contains('hfr-still')) return;                          // ?still=1: the 1212f strike film's first frame only (the loved check)
    if (sec.querySelector('.hseq-vid')) return filmBoot(sec);
    var stage = sec.querySelector('.hero-stage'), safe = sec.querySelector('.pin-safe'), words = sec.querySelector('.hero-words');
    var cv = sec.querySelector('.hero-cv'), fb = sec.querySelector('.hero-fb'), dcv = sec.querySelector('.df-cv'), cue = sec.querySelector('.hero-scroll');
    var STILL = sec.classList.contains('hfr-still'), REST = sec.classList.contains('hfr-rest');
    var mqW = W.matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)');
    var T0 = performance.now(), df = null, orb = null, raf = 0, vis = true, dvis = true, wordsOn = REST, names = [];
    var GATHER = 2.95, WORDS = 4.05;

    /* ---- the 1211b home of the orb (its layout, unchanged) + the snake's road ---- */
    var sw = 1, sh = 1, home = [0, 0, 100];
    function rel(el) { if (!el) return null; var r = el.getBoundingClientRect(), s0 = sec.getBoundingClientRect(); return { x: r.left - s0.left, y: r.top - s0.top, w: r.width, h: r.height }; }
    function layout() {
      sw = stage.clientWidth || 1; sh = stage.clientHeight || 1; var safeH = safe ? safe.clientHeight || sh : sh;
      if (mqW.matches) home = [sw * 0.735, safeH * 0.52, M.min(0.38 * safeH, 0.24 * sw)];
      else { var top = words ? words.offsetTop : safeH * 0.6, hd = 54, av = M.max(140, top - hd + 26), R = M.min(0.47 * sw, 0.6 * av); home = [sw / 2, hd + M.max(R, av * 0.5) - 4, R]; }
      if (fb) { var s = home[2] * 2.3; fb.style.width = fb.style.height = s + 'px'; fb.style.left = (home[0] - s / 2) + 'px'; fb.style.top = (home[1] - s / 2) + 'px'; }
      if (!df) return;
      var heroH = sec.offsetHeight, bx = d.getElementById('bundles'), tt = rel(bx && bx.querySelector('.bx-title')), c = rel(cue);
      var cards = bx ? [].slice.call(bx.querySelectorAll('.bx-card')).slice(0, 3) : [], gauges = cards.map(function (k) { var g = rel(k.querySelector('.bx-gauge')) || rel(k); return { y: g.y + g.h / 2, x: g.x, el: k }; });
      var cx = home[0], cy = home[1], R = home[2], pts, last = gauges.length ? gauges[gauges.length - 1].y + 70 : heroH + 400;
      if (mqW.matches) {                                                      // desk: from under the orb straight down into the title's right
        pts = [[cx + R * 0.35, cy + R * 1.13], [cx + R * 0.5, heroH * 0.86], [cx + R * 0.2, heroH + 40], tt ? [tt.x + tt.w + 60, tt.y + tt.h * 0.6] : [cx, heroH + 160]];
        last = (tt ? tt.y + tt.h : heroH + 200) + 120;
      } else {                                                                // phone: down the right edge past SCROLL, across the seam, round the title, down the cards' edge
        var cy2 = c ? c.y + c.h / 2 : heroH - 90;
        pts = [[cx + R * 0.62, cy + R * 0.93], [sw - 26, cy + R * 1.42], [sw - 19, cy2 - 40], [sw - 19, cy2 + 30], [sw - 34, heroH + 22]];
        if (tt) pts.push([sw * 0.6, tt.y - 40], [70, tt.y - 42], [14, tt.y - 28], [7, tt.y + 8], [7, tt.y + tt.h + 40]);
        gauges.forEach(function (g) { pts.push([7, g.y - 6]); });
        pts.push([7, last - 20]);
      }
      dcv.style.height = M.round(last) + 'px';
      var idle = 0; for (var q = 1; q < M.min(pts.length, 4); q++) idle += M.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]);
      df.layout({ idle: idle, heroW: sw, heroH: heroH, frameH: sh, orb: home, pts: pts, gauges: mqW.matches ? gauges.map(function (g) { return { y: last - 1, el: g.el }; }) : gauges, height: M.round(last) });
    }

    /* ---- the struck towns' names ride their strikes (crisp HTML type, the 1212f style) ---- */
    function mkNames() {
      var box = d.createElement('div'); box.className = 'hseq-names'; box.setAttribute('aria-hidden', 'true');
      ['Banjul', 'Brikama', 'Kerewan', 'Farafenni', 'Janjanbureh', 'Basse'].forEach(function (t) { var el = d.createElement('span'); el.className = 'hseq-nm'; el.innerHTML = '<i></i>' + t; box.appendChild(el); names.push({ el: el, o: -1 }); });
      stage.insertBefore(box, fb || cv);
    }
    function placeNames(t) {
      if (!names.length || !df) return;
      var tw = df.towns();
      for (var k = 0; k < names.length; k++) {
        var n = names[k], p = tw[k], a = clamp((t - p.t + 0.05) / 0.3, 0, 1) * clamp((GATHER + 0.25 - t) / 0.4, 0, 1);
        if (p.y > sh * 0.86 || p.x > sw * 0.86 || k === 1) a = 0;                 // Brikama's name would sit on Banjul's: its strike speaks alone
        a = +a.toFixed(2); if (a !== n.o) { n.el.style.opacity = a; n.o = a; }
        if (a > 0) n.el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
      }
    }

    /* ---- one frame: the film, the orb over it, the names, the words ---- */
    function mkOrb(t0) {
      if (orb || !W.QOrb || !W.QOrb.overlay || !cv) return;
      orb = W.QOrb.overlay(cv, { calm: QC.reduced ? true : undefined, host: sec, t0: t0, onLive: function () { sec.classList.add('hero-on'); } });
      if (!orb) { sec.classList.add('hero-nogl'); return; }
      orb.rings(REST ? 1 : 0);
    }
    function frame(now) {
      raf = 0;
      var t = df ? df.T(now) : (now - T0) / 1000 + (REST ? 9 : 0);
      if (!orb && (REST || t >= GATHER)) mkOrb(REST ? undefined : T0 + GATHER * 1000);
      if (!wordsOn && t >= WORDS) { wordsOn = true; sec.classList.add('hfr-on'); W.setTimeout(function () { sec.classList.add('hero-cue'); }, 1400); }
      if (orb && vis) {
        orb.rings(REST ? 1 : clamp((t - GATHER - 0.6) / 1.4, 0, 1));
        orb.set(home[0], home[1], home[2], 0, 0, 1); orb.draw(now);
        W.__heroGeo = { cx: home[0], cy: home[1], R: home[2], f: t, home: 1 };
      }
      if (df && dvis) { df.orb(home[0], home[1], home[2]); df.draw(now); if (!REST && t < GATHER + 1) placeNames(t); }
      if (vis || dvis) raf = W.requestAnimationFrame(frame);
    }
    function loop() { if (!raf && (vis || dvis)) raf = W.requestAnimationFrame(frame); }

    function go() {
      if (df || !W.QDotFilm) return;
      df = W.QDotFilm.mount(dcv, { t0: T0, rest: REST });
      if (!df) { dcv.style.display = 'none'; sec.classList.remove('hfr'); sec.classList.add('hfr-rest'); REST = true; }
      else { d.documentElement.classList.add('df-snake'); if (!REST) mkNames(); }
      layout(); loop();
    }
    layout();
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(stage); } catch (e) { W.addEventListener('resize', layout); } } else W.addEventListener('resize', layout);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    W.addEventListener('load', layout);
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; loop(); }).observe(sec);
    if (dcv) new IntersectionObserver(function (es) { dvis = es[0].isIntersecting; loop(); }).observe(dcv);
    function pour() {                                                         // the first swipe: the snake pours into the plan cards
      if (!df || W.__dfPoured) return; W.__dfPoured = 1; df.snake();
      var t = df.T(), wait = M.max(0, 4.4 - t) * 1000;
      W.setTimeout(function () { QC.sfx('hero-dive'); }, wait); W.setTimeout(function () { QC.sfx('hero-land'); }, wait + 2100);
    }
    W.addEventListener('scroll', function () { if (W.scrollY > 6) pour(); }, { passive: true });
    W.addEventListener('touchmove', pour, { passive: true }); W.addEventListener('wheel', pour, { passive: true });

    if (W.QDotFilm) go(); else (W.__qdfQ = W.__qdfQ || []).push(go);
    if (!W.QOrb) (W.__qorbQ = W.__qorbQ || []).push(loop);
    W.__hero = function () { return { t: df ? df.T() : null, df: df ? df.state() : null, orb: orb ? orb.state() : null, geo: W.__heroGeo, home: home }; };
  }
  /* ================= 1212h THE MADE FILM (his words 12-12: «something no one can replicate easy ... it worth 5k usd») =================
     ONE clock = the film's frames (requestVideoFrameCallback mediaTime; story seconds st):
       0.00  the logo orb on its mast over the dark country (Cycles, real light); the live 1211b orb sits on it, one bead white-hot
       0.96  the bead leaves the orb and falls in an arc across the country (the live lamp rides the rendered beam's head)
       1.54  it strikes Banjul: white-hot sparks + a ring of lamps; the film dissolves into the loved 1212f strike (peak flash)
       2.46 / 3.25 / 4.04  Brikama, Westfield, Senegambia: each name rides its strike, each strike throws live sparks into the land
       4.3-6.0  the camera rides the last beam back to the orb; 5.71 the broadcast floods the land, the live orb ignites on the film's
             orb and the lit land's lamps rise into it; 6.0 «We innovate. Others follow.»
       7.00  the rest loop (4 s, seamless): the camera held, the scene alive; the orb turns and breathes, rings of lamps, the tail -> SCROLL
     The rest of the page never waits: the button is there from 0.9 s. */
  function filmBoot(sec) {
    var stage = sec.querySelector('.hero-stage'), safe = sec.querySelector('.pin-safe'), words = sec.querySelector('.hero-words');
    var vid = sec.querySelector('.hseq-vid'), lv = sec.querySelector('.hseq-loop'), poster = sec.querySelector('.hseq-poster');
    var cv = sec.querySelector('.hero-cv'), dcv = sec.querySelector('.df-cv'), cue = sec.querySelector('.hero-scroll');
    var me = d.querySelector('script[src*="20-hero.js"]');
    var mqD = W.matchMedia('(min-width:760px) and (min-aspect-ratio:4/5)'), mqW = W.matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)');
    var desk = /-d\.mp4/.test(vid.currentSrc || '') || mqD.matches;
    var OPEN = 50 / 30, OLDN = 145, OLDEND = OPEN + OLDN / 30, END = (50 + 145 + 15) / 30, LOOP0 = 15 / 30;
    var LAUNCH = (23 / 0.8) / 30, HITO = (37 / 0.8) / 30, GATH = OPEN + 97 / 24, WORDS = OPEN + 104 / 24, IGN = 97;
    var struck = false, J = null, boot0 = performance.now(), tvM = 0, tvAt = 0, ended = false, tEnd = 0, st = 0, swapped = false;
    var sw = 1, sh = 1, home = [0, 0, 60], df = null, orb = null, raf = 0, vis = true, dvis = true, wordsOn = false, names = [], nmax = 1e9;
    function fit(x, y) {                                // the film's frame -> stage css px (cover: phone top-anchored, desk centred)
      var el = poster, ew = (el && el.clientWidth) || sw, eh = (el && el.clientHeight) || sh;
      var bw = J.w, bh = J.h, s = M.max(ew / bw, eh / bh), ox = (ew - bw * s) / 2, oy = (eh - bh * s) * (desk ? 0.5 : 0);
      return [ox + x * bw * s, oy + y * bh * s, bh * s];
    }
    function at(arr, q) {                               // a json track at a fractional index (null where the point is behind the camera)
      if (!arr || !arr.length) return null; var n = arr.length, i = M.max(0, M.min(n - 1, M.floor(q))), j = M.min(n - 1, i + 1), u = clamp(q - i, 0, 1), a = arr[i], b = arr[j] || a;
      if (a == null) return null; if (typeof a === 'number') return a + ((b == null ? a : b) - a) * u;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    }
    function oldF(tv) { return J && J.t && J.t.oi ? at(J.t.oi, (tv - OPEN) * 30) * 0.8 : (tv - OPEN) * 24; }   // r2: the old film's frame through the cut
    function orbAt(tv) {                                // the film's orb on screen at film second tv: [x, y, R]
      var p, r;
      if (tv < OPEN) { p = at(J.open.orb, tv * 30); r = at(J.open.orbr, tv * 30); }
      else if (tv < OLDEND) { var f = oldF(tv); p = at(J.old.orb, f); r = at(J.old.orbr, f); }
      else { p = J.rest.orb; r = J.rest.orbr; }
      if (!p || r == null) return null; var q = fit(p[0], p[1]); return [q[0], q[1], r * q[2]];
    }
    function layout() {
      sw = stage.clientWidth || 1; sh = stage.clientHeight || 1;
      nmax = words ? words.offsetTop + (safe ? safe.offsetTop : 0) - 28 : sh;
      if (J) { var r = orbAt(99); if (r) home = r; }
      if (!df) return;
      var heroH = sec.offsetHeight, bx = d.getElementById('bundles'), tt = rel(bx && bx.querySelector('.bx-title')), c = rel(cue);
      var cards = bx ? [].slice.call(bx.querySelectorAll('.bx-card')).slice(0, 3) : [], gauges = cards.map(function (k) { var g = rel(k.querySelector('.bx-gauge')) || rel(k); return { y: g.y + g.h / 2, x: g.x, el: k }; });
      var cx = home[0], cy = home[1], R = home[2], pts, last = gauges.length ? gauges[gauges.length - 1].y + 70 : heroH + 400;
      if (mqW.matches) {
        pts = [[cx + R * 0.3, cy + R * 1.2], [cx + R * 0.4, heroH * 0.86], [cx, heroH + 40], tt ? [tt.x + tt.w + 60, tt.y + tt.h * 0.6] : [cx, heroH + 160]];
        last = (tt ? tt.y + tt.h : heroH + 200) + 120;
      } else {                                          // phone: from the orb down the right edge past SCROLL, round the title, down the cards' edge
        var cy2 = c ? c.y + c.h / 2 : heroH - 90;
        pts = [[cx + R * 0.7, cy + R * 0.9], [sw - 22, cy + R * 2.2], [sw - 19, cy2 - 40], [sw - 19, cy2 + 30], [sw - 34, heroH + 22]];
        if (tt) pts.push([sw * 0.6, tt.y - 40], [70, tt.y - 42], [14, tt.y - 28], [7, tt.y + 8], [7, tt.y + tt.h + 40]);
        gauges.forEach(function (g) { pts.push([7, g.y - 6]); });
        pts.push([7, last - 20]);
      }
      dcv.style.height = M.round(last) + 'px';
      var idle = 0; for (var q = 1; q < M.min(pts.length, 4); q++) idle += M.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]);
      df.layout({ idle: idle, heroW: sw, heroH: heroH, frameH: sh, orb: home, pts: pts, gauges: mqW.matches ? gauges.map(function (g) { return { y: last - 1, el: g.el }; }) : gauges, height: M.round(last) });
    }
    function rel(el) { if (!el) return null; var r = el.getBoundingClientRect(), s0 = sec.getBoundingClientRect(); return { x: r.left - s0.left, y: r.top - s0.top, w: r.width, h: r.height }; }

    /* the struck places' names ride their strikes (1212f, crisp HTML type) */
    function mkNames() {
      if (names.length || !J.old.names) return;
      var box = d.createElement('div'); box.className = 'hseq-names'; box.setAttribute('aria-hidden', 'true');
      J.old.names.forEach(function (t) { var el = d.createElement('span'); el.className = 'hseq-nm'; el.innerHTML = '<i></i>' + t.t.charAt(0) + t.t.slice(1).toLowerCase(); box.appendChild(el); names.push({ el: el, t: t, o: -1 }); });
      stage.insertBefore(box, cv);
    }
    function nameAt(t, f) { var q = f - t.f0; if (q < 0 || q > t.x.length - 1) return null; var p = fit(at(t.x, q), at(t.y, q)), k = at(t.k, q); return [p[0], p[1], (k || 0) * p[2]]; }
    function placeNames(f) {
      for (var k = 0; k < names.length; k++) {
        var n = names[k], t = n.t, p = f < 0 ? null : nameAt(t, f), a = 0;
        if (p && p[0] / sw > 0.06 && p[0] / sw < 0.9 && p[1] / sh > 0.12 && p[1] < nmax) a = clamp((f - t.s + 2) / 3, 0, 1) * clamp((M.max(0, t.s) + 24 - f) / 5, 0, 1);
        a = +a.toFixed(2); if (a !== n.o) { n.el.style.opacity = a; n.o = a; }
        if (a > 0) n.el.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)';
      }
    }
    /* the live lamps' targets this frame: the bead, four strikes, the gather */
    var BUR = [null, null, null, null];
    function lamps(tv) {
      var oi = tv * 30, bd = [0, 0, 0, 7];
      if (tv < HITO + 0.02) { var hp = at(J.open.head, oi); if (hp) { var q = fit(hp[0], hp[1]); bd = [q[0], q[1], clamp((performance.now() - boot0) / 250, 0, 1), tv < LAUNCH ? 7.5 : 7.5 - 2.5 * clamp((tv - LAUNCH) / (HITO - LAUNCH), 0, 1)]; } }
      if (tv < OPEN) { var bj = at(J.open.banjul, oi), qb = bj && fit(bj[0], bj[1]); BUR[0] = qb ? [qb[0], qb[1], tv - HITO, 0.42] : null; BUR[1] = BUR[2] = BUR[3] = null; }
      else {
        var f = oldF(tv), nm = J.old.names;
        for (var k = 0; k < 4; k++) {
          var t = nm[k], p = t && nameAt(t, f), age = k === 0 ? tv - OPEN + 0.04 : (f - t.s) / 24;
          BUR[k] = p && age >= 0 ? [p[0], p[1], age, clamp(p[2] / 95, 0.35, 1.35)] : null;
        }
      }
      df.film({ b: BUR, bd: bd, g: [GATH, 1.15] });
    }

    /* one frame: the clock, the orb on the film's orb, the lamps, the names, the words */
    function mkOrb() {
      if (orb || !W.QOrb || !W.QOrb.overlay || !cv) return;
      orb = W.QOrb.overlay(cv, { calm: QC.reduced ? true : undefined, host: sec, t0: performance.now() - 1700, onLive: function () { sec.classList.add('hero-on'); } });
      if (!orb) { sec.classList.add('hero-nogl'); return; }
      cv.style.transition = 'none'; orb.rings(0);
    }
    function clock(now) {
      if (ended) return END + LOOP0 * 0 + (now - tEnd) / 1000;
      if (!tvAt) return 0;
      return tvM + (vid.paused ? 0 : M.min((now - tvAt) / 1000, 0.05));
    }
    function frame(now) {
      raf = 0;
      var tv = clock(now); st = tv;
      if (J && orb && vis) {
        var g = orbAt(M.min(tv, END)), a = 0;
        if (tv < OPEN) a = clamp((now - boot0) / 350, 0, 1) * (1 - clamp((tv - 1.42) / 0.16, 0, 1));
        else if (tv < OLDEND) a = clamp((oldF(tv) - IGN + 1) / 9, 0, 1);
        else a = 1;
        if (!g || g[2] < 3) a = 0;
        cv.style.opacity = a.toFixed(3);
        if (g) { orb.set(g[0], g[1], g[2], 0, 0, 0); orb.rings(clamp((tv - GATH - 0.6) / 1.4, 0, 1)); if (a > 0) orb.draw(now); W.__heroGeo = { cx: g[0], cy: g[1], R: g[2], f: tv, home: ended ? 1 : 0 }; }
      }
      if (J && df && dvis) {
        var hb = orbAt(M.min(tv, END)); if (hb && tv >= OPEN) df.orb(hb[0], hb[1], hb[2]); else df.orb(home[0], home[1], home[2]);
        lamps(tv); df.draw(now, tv);
        if (tv >= OPEN && tv < OLDEND + 0.5) placeNames(oldF(tv)); else if (names.length && names[0].o !== 0) placeNames(-1);
      }
      if (!struck && tv >= HITO) { struck = true; sec.classList.add('hero-struck'); }
      if (!wordsOn && tv >= WORDS) { wordsOn = true; sec.classList.add('hfr-on'); W.setTimeout(function () { sec.classList.add('hero-cue'); }, 1400); }
      if (!swapped && tv > 3) warmLoop();
      if (vis || dvis) raf = W.requestAnimationFrame(frame);
    }
    function loop() { if (!raf && (vis || dvis)) raf = W.requestAnimationFrame(frame); }

    /* the film's frames: rVFC mediaTime (the frame on screen), else currentTime */
    var hasRVFC = 'requestVideoFrameCallback' in vid;
    function onVF(now, meta) { tvM = meta && meta.mediaTime != null ? meta.mediaTime : vid.currentTime; tvAt = performance.now(); if (!ended) vid.requestVideoFrameCallback(onVF); }
    if (hasRVFC) vid.requestVideoFrameCallback(onVF);
    vid.addEventListener('timeupdate', function () { if (!hasRVFC || performance.now() - tvAt > 300) { tvM = vid.currentTime; tvAt = performance.now(); } });
    function warmLoop() { if (lv && lv.preload !== 'auto') { lv.preload = 'auto'; try { lv.load(); } catch (e) { /* */ } } }
    vid.addEventListener('playing', function () { vid.classList.add('on'); if (!tvAt) tvAt = performance.now(); if (ended && !swapped && vid.currentTime < END - 0.1) ended = false; loop(); });   // a late start after the 3 s fallback: the film's clock again
    vid.addEventListener('timeupdate', function () { var c = vid.currentTime; if (c > 3) warmLoop(); if (!wordsOn && c >= WORDS) { wordsOn = true; sec.classList.add('hfr-on'); W.setTimeout(function () { sec.classList.add('hero-cue'); }, 1400); } });   // throttled rAF never holds the words or the loop
    function toLoop() {                                 // the film's last frame = the loop's frame 15: the loop takes over, seamless
      if (ended) return; ended = true; tEnd = performance.now() - M.max(0, (vid.currentTime || END) - END) * 1000;
      if (!lv) return; warmLoop();
      var go = function () { var pr = lv.play(); if (pr && pr.then) pr.then(function () { var sw_ = function () { if (swapped) return; swapped = true; vid.style.visibility = 'hidden'; vid.pause(); };
        if ('requestVideoFrameCallback' in lv) lv.requestVideoFrameCallback(sw_); else W.setTimeout(sw_, 60); }).catch(function () {}); };
      if (lv.readyState >= 2) go(); else lv.addEventListener('loadeddata', go, { once: true });
    }
    if (lv) lv.addEventListener('loadedmetadata', function () { try { lv.currentTime = LOOP0; } catch (e) { /* */ } }, { once: true });
    vid.addEventListener('ended', toLoop);
    vid.addEventListener('timeupdate', function () { if (vid.currentTime >= END - 0.04) toLoop(); });
    function kick() { var pr = vid.play && vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (!(vid.readyState >= 2 && !vid.paused)) kick(); else vid.classList.add('on');
    W.setTimeout(function () { if (!tvAt && vid.paused && vid.currentTime === 0) { ended = true; tEnd = performance.now() - 1000 * (END - 0.4); sec.classList.add('hfr-on'); loop(); } }, 3000);   // autoplay refused (Low Power Mode): the alive rest on the first frame

    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; loop();
      var v = swapped ? lv : vid; if (!v) return; if (!vis && !v.paused) v.pause(); else if (vis && v.paused && (swapped || (!ended && vid.currentTime > 0))) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }).observe(sec);
    if (dcv) new IntersectionObserver(function (es) { dvis = es[0].isIntersecting; loop(); }).observe(dcv);
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(stage); } catch (e) { W.addEventListener('resize', layout); } } else W.addEventListener('resize', layout);
    W.addEventListener('load', layout); if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    function pour() { if (!df || W.__dfPoured) return; W.__dfPoured = 1; df.snake(); var wait = M.max(0, END - st) * 1000; W.setTimeout(function () { QC.sfx('hero-dive'); }, wait); W.setTimeout(function () { QC.sfx('hero-land'); }, wait + 2100); }
    W.addEventListener('scroll', function () { if (W.scrollY > 6) pour(); }, { passive: true });
    W.addEventListener('touchmove', pour, { passive: true }); W.addEventListener('wheel', pour, { passive: true });

    function start() {
      if (!J) return;
      if (!df && W.QDotFilm) { df = W.QDotFilm.mount(dcv, { film: true, tail: END - 0.3 }); if (df) d.documentElement.classList.add('df-snake'); else dcv.style.display = 'none'; }
      if (!orb && W.QOrb) mkOrb();
      mkNames(); layout(); loop();
    }
    fetch(new URL('../img/20-hero/v1212h/film-' + (desk ? 'd' : 'p') + '.json?v=' + ((d.querySelector('meta[name="build"]') || {}).content || ''), me ? me.src : d.baseURI + 'assets/').href)
      .then(function (r) { return r.json(); }).then(function (j) { J = j; if (j.t) {   // the film's own timeline (a desk film without its opening yet: open 0)
        OPEN = j.t.open; END = j.t.end; if (j.t.oi) OLDN = j.t.oi.length; OLDEND = OPEN + OLDN / 30; GATH = j.t.gath || OPEN + 97 / 24; WORDS = j.t.words || OPEN + 104 / 24; if (!j.t.loop) lv = null; }
        start(); }).catch(function () {});
    if (!W.QDotFilm) (W.__qdfQ = W.__qdfQ || []).push(start);
    if (!W.QOrb) (W.__qorbQ = W.__qorbQ || []).push(start);
    layout();
    W.__hero = function () { return { tv: st, ended: ended, swapped: swapped, df: df ? df.state() : null, orb: orb ? orb.state() : null, geo: W.__heroGeo, home: home }; };
  }
  if (QC.ready) QC.ready(boot); else boot();
})(window);

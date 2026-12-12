/* 20-hero.js - 1212g: THE HERO = THE DOT FILM (22-dotfilm.js), the loved orb, the snake. Before (1212f): the loved strike film, then the loved orb (his words 12-12: «the full animation one when it strike and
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

    if (STILL) {                                                              // one frame: all the country lit
      if (W.QDotFilm) { df = W.QDotFilm.mount(dcv, { t0: performance.now() - 3900 }); if (df) { layout(); df.orb(home[0], home[1], home[2]); df.draw(); } }
      return;
    }
    if (W.QDotFilm) go(); else (W.__qdfQ = W.__qdfQ || []).push(go);
    if (!W.QOrb) (W.__qorbQ = W.__qorbQ || []).push(loop);
    W.__hero = function () { return { t: df ? df.T() : null, df: df ? df.state() : null, orb: orb ? orb.state() : null, geo: W.__heroGeo, home: home }; };
  }  if (QC.ready) QC.ready(boot); else boot();
})(window);

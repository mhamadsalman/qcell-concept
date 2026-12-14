/* 20-hero.js - 1213p: THE HERO = ONE RENDERED FILM (his words 12-13: «its not about the concept: its about the production of it ...
   why we cant have intros like the demos in our volte studio websites»). One Cycles render, one camera (_look/roads/a-strike/_src/
   scene13p.py): the logo orb close in studio light, its lamps lighting dot by dot -> the camera pulls back past the mast as the beams
   leave and strike the towns -> the lit country -> the rest on the orb with the words. Nothing is drawn over the film but the crisp HTML
   words and the struck towns' names (they ride the film's own json track). The rest loop (rendered, seamless) keeps the screen alive.
   ?rest=1 / reduced motion / save-data = the loved 1211b orb rest (live QOrb from 21-orb.js). ?still=1 = the 1212f strike frame (loved check).
   History: 1212h (opening + 1212f strike + live orb + Dot Light film + the snake) is in site\_cut\1213p\. */
(function (W) {
  'use strict';
  var d = document, M = Math, QC = W.QC;
  if (!QC) return;
  var clamp = QC.clamp || function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ================= sound: three small warm moments (sound.js plays them on the hero's clock) ================= */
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
    W.QSound.define('hero-land', function (k, t) {                // two small glass notes
      k.bell(t, 1174.7, 0.16, 1.6, -0.12); k.bell(t + 0.11, 1760, 0.12, 2.0, 0.12);
    });
  }

  function boot() {
    var sec = d.getElementById('top'); if (!sec || !sec.classList.contains('hfm')) return;
    if (sec.classList.contains('hfr-still')) return;                          // ?still=1: the 1212f strike film's first frame only (the loved check)
    if (sec.querySelector('.hseq-vid')) return filmBoot(sec);
    restBoot(sec);
  }

  /* ================= THE REST (reduced motion / save-data / ?rest=1): the loved 1211b orb, alive, the words at once ================= */
  function restBoot(sec) {
    var stage = sec.querySelector('.hero-stage'), safe = sec.querySelector('.pin-safe'), words = sec.querySelector('.hero-words');
    var cv = sec.querySelector('.hero-cv'), fb = sec.querySelector('.hero-fb');
    var mqW = W.matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)');
    var orb = null, raf = 0, vis = true, sw = 1, sh = 1, home = [0, 0, 100];
    sec.classList.add('hfr-on');
    function layout() {
      sw = stage.clientWidth || 1; sh = stage.clientHeight || 1; var safeH = safe ? safe.clientHeight || sh : sh;
      if (mqW.matches) home = [sw * 0.735, safeH * 0.52, M.min(0.38 * safeH, 0.24 * sw)];
      else { var top = words ? words.offsetTop : safeH * 0.6, hd = 54, av = M.max(140, top - hd + 26), R = M.min(0.47 * sw, 0.6 * av); home = [sw / 2, hd + M.max(R, av * 0.5) - 4, R]; }
      if (fb) { var s = home[2] * 2.3; fb.style.width = fb.style.height = s + 'px'; fb.style.left = (home[0] - s / 2) + 'px'; fb.style.top = (home[1] - s / 2) + 'px'; }
    }
    function frame(now) {
      raf = 0;
      if (!orb && W.QOrb && W.QOrb.overlay && cv) {
        orb = W.QOrb.overlay(cv, { calm: QC.reduced ? true : undefined, host: sec, onLive: function () { sec.classList.add('hero-on'); } });
        if (!orb) { sec.classList.add('hero-nogl'); return; }
        orb.rings(1);
      }
      if (orb && vis) { orb.set(home[0], home[1], home[2], 0, 0, 1); orb.draw(now); W.__heroGeo = { cx: home[0], cy: home[1], R: home[2], f: 9, home: 1 }; }
      if (vis) raf = W.requestAnimationFrame(frame);
    }
    function loop() { if (!raf && vis) raf = W.requestAnimationFrame(frame); }
    layout();
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(stage); } catch (e) { W.addEventListener('resize', layout); } } else W.addEventListener('resize', layout);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    W.addEventListener('load', layout);
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; loop(); }).observe(sec);
    if (W.QOrb) loop(); else (W.__qorbQ = W.__qorbQ || []).push(loop);
    W.__hero = function () { return { rest: 1, orb: orb ? orb.state() : null, geo: W.__heroGeo, home: home }; };
  }

  /* ================= THE FILM (1213p): one clock = the film's frames (requestVideoFrameCallback mediaTime) =================
       0.0  the logo orb close, studio light; its lamps light dot by dot      1.5  the bead leaves the orb, the camera pulls back past the mast
       2.1  Banjul is struck (the first-second line leaves)                   2.9-4.6  Brikama, Westfield, Senegambia: names ride their strikes
       6.3  the broadcast: the lit country; the words                         7.1  the rest on the orb -> the rendered rest loop (seamless)
     The button is there from 0.9 s (CSS): the page never waits. */
  function filmBoot(sec) {
    var stage = sec.querySelector('.hero-stage'), safe = sec.querySelector('.pin-safe'), words = sec.querySelector('.hero-words');
    var vid = sec.querySelector('.hseq-vid'), lv = sec.querySelector('.hseq-loop'), poster = sec.querySelector('.hseq-poster');
    var me = d.querySelector('script[src*="20-hero.js"]');
    var mqD = W.matchMedia('(min-width:760px) and (min-aspect-ratio:4/5)');
    var desk = /-d\.mp4/.test(vid.currentSrc || '') || mqD.matches;
    var J = null, END = 7.6, WORDS = 6.4, HIT = 2.1, LOOP0 = 0.5;
    var struck = false, wordsOn = false, ended = false, swapped = false, tvM = 0, tvAt = 0, tEnd = 0, st = 0;
    var sw = 1, sh = 1, raf = 0, vis = true, names = [], nmax = 1e9;
    function fit(x, y) {                                // the film's frame -> stage css px (cover: phone top-anchored, desk centred)
      var el = poster, ew = (el && el.clientWidth) || sw, eh = (el && el.clientHeight) || sh;
      var bw = J.w, bh = J.h, s = M.max(ew / bw, eh / bh), ox = (ew - bw * s) / 2, oy = (eh - bh * s) * (desk ? 0.5 : 0);
      return [ox + x * bw * s, oy + y * bh * s, bh * s];
    }
    function at(arr, q) {                               // a json track at a fractional index
      if (!arr || !arr.length) return null; var n = arr.length, i = M.max(0, M.min(n - 1, M.floor(q))), j = M.min(n - 1, i + 1), u = clamp(q - i, 0, 1), a = arr[i], b = arr[j] == null ? a : arr[j];
      if (a == null) return null; if (typeof a === 'number') return a + (b - a) * u;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    }
    function layout() {
      sw = stage.clientWidth || 1; sh = stage.clientHeight || 1;
      nmax = words ? words.offsetTop + (safe ? safe.offsetTop : 0) - 28 : sh;
    }
    /* the struck places' names ride their strikes (crisp HTML type) */
    function mkNames() {
      if (names.length || !J.names) return;
      var box = d.createElement('div'); box.className = 'hseq-names'; box.setAttribute('aria-hidden', 'true');
      J.names.forEach(function (t) { var el = d.createElement('span'); el.className = 'hseq-nm'; el.innerHTML = '<i></i>' + t.t.charAt(0) + t.t.slice(1).toLowerCase(); box.appendChild(el); names.push({ el: el, t: t, o: -1 }); });
      stage.insertBefore(box, stage.querySelector('.hero-fade'));
    }
    function placeNames(oi) {
      for (var k = 0; k < names.length; k++) {
        var n = names[k], t = n.t, q = oi - t.o0, a = 0, p = null;
        if (q >= 0 && q <= t.x.length - 1) { var xy = fit(at(t.x, q), at(t.y, q)); p = xy; }
        if (p && p[0] / sw > 0.06 && p[0] / sw < 0.86 && p[1] / sh > 0.12 && p[1] < nmax) a = clamp(q / 4, 0, 1) * clamp((t.x.length - 1 - q) / 8, 0, 1);
        a = +a.toFixed(2); if (a !== n.o) { n.el.style.opacity = a; n.o = a; }
        if (a > 0) n.el.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)';
      }
    }
    function clock(now) {
      if (ended) return END + (now - tEnd) / 1000;
      if (!tvAt) return 0;
      return tvM + (vid.paused ? 0 : M.min((now - tvAt) / 1000, 0.05));
    }
    function wordsNow() { if (wordsOn) return; wordsOn = true; sec.classList.add('hfr-on'); W.setTimeout(function () { sec.classList.add('hero-cue'); }, 1400); }
    function frame(now) {
      raf = 0;
      var tv = clock(now); st = tv;
      if (J && vis) {
        if (names.length) placeNames(ended ? -1 : tv * 30);
        var o = at(J.orb, M.min(tv, END) * 30), r = at(J.orbr, M.min(tv, END) * 30);
        if (o && r != null) { var g = fit(o[0], o[1]); W.__heroGeo = { cx: g[0], cy: g[1], R: r * g[2], f: tv, home: ended ? 1 : 0 }; }
      }
      if (!struck && tv >= HIT) { struck = true; sec.classList.add('hero-struck'); }
      if (tv >= WORDS) wordsNow();
      if (!swapped && tv > 3) warmLoop();
      if (vis && !swapped) raf = W.requestAnimationFrame(frame);
    }
    function loop() { if (!raf && vis && !swapped) raf = W.requestAnimationFrame(frame); }

    var hasRVFC = 'requestVideoFrameCallback' in vid;
    function onVF(now, meta) { tvM = meta && meta.mediaTime != null ? meta.mediaTime : vid.currentTime; tvAt = performance.now(); if (!ended) vid.requestVideoFrameCallback(onVF); }
    if (hasRVFC) vid.requestVideoFrameCallback(onVF);
    function warmLoop() { if (lv && lv.preload !== 'auto') { lv.preload = 'auto'; try { lv.load(); } catch (e) { /* */ } } }
    vid.addEventListener('playing', function () { vid.classList.add('on'); if (!tvAt) tvAt = performance.now(); if (ended && !swapped && vid.currentTime < END - 0.1) ended = false; loop(); });   // a late start after the 3 s fallback: the film's clock again
    vid.addEventListener('timeupdate', function () {   // a throttled rAF never holds the words, the strike line or the loop
      var c = vid.currentTime; if (!hasRVFC || performance.now() - tvAt > 300) { tvM = c; tvAt = performance.now(); }
      if (c > 3) warmLoop(); if (c >= WORDS) wordsNow(); if (!struck && c >= HIT) { struck = true; sec.classList.add('hero-struck'); }
      if (c >= END - 0.04) toLoop();
    });
    function toLoop() {                                 // the film's last frame = the loop's frame LOOP0 - 1: the loop takes over, seamless
      if (ended) return; ended = true; tEnd = performance.now() - M.max(0, (vid.currentTime || END) - END) * 1000; wordsNow();
      if (names.length) placeNames(-1);
      if (!lv) return; warmLoop(); goLoop();
    }
    function goLoop() {                                 // also re-tried when the tab or the hero comes back (a refused play never leaves a frozen frame)
      if (!lv || swapped) return;
      var go = function () { var pr = lv.play(); if (pr && pr.then) pr.then(function () { var sw_ = function () { if (swapped) return; swapped = true; vid.style.visibility = 'hidden'; vid.pause(); };
        if ('requestVideoFrameCallback' in lv) lv.requestVideoFrameCallback(sw_); else W.setTimeout(sw_, 60); }).catch(function () {}); };
      if (lv.readyState >= 2) go(); else lv.addEventListener('loadeddata', go, { once: true });
    }
    if (lv) lv.addEventListener('loadedmetadata', function () { try { lv.currentTime = LOOP0; } catch (e) { /* */ } }, { once: true });
    vid.addEventListener('ended', toLoop);
    function kick() { var pr = vid.play && vid.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (!(vid.readyState >= 2 && !vid.paused)) kick(); else vid.classList.add('on');
    W.setTimeout(function () { if (!tvAt && vid.paused && vid.currentTime === 0) { sec.classList.add('hero-struck'); wordsNow(); } }, 3000);   // autoplay refused (Low Power Mode): the poster + the words

    d.addEventListener('visibilitychange', function () { if (!d.hidden && ended && !swapped) goLoop(); });
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; loop(); if (vis && ended && !swapped) goLoop();
      var v = swapped ? lv : vid; if (!v) return; if (!vis && !v.paused) v.pause(); else if (vis && v.paused && (swapped || (!ended && vid.currentTime > 0))) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }).observe(sec);
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(stage); } catch (e) { W.addEventListener('resize', layout); } } else W.addEventListener('resize', layout);
    W.addEventListener('load', layout); if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    fetch(new URL('../img/20-hero/v1213q/film-' + (desk ? 'd' : 'p') + '.json?v=' + ((d.querySelector('meta[name="build"]') || {}).content || ''), me ? me.src : d.baseURI + 'assets/').href)
      .then(function (r) { return r.json(); }).then(function (j) {
        J = j; var t = j.t || {}; END = t.end || END; WORDS = t.words || WORDS; HIT = t.hit || HIT; LOOP0 = t.loop0 != null ? t.loop0 : LOOP0; if (t.loop === false) lv = null;
        mkNames(); layout(); loop(); }).catch(function () {});
    layout(); loop();
    W.__hero = function () { return { tv: st, ended: ended, swapped: swapped, geo: W.__heroGeo }; };
  }
  if (QC.ready) QC.ready(boot); else boot();
})(window);

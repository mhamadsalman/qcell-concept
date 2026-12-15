/* 20-hero.js - 1215c INTRO «THE OCULO REEL, QCELL'S MARK» (job-1215c). The proven Oculo Cycles scene re-bent (v1215c/src/scene_q.py):
   thick white glossy cables with brass tips hang, fan into an arc, bloom into a radial ring, and their glowing tips develop the QCell
   mark (assets/orb.svg) in its heart - all on the orange studio. Played from a WebP frame pack (img/20-hero/v1215c/<phone|desk>/) on
   one canvas. Law 22: no pin, no scroll scrub - a clock plays the whole film 0-149 from load (~4.5 s, no hold, no touch needed) and
   rests on the mark; a tap jumps on. The ground stays orange (no night); the seam below is the page's CSS melt. Off screen it waits;
   a page opened lower down starts on the end. Reduced motion / save-data / ?rest=1 / ?still=1 = the end still (end.webp).
   Memory (iPhone): a small LRU of decoded bitmaps, closed on eviction; one decode in flight on a phone. */
(function (W) {
  'use strict';
  var d = document, M = Math;
  var REST1 = 30, END = 149, NIGHT = 1e9, HOLD = 1500, FPS = 30;   // 1215c: no rest at 30, no night

  function boot() {
    var sec = d.getElementById('top');
    if (!sec || !sec.classList.contains('hx15')) return;
    var cv = sec.querySelector('.hx-cv'), img = sec.querySelector('.hx-poster'), play = sec.querySelector('.hx-play');
    var q = location.search, c = navigator.connection, mm = W.matchMedia;
    var reduce = (mm && mm('(prefers-reduced-motion: reduce)').matches) || /[?&](rest|still)=1/.test(q);
    var save = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
    var desk = mm && mm('(min-width:760px) and (min-aspect-ratio:4/5)').matches;
    var BASE = 'img/20-hero/v1215c/' + (desk ? 'desk/' : 'phone/');

    function night(on) {
      sec.classList.toggle('hx-night', on);
      sec.classList.toggle('t-orange', !on);
      sec.classList.toggle('t-night', on);
    }
    function toEnd() { sec.classList.add('hx-end'); }
    if (play) play.addEventListener('click', function (e) {
      if (sec.classList.contains('hx-end')) {
        e.preventDefault();
        var nx = d.getElementById('bundles') || sec.nextElementSibling;
        if (nx) nx.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      }
    });
    if (reduce || save || !W.fetch || !W.createImageBitmap || !cv.getContext) {
      if ((!reduce && save) || /[?&](rest|still)=1/.test(q)) { var pic = img.parentNode; pic.querySelectorAll('source').forEach(function (s) { if (!/reduce/.test(s.media)) s.remove(); });
        img.src = BASE + 'end.webp'; }   // the end still = the mark
      if (/[?&]still=1/.test(q)) sec.classList.add('hx-still');
      night(false); toEnd();
      return;
    }

    var ctx = cv.getContext('2d', { alpha: false });
    var CAP = desk ? 24 : 12, INF = desk ? 2 : 1, DPR = M.min(W.devicePixelRatio || 1, desk ? 1.5 : 2);
    var meta = null, buf = null, ready = null, cache = new Map(), pend = new Set(), inflight = 0, shown = -1;
    var f = 0, from = 0, to = END, el = 0, dur = END / FPS * 1000 * 0.9, mode = 'load', holdAt = 0, vis = true, raf = 0, lastT = 0;

    var FILES = location.protocol === 'file:';          // opened from disk (shot.py, a host without .bin): one WebP per frame in f/
    if (FILES) { meta = { count: END + 1, w: 0, h: 0 }; ready = new Uint8Array(END + 1).fill(1); fit(); }
    else fetch(BASE + 'meta.json').then(function (r) { return r.json(); }).then(function (m) {
      meta = m; buf = new Uint8Array(M.max.apply(M, m.frames.map(function (x) { return x[0] + x[1]; })));
      ready = new Uint8Array(m.count);
      var ends = m.frames.map(function (x, i) { return [x[0] + x[1], i]; }).sort(function (a, b) { return a[0] - b[0]; });
      fit();
      return fetch(BASE + 'pack.bin').then(function (r) {
        var rd = r.body.getReader(), got = 0, k = 0;
        function pump() {
          return rd.read().then(function (o) {
            if (o.done) return;
            buf.set(o.value, got); got += o.value.length;
            while (k < ends.length && ends[k][0] <= got) ready[ends[k++][1]] = 1;
            return pump();
          });
        }
        return pump();
      });
    }).catch(function (e) { console.warn('hero pack', e); night(false); });

    function blob(i) { var x = meta.frames[i]; return new Blob([buf.subarray(x[0], x[0] + x[1])], { type: meta.type }); }
    function want(i) {
      if (!meta || i < 0 || i >= meta.count || cache.has(i) || pend.has(i) || !ready[i] || inflight >= INF) return;
      pend.add(i); inflight++;
      var src = FILES ? (function () { var im = new Image(); im.src = BASE + 'f/f' + ('00' + i).slice(-3) + '.webp';
        return im.decode().then(function () { return im; }); })() : createImageBitmap(blob(i));   // file://: the <img> itself (a file bitmap can be refused)
      src.then(function (b) {
        cache.set(i, b); if (!meta.w) { meta.w = b.naturalWidth || b.width; meta.h = b.naturalHeight || b.height; }
        cache.forEach(function (old, j) { if (cache.size > CAP && j !== shown && M.abs(j - f) > 2) { if (old.close) old.close(); cache.delete(j); } });
      }, function () {}).then(function () { inflight--; pend.delete(i); });
    }
    function nearestBelow(i) { for (var k = 0; k < 40; k++) { if (cache.has(i - k)) return i - k; if (k < 3 && cache.has(i + k)) return i + k; } return -1; }
    var cw = 0, ch = 0;
    function fit() {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      if (w === cw && M.abs(h - ch) < ch * 0.15) return;
      cw = w; ch = h; cv.width = M.round(w * DPR); cv.height = M.round(h * DPR);
      ctx.imageSmoothingQuality = 'high'; shown = -1;
    }
    function draw(i) {
      var b = cache.get(i), W2 = cv.width, H2 = cv.height, s = M.max(W2 / meta.w, H2 / meta.h);
      ctx.drawImage(b, (W2 - meta.w * s) / 2, (H2 - meta.h * s) / 2, meta.w * s, meta.h * s);
      cache.delete(i); cache.set(i, b); shown = i;
      if (!cv.classList.contains('on')) cv.classList.add('on');
    }
    function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - M.pow(-2 * u + 2, 3) / 2; }
    function go(a, b, ms, m) { from = a; to = b; dur = ms; el = 0; mode = m; sec.classList.add('hx-run'); }
    function playOn() {
      if (mode === 'rest1') go(M.max(f, REST1), END, (END - REST1) / FPS * 1000 * 1.05, 'film');
      else if ((mode === 'film' || mode === 'load') && f > 4) go(f, END, 700, 'jump');                     // tap = jump on                               // tap = jump on
    }
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) { W.addEventListener(ev, function () { if (mode === 'rest1') playOn(); }, { passive: true }); });
    sec.addEventListener('click', function (e) { if (e.target.closest('a')) return; if (e.target.closest('.hx-play') && sec.classList.contains('hx-end')) return; playOn(); });

    function tick(now) {
      raf = 0;
      var dt = M.min(50, M.max(0, now - (lastT || now))); lastT = now;
      if (!meta || !ready) { raf = requestAnimationFrame(tick); return; }
      fit();
      if (mode === 'load' || mode === 'film' || mode === 'jump') {
        var u = M.min(1, (el + dt) / dur), nf = from + (to - from) * (mode === 'load' ? u : ease(u)), ni = M.round(nf);
        if (!ready[ni] || (!cache.has(ni) && nearestBelow(ni) < ni - 3)) u = el / dur;   // frames not here yet: the clock waits
        else { el += dt; f = nf; }
        if (u >= 1 && M.round(f) >= to) {
          f = to;
          if (to === REST1) { mode = 'rest1'; holdAt = now; sec.classList.remove('hx-run'); }
          else { mode = 'end'; sec.classList.remove('hx-run'); toEnd(); }
        }
      } else if (mode === 'rest1' && now - holdAt > HOLD && vis) playOn();
      var fi = M.round(f);
      for (var k = 0; k < 8; k++) want(fi + k);
      var n = nearestBelow(fi);
      if (n >= 0 && n !== shown) draw(n);
      night(fi >= NIGHT);
      if (mode !== 'end' || shown !== END) { if (vis) raf = requestAnimationFrame(tick); }
    }
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) {
      vis = es[0].isIntersecting;
      if (vis && !raf && !(mode === 'end' && shown === END)) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    }, { threshold: 0.15 }).observe(sec);
    if (sec.getBoundingClientRect().bottom < 0) { f = END; mode = 'jumpend'; go(END, END, 1, 'jump'); }   // opened lower down: the finished thing
    raf = requestAnimationFrame(tick);
    W.__hx = { state: function () { return { mode: mode, f: f, shown: shown, cached: cache.size, el: el }; }, playOn: playOn };
    W.addEventListener('pagehide', function () { cache.forEach(function (b) { if (b.close) b.close(); }); cache.clear(); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);

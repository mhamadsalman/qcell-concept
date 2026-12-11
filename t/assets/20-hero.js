/* 20-hero.js - two jobs since 1209d:
   1. window.QOrb.mount(el, opts)  the small live orb of the header logo and the footer (Canvas 2D, 30 fps, only while on screen) +
      the hero's sound moments (QSound.define) - unchanged from 1206a.
   2. THE HERO (#top), 1211a: the strike-first film as an H.264 video (see boot below). History - 1210e: the film is _look/r5/scene5.py - the burst, the signal diving to The Gambia, the places switching on in
      Dot Light, the fly-over to the whole country (was 1210d: frames open on the burst; the headline is crisp HTML type in the sky above the orb, LIT BY the film:
      --lit = the orb's flash, --sw = a warm sweep across the letters, both read off the frame on screen, so they land on the burst
      at frame 0 and on the second shell at frame 62 whatever the network does): a real Cycles film of QCell's 5G mast over the Kombo at dusk (render-to-scroll; _look/r2s/scene.py):
      5 s play by themselves, then the scroll flies up to the 14 5G places. No reduced motion / save-data = the poster stays.
   The copy lives in parts/20-hero.html. */
(function (W) {
  'use strict';
  var d = document, M = Math, QC = W.QC;
  if (!QC) return;
  var TAU = M.PI * 2, clamp = QC.clamp, map = QC.map;
  function smooth(t) { return t * t * (3 - 2 * t); }
  function rng(s) { var a = s >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = M.imul(a ^ a >>> 15, 1 | a); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* the logo's grid: latitude rings, the same angle between rings and between dots on a ring (the logo: 15 degrees, 11 rings x 24).
     thin 1: towards each pole the rings carry a half, then a quarter of the dots, so the poles never clot (2: only the last ring, a half).
     Returns [lat, lon, lat, lon ...]. */
  function grid(rings, seg, thin) {
    var out = [], st = M.PI / (rings + 1), h = (rings - 1) / 2;
    for (var k = -h; k <= h; k++) {
      var a = M.abs(k), n = !thin ? seg : thin === 2 ? (a > h - 1 ? seg / 2 : seg) : a > h - 2 ? seg / 4 : a > h - 4 ? seg / 2 : seg;
      for (var j = 0; j < n; j++) out.push(k * st, j * TAU / n);
    }
    out.push(M.PI / 2, 0, -M.PI / 2, 0);
    return out;
  }

  /* ================= QOrb.mount: the small orb (header logo, footer) ================= */
  function mount(el, o) {
    if (!el) return null;
    o = o || {};
    var cv = d.createElement('canvas'), ctx = null;
    try { ctx = cv.getContext('2d'); } catch (e) { /* */ }
    if (!ctx) return null;
    var mini = !!o.mini, want = M.max(40, +o.dots || 400), speed = o.speed == null ? 0.5 : +o.speed, glow = clamp(+o.glow || 0, 0, 1);
    var rings = !!o.rings, inter = !!o.interactive, color = o.color || '#FA8D25';
    var n = mini ? want * 2 : want;                             // mini draws the front half only
    var R = M.max(5, M.round(M.sqrt(n / 2))); if (R % 2 === 0) R -= 1;
    var G = grid(R, 2 * (R + 1), R > 13 ? 1 : 2), N = G.length / 2, step = M.PI / (R + 1);
    var cl = new Float32Array(N), sl = new Float32Array(N), lo = new Float32Array(N);
    for (var i = 0; i < N; i++) { cl[i] = M.cos(G[i * 2]); sl[i] = M.sin(G[i * 2]); lo[i] = G[i * 2 + 1]; }
    var base = 0.45 * M.sin(step);                               // the logo: the centre dot is .117 R on a 15 degree grid
    var tilt = mini ? 0 : 0.2, ct = M.cos(tilt), st = M.sin(tilt);
    cv.className = 'hero-orbcv'; cv.setAttribute('aria-hidden', 'true');
    cv.style.maxWidth = 'none';                                  // base.css caps a canvas at its parent's width; the header's slot is 8 px wider than the logo
    if (glow > 0) cv.style.backgroundImage = 'radial-gradient(circle at 50% 50%,rgba(255,150,40,' + (0.5 * glow).toFixed(3) + ') 0,rgba(242,101,41,' + (0.2 * glow).toFixed(3) + ') 28%,rgba(242,101,41,0) 60%)';
    el.appendChild(cv);
    var w = 0, h = 0, dpr = 1, ang = 0.0, last = 0, px = 0, py = 0, tx = 0, ty = 0, ringT = 0, dead = false;
    function size() {
      var cw = cv.clientWidth || el.clientWidth, ch = cv.clientHeight || el.clientHeight || cw;
      if (!cw) return;
      dpr = M.min(W.devicePixelRatio || 1, QC.touch ? 1.5 : 2);
      if (cw * dpr > 760) dpr = 760 / cw;                        // a big calm orb never needs more than this
      w = M.max(8, M.round(cw * dpr)); h = M.max(8, M.round(ch * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      last = 0;
    }
    function draw(now) {
      if (dead || !w) return;
      if (o.gate && last && !o.gate(now)) return;
      if (last && now - last < 30) return;                       // 30 fps is plenty for a small orb
      var dt = last ? M.min(0.1, (now - last) / 1000) : 0.033; last = now;
      ang += dt * speed * 0.42;
      if (inter) { px += (tx - px) * M.min(1, dt * 4); py += (ty - py) * M.min(1, dt * 4); }
      var a0 = ang + px * 0.8, tl = tilt + py * 0.4; if (inter) { ct = M.cos(tl); st = M.sin(tl); }
      var cx = w / 2, cy = h / 2, Rp = M.min(w, h) * (rings ? 0.34 : 0.455), x, y, z, yy, s, r, i;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      if (!mini) {                                               // the far side first: small, dim, seen through the sphere
        ctx.globalAlpha = 0.26; ctx.beginPath();
        for (i = 0; i < N; i++) {
          x = cl[i] * M.sin(lo[i] + a0); z = cl[i] * M.cos(lo[i] + a0); y = sl[i]; yy = y * ct - z * st; z = y * st + z * ct;
          if (z >= 0) continue;
          r = base * 0.24 * Rp; x = cx + x * Rp; y = cy - yy * Rp;
          ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.beginPath();
      for (i = 0; i < N; i++) {
        x = cl[i] * M.sin(lo[i] + a0); z = cl[i] * M.cos(lo[i] + a0); y = sl[i]; yy = y * ct - z * st; z = y * st + z * ct;
        if (z < 0) continue;
        s = 1 - 0.78 * M.pow(M.sqrt(1 - z * z), 1.12);            // the logo: big where the sphere faces you, tiny at the rim
        r = M.max(0.35 * dpr, base * s * Rp); x = cx + x * Rp; y = cy - yy * Rp;
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
      if (rings) {
        ringT += dt; ctx.lineWidth = M.max(1, dpr); ctx.strokeStyle = color;
        for (i = 0; i < 2; i++) {
          var k = ((ringT + i * 2.6) % 5.2) / 5.2;
          ctx.globalAlpha = 0.5 * (1 - k) * M.min(1, k * 8); ctx.beginPath(); ctx.arc(cx, cy, Rp * (1.04 + k * 0.4), 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    size();
    var ro = null, mm = null;
    if (W.ResizeObserver) { try { ro = new ResizeObserver(size); ro.observe(el); } catch (e) { ro = null; } }
    if (inter && !QC.touch) { mm = function (e) { tx = e.clientX / (W.innerWidth || 1) - 0.5; ty = e.clientY / (W.innerHeight || 1) - 0.5; }; W.addEventListener('mousemove', mm, { passive: true }); }
    var lp = QC.loop(el, draw);
    if (QC.reduced || QC.still) { last = 0; draw(performance.now()); }
    return {
      canvas: cv,
      destroy: function () {
        dead = true; if (lp && lp.stop) lp.stop(); if (ro) ro.disconnect(); if (mm) W.removeEventListener('mousemove', mm);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
      }
    };
  }
  W.QOrb = { mount: mount };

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

  /* ================= the hero (1211a): the Cycles film AS VIDEO =================
     1210f drew 600 px WebP frames on a canvas, scrubbed by scroll: SD on a 3x phone and a decode per frame (the stutter). Now the film is one
     H.264 MP4 rendered at the phone's real pixels (img/20-hero/v1211a/hero-p.mp4 1080x2340, hero-d.mp4 1920x1080), autoplayed muted
     inline from second 0; it plays once and holds the last frame (the whole country lit). The scroll just moves on.
     The only per-frame work: the struck names' positions + the headline's light, read off the video's own frame (requestVideoFrameCallback),
     and only until the headline has landed (frame ~122) - after that the main thread does nothing for the hero. */
  function boot() {
    var sec = d.getElementById('top'), vid = sec && sec.querySelector('.hseq-vid');
    var stage = sec && sec.querySelector('.hseq-stage'), copy = sec && sec.querySelector('.hseq-copy');
    if (!vid || !stage) return;                       // reduced motion / save-data: the inline script removed the video, the poster stays
    var desk = W.matchMedia('(min-width:760px) and (min-aspect-ratio:4/5)').matches;
    var me = d.querySelector('script[src*="20-hero.js"]');
    var INTRO = 120, FPS = 24, FB = 97, END = INTRO + 2;   // FB = the orb's broadcast: the headline switches on
    var film = null;
    fetch(new URL('../img/20-hero/film-' + (desk ? 'd' : 'p') + '.json', me ? me.src : d.baseURI + 'assets/').href).then(function (r) { return r.json(); }).then(function (j) { film = j; FB = j.fb || FB; mkNames(); }).catch(function () {});
    if (copy) copy.style.opacity = '0';               // the strikes open the film; the headline lands with it
    var names = [], nbox = null;
    W.addEventListener('resize', function () { nbox = null; }, { passive: true });
    function mkNames() {                              // the struck places' names: crisp HTML type pinned to each strike (scene.py --export tracks)
      if (!film || !film.names) return;
      var box = d.createElement('div'); box.className = 'hseq-names'; box.setAttribute('aria-hidden', 'true');
      film.names.forEach(function (t) {
        var el = d.createElement('span'); el.className = 'hseq-nm'; el.innerHTML = '<i></i>' + t.t.charAt(0) + t.t.slice(1).toLowerCase();
        box.appendChild(el); names.push({ el: el, t: t, o: -1 });
      });
      stage.insertBefore(box, copy);
    }
    function placeNames(f) {
      if (!names.length) return;
      if (!nbox) nbox = [stage.clientWidth, stage.clientHeight];
      var W_ = nbox[0], H_ = nbox[1], bw = film.w, bh = film.h, s = M.max(W_ / bw, H_ / bh);
      var ox = (W_ - bw * s) / 2, oy = (H_ - bh * s) * (desk ? 0.5 : 0);
      for (var k = 0; k < names.length; k++) {
        var n = names[k], t = n.t, i = M.round(f) - t.f0, x = t.x[i], y = t.y[i];
        var a = (i >= 0 && i < t.x.length && x > 0.06 && x < 0.9 && y > 0.3 && y < 0.9) ? clamp((f - t.s + 2) / 3, 0, 1) * clamp((M.max(0, t.s) + 24 - f) / 5, 0, 1) : 0;
        a = +a.toFixed(2);
        if (a !== n.o) { n.el.style.opacity = a; n.o = a; }
        if (a > 0) n.el.style.transform = 'translate3d(' + (ox + x * bw * s).toFixed(1) + 'px,' + (oy + y * bh * s).toFixed(1) + 'px,0)';
      }
    }
    var chars = [], cv_ = [];                         // «switched on.» switches on letter by letter at the broadcast
    if (copy) ['.hseq-h', '.hseq-glow'].forEach(function (sel) {
      var el = copy.querySelector(sel), k = 0; if (!el) return;
      if (sel === '.hseq-h') el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').replace(/,(\S)/, ', $1').trim());
      el.querySelectorAll('.hseq-l2>span,.hseq-l3>span').forEach(function (sp) {
        var t = sp.textContent; sp.textContent = '';
        for (var j = 0; j < t.length; j++) { var c = d.createElement('span'); c.className = 'hseq-c'; c.textContent = t[j]; sp.appendChild(c); (chars[k] = chars[k] || []).push(c); k++; }
      });
    });
    function switchOn(f) {
      for (var k = 0; k < chars.length; k++) {
        var v = +(0.78 + 0.22 * smooth(clamp((f - k * 0.9) / 2, 0, 1))).toFixed(2);
        if (v !== cv_[k]) { cv_[k] = v; for (var q = 0; q < chars[k].length; q++) chars[k][q].style.opacity = v; }
      }
    }
    var lastLit = -1, lastSw = -1, lastOc = -1, done = false;
    function apply(f) {                               // f = the film frame on screen
      if (chars.length) switchOn(f - FB + 4);
      placeNames(f < END ? f : -99);
      var L = 0.3, S = smooth(clamp((f - FB) / 18, 0, 1));
      if (film && film.lit) { var fi = M.max(0, M.min(film.lit.length - 1, M.round(f))); L = M.round(M.max(0.3, film.lit[fi]) * 8) / 8; }   // eighths: --lit restyles the stage only in steps
      if (f >= END) L = 0.6;
      if (L !== lastLit) { stage.style.setProperty('--lit', L); lastLit = L; }
      S = +S.toFixed(2); if (S !== lastSw) { stage.style.setProperty('--sw', S); lastSw = S; }
      if (copy) { var oc = +smooth(clamp((f - 30) / 10, 0, 1)).toFixed(2); if (oc !== lastOc) { lastOc = oc; copy.style.opacity = oc; } }
    }
    function finish() { if (done) return; done = true; apply(INTRO + 40); }   // the headline whole, the names gone: nothing more to do
    var hasRVFC = 'requestVideoFrameCallback' in vid, raf = 0, chain = false;
    function onFrame(now, meta) {
      chain = false; lastCb = performance.now();
      var f = (meta && meta.mediaTime != null ? meta.mediaTime : vid.currentTime) * FPS;
      apply(f);
      if (f >= END) { finish(); return; }
      chain = true; vid.requestVideoFrameCallback(onFrame);
    }
    function follow() { if (done) return; if (hasRVFC) { if (!chain) { chain = true; vid.requestVideoFrameCallback(onFrame); } } else if (!raf) raf = W.requestAnimationFrame(onRaf); }
    function onRaf() {
      raf = 0; var f = vid.currentTime * FPS; apply(f);
      if (f >= END || vid.ended) { finish(); return; }
      if (!vid.paused) raf = W.requestAnimationFrame(onRaf);
    }
    function shown() { vid.classList.add('on'); }
    vid.addEventListener('playing', function () {
      shown(); follow();
    });
    vid.addEventListener('ended', finish);
    var lastCb = 0;                                    // a safety net: if frame callbacks stall (a hidden tab), timeupdate (~4 Hz) keeps the words in step
    vid.addEventListener('timeupdate', function () { if (!done && performance.now() - lastCb > 400) { var f = vid.currentTime * FPS; apply(f); if (f >= END) finish(); } });
    function kick() {                                 // autoplay refused (iOS Low Power Mode): the headline shows at once, a touch starts the film
      var pr = vid.play && vid.play(); if (pr && pr.catch) pr.catch(function () { if (!done && vid.paused && vid.currentTime === 0) finish(); });
    }
    if (vid.readyState >= 2 && !vid.paused) { shown(); follow(); }
    else kick();
    W.setTimeout(function () { if (!done && vid.paused && vid.currentTime === 0) finish(); }, 2500);
    var once = function () { d.removeEventListener('pointerdown', once, true); if (vid.paused && !vid.ended && vid.currentTime === 0) kick(); };
    d.addEventListener('pointerdown', once, true);
    new IntersectionObserver(function (es) {          // off screen the film pauses (no decode cost under the rest of the page)
      if (vid.ended) return;
      if (!es[0].isIntersecting && !vid.paused) vid.pause();
      else if (es[0].isIntersecting && vid.paused && vid.currentTime > 0) kick();
    }).observe(sec);
  }
  if (QC.ready) QC.ready(boot); else boot();
})(window);

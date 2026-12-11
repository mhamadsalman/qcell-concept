/* 20-hero.js - two jobs since 1209d:
   1. window.QOrb.mount(el, opts)  the small live orb of the header logo and the footer (Canvas 2D, 30 fps, only while on screen) +
      the hero's sound moments (QSound.define) - unchanged from 1206a.
   2. THE HERO (#top), 1210e: the film is _look/r5/scene5.py - the burst, the signal diving to The Gambia, the places switching on in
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

  /* ================= the hero (1210b): the Cycles film, played 5 s by itself, then scrubbed by the scroll =================
     Frames are single WebP files (img/20-hero/seq/p = phone 600x1300, /d = desktop 1600x900), loaded intro-first, coarse to fine.
     0..95 = the intro (the orbit round the QCell orb, the light leaving for the 14 places) at 20 fps on load;
     96..191 = the climb over the Kombo, driven by one smoothed scroll value. LRU of decoded bitmaps; DPR <= 1.5; no work off screen. */
  function boot() {
    var sec = d.getElementById('top'), cv = sec && sec.querySelector('.hero-cv'); if (!cv) return;
    var stage = sec.querySelector('.hseq-stage'), foot = sec.querySelector('.hseq-act'), copy = sec.querySelector('.hseq-copy'), mid = sec.querySelector('.hseq-mid'), fade = sec.querySelector('.hseq-fade');
    var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var nc = W.navigator && W.navigator.connection;
    if (reduce || (nc && (nc.saveData || /(^|-)2g$/.test(nc.effectiveType || '')))) return;      // the poster stays
    var ctx = cv.getContext('2d', { alpha: false }); if (!ctx) return;
    if (copy) copy.style.opacity = '0';           // 1210f: the strikes open the film; the headline lands with the broadcast (FB)
    var desk = W.matchMedia('(min-width:760px) and (min-aspect-ratio:4/5)').matches;
    var me = d.querySelector('script[src*="20-hero.js"]');
    var N = 216, INTRO = 120, FPS = 24, FB = 97;  // 1210f: STRIKE-FIRST (_look/roads/a-strike/_src/scene.py) - frame 0 = a white-hot beam on Banjul; FB = the orb's broadcast, the headline lands
    var film = null;                              // the film's own data (scene.py --export): the orb's light per frame + the struck names' screen tracks
    fetch(new URL('../img/20-hero/film-' + (desk ? 'd' : 'p') + '.json', me ? me.src : d.baseURI + 'assets/').href).then(function (r) { return r.json(); }).then(function (j) { film = j; FB = j.fb || FB; mkNames(); }).catch(function () {});
    var base = new URL('../img/20-hero/seq/' + (desk ? 'd' : 'p') + '/', me ? me.src : d.baseURI + 'assets/').href;
    var CAP = desk ? 20 : 12, AHEAD = desk ? 6 : 3, DPR = M.min(W.devicePixelRatio || 1, QC.touch ? 1.15 : 1.5);   // 1210f: the phone film is 600 px wide - a 1.15x canvas keeps it native and halves the fill (phone_jank)
    var imgs = new Array(N), ok = new Uint8Array(N), cache = new Map(), pend = 0, shown = -1;
    var order = [], seen = {};
    function add(i) { if (!seen[i]) { seen[i] = 1; order.push(i); } }
    for (var i0 = 0; i0 < FPS; i0++) add(i0);      // 1210f: the first second whole, first (the strikes start at once)
    [8, 4, 2, 1].forEach(function (st) { for (var i = 0; i < INTRO; i += st) add(i); });
    [16, 8, 4, 2, 1].forEach(function (st) { for (var i = INTRO; i < N; i += st) add(i); add(N - 1); });
    var q = 0, live = 0, LIVE = QC.touch ? 2 : 6, near = true, wantClimb = false;   // 1210e: the climb's frames wait for the intro (or the scroll), nothing loads far off screen (phone_jank)
    function pump() {
      while (live < LIVE && q < order.length && near && (order[q] < INTRO || wantClimb)) {
        (function (i) {
          var im = new Image(); im.decoding = 'async'; live++;
          im.onload = function () { ok[i] = 1; live--; pump(); };
          im.onerror = function () { live--; pump(); };
          im.src = base + 'f' + ('00' + i).slice(-3) + '.webp'; imgs[i] = im;
        })(order[q++]);
      }
    }
    pump();
    function want(i) {
      if (i < 0 || i >= N || cache.has(i) || !ok[i] || pend >= 2) return;
      pend++;
      var im = imgs[i], p = (im.decode ? im.decode() : Promise.resolve()).then(function () { return im; });   // 1210e: decode off the main thread, draw the decoded <img> itself - createImageBitmap cost ~9 ms of main thread per frame on a 4x-slow phone (phone_jank)
      p.then(function (b) {
        cache.set(i, b);
        cache.forEach(function (v, j) { if (cache.size > CAP && j !== shown) { if (v.close) v.close(); cache.delete(j); } });
      }).catch(function () {}).then(function () { pend--; });
    }
    function nearest(f) { for (var k = 0; k < N; k++) { if (cache.has(f - k)) return f - k; if (cache.has(f + k)) return f + k; } return -1; }
    var lw = 0, lh = 0;
    function fit() {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
      if (w === lw && M.abs(h - lh) < lh * 0.15) return;
      lw = w; lh = h; cv.width = M.round(w * DPR); cv.height = M.round(h * DPR); ctx.imageSmoothingQuality = 'high'; shown = -1;
    }
    function draw(i) {
      var b = cache.get(i), bw = b.width, bh = b.height, cw = cv.width, ch = cv.height, s = M.max(cw / bw, ch / bh);
      ctx.drawImage(b, (cw - bw * s) / 2, (ch - bh * s) * (desk ? 0.5 : 0), bw * s, bh * s);   // = object-position 50% 0%: a short phone loses ground, never the sky the words sit in
      cache.delete(i); cache.set(i, b); shown = i;
    }
    function band(p, a, b, c, e) { return p < a || p > e ? 0 : p < b ? (p - a) / (b - a) : p > c ? (e - p) / (e - c) : 1; }
    var lastLit = -1, lastSw = -1, names = [], nbox = null, lastOc = -1;
    W.addEventListener('resize', function () { nbox = null; }, { passive: true });
    /* 1210f: the struck places' names - crisp HTML type pinned to each strike on the film (scene.py --export tracks: x/y = the place on
       the render frame, per frame from f0), in on the hit, out ~1.4 s later */
    function mkNames() {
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
      if (!nbox) nbox = [stage.clientWidth, stage.clientHeight];   // measured once per resize (no layout read per frame: phone_jank)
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
    /* r2: «switched on.» SWITCHES ON letter by letter with the burst, left to right with the sweep (the h1 and its glow copy; the
       sheen copy stays whole so its light runs through the words as one). Off = .78 (1210e r2), on = full white. */
    var chars = [], cv_ = [];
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
        var v = +(0.78 + 0.22 * smooth(clamp((f - k * 0.9) / 2, 0, 1))).toFixed(2);   // 1210e r2: crisp from frame one (judge r1: grey at 0.2 s), the switch-on is a brightening, never a haze
        if (v !== cv_[k]) { cv_[k] = v; for (var q = 0; q < chars[k].length; q++) chars[k][q].style.opacity = v; }
      }
    }
    function lightAt(f) {            // 1210f: the film's own orb light; the sweep crosses the words as the broadcast lands
      if (film && film.lit) { var fi = M.max(0, M.min(film.lit.length - 1, M.round(f))); return [M.round(M.max(0.3, film.lit[fi]) * 8) / 8, smooth(clamp((f - FB) / 18, 0, 1))]; }   // eighths: --lit restyles the stage, so it changes in steps, not every frame (phone_jank)
      return [0.3, smooth(clamp((f - FB) / 18, 0, 1))];
    }
    function lightAtOld(f) {            // the orb's flash on the letters: the burst at 0, the second shell at BEAT2, a calm 0.3 between
      var l = 0.3 + 0.7 * M.exp(-f / 12) + (f >= BEAT2 - 1 ? 0.75 * M.exp(-M.max(0, f - BEAT2) / 10) : 0);
      var w = f < 22 ? smooth(clamp((f - 1) / 17, 0, 1)) : f >= BEAT2 - 1 && f < BEAT2 + 22 ? smooth(clamp((f - BEAT2 + 1) / 18, 0, 1)) : 1;
      return [M.min(1, l), w];
    }
    var t0 = 0, fcur = 0, p = 0, last = 0, raf = 0, started = false, lastMo = '', lastFo = '', lastO1 = -1, lastDraw = 0;
    var geo = null;                                        // 1210e: the section's top and stretch, measured on resize only (no layout read under the finger)
    function measure() { var r = sec.getBoundingClientRect(); geo = { top: r.top + (W.pageYOffset || 0), L: r.height - stage.clientHeight }; lw = 0; }
    W.addEventListener('resize', function () { geo = null; }, { passive: true });
    var sy = W.pageYOffset || 0;
    W.addEventListener('scroll', function () { sy = W.pageYOffset; }, { passive: true });
    function target() { if (!geo) measure(); return geo.L > 0 ? clamp((sy - geo.top) / geo.L, 0, 1) : 0; }
    function tick(now) {
      raf = W.requestAnimationFrame(tick);
      var dt = last ? M.min(0.05, (now - last) / 1000) : 0.016; last = now;
      if (!started) { if (ok[0]) { started = true; t0 = now; } else return; }
      if (!wantClimb && (now - t0 > INTRO / FPS * 1000 + 300 || p > 0.002 || target() > 0.002)) { wantClimb = true; pump(); }
      if (!lw || !geo) fit();
      var tp = target(); p += (tp - p) * (1 - M.exp(-dt * 9));
      var intro = M.min(INTRO - 1, (now - t0) / 1000 * FPS);
      var goal = p > 0.002 ? M.max(INTRO - 1 + p * (N - INTRO), M.min(intro, INTRO - 1)) : intro;
      if (p > 0.002 && intro < INTRO - 1) goal = INTRO - 1 + p * (N - INTRO);
      fcur += (goal - fcur) * (1 - M.exp(-dt * (p > 0.002 ? 10 : 30)));
      var f = M.round(clamp(fcur, 0, N - 1)), dir = goal >= fcur ? 1 : -1;
      for (var k = 0; k <= AHEAD; k++) want(f + dir * k);
      want(f - dir);
      var n = nearest(f); if (n >= 0 && n !== shown && (!QC.touch || p < 0.002 || now - lastDraw > 58)) { draw(n); lastDraw = now; }   // 1210e: under the finger a phone redraws the film at most ~17 fps (the film is 20 fps; phone_jank)
      if (n >= 0 && !cv.classList.contains('on')) cv.classList.add('on');
      if (chars.length && fcur < INTRO + 2) switchOn(fcur - FB + 4);
      if (fcur < INTRO + 2) placeNames(fcur); else if (names.length && names[0].o !== 0) placeNames(-99);
      var lw_ = p < 0.15 ? lightAt(fcur) : [lastLit, lastSw], L = +(+lw_[0]).toFixed(3), S = +(+lw_[1]).toFixed(2);   // 1210e: frozen once the words have faded (phone_jank)
      if (M.abs(L - lastLit) > 0.004) { stage.style.setProperty('--lit', L); lastLit = L; }
      if (S !== lastSw) { stage.style.setProperty('--sw', S); lastSw = S; }
      var o1 = 1 - clamp((p - 0.04) / 0.1, 0, 1);
      if (o1 === lastO1 && o1 <= 0) { /* the words and the action are gone: nothing to write */ } else {
      if (copy) { var oc = +((1 - clamp((p - 0.02) / 0.12, 0, 1)) * (p > 0.002 ? 1 : smooth(clamp((fcur - 30) / 10, 0, 1)))).toFixed(3); if (oc !== lastOc) { lastOc = oc; copy.style.opacity = oc; copy.style.transform = 'translate3d(0,' + ((1 - oc) * -40).toFixed(1) + 'px,0)'; } }
      if (o1 !== lastO1) { foot.style.opacity = o1.toFixed(3); foot.style.transform = 'translate3d(0,' + ((1 - o1) * -24).toFixed(1) + 'px,0)';
      foot.style.visibility = o1 < 0.01 ? 'hidden' : ''; }
      lastO1 = o1; }
      var mo = band(p, 0.36, 0.46, 0.66, 0.76).toFixed(2), fo = (clamp((p - 0.9) / 0.1, 0, 1) * 0.85).toFixed(2);   // 1210e: write only on change
      if (mid && mo !== lastMo) { mid.style.opacity = mo; lastMo = mo; }
      if (fade && fo !== lastFo) { fade.style.opacity = fo; lastFo = fo; }
    }
    new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) pump(); }, { rootMargin: '100% 0px' }).observe(sec);
    new IntersectionObserver(function (es) {
      var e = es[0];
      if (e.isIntersecting && !raf) { last = 0; raf = W.requestAnimationFrame(tick); }
      if (!e.isIntersecting && raf) { W.cancelAnimationFrame(raf); raf = 0; }
    }).observe(sec);
  }
  if (QC.ready) QC.ready(boot); else boot();
})(window);

/* 30-fiveg.js - THE 5G ROCKET (1210f): ONE signature interaction. The flying-lamp dial (his «the animation circle you did is great», kept)
   IS the plan picker: drag the handle, tap the ring, or tap a speed pill, and the ring lights to that speed in Dot Light.
   ONE LIVE VALUE (the 1210e bug: the dial read «10 MBPS -> 13:20» while the caption said «8,000 megabits / 25 Mbps»): show() reads the dial's
   own displayed number and writes EVERY readout from it in the same frame - the number, the 1 GB film time (8,000 / speed), the maths line,
   the plan price (lit at a stop, dimmed between stops) and the pressed pill. They cannot disagree, at rest, in the climb or under a finger.
   On arrival: 10 for 1.5 s, then the climb to 25 with the landing burst; then «Drag me» breathes on the handle until the first touch.
   Cut in 1210f (the judges: «stacked canvases, no hierarchy»): the WebGL field behind her, the glass plans card and its two canvases, the house
   canvas. Sound: one soft tick when the dial comes to rest on a new plan (>= .7 s apart), one gentle settle after the first climb, never while
   dragging (sound.js owns the voices). Phone: DPR <= 1.5, the shared 30 fps loop (QC.loop: paused off screen), one still frame under reduced motion. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('fiveg'), QC = W.QC;
  if (!sec || !QC) return;
  var $ = function (s) { return sec.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  var STOPS = [10, 25, 50, 100], PRICES = [2500, 4000, 7000, 12000], MEGABITS = 8000, TAU = Math.PI * 2;
  var calm = QC.reduced || QC.still;

  var lastSnd = -1, lastSndT = -9, dragging = false;
  function settle(v, first) {
    if (dragging) return;
    var t = performance.now() / 1000;
    if (first) { lastSnd = v; lastSndT = t; QC.sfx('fg-land'); return; }
    if (v === lastSnd || t - lastSndT < .7) return;
    lastSnd = v; lastSndT = t; QC.sfx('fg-tick');
  }
  function sprite(stops) {
    var c = d.createElement('canvas'); c.width = c.height = 96; var g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    stops.forEach(function (s) { r.addColorStop(s[0], s[1]); }); g.fillStyle = r; g.fillRect(0, 0, 96, 96); return c;
  }
  var LAMP = sprite([[0, 'rgba(255,255,255,1)'], [.1, 'rgba(255,251,238,1)'], [.2, 'rgba(255,216,140,.86)'], [.42, 'rgba(255,133,0,.42)'], [.72, 'rgba(242,101,41,.11)'], [1, 'rgba(242,101,41,0)']]);
  var COOL = sprite([[0, 'rgba(255,255,255,1)'], [.12, 'rgba(225,240,255,.95)'], [.3, 'rgba(120,190,255,.5)'], [.7, 'rgba(43,140,230,.1)'], [1, 'rgba(43,140,230,0)']]);
  function lamp(g, s, x, y, r, a) { if (a <= .01) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mmss(s) { s = Math.round(s); var m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  QC.ready(function () {
    var btn = $('.fg-dial'), cv = $('.fg-dcv'), nEl = $('.fg-n'), tm = $('.fg-tm'), pv = $('.fg-pv'), priceEl = $('.fg-price');
    var capV = $('[data-fg="v"]'), capS = $('[data-fg="s"]'), pills = $$('.fg-plan'), chip = $('.fg-chip');
    if (!btn || !cv || !cv.getContext) return;
    var plan = 0;                                                    // the plan the dial is heading to / resting on

    /* ---- ONE LIVE VALUE -> every readout ---- */
    var shown = { n: -1, p: -1, dim: null, pill: -1 };
    function nearest(v) { var bi = 0, bd = 1e9; for (var j = 0; j < STOPS.length; j++) { var dd = Math.abs(STOPS[j] - v); if (dd < bd) { bd = dd; bi = j; } } return bi; }
    function show(v) {
      var n = Math.max(1, Math.round(v)), at = nearest(v), dim = Math.abs(v - STOPS[at]) > .5;
      if (n !== shown.n) {
        shown.n = n; nEl.textContent = n; tm.textContent = mmss(MEGABITS / n);
        if (capV) capV.textContent = n; if (capS) capS.textContent = fmt(MEGABITS / n);
      }
      if (at !== shown.p) { shown.p = at; if (pv) pv.textContent = fmt(PRICES[at]); }
      if (dim !== shown.dim) { shown.dim = dim; if (priceEl) priceEl.classList.toggle('fg-dim', dim); }
      if (at !== shown.pill) {
        shown.pill = at;
        pills.forEach(function (b, j) { b.setAttribute('aria-pressed', j === at ? 'true' : 'false'); });
        placeChip();
      }
    }
    function placeChip() {
      var b = pills[shown.pill < 0 ? 1 : shown.pill]; if (!b || !chip) return;
      chip.style.width = b.offsetWidth + 'px'; chip.style.transform = 'translate3d(' + b.offsetLeft + 'px,0,0)';
    }

    /* ---- THE DIAL (the ring is all flying parts; the labels and stop lamps live on their own canvas, repainted only when they change) ---- */
    var g = cv.getContext('2d'), S = 0, dpr = 1;
    var st = { cur: STOPS[0], from: 0, to: STOPS[0], t0: 0, dur: 0, entered: false, busy: false, intro: !calm, touched: false, burst: 0, flash: -9, first: false };
    var grip = $('.fg-grip'), cue = $('.fg-cue'), arr = $('.fg-cue-arr'), holdT = 0, cueT = 0, gripKey = '';
    var pos = function (v) { return Math.sqrt(Math.max(0, v) / 100); };   // 10, 25, 50 and 100 sit evenly on the arc
    var A0 = Math.PI * .75, SW = Math.PI * 1.5, NP = 320, P = [], FLY = [], lb = $('.fg-dlb'), gL = lb && lb.getContext ? lb.getContext('2d') : null, lbKey = '';
    for (var i = 0; i < NP; i++) P.push({ f: rnd(i + 3), z: rnd(i + 40), off: (rnd(i + 80) - .5) * .075 * (rnd(i + 81) > .5 ? 1 : .45), c: rnd(i + 120) > .87, k: rnd(i + 160) });
    function size() { var b = cv.getBoundingClientRect(); if (!b.width) return; dpr = Math.min(W.devicePixelRatio || 1, QC.touch ? 1.5 : 2); S = b.width; var px = Math.round(S * dpr); cv.width = cv.height = px; if (lb) lb.width = lb.height = px; lbKey = ''; }
    size(); W.addEventListener('resize', function () { size(); placeChip(); draw(performance.now(), 16); });
    function ease(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function climb(u) { return 1 - Math.pow(1 - u, 3.2); }
    function run(to, dur, first) {
      st.from = st.cur; st.to = to; st.t0 = performance.now(); st.dur = dur; st.first = !!first; st.busy = true; st.intro = false; clearTimeout(holdT);
      if (calm) { st.cur = to; st.busy = false; show(st.cur); draw(performance.now(), 16); settle(to, false); }
    }
    function labels(k, c, R, rd) {
      if (!gL) return; var key = plan + (st.intro ? 'i' : '') + '|' + STOPS.map(function (v) { return st.cur >= v - .5 ? 1 : 0; }).join('') + '|' + S;
      if (key === lbKey) return; lbKey = key;
      gL.setTransform(1, 0, 0, 1, 0, 0); gL.clearRect(0, 0, lb.width, lb.height); gL.textAlign = 'center'; gL.textBaseline = 'middle';
      for (var s = 0; s < STOPS.length; s++) {
        var fa = A0 + SW * pos(STOPS[s]), on = st.cur >= STOPS[s] - .5, mine = st.intro ? s === 0 : s === plan, lx = c + Math.cos(fa) * (R + S * .085 * k), ly = c + Math.sin(fa) * (R + S * .085 * k);
        gL.globalCompositeOperation = 'source-over'; gL.globalAlpha = 1; gL.font = (mine ? '800 ' : '600 ') + Math.round(S * (mine ? .052 : .042) * k) + 'px Satoshi, sans-serif';
        gL.fillStyle = mine ? '#fff' : on ? 'rgba(255,217,160,.9)' : 'rgba(255,255,255,.42)'; gL.fillText(STOPS[s], lx, ly);
        gL.globalCompositeOperation = 'lighter'; lamp(gL, on ? LAMP : COOL, c + Math.cos(fa) * R, c + Math.sin(fa) * R, rd * (mine ? 5.5 : 3.6), on ? .9 : .3);
      }
      gL.globalCompositeOperation = 'source-over'; gL.globalAlpha = 1;
    }
    function draw(now, dt) {
      if (!S) { size(); if (!S) return; }
      if (st.busy) {
        var u = Math.min(1, (now - st.t0) / st.dur);
        st.cur = st.from + (st.to - st.from) * (st.first ? climb(u) : ease(u));
        if (u >= 1) { st.cur = st.to; st.busy = false; st.burst = st.first ? 1 : .45; st.flash = now; settle(st.to, st.first); if (st.first) cueT = setTimeout(showCue, 420); }
        show(st.cur);
      }
      var k = dpr, c = S / 2 * k, R = S * .375 * k, rd = S * .0062 * k, head = pos(st.cur), t = now / 1000, spd = st.cur / 100, sdt = calm ? 0 : Math.min(.05, (dt || 16) / 1000);
      labels(k, c, R, rd);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      if (calm) g.clearRect(0, 0, cv.width, cv.height);
      else { g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,' + Math.min(1, sdt * (14 - 5 * spd)).toFixed(3) + ')'; g.fillRect(0, 0, cv.width, cv.height); }
      g.globalCompositeOperation = 'lighter';
      var w = .035 + .42 * spd, dens = .3 + .7 * spd, lit0 = st.cur > .5, q;
      for (q = 0; q < NP; q++) {
        var p = P[q]; p.f += sdt * w * (.55 + .9 * p.z); if (p.f >= 1) p.f -= 1;
        var lit = lit0 && p.f <= head;
        if (lit ? p.k > dens : p.k > .42) continue;
        var a = A0 + SW * p.f, rr = R * (1 + p.off + Math.sin(t * 1.7 + p.k * 40) * .004), x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
        if (lit) lamp(g, p.c ? COOL : LAMP, x, y, rd * (.75 + 1.7 * p.z), (.12 + .4 * p.z) * (calm ? 1.8 : 1));
        else lamp(g, COOL, x, y, rd * (.8 + 1.1 * p.z), .07 + .14 * p.z);
      }
      if (lit0) {
        var ha = A0 + SW * head;
        if (!calm && FLY.length < 46 && Math.random() < sdt * (8 + 34 * spd)) FLY.push({ a: ha - Math.random() * Math.min(.9, SW * head), r: R * (1 + (Math.random() - .5) * .05), va: (.25 + .9 * Math.random()) * (1 + 2 * spd) * (Math.random() < .2 ? -.3 : 1), vr: (Math.random() < .55 ? 1 : -.5) * (.05 + .22 * Math.random()) * R, life: 0, L: .7 + Math.random() * .9, z: Math.random() });
        for (q = FLY.length - 1; q >= 0; q--) { var fl = FLY[q]; fl.life += sdt; if (fl.life >= fl.L) { FLY.splice(q, 1); continue; } fl.a += fl.va * sdt; fl.r += fl.vr * sdt; var fk = 1 - fl.life / fl.L; lamp(g, LAMP, c + Math.cos(fl.a) * fl.r, c + Math.sin(fl.a) * fl.r, rd * (.7 + 1.4 * fl.z) * (.4 + .6 * fk), .75 * fk); }
        var hx = c + Math.cos(ha) * R, hy = c + Math.sin(ha) * R;
        if (st.burst && !calm) {                                     // THE LANDING BURST: lamps flung out of the handle, a flash on it
          for (var bq = 0, bn = Math.round(44 * st.burst); bq < bn; bq++) { var bv = Math.random(); FLY.push({ a: ha + (Math.random() - .5) * .16, r: R * (1 + (Math.random() - .5) * .03), va: (Math.random() - .5) * (1.2 + 2.2 * bv), vr: (Math.random() < .62 ? 1 : -.7) * (.12 + .5 * bv) * R, life: 0, L: .5 + Math.random() * .7, z: Math.random() }); }
          st.burst = 0;
        }
        var flk = Math.max(0, 1 - (now - st.flash) / 520);
        lamp(g, LAMP, hx, hy, rd * (8 + 10 * flk), calm ? .8 : .14 + .5 * flk); lamp(g, LAMP, hx, hy, rd * 4, calm ? 1 : .26 + .5 * flk);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      if (grip) {                                                    // the grip (and its cue) ride the handle
        var gk = head.toFixed(4) + '|' + S; if (gk !== gripKey) { gripKey = gk; var D = S / 1.16, gha = A0 + SW * head;
          grip.style.transform = 'translate3d(' + (D * (.5 + .435 * Math.cos(gha))).toFixed(1) + 'px,' + (D * (.5 + .435 * Math.sin(gha))).toFixed(1) + 'px,0)';
          if (arr) arr.style.transform = 'rotate(' + (gha + Math.PI / 2).toFixed(3) + 'rad)'; }
      }
    }
    QC.loop(btn, draw);
    function showCue() { if (st.touched || !cue || calm) return; cue.classList.add('on'); }
    function touched() { if (st.touched) return; st.touched = true; clearTimeout(cueT); if (cue && cue.classList.contains('on')) { cue.classList.remove('on'); cue.classList.add('off'); } }
    function go(i, dur) { plan = (i + STOPS.length) % STOPS.length; st.entered = true; run(STOPS[plan], dur || 950); }
    function enter() {                                               // 10 on arrival, a 1.5 s hold, then the climb to 25 and the landing burst
      if (st.entered) return; st.entered = true; st.cur = STOPS[0]; plan = 0; show(st.cur);
      holdT = setTimeout(function () { if (st.intro) { plan = 1; run(STOPS[1], 1700, true); } }, 1500);
    }
    if (calm) { st.entered = true; plan = 1; st.cur = STOPS[1]; show(st.cur); setTimeout(function () { draw(performance.now(), 16); }, 60); }
    else {
      show(st.cur);
      if ('IntersectionObserver' in W) { var io = new IntersectionObserver(function (es) { if (es[es.length - 1].intersectionRatio >= .6) { io.disconnect(); enter(); } }, { threshold: [.6] }); io.observe(btn); }
      else enter();
    }
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(placeChip);

    /* ---- DRAG: the handle turns it in every direction; the ring itself takes a sideways drag (pan-y keeps the page scrolling). The value follows
       the finger live (and so does every readout), the release settles on the nearest plan. ---- */
    var drag = null, dragged = false;
    function fOf(e) {
      var a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx), rel = a - A0; rel = ((rel % TAU) + TAU) % TAU;
      return rel <= SW ? rel / SW : (rel > SW + (TAU - SW) / 2 ? 0 : 1);
    }
    btn.addEventListener('pointerdown', function (e) {
      if (e.button) return; touched();
      var b = btn.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), onGrip = grip && grip.contains(e.target);
      if (!onGrip && Math.sqrt(dx * dx + dy * dy) < b.width * .3) return;   // the centre (the number) is a tap, never a drag
      drag = { id: e.pointerId, cx: b.left + b.width / 2, cy: b.top + b.height / 2, x0: e.clientX, y0: e.clientY, moved: false };
    });
    btn.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) { if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) return; drag.moved = true; dragging = true; st.entered = true; st.intro = false; clearTimeout(holdT); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* */ } }
      var f = fOf(e); st.busy = false; st.cur = Math.max(1, 100 * f * f); plan = nearest(st.cur); show(st.cur);
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return; var m = drag.moved; drag = null; dragging = false;
      if (m) { dragged = e.type === 'pointerup'; go(nearest(st.cur), 420); }
    }
    btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
    btn.addEventListener('click', function () {
      if (dragged) { dragged = false; return; }
      touched();
      if (st.intro) { plan = 1; st.entered = true; run(STOPS[1], 950, true); return; }   // a tap during the hold: straight to 25
      go(plan + 1);
    });

    /* ---- THE PILLS: a tap runs the dial to that speed (the gate films this: #fiveg .fg-plan[data-v="100"]) ---- */
    pills.forEach(function (b, j) { b.addEventListener('click', function () { touched(); if (j === plan && !st.busy && !st.intro) return; st.intro = false; clearTimeout(holdT); go(j); }); });
    W.__fgDial = st;
  });
})(window);

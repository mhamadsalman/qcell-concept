/* 30-fiveg.js - the 5G dial. The visitor presses GO (or picks a plan): the dial of dots runs up to that plan's own advertised speed,
   then a 1 GB film comes down and the clock shows how long it takes. HONEST MATHS ONLY: 1 GB = 8,000 megabits, time = 8,000 / speed
   (the speeds are QCell's 5G Rocket Plans: 10, 25, 50, 100 Mbps). The run is shown faster than life; the clock shows the real figure. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('fiveg'), QC = W.QC;
  if (!sec || !QC) return;
  var $ = function (s) { return sec.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  var MEGABITS = 8000, TOP = 100, N = 81, STOPS = [10, 25, 50, 100], RING = 60, RAMP = 1150;

  if (W.QSound && W.QSound.define) {
    W.QSound.define('fg-go', function (k, t) { k.osc(t, 'sine', 170, 760, .95, .05, .13, .5); k.noise(t, .95, 'bandpass', 500, 5200, 1.1, .07, .3); });
    W.QSound.define('fg-stop', function (k, t) { k.osc(t, 'sine', 1046.5, 1046.5, .01, .003, .1, .09); });
    W.QSound.define('fg-done', function (k, t) { k.bell(t, 880, .2, 1.1, -.2); k.bell(t + .12, 1318.5, .18, 1.3, .2); k.bell(t + .24, 1760, .1, 1.6, 0); });
  }

  QC.ready(function () {
    var gauge = $('.fg-gauge'), cv = $('.fg-cv'), core = $('.fg-core'), vEl = $('.fg-v'), clock = $('.fg-clock'), res = $('#fg-res'), math = $('#fg-math');
    var plans = $$('.fg-plan'), outs = $$('[data-fg]');
    if (!gauge || !cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), S = 0, dpr = 1;
    var state = 'idle', v = TOP, t0 = 0, t1 = 0, dur = 2000, sv = 0, film = 0, doneAt = 0, lastStop = -1, shownV = -1, shownC = '', settled = false;
    var mathIdle = math.textContent;

    function size() {
      var w = gauge.clientWidth; if (!w) return;
      dpr = Math.min(W.devicePixelRatio || 1, QC.touch ? 1.5 : 2);
      S = w; cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); settled = false;
    }
    size(); W.addEventListener('resize', size);

    var cols = [];
    for (var i = 0; i < N; i++) { var u = i / (N - 1); cols.push('rgb(' + Math.round(250 + 5 * u) + ',' + Math.round(141 + 62 * u) + ',' + Math.round(37 - 37 * u) + ')'); }
    function nice(s) { var m = Math.floor(s / 60), r = Math.round(s - m * 60); return (m ? m + ' min' : '') + (m && r ? ' ' : '') + (r || !m ? r + ' s' : ''); }
    function mmss(s) { var m = Math.floor(s / 60), r = Math.floor(s - m * 60); return m + ':' + (r < 10 ? '0' : '') + r; }
    function fill(key, o) { var s = res.getAttribute('data-' + key) || ''; for (var k in o) s = s.split('{' + k + '}').join(o[k]); return s; }
    function back(u) { var c = 1.7; u = u - 1; return 1 + (c + 1) * u * u * u + c * u * u; }

    function setState(s) {
      state = s; settled = false;
      gauge.classList.toggle('fg-idle', s === 'idle'); gauge.classList.toggle('fg-run', s === 'ramp' || s === 'film'); gauge.classList.toggle('fg-done', s === 'done');
    }
    function pick(val) {
      v = val;
      for (var i = 0; i < plans.length; i++) {
        var on = +plans[i].getAttribute('data-v') === v;
        plans[i].classList.toggle('fg-picked', on); plans[i].setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) for (var j = 0; j < outs.length; j++) outs[j].textContent = plans[i].getAttribute('data-' + outs[j].getAttribute('data-fg'));
      }
    }
    function finish(quiet) {
      var secs = MEGABITS / v;
      setState('done'); sv = v; film = 1; doneAt = performance.now();
      vEl.textContent = v; shownV = v; clock.textContent = mmss(secs);
      res.innerHTML = fill('done', { t: nice(secs), v: v });
      math.textContent = fill('math', { v: v, s: secs }).replace(/&divide;/g, '÷');
      core.setAttribute('aria-label', 'Run it again');
      if (!quiet) QC.sfx('fg-done');
    }
    function go() {
      dur = 1800 + 700 * (Math.log(TOP / v) / Math.LN2);            // slower plans visibly take longer; the clock carries the true time
      t0 = performance.now(); lastStop = -1; sv = 0; film = 0;
      setState('ramp');
      res.innerHTML = fill('run', { v: v }); math.textContent = mathIdle; clock.textContent = '0:00';
      QC.sfx('fg-go');
    }

    var idleT = 0, lampSpr = null, orbImg = null;
    function lamp(x, y, r) {                                        // a lit dot: white-hot core, orange halo (one sprite, painted once)
      if (!lampSpr) {
        lampSpr = document.createElement('canvas'); lampSpr.width = lampSpr.height = 64; var lx = lampSpr.getContext('2d'), lg = lx.createRadialGradient(32, 32, 0, 32, 32, 32);
        lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(0.16, 'rgba(255,243,220,1)'); lg.addColorStop(0.3, 'rgba(255,190,100,.95)'); lg.addColorStop(0.5, 'rgba(250,141,37,.5)'); lg.addColorStop(1, 'rgba(242,101,41,0)');
        lx.fillStyle = lg; lx.fillRect(0, 0, 64, 64);
      }
      ctx.globalAlpha = 1; ctx.drawImage(lampSpr, x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    }
    function dot(x, y, r, col, a) { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
    function draw(now) {
      if (!S) { size(); if (!S) return; }
      if (state === 'idle') { if (now - idleT < 30) return; idleT = now; }
      if (state === 'ramp') {
        var u = (now - t0) / RAMP;
        sv = Math.max(0, Math.min(v * 1.035, v * back(Math.min(1, u))));
        for (var q = 0; q < STOPS.length; q++) if (STOPS[q] <= v && sv >= STOPS[q] && q > lastStop) { lastStop = q; QC.sfx('fg-stop', { rate: 1 + q * .12 }); }
        var show = Math.round(Math.min(sv, v)); if (show !== shownV) { shownV = show; vEl.textContent = show; }
        if (u >= 1) { sv = v; state = 'film'; t1 = now; }
      } else if (state === 'film') {
        film = (now - t1) / dur;
        if (film >= 1) finish(); else { var c = mmss(film * MEGABITS / v); if (c !== shownC) { shownC = c; clock.textContent = c; } }
      } else if (state === 'done') {
        if (settled && now - doneAt > 900) return;                // nothing moves any more
        settled = true;
      }
      var k = dpr, cx = S / 2 * k, cy = S / 2 * k, R1 = S * .405 * k, R2 = S * .318 * k, r1 = S * .0098 * k, a0 = Math.PI * .75, sweep = Math.PI * 1.5;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      var idle = state === 'idle', comet = idle ? ((now / 1000 * .32) % 1.3) - .15 : -9;
      var pulse = state === 'done' ? Math.max(0, 1 - (now - doneAt) / 700) : 0, grow = 1 + .03 * Math.sin(pulse * Math.PI);
      // the speed arc: 81 dots from 0 to 100 Mbps
      var head = Math.min(sv, TOP) / TOP;
      for (var i = 0; i < N; i++) {
        var f = i / (N - 1), ang = a0 + sweep * f, x = cx + Math.cos(ang) * R1 * grow, y = cy + Math.sin(ang) * R1 * grow;
        var lit = !idle && f <= head + 1e-6 && sv > 0, isStop = false;
        for (var s2 = 0; s2 < STOPS.length; s2++) if (Math.abs(f * TOP - STOPS[s2]) < .01) isStop = true;
        if (lit) lamp(x, y, r1 * (isStop ? 1.75 : 1.18));
        else { var b = idle ? Math.max(0, 1 - Math.abs(f - comet) * 7) : 0; b *= b; dot(x, y, r1 * (isStop ? 1.5 : 1) * (1 + b * .5), b > .02 ? cols[i] : '#fff', (isStop ? .42 : .17) + b * .75); }
      }
      if (!idle && sv > 0) {                                       // the head of the run: a soft light
        var ha = a0 + sweep * head, hx = cx + Math.cos(ha) * R1 * grow, hy = cy + Math.sin(ha) * R1 * grow, gr = S * .075 * k;
        var g = ctx.createRadialGradient(hx, hy, 0, hx, hy, gr); g.addColorStop(0, 'rgba(255,214,90,.75)'); g.addColorStop(1, 'rgba(255,170,40,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, gr, 0, 6.2832); ctx.fill();
        var nx = cx + Math.cos(ha) * R2 * 1.06, ny = cy + Math.sin(ha) * R2 * 1.06, ng = ctx.createLinearGradient(nx, ny, hx, hy);   // the needle: a blade of light
        ng.addColorStop(0, 'rgba(255,243,220,0)'); ng.addColorStop(1, 'rgba(255,250,240,.95)');
        ctx.globalAlpha = 1; ctx.strokeStyle = ng; ctx.lineWidth = r1 * .9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(hx, hy); ctx.stroke();
        lamp(hx, hy, r1 * 4.6);
        if (!orbImg) { orbImg = new Image(); orbImg.src = 'assets/orb-white.svg'; }                 // the head is QCell's logo orb: a lit sphere of white dots, turning softly
        var os = r1 * 4.5, og = ctx.createRadialGradient(hx, hy, 0, hx, hy, os);
        og.addColorStop(0, '#FFD9A0'); og.addColorStop(0.45, '#FA8D25'); og.addColorStop(1, '#F26529');
        ctx.globalAlpha = 1; ctx.fillStyle = og; ctx.beginPath(); ctx.arc(hx, hy, os, 0, 6.2832); ctx.fill();
        if (orbImg.complete && orbImg.naturalWidth) { ctx.save(); ctx.translate(hx, hy); ctx.rotate(now / 1000 * 0.5); ctx.drawImage(orbImg, -os * .9, -os * .9, os * 1.8, os * 1.8); ctx.restore(); }
      }
      // the labels of the four plans
      ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var s3 = 0; s3 < STOPS.length; s3++) {
        var fa = a0 + sweep * STOPS[s3] / TOP, on = !idle && sv >= STOPS[s3], mine = STOPS[s3] === v;
        ctx.font = (mine ? '800 ' : '600 ') + Math.round(S * (mine ? .05 : .04) * k) + 'px Figtree, sans-serif';
        ctx.fillStyle = on ? '#FFCB00' : mine ? '#fff' : 'rgba(255,255,255,.55)';
        ctx.fillText(STOPS[s3], cx + Math.cos(fa) * (R1 + S * .062 * k), cy + Math.sin(fa) * (R1 + S * .062 * k));
      }
      // the film: a ring of 60 dots that fills as the 1 GB comes down
      var litN = film * RING, spin = idle ? now / 1000 * .12 : 0;
      for (var j = 0; j < RING; j++) {
        var a2 = -Math.PI / 2 + (j / RING) * 6.2832 + spin, x2 = cx + Math.cos(a2) * R2, y2 = cy + Math.sin(a2) * R2;
        if (j < litN) { if (j > litN - 1) dot(x2, y2, r1 * .82, '#fff', litN - j); else lamp(x2, y2, r1 * .78); }
        else dot(x2, y2, r1 * .6, '#fff', idle ? .1 + .1 * (.5 + .5 * Math.sin(now / 600 + j * .7)) : .14);
      }
      ctx.globalAlpha = 1;
    }
    QC.loop(gauge, draw);

    core.addEventListener('click', go);
    for (var p = 0; p < plans.length; p++) (function (b) { b.addEventListener('click', function () { pick(+b.getAttribute('data-v')); go(); }); })(plans[p]);
    pick(TOP);
    if (QC.still || QC.reduced) finish(true);

    // depth: the campaign art drifts behind the dial, the photograph behind its pane (transform only, through the engine)
    var art = $('.fg-art'), scene = $('.fg-scene'), where = $('.fg-where'), shot = $('.fg-shot-img');
    if (art && scene && !QC.reduced && !QC.still) QC.through(scene, function (p) { art.style.transform = 'translate3d(0,' + ((p - .5) * -56).toFixed(1) + 'px,0)'; });
    if (where && shot && !QC.reduced && !QC.still) QC.through(where, function (p) { shot.style.transform = 'translate3d(0,' + ((p - .5) * 44).toFixed(1) + 'px,0)'; });
    // the big rings behind drift with the page
    var o1 = $('.fg-orbit1'), o2 = $('.fg-orbit2'), o3 = $('.fg-orbit3');
    var hz = $('.fg-hz'); if (hz && !QC.reduced && !QC.still) QC.through(sec, function (p) { hz.style.transform = 'translate3d(0,' + ((0.32 - p) * 150).toFixed(1) + 'px,0)'; });   // the dot horizon drifts behind the picture
    if (!QC.reduced && !QC.still) QC.through(sec, function (p) {
      var y = (p - .5);
      o1.style.transform = 'translate3d(0,' + (y * -120).toFixed(1) + 'px,0)';
      o2.style.transform = 'translate3d(0,' + (y * 150).toFixed(1) + 'px,0)';
      o3.style.transform = 'translate3d(0,' + (y * 340).toFixed(1) + 'px,0)';
    });
  });
})(window);

/* 31-houselit.js - HOUSE LIT (1209c): the Dot Light signature on the real QGroup House photo (5G card, canvas.fg-lit).
   Lamp dots fall from the sky and settle on the roofline + mast tips (data-land, normalised to the 960x540 photo, sampled
   from the building mask), each lands with a soft bloom; a warm orange light travels across the building only (data-mask).
   PERF: one pre-rendered lamp sprite + one pre-rendered band, drawImage only, no shadowBlur, no per-frame gradients,
   DPR <= 1.5, 30 fps on the shared ticker (QC.loop: stops off screen and when the tab is hidden).
   Reduced motion / #still = one lit still frame. */
(function (W) {
  'use strict';
  var d = document, QC = W.QC, M = Math;
  if (!QC) return;
  QC.ready(function () {
    var cv = d.querySelector('canvas.fg-lit');
    if (!cv || !cv.getContext) return;
    var fig = cv.parentNode, ctx = cv.getContext('2d');
    var land = (cv.getAttribute('data-land') || '').split(';').map(function (p) { var a = p.split(','); return [+a[0], +a[1]]; })
      .filter(function (p) { return p[0] >= 0 && p[1] >= 0; });
    if (!land.length) return;
    var calm = QC.reduced || QC.still;
    var DPR = M.min(1.5, W.devicePixelRatio || 1), cw = 0, ch = 0, s = 1, ox = 0, oy = 0;

    /* the lamp: white-hot core, brand-orange halo (drawn once) */
    var SP = 64, spr = d.createElement('canvas'); spr.width = spr.height = SP;
    (function () {
      var g = spr.getContext('2d'), r = SP / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
      gr.addColorStop(0, 'rgba(255,255,250,1)'); gr.addColorStop(.08, 'rgba(255,246,226,1)'); gr.addColorStop(.2, 'rgba(255,190,110,.75)');
      gr.addColorStop(.45, 'rgba(255,128,30,.28)'); gr.addColorStop(1, 'rgba(255,110,10,0)');
      g.fillStyle = gr; g.fillRect(0, 0, SP, SP);
    })();
    /* the travelling light: a soft vertical band, warm orange (drawn once) */
    var BW = 256, band = d.createElement('canvas'); band.width = BW; band.height = 4;
    (function () {
      var g = band.getContext('2d'), gr = g.createLinearGradient(0, 0, BW, 0);
      gr.addColorStop(0, 'rgba(255,120,20,0)'); gr.addColorStop(.35, 'rgba(255,140,40,.55)'); gr.addColorStop(.5, 'rgba(255,200,120,.95)');
      gr.addColorStop(.65, 'rgba(255,140,40,.55)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
      g.fillStyle = gr; g.fillRect(0, 0, BW, 4);
    })();
    var mask = null, glow = d.createElement('canvas'), gx = glow.getContext('2d'), mk = new Image();
    mk.decoding = 'async';
    mk.onload = function () { mask = mk; size(); if (calm) frame(4200, 0); };
    mk.src = cv.getAttribute('data-mask') || '';

    /* the photo box: the img is object-fit:cover at 58% 50%, 26px over-scan top and bottom (30-fiveg.css .fg-shot-img) */
    function size() {
      var w = fig.clientWidth, h = fig.clientHeight;
      if (!w || !h) return false;
      cw = M.round(w * DPR); ch = M.round(h * DPR);
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      var bh = h + 52; s = M.max(w / 960, bh / 540);
      ox = (w - 960 * s) * .58; oy = -26 + (bh - 540 * s) * .5;
      glow.width = M.max(1, M.round(cw / 2)); glow.height = M.max(1, M.round(ch / 2));
      return true;
    }
    function px(p) { return [(ox + p[0] * 960 * s) * DPR, (oy + p[1] * 540 * s) * DPR]; }

    /* the dots: each falls from above the frame onto its landing point, blooms, rests, fades, and goes again */
    var N = M.min(72, land.length), dots = [], seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function arm(o, t, first) {
      o.p = land[M.floor(rnd() * land.length)];
      o.t0 = t + (first ? rnd() * 5200 : 400 + rnd() * 2600);
      o.fall = 2600 + rnd() * 1800; o.rest = 1600 + rnd() * 2200; o.fade = 900 + rnd() * 600;
      o.dx = (rnd() - .5) * .16; o.r = .7 + rnd() * .6; o.ph = rnd() * 6.28;
    }
    for (var i = 0; i < N; i++) { var o = {}; arm(o, 0, true); dots.push(o); }
    function eo(k) { return 1 - M.pow(1 - k, 3); }

    function frame(now) {
      if (!cw && !size()) return;
      ctx.clearRect(0, 0, cw, ch);
      var u = DPR * M.max(.8, s * 1.15);                         // one lamp unit, follows the photo scale
      /* 1. the orange light travelling across the building, clipped to the mask */
      if (mask) {
        var gw = glow.width, gh = glow.height, per = 7600, k = (now % per) / per;
        gx.globalCompositeOperation = 'source-over'; gx.clearRect(0, 0, gw, gh);
        var bw = gw * .55, x = -bw + k * (gw + bw * 2) - bw * .5;
        gx.globalAlpha = 1; gx.drawImage(band, x, 0, bw, gh);
        gx.globalAlpha = .22; gx.fillStyle = '#FF8A1E'; gx.fillRect(0, 0, gw, gh);   // a steady warm floor so the building never goes cold
        gx.globalCompositeOperation = 'destination-in'; gx.globalAlpha = 1;
        gx.drawImage(mask, ox * DPR / 2, oy * DPR / 2, 960 * s * DPR / 2, 540 * s * DPR / 2);
        ctx.globalAlpha = .62; ctx.drawImage(glow, 0, 0, cw, ch);
      }
      /* 2. the dots from the sky */
      for (var i = 0; i < N; i++) {
        var o = dots[i], t = now - o.t0;
        if (calm) t = o.fall + 400 + (i % 5) * 200;
        if (t < 0) continue;
        var end = o.fall + o.rest + o.fade;
        if (t > end) { arm(o, now, false); continue; }
        var L = px(o.p), x = L[0], y = L[1], a = 1, sc = o.r;
        if (t < o.fall) {
          var e = eo(t / o.fall), top = -40 * DPR;
          x = x + o.dx * cw * (1 - e) + M.sin(o.ph + t * .002) * 3 * DPR * (1 - e);
          y = top + (y - top) * e;
          a = M.min(1, t / 500) * (.55 + .45 * e); sc = o.r * (.75 + .25 * e);
          /* a faint tail above a falling lamp */
          var ty = y - 16 * DPR * (1 - e), tsz = SP * .3 * u * sc;
          ctx.globalAlpha = a * .4 * (1 - e); ctx.drawImage(spr, x - tsz / 2, ty - tsz / 2, tsz, tsz);
        } else {
          var r = t - o.fall;
          if (r < 700) { var b = 1 - r / 700, bs = SP * 1.4 * u * o.r * (1 + (1 - b) * .6); ctx.globalAlpha = .55 * b; ctx.drawImage(spr, x - bs / 2, y - bs / 2, bs, bs); }   // the landing bloom
          sc = o.r * (1 + .12 * M.sin(o.ph + now * .003));
          if (r > o.rest) a = 1 - (r - o.rest) / o.fade;
        }
        var sz = SP * .52 * u * sc;
        ctx.globalAlpha = M.max(0, a); ctx.drawImage(spr, x - sz / 2, y - sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    W.addEventListener('resize', function () { size(); if (calm) frame(4200); });
    if (calm) { size(); frame(4200); return; }
    QC.loop(fig, frame, { fps: 30, margin: '300px 0px' });
  });
})(window);

/* 32-bundles.js - THE PLAN CARDS (1210f). Screen 2: three cards per family (All-in-one / Unlimited / Roaming), each = the GB (or the days),
   the price in dalasi, a row of ten Dot Light lamps that switch on when the card comes into view, and one big tap that opens the dialler.
   Replaces the Q dial ring (a WebGL canvas, «stacked canvases» - the judges, 1210e). The default three cards are in the HTML (no flash, and a
   text reader sees the prices); this file wires the family row, relights the lamps, and fills the full list in the sheet (86-sheet.js opens it).
   THE FACTS - one block. Every number is QCell's own (sources: _reports/facts-38-bundles.md). A family is offered as cards only when every
   bundle has a price, an allowance, a validity and a code; Sunu Bundle and Data Fiesta have no validity on qcell.gm, so they live in the list.
   1212a ONE WAY: every code reads "*CODE# then N" (QCell's "Choose Option N" / "Reply N"), on the cards, in the sheet, under the cards and in the
   doors ticker; sources per code: _reports/job-1212a-facts.md. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('bundles'), QC = W.QC;
  if (!sec || !QC) return;

  var FAMILIES = [
    { key: 'ultimate', name: 'Ultimate Bundle', kind: 'Data, off-net minutes and SMS', tab: 'All-in-one', code: '*343#', then: 'then 2', show: [0, 2, 3], hi: 1,
      note: 'Minutes are off-net. Also in the QCell app and at every customer care centre.',
      head: ['Price', 'Data', 'Mins', 'SMS', 'Valid'],
      items: [
        { price: '75', data: '1GB', mins: '15 Mins', sms: '50 SMS', valid: '7 Days' },
        { price: '150', data: '3GB', mins: '20 Mins', sms: '50 SMS', valid: '14 Days' },
        { price: '250', data: '5GB', mins: '30 Mins', sms: '100 SMS', valid: '14 Days' },
        { price: '500', data: '10GB', mins: '60 Mins', sms: '100 SMS', valid: '21 Days' }
      ] },
    { key: 'unlimited', name: 'Unlimited Bundle', kind: 'Unlimited speed and data', tab: 'Unlimited', code: '*343#', then: 'then 3', show: [0, 1, 2], hi: 1,
      note: 'QCell: not capped in speed or data, the full speed of the 4G or 5G network.',
      head: ['Price', 'Data', 'Valid'],
      items: [
        { price: '500', data: 'Unlimited', valid: '1 Day' },
        { price: '1,400', data: 'Unlimited', valid: '3 Days' },
        { price: '3,300', data: 'Unlimited', valid: '7 Days' }
      ] },
    { key: 'senegal', name: 'Senegal Roaming Pack', kind: 'Your QCell line in Senegal', tab: 'Roaming', code: '*343#', then: 'then 5', show: [1, 2, 4], hi: 1,
      note: 'Stay connected whenever you are in Senegal.',
      head: ['Price', 'Bundle', 'Valid'],
      items: [
        { price: '45', data: '100MB', valid: '3 Days' },
        { price: '95', data: '500MB', valid: '15 Days' },
        { price: '395', data: '2GB', valid: '15 Days' },
        { price: '995', data: '1GB', mins: '20 Mins', sms: '50 SMS', valid: '15 Days' },
        { price: '1,995', data: '3GB', mins: '30 Mins', sms: '75 SMS', valid: '30 Days' }
      ] },
    { key: 'sunu', name: 'Sunu Bundle', kind: 'Mobile data bundles', code: '*303#', then: 'then 1',
      items: [
        { price: '7.5', data: '20MB' }, { price: '9', data: '40MB' }, { price: '18', data: '80MB' }, { price: '24', data: '100MB' },
        { price: '30', data: '150MB' }, { price: '40', data: '200MB' }, { price: '48', data: '250MB' }, { price: '53', data: '300MB' },
        { price: '55', data: '500MB' }, { price: '60', data: '750MB' }, { price: '65', data: '1GB' }, { price: '75', data: '1.5GB' },
        { price: '150', data: '3GB' }, { price: '220', data: '4GB' }, { price: '250', data: '5GB' }, { price: '400', data: '8GB' },
        { price: '500', data: '10GB' }, { price: '650', data: '13GB' }, { price: '750', data: '15GB' }, { price: '1,250', data: '25GB' }
      ] },
    { key: 'fiesta', name: 'Data Fiesta', kind: 'Social media bundles', code: '*343#', then: 'then 1',
      foot: 'For Facebook, WhatsApp, Instagram, TikTok, Snapchat, Telegram and X.',
      items: [{ price: '10', data: '50MB' }, { price: '40', data: '400MB' }, { price: '100', data: '1.2GB' }] }
  ];
  var NOVALID = 'Validity is not listed on qcell.gm.';

  var $ = function (s) { return sec.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function tel(code) { return 'tel:' + code.replace(/#/g, '%23'); }
  function gb(s) { var m = /([\d.]+)\s*(GB|MB)/i.exec(s); return m ? +m[1] / (/MB/i.test(m[2]) ? 1000 : 1) : 0; }
  function low(s) { return String(s).toLowerCase(); }
  var PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>';
  function fam(k) { for (var i = 0; i < FAMILIES.length; i++) if (FAMILIES[i].key === k) return FAMILIES[i]; return FAMILIES[0]; }

  /* 1212h r2 THE BUNDLE CHOICE IN THE ORB NIGHT. The three bundles are big type over the country at night (live lamps, one 2D canvas, no WebGL);
     a pick fires the orb's beam onto Banjul and the light runs up the river: slot 0 = a town (the Kombos), 1 = up the river to Janjanbureh,
     2 = the whole country. The snake (22-dotfilm.js via 20-hero.js) still finds three .bx-card with a .bx-gauge and adds .bx-on (fails soft without). */
  var REACH = [.13, .68, 1];
  function pickHTML(f, it, slot, max) {
    var unl = /unlimited/i.test(it.data), n = unl ? 10 : Math.max(1, Math.round(gb(it.data) / max * 10)), big, i, g = '';
    if (unl) big = '<span class="bx-big bx-word num">' + esc(low(it.valid)) + '</span>';
    else { var m = /([\d.]+)\s*(GB|MB)/i.exec(it.data); big = '<span class="bx-big num"><b>' + esc(m[1]) + '</b><small>' + esc(m[2].toUpperCase()) + '</small></span>'; }
    for (i = 0; i < 10; i++) g += '<i' + (i < n ? ' class="on"' : '') + ' style="--i:' + i + '"></i>';
    var say = (unl ? 'Unlimited data, ' : it.data + ', ') + low(it.valid) + (it.mins ? ', ' + low(it.mins) : '') + (it.sms ? ', ' + it.sms : '') + ', D' + it.price;
    return '<li class="bx-card" style="--n:' + n + '"><button class="bx-pick" type="button" data-slot="' + slot + '" aria-pressed="false" aria-label="' + esc(say) + '">' + big +
      '<span class="bx-price price"><small>D</small>' + esc(it.price) + '</span><span class="bx-days">' + esc(unl ? 'unlimited' : low(it.valid)) + '</span>' +
      '<span class="bx-gauge' + (unl ? ' bx-all' : '') + '" aria-hidden="true">' + g + '</span></button></li>';
  }

  /* ---- THE NIGHT MAP ---- */
  function nightMap(box) {
    var cv = box && box.querySelector('.bx-map'); if (!cv || !cv.getContext) return null;
    var ctx = cv.getContext('2d'), geo = null, L = [], T0 = [], TW = {}, orbS = null, spW = null, spB = null, unlit = d.createElement('canvas');
    var cw = 0, ch = 0, dpr = 1, front = 0, goal = 0, ph = 'rest', pt = 0, run0 = 0, runD = 1, bj = [0, 0], orb = [0, 0], fam = '', t = 0, lt = 0, sleepy = 0;
    var calm = QC.reduced || QC.still, ffam = (W.getComputedStyle(sec).fontFamily || 'sans-serif');
    function spr(c1, c2) {                                            // a lamp: white-hot core, coloured halo (drawn once)
      var s = d.createElement('canvas'); s.width = s.height = 32; var g = s.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      r.addColorStop(0, 'rgba(255,252,244,1)'); r.addColorStop(.1, 'rgba(255,246,230,.95)'); r.addColorStop(.2, c1); r.addColorStop(.48, c2); r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r; g.fillRect(0, 0, 32, 32); return s;
    }
    spW = spr('rgba(255,196,120,.75)', 'rgba(250,141,37,.2)'); spB = spr('rgba(150,200,255,.7)', 'rgba(60,140,230,.18)');
    function proj(lon, lat) { var x = (lon + 15.3) * .973, y = -(lat - 13.45), A = -.34; return [x * Math.cos(A) - y * Math.sin(A), x * Math.sin(A) + y * Math.cos(A)]; }
    function inside(x, y, ring) { var c = false; for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) { var a = ring[i], b = ring[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
    function prep(g) {
      geo = g; var ring = g.country[0], i, lo0 = 99, lo1 = -99, la0 = 99, la1 = -99;
      ring.forEach(function (p) { lo0 = Math.min(lo0, p[0]); lo1 = Math.max(lo1, p[0]); la0 = Math.min(la0, p[1]); la1 = Math.max(la1, p[1]); });
      var span = lo1 - lo0, st = (QC.touch || W.innerWidth < 700) ? .034 : .022, k = 0;
      for (var lo = lo0; lo <= lo1; lo += st) for (var la = la0; la <= la1; la += st * .8) {
        var x = lo + (rnd(k * 3.1) - .5) * st * .9, y = la + (rnd(k * 5.7) - .5) * st * .7; k++;
        if (inside(x, y, ring)) L.push({ p: proj(x, y), r: (x - lo0) / span, s: .75 + rnd(k * 1.3) * .6, hot: rnd(k * 2.9) < .08, ph: rnd(k * 4.1) * 6.28, sp: .6 + rnd(k * 7.7) * 1.6, b: 0 });
      }
      g.river.forEach(function (line) { for (i = 1; i < line.length; i++) { var a = line[i - 1], b = line[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .016)); for (var q = 0; q < n; q++) { var u = q / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (x < lo0 || x > lo1 - .02) continue; k++; L.push({ p: proj(x, y), r: (x - lo0) / span, s: .55 + rnd(k) * .35, hot: false, ph: rnd(k * 3.3) * 6.28, sp: 1 + rnd(k * 1.9), b: 1 }); } } });
      L.sort(function (a, b) { return a.r - b.r; });
      Object.keys(g.towns).forEach(function (n) { var c = g.towns[n]; T0.push({ n: n, p: proj(c[0], c[1]), r: (c[0] - lo0) / span }); });
      bjR = (g.towns.Banjul[0] - lo0) / span;
      var os = d.createElement('canvas'), ox = 1e9, oy = 1e9, mx = -1e9, my = -1e9; g.orb.forEach(function (o) { ox = Math.min(ox, o[0]); oy = Math.min(oy, o[1]); mx = Math.max(mx, o[0]); my = Math.max(my, o[1]); });
      orbS = { pts: g.orb.map(function (o) { return [(o[0] - ox) / (mx - ox) - .5, (o[1] - oy) / (my - oy) - .5, o[2]]; }) };
      size();
    }
    var bjR = .08, X0 = 0, Y0 = 0, SC = 1;
    function scr(p) { return [X0 + p[0] * SC, Y0 + p[1] * SC]; }
    function size() {
      var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
      dpr = Math.min(W.devicePixelRatio || 1, 2); cw = Math.round(w * dpr); ch = Math.round(h * dpr); cv.width = cw; cv.height = ch; unlit.width = cw; unlit.height = ch;
      if (!geo) return;
      var a = 1e9, b = 1e9, c = -1e9, e = -1e9; L.forEach(function (l) { a = Math.min(a, l.p[0]); b = Math.min(b, l.p[1]); c = Math.max(c, l.p[0]); e = Math.max(e, l.p[1]); });
      var pw = w * .92, phh = h * .74; SC = Math.min(pw / (c - a), phh / (e - b)); X0 = (w - (c - a) * SC) / 2 - a * SC; Y0 = h * .2 + (phh - (e - b) * SC) / 2 - b * SC;
      L.forEach(function (l) { l.x = X0 + l.p[0] * SC; l.y = Y0 + l.p[1] * SC; });
      T0.forEach(function (o) { var q = scr(o.p); o.x = q[0]; o.y = q[1]; if (o.n === 'Banjul') bj = q; });
      orb = [w * .86, Math.max(26, h * .1)];
      var u = unlit.getContext('2d'); u.setTransform(dpr, 0, 0, dpr, 0, 0); u.clearRect(0, 0, w, h);
      L.forEach(function (l) { u.fillStyle = l.b ? 'rgba(90,150,225,.34)' : 'rgba(150,176,215,.3)'; u.beginPath(); u.arc(l.x, l.y, l.b ? .8 : 1.05, 0, 6.283); u.fill(); });
      draw();
    }
    function ease(x) { return 1 - Math.pow(1 - x, 3); }
    function fire(r) {
      goal = r; if (calm) { front = r; ph = 'rest'; draw(); return; }
      ph = front > .01 ? 'out' : 'beam'; pt = 0; wake();
    }
    function step(dt) {
      pt += dt;
      if (ph === 'out') { front = Math.max(0, front - dt * 4.5); if (front <= 0) { ph = 'beam'; pt = 0; } }
      else if (ph === 'beam') { if (pt >= .42) { ph = 'run'; pt = 0; run0 = bjR; runD = .45 + 1.25 * goal; } }
      else if (ph === 'run') { front = run0 + (goal - run0) * ease(Math.min(1, pt / runD)); if (pt >= runD + .5) ph = 'rest'; }
    }
    function draw() {
      if (!cw) return; var w = cw / dpr, h = ch / dpr, i;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, cw, ch); ctx.drawImage(unlit, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'lighter';
      var fe = .035, lim = front + fe;
      for (i = 0; i < L.length; i++) {
        var l = L[i]; if (l.r > lim) break;
        var a = Math.min(1, (front + fe - l.r) / fe), edge = Math.max(0, 1 - (front - l.r) / .05) * (ph === 'run' ? 1 : 0);
        var tw = calm ? .9 : .7 + .3 * Math.sin(t * l.sp + l.ph), sz = (l.hot ? 7 : 4.6) * l.s * (1 + edge * .8);
        ctx.globalAlpha = Math.min(1, a * tw * (l.hot ? 1 : .72) + edge * .4);
        ctx.drawImage(l.b ? spB : spW, l.x - sz / 2, l.y - sz / 2, sz, sz);
      }
      // the orb, breathing, top right: the source of the beam
      if (orbS) {
        var R = Math.min(26, w * .066), br = .78 + .22 * Math.sin(t * 1.6) + (ph === 'beam' ? .5 : 0);
        for (i = 0; i < orbS.pts.length; i++) { var o = orbS.pts[i], s2 = 4.2 * R / 30 * (o[2] / 2); ctx.globalAlpha = Math.min(1, .85 * br); ctx.drawImage(spW, orb[0] + o[0] * 2 * R - s2 * .85, orb[1] + o[1] * 2 * R - s2 * .85, s2 * 1.7, s2 * 1.7); }
      }
      // the beam: the orb to Banjul, then the strike ring
      if (ph === 'beam' || (ph === 'run' && pt < .5)) {
        var hd = ph === 'beam' ? ease(Math.min(1, pt / .42)) : 1, fade = ph === 'run' ? 1 - pt / .5 : 1, cx = bj[0] + (orb[0] - bj[0]) * .15, cy = Math.min(orb[1], bj[1]) - 40;
        var tl = Math.max(0, hd - .45);
        ctx.globalAlpha = fade; ctx.lineCap = 'round';
        [[7, 'rgba(250,141,37,.22)'], [2, 'rgba(255,226,190,.95)']].forEach(function (s) {
          ctx.lineWidth = s[0]; ctx.strokeStyle = s[1]; ctx.beginPath();
          for (var q = 0; q <= 24; q++) { var u = tl + (hd - tl) * q / 24, v = 1 - u, x = v * v * orb[0] + 2 * v * u * cx + u * u * bj[0], y = v * v * orb[1] + 2 * v * u * cy + u * u * bj[1]; if (q) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
        });
        if (ph === 'run') { var rr = 4 + 52 * ease(pt / .5); ctx.globalAlpha = fade; ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,206,140,.9)'; ctx.beginPath(); ctx.ellipse(bj[0], bj[1], rr, rr * .45, 0, 0, 6.283); ctx.stroke(); }
      }
      // the towns ride the light
      ctx.globalCompositeOperation = 'source-over'; ctx.font = '600 12px ' + ffam; ctx.textBaseline = 'bottom'; ctx.shadowColor = 'rgba(0,10,25,.95)'; ctx.shadowBlur = 4;
      for (i = 0; i < T0.length; i++) {
        var tn = T0[i]; if (tn.n === 'Brikama' || (tn.n === 'Janjanbureh' && front > .97)) continue; var ta = Math.max(0, Math.min(1, (front - tn.r) / .03)); if (!ta) continue;
        ctx.globalAlpha = ta * .92; ctx.fillStyle = '#FFF3E2'; ctx.textAlign = tn.n === 'Basse' ? 'right' : 'left'; ctx.fillText(tn.n, tn.x + (tn.n === 'Basse' ? -4 : 5), tn.y - 6);
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
    function frame(now) {
      var dt = lt ? Math.min(.05, (now - lt) / 1000) : .033; lt = now; t += dt;
      if (ph !== 'rest') step(dt);
      draw();
    }
    function wake() { if (!calm && !loopOn) { loopOn = 1; QC.loop(box, frame, { fps: 30 }); } }
    var loopOn = 0;
    if ('ResizeObserver' in W) new ResizeObserver(size).observe(box); else W.addEventListener('resize', size);
    fetch('assets/32-bundles-map.json').then(function (r) { return r.json(); }).then(prep).then(function () { if (goal) { var g0 = goal; front = 0; fire(g0); } }).catch(function () { /* the picks still work, no map */ });
    size(); if (!calm) wake();
    return { fire: fire, state: function () { return { ph: ph, front: front, goal: goal, n: L.length }; } };
  }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  QC.ready(function () {
    var list = $('#bx-cards'), note = $('#bx-note'), tabs = $$('.bx-fam'), thumb = $('.bx-thumb'), row = $('.bx-fams'), cur = 'ultimate', busy = 0, seen = false;
    var now = $('#bx-now'), dial = $('#bx-dial'), map = nightMap($('.bx-night')), slot = 1, shown = false;
    $$('.bx-gauge i').forEach(function (e, j) { e.style.setProperty('--i', j % 10); });
    W.__bx = { map: function () { return map && map.state(); }, pick: function (s) { select(s); } };

    function place() {
      var t = sec.querySelector('.bx-fam[aria-selected="true"]'); if (!t || !thumb) return;
      thumb.style.width = t.offsetWidth + 'px'; thumb.style.transform = 'translate3d(' + t.offsetLeft + 'px,0,0)';
    }
    function light() { $$('.bx-card').forEach(function (c) { c.classList.add('bx-on'); }); }
    function select(s, quiet) {
      var f = fam(cur), it = f.items[f.show[s]]; if (!it) return; slot = s;
      $$('.bx-pick').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-slot') === s ? 'true' : 'false'); });
      var unl = /unlimited/i.test(it.data), bits = [unl ? 'Unlimited data' : it.data.replace(/(\d)(GB|MB)/i, '$1 $2'), low(it.valid)];
      if (it.mins) bits.push(low(it.mins)); if (it.sms) bits.push(it.sms);
      if (now) now.innerHTML = '<b>' + esc(bits[0]) + '</b> &middot; ' + bits.slice(1).map(esc).join(' &middot; ');
      if (dial) { dial.href = tel(f.code); dial.setAttribute('aria-label', 'Dial ' + f.code + ' ' + f.then + ', for ' + bits.join(', ') + ', D' + it.price); dial.innerHTML = PHONE + '<span>Dial <b>' + esc(f.code) + '</b></span><small>' + esc(f.then) + ' &middot; D' + esc(it.price) + '</small>'; }
      if (map && shown) map.fire(REACH[s]);
      if (!quiet) QC.sfx('tap');
    }
    function draw(k) {
      var f = fam(k), max = 0;
      f.show.forEach(function (i) { var v = gb(f.items[i].data); if (v > max) max = v; });
      list.innerHTML = f.show.map(function (i, s) { return pickHTML(f, f.items[i], s, max || 1); }).join('');
      list.setAttribute('aria-label', f.name + ': ' + f.kind);
      if (note) note.textContent = f.note || '';
    }
    function pick(k, quiet) {
      if (k === cur) return; cur = k;
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-fam') === k ? 'true' : 'false'); }); place();
      if (!quiet) QC.sfx('tap');
      if (QC.reduced || QC.still) { draw(k); light(); select(fam(k).hi, true); return; }
      clearTimeout(busy); list.classList.add('bx-swap');
      busy = setTimeout(function () { draw(k); void list.offsetWidth; list.classList.remove('bx-swap'); select(fam(k).hi, true); setTimeout(light, 60); }, 220);
    }
    list.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.bx-pick'); if (b) select(+b.getAttribute('data-slot')); });
    tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.getAttribute('data-fam')); }); });
    if (row) row.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(d.activeElement); if (i < 0) return;
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9; if (j === -9) return;
      j = (j + tabs.length) % tabs.length; tabs[j].focus(); pick(tabs[j].getAttribute('data-fam')); e.preventDefault();
    });
    place(); W.addEventListener('resize', place);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(place);
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-bd-fam]'); if (!a) return;
      var k = a.getAttribute('data-bd-fam'); if (sec.querySelector('.bx-fam[data-fam="' + k + '"]')) pick(k, true);
    });
    // the first light: the beam fires the first time the night map is in sight (at once under reduced motion / #still)
    QC.inview($('.bx-night'), function (v) { if (v && !shown) { shown = true; if (map) map.fire(REACH[slot]); } }, '0px 0px -25% 0px');
    if (QC.reduced || QC.still) light();
    else QC.inview(list, function (v) { if (v && !seen) { seen = true; if (d.documentElement.classList.contains('df-snake')) W.setTimeout(light, 2600); else light(); } }, '0px 0px -18% 0px');
    if (W.Afford && W.Afford.tap && !QC.still) W.Afford.tap(tabs, { id: 'bx-fams', ghost: false, gap: 180, watch: row });

    // the whole list, in the sheet
    var all = d.getElementById('bd-all');
    if (all) {
      var h = '';
      FAMILIES.forEach(function (f) {
        h += '<div class="bx-fam-b"><h4>' + esc(f.name) + '</h4><p class="bx-fk">' + esc(f.kind) + '</p>' +
          '<a class="bx-code" href="' + tel(f.code) + '">' + PHONE.replace('<svg', '<svg width="17" height="17"') + 'Dial ' + esc(f.code) + ' <small>' + esc(f.then) + '</small></a>';
        if (f.head) {
          h += '<table><thead><tr>' + f.head.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>';
          f.items.forEach(function (it) {
            var c = f.head.length === 5 ? [it.data, it.mins, it.sms, it.valid] : [[it.data, it.mins, it.sms].filter(Boolean).join(' + '), it.valid];
            h += '<tr><td>D' + esc(it.price) + '</td>' + c.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>';
          });
          h += '</tbody></table>';
        } else {
          h += '<ul class="bx-grid">' + f.items.map(function (it) { return '<li><span>' + esc(it.data) + '</span><b>D' + esc(it.price) + '</b></li>'; }).join('') + '</ul>';
          h += '<p class="bx-ff">' + esc((f.foot ? f.foot + ' ' : '') + NOVALID) + '</p>';
        }
        h += '</div>';
      });
      all.innerHTML = h;
    }
  });
})(window);

/* 70-shops.js - SHOPS AND COVERAGE (prefix sh-). The shops, their numbers and their links live in parts/70-shops.html
   (the list rows are the one source; the card and the dots read from them). Nothing here follows the scroll:
   the maps only START drawing when they come on screen (QC.inview adds .sh-go; the drawing itself is CSS). */
(function (W) {
  'use strict';
  var QC = W.QC, d = document;
  if (!QC) return;

  if (W.QSound && QSound.define) {
    QSound.define('sh-pin', function (k, t, o) {          // a pin dropped on the map: a soft pop and one small bell
      k.osc(t, 'sine', 500, 840, 0.07, 0.003, 0.22, 0.12, o.pan || 0);
      k.bell(t + 0.05, 1318.5, 0.09, 1.1, o.pan || 0);
    });
    QSound.define('sh-fold', function (k, t, o) {         // a list unfolding: paper, then one low note (higher when it closes)
      k.noise(t, 0.09, 'bandpass', 1400, 2600, 1.2, 0.07, 0.01);
      k.osc(t + 0.02, 'sine', o.up ? 392 : 523, o.up ? 523 : 392, 0.12, 0.006, 0.12, 0.14);
    });
    QSound.define('sh-ink', function (k, t) {             // the line being drawn: one long quiet stroke, left to right
      k.noise(t, 0.8, 'bandpass', 800, 2400, 0.9, 0.06, 0.3, -0.35);
      k.noise(t + 0.3, 0.75, 'bandpass', 1300, 3000, 1.1, 0.045, 0.3, 0.35);
    });
  }

  QC.ready(function () {
    var sec = d.getElementById('shops'); if (!sec) return;
    var maps = [].slice.call(sec.querySelectorAll('.sh-map'));
    var dots = [].slice.call(sec.querySelectorAll('.sh-dot'));
    var rows = [].slice.call(sec.querySelectorAll('.sh-row'));
    var card = sec.querySelector('.sh-card'), zoom = sec.querySelector('.sh-zoom');
    var list = sec.querySelector('.sh-list'), accs = [].slice.call(sec.querySelectorAll('.sh-acc')), groups = [].slice.call(sec.querySelectorAll('.sh-group'));
    if (!card) return;
    var el = {
      k: card.querySelector('.sh-k'), n: card.querySelector('.sh-card-n'), a: card.querySelector('.sh-card-a'),
      call: card.querySelector('.sh-call'), num: card.querySelector('.sh-num'), dir: card.querySelector('.sh-dir'), tip: card.querySelector('.sh-tip')
    };
    // the head office is what the card shows first: keep it as written in the page
    var HQ = { id: 'hq', kind: el.k.textContent, name: el.n.textContent, addr: el.a.textContent, tel: el.call.getAttribute('href'), num: el.num.textContent, dir: el.dir.getAttribute('href'), g: 'c' };
    var cur = 'hq';

    function info(id) {
      if (id === 'hq') return HQ;
      for (var i = 0; i < rows.length; i++) if (rows[i].getAttribute('data-id') === id) {
        var r = rows[i], t = r.querySelector('.sh-row-t'), dr = r.querySelector('.sh-row-d'), g = r.parentNode.parentNode;
        return { id: id, kind: r.getAttribute('data-kind'), name: 'QCell ' + r.querySelector('.sh-row-n').textContent, addr: r.getAttribute('data-addr'),
          tel: t.getAttribute('href'), num: t.textContent, dir: dr.getAttribute('href'), g: g.getAttribute('data-g') };
      }
      return null;
    }
    /* the two areas fold: a tap on a head opens or closes its list (the other stays as it is) */
    function fold(group, open) {
      group.classList.toggle('sh-group-cur', open);
      var b = group.querySelector('.sh-acc'); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
      QC.measure();                                         // the page changed height: every scene below re-measures
    }
    function select(id, how) {
      var s = info(id); if (!s) return;
      for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('sh-sel', dots[i].getAttribute('data-id') === id);
      for (var j = 0; j < rows.length; j++) rows[j].classList.toggle('sh-row-sel', rows[j].getAttribute('data-id') === id);
      if (zoom) zoom.classList.toggle('sh-hot', s.g === 'c');
      if (id !== cur) {
        el.k.textContent = s.kind; el.n.textContent = s.name; el.a.textContent = s.addr; el.num.textContent = s.num;
        el.call.setAttribute('href', s.tel); el.dir.setAttribute('href', s.dir); if (el.tip) el.tip.setAttribute('href', s.dir);
        card.classList.remove('sh-swap'); void card.offsetWidth; card.classList.add('sh-swap');
        cur = id;
      }
      if (how) QC.sfx('sh-pin', { pan: how.pan || 0 });
    }

    // a tap on a dot, or anywhere on a map (the nearest dot within a thumb's reach)
    function nearest(frame, ev) {
      var r = frame.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, best = null, bd = 46 * 46;
      var ds = frame.querySelectorAll('.sh-dot');
      for (var i = 0; i < ds.length; i++) {
        var dx = ds[i].offsetLeft + ds[i].offsetWidth / 2 - x, dy = ds[i].offsetTop + ds[i].offsetHeight / 2 - y, q = dx * dx + dy * dy;
        if (q < bd) { bd = q; best = ds[i]; }
      }
      return { dot: best, pan: r.width ? (x / r.width) * 1.2 - 0.6 : 0 };
    }
    [].forEach.call(sec.querySelectorAll('.sh-frame'), function (frame) {
      frame.addEventListener('click', function (ev) {
        var hit = ev.target.closest ? ev.target.closest('.sh-dot') : null;
        if (hit && !ev.clientX && !ev.clientY) { select(hit.getAttribute('data-id'), { pan: 0 }); return; }   // a keyboard / assistive click
        var n = nearest(frame, ev);
        if (n.dot || hit) select((n.dot || hit).getAttribute('data-id'), { pan: n.pan });
      });
    });
    dots.forEach(function (b) { b.setAttribute('data-quiet', ''); });
    rows.forEach(function (r) {
      r.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('a')) return; select(r.getAttribute('data-id'), 'list'); });
      if (!QC.touch) r.addEventListener('mouseenter', function () { select(r.getAttribute('data-id'), null); });
    });
    accs.forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.closest('.sh-group'), open = !g.classList.contains('sh-group-cur'); fold(g, open); QC.sfx('sh-fold', { up: open });
        if (open && AF && !g.afd) { g.afd = 1; AF.tap(g.querySelectorAll('.sh-row-d'), { id: 'sh-rows-' + (g.getAttribute('data-g') || ''), gap: 90, max: 8, at: [.5, .5], still: 250, share: .3, watch: g }); }   // the pins of its rows: each opens Google Maps
      });
    });
    /* THE SITE TELLS YOU WHAT TO DO (law 45, Afford): «on the Google Map, people also won't know if they click it, Google Map will open». The dots of the
       map light one after another with a ghost tap on the first (they are buttons, not a drawing); the Directions button says what it does; the two
       area heads read as things that open. Each ends on the first tap. */
    var AF = (!QC.still && W.Afford) ? W.Afford : null;
    if (AF) {
      var first = maps[0] ? [].slice.call(maps[0].querySelectorAll('.sh-dot')) : [];
      if (first.length) AF.tap(first, { id: 'sh-dots', gap: 120, at: [.5, .5], watch: maps[0].querySelector('.sh-frame') || maps[0], when: function () { return maps[0].classList.contains('sh-go'); }, still: 900 });
      if (el.dir) AF.tap([el.dir].concat(el.tip ? [el.tip] : []), { id: 'sh-dir', at: [.5, .5], share: .9, max: 1 });   // the words are the .sh-tip line under it
      if (accs.length) AF.tap(accs, { id: 'sh-accs', ghost: false, gap: 220 });
    }
    if (list && accs.length) list.classList.add('sh-folds');

    // depth: the Customer Care front drifts behind its pane of glass (transform only)
    var shot = sec.querySelector('.sh-shot'), pic = shot && shot.querySelector('img');
    if (pic && !QC.reduced) QC.through(shot, function (p) { pic.style.transform = 'translate3d(0,' + ((p - .5) * 40).toFixed(1) + 'px,0)'; });

    // the drawing starts when a map is really on screen
    var sung = false;
    maps.forEach(function (m) {
      if (QC.still || QC.reduced) { m.classList.add('sh-go'); return; }
      var io = QC.inview(m, function (v) {
        if (!v) return;
        m.classList.add('sh-go');
        if (!sung) { sung = true; QC.sfx('sh-ink'); }
        if (io) io.disconnect();
      }, '0px 0px -16% 0px');
    });
  });
})(window);

/* 111 DOT SIGNBOARD (1207i): every dot is a small lamp (Dot Light); the lit ones spell 111, a ring rolls out from the middle
   every few seconds like a call ringing, lifting the dots it passes. Draws only while on screen; reduced motion = one still frame. */
(function (W) {
  'use strict';
  var QC = W.QC, d = document;
  function go() {
    var c = d.querySelector('.sh-sign-c'); if (!c) return;
    var g = c.getContext('2d'), COLS = 25, ROWS = 11;
    var ONE = ['.##.', '###.', '.##.', '.##.', '.##.', '.##.', '####'];
    var lit = {}, x0 = Math.floor((COLS - 16) / 2), y0 = 2;
    for (var n = 0; n < 3; n++) for (var r = 0; r < 7; r++) for (var k = 0; k < 4; k++)
      if (ONE[r][k] === '#') lit[(x0 + n * 6 + k) + ',' + (y0 + r)] = 1;
    var dpr = 1, cw = 0, ch = 0, cell = 0, still = !QC || QC.reduced || QC.still, t0 = 0;
    /* 1209 COOL: the glows are two sprites painted once (no gradient made per dot per frame), drawn at 30 fps, only on screen (QC.loop) */
    function sprite(st) { var s = d.createElement('canvas'); s.width = s.height = 64; var x = s.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (var i = 0; i < st.length; i++) r.addColorStop(st[i][0], st[i][1]); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return s; }
    var HALO = sprite([[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,214,170,.48)'], [1, 'rgba(242,101,41,0)']]);
    var GLOW = sprite([[0, 'rgba(255,235,210,1)'], [1, 'rgba(255,235,210,0)']]);
    function size() {
      var w = c.clientWidth; if (!w || w === cw) return;
      dpr = Math.min(W.devicePixelRatio || 1, (W.QC && W.QC.touch) ? 1.5 : 2);
      cw = w; ch = cw * ROWS / COLS; cell = cw / COLS;
      c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame(now) {
      if (!cw) { size(); if (!cw) return; }
      if (!t0) t0 = now;
      var t = still ? 1.15 : (now - t0) / 1000;
      g.globalAlpha = 1; g.clearRect(0, 0, cw, ch);
      var cx = COLS / 2 - .5, cy = ROWS / 2 - .5, period = 2.6, maxR = Math.hypot(cx, cy) + 3;
      var r1 = ((t % period) / period) * maxR, r2 = (((t + period / 2) % period) / period) * maxR;
      var fade1 = 1 - r1 / maxR, fade2 = 1 - r2 / maxR;
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
        var dist = Math.hypot((x - cx), (y - cy) * 1.1);
        var w1 = Math.exp(-Math.pow((dist - r1) / 1.1, 2)) * fade1, w2 = Math.exp(-Math.pow((dist - r2) / 1.1, 2)) * fade2 * .55;
        var wave = Math.min(1, w1 + w2), px = (x + .5) * cell, py = (y + .5) * cell, on = lit[x + ',' + y];
        if (on) {
          var tw = .88 + .12 * Math.sin(t * 2.2 + x * .7 + y * 1.3), R = cell * (0.9 + wave * .35);
          g.globalAlpha = Math.min(1, .5 * tw + wave * .3); g.drawImage(HALO, px - R, py - R, R * 2, R * 2);
          g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,' + (.92 * tw + .08) + ')';
          g.beginPath(); g.arc(px, py, cell * .26, 0, 6.2832); g.fill();
        } else {
          var a = .09 + wave * .5, rr = cell * (.1 + wave * .08);
          if (wave > .05) { var hr = cell * .5; g.globalAlpha = wave * .28; g.drawImage(GLOW, px - hr, py - hr, hr * 2, hr * 2); g.globalAlpha = 1; }
          g.fillStyle = 'rgba(255,255,255,' + a + ')';
          g.beginPath(); g.arc(px, py, rr, 0, 6.2832); g.fill();
        }
      }
      g.globalAlpha = 1;
    }
    size(); frame(performance.now());
    W.addEventListener('resize', function () { var w = cw; size(); if (still && cw !== w) frame(performance.now()); });   // a toolbar sliding (same width) never reallocates the canvas
    if (still) return;
    QC.loop(c, frame, { fps: 30, margin: '60px' });
  }
  if (QC && QC.ready) QC.ready(go); else if (d.readyState !== 'loading') go(); else d.addEventListener('DOMContentLoaded', go);
})(window);

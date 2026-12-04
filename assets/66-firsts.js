/* 66-firsts.js - FIRSTS: the pinned horizontal timeline (prefix fi-). The copy lives in parts/66-firsts.html.
   One value drives the scene: p from QC.pin. The track slides sideways (translate3d), the ORANGE dot runs ahead to the next
   milestone and lights its card, the three GREY dots (the others) leave late and stop a little behind it. Transform and opacity only. */
(function (W) {
  'use strict';
  var QC = W.QC, d = document;
  if (!QC) return;

  if (W.QSound && QSound.define) {
    // a soft glass bell as the orange dot reaches a first (one per milestone, a step higher each time)
    QSound.define('fi-bell', function (k, t, o) {
      var f = o.f || 880;
      k.bell(t, f, 0.2, 1.5, o.pan || 0);
      k.bell(t + 0.085, f * 1.5, 0.09, 1.9, -(o.pan || 0));
      k.noise(t, 0.05, 'bandpass', 3200, 2200, 1.4, 0.035, 0.004);
    });
  }
  var NOTES = [659.3, 740, 880, 987.8, 1108.7, 1318.5, 1480, 1760];

  QC.ready(function () {
    var sec = d.getElementById('firsts'); if (!sec) return;
    var move = sec.querySelector('.fi-move'), cards = [].slice.call(sec.querySelectorAll('.fi-card')), N = cards.length;
    var oDot = sec.querySelector('.fi-o'), greys = [].slice.call(sec.querySelectorAll('.fi-g')), fill = sec.querySelector('.fi-fill');
    var cur = sec.querySelector('.fi-cur'), hint = sec.querySelector('.fi-hint');
    if (!move || N < 2 || !oDot || !fill) return;
    var fols = cards.map(function (c) { return c.querySelector('.fi-fol'); });

    var HOLD_A = 0.035, HOLD_B = 0.9;              // p before the first move / after the last card has landed
    var LEAD = 0.3;                                // the orange dot reaches the next milestone at 30% of a step, as the track turns to it
    var GAP = [26, 46, 66];                        // px each grey dot rests behind the orange one
    var TURN = 0.3, HYS = 0.03;                    // the track turns to the next card at 30% of a step (a little before the orange dot lands on it)
    var step = 1, fillW = 1, maxShift = 1, dirty = true, lit = -2, fol = -2, shown = -1, lastP = 0, armed = false, bellT = 0, T = 0, lastX = null;
    var clamp = QC.clamp, ease = QC.ease;

    function measure() {
      step = cards[1].offsetLeft - cards[0].offsetLeft || 1;
      fillW = fill.offsetWidth || 1;
      var big = step > 420; GAP = big ? [34, 60, 86] : [26, 46, 66];
      // a phone shows one card per step, so the track travels card by card; a wide screen shows two or three, so the track
      // stops when the last card reaches the right edge and the dots finish the walk on a standing line
      var cw = cards[0].offsetWidth, avail = (move.parentNode.offsetWidth || W.innerWidth) - 2 * cards[0].offsetLeft;
      maxShift = (N - 1) * step;
      if (avail > 1.5 * step) maxShift = Math.max(0, Math.min(maxShift, (N - 1) * step + cw - avail));
      dirty = false;
    }
    function setLit(n) {
      if (n === lit) return;
      for (var i = 0; i < N; i++) cards[i].classList.toggle('fi-lit', i <= n);
      if (armed && n > lit && n > 0) {
        var now = performance.now();
        if (now - bellT > 160) { bellT = now; QC.sfx('fi-bell', { f: NOTES[n % NOTES.length], pan: -0.25 + 0.5 * (n / (N - 1)), gain: 0.9 }); }
      }
      lit = n;
    }
    function setFol(n) {
      if (n === fol) return;
      for (var i = 0; i < N; i++) if (fols[i]) fols[i].classList.toggle('fi-fol-on', i <= n);
      fol = n;
    }

    function render(p) {
      if (dirty) measure();
      lastP = p;
      var u = clamp((p - HOLD_A) / (HOLD_B - HOLD_A), 0, 1) * (N - 1);
      var i = Math.min(N - 2, Math.floor(u)), f = u - i;
      var fs = f - 0.5 * Math.sin(6.2832 * f) / 6.2832;         // each card rests a moment where it lands
      /* the track rests on a WHOLE card at every scroll position: it turns card by card, on a clock (a CSS transition), when the
         scroll crosses a threshold. The page's own scroll is never touched; the dots still follow the scroll */
      var up = clamp(Math.floor(u - (TURN + HYS)) + 1, 0, N - 1), dn = clamp(Math.floor(u - (TURN - HYS)) + 1, 0, N - 1);
      if (up > T) T = up; else if (dn < T) T = dn;
      var end = ease.out(clamp((p - HOLD_B) / (1 - HOLD_B), 0, 1)) * 0.24;   // after the last first the leader keeps going
      var o = i + ease.out(clamp(fs / LEAD, 0, 1)) + end;       // the orange dot, in cards
      var x = -Math.min(T * step, maxShift); if (x !== lastX) { lastX = x; move.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)'; }
      oDot.style.transform = 'translate3d(' + (o * step).toFixed(1) + 'px,0,0)';
      fill.style.transform = 'scaleX(' + clamp(o * step / fillW, 0, 1).toFixed(4) + ')';
      var last = 0;
      for (var k = 0; k < greys.length; k++) {
        var m = ease.inOut(clamp((fs - 0.4 - 0.075 * k) / 0.5, 0, 1));
        if (k === greys.length - 1) last = m;
        greys[k].style.transform = 'translate3d(' + ((i + m) * step - GAP[k]).toFixed(1) + 'px,0,0)';
      }
      setLit(Math.max(Math.floor(o + 0.04), T));               // the card the track rests on is always lit
      setFol(i + (last > 0.96 ? 1 : 0));
      var n = T + 1;
      if (n !== shown) { shown = n; if (cur) cur.textContent = n; }
      if (hint) hint.classList.toggle('fi-hint-off', p > 0.12);
    }

    QC.pin(sec, render);
    armed = true;
    W.addEventListener('resize', function () { dirty = true; });
    W.addEventListener('load', function () { dirty = true; render(lastP); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { dirty = true; render(lastP); });
  });
})(window);

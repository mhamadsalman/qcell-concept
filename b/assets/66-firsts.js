/* 66-firsts.js - FIRSTS: the horizontal timeline (prefix fi-). The copy lives in parts/66-firsts.html.
   NO HALF STATES (law 7g). Two clocks, never the scroll position:
   1. THE ENTRANCE (QC.play, entered once about half the scene is in sight): the line fills, the ORANGE dot comes in and lands on the first
      milestone, its card lights, the three GREY dots (the others) arrive late and stop a little behind it. Rest frame: card 1 of 7, lit.
   2. THE TOUR: once the entrance has landed, the timeline plays itself through on a clock, one card every 1.1 s (the dot leading, the grey dots
      following), to the last card, and rests there. A visitor who only scrolls down sees all seven. A touch on the cards or an arrow stops the tour.
   3. THE CARDS: a native sideways swipe with scroll-snap (always a whole card) or the two arrows, for anyone who wants to go back. When the card in sight changes, the orange
      dot runs ahead to its milestone and the grey dots follow, on CSS transitions (66-firsts.css). Transform and opacity only. */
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
    var view = sec.querySelector('.fi-view'), cards = [].slice.call(sec.querySelectorAll('.fi-card')), N = cards.length;
    var oDot = sec.querySelector('.fi-o'), greys = [].slice.call(sec.querySelectorAll('.fi-g')), fill = sec.querySelector('.fi-fill');
    var cur = sec.querySelector('.fi-cur'), hint = sec.querySelector('.fi-hint'), prev = sec.querySelector('.fi-prev'), next = sec.querySelector('.fi-next');
    if (!view || N < 2 || !oDot || !fill) return;
    var fols = cards.map(function (c) { return c.querySelector('.fi-fol'); });

    var GAP = [26, 46, 66];                        // px each grey dot rests behind the orange one
    var step = 1, fillW = 1, dirty = true, idx = 0, lit = -2, ready = false, V = 0, bellT = 0, folT = 0, moved = false;
    var clamp = QC.clamp, ease = QC.ease;

    function measure() {
      step = cards[1].offsetLeft - cards[0].offsetLeft || 1;
      fillW = fill.offsetWidth || 1;
      GAP = step > 420 ? [34, 60, 86] : [26, 46, 66];
      dirty = false;
    }
    function bell(n) {
      var now = performance.now();
      if (now - bellT > 160) { bellT = now; QC.sfx('fi-bell', { f: NOTES[n % NOTES.length], pan: -0.25 + 0.5 * (n / (N - 1)), gain: 0.9 }); }
    }
    function setLit(n, sound) {
      if (n === lit) return;
      for (var i = 0; i < N; i++) cards[i].classList.toggle('fi-lit', i <= n);
      if (sound && n > lit && n >= 0) bell(n);
      lit = n;
    }
    function setFol(n) { for (var i = 0; i < N; i++) if (fols[i]) fols[i].classList.toggle('fi-fol-on', i <= n); }
    function place(n) {                                           // the dots at milestone n (the CSS transitions carry them there)
      oDot.style.transform = 'translate3d(' + (n * step).toFixed(1) + 'px,0,0)';
      fill.style.transform = 'scaleX(' + clamp(n * step / fillW, 0, 1).toFixed(4) + ')';
      for (var k = 0; k < greys.length; k++) greys[k].style.transform = 'translate3d(' + (n * step - GAP[k]).toFixed(1) + 'px,0,0)';
    }
    function buttons() {
      if (cur) cur.textContent = idx + 1;
      if (prev) prev.disabled = idx <= 0;
      if (next) next.disabled = idx >= N - 1;
    }
    function setIdx(n, quiet) {                                   // the card in sight changed
      n = clamp(n, 0, N - 1);
      if (n === idx && !quiet) return;
      idx = n; buttons();
      if (!ready) return;
      place(n);
      setLit(n, !quiet);
      clearTimeout(folT);
      setFol(n - 1);
      if (quiet) setFol(n); else folT = setTimeout(function () { setFol(idx); }, 1050);   // "then the others followed" lands as the grey dots do
      if (hint && n > 0) { moved = true; hint.classList.add('fi-hint-off'); }
    }

    /* 1. the entrance, on the play clock */
    function render(v) {
      if (dirty) measure();
      V = v;
      if (v >= 1) {
        if (!ready) { ready = true; place(idx); void oDot.offsetWidth; sec.classList.add('fi-ready'); setLit(idx, false); setFol(idx); tour(); }
        return;
      }
      if (ready) { ready = false; sec.classList.remove('fi-ready'); clearTimeout(folT); clearTimeout(tourT); }
      var x0 = idx * step;
      var a = ease.out(clamp(v / 0.62, 0, 1));                    // the orange dot comes in along the line
      oDot.style.transform = 'translate3d(' + (x0 - (1 - a) * 150).toFixed(1) + 'px,0,0)';
      oDot.style.opacity = clamp(v / 0.16, 0, 1).toFixed(3);
      fill.style.transform = 'scaleX(' + clamp(x0 * a / fillW, 0, 1).toFixed(4) + ')';
      for (var k = 0; k < greys.length; k++) {
        var m = ease.inOut(clamp((v - 0.4 - 0.07 * k) / 0.46, 0, 1));
        greys[k].style.transform = 'translate3d(' + (x0 - GAP[k] - (1 - m) * 150).toFixed(1) + 'px,0,0)';
        greys[k].style.opacity = clamp((v - 0.36 - 0.07 * k) / 0.14, 0, 1).toFixed(3);
      }
      setLit(v > 0.58 ? idx : -1, v > 0.58);                      // its card lights as the dot lands (one bell per pass)
      setFol(v > 0.96 ? idx : idx - 1);
    }
    /* 2. the tour: one card every STEP ms until the last one; it waits while the scene is out of sight and ends for good at the first touch */
    var STEP = 1100, tourT = 0, toured = false, hands = false;
    function tour() {
      clearTimeout(tourT); if (hands || toured) return;
      tourT = setTimeout(function () { if (!ready || hands) return; if (idx >= N - 1) { toured = true; return; } go(idx + 1); if (idx >= N - 1) toured = true; else tour(); }, STEP);
    }
    function mine() { hands = true; clearTimeout(tourT); }      // the visitor took the cards
    function settle() { oDot.style.opacity = ''; for (var k = 0; k < greys.length; k++) greys[k].style.opacity = ''; }

    if (QC.still || QC.reduced) { measure(); ready = true; settle(); place(0); setLit(0, false); setFol(0); buttons(); }
    else QC.play(sec, { kind: 'through', enter: .2, leave: .07, duration: 1900, back: 600 }, function (v) { render(v); if (v >= 1) settle(); });

    /* 3. the cards: the native sideways scroll says which card is in sight */
    var sT = 0, tgt = -1;                                         // tgt: the card an arrow asked for (the glide to it must not walk the dots back)
    function fromScroll(rest) {
      if (dirty) measure();
      if (tgt >= 0) { if (rest === true || Math.abs(view.scrollLeft - tgt * step) < 3) tgt = -1; else return; }
      setIdx(Math.round(view.scrollLeft / step));
    }
    view.addEventListener('scroll', function () { fromScroll(); clearTimeout(sT); sT = setTimeout(function () { fromScroll(true); }, 160); }, { passive: true });
    function go(n) {
      if (dirty) measure();
      n = clamp(n, 0, N - 1);
      var left = n * step, smooth = !(QC.still || QC.reduced);
      try { view.scrollTo({ left: left, behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { view.scrollLeft = left; }
      tgt = n; setIdx(n);
    }
    if (prev) prev.addEventListener('click', function () { mine(); go(idx - 1); });
    if (next) next.addEventListener('click', function () { mine(); go(idx + 1); });
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (n) { view.addEventListener(n, function (ev) { if (n !== 'wheel' || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) mine(); }, { passive: true }); });
    view.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); mine(); go(idx + 1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); mine(); go(idx - 1); }
    });
    buttons();
    /* law 45 (Afford): once the tour has shown every card, a ghost fingertip swipes the cards back once, so the row reads as something a thumb moves */
    if (W.Afford && !QC.still && !QC.reduced) W.Afford.demo(view, {
      id: 'fi-cards', when: function () { return toured && !hands && ready; }, still: 900,
      hint: 'drag', loops: 2, travel: 900, host: view.parentNode,             // the layer lives outside the scroller, or it would scroll away with the cards
      path: function (t, host) { var r = host.getBoundingClientRect(), v = view.getBoundingClientRect(); return { x: v.left - r.left + (.28 + .46 * t) * v.width, y: v.top - r.top + .46 * v.height }; }
    });
    if (hint && W.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) { var hs = hint.querySelector('span'); if (hs) hs.textContent = 'Use the arrows'; }

    function again() { dirty = true; measure(); if (ready) { sec.classList.remove('fi-ready'); place(idx); void oDot.offsetWidth; sec.classList.add('fi-ready'); } else render(V); }
    W.addEventListener('resize', again);
    W.addEventListener('load', again);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(again);
  });
})(window);

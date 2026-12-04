/* 58-devices.js - the device picker (phone), the eSIM dots, the roaming count. All the copy and the facts are in parts/58-devices.html. */
(function (W) {
  'use strict';
  var QC = W.QC, d = document; if (!QC) return;
  if (W.QSound && W.QSound.define) {
    W.QSound.define('dv-pick', function (k, t) { k.osc(t, 'sine', 420, 640, .07, .004, .1, .1); k.noise(t, .02, 'bandpass', 2400, 1800, 1.8, .06, .002); });
  }
  QC.ready(function () {
    var sec = d.getElementById('devices'); if (!sec) return;

    /* the picker: one card at a time on a phone (the cards share one grid cell, so the page never changes height) */
    var picks = sec.querySelectorAll('.dv-pick'), cards = sec.querySelectorAll('.dv-card');
    function show(key, quiet) {
      var i;
      for (i = 0; i < picks.length; i++) { var on = picks[i].getAttribute('data-dv') === key; picks[i].classList.toggle('dv-on', on); picks[i].setAttribute('aria-pressed', on ? 'true' : 'false'); }
      for (i = 0; i < cards.length; i++) cards[i].classList.toggle('dv-on', cards[i].getAttribute('data-dv') === key);
      if (!quiet) QC.sfx('dv-pick');
    }
    for (var i = 0; i < picks.length; i++) (function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-dv')); }); })(picks[i]);

    /* the eSIM: a grid of dots; the ones inside the card are the SIM, the ones leaving it are the "e" */
    var g = sec.querySelector('.dv-sim-d');
    if (g) {
      var NS = 'http://www.w3.org/2000/svg';
      for (var r = 0; r < 6; r++) for (var c = 0; c < 8; c++) {
        var x = 26 + c * 16.5, y = 40 + r * 13;
        if (c < 4 || (r > 0 && r < 5)) {
          if (c >= 4 && (r + c) % 2) continue;
          var o = d.createElementNS(NS, 'circle');
          o.setAttribute('cx', x.toFixed(1)); o.setAttribute('cy', y.toFixed(1)); o.setAttribute('r', c < 4 ? 3.6 : Math.max(1.4, 3.4 - (c - 3) * .5).toFixed(1));
          if (c >= 4) o.setAttribute('class', 'dv-out');
          o.style.animationDelay = (-3.6 + c * .22 + r * .07).toFixed(2) + 's';
          g.appendChild(o);
        }
      }
    }

    /* 230: QCell's own number, counted once when it is seen */
    var n = d.getElementById('dv-count');
    if (n && !QC.still && !QC.reduced) {
      var done = false;
      QC.inview(n, function (v) { if (v && !done) { done = true; QC.count(n, 230, { dur: 1500 }); } }, '0px 0px -12% 0px');
    }
  });
})(window);

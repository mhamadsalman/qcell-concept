/* 88-lit.js - THE LAMP RIM on the orange buttons (1209; .btn-primary site-wide + the 5G .fg-btn «Call 111»).
   His word on the old light (a white/gold diagonal stripe sweeping across every 5.4 s, fg-sweep): «basic, anyone can do this with AI».
   Now the signature (LIBRARY signature-look-dot-light): seven small lamps (white-hot core, orange halo) drift in from both sides of the top
   band and gather along the button's top rim; as they land a soft lit bloom rises on the rim, then everything rests at a faint slow breath.
   Plays ONCE when the button first comes into view; paused off screen; reduced motion = the rested rim, no motion.
   Cost: 8 tiny spans per button, transform + opacity only (no animated blur / box-shadow / layout). The CSS lives in base.css (THE LAMP RIM). */
(function (W) {
  'use strict';
  var d = document, N = 7;
  function rnd(i) { var x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }
  function rim(b) {
    if (b.__lit || (b.closest && b.closest('.t-orange'))) return; b.__lit = 1;
    var w = d.createElement('span'); w.className = 'lit'; w.setAttribute('aria-hidden', 'true');
    var h = '<i class="lit-e"></i>';
    for (var i = 0; i < N; i++) {                      // uneven, gathered toward the centre, each its own size and resting light (never a bead chain)
      var g = (i / (N - 1)) * 2 - 1, j = rnd(i), x = 50 + (g < 0 ? -1 : 1) * Math.pow(Math.abs(g), 1.25) * 40 + (j - .5) * 5, c = Math.abs(g);
      h += '<i class="lit-d" style="--x:' + x.toFixed(1) + '%;--dx:' + (g * 170 + (j - .5) * 40).toFixed(0) + 'px;--dy:' + (8 + 10 * j).toFixed(0) +
           'px;--s:' + ((1.2 - .5 * c) * (.85 + .3 * rnd(i + 9))).toFixed(2) + ';--ro:' + (.62 - .32 * c).toFixed(2) + ';--dl:' + Math.round(60 + 220 * c + 120 * j) +
           'ms;--bd:' + Math.round(4800 + 1700 * rnd(i + 5)) + 'ms"></i>';
    }
    w.innerHTML = h; b.insertBefore(w, b.firstChild);
    return w;
  }
  function init() {
    var els = Array.prototype.slice.call(d.querySelectorAll('.btn-primary, .fg-btn, .bd-ussd')).filter(rim);
    if (!els.length) return;
    var io = 'IntersectionObserver' in W ? new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var b = e.target;
        if (e.isIntersecting && e.intersectionRatio >= .6) b.classList.add('lit-go');    // the gather plays once, the first time it is in full view
        b.classList.toggle('lit-off', !e.isIntersecting);                               // off screen = paused
      });
    }, { threshold: [0, .6] }) : null;
    els.forEach(function (b) { if (io) io.observe(b); else b.classList.add('lit-go'); });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
  W.addEventListener('load', init);   // a .btn-primary a section builds late (34-home) gets its rim too
  W.QLit = { scan: init };   // a section that renders a .btn-primary later (34-home builds its links in JS) may call QLit.scan()
})(window);

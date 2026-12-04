/* 74-help.js - HELP AND BUSINESS (prefix hp-). The numbers and codes live in parts/74-help.html (plain tel: and mailto: links).
   This file adds one sound (a soft double ring on the 111 button) and two entrances. Nothing here follows the scroll. */
(function (W) {
  'use strict';
  var QC = W.QC, d = document;
  if (!QC) return;
  if (W.QSound && QSound.define) {
    QSound.define('hp-ring', function (k, t) {            // "ring ring": two warm pairs, the old telephone made small
      for (var i = 0; i < 2; i++) {
        var s = t + i * 0.34;
        k.bell(s, 880, 0.17, 0.5, -0.1); k.bell(s + 0.012, 1108.7, 0.13, 0.5, 0.1);
        k.bell(s + 0.11, 880, 0.12, 0.45, -0.1); k.bell(s + 0.122, 1108.7, 0.09, 0.45, 0.1);
      }
    });
  }
  QC.ready(function () {
    var sec = d.getElementById('help'); if (!sec) return;
    var b = sec.querySelector('.hp-111');
    if (b) b.addEventListener('click', function () { QC.sfx('hp-ring'); });
    // the circle and the business card come in once (their own reveal: see 74-help.css)
    [].forEach.call(sec.querySelectorAll('.hp-rv'), function (el) {
      if (QC.still || QC.reduced) { el.classList.add('hp-in'); return; }
      var io = QC.inview(el, function (v) { if (v) { el.classList.add('hp-in'); if (io) io.disconnect(); } }, '0px 0px -10% 0px');
    });
  });
})(window);

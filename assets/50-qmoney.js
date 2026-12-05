/* 50-qmoney.js - QMoney (prefix qm-). The ledger of twelve services drives the handset: a tap on a row puts that service's own line
   (from qmoney.gm) on the phone's sheet. The copy lives in parts/50-qmoney.html (data-title / data-line / data-fact on each row).
   Depth: the two pictures, the rings and the pool of light move at their own speed (QC.through: transform only). Nothing is typed, sent or stored. */
(function () {
  'use strict';
  if (window.QSound && QSound.define) {
    QSound.define('qm-coin', function (k, t) { k.bell(t, 1568, .16, .45, -.1); k.bell(t + .07, 2093, .12, .6, .1); });
    QSound.define('qm-nope', function (k, t) { k.osc(t, 'sine', 330, 262, .09, .004, .2, .12); k.osc(t + .1, 'sine', 262, 220, .09, .004, .16, .14); });
    QSound.define('qm-dial', function (k, t) { k.osc(t, 'sine', 941, 941, .07, .004, .1, .05); k.osc(t, 'sine', 1336, 1336, .07, .004, .08, .05); k.osc(t + .1, 'sine', 852, 852, .07, .004, .1, .05); k.osc(t + .1, 'sine', 1477, 1477, .07, .004, .08, .05); });
  }
  if (!window.QC) return;
  QC.ready(function () {
    var d = document, sec = d.getElementById('qmoney'); if (!sec) return;
    var rows = sec.querySelectorAll('.qm-row'), sheet = sec.querySelector('.qm-sheet');
    var tT = sec.querySelector('.qm-sheet-t'), tL = sec.querySelector('.qm-sheet-l'), tF = sec.querySelector('.qm-sheet-f');
    function pick(btn, quiet) {
      for (var i = 0; i < rows.length; i++) { var on = rows[i] === btn; rows[i].classList.toggle('qm-sel', on); rows[i].setAttribute('aria-pressed', String(on)); }
      sheet.classList.add('qm-swap');
      tT.textContent = btn.getAttribute('data-title'); tL.textContent = btn.getAttribute('data-line'); tF.textContent = btn.getAttribute('data-fact');
      void sheet.offsetWidth; sheet.classList.remove('qm-swap');
      if (!quiet) QC.sfx('qm-coin');
    }
    if (rows.length && sheet) for (var i = 0; i < rows.length; i++) rows[i].addEventListener('click', function () { pick(this); });
    /* the eye: the balance stays hidden, because there is none */
    var eye = sec.querySelector('.qm-eye'), bal = sec.querySelector('.qm-bal'), note = sec.querySelector('.qm-bal-n'), nT = 0;
    if (eye && bal && note) eye.addEventListener('click', function () {
      bal.classList.remove('qm-poke'); void bal.offsetWidth; bal.classList.add('qm-poke');
      note.textContent = note.getAttribute('data-poke'); QC.sfx('qm-nope');
      clearTimeout(nT); nT = setTimeout(function () { note.textContent = note.getAttribute('data-idle'); bal.classList.remove('qm-poke'); }, 2600);
    });
    var code = sec.querySelector('.qm-code'); if (code) code.addEventListener('click', function () { QC.sfx('qm-dial'); });

    /* depth: each layer at its own speed, transform only */
    if (QC.reduced) return;
    function drift(el, child, amt) {
      var n = el && el.querySelector(child); if (!n) return;
      QC.through(el, function (p) { n.style.transform = 'translate3d(0,' + ((p - .5) * amt).toFixed(1) + 'px,0)'; });
    }
    drift(sec.querySelector('.qm-shot'), 'img', 46);
    drift(sec.querySelector('.qm-agent'), 'img', 42);
    var rings = sec.querySelector('.qm-rings'), pool = sec.querySelector('.qm-pool'), stage = sec.querySelector('.qm-stage');
    if (rings) QC.through(sec, function (p) { rings.style.transform = 'translate3d(0,' + ((p - .5) * -110).toFixed(1) + 'px,0)'; });
    if (pool && stage) QC.through(stage, function (p) { pool.style.transform = 'translate3d(0,' + ((.5 - p) * 60).toFixed(1) + 'px,0)'; });
  });
})();

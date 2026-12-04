/* 50-qmoney.js - QMoney (prefix qm-): the handset's tiles. A tap on a tile puts that service's own line (from qmoney.gm) on the sheet.
   The copy lives in parts/50-qmoney.html (data-title / data-line / data-fact on each tile). Nothing is typed, sent or stored. */
(function () {
  'use strict';
  if (window.QSound && QSound.define) {
    QSound.define('qm-coin', function (k, t) { k.bell(t, 1568, .16, .45, -.1); k.bell(t + .07, 2093, .12, .6, .1); });
    QSound.define('qm-nope', function (k, t) { k.osc(t, 'sine', 330, 262, .09, .004, .2, .12); k.osc(t + .1, 'sine', 262, 220, .09, .004, .16, .14); });
  }
  if (!window.QC) return;
  QC.ready(function () {
    var d = document, sec = d.getElementById('qmoney'); if (!sec) return;
    var tiles = sec.querySelectorAll('.qm-tile'), sheet = sec.querySelector('.qm-sheet');
    var tT = sec.querySelector('.qm-sheet-t'), tL = sec.querySelector('.qm-sheet-l'), tF = sec.querySelector('.qm-sheet-f');
    if (!tiles.length || !sheet) return;
    function pick(btn, quiet) {
      for (var i = 0; i < tiles.length; i++) { var on = tiles[i] === btn; tiles[i].classList.toggle('qm-sel', on); tiles[i].setAttribute('aria-pressed', String(on)); }
      sheet.classList.add('qm-swap');
      tT.textContent = btn.getAttribute('data-title'); tL.textContent = btn.getAttribute('data-line'); tF.textContent = btn.getAttribute('data-fact');
      void sheet.offsetWidth; sheet.classList.remove('qm-swap');
      if (!quiet) QC.sfx('qm-coin');
    }
    for (var i = 0; i < tiles.length; i++) tiles[i].addEventListener('click', function () { pick(this); });
    /* the eye: the balance stays hidden, because there is none */
    var eye = sec.querySelector('.qm-eye'), bal = sec.querySelector('.qm-bal'), note = sec.querySelector('.qm-bal-n'), nT = 0;
    if (eye && bal && note) eye.addEventListener('click', function () {
      bal.classList.remove('qm-poke'); void bal.offsetWidth; bal.classList.add('qm-poke');
      note.textContent = note.getAttribute('data-poke'); QC.sfx('qm-nope');
      clearTimeout(nT); nT = setTimeout(function () { note.textContent = note.getAttribute('data-idle'); bal.classList.remove('qm-poke'); }, 2600);
    });
  });
})();

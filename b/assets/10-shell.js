/* 10-shell.js - the header (solid after the hero), the menu sheet, the phone bar, the small orbs (header logo, footer) */
QC.ready(function () {
  'use strict';
  var d = document, root = d.documentElement, hdr = d.getElementById('hdr'), menu = d.getElementById('menu'), btn = d.querySelector('.hdr-menu');
  var hero = d.querySelector('.hero');
  /* the header turns solid and the phone bar comes in once the hero has gone (a state, not a position: an observer is enough) */
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { var on = !es[0].isIntersecting; hdr.classList.toggle('hdr-solid', on); root.classList.toggle('bar-on', on); }, { rootMargin: '-64px 0px 0px 0px', threshold: 0 }).observe(hero);
  } else { hdr.classList.add('hdr-solid'); root.classList.add('bar-on'); }
  /* the menu sheet */
  function setMenu(open) {
    if (!menu) return;
    if (open) { menu.hidden = false; void menu.offsetWidth; }
    root.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', String(open));
    d.body.style.overflow = open ? 'hidden' : '';
    if (!open) setTimeout(function () { if (!root.classList.contains('menu-open')) menu.hidden = true; }, 320);
  }
  if (btn) btn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  /* the dots are the signature: a small live orb in the logo and a calm one in the footer (20-hero.js gives QOrb) */
  var scT = -1e9; window.addEventListener('scroll', function () { scT = performance.now(); }, { passive: true });
  function atRest(now) { return now - scT > 220; }                 // fps: the logo's orb draws only while the page rests
  if (window.QOrb && QOrb.mount && !QC.reduced) {
    var els = d.querySelectorAll('[data-orb]');
    for (var i = 0; i < els.length; i++) {
      try {
        var el = els[i], calm = el.getAttribute('data-orb') === 'calm';
        var o = QOrb.mount(el, calm ? { dots: 520, speed: .35, glow: .5, rings: false, interactive: false } : { dots: 140, speed: .9, glow: 0, rings: false, interactive: false, mini: true, gate: atRest });
        if (o) el.classList.add('orb-live');
      } catch (e) { /* the static logo stays */ }
    }
  }
});

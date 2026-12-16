/* 15-ground.js (1216e) - THE GROUND FOLLOWS THE SCROLL (his words 2026-12-16: «make it smooth and make it unnoticeable ... zoom out and restart»).
   One fixed ground behind the whole page (15-ground.css makes every section see-through). Its colour follows the scroll, never time: as the next
   section's top edge moves from 85% to 35% of the screen, t goes 0 -> 1 (smoothstep). The colour walks in OKLab - night <-> orange through a deep
   ember (the 1216d path: the night deepens, the dawn rises, never khaki or grey mud), light <-> dark straight. Each ground's own picture is a layer
   that shows while its ground leads (one layer at a time: two pictures never mix into mud). So at any scroll position the screen has ONE ground.
   Two windows of the same ground: the header backing (an exact copy, so it has no edge) and the hero veil (the film melts into the ground as it
   leaves; the #top files are another helper's - this only appends its own child). The header ink follows the ground (html.gr-lt / html.gr-dk).
   Cost: one passive scroll listener + one rAF (AfScroll's frames on a phone), offsets cached (resize / load / ResizeObserver); per frame only
   opacity, visibility, background-color and the veil window's translate. */
(function () {
  'use strict';
  var W = window, d = document, root = d.documentElement, M = Math;
  var main = d.querySelector('main');
  if (!main || !d.body || d.querySelector('.gr')) return;

  var KEYS = ['mist', 'nightq', 'night', 'fiveg', 'glacier', 'orange', 'pool', 'foot'];
  var HEX = { mist: '#E7C8B3', nightq: '#032A47', night: '#032A47', fiveg: '#010C17', glacier: '#F5F9FD', orange: '#FA8D25', pool: '#041A2E', foot: '#02182A' };
  var DARK = { nightq: 1, night: 1, fiveg: 1, pool: 1, foot: 1 };
  /* 1216e-B3 the first screen is the Gambia from orbit (20-hero.js, map-v3): its ground = the map's own colour at the hero's foot, measured
     (finish16e.py foot.json: phone / desk); it walks into the night through the ember (warm -> ember -> navy, never brown or grey mud) */
  var MIST = { phone: '#E7C8B3', desk: '#D3AA9C' }, HERO_DESK = '(min-width:760px) and (min-aspect-ratio:4/5)';   // the hero's own desk query
  var LIGHT = { mist: 1, glacier: 1 };
  function table() {                                    // the ground of every section, top to bottom (today's grounds, read 1216e)
    var phone = W.matchMedia('(max-width:899px)').matches, bx = d.getElementById('bundles');
    return [['top', 'mist'], ['bundles', bx && bx.classList.contains('qs-ground') ? 'nightq' : 'night'], ['fiveg', 'fiveg'], ['doors', 'fiveg'],
      ['home', 'glacier'], ['prefix', phone ? 'pool' : 'orange'],     // the 83: the phone's screen is its navy pool, the desk's is the orange with the pool on it
      ['qmoney', 'glacier'], ['qpower', 'night'], ['devices', 'orange'], ['tariffs', 'glacier'], ['firsts', 'night'], ['shops', 'orange'], ['footer', 'foot']];
  }

  /* ---- OKLab ---- */
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : M.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { c = c <= 0.0031308 ? 12.92 * c : 1.055 * M.pow(c, 1 / 2.4) - 0.055; return M.round(M.max(0, M.min(1, c)) * 255); }
  function lab(hex) {
    var n = parseInt(hex.slice(1), 16), r = lin(n >> 16 & 255), g = lin(n >> 8 & 255), b = lin(n & 255);
    var l = M.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = M.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = M.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function css(c) {
    var l = c[0] + 0.3963377774 * c[1] + 0.2158037573 * c[2], m = c[0] - 0.1055613458 * c[1] - 0.0638541728 * c[2], s = c[0] - 0.0894841775 * c[1] - 1.291485548 * c[2];
    l = l * l * l; m = m * m * m; s = s * s * s;
    return 'rgb(' + gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) + ',' + gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) + ',' +
      gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) + ')';
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var LAB = {}; KEYS.forEach(function (k) { LAB[k] = lab(HEX[k]); });
  var E1 = lab('#3A2119'), E2 = lab('#93421A');        // the deep ember between night and orange
  function walk(a, from, to, t) {                        // the colour from a toward the ground `to`, t 0..1
    var b = LAB[to];
    if (t >= 1) return b;
    var warm = function (k) { return k === 'orange' || k === 'mist'; };
    var e = DARK[from] && warm(to) ? [E1, E2] : warm(from) && DARK[to] ? [E2, E1] : null;
    if (!e) return mix(a, b, t);
    var P = [a, e[0], e[1], b], f = t * 3, i = M.min(2, f | 0);
    return mix(P[i], P[i + 1], f - i);
  }
  function smooth(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }

  /* ---- the ground and its two windows ---- */
  function copy(cls) {
    var c = d.createElement('div'), L = {};
    c.className = cls; c.setAttribute('aria-hidden', 'true');
    KEYS.forEach(function (k) { var i = d.createElement('i'); i.className = 'gr-l gr-' + k; c.appendChild(i); L[k] = i; });
    return { el: c, L: L, bg: '', dom: null, op: -1 };
  }
  var G = copy('gr'), H = copy('gr-c'), V = copy('gr-c');
  d.body.insertBefore(G.el, d.body.firstChild);
  var hdr = d.getElementById('hdr'), hb = null;
  if (hdr) { hb = d.createElement('div'); hb.className = 'gr-hdr'; hb.setAttribute('aria-hidden', 'true'); hb.appendChild(H.el); hdr.insertBefore(hb, hdr.firstChild); }
  var hero = d.getElementById('top'), veil = null;
  if (hero) { veil = d.createElement('div'); veil.className = 'gr-veil'; veil.setAttribute('aria-hidden', 'true'); veil.appendChild(V.el); hero.appendChild(veil); }
  root.classList.add('gr-on');

  function paint(C, col, dom, op) {
    if (col !== C.bg) { C.bg = col; C.el.style.backgroundColor = col; }
    if (dom !== C.dom) {
      if (C.dom) { var o = C.L[C.dom].style; o.opacity = 0; o.visibility = 'hidden'; }
      C.dom = dom; C.op = -1;
    }
    if (dom && op !== C.op) { var s = C.L[dom].style; s.opacity = op; s.visibility = op > 0 ? 'visible' : 'hidden'; C.op = op; }
  }

  var S = [], vh = 0, heroH = 0, lastY = null, lastLt = null, veilOn = false, raf = 0, AF = W.AfScroll, pool = null, lastPool = -1;
  function measure() {
    vh = W.innerHeight || root.clientHeight;
    LAB.mist = lab(MIST[W.matchMedia(HERO_DESK).matches ? 'desk' : 'phone']);
    var y = W.scrollY || W.pageYOffset || 0;
    S = [];
    table().forEach(function (r) { var e = d.getElementById(r[0]); if (e && e.offsetParent !== null) S.push({ k: r[1], top: e.getBoundingClientRect().top + y }); });
    S.sort(function (a, b) { return a.top - b.top; });
    heroH = hero ? hero.offsetHeight : 0;
    var px = d.getElementById('prefix'), desk = !W.matchMedia('(max-width:899px)').matches;   // the desk's 83 keeps a navy pool ON its orange:
    if (pool && !desk) pool.style.removeProperty('--gr-pool');                                // it fades with the orange, never a dark blob on another ground
    pool = desk ? px : null; lastPool = -1;
    H.el.style.height = V.el.style.height = vh + 'px';    // the windows hold a screen-sized copy of the ground
    lastY = null; draw(pos());
  }
  function pos(now) { return AF && AF.get ? AF.get(now || performance.now()) : (W.scrollY || W.pageYOffset || 0); }

  function draw(y) {
    if (!S.length || y === lastY) return;
    lastY = y;
    var w = {}, prev = S[0].k, col = LAB[prev], i, k, q, t;
    w[prev] = 1;
    for (i = 1; i < S.length; i++) {
      t = (0.85 * vh - (S[i].top - y)) / (0.5 * vh);
      if (t <= 0) break;
      t = smooth(t); k = S[i].k;
      for (q in w) w[q] *= 1 - t;
      w[k] = (w[k] || 0) + t;
      col = walk(col, prev, k, t);
      prev = k;
    }
    var dom = null, wd = 0;
    for (q in w) if (w[q] > wd) { wd = w[q]; dom = q; }
    var op = wd > 0.5 ? M.round(smooth((wd - 0.5) * 2) * 1000) / 1000 : 0, c = css(col);
    paint(G, c, dom, op);
    if (hb) paint(H, c, dom, op);
    var lt = (w.glacier || 0) > 0.5;                    // 1216e-B3: the map's lavender sky under the header = white ink (their «white on orange»)
    if (lt !== lastLt) { lastLt = lt; root.classList.toggle('gr-lt', lt); root.classList.toggle('gr-dk', !lt); }
    if (pool) { var pw = M.round(smooth(((w.orange || 0) - 0.25) / 0.6) * 100) / 100; if (pw !== lastPool) { lastPool = pw; pool.style.setProperty('--gr-pool', pw); } }
    if (veil) {                                          // the first screen (film and words) melts into the ground while its foot rises from the screen's foot to 70%,
      var foot = heroH - y, v = foot > 0 ? smooth((vh - foot) / (0.3 * vh)) : 0;   // ahead of the colour (85% -> 35%), so its foot never shows as an edge
      v = M.round(v * 1000) / 1000;
      if (v > 0) {
        paint(V, c, dom, op);
        V.el.style.transform = 'translate3d(0,' + M.round(y) + 'px,0)';
        veil.style.opacity = v;
        if (!veilOn) { veilOn = true; veil.style.visibility = 'visible'; }
      } else if (veilOn) { veilOn = false; veil.style.visibility = 'hidden'; veil.style.opacity = 0; }
    }
  }
  function frame(now) { raf = 0; draw(pos(now)); }
  function kick() { if (!raf) raf = W.requestAnimationFrame(frame); }

  W.addEventListener('scroll', kick, { passive: true });
  if (AF && AF.on && AF.touch) AF.on(function (y) { draw(y); });
  var mt = 0;
  function remeasure() { if (!mt) mt = W.requestAnimationFrame(function () { mt = 0; measure(); }); }
  W.addEventListener('resize', remeasure);
  W.addEventListener('load', remeasure);
  if (W.ResizeObserver) new ResizeObserver(remeasure).observe(main);
  var bxs = d.getElementById('bundles');                // the streams canvas going live (.qs-ground) changes the bundles' ground
  if (bxs && W.MutationObserver) new MutationObserver(remeasure).observe(bxs, { attributes: true, attributeFilter: ['class'] });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(remeasure);
  measure();
})();

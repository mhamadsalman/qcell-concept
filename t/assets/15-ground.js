/* 15-ground.js (1216e, 1217h) - THE GROUND FOLLOWS THE SCROLL (his words 2026-12-16: «make it smooth and make it unnoticeable ... zoom out and restart»).
   One fixed ground behind the whole page (15-ground.css makes every section see-through). Its colour follows the scroll: as the next section's
   top edge moves from 85% to 35% of the screen, t goes 0 -> 1 (smoothstep; a walk he named has its own window below). The colour walks in OKLab -
   night <-> orange through a deep ember (the 1216d path: the night deepens, the dawn rises, never khaki or grey mud), light <-> dark straight. Each
   ground's own picture is a layer that shows while its ground leads (one layer at a time: two pictures never mix into mud). So at any scroll
   position the screen has ONE ground. Two windows of the same ground: the header backing (an exact copy, so it has no edge) and the hero veil (the
   film melts into the ground as it leaves; the #top files are another helper's - this only appends its own child). The header ink follows the
   ground (html.gr-lt / html.gr-dk).
   1217h PHONE FIRST (his words 2026-12-17: «on the computer if you swipe you see those transitions smoothly, but on the phone it's fast and you
   don't see them and it backfire ... optimize for the phone first»): the bundles take HIS BROWN #4A2D20 (the ember he caught mid-walk on his
   iPhone; the intro's foot walks into it through the copper ember, warm all the way); the walk to the 5G is brown -> black (1218b: the navy
   stage gone, his words «remove that navy in between the scroll ... its way cleaner and way mor premeuim»), black when «The Gambia's first 5G.» is at 74% of the screen; the 4 tabs -> white and «Lights out?» -> «Take QCell with you.» walk longer.
   A flick crosses a 400 px walk in ~0.1 s, so on a touch screen the shown ground chases the scroll's colour in TIME: a critically damped ease
   (no overshoot), each walk at its own pace (0.42 s; the navy and the ember walks 0.8 s), never more than one walk behind - a fast flick still
   shows every colour. The desk keeps the direct scroll link. THE WORDS WAIT FOR THEIR GROUND: going down, the incoming section's reveals
   ([data-rv]) hold (.gr-wait) until the shown ground suits their ink (dark words on a light ground, white words on a dark one).
   Cost: one passive scroll listener + one rAF (AfScroll's frames on a phone, and the ease's own frames until it lands), offsets cached (resize /
   load / ResizeObserver); per frame only opacity, visibility, background-color and the veil window's translate. */
(function () {
  'use strict';
  var W = window, d = document, root = d.documentElement, M = Math;
  var main = d.querySelector('main');
  if (!main || !d.body || d.querySelector('.gr')) return;

  var KEYS = ['mist', 'brown', 'night', 'fiveg', 'glacier', 'orange', 'pool', 'foot'];
  var HEX = { mist: '#E7C8B3', brown: '#4A2D20', night: '#032A47', fiveg: '#010C17', glacier: '#F5F9FD', orange: '#FA8D25', pool: '#041A2E', foot: '#02182A' };
  var DARK = { brown: 1, night: 1, fiveg: 1, pool: 1, foot: 1 };
  /* 1216e-B3 the first screen is the Gambia from orbit (20-hero.js, map-v3): its ground = the map's own colour at the hero's foot, measured
     (finish16e.py foot.json: phone / desk) */
  var MIST = { phone: '#E7C8B3', desk: '#D3AA9C' }, HERO_DESK = '(min-width:760px) and (min-aspect-ratio:4/5)';   // the hero's own desk query
  /* the ground of every section, top to bottom. A walk's own window: { at: the element whose top drives it (default the section), a -> b: that
     top from a to b of the screen (default .85 -> .35), dur: its pace on a touch screen in s (default .42, an ember walk .55) } */
  function table() {
    var phone = W.matchMedia('(max-width:899px)').matches;
    return [['top', 'mist'],
      ['bundles', 'brown', { a: 0.9, b: 0.42, dur: 0.4 }],               // 1217h his brown, reached while «Pick a bundle.» is still low on the screen
      ['fiveg', 'fiveg', { at: 'fg-h', a: 1.32, b: 0.74, dur: 0.8 }],     // 1218b his brown -> black, no navy between; black when the 5G title is at 74%
      ['doors', 'fiveg'],
      ['home', 'glacier', { a: 0.9, b: 0.3, dur: 0.5 }],                  // 1217h the 4 tabs -> white: a longer walk, a slower ease
      ['prefix', phone ? 'pool' : 'orange'],     // the 83: the phone's screen is its navy pool, the desk's is the orange with the pool on it
      ['qmoney', 'glacier'], ['qpower', 'night'],                        // 1218c the navy is back (his words: «we want to bring back the navy, its the brand color, but lets make it premium»)
      ['devices', 'orange', { a: 1.15, b: 0.28, dur: 0.8 }],             // 1217h «Lights out?» -> «Take QCell with you.»: the long ember walk
      ['tariffs', 'glacier'], ['firsts', 'brown'],   /* 1218c «First in The Gambia» on his Espresso (his words: «keep it, do not put Navy in it») */ ['shops', 'orange'], ['footer', 'foot']];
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
  function lrgb(c) {
    var l = c[0] + 0.3963377774 * c[1] + 0.2158037573 * c[2], m = c[0] - 0.1055613458 * c[1] - 0.0638541728 * c[2], s = c[0] - 0.0894841775 * c[1] - 1.291485548 * c[2];
    l = l * l * l; m = m * m * m; s = s * s * s;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  function css(c) { var v = lrgb(c); return 'rgb(' + gam(v[0]) + ',' + gam(v[1]) + ',' + gam(v[2]) + ')'; }
  function lum(c) { var v = lrgb(c).map(function (x) { return M.max(0, M.min(1, x)); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var LAB = {}; KEYS.forEach(function (k) { LAB[k] = lab(HEX[k]); });
  var E1 = lab('#3A2119'), E2 = lab('#93421A'), EB = lab('#26170F');    // the deep ember and the ember between night and orange; 1218b his brown at dusk (the walk into the black)
  function path(from, to) {                              // the stages a walk passes: [where 0..1, colour]
    var p = from + '>' + to, warm = function (k) { return k === 'orange' || k === 'mist'; };
    if (p === 'mist>brown') return [[0.35, E2]];                    // warm all the way: mist -> copper ember -> his brown (dark early: the words wait less)
    if (p === 'brown>mist') return [[0.65, E2]];
    if (p === 'brown>fiveg') return [[0.55, EB]];                   // 1218b his brown darkens in its own hue, then black - no navy between (his words: «remove that navy in between»)
    if (p === 'fiveg>brown') return [[0.45, EB]];
    return DARK[from] && warm(to) ? [[1 / 3, E1], [2 / 3, E2]] : warm(from) && DARK[to] ? [[1 / 3, E2], [2 / 3, E1]] : [];
  }
  function walk(a, P, b, u) {                            // the colour from ground a toward ground b through the stages P, u 0..1
    if (u >= 1) return b;
    var p0 = 0, c0 = a, j, p1, c1;
    for (j = 0; j <= P.length; j++) {
      p1 = j < P.length ? P[j][0] : 1; c1 = j < P.length ? P[j][1] : b;
      if (u <= p1) return p1 > p0 ? mix(c0, c1, (u - p0) / (p1 - p0)) : c1;
      p0 = p1; c0 = c1;
    }
    return b;
  }
  function smooth(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
  function docTop(e) { var t = 0; for (; e; e = e.offsetParent) t += e.offsetTop; return t; }   // a layout top: a reveal's transform never moves a window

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

  var S = [], vh = 0, heroH = 0, lastS = null, lastY = null, lastLt = null, lastLite = null, lastHv = null, veilOn = false, raf = 0, AF = W.AfScroll, pool = null, lastPool = -1,
    waitQ = null, dir = 1, prevY = null;
  /* the ease (touch screens): s = how many walks the shown ground has made (2.5 = half way through the third), chasing the scroll's sT */
  var EASE = !!(AF && AF.touch) && !(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches), OM = 12, sN = null, sV = 0, sAt = 0, sT = 0, lastNow = -1;
  function measure() {
    vh = W.innerHeight || root.clientHeight;
    LAB.mist = lab(MIST[W.matchMedia(HERO_DESK).matches ? 'desk' : 'phone']);
    var y = W.scrollY || W.pageYOffset || 0, L = [], n0 = S.length;
    table().forEach(function (r) {
      var e = d.getElementById(r[0]); if (!e || e.offsetParent === null) return;
      var o = r[2] || {}, an = o.at && d.getElementById(o.at), top = e.getBoundingClientRect().top + y;
      e.classList.remove('gr-s-dk', 'gr-s-lt', 'gr-s-or', 'gr-wait');
      if (r[0] !== 'top') e.classList.add(DARK[r[1]] ? 'gr-s-dk' : r[1] === 'orange' ? 'gr-s-or' : 'gr-s-lt');
      L.push({ k: r[1], top: top, at: an ? docTop(an) : top, o: o, els: [e], wait: r[0] !== 'top' });
    });
    L.sort(function (a, b) { return a.top - b.top; });
    S = [];
    L.forEach(function (q) { var p = S[S.length - 1]; if (p && p.k === q.k) p.els.push(q.els[0]); else S.push(q); });   // the same ground twice = no walk
    for (var i = 1; i < S.length; i++) {
      var q = S[i], o = q.o;
      q.P = path(S[i - 1].k, q.k);
      q.y0 = q.at - (o.a || 0.85) * vh; q.y1 = q.at - (o.b || 0.35) * vh;
      q.dur = o.dur || (q.P.length ? 0.55 : 0.42);
    }
    waitQ = null;
    if (S.length !== n0) sN = null;
    heroH = hero ? hero.offsetHeight : 0;
    var px = d.getElementById('prefix'), desk = !W.matchMedia('(max-width:899px)').matches;   // the desk's 83 keeps a navy pool ON its orange:
    if (pool && !desk) pool.style.removeProperty('--gr-pool');                                // it fades with the orange, never a dark blob on another ground
    pool = desk ? px : null; lastPool = -1;
    H.el.style.height = V.el.style.height = vh + 'px';    // the windows hold a screen-sized copy of the ground
    lastS = lastY = null; lastNow = -1; tick(performance.now());
  }
  function pos(now) { return AF && AF.get ? AF.get(now || performance.now()) : (W.scrollY || W.pageYOffset || 0); }
  function target(y) {                                   // the scroll's colour as walks made: each walk 0 -> 1 across its window
    var s = 0, i, t;
    for (i = 1; i < S.length; i++) { t = (y - S[i].y0) / (S[i].y1 - S[i].y0); if (t > 0) s += t >= 1 ? 1 : t; }
    return s;
  }
  function ease(now) {                                   // critically damped (no overshoot), each walk at its pace, never more than one walk behind
    if (!EASE || sN === null) { sN = sT; sV = 0; sAt = now; return; }
    var dt = M.min(0.1, M.max(0, (now - sAt) / 1000)), x = sN - sT;
    sAt = now;
    if (!dt) return;
    if (M.abs(x) < 2e-4 && M.abs(sV) < 2e-3) { sN = sT; sV = 0; return; }
    var e = M.exp(-OM * dt), x1 = (x + (sV + OM * x) * dt) * e, v1 = (sV - OM * (sV + OM * x) * dt) * e;
    if (x <= 0 ? x1 > 0 : x1 < 0) { x1 = 0; v1 = 0; }                  // never past the scroll's colour
    var n = sT + x1, q = S[M.min(S.length - 1, M.floor(M.min(sN, n)) + 1)], cap = (q && q.dur ? 1 / q.dur : 3) * dt;
    if (M.abs(n - sN) > cap) n = sN + (n > sN ? cap : -cap);
    n = M.max(sT - 1, M.min(sT + 1, n));
    sV = M.abs(n - (sT + x1)) > 1e-9 ? (n - sN) / dt : v1;
    sN = n;
  }
  function tick(now) {
    if (now === lastNow || !S.length) return;
    lastNow = now;
    var y = pos(now);
    if (prevY !== null && M.abs(y - prevY) > 0.5) dir = y > prevY ? 1 : -1;
    prevY = y;
    sT = target(y);
    ease(now);
    draw(sN, y);
    if (sN !== sT || sV) kick();                       // the ease keeps its own frames until the ground lands
  }

  function draw(s, y) {
    if (s === lastS && y === lastY) return;
    lastS = s; lastY = y;
    var n = S.length - 1, i = M.max(0, M.min(n, M.floor(s))), u = smooth(s - i), A = S[i], B = S[i + 1], w = {}, col, q;
    if (!B || u <= 0) { col = LAB[A.k]; w[A.k] = 1; } else { col = walk(LAB[A.k], B.P, LAB[B.k], u); w[A.k] = 1 - u; w[B.k] = u; }
    var dom = null, wd = 0;
    for (q in w) if (w[q] > wd) { wd = w[q]; dom = q; }
    var op = wd > 0.5 ? M.round(smooth((wd - 0.5) * 2) * 1000) / 1000 : 0, c = css(col), Y = lum(col);
    paint(G, c, dom, op);
    if (hb) paint(H, c, dom, op);
    var lt = (w.glacier || 0) > 0.5;                    // 1216e-B3: the map's lavender sky under the header = white ink (their «white on orange»)
    if (lt !== lastLt) { lastLt = lt; root.classList.toggle('gr-lt', lt); root.classList.toggle('gr-dk', !lt); }
    var lite = Y > 0.2;                                  // 1217h: the ground under the words is light now (white and ink read the same at ~.2)
    if (lite !== lastLite) { lastLite = lite; root.classList.toggle('gr-lite', lite); }
    /* 1217h THE WORDS WAIT FOR THEIR GROUND: going down, the next section's words hold until the shown ground suits them (>= 4.5:1) */
    var inc = (sT > s + 1e-3 || (sT >= s - 1e-3 && dir > 0)) ? S[i + 1] : null,
      wt = inc && inc.wait && !(DARK[inc.k] ? Y <= 0.18 : Y >= 0.22) ? inc : null;
    if (wt !== waitQ) {
      if (waitQ) waitQ.els.forEach(function (e) { e.classList.remove('gr-wait'); });
      waitQ = wt;
      if (wt) wt.els.forEach(function (e) { e.classList.add('gr-wait'); });
    }
    if (pool) { var pw = M.round(smooth(((w.orange || 0) - 0.25) / 0.6) * 100) / 100; if (pw !== lastPool) { lastPool = pw; pool.style.setProperty('--gr-pool', pw); } }
    if (veil) {                                          // the first screen (film and words) melts into the ground while its foot rises from the screen's foot to 70%,
      var foot = heroH - y, v = foot > 0 ? smooth((vh - foot) / (0.3 * vh)) : 0;   // ahead of the colour, so its foot never shows as an edge
      v = M.round(v * 1000) / 1000;
      if (v > 0) {
        paint(V, c, dom, op);
        V.el.style.transform = 'translate3d(0,' + M.round(y) + 'px,0)';
        veil.style.opacity = v;
        if (!veilOn) { veilOn = true; veil.style.visibility = 'visible'; }
      } else if (veilOn) { veilOn = false; veil.style.visibility = 'hidden'; veil.style.opacity = 0; }
    }
    var hv = heroH - y <= 0 || ((v || 0) >= 0.5 && !lite);   // 1217l: the first screen is behind a dark ground (or gone) - the hero's own header ink yields (20-hero.css html.hx-gray:not(.gr-hv))
    if (hv !== lastHv) { lastHv = hv; root.classList.toggle('gr-hv', hv); }
  }
  function frame(now) { raf = 0; tick(now); }
  function kick() { if (!raf) raf = W.requestAnimationFrame(frame); }

  W.addEventListener('scroll', kick, { passive: true });
  if (AF && AF.on && AF.touch) AF.on(function (y, now) { tick(now); });
  var mt = 0;
  function remeasure() { if (!mt) mt = W.requestAnimationFrame(function () { mt = 0; measure(); }); }
  W.addEventListener('resize', remeasure);
  W.addEventListener('load', remeasure);
  if (W.ResizeObserver) new ResizeObserver(remeasure).observe(main);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(remeasure);
  W.QGround = { state: function () { return { s: sN, target: sT, ease: EASE, walks: S.map(function (q) { return [q.k, M.round(q.y0 || 0), M.round(q.y1 || 0), q.dur || 0]; }) }; } };
  measure();
})();

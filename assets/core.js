/* core.js - QC: the one engine every section of the QCell concept uses. No library (no GSAP, no Lenis).
   Loaded after afscroll.js, before every section script (all are `defer`, so order in the page = run order).

   THE FLICK LAW: on a phone nothing is placed from window.scrollY or getBoundingClientRect inside a frame.
   Everything that FOLLOWS the scroll goes through QC.pin / QC.through / QC.frame, which read AfScroll (the page's real
   position on every frame, eased 70 ms on touch, 110 ms on desktop so a wheel step glides). Pins are CSS sticky on every
   device: the browser's own compositor holds them, a script never switches anything to fixed.

   THE API
   QC.touch / QC.reduced / QC.still      booleans (touch screen · prefers-reduced-motion · #still in the URL = no entrances)
   QC.vh()                               the viewport height, steady while a phone's toolbar slides
   QC.ready(fn)                          run fn when the page and this engine are ready (safe to call any time)
   QC.pin(section, render)               a pinned scene. Markup:  <section class="pin" style="--pin:2.5"> <div class="pin-stage">..</div> </section>
                                         (base.css: the section is 100lvh + --pin x 100svh tall, the stage sticks to the top).
                                         render(p, section) gets p = 0..1 across the pin, on every frame the page moves, never twice for one p.
   QC.through(el, render)                render(p, el): p = 0 when el's top meets the screen's bottom, 1 when its bottom leaves the top (parallax, scrub).
   QC.frame(fn)                          fn(y, now, dt) on every frame while the page moves (y = the eased real position).
   QC.loop(el, fn)                       fn(now, dt) on every frame while el is on screen and the tab is visible (canvas / time animation). Returns {stop()}.
   QC.inview(el, fn, margin)             fn(true|false) when el enters / leaves the screen. margin like '0px 0px -12% 0px'.
   QC.reveal(scope)                      wires [data-rv] inside scope (default: document). base.css animates .rv-in. Called once by itself at ready.
   QC.count(el, to, opts)                counts el's text up to `to` (opts: dur ms, dec decimals, pre, suf, sep). Honest numbers only.
   QC.sfx(name, opts)                    plays a named effect when the sound is on (QSound.play). Never throws.
   QC.clamp / QC.lerp / QC.ease.{out,inOut,expo} / QC.map(v, a, b)   small maths
   QC.measure()                          re-measure every scene (call after you change the page's height). */
(function (W) {
  'use strict';
  if (W.QC) return;
  var d = document, root = d.documentElement, M = Math, AF = W.AfScroll;
  var touch = !!(AF ? AF.touch : (W.matchMedia && W.matchMedia('(hover: none), (pointer: coarse)').matches));
  var reduced = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var still = /#still/.test(location.hash);
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  root.classList.add(touch ? 'is-touch' : 'is-mouse'); if (still) root.classList.add('is-still');

  /* the viewport height: a phone's toolbar slides while the page scrolls and innerHeight changes with it; scenes use the
     height read at rest, renewed only when the width changes (a rotation, a desktop resize) */
  var vw = W.innerWidth, vhv = W.innerHeight;
  function vh() { return vhv; }

  /* ---- the frame clock: runs only while the page moves or settles ---- */
  var subs = [], scenes = [], raf = 0, last = 0, ey = W.scrollY || 0, scT = -1e9, forced = true;
  var TAU = touch ? 70 : 110;
  if (AF && AF.on) AF.on(function () { });                 // keeps AfScroll's own clock alive so its blend resets at rest
  function real(now) { return AF && touch ? AF.get(now) : (W.scrollY || 0); }
  function tick(now) {
    raf = 0;
    var dt = last ? M.min(100, now - last) : 16.7; last = now;
    var ty = real(now);
    if (reduced || forced || M.abs(ty - ey) > 2600) ey = ty; else { ey += (ty - ey) * (1 - M.exp(-dt / TAU)); if (M.abs(ty - ey) < 0.08) ey = ty; }
    for (var i = 0; i < scenes.length; i++) drawScene(scenes[i], ey, forced);
    for (var j = 0; j < subs.length; j++) { try { subs[j](ey, now, dt); } catch (e) { /* */ } }
    forced = false;
    if (ey !== ty || now - scT < 650) raf = W.requestAnimationFrame(tick); else last = 0;
  }
  function wake() { if (!raf) raf = W.requestAnimationFrame(tick); }
  W.addEventListener('scroll', function () { scT = performance.now(); wake(); }, { passive: true });

  /* ---- scenes: measured at rest, drawn from the eased position ---- */
  function pageTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
  function measureScene(s) {
    var h = s.el.offsetHeight, top = pageTop(s.el), H = vh();
    if (s.kind === 'pin') { var st = s.stage ? s.stage.offsetHeight : H; s.a = top; s.b = top + M.max(1, h - st); }
    else { s.a = top - H; s.b = top + h; }
  }
  function drawScene(s, y, force) {
    var p = clamp((y - s.a) / ((s.b - s.a) || 1), 0, 1);
    if (!force && p === s.p) return;
    s.p = p; try { s.render(p, s.el); } catch (e) { /* */ }
  }
  var mT = 0;
  function measure() { for (var i = 0; i < scenes.length; i++) measureScene(scenes[i]); forced = true; wake(); }
  function measureSoon() { clearTimeout(mT); mT = setTimeout(measure, 120); }
  function addScene(kind, el, render) {
    if (!el) return null;
    var s = { kind: kind, el: el, render: render, p: -1, a: 0, b: 1, stage: kind === 'pin' ? el.querySelector('.pin-stage') : null };
    scenes.push(s); measureScene(s); drawScene(s, ey, true); wake();
    return s;
  }
  W.addEventListener('resize', function () {
    if (W.innerWidth !== vw || !touch) { vw = W.innerWidth; vhv = W.innerHeight; }   // a toolbar sliding is not a resize
    measureSoon();
  });
  W.addEventListener('load', measure);
  W.addEventListener('orientationchange', function () { setTimeout(function () { vw = W.innerWidth; vhv = W.innerHeight; measure(); }, 300); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measureSoon);
  if (W.ResizeObserver) { try { new ResizeObserver(measureSoon).observe(d.body || root); } catch (e) { /* */ } }

  /* ---- on-screen watching ---- */
  function inview(el, fn, margin) {
    if (!el) return null;
    if (!('IntersectionObserver' in W)) { fn(true); return null; }
    var io = new IntersectionObserver(function (es) { for (var i = 0; i < es.length; i++) fn(es[i].isIntersecting, es[i]); }, { rootMargin: margin || '0px', threshold: 0 });
    io.observe(el); return io;
  }
  function loop(el, fn) {
    var on = false, vis = !d.hidden, id = 0, lt = 0, dead = false;
    function f(now) { id = 0; if (!on || !vis || dead) { lt = 0; return; } var dt = lt ? M.min(100, now - lt) : 16.7; lt = now; try { fn(now, dt); } catch (e) { /* */ } id = W.requestAnimationFrame(f); }
    function go() { if (on && vis && !dead && !id) id = W.requestAnimationFrame(f); }
    inview(el, function (v) { on = v; go(); }, '120px 0px');
    d.addEventListener('visibilitychange', function () { vis = !d.hidden; go(); });
    return { stop: function () { dead = true; } };
  }

  /* ---- reveals: [data-rv] gets .rv-in once it is on screen (base.css holds the motion; data-rv-d="120" = delay ms) ---- */
  function reveal(scope) {
    var els = (scope || d).querySelectorAll('[data-rv]:not(.rv-set)');
    if (!els.length) return;
    var show = function (el) { var dl = +el.getAttribute('data-rv-d') || 0; if (dl) el.style.transitionDelay = dl + 'ms'; el.classList.add('rv-in'); };
    if (still || reduced || !('IntersectionObserver' in W)) { for (var i = 0; i < els.length; i++) { els[i].classList.add('rv-set'); show(els[i]); } return; }
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { show(es[i].target); io.unobserve(es[i].target); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    for (var k = 0; k < els.length; k++) { els[k].classList.add('rv-set'); io.observe(els[k]); }
  }

  /* ---- off-screen sections pause their CSS animations and videos (base.css: .offscr) ---- */
  function offscreen() {
    if (!('IntersectionObserver' in W)) return;
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        var el = es[i].target, v = es[i].isIntersecting; el.classList.toggle('offscr', !v);
        var vids = el.querySelectorAll('video[data-auto]');
        for (var k = 0; k < vids.length; k++) { try { if (v) { var pr = vids[k].play(); if (pr && pr.catch) pr.catch(function () { }); } else vids[k].pause(); } catch (e) { /* */ } }
      }
    }, { rootMargin: '320px 0px', threshold: 0 });
    var secs = d.querySelectorAll('main > section, main > div.pin, body > footer');
    for (var i = 0; i < secs.length; i++) io.observe(secs[i]);
  }

  /* ---- a number that counts up (only ever to a true number) ---- */
  function count(el, to, o) {
    o = o || {}; var dur = o.dur || 1400, dec = o.dec || 0, pre = o.pre || '', suf = o.suf || '', sep = o.sep == null ? ',' : o.sep, t0 = 0;
    function fmt(v) { var s = v.toFixed(dec), a = s.split('.'); a[0] = a[0].replace(/\B(?=(\d{3})+(?!\d))/g, sep); return pre + a.join('.') + suf; }
    if (reduced || still) { el.textContent = fmt(to); return; }
    (function f(now) { if (!t0) t0 = now; var k = clamp((now - t0) / dur, 0, 1), e = 1 - M.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) W.requestAnimationFrame(f); })(performance.now());
  }

  var readyQ = [], isReady = false;
  function ready(fn) { if (isReady) { try { fn(); } catch (e) { W.console && console.error(e); } } else readyQ.push(fn); }
  function boot() {
    isReady = true; vw = W.innerWidth; vhv = W.innerHeight;
    reveal(); offscreen();
    for (var i = 0; i < readyQ.length; i++) { try { readyQ[i](); } catch (e) { W.console && console.error(e); } }
    readyQ = []; measure();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  W.QC = {
    touch: touch, reduced: reduced, still: still, vh: vh, ready: ready, measure: measure,
    pin: function (el, render) { return addScene('pin', el, render); },
    through: function (el, render) { return addScene('through', el, render); },
    frame: function (fn) { subs.push(fn); wake(); },
    loop: loop, inview: inview, reveal: reveal, count: count,
    y: function () { return ey; },
    sfx: function (name, o) { try { if (W.QSound && W.QSound.play) W.QSound.play(name, o); } catch (e) { /* */ } },
    clamp: clamp,
    lerp: function (a, b, t) { return a + (b - a) * t; },
    map: function (v, a, b) { return clamp((v - a) / ((b - a) || 1), 0, 1); },
    ease: {
      out: function (t) { return 1 - M.pow(1 - t, 3); },
      inOut: function (t) { return t < .5 ? 4 * t * t * t : 1 - M.pow(-2 * t + 2, 3) / 2; },
      expo: function (t) { return t >= 1 ? 1 : 1 - M.pow(2, -10 * t); }
    }
  };
})(window);

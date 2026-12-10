/* 34-home.js - home internet. The visitor picks a kind (MAX, LUX, QFiber, Wi-Max) and a speed: the photographed room gets brighter.
   The light is a picture of "more speed, more of the home online" (light level = the plan's speed step, 1..8); every number is QCell's own.
   ALL THE COPY AND EVERY PRICE IS IN THIS ONE BLOCK (sources: qcell.gm/mobile-broadband-plans, /qfiber, /wimax; see _reports\facts-34-home.md). */
(function (W) {
  'use strict';
  var DATA = {
    tiersLabel: 'Speed in Mbps',
    pre: 'Prepaid', post: 'Postpaid',
    app: { ios: 'https://apps.apple.com/ae/app/qcell/id1492695954', android: 'https://play.google.com/store/apps/details?id=com.qcell' },
    fams: {
      max: {
        kick: '4G+ broadband · MAX plans', start: 2,
        note: 'Buy it in the QCell app or at your nearest customer care centre.',
        acts: [['app-ios', 'Get it in the QCell app'], ['app-android', 'Google Play'], ['https://qcell.gm/mobile-broadband-plans/', 'On qcell.gm']],
        tiers: [
          { s: '3', lv: 2, data: '150GB', pre: '1,500' }, { s: '4', lv: 3, data: '250GB', pre: '1,900' }, { s: '5', lv: 4, data: '600GB', pre: '2,280' },
          { s: '6', lv: 5, data: '700GB', pre: '2,755' }, { s: '7', lv: 6, data: '800GB', pre: '3,325' }, { s: '8', lv: 7, data: '900GB', pre: '4,275' },
          { s: '10', lv: 8, data: '1TB', pre: '5,200' }
        ],
        chips: ['{data} of data', 'Valid for 30 days']
      },
      lux: {
        kick: '4G+ broadband · LUX plans', start: 3,
        note: 'Prepaid or postpaid. Buy it in the QCell app or at your nearest customer care centre.',
        acts: [['app-ios', 'Get it in the QCell app'], ['app-android', 'Google Play'], ['https://qcell.gm/mobile-broadband-plans/', 'On qcell.gm']],
        tiers: [
          { s: '2', lv: 1, pre: '3,800', post: '4,000' }, { s: '3', lv: 2, pre: '4,560', post: '4,800' }, { s: '4', lv: 3, pre: '5,510', post: '5,800' },
          { s: '5', lv: 4, pre: '6,650', post: '7,000' }, { s: '6', lv: 5, pre: '8,550', post: '9,000' },
          { s: '∞', word: 'Unlimited', say: 'Unlimited speed', lv: 8, pre: '10,500', post: '11,000' }
        ],
        chips: ['Unlimited data', 'Valid for 30 days']
      },
      fiber: {
        kick: 'QFiber · fibre to the home', lv: 8,
        big: '10 to 150', unit: 'Mbps',
        line: 'Pure fibre-optic cable. Plans from 10 to 150 Mbps.',
        chips: ['Free site survey', 'First month on QCell: 30 days of 20Mbps'],
        prices: [['Installation from', '5,000']],
        note: 'For homes, SMEs and corporate offices. Call the QFiber line and QCell surveys your place at no cost.',
        acts: [['tel:145', 'Call 145'], ['tel:+220833003779', '+220 83 300 3779'], ['https://qcell.gm/qfiber/', 'On qcell.gm']]
      },
      wimax: {
        kick: 'Wi-Max · long-distance broadband', lv: 6,
        word: 'Long distance.',
        line: 'High-speed internet that reaches over long distances.',
        chips: ['A larger bandwidth', '4G+ internet speeds'],
        note: 'Pay for it in the QCell app. For more, call customer care.',
        acts: [['tel:111', 'Call 111'], ['app-ios', 'QCell app'], ['https://qcell.gm/wimax/', 'On qcell.gm']]
      }
    }
  };

  var d = document, sec = d.getElementById('home'), QC = W.QC;
  if (!sec || !QC) return;
  var $ = function (s) { return sec.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };

  if (W.QSound && W.QSound.define) {
    W.QSound.define('hm-on', function (k, t, o) { var n = Math.max(1, Math.min(4, (o && o.n) || 1)), f = [659.25, 783.99, 987.77, 1318.5]; for (var i = 0; i < n; i++) k.bell(t + i * .09, f[i], .13, .7, -.3 + i * .2); });
    W.QSound.define('hm-off', function (k, t) { k.osc(t, 'sine', 520, 330, .18, .01, .11, .22); });
    W.QSound.define('hm-link', function (k, t) { k.noise(t, .5, 'bandpass', 700, 4200, 1.2, .07, .2); k.bell(t + .42, 1174.66, .13, .9, .2); });
  }

  QC.ready(function () {
    var scene = $('.hm-scene'), tabs = $$('.hm-tab'), tiersBox = $('.hm-tiers'), kick = $('.hm-kick'), big = $('.hm-big'), rows = $('.hm-rows'), prices = $('.hm-prices'), note = $('.hm-note'), acts = $('.hm-acts');
    if (!scene || !tabs.length) return;
    var fam = 'max', idx = DATA.fams.max.start, level = 0, awake = false, memo = {};

    function setLevel(n) { var prev = level; level = n; scene.style.setProperty('--hm-l', (n / 8).toFixed(3)); scene.style.setProperty('--hm-d', (.6 * (1 - n / 8) * (1 - n / 8)).toFixed(3)); return n - prev; }   // the room's light: 0 (dusk) .. 1 (every lamp on)
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
    function act(a, first) {
      var href = a[0] === 'app-ios' ? DATA.app.ios : a[0] === 'app-android' ? DATA.app.android : a[0];
      return '<a class="' + (first ? 'btn btn-primary' : 'hm-lnk') + '" href="' + href + '"' + (href.indexOf('http') === 0 ? ' rel="noopener"' : '') + '>' + esc(a[1]) + '</a>';
    }
    /* 1208g - THE SPEED STREAM (his note: «make something creative like the dots of the signature website ... tell the audience they can choose and
       click»). The rail is a thin current of tiny glittering points in the signature's grammar (white-hot cores, gold halos, 0.6-1.6 px) flowing
       towards the faster speeds; it burns gold up to the picked speed and pools brightest around it (a few points circle the orb), past it only a
       faint white dust runs on. Each stop is a small lamp, the picked one an orb; a tap leaves a soft ripple, and the first time the rail is seen
       the next speed pulses once. One 2D canvas, DPR <= 2, 30 fps, paused off-screen (QC.loop), a still frame under reduced motion / #still. */
    var rail = (function () {
      var cv = d.createElement('canvas'), g = cv.getContext && cv.getContext('2d'), M = Math, TAU = M.PI * 2, i, Wd = 0, Hd = 0, dpr = 1, xs = [], uSel = 0, xSel = 0, surge = 0, lt = 0;
      if (!g) return { cv: null, size: function () {}, pick: function () {} };
      cv.className = 'hm-rail'; cv.setAttribute('aria-hidden', 'true');
      function rnd(n) { var x = M.sin(n * 127.1 + 311.7) * 43758.5453; return x - M.floor(x); }
      function sprite(st) { var c = d.createElement('canvas'); c.width = c.height = 48; var x = c.getContext('2d'), r = x.createRadialGradient(24, 24, 0, 24, 24, 24); st.forEach(function (s) { r.addColorStop(s[0], s[1]); }); x.fillStyle = r; x.fillRect(0, 0, 48, 48); return c; }
      var GOLD = sprite([[0, 'rgba(255,255,255,1)'], [.15, 'rgba(255,248,226,1)'], [.3, 'rgba(255,214,140,.7)'], [.52, 'rgba(250,141,37,.22)'], [.78, 'rgba(242,101,41,.05)'], [1, 'rgba(242,101,41,0)']]);
      var DUST = sprite([[0, 'rgba(255,255,255,.95)'], [.2, 'rgba(225,238,255,.7)'], [.45, 'rgba(160,200,240,.16)'], [1, 'rgba(160,200,240,0)']]);
      var N = 460, NO = 18, P = [], O = [];
      for (i = 0; i < N; i++) P.push({ u: rnd(i + 3), v: (rnd(i + 7) + rnd(i + 8) + rnd(i + 9) - 1.5) / 1.5, z: rnd(i + 11), sp: .7 + .6 * rnd(i + 13), tw: rnd(i + 17) * TAU });
      for (i = 0; i < NO; i++) O.push({ a: rnd(i + 40) * TAU, r: .8 + .5 * rnd(i + 41), z: rnd(i + 42), w: (rnd(i + 43) > .5 ? 1 : -1) * (1.2 + 1.4 * rnd(i + 44)), tw: rnd(i + 45) * TAU });
      function lamp(s, x, y, r, a) { if (a <= .015) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); }
      function size() {
        var host = cv.parentNode; if (!host) return; Wd = host.offsetWidth; Hd = 34; if (!Wd) return;
        dpr = M.min(W.devicePixelRatio || 1, (W.QC && W.QC.touch) ? 1.5 : 2); var bw = M.round(Wd * dpr), bh = M.round(Hd * dpr); if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }   // 1209 COOL: DPR <= 2, no realloc when a phone's toolbar slides
        xs = []; var bs = host.querySelectorAll('.hm-tier'); for (var j = 0; j < bs.length; j++) xs.push(bs[j].offsetLeft + bs[j].offsetWidth / 2);
        pick(false); if (calm) draw(performance.now());
      }
      function pick(go) { if (xs.length) { xSel = xs[M.min(idx, xs.length - 1)]; uSel = xSel / Wd; } if (go) surge = 1; }
      var calm = QC.reduced || QC.still;
      function draw(now) {
        if (!Wd) { size(); if (!Wd) return; }
        var dt = calm ? 0 : (lt ? M.min(.05, (now - lt) / 1000) : .016), t = calm ? 2.4 : now / 1000, k = dpr, mid = 17 * k, x0 = (xs[0] || 0) * k, x1 = (xs[xs.length - 1] || Wd) * k, q, p;
        lt = now; surge = M.max(0, surge - dt * 1.4);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cv.width, cv.height);
        g.globalCompositeOperation = 'lighter';
        var xs0 = xSel * k;
        for (q = 0; q < N; q++) {
          p = P[q]; p.u += dt * (.05 + .05 * p.sp) * (1 + 2.2 * surge); if (p.u > 1) p.u -= 1;
          var x = x0 - 10 * k + p.u * (x1 - x0 + 20 * k), th = p.u * 9 + t * 1.3 + p.v * 2;
          var y = mid + M.sin(p.u * 7.5 + t * .9) * 1.6 * k + p.v * 2.6 * k * M.cos(th), near = .5 + .5 * p.v * M.sin(th);
          var edge = M.min(1, (x - x0 + 10 * k) / (14 * k), (x1 + 10 * k - x) / (14 * k)); if (edge <= 0) continue;
          var tw = .6 + .4 * M.sin(t * (2.4 + 2 * p.z) + p.tw), pool = M.exp(-M.pow((x - xs0) / (26 * k), 2));
          if (x <= xs0 + 4 * k) lamp(GOLD, x, y, k * (1.3 + 1.6 * near + 1.2 * pool), (.5 + .45 * near + .45 * pool + .3 * surge) * tw * edge);
          else lamp(DUST, x, y, k * (1 + 1 * near), (.16 + .26 * near) * tw * edge * (p.z > .2 ? 1 : 0));
        }
        for (q = 0; q < NO; q++) {                                       // a few points circle the picked orb
          p = O[q]; p.a += dt * p.w * (1 + surge); var rr = (10 + 5 * p.r + 4 * surge) * k;
          lamp(GOLD, xs0 + M.cos(p.a) * rr, mid + M.sin(p.a) * rr * .55, k * (1.1 + 1.3 * p.z), (.4 + .55 * p.z) * (.6 + .4 * M.sin(t * 3 + p.tw)));
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      }
      W.addEventListener('resize', function () { size(); });
      if (calm) setTimeout(size, 200); else QC.loop(tiersBox, draw, { fps: 30 });
      return { cv: cv, size: size, pick: pick };
    })();
    function ripple(b, cls) { if (!b || QC.reduced) return; var s = d.createElement('span'); s.className = 'hm-rip' + (cls ? ' ' + cls : ''); s.setAttribute('aria-hidden', 'true'); b.appendChild(s); setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1500); }
    function swap(el) { el.classList.remove('hm-swap'); void el.offsetWidth; el.classList.add('hm-swap'); }
    function tierButtons() {
      var f = DATA.fams[fam], h = '';
      if (!f.tiers) { tiersBox.innerHTML = '<p class="hm-tiers-facts">' + esc(f.line) + '</p>'; return; }
      h = '<div class="hm-tiers-h"><p class="hm-tiers-l">' + esc(DATA.tiersLabel) + '</p><p class="hm-hint" aria-hidden="true"><i></i>Tap a speed</p></div><div class="hm-tiers-r">';
      for (var i = 0; i < f.tiers.length; i++) h += '<button class="hm-tier' + (i === idx ? ' hm-sel' : i < idx ? ' hm-under' : '') + '" type="button" data-i="' + i + '" data-quiet aria-pressed="' + (i === idx) + '" aria-label="' + esc(f.tiers[i].say || (f.tiers[i].s + ' Mbps')) + '">' + esc(f.tiers[i].s) + '</button>';
      tiersBox.innerHTML = h + '</div>';
      var rr = tiersBox.querySelector('.hm-tiers-r'); if (rr && rail.cv) { rr.insertBefore(rail.cv, rr.firstChild); rail.size(); }
    }
    function panel() {
      var f = DATA.fams[fam], t = f.tiers ? f.tiers[idx] : null, i, h;
      kick.textContent = f.kick;
      var word = t ? t.word : f.word;
      big.classList.toggle('hm-word', !!word); big.classList.toggle('hm-range', !word && !t); big.parentNode.classList.toggle('hm-stack', !t);
      big.innerHTML = word ? esc(word) : esc(t ? t.s : f.big) + '<small>' + esc(f.unit || 'Mbps') + '</small>';
      for (h = '', i = 0; i < f.chips.length; i++) h += '<li>' + esc(f.chips[i].replace('{data}', t && t.data || '')) + '</li>';
      rows.innerHTML = h;
      var pr = t ? [[DATA.pre, t.pre]].concat(t.post ? [[DATA.post, t.post]] : []) : (f.prices || []);
      for (h = '', i = 0; i < pr.length; i++) h += '<span class="hm-pr hm-pr-' + (i + 1) + '"><i>' + esc(pr[i][0]) + '</i><span class="price"><small>D</small>' + esc(pr[i][1]) + '</span></span>';
      prices.innerHTML = h;
      note.textContent = f.note;
      for (h = '', i = 0; i < f.acts.length; i++) h += act(f.acts[i], i === 0);
      acts.innerHTML = h;
    }
    function show(sound) {
      var f = DATA.fams[fam], lv = f.tiers ? f.tiers[idx].lv : f.lv;
      panel();
      if (!awake) return;                                   // the room wakes the first time it is seen
      var diff = setLevel(lv);
      if (sound === 'fam' && (fam === 'fiber' || fam === 'wimax')) QC.sfx('hm-link');
      else if (sound) QC.sfx(diff >= 0 ? 'hm-on' : 'hm-off', { n: Math.max(1, Math.min(4, diff)) });
    }

    for (var i = 0; i < tabs.length; i++) (function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-fam'); if (f === fam) return;
        if (DATA.fams[fam].tiers) memo[fam] = idx;
        fam = f; idx = DATA.fams[f].tiers ? (memo[f] != null ? memo[f] : DATA.fams[f].start) : 0;
        for (var j = 0; j < tabs.length; j++) { var on = tabs[j] === b; tabs[j].classList.toggle('hm-sel', on); tabs[j].setAttribute('aria-selected', on ? 'true' : 'false'); }
        tierButtons(); show('fam'); swap(big); swap(prices);
        if (QC.measure) QC.measure();
      });
    })(tabs[i]);
    tiersBox.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.hm-tier') : null; if (!b) return;
      var n = +b.getAttribute('data-i'); if (n === idx) return;
      idx = n;
      var all = tiersBox.querySelectorAll('.hm-tier');
      for (var j = 0; j < all.length; j++) { all[j].classList.toggle('hm-sel', j === idx); all[j].classList.toggle('hm-under', j < idx); all[j].setAttribute('aria-pressed', j === idx ? 'true' : 'false'); }
      show('tier'); swap(big); swap(prices); rail.pick(true); ripple(b); if (ev.isTrusted) tiersBox.classList.add('hm-used');
    });

    tierButtons(); show();
    /* the first time the rail is seen: the next speed pulses once, so it reads as a choice a thumb can make */
    var cued = false;
    if (!QC.still && !QC.reduced) QC.inview(tiersBox, function (v) {
      if (!v || cued || !tiersBox.querySelector('.hm-tier')) return; cued = true;
      setTimeout(function () { var b = tiersBox.querySelector('.hm-tier[data-i="' + (idx + 1) + '"]') || tiersBox.querySelector('.hm-tier[data-i="' + (idx - 1) + '"]'); ripple(b, 'hm-cue'); setTimeout(function () { ripple(b, 'hm-cue'); }, 260); }, 700);
    }, '0px 0px -25% 0px');
    if (QC.still || QC.reduced) { awake = true; setLevel(DATA.fams[fam].tiers[idx].lv); }
    else QC.inview($('.hm-shot'), function (v) { if (v && !awake) { awake = true; show('tier'); } }, '0px 0px -30% 0px');

    /* THE SITE TELLS YOU WHAT TO DO (law 45, Afford): the speed dots step once by themselves (the number, the price and the room's light change), then a
       ghost fingertip taps the next one; the four kinds get one sweep. The first touch on the pane ends it. */
    if (W.Afford && !QC.still) {
      var hFrom = idx, tierBtn = function (i) { return tiersBox.querySelector('.hm-tier[data-i="' + i + '"]'); };
      W.Afford.demo(tiersBox, {
        id: 'hm-tiers', touch: $('.hm-pick'), when: function () { return awake && !!tierBtn(0); },
        steps: [function () { hFrom = idx; var b = tierBtn(idx + 1) || tierBtn(idx - 1); if (b) b.click(); }, function () { var b = tierBtn(hFrom); if (b) b.click(); }], stepGap: 1250, hintDelay: 400,
        hint: 'tap', loops: 2,                                     // 1208g: the words live in the rail's own header (.hm-hint), never over the label
        path: function (t, host) { var b = tierBtn(hFrom + 1) || tierBtn(hFrom - 1) || host, r = host.getBoundingClientRect(), q = b.getBoundingClientRect(); return { x: q.left - r.left + q.width / 2, y: q.top - r.top + q.height / 2 }; }
      });
      W.Afford.tap(tabs, { id: 'hm-tabs', ghost: false, gap: 170 });
    }

    /* depth: the room drifts slowly, the near lights faster (transform only, through the engine) */
    var photo = $('.hm-photo'), bokeh = $('.hm-bokeh');
    if (photo && bokeh && !QC.reduced && !QC.still) QC.through(scene, function (p) {
      var y = p - .5;
      photo.style.transform = 'translate3d(0,' + (y * 44).toFixed(1) + 'px,0)';
      bokeh.style.transform = 'translate3d(0,' + (y * -70).toFixed(1) + 'px,0)';
    });
  });
})(window);

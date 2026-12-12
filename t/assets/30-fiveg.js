/* 30-fiveg.js - the 5G opening (round 1207). Three living pieces, one plan state:
   THE FIELD  behind her: thousands of lamp particles (white-hot cores, orange halos, some cool blue) flowing as slow silk ribbons with depth of field.
              WebGL points, every position computed in the vertex shader (no CPU work per frame); the finger parts the silk; scroll drifts the phase.
              DPR <= 2, paused off-screen (QC.loop), one still frame under reduced motion / #still.
   THE DIAL   climbs 0 -> the plan's speed by itself when it enters the view, then every tap steps to the next plan (10 -> 25 -> 50 -> 100 -> 10), the arc sweeping.
              Lamp particles orbit the ring, their speed tied to the Mbps. The pill = the 1 GB film time: 8,000 megabits / speed (13:20, 5:20, 2:40, 1:20).
              1206 BUG (his «I'm clicking it, it's not going up, and it didn't move when I entered»): the old dial had no entry trigger at all (it sat on GO), and its
              ramp used a back-ease that reached and clamped at the target in ~0.45 s of a 1.15 s ramp - on the default 100 plan a tap read 100 -> 100, nothing seen.
              1208i (his «start at level 10, stay 1-2 seconds, then go to 25 ... tell them in a better way ... write on the dot»): it shows 10 on arrival,
              holds 1.5 s, climbs to 25 with the landing burst and rests there; then a glass «Drag me» pill rides the handle dot (a curved arrow along the
              ring), breathing, gone for good after the first drag or tap. The handle (and a sideways drag on the ring) turns the dial; a tap still steps.
   THE CARD   his pick C3: the glass-orange chip slides, the price counts, dots run a path from the picked plan to the name. Picking a plan moves the dial, and back. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('fiveg'), QC = W.QC;
  if (!sec || !QC) return;
  var $ = function (s) { return sec.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  var STOPS = [10, 25, 50, 100], PRICES = [2500, 4000, 7000, 12000], MEGABITS = 8000, TAU = Math.PI * 2;
  var calm = QC.reduced || QC.still;

  /* THE DIAL IS CALM (1209, his «far too many sound effects ... annoying»): the old dial played a tone on every plan it passed while dragging
     (fg-up / fg-down from the card's fx), on every tap, plus the landing dots. Now ONE place makes its sound - settle(), when the dial comes to
     rest: one soft tick (fg-tick) only if it rests on a NEW value and the last tick is >= .7 s old; the first climb ends on one gentle settle
     (fg-land). Never a sound while dragging, never during the climb. The voices live in sound.js (owned there). */
  var lastSnd = -1, lastSndT = -9, dragging = false;            // dragging: the finger is on the ring - silent until it lets go
  function settle(v, first) {
    if (dragging) return;
    var t = performance.now() / 1000;
    if (first) { lastSnd = v; lastSndT = t; QC.sfx('fg-land'); return; }
    if (v === lastSnd || t - lastSndT < .7) return;
    lastSnd = v; lastSndT = t; QC.sfx('fg-tick');
  }

  function sprite(stops) {
    var c = d.createElement('canvas'); c.width = c.height = 96; var g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    stops.forEach(function (s) { r.addColorStop(s[0], s[1]); }); g.fillStyle = r; g.fillRect(0, 0, 96, 96); return c;
  }
  var LAMP = sprite([[0, 'rgba(255,255,255,1)'], [.1, 'rgba(255,251,238,1)'], [.2, 'rgba(255,216,140,.86)'], [.42, 'rgba(255,133,0,.42)'], [.72, 'rgba(242,101,41,.11)'], [1, 'rgba(242,101,41,0)']]);
  var COOL = sprite([[0, 'rgba(255,255,255,1)'], [.12, 'rgba(225,240,255,.95)'], [.3, 'rgba(120,190,255,.5)'], [.7, 'rgba(43,140,230,.1)'], [1, 'rgba(43,140,230,0)']]);
  function lamp(g, s, x, y, r, a) { if (a <= .01) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function frac(x) { return x - Math.floor(x); }
  function mmss(s) { s = Math.round(s); var m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  QC.ready(function () {
    var plan = 1, dialApi = null, cardApi = null;
    function choose(i, from) {                       // ONE plan state: the dial and the card both follow it
      plan = (i + STOPS.length) % STOPS.length;
      if (from !== 'init' && from !== 'dial' && dialApi) dialApi.go(plan);
      if (from !== 'init' && from !== 'card' && cardApi) cardApi.pick(plan);
      $$('[data-fg="v"]').forEach(function (e) { e.textContent = STOPS[plan]; });
    }

    /* =================== THE FIELD (WebGL) =================== */
    (function field() {
      var hero = $('.fg-hero'), cv = $('.fg-field'); if (!hero || !cv) return;
      var gl = null; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); } catch (e) { /* */ }
      if (!gl) return;                                             // the painted ground stays: night-to-ocean blue with warm light
      var VS = [
        'attribute vec4 aP;uniform float uT,uAsp,uScroll,uDpr,uFocus,uArr,uL,uLB;uniform vec3 uPtr;uniform vec4 uK;varying vec3 vC;varying float vA,vSharp,vD;',
        'float h(float n){return fract(sin(n)*43758.5453);}',
        // 1212h THE JOIN: chapter 1's lamp ground carried over the seam (the same 1-2 px cores, orange halos, gliding down), band = canvas top .. above the words
        'vec3 lamp(float li,float t){float ls=li*1.618+3.7;float f=fract(h(ls+1.)+t*.011);return vec3((h(ls)*2.-1.)*1.04+sin(t*.13+ls)*.012,mix(1.,uLB,f),f);}',
        'void main(){float u=aP.x,v=aP.y,rib=aP.z,s=aP.w;vec3 p;float pu=0.;vD=0.;',
        ' if(rib<-1.5){vec3 L=lamp(s,uT);float ls=s*1.618+3.7;float lit=step(.93,h(ls+2.));',
        '  gl_Position=vec4(L.xy,0.,1.);gl_PointSize=(4.4+1.8*h(ls+5.)+lit*1.6)*uDpr;vSharp=1.;vD=1.;',
        '  vC=mix(vec3(1.,.58,.18),vec3(1.,.97,.9),lit*.85+.15*h(ls+8.));',
        '  vA=(.62+.38*sin(uT*(.7+h(ls+5.)*1.6)+ls*6.))*smoothstep(0.,.08,L.z)*smoothstep(1.,.7,L.z)*(1.+lit*.6)*(1.-smoothstep(.04,.86,uArr));',
        ' }else{',
        ' vec3 cool=vec3(.42,.72,1.),hot=vec3(1.,.95,.86),warm=vec3(1.,.56,.16);',
        ' if(rib<0.){p=vec3((h(s)*2.-1.)*1.7,mod(h(s+1.)*2.8+uT*.012*(.4+h(s+3.)),2.8)-1.4,.7-h(s+2.)*2.8);p.x+=sin(uT*.06+s)*.06;vC=mix(cool,warm,step(.55,h(s+9.)));}',
        ' else{float ph=rib*1.83;float x=mix(-1.65,1.65,u);float w=.085+.05*h(rib+.5);',
        '  float wave=sin(u*3.1+uT*.2+ph+uScroll*1.4)*.26+sin(u*6.7-uT*.27+ph*1.3)*.055;',
        '  float th=u*4.4+uT*.16+ph;float yb=-.62+rib*.14+(u-.5)*.62;',
        '  p=vec3(x,yb+wave+v*w*cos(th),v*w*sin(th)*2.4+sin(u*2.1+rib*1.7)*.42-rib*.1);',
        '  p+=(vec3(h(s),h(s+1.),h(s+2.))-.5)*.016;',
        '  pu=exp(-pow(fract(u*1.15-uT*.085+rib*.37)-.5,2.)*120.);',
        '  float pk=h(s+8.)+(u-.5)*.6;vC=pk<.34?cool:(pk<.52?hot:mix(hot,warm,.55+.45*h(s+4.)));vC=mix(vC,vec3(1.,.97,.92),pu*.7);}',
        ' vec2 dd=p.xy-uPtr.xy;float f=exp(-dot(dd,dd)*10.)*uPtr.z;p.xy+=normalize(dd+1e-4)*f*.15;p.z+=f*.18;',
        ' float ps=1.55/(2.7-p.z);float ys=uAsp<1.?uAsp*1.55:1.;',
        ' gl_Position=vec4(p.x*ps*(uAsp<1.?1.:.8),p.y*ps*ys,0.,1.);',
        ' float bl=abs(p.z-uFocus);float big=step(.94,h(s+6.));',
        ' gl_PointSize=(1.3+1.9*h(s+5.)+big*2.6)*ps*uDpr*(1.+bl*6.5)*(rib<0.?1.3:1.);',
        ' vA=(.7+.55*h(s+7.))/(1.+bl*bl*26.)*(1.+pu*1.6+big*.8)*(rib<0.?.42:1.);vA*=1.+f*1.5;',
        ' vSharp=1./(1.+bl*9.);',
        // THE PARTICLE BRAIN steal: each silk thread leaves a lamp of the ground (a white-hot spark), scatters, then organises into its ribbon.
        // uArr = how far the 5G opening has come up the screen (scroll-driven, eased in the clock); the right end of the silk forms first (the snake's side).
        ' if(rib>-.5&&uArr<.999){float st=(1.-u)*.5+h(s+12.)*.35;float e=smoothstep(st,st+.3,uArr*1.15);float fl=sin(3.1416*e);',
        '  vec3 L=lamp(floor(h(s+13.)*uL),0.);vec2 q=mix(L.xy,gl_Position.xy,e*e*(3.-2.*e))+(vec2(h(s+14.),h(s+15.))-.5)*.34*fl;',
        '  float k=step(uK.x,q.x)*step(q.x,uK.z)*step(uK.w,q.y)*step(q.y,uK.y);',
        '  gl_Position.xy=q;gl_PointSize=mix(gl_PointSize,2.2*uDpr,fl*.7);',
        '  vA=vA*smoothstep(.4,1.,e)+fl*.3*(1.-.72*k);vC=mix(vC,vec3(1.,.9,.74),fl*.55);vSharp=mix(vSharp,1.,fl);vD=(1.-e)*.6;}',
        ' }}'
      ].join('\n');
      var FS = [
        'precision mediump float;varying vec3 vC;varying float vA,vSharp,vD;',
        'void main(){vec2 q=gl_PointCoord*2.-1.;float r2=dot(q,q);if(r2>1.)discard;',
        ' float halo=mix(smoothstep(1.,.45,r2)*.5,exp(-r2*4.2),vSharp);float core=exp(-r2*30.)*vSharp;',
        ' vec3 c=(vC*halo*(.6+.55*vD)+mix(vec3(1.,.98,.94),vec3(1.,.78,.46),vD)*core)*vA;gl_FragColor=vec4(c,clamp(max(c.r,max(c.g,c.b))*.85,0.,1.));}'
      ].join('\n');
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
      var pr = gl.createProgram();
      try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); } catch (e) { if (W.console) console.warn('fiveg field', e); return; }
      gl.useProgram(pr);
      var phone = QC.touch || W.innerWidth < 700, RIBS = 5, PER = phone ? 1700 : 3400, DUST = phone ? 1100 : 2400;
      var LMP = Math.max(60, Math.round(150 * (hero.clientWidth || W.innerWidth) / 375));   // 1212h the join's lamps: about the density of the plan cards' lamp ground at its foot
      var N = RIBS * PER + DUST + LMP, data = new Float32Array(N * 4), o = 0, i, r;
      for (r = 0; r < RIBS; r++) for (i = 0; i < PER; i++) {         // threads across each ribbon: silk, not a noise cloud
        var sd = r * 9973 + i * 1.7; data[o++] = rnd(sd); data[o++] = (Math.floor(rnd(sd + 1) * 9) / 4 - 1) + (rnd(sd + 2) - .5) * .06; data[o++] = r; data[o++] = rnd(sd + 3) * 100;
      }
      for (i = 0; i < DUST; i++) { data[o++] = 0; data[o++] = 0; data[o++] = -1; data[o++] = rnd(77 + i) * 100; }
      for (i = 0; i < LMP; i++) { data[o++] = i / LMP; data[o++] = 0; data[o++] = -2; data[o++] = i; }
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var aP = gl.getAttribLocation(pr, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 0, 0);
      var U = {}; ['uT', 'uAsp', 'uScroll', 'uDpr', 'uFocus', 'uPtr', 'uArr', 'uL', 'uLB', 'uK'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
      gl.uniform1f(U.uL, LMP);
      var dpr = 1, w = 0, h = 0, vh = 812, hh = 600, head = $('.fg-head');
      function size() {
        var b = cv.getBoundingClientRect(); dpr = Math.min(W.devicePixelRatio || 1, 2); w = Math.max(1, Math.round(b.width * dpr)); h = Math.max(1, Math.round(b.height * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
        vh = W.innerHeight || 812; hh = hero.offsetHeight || 600;
        var r0 = head && head.getBoundingClientRect();                // the lamp band ends just above the 5G words; the sparks dim while they cross the words (uK)
        if (r0 && b.height) {
          var X = function (x) { return (x - b.left) / b.width * 2 - 1; }, Y = function (y) { return 1 - (y - b.top) / b.height * 2; };
          gl.uniform1f(U.uLB, Y(Math.max(b.top + 40, r0.top - 8))); gl.uniform4f(U.uK, X(r0.left - 6), Y(r0.top - 4), X(r0.right + 6), Y(r0.bottom + 4));
        }
      }
      size(); W.addEventListener('resize', function () { size(); if (calm) frame(7000); });
      var ptr = { x: 9, y: 9, s: 0, tx: 9, ty: 9, ts: 0 }, scr = 0, scrT = 0, lastIn = 0;
      function onPtr(e) {
        var t = e.touches ? e.touches[0] : e; if (!t) return; var b = cv.getBoundingClientRect(), asp = b.width / b.height, ys = asp < 1 ? asp * 1.55 : 1, ps = 1.55 / 2.7;
        ptr.tx = ((t.clientX - b.left) / b.width * 2 - 1) / (ps * (asp < 1 ? 1 : .8)); ptr.ty = (1 - (t.clientY - b.top) / b.height * 2) / (ps * ys); ptr.ts = 1; lastIn = performance.now();
      }
      hero.addEventListener('pointermove', onPtr, { passive: true }); hero.addEventListener('touchmove', onPtr, { passive: true }); hero.addEventListener('pointerdown', onPtr, { passive: true });
      var arr = calm ? 1 : 0, arrT = arr;                          // 1212h THE JOIN: 0 = the 5G opening's top at the screen's foot, 1 = its top 38% up the screen (a normal swipe, no pin)
      if (!calm) QC.through(hero, function (p) { scrT = p; arrT = Math.min(1, Math.max(0, p * (vh + hh) / (.62 * vh))); });
      var T = 0, lt = 0;
      function frame(now) {
        var dt = lt ? Math.min(.05, (now - lt) / 1000) : .016; lt = now; T += dt;
        if (now - lastIn > 900) ptr.ts = 0;
        ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 6); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 6); ptr.s += (ptr.ts - ptr.s) * Math.min(1, dt * 2.5);
        scr += (scrT - scr) * Math.min(1, dt * 3);                 // the scroll is eased inside the clock (the flick law): never placed from the raw number
        arr += (arrT - arr) * Math.min(1, dt * 5);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.uT, calm ? 40 : T + 40); gl.uniform1f(U.uAsp, w / h); gl.uniform1f(U.uScroll, scr); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uFocus, .05);
        gl.uniform1f(U.uArr, arr); gl.uniform3f(U.uPtr, ptr.x, ptr.y, ptr.s); gl.drawArrays(gl.POINTS, 0, N);
      }
      W.__fgField = { n: N, frames: function () { return T; }, arr: function () { return arr; } };
      if (calm) { frame(performance.now()); return; }
      QC.loop(hero, frame, { margin: '220px 0px' });               // the canvas reaches 110 px over the plan cards' foot: awake before the 5G opening itself is on screen
    })();

    /* =================== THE DIAL =================== */
    (function dial() {
      var btn = $('.fg-dial'), cv = $('.fg-dcv'), nEl = $('.fg-n'), pill = $('.fg-pill'), tm = $('.fg-tm');
      if (!btn || !cv || !cv.getContext) return;
      var g = cv.getContext('2d'), S = 0, dpr = 1;
      var st = { cur: STOPS[0], from: 0, to: STOPS[plan], t0: 0, dur: 0, entered: false, busy: false, shown: -1, intro: !calm, touched: false, burst: 0, flash: -9 };
      var grip = $('.fg-grip'), cue = $('.fg-cue'), arr = $('.fg-cue-arr'), capV = $('[data-fg="v"]'), holdT = 0, cueT = 0, gripKey = '';
      var pos = function (v) { return Math.sqrt(Math.max(0, v) / 100); };   // 10, 25, 50 and 100 sit evenly on the arc
      var A0 = Math.PI * .75, SW = Math.PI * 1.5, NP = 320, P = [], FLY = [], lb = $('.fg-dlb'), gL = lb && lb.getContext ? lb.getContext('2d') : null, lbKey = '';
      /* THE RING IS ALL FLYING PARTS (his note on 1207a: «I like the flying parts. Let's make it all flying parts»): no bead chain - streams of fine lamp
         particles fly along the arc with trails (the last frame fades, never redrawn copies) and depth (near = bigger, brighter); behind the head they are
         the lit run, ahead of it a faint cool flow; loose flyers peel off the run. Speed and density follow the Mbps. The labels and stop lamps live on their
         own canvas, repainted only when they change. ~200 sprites a frame, DPR <= 2, no layout read per frame, paused off-screen (QC.loop).
         TRUE CIRCLE: the box is width = height in CSS and both canvases are sized from the width alone. */
      for (var i = 0; i < NP; i++) P.push({ f: rnd(i + 3), z: rnd(i + 40), off: (rnd(i + 80) - .5) * .075 * (rnd(i + 81) > .5 ? 1 : .45), c: rnd(i + 120) > .87, k: rnd(i + 160) });
      function size() { var b = cv.getBoundingClientRect(); if (!b.width) return; dpr = Math.min(W.devicePixelRatio || 1, 2); S = b.width; var px = Math.round(S * dpr); cv.width = cv.height = px; if (lb) lb.width = lb.height = px; lbKey = ''; }
      size(); W.addEventListener('resize', function () { size(); draw(performance.now(), 16); });
      function ease(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
      function climb(u) { return 1 - Math.pow(1 - u, 3.2); }
      function setTime(v) { pill.classList.add('fg-flip'); setTimeout(function () { tm.textContent = mmss(MEGABITS / v); pill.classList.remove('fg-flip'); }, 180); }
      function run(to, dur, first) {
        st.from = st.cur; st.to = to; st.t0 = performance.now(); st.dur = dur; st.first = !!first; st.busy = true; st.intro = false; clearTimeout(holdT); setTime(to);
        if (calm) { st.cur = to; st.busy = false; paintNum(); draw(performance.now(), 16); settle(to, false); }
      }
      function paintNum() { var n = Math.round(st.cur); if (n !== st.shown) { st.shown = n; nEl.textContent = n; } }
      function labels(k, c, R, rd) {
        if (!gL) return; var key = plan + (st.intro ? 'i' : '') + '|' + STOPS.map(function (v) { return st.cur >= v - .5 ? 1 : 0; }).join('') + '|' + S;
        if (key === lbKey) return; lbKey = key;
        gL.setTransform(1, 0, 0, 1, 0, 0); gL.clearRect(0, 0, lb.width, lb.height); gL.textAlign = 'center'; gL.textBaseline = 'middle';
        for (var s = 0; s < STOPS.length; s++) {
          var fa = A0 + SW * pos(STOPS[s]), on = st.cur >= STOPS[s] - .5, mine = st.intro ? s === 0 : s === plan, lx = c + Math.cos(fa) * (R + S * .085 * k), ly = c + Math.sin(fa) * (R + S * .085 * k);
          gL.globalCompositeOperation = 'source-over'; gL.globalAlpha = 1; gL.font = (mine ? '800 ' : '600 ') + Math.round(S * (mine ? .052 : .042) * k) + 'px Satoshi, sans-serif';
          gL.fillStyle = mine ? '#fff' : on ? 'rgba(255,217,160,.9)' : 'rgba(255,255,255,.42)'; gL.fillText(STOPS[s], lx, ly);
          gL.globalCompositeOperation = 'lighter'; lamp(gL, on ? LAMP : COOL, c + Math.cos(fa) * R, c + Math.sin(fa) * R, rd * (mine ? 5.5 : 3.6), on ? .9 : .3);
        }
        gL.globalCompositeOperation = 'source-over'; gL.globalAlpha = 1;
      }
      function draw(now, dt) {
        if (!S) { size(); if (!S) return; }
        if (st.busy) {
          var u = Math.min(1, (now - st.t0) / st.dur);
          st.cur = st.from + (st.to - st.from) * (st.first ? climb(u) : ease(u));
          if (u >= 1) { st.cur = st.to; st.busy = false; st.burst = st.first ? 1 : .45; st.flash = now; settle(st.to, st.first); if (st.first) { if (capV) capV.textContent = STOPS[plan]; cueT = setTimeout(showCue, 420); } }
          paintNum();
        }
        var k = dpr, c = S / 2 * k, R = S * .375 * k, rd = S * .0062 * k, head = pos(st.cur), t = now / 1000, spd = st.cur / 100, sdt = calm ? 0 : Math.min(.05, (dt || 16) / 1000);
        labels(k, c, R, rd);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
        if (calm) g.clearRect(0, 0, cv.width, cv.height);
        else { g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,' + Math.min(1, sdt * (14 - 5 * spd)).toFixed(3) + ')'; g.fillRect(0, 0, cv.width, cv.height); }
        g.globalCompositeOperation = 'lighter';
        var w = .035 + .42 * spd, dens = .3 + .7 * spd, lit0 = st.cur > .5, q;
        for (q = 0; q < NP; q++) {
          var p = P[q]; p.f += sdt * w * (.55 + .9 * p.z); if (p.f >= 1) p.f -= 1;
          var lit = lit0 && p.f <= head;
          if (lit ? p.k > dens : p.k > .42) continue;
          var a = A0 + SW * p.f, rr = R * (1 + p.off + Math.sin(t * 1.7 + p.k * 40) * .004), x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr;
          if (lit) lamp(g, p.c ? COOL : LAMP, x, y, rd * (.75 + 1.7 * p.z), (.12 + .4 * p.z) * (calm ? 1.8 : 1));
          else lamp(g, COOL, x, y, rd * (.8 + 1.1 * p.z), .07 + .14 * p.z);
        }
        if (lit0) {
          var ha = A0 + SW * head;
          if (!calm && FLY.length < 46 && Math.random() < sdt * (8 + 34 * spd)) FLY.push({ a: ha - Math.random() * Math.min(.9, SW * head), r: R * (1 + (Math.random() - .5) * .05), va: (.25 + .9 * Math.random()) * (1 + 2 * spd) * (Math.random() < .2 ? -.3 : 1), vr: (Math.random() < .55 ? 1 : -.5) * (.05 + .22 * Math.random()) * R, life: 0, L: .7 + Math.random() * .9, z: Math.random() });
          for (q = FLY.length - 1; q >= 0; q--) { var fl = FLY[q]; fl.life += sdt; if (fl.life >= fl.L) { FLY.splice(q, 1); continue; } fl.a += fl.va * sdt; fl.r += fl.vr * sdt; var fk = 1 - fl.life / fl.L; lamp(g, LAMP, c + Math.cos(fl.a) * fl.r, c + Math.sin(fl.a) * fl.r, rd * (.7 + 1.4 * fl.z) * (.4 + .6 * fk), .75 * fk); }
          var hx = c + Math.cos(ha) * R, hy = c + Math.sin(ha) * R;
          if (st.burst && !calm) {                                     // THE LANDING BURST: lamps flung out of the handle, a flash on it
            for (var bq = 0, bn = Math.round(44 * st.burst); bq < bn; bq++) { var bv = Math.random(); FLY.push({ a: ha + (Math.random() - .5) * .16, r: R * (1 + (Math.random() - .5) * .03), va: (Math.random() - .5) * (1.2 + 2.2 * bv), vr: (Math.random() < .62 ? 1 : -.7) * (.12 + .5 * bv) * R, life: 0, L: .5 + Math.random() * .7, z: Math.random() }); }
            st.burst = 0;
          }
          var flk = Math.max(0, 1 - (now - st.flash) / 520);
          lamp(g, LAMP, hx, hy, rd * (8 + 10 * flk), calm ? .8 : .14 + .5 * flk); lamp(g, LAMP, hx, hy, rd * 4, calm ? 1 : .26 + .5 * flk);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        if (grip) {                                                    // the grip (and its cue) ride the handle: dial px = D * (.5 + .435 * cos)
          var gk = head.toFixed(4) + '|' + S; if (gk !== gripKey) { gripKey = gk; var D = S / 1.16, gha = A0 + SW * head;
            grip.style.transform = 'translate3d(' + (D * (.5 + .435 * Math.cos(gha))).toFixed(1) + 'px,' + (D * (.5 + .435 * Math.sin(gha))).toFixed(1) + 'px,0)';
            if (arr) arr.style.transform = 'rotate(' + (gha + Math.PI / 2).toFixed(3) + 'rad)'; }
        }
      }
      QC.loop(btn, draw);
      function showCue() { if (st.touched || !cue || calm) return; cue.classList.add('on'); }
      function touched() { if (st.touched) return; st.touched = true; clearTimeout(cueT); if (cue && cue.classList.contains('on')) { cue.classList.remove('on'); cue.classList.add('off'); } }
      function enter() {                                               // 10 on arrival, a 1.5 s hold, then the climb to 25 and the landing burst
        if (st.entered) return; st.entered = true; st.cur = STOPS[0]; st.shown = -1; paintNum(); tm.textContent = mmss(MEGABITS / STOPS[0]); if (capV) capV.textContent = STOPS[0];
        holdT = setTimeout(function () { if (st.intro) run(STOPS[plan], 1700, true); }, 1500);
      }
      paintNum(); tm.textContent = mmss(MEGABITS / STOPS[0]);
      if (calm) { st.entered = true; st.cur = STOPS[plan]; tm.textContent = mmss(MEGABITS / STOPS[plan]); paintNum(); setTimeout(function () { draw(performance.now(), 16); }, 60); }
      else if ('IntersectionObserver' in W) { var io = new IntersectionObserver(function (es) { if (es[es.length - 1].intersectionRatio >= .6) { io.disconnect(); enter(); } }, { threshold: [.6] }); io.observe(btn); }   // most of the dial in sight, then it climbs
      else enter();
      /* DRAG: the handle (touch-action:none) turns it in every direction; the ring itself takes a sideways drag (pan-y keeps the page scrolling).
         The value follows the finger live, the plan (and the card) step as it passes each speed, the release settles on the nearest plan. */
      var drag = null, dragged = false;
      function fOf(e) {
        var a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx), rel = a - A0; rel = ((rel % TAU) + TAU) % TAU;
        return rel <= SW ? rel / SW : (rel > SW + (TAU - SW) / 2 ? 0 : 1);
      }
      function nearest(f) { var bi = 0, bd = 9; for (var j = 0; j < STOPS.length; j++) { var dd = Math.abs(pos(STOPS[j]) - f); if (dd < bd) { bd = dd; bi = j; } } return bi; }
      btn.addEventListener('pointerdown', function (e) {
        if (e.button) return; touched();
        var b = btn.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), onGrip = grip && grip.contains(e.target);
        if (!onGrip && Math.sqrt(dx * dx + dy * dy) < b.width * .3) return;   // the centre (the number) is a tap, never a drag
        drag = { id: e.pointerId, cx: b.left + b.width / 2, cy: b.top + b.height / 2, x0: e.clientX, y0: e.clientY, moved: false };
      });
      btn.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved) { if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 8) return; drag.moved = true; dragging = true; st.entered = true; st.intro = false; clearTimeout(holdT); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* */ } }
        var f = fOf(e); st.busy = false; st.cur = 100 * f * f; paintNum();
        var i = nearest(f); if (i !== plan) { choose(i, 'dial'); setTime(STOPS[i]); }
      });
      function release(e) {
        if (!drag || e.pointerId !== drag.id) return; var m = drag.moved; drag = null; dragging = false;
        if (m) { dragged = e.type === 'pointerup'; run(STOPS[plan], 420); }
      }
      btn.addEventListener('pointerup', release); btn.addEventListener('pointercancel', release);
      btn.addEventListener('click', function () {
        if (dragged) { dragged = false; return; }
        touched(); st.entered = true;
        if (st.intro) { run(STOPS[plan], 950, true); return; }        // a tap during the hold: straight to 25
        choose(plan + 1, 'dial'); run(STOPS[plan], 950);
      });
      dialApi = { go: function (i) { st.entered = true; touched(); run(STOPS[i], 950); }, state: st };
      W.__fgDial = st;
    })();

    /* =================== THE CARD (C3) =================== */
    (function card() {
      var stage = $('.fg-cstage'), seg = $('.fg-seg'), bg = $('.fg-bgc'), inc = $('.fg-inc'), nv = $('.fg-nv'), pv = $('.fg-pv'), nameEl = $('.fg-name');
      if (!stage || !seg || !bg || !inc) return;
      var btns = $$('.fg-plan'), gb = bg.getContext('2d'), gi = inc.getContext('2d'), DPR = 1, card = $('.fg-card'), wash = $('.fg-wash'), pglow = $('.fg-pglow'), nb = nameEl ? nameEl.querySelector('b') : null, priceEl = $('.fg-price');
      var SP = { 10: .55, 25: .9, 50: 1.4, 100: 2.2 }, S = { i: plan, sp: SP[100], spT: SP[100], ox: 0, oxT: 0, oy: 0, segB: 0, t: 1.3, W: 0, H: 0, w: 0, h: 0, ny: 0, nx: 0, bu: [], fl: null, dt: .016 };
      function fit() {
        var rb = bg.getBoundingClientRect(), ri = inc.getBoundingClientRect(); if (!ri.width) return;
        DPR = Math.min(W.devicePixelRatio || 1, 2); S.W = rb.width; S.H = rb.height; S.w = ri.width; S.h = ri.height;
        bg.width = Math.round(S.W * DPR); bg.height = Math.round(S.H * DPR); inc.width = Math.round(S.w * DPR); inc.height = Math.round(S.h * DPR);
        gb.setTransform(DPR, 0, 0, DPR, 0, 0); gi.setTransform(DPR, 0, 0, DPR, 0, 0);
        var b = btns[S.i].getBoundingClientRect(), n = nameEl.getBoundingClientRect();
        S.oxT = b.left + b.width / 2 - ri.left; S.oy = b.top + b.height / 2 - ri.top; S.segB = b.bottom - ri.top; S.ny = n.top - ri.top; S.nx = n.left + n.width / 2 - ri.left;
        if (!S.ox) S.ox = S.oxT;
        reserve(pv, '12,000'); reserve(nv, '100');
      }
      function reserve(el, widest) {                             // NO LAYOUT SHIFT: the rolling number sits in the width of its widest value
        if (!el) return; var keep = el.textContent; el.style.minWidth = ''; el.textContent = widest;
        var w = el.getBoundingClientRect().width; el.textContent = keep; if (w) el.style.minWidth = Math.ceil(w) + 'px';
      }
      function tween(el, to) {
        var from = el._cur == null ? to : el._cur; cancelAnimationFrame(el._r);
        if (calm || from === to) { el._cur = to; el.textContent = fmt(to); return; }
        var t0 = 0; el._r = requestAnimationFrame(function f(now) { if (!t0) t0 = now; var k = Math.min(1, (now - t0) / 450); k = 1 - Math.pow(1 - k, 3); el._cur = Math.round(from + (to - from) * k); el.textContent = fmt(el._cur); if (k < 1) el._r = requestAnimationFrame(f); });
      }
      function A(el, kf, o) { if (el && el.animate) { try { return el.animate(kf, o); } catch (e) { /* */ } } return null; }
      /* THE UPGRADE BURST (1207c): going UP, the picked tab flashes (a light sweep, its number pops), a ring of the dial's lamp particles bursts out of it,
         the comet line kicks faster with a bright head that runs the line once, the price rolls up and lifts, the Mbps pops; four levels by the plan reached,
         the 100 adds a glow wash round the whole card edge. Going DOWN: the same, quieter and reversed - a count down, no burst, a soft settle.
         Under 700 ms, transform/opacity and the canvas the card already draws; reduced motion = the instant change. */
      function fx(i, dir) {
        settle(STOPS[i], false);                                   // 1209: the one rate-limited tick (silent while the ring is dragged; the release ticks)
        if (calm) return;
        var b = btns[i], num = b.querySelector('b'), sw = b.querySelector('.fg-sw'), L = i, now = performance.now();
        S.fl = { t0: now, dir: dir, L: L };
        if (dir > 0) {
          var pk = [1.18, 1.26, 1.34, 1.46][L];
          A(num, [{ transform: 'scale(1)' }, { transform: 'scale(' + pk + ')', offset: .32 }, { transform: 'scale(.96)', offset: .72 }, { transform: 'scale(1)' }], { duration: 440, easing: 'ease-out' });
          A(sw, [{ transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 }, { opacity: .7 + .1 * L, offset: .2 }, { transform: 'translateX(330%) skewX(-18deg)', opacity: 0 }], { duration: 500, easing: 'cubic-bezier(.3,.6,.3,1)' });
          A(priceEl, [{ transform: 'translateY(.24em) scale(.94)', opacity: .35 }, { transform: 'translateY(-.06em) scale(' + (1.04 + .02 * L) + ')', opacity: 1, offset: .62 }, { transform: 'none', opacity: 1 }], { duration: 470, easing: 'ease-out' });
          A(pglow, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: .45 + .18 * L, transform: 'scale(1)', offset: .35 }, { opacity: 0, transform: 'scale(1.18)' }], { duration: 640, easing: 'ease-out' });
          A(nb, [{ transform: 'scale(1)' }, { transform: 'scale(' + (1.14 + .05 * L) + ')', offset: .35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
          if (L >= 2) A(wash, [{ opacity: 0 }, { opacity: L === 3 ? 1 : .5, offset: .28 }, { opacity: 0 }], { duration: L === 3 ? 690 : 540, easing: 'ease-out' });
          var rb = b.getBoundingClientRect(), ri = inc.getBoundingClientRect(), cx = rb.left + rb.width / 2 - ri.left, cy = rb.top + rb.height / 2 - ri.top;
          var ring = [6, 12, 18, 26][L], sparks = [4, 9, 15, 24][L], q, a, v;
          for (q = 0; q < ring; q++) { a = q / ring * TAU + Math.random() * .2; v = 170 + 70 * L; S.bu.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, life: 0, L: .55 + .05 * L, r: 9 + 2.6 * L }); }
          for (q = 0; q < sparks; q++) { a = Math.random() * TAU; v = 60 + Math.random() * (150 + 90 * L); S.bu.push({ x: cx + (Math.random() - .5) * rb.width * .5, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0, L: .35 + Math.random() * .3, r: 4 + Math.random() * (6 + 3 * L) }); }
          S.sp = S.spT * (2.2 + .7 * L);                        // the comet visibly kicks, then eases back to the plan's own pace
        } else {
          A(num, [{ transform: 'scale(.88)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' });
          A(priceEl, [{ transform: 'translateY(-.16em)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 430, easing: 'ease-out' });
          A(nb, [{ transform: 'scale(.92)', opacity: .6 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'ease-out' });
          S.sp = S.spT * .35;
        }
      }
      function pick(i) {
        var was = S.i;
        S.i = i; seg.style.setProperty('--i', i);
        btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
        S.spT = SP[STOPS[i]]; tween(nv, STOPS[i]); tween(pv, PRICES[i]);
        var b = btns[i].getBoundingClientRect(), ri = inc.getBoundingClientRect(); S.oxT = b.left + b.width / 2 - ri.left;
        if (calm) { S.ox = S.oxT; S.sp = S.spT; draw(); }
        if (i !== was) fx(i, i > was ? 1 : -1);
      }
      btns.forEach(function (b, k) { b.addEventListener('click', function () { pick(k); choose(k, 'card'); }); });
      nv._cur = STOPS[plan]; pv._cur = PRICES[plan];
      function orbs(g, w, h) {
        g.clearRect(0, 0, w, h); var t = S.t * .22, C = [['255,133,0', .7, 150], ['255,203,0', .45, 110], ['43,163,255', .6, 160], ['242,101,41', .6, 130], ['120,210,255', .4, 100]];
        g.globalCompositeOperation = 'lighter';
        C.forEach(function (c, k) {
          var x = w * (.5 + .46 * Math.sin(t * (1 + k * .23) + k * 1.9)), y = h * (.5 + .42 * Math.cos(t * (.8 + k * .17) + k * 2.7)), r = c[2], gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ')'); gr.addColorStop(.5, 'rgba(' + c[0] + ',' + c[1] * .35 + ')'); gr.addColorStop(1, 'rgba(' + c[0] + ',0)');
          g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
        });
        for (var k = 0; k < 22; k++) { var z = .3 + .7 * rnd(900 + k), x2 = frac(rnd(910 + k) + S.t * (.005 + .012 * z)) * (w + 60) - 30, y2 = (1 - frac(rnd(940 + k) + S.t * (.004 + .01 * z))) * (h + 60) - 30; lamp(g, LAMP, x2, y2, 4 + 9 * z, .3 + .5 * z); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      function path(g, w, h) {
        g.clearRect(0, 0, w, h);
        var x0 = S.nx, y0 = S.ny - 9, x1 = S.ox, y1 = S.segB + 9, my = (y0 + y1) / 2, pts = [[x0, y0]], px = x0, py = y0, acc = 0, step = 8.5, k, u, x, y;
        for (k = 1; k <= 90; k++) { u = k / 90; var a = 1 - u; x = a * a * a * x0 + 3 * a * a * u * x0 + 3 * a * u * u * x1 + u * u * u * x1; y = a * a * a * y0 + 3 * a * a * u * my + 3 * a * u * u * my + u * u * u * y1; acc += Math.hypot(x - px, y - py); px = x; py = y; if (acc >= step) { pts.push([x, y]); acc = 0; } }
        var n = pts.length, FL = S.fl, fu = -9, fe = 0, fpos = -9;
        if (FL) { fu = (performance.now() - FL.t0) / 460; if (fu >= 1) { S.fl = null; FL = null; } else { fe = 1 - Math.pow(1 - fu, 2); fpos = FL.dir > 0 ? 1 - fe : fe; } }
        g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.34)';
        for (k = 0; k < n; k++) g.fillRect(pts[k][0] - 1, pts[k][1] - 1, 2, 2);
        g.globalCompositeOperation = 'lighter';
        for (k = 0; k < n; k++) { u = k / (n - 1); var I = 0; for (var c = 0; c < 2; c++) { var dd = frac(S.t * .62 + c * .5) * 1.5 - u; if (dd >= 0) I = Math.max(I, Math.exp(-dd * 7)); } if (FL) I = Math.max(I, Math.exp(-Math.abs(u - fpos) * 16) * (FL.dir > 0 ? 1.6 : .7) * (1 - fu * .4)); lamp(g, LAMP, pts[k][0], pts[k][1], 5 + 8 * I, .12 + I); }
        if (FL && n > 1) {                                       // the bright head that runs the line once (tab -> name going up, name -> tab going down)
          var fi = fpos * (n - 1), f0 = Math.floor(fi), f1 = Math.min(n - 1, f0 + 1), fr = fi - f0, hx = pts[f0][0] + (pts[f1][0] - pts[f0][0]) * fr, hy = pts[f0][1] + (pts[f1][1] - pts[f0][1]) * fr;
          var up = FL.dir > 0, fa = (1 - fu) * (up ? 1 : .5);
          lamp(g, LAMP, hx, hy, up ? 26 + 6 * FL.L : 14, fa); lamp(g, LAMP, hx, hy, up ? 11 + 2 * FL.L : 7, Math.min(1, fa * 1.4));
          if (up && fu < .35) lamp(g, LAMP, x1, y1, 30 + 10 * FL.L, (1 - fu / .35) * .9);
        }
        lamp(g, LAMP, x1, y1, 13, .95);
        for (k = S.bu.length - 1; k >= 0; k--) {                  // the burst: the dial's lamp particles flying out of the picked tab
          var bp = S.bu[k]; bp.life += S.dt; if (bp.life >= bp.L) { S.bu.splice(k, 1); continue; }
          var dr = Math.max(0, 1 - S.dt * 3.4); bp.vx *= dr; bp.vy *= dr; bp.x += bp.vx * S.dt; bp.y += bp.vy * S.dt;
          var bk = 1 - bp.life / bp.L; lamp(g, LAMP, bp.x, bp.y, bp.r * (.45 + .55 * bk), Math.pow(bk, 1.2));
        }
        for (k = 0; k < 16; k++) { var tw = Math.pow((Math.sin(S.t * 1.3 + k * 2.4) + 1) / 2, 6); lamp(g, LAMP, rnd(40 + k) * w, rnd(70 + k) * h, 5, tw * .7); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      function draw() { orbs(gb, S.W, S.H); path(gi, S.w, S.h); }
      var lt = 0;
      function frame(now) {
        var dt = lt ? Math.min(.05, (now - lt) / 1000) : .016; lt = now; S.dt = dt;
        if (!S.w) fit();
        S.sp += (S.spT - S.sp) * Math.min(1, dt * 3); S.ox += (S.oxT - S.ox) * Math.min(1, dt * 8); S.t += dt * S.sp; draw();
      }
      function relay() { fit(); S.ox = S.oxT; draw(); }
      fit(); pick(plan); S.ox = S.oxT; draw();
      W.addEventListener('resize', relay); if (d.fonts && d.fonts.ready) d.fonts.ready.then(relay);
      if (!calm) QC.loop(stage, frame); else setTimeout(relay, 300);
      cardApi = { pick: pick };
      if (W.Afford && !QC.still) W.Afford.tap(btns, { id: 'fg-chips', ghost: false, gap: 170 });
      var pls = $$('.fg-pl');                                    // the 14 places: each a tap to Google Maps, the tap wave says so
      if (W.Afford && !QC.still && pls.length) W.Afford.tap(pls, { id: 'fg-places', ghost: false, gap: 140 });
    })();

    choose(plan, 'init');
  });
})(window);

/* 85-streams.js - THE SIGNATURE (1208a). The 5G section's flowing particle streams (30-fiveg.js THE FIELD: white-hot cores, orange halos,
   some cool blue, slow silk ribbons with depth of field) made reusable, plus THE LAMP GROUND: the logo's orange dots, small and moving -
   1-2 px cores with a soft halo - in a different motion in every section («every page when you scroll, something different»).
   His words: «the best out of the best ... the signature of the website ... use it on blue backgrounds; on the orange background make one blue».

   QStreams.mount(el, {
     palette: 'gold' | 'blue',          gold = the 5G look (additive light on navy) · blue = navy/blue ink on orange or paper (normal blend)
     density: 1,                        particle count multiplier
     flow:  { y:.5, dir:1, tilt:.62, amp:1, speed:1, bend:0, ribs:5, amt:1 } | false
            y = band centre (0 top .. 1 bottom of el, or an element: its centre) · dir 1 / -1 = which way the silk runs · tilt = the band's slope
            amp = wave height · bend = the band arcs (+ dome, - valley) · amt = brightness
     dots:  { mode:'drift'|'twinkle'|'orbit'|'rise'|'sway', h:280, n:1 } | false   the lamp ground at the foot of el (h = its height in css px)
     ring:  { el: <element>, rx:.62, ry:.5 } | false   an orbit of lamp dots around that element (rx/ry = its half-size multipliers... of its width)
   })
   One canvas per section, behind the content (.qs-cv, z-index 0; the section's .wrap is lifted to 1). Every position is computed in the vertex
   shader (no CPU work per frame). DPR <= 2 and <= 2.6 M device px per canvas, drawn only while on screen (QC.loop), reduced motion / #still = one
   still frame. No WebGL = nothing changes (the painted dot ground stays). The old static dot ground (dl-night / dl-day) is hidden only once the
   canvas is live (.qs-ground). #fiveg keeps its own field in 30-fiveg.js, untouched. */
(function (W) {
  'use strict';
  var d = document, QC = W.QC;
  var PAL = {
    gold: { c1: [.42, .72, 1], c2: [1, .95, .86], c3: [1, .56, .16], dot: [1, .58, .18], lit: [1, .97, .9], light: 0 },
    blue: { c1: [.03, .2, .38], c2: [.1, .45, .74], c3: [.26, .6, .92], dot: [.05, .24, .42], lit: [.98, .5, .12], light: 1 },
    // 1213 THE GROUNDS: white lamps on the orange panels, orange lamps on the glacier (put() picks the palette from the section's ground)
    white: { c1: [1, 1, 1], c2: [1, .97, .9], c3: [1, .9, .76], dot: [1, .98, .94], lit: [1, 1, 1], light: 1 },
    ember: { c1: [.96, .5, .12], c2: [1, .66, .3], c3: [.9, .36, .06], dot: [.97, .52, .14], lit: [.93, .33, .04], light: 1 }
  };
  var MODES = { drift: 0, twinkle: 1, orbit: 2, rise: 3, sway: 4, glow: 5 };
  var VS = [
    'attribute vec4 aP;',
    'uniform float uT,uDpr,uScroll,uAmt,uMode,uHz,uRibC,uDotA,uLight;uniform vec4 uFlow,uBand,uRing;uniform vec3 uC1,uC2,uC3,uDot,uLit;',
    'varying vec3 vC;varying float vA,vSharp,vD;',
    'float h(float n){return fract(sin(n)*43758.5453);}',
    'void main(){float u=aP.x,v=aP.y,rib=aP.z,s=aP.w;vD=rib<-1.5?1.:0.;',
    ' if(rib>-1.5){vec3 p;float pu=0.;',
    '  if(rib<0.){p=vec3((h(s)*2.-1.)*1.7,mod(h(s+1.)*2.8+uT*.012*(.4+h(s+3.)),2.8)-1.4,.7-h(s+2.)*2.8);p.x+=sin(uT*.06+s)*.06;vC=mix(uC1,uC3,step(.55,h(s+9.)));}',
    '  else{float T=uT*uFlow.w,ph=rib*1.83;float x=mix(-1.65,1.65,u)*uFlow.x;float w=.085+.05*h(rib+.5);',
    '   float wave=(sin(u*3.1+T*.2+ph+uScroll*1.4)*.26+sin(u*6.7-T*.27+ph*1.3)*.055)*uFlow.z;',
    '   float th=u*4.4+T*.16+ph;float yb=(rib-uRibC)*.14+(u-.5)*uFlow.y+uBand.w*((u-.5)*(u-.5)*4.-.33);',
    '   p=vec3(x,yb+wave+v*w*cos(th),v*w*sin(th)*2.4+sin(u*2.1+rib*1.7)*.42-rib*.1);',
    '   p+=(vec3(h(s),h(s+1.),h(s+2.))-.5)*.016;',
    '   pu=exp(-pow(fract(u*1.15-T*.085+rib*.37)-.5,2.)*120.);',
    '   float pk=h(s+8.)+(u-.5)*.6;vC=pk<.34?uC1:(pk<.52?uC2:mix(uC2,uC3,.55+.45*h(s+4.)));vC=mix(vC,uC2,pu*.7);}',
    '  float ps=1.55/(2.7-p.z);',
    '  gl_Position=rib<0.?vec4(p.x*ps*uBand.z,p.y/1.4,0.,1.):vec4(p.x*ps*uBand.z,uBand.x+p.y*ps*uBand.y,0.,1.);',
    '  float bl=abs(p.z-.05);float big=step(.94,h(s+6.));',
    '  gl_PointSize=(1.3+1.9*h(s+5.)+big*2.6)*ps*uDpr*(1.+bl*6.5)*(rib<0.?1.3:1.);',
    '  vA=(.7+.55*h(s+7.))/(1.+bl*bl*26.)*(1.+pu*1.6+big*.8)*(rib<0.?.42:1.)*uAmt;vSharp=1./(1.+bl*9.);',
    ' }else if(rib>-2.5&&uMode>4.5){',                              // 1208g THE WARM FIELD (glow): a flat field of small lamps, each wandering a little, a warm amber light passing over them
    '  vec2 w=vec2(sin(uT*.23+s*2.1),cos(uT*.19+s*1.3))*.011;float X=u*2.-1.+w.x,Y=v+w.y*1.6;',
    '  float g=pow(.5+.5*sin(X*1.5-Y*1.2-uT*.95+h(s+4.)*.7),4.);float g2=pow(.5+.5*sin(-X*1.1-Y*.8-uT*.74+2.1),8.)*.7;g=max(g,g2);',   // two slow light bands (~6.6 s / ~8.5 s), crossing
    '  float br=.5+.5*sin(uT*(.6+.5*h(s+5.))+s*7.);float lit=step(.93,h(s+2.));',
    '  vC=mix(uDot*.7,vec3(1.,.7,.3),clamp(g*1.1,0.,1.));vC=mix(vC,uLit,lit*g*.8);',
    '  gl_Position=vec4(X,1.-2.*Y,0.,1.);gl_PointSize=(2.6+2.2*g+lit*1.2)*uDpr;',
    '  vA=(.3+.3*br+1.1*g)*(1.+lit*.4)*uDotA*smoothstep(0.,.16,Y)*smoothstep(1.,.84,Y);vSharp=1.;',
    ' }else if(rib>-2.5){',                                         // THE LAMP GROUND: a perspective field of small lamps at the foot
    '  float X=u*2.-1.,dd=v,a=1.,lift=0.;',
    '  if(uMode<.5){dd=fract(v+uT*.016+uScroll*.22);X+=sin(uT*.13+s)*.012;}',                    // drift: rows glide toward you, scroll adds parallax
    '  else if(uMode<1.5){a=.25+.75*pow(.5+.5*sin(X*5.-dd*8.+uT*1.05),3.);}',                     // twinkle wave: a light wave rolls across the field
    '  else if(uMode<2.5){float an=uT*.045+uScroll*.6;vec2 q=vec2(X,dd*2.-1.);q=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an));X=q.x;dd=q.y*.5+.5;a=smoothstep(0.,.1,dd)*smoothstep(1.05,.9,dd);dd=clamp(dd,0.,1.);}', // slow orbit: the ground turns
    '  else if(uMode<3.5){float life=fract(h(s+3.)+uT*.035*(.5+h(s+4.)));lift=life*(1.-uHz)*1.5;a=sin(life*3.1416);X+=sin(uT*.4+s*3.)*.02*life;}', // rising embers
    '  else{X=fract(u+uT*.012*(.6+dd)+uScroll*.1)*2.-1.;}',                                         // sway: a slow side wind, near rows faster
    '  float pd=pow(dd,1.7);float sy=mix(uHz,1.,pd)-lift;float sx=X*mix(.42,1.3,dd);',
    '  a*=smoothstep(0.,.22,dd)*(.6+.4*sin(uT*(.7+h(s+5.)*1.6)+s*6.));',
    '  float lit=step(.93,h(s+2.));vC=mix(uDot,uLit,lit*.85+.15*h(s+8.));',
    '  gl_Position=vec4(sx,1.-2.*sy,0.,1.);gl_PointSize=(2.6+4.2*dd+lit*1.6)*uDpr;',
    '  vA=(.3+.7*dd)*a*uDotA*(1.+lit*.6);vSharp=1.;',
    ' }else{',                                                     // THE ORBIT: lamp dots circling an element (behind it), a bright comet running
    '  float an=u*6.2832+uT*.2*(.85+.3*h(s+1.));float rr=1.+(v-.5)*.16;vec2 c=vec2(cos(an),sin(an))*rr;',
    '  float tl=-.3;c=vec2(c.x*cos(tl)-c.y*sin(tl),c.x*sin(tl)+c.y*cos(tl));',
    '  float fr=.5+.5*sin(an);float pu=exp(-pow(fract(u-uT*.05)-.5,2.)*70.);',
    '  gl_Position=vec4(uRing.x+c.x*uRing.z,uRing.y+c.y*uRing.w,0.,1.);',
    '  gl_PointSize=(2.4+3.4*fr+pu*2.)*uDpr*(.8+.5*h(s+5.));',
    '  vC=mix(uDot,uLit,pu*.8+.2*h(s+6.));vA=(.5+.5*fr)*(.8+pu*1.6)*(.65+.35*sin(uT*1.3+s*5.))*uDotA;vSharp=1.;',
    ' }}'
  ].join('\n');
  var FS = [
    'precision mediump float;uniform float uLight;varying vec3 vC;varying float vA,vSharp,vD;',
    'void main(){vec2 q=gl_PointCoord*2.-1.;float r2=dot(q,q);if(r2>1.)discard;',
    ' float halo=mix(smoothstep(1.,.45,r2)*.5,exp(-r2*4.2),vSharp);float core=exp(-r2*30.)*vSharp;',
    ' if(uLight>.5){float a=clamp((halo*.55+core)*vA,0.,1.);gl_FragColor=vec4(vC*a,a);}',
    ' else{vec3 c=(vC*halo*(.6+.55*vD)+mix(vec3(1.,.98,.94),vec3(1.,.78,.46),vD)*core)*vA;gl_FragColor=vec4(c,clamp(max(c.r,max(c.g,c.b))*.85,0.,1.));}}'
  ].join('\n');
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function offs(n, root) { var x = 0, y = 0; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; if (n && n !== root && !root.contains(n)) { var a = root.getBoundingClientRect(), b = n.getBoundingClientRect(); x += b.left - a.left; y += b.top - a.top; break; } } return { x: x, y: y }; }

  function mount(el, o) {
    if (!el || !QC || el.__qs) return null; o = o || {};
    var cv = d.createElement('canvas'); cv.className = 'qs-cv'; cv.setAttribute('aria-hidden', 'true');
    var gl = null; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) { /* */ }
    if (!gl) return null;
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram();
    try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); } catch (e) { if (W.console) console.warn('QStreams', e); return null; }
    gl.useProgram(pr);
    var pal = PAL[o.palette] || PAL.gold, fl = o.flow === false ? null : (o.flow || {}), dt = o.dots || null, rg = o.ring || null;
    var phone = QC.touch || W.innerWidth < 700, den = o.density || 1, RIBS = fl ? (fl.ribs || 5) : 0;
    var PER = fl ? Math.round((phone ? 1100 : 2200) * den) : 0, DUST = fl ? Math.round((phone ? 260 : 600) * den) : 0;
    var DOTS = dt ? Math.round((phone ? 900 : 1800) * (dt.n || 1)) : 0, RING = rg ? (phone ? 380 : 520) : 0;
    var N = RIBS * PER + DUST + DOTS + RING, data = new Float32Array(N * 4), k = 0, i, r, base = (o.seed || 1) * 7919;
    for (r = 0; r < RIBS; r++) for (i = 0; i < PER; i++) { var sd = base + r * 9973 + i * 1.7; data[k++] = rnd(sd); data[k++] = (Math.floor(rnd(sd + 1) * 9) / 4 - 1) + (rnd(sd + 2) - .5) * .06; data[k++] = r; data[k++] = rnd(sd + 3) * 100; }
    for (i = 0; i < DUST; i++) { data[k++] = 0; data[k++] = 0; data[k++] = -1; data[k++] = rnd(base + 77 + i) * 100; }
    var cols = Math.max(8, Math.round(Math.sqrt(DOTS * 2.2))), rows = Math.max(1, Math.ceil(DOTS / cols));
    for (i = 0; i < DOTS; i++) { var c = i % cols, rw = Math.floor(i / cols); data[k++] = (c + .5 + (rnd(base + i * 3.1) - .5) * .5) / cols; data[k++] = (rw + .5 + (rnd(base + i * 5.3) - .5) * .4) / rows; data[k++] = -2; data[k++] = rnd(base + 991 + i) * 100; }
    for (i = 0; i < RING; i++) { data[k++] = rnd(base + 4001 + i); data[k++] = rnd(base + 5003 + i); data[k++] = -3; data[k++] = rnd(base + 6007 + i) * 100; }
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    var aP = gl.getAttribLocation(pr, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 0, 0);
    var U = {}; ['uT', 'uDpr', 'uScroll', 'uAmt', 'uMode', 'uHz', 'uRibC', 'uDotA', 'uLight', 'uFlow', 'uBand', 'uRing', 'uC1', 'uC2', 'uC3', 'uDot', 'uLit'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.enable(gl.BLEND); if (pal.light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    gl.uniform3fv(U.uC1, pal.c1); gl.uniform3fv(U.uC2, pal.c2); gl.uniform3fv(U.uC3, pal.c3); gl.uniform3fv(U.uDot, pal.dot); gl.uniform3fv(U.uLit, pal.lit); gl.uniform1f(U.uLight, pal.light);
    if (fl) gl.uniform4f(U.uFlow, fl.dir === -1 ? -1 : 1, fl.tilt == null ? .62 : fl.tilt, fl.amp == null ? 1 : fl.amp, fl.speed || 1);
    gl.uniform1f(U.uRibC, (RIBS - 1) / 2); gl.uniform1f(U.uAmt, fl ? (fl.amt == null ? 1 : fl.amt) : 0);
    gl.uniform1f(U.uMode, dt ? (MODES[dt.mode] || 0) : 0); gl.uniform1f(U.uDotA, dt || rg ? (o.dotAmt || 1) : 0);

    el.insertBefore(cv, el.firstChild); el.classList.add('qs-on'); el.__qs = true;
    if (dt) el.classList.add('qs-ground');
    var calm = QC.reduced || QC.still, dpr = 1, cw = 0, ch = 0, T = 0, lt = 0, scr = 0, scrT = .5, bleed = o.bleed || 0;
    if (bleed) {                                                     // 1208g NO SEAM: the canvas runs on past the section's foot and dissolves there, so the next section opens in drifting dots, not a line
      el.classList.add('qs-bleed'); cv.style.height = 'calc(100% + ' + bleed + 'px)';
      var mk = 'linear-gradient(180deg,#000 0,#000 calc(100% - ' + (bleed + 130) + 'px),rgba(0,0,0,.45) calc(100% - ' + Math.round(bleed * .55) + 'px),transparent 100%)';
      cv.style.webkitMaskImage = mk; cv.style.maskImage = mk;
    } else if (o.fade) {                                             // 1212h THE JOIN: the lamp ground fades out over the section's last o.fade px while the next section's canvas fades the same lamps in over that band
      var mf = 'linear-gradient(180deg,#000 0,#000 calc(100% - ' + o.fade + 'px),transparent 100%)';
      cv.style.webkitMaskImage = mf; cv.style.maskImage = mf;
    }
    function size() {
      var wc = el.clientWidth, hc = el.clientHeight + bleed; if (!wc || hc <= bleed) return;
      dpr = Math.min(W.devicePixelRatio || 1, 1.5); if (wc * hc * dpr * dpr > 1.4e6) dpr = Math.sqrt(1.4e6 / (wc * hc));   // 1209 COOL: a full-section ground, DPR <= 1.5 and <= 1.4 M px (the points are soft lamps, no visible loss)
      cw = Math.round(wc * dpr); ch = Math.round(hc * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } gl.viewport(0, 0, cw, ch);
      if (fl) {
        var cy = typeof fl.y === 'number' ? fl.y : .5;
        if (fl.y && fl.y.nodeType) { var p = offs(fl.y, el); cy = (p.y + fl.y.offsetHeight / 2) / hc; }
        var hb = Math.min(hc, Math.max(wc * 1.9, 560)), ab = wc / hb;            // the band reads like the 5G hero, whatever the section's height
        gl.uniform4f(U.uBand, 1 - 2 * cy, (ab < 1 ? ab * 1.55 : 1) * hb / hc, ab < 1 ? 1 : .8, fl.bend || 0);
      }
      if (dt) gl.uniform1f(U.uHz, Math.max(0, 1 - (dt.h || 280) / hc));
      if (rg && rg.el) { var q = offs(rg.el, el), rw2 = rg.el.offsetWidth, rh = rg.el.offsetHeight; gl.uniform4f(U.uRing, ((q.x + rw2 / 2) / wc) * 2 - 1, 1 - ((q.y + rh / 2) / hc) * 2, rw2 * (rg.rx || .62) * 2 / wc, rw2 * (rg.ry || .5) * 2 / hc); }
      gl.uniform1f(U.uDpr, dpr);
    }
    function frame(now) {
      var dd = lt ? Math.min(.05, (now - lt) / 1000) : .016; lt = now; T += dd;
      scr += (scrT - scr) * Math.min(1, dd * 3);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.uT, calm ? 40 : T + 40); gl.uniform1f(U.uScroll, scr); gl.drawArrays(gl.POINTS, 0, N);
    }
    size();
    if ('ResizeObserver' in W) new ResizeObserver(function () { size(); if (calm) frame(performance.now()); }).observe(el);
    else W.addEventListener('resize', function () { size(); if (calm) frame(performance.now()); });
    if (calm) { frame(performance.now()); return { n: N }; }
    QC.through(el, function (p) { scrT = p; });
    QC.loop(el, frame, { fps: 30 });                                  // 1209 COOL: ambient drift at 30 fps (dt-based, same speed)
    return { n: N, frames: function () { return T; } };
  }
  W.QStreams = { mount: mount };

  /* THE SIGNATURE, PLACED (1208a): every navy section its own flow, every ground its own motion - no two alike. */
  if (QC) QC.ready(function () {
    var $ = function (s) { return d.querySelector(s); };
    // 1209 COOL: a section's WebGL context is made only when it comes within a screen, never all six at load
    var idle = W.requestIdleCallback ? function (f) { W.requestIdleCallback(f, { timeout: 700 }); } : function (f) { setTimeout(f, 60); };
    var put = function (el, o) { if (!el) return; var cl = el.classList; o.palette = cl.contains('t-orange') ? 'white' : cl.contains('t-white') || cl.contains('t-paper') ? 'ember' : o.palette; var io = QC.inview(el, function (v) { if (v && !el.__qs) { if (io) io.disconnect(); idle(function () { mount(el, o); }); } }, '250% 0px'); };   // made in an idle moment ~2 screens ahead: the shader compile never lands inside a swipe
    put($('#bundles'), { palette: 'gold', seed: 8, density: .85, flow: { y: .16, dir: -1, tilt: -.55, amp: .9, speed: .75, bend: .4, ribs: 4, amt: .62 }, dots: { mode: 'drift', h: 520, n: 1.1 }, dotAmt: 1.15, fade: 110 });   // 1212g chapter 1: lamps all over the plan cards - silk under the title, live lamps at the foot (the painted dl-night ground was the 'super low quality' dots)
    var qm = $('#qmoney');
    if (qm) put(qm, { palette: 'gold', seed: 2, density: .9, flow: { y: $('#qmoney .am-phone') || .4, dir: 1, tilt: .35, amp: .8, speed: .85, bend: .9, ribs: 4, amt: .85 },
      ring: { el: $('#qmoney .am-phone'), rx: .74, ry: .84 }, dots: { mode: 'drift', h: 360 }, bleed: 170 });                    // silk arcing over the phone, lamps orbiting it, the ground gliding in
    put($('#devices'), { palette: 'gold', seed: 3, flow: { y: .3, dir: -1, tilt: -.8, amp: 1.15, speed: .7, ribs: 4, amt: .8 }, dots: { mode: 'twinkle', h: 220 } });  // runs right-to-left, climbing; a light wave rolls the ground
    put($('#firsts'), { palette: 'gold', seed: 4, density: .8, flow: { y: .5, dir: 1, tilt: .1, amp: .6, speed: 1.15, bend: -1.1, ribs: 3, amt: .9 }, dots: { mode: 'rise', h: 240, n: .8 }, dotAmt: 1.4, bleed: 150 });  // a valley of silk; embers rise
    put($('#doors'), { palette: 'gold', seed: 7, flow: false, dots: { mode: 'glow', n: .5 }, dotAmt: 1 });                                         // 1208g the doors: a warm field, lamps wandering, amber light passing
    put($('#qpower'), { palette: 'gold', seed: 5, flow: false, dots: { mode: 'orbit', h: 360, n: 1.1 }, bleed: 150 });                                          // the ground turns slowly
    put($('#tariffs'), { palette: 'blue', seed: 6, flow: false, dots: { mode: 'sway', h: 260 }, dotAmt: .9 });                                       // paper: ink lamps on a side wind
  });
})(window);

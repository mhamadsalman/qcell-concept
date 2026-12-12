/* 21-orb.js - THE ORB, QCell's logo alive (a sphere of glass lamps on latitude rings). One module since 1212a.
   1. QOrb.mount(el, opts)       the small Canvas-2D orb: the header logo and the footer (10-shell.js). 1211b code, unchanged.
   2. QOrb.overlay(canvas, opts) THE LOVED ONE - the 1211b hero orb, drawn as LIGHT over the hero film (1212a: the orb on the mast).
      The SAME shaders as 1211b: every bead a glass lamp with a white-hot heart, depth of field, the core's volume light, the rays,
      the signal rings, the outer shell, the dust in depth; the same ignition (the core first, the beads from depth, locked ~1.7 s
      after the page starts) and the same life at rest (the breathing core, the twinkle, the slow spin, the pointer / finger / tilt).
      What changed: the night is gone - the film frame under the canvas IS the night (1212a orbfix: LAMPS COVER, GLOW ADDS).
      The canvas is premultiplied alpha and composited normally (source-over): it starts clear (0,0,0,0); the light pass writes
      its glow with alpha 0 (pure light, ADDED to the film) and the white-hot core with alpha = its coverage; the beads blend
      over it (ONE, ONE_MINUS_SRC_ALPHA) with alpha = their disc's coverage and their halo as alpha-0 light. The browser then
      shows rgb + (1 - alpha) x film = 1211b's math with the film in place of the night: a lamp covers the navy and the cradle
      under it, its glow lights them. Chromium + WebKit composite alpha-0 light additively (probe 1212a orbfix: exact to 1 LSB).
        var o = QOrb.overlay(canvas, { calm, onLive })   null when WebGL is missing (the hero then shows its still orb)
        o.set(cx, cy, r, yaw, pitch, free)   where the orb is on this frame: its HOME (centre and projected radius in CSS px of the
                                       canvas) + the film camera's yaw / pitch around the orb in degrees (orbtrack.json) + free 0..1:
                                       THE FLOAT (1211b, orbfix) - the orb drifts a little on its own and with the pointer / the
                                       tilt around its home (1211b's drx/dry x 160 css px, pointer x 18 / y 12), times free. The hero
                                       gives 1 on the first screen and 0 once the film moves, so the orb never slides off the mast.
                                       The home is what the hero reports (window.__heroGeo), as 1211b reported its cx0/cy0.
        o.rings(k)                     0..1 - the signal rings (1 on the first screen, as 1211b)
        o.draw(now)                    one frame - called by the hero in the SAME rAF tick that draws the film frame under it
        o.resize() · o.state() · o.destroy()
   SMALL SIZES (his 1212a note; the film pulls back from r 190 to r 35 CSS px): when the orb's radius falls from 70 to 45 DEVICE px
   (rings closer than ~10 px) the 29-ring lattice thins to its own 15-ring sub-lattice (every second ring, every second lamp) and
   the lamps grow to keep the logo's proportion (the logo: a 15 degree grid); the dust fades under r 150 CSS px; a lamp never draws
   under 0.9 device px - no aliasing, no sparkle. On a 3x phone the full lattice holds down to r ~23 CSS px. */
(function (W) {
  'use strict';
  var d = document, M = Math;
  var TAU = M.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function map(v, a, b) { return clamp((v - a) / ((b - a) || 1), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function sstep(a, b, x) { return smooth(map(x, a, b)); }
  function rng(s) { var a = s >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = M.imul(a ^ a >>> 15, 1 | a); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function QCx() { return W.QC || { touch: !!(W.matchMedia && W.matchMedia('(hover: none), (pointer: coarse)').matches), reduced: !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches), still: /#still/.test(location.hash) }; }

  /* the logo's grid: latitude rings, the same angle between rings and between dots on a ring (the logo: 15 degrees, 11 rings x 24).
     thin 1: towards each pole the rings carry a half, then a quarter of the dots, so the poles never clot (2: only the last ring, a half).
     Returns [lat, lon, lat, lon ...]. lvl (optional array) gets 1 for a lamp of the half lattice (even ring, even lamp) and 2 for the rest. */
  function grid(rings, seg, thin, lvl) {
    var out = [], st = M.PI / (rings + 1), h = (rings - 1) / 2;
    for (var k = -h; k <= h; k++) {
      var a = M.abs(k), n = !thin ? seg : thin === 2 ? (a > h - 1 ? seg / 2 : seg) : a > h - 2 ? seg / 4 : a > h - 4 ? seg / 2 : seg;
      for (var j = 0; j < n; j++) { out.push(k * st, j * TAU / n); if (lvl) lvl.push(k % 2 === 0 && j % 2 === 0 ? 1 : 2); }
    }
    out.push(M.PI / 2, 0, -M.PI / 2, 0);
    if (lvl) lvl.push(1, 1);
    return out;
  }

  /* ================= QOrb.mount: the small orb (header logo, footer) - 1211b, unchanged ================= */
  function mount(el, o) {
    if (!el) return null;
    o = o || {};
    var QC = QCx();
    var cv = d.createElement('canvas'), ctx = null;
    try { ctx = cv.getContext('2d'); } catch (e) { /* */ }
    if (!ctx) return null;
    var mini = !!o.mini, want = M.max(40, +o.dots || 400), speed = o.speed == null ? 0.5 : +o.speed, glow = clamp(+o.glow || 0, 0, 1);
    var rings = !!o.rings, inter = !!o.interactive, color = o.color || '#FA8D25';
    var n = mini ? want * 2 : want;                             // mini draws the front half only
    var R = M.max(5, M.round(M.sqrt(n / 2))); if (R % 2 === 0) R -= 1;
    var G = grid(R, 2 * (R + 1), R > 13 ? 1 : 2), N = G.length / 2, step = M.PI / (R + 1);
    var cl = new Float32Array(N), sl = new Float32Array(N), lo = new Float32Array(N);
    for (var i = 0; i < N; i++) { cl[i] = M.cos(G[i * 2]); sl[i] = M.sin(G[i * 2]); lo[i] = G[i * 2 + 1]; }
    var base = 0.45 * M.sin(step);                               // the logo: the centre dot is .117 R on a 15 degree grid
    var tilt = mini ? 0 : 0.2, ct = M.cos(tilt), st = M.sin(tilt);
    cv.className = 'hero-orbcv'; cv.setAttribute('aria-hidden', 'true');
    cv.style.maxWidth = 'none';                                  // base.css caps a canvas at its parent's width; the header's slot is 8 px wider than the logo
    if (glow > 0) cv.style.backgroundImage = 'radial-gradient(circle at 50% 50%,rgba(255,150,40,' + (0.5 * glow).toFixed(3) + ') 0,rgba(242,101,41,' + (0.2 * glow).toFixed(3) + ') 28%,rgba(242,101,41,0) 60%)';
    el.appendChild(cv);
    var w = 0, h = 0, dpr = 1, ang = 0.0, last = 0, px = 0, py = 0, tx = 0, ty = 0, ringT = 0, dead = false;
    function size() {
      var cw = cv.clientWidth || el.clientWidth, ch = cv.clientHeight || el.clientHeight || cw;
      if (!cw) return;
      dpr = M.min(W.devicePixelRatio || 1, QC.touch ? 2.25 : 2);   // 1211b: sharp on a 3x phone
      if (cw * dpr > 760) dpr = 760 / cw;                        // a big calm orb never needs more than this
      w = M.max(8, M.round(cw * dpr)); h = M.max(8, M.round(ch * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      last = 0;
    }
    function draw(now) {
      if (dead || !w) return;
      if (o.gate && last && !o.gate(now)) return;
      if (last && now - last < 30) return;                       // 30 fps is plenty for a small orb
      var dt = last ? M.min(0.1, (now - last) / 1000) : 0.033; last = now;
      ang += dt * speed * 0.42;
      if (inter) { px += (tx - px) * M.min(1, dt * 4); py += (ty - py) * M.min(1, dt * 4); }
      var a0 = ang + px * 0.8, tl = tilt + py * 0.4; if (inter) { ct = M.cos(tl); st = M.sin(tl); }
      var cx = w / 2, cy = h / 2, Rp = M.min(w, h) * (rings ? 0.34 : 0.455), x, y, z, yy, s, r, i;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      if (!mini) {                                               // the far side first: small, dim, seen through the sphere
        ctx.globalAlpha = 0.26; ctx.beginPath();
        for (i = 0; i < N; i++) {
          x = cl[i] * M.sin(lo[i] + a0); z = cl[i] * M.cos(lo[i] + a0); y = sl[i]; yy = y * ct - z * st; z = y * st + z * ct;
          if (z >= 0) continue;
          r = base * 0.24 * Rp; x = cx + x * Rp; y = cy - yy * Rp;
          ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.beginPath();
      for (i = 0; i < N; i++) {
        x = cl[i] * M.sin(lo[i] + a0); z = cl[i] * M.cos(lo[i] + a0); y = sl[i]; yy = y * ct - z * st; z = y * st + z * ct;
        if (z < 0) continue;
        s = 1 - 0.78 * M.pow(M.sqrt(1 - z * z), 1.12);            // the logo: big where the sphere faces you, tiny at the rim
        r = M.max(0.35 * dpr, base * s * Rp); x = cx + x * Rp; y = cy - yy * Rp;
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
      if (rings) {
        ringT += dt; ctx.lineWidth = M.max(1, dpr); ctx.strokeStyle = color;
        for (i = 0; i < 2; i++) {
          var k = ((ringT + i * 2.6) % 5.2) / 5.2;
          ctx.globalAlpha = 0.5 * (1 - k) * M.min(1, k * 8); ctx.beginPath(); ctx.arc(cx, cy, Rp * (1.04 + k * 0.4), 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    size();
    var ro = null, mm = null, lp = null;
    if (W.ResizeObserver) { try { ro = new ResizeObserver(size); ro.observe(el); } catch (e) { ro = null; } }
    if (inter && !QC.touch) { mm = function (e) { tx = e.clientX / (W.innerWidth || 1) - 0.5; ty = e.clientY / (W.innerHeight || 1) - 0.5; }; W.addEventListener('mousemove', mm, { passive: true }); }
    if (W.QC && W.QC.loop) lp = W.QC.loop(el, draw);
    if (QC.reduced || QC.still) { last = 0; draw(performance.now()); }
    return {
      canvas: cv,
      destroy: function () {
        dead = true; if (lp && lp.stop) lp.stop(); if (ro) ro.disconnect(); if (mm) W.removeEventListener('mousemove', mm);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
      }
    };
  }

  /* ================= THE HERO ORB as light (the 1211b shaders) =================
     One static buffer of quads, three kinds: 0 = the orb's beads, 1 = dust in depth, 2 = a faint outer shell. The vertex shader turns,
     projects, sizes, focuses (a circle of confusion per bead: near and far go soft and large, the focus plane stays sharp) and assembles;
     the fragment shader lights each bead (a white-hot heart, an orange body, a small highlight, an added halo). The light pass paints
     the core's volume light, the rays, the rings and the white-hot core - 1211b's background pass without the night under it.
     Coverage (1212a orbfix): a bead's body = premultiplied colour with alpha = its disc (it hides what is behind it), its halo = light
     with alpha 0; the light pass = light with alpha 0, except the white-hot core, whose alpha = the core's own mix (1211b mixed the
     night into white there, so the film under it goes too).
     1212a additions, marked: the half lattice for small sizes (uLod / uBig, the lamp's level in aMisc.z) and the dust fade (uDust). */
  var VS = [
    'attribute vec3 aPos;attribute vec2 aCorner;attribute vec3 aScat;attribute vec3 aMisc;attribute vec4 aTgt;',
    'uniform mat3 uRot,uRotF,uRot2;uniform vec2 uRes,uC,uPulse;',
    'uniform float uCam,uFocal,uAsm,uPass,uStreak,uBase,uDive,uForm,uFarA,uFocus,uCoc,uMaxR,uT,uLod,uBig,uDust;',
    'varying vec2 vUv;varying vec3 vCol;varying float vA,vHalo,vAa,vL,vBlur,vHot;',
    'void main(){',
    ' float kind=aMisc.y;vec3 w;float front=0.0,facing=1.0,e=1.0,tin=1.0;',
    ' vUv=vec2(0.0);vCol=vec3(0.0);vA=0.0;vHalo=0.0;vAa=1.0;vL=0.0;vBlur=0.0;vHot=0.0;',
    ' if(kind<0.5){',
    '  float t=clamp(uAsm*1.6-aMisc.x*0.6,0.0,1.0);e=1.0-pow(1.0-t,4.0);tin=smoothstep(0.0,0.3,t);',
    '  vec3 hm;vec3 sc;',
    '  if(uForm<0.5){',
    '   hm=uRot*aPos;sc=vec3(hm.xy*aScat.x+aScat.yz*1.3,hm.z*0.45-1.0-aScat.y);',
    '   facing=(hm.z*uCam-1.0)/length(vec3(hm.xy,uCam-hm.z));front=step(0.0,facing);',
    '  }else{',
    '   hm=uRot*aTgt.xyz;hm.y=mod(hm.y+2.6-uT*(0.045+0.06*fract(aMisc.x*7.0)),5.2)-2.6;hm.x+=sin(uT*0.27+aMisc.x*30.0)*0.05;',
    '   sc=vec3(hm.xy*(0.35+aScat.x*0.3)+aScat.yz*1.5,0.9+aScat.x*0.4+aScat.y*0.8);front=1.0;',
    '  }',
    '  w=mix(sc,hm,e);',
    '  float sw=(1.0-e)*2.6*(1.0-0.55*uForm);float cs=cos(sw),sn=sin(sw);w.xy=vec2(w.x*cs-w.y*sn,w.x*sn+w.y*cs);',
    '  if(abs(front-uPass)>0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    ' }else if(kind<1.5){',
    '  w=uRotF*aPos;w.y+=sin(uT*0.13+aMisc.x*41.0)*0.06;w.x+=cos(uT*0.09+aMisc.x*23.0)*0.05;',
    '  if(abs(step(1.05,w.z)-uPass)>0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    ' }else{',
    '  w=uRot2*aPos;',
    '  float fr=step(0.0,(w.z*uCam-2.0)/length(vec3(w.xy,uCam-w.z)));',
    '  if(abs(fr-uPass)>0.5||uForm>0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    ' }',
    ' float depth=uCam-w.z;',
    ' if(depth<0.05){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    ' float inv=1.0/depth;float s;float a;float halo;float hot;vec3 col;',
    ' if(kind<0.5){',
    '  if(uForm<0.5){',
    '   float rho=sqrt(max(0.0,1.0-facing*facing));',
    '   float sF=1.0-0.76*pow(rho,1.12);',                          // the logo: size falls with the distance from the middle
    '   float sB=mix(0.34,0.92,uDive);',
    '   s=mix(sB,sF,front);',
    '   float pu=(exp(-pow((rho-uPulse.x)*5.0,2.0))+exp(-pow((rho-uPulse.y)*5.0,2.0)))*front;',
    '   s*=1.0+0.2*pu;',
    '   a=mix(0.62,1.0,front);',
    '   hot=front*clamp(pow(1.0-rho,1.5)*0.95+0.6*pu,0.0,1.0)+(1.0-front)*0.25*uDive;',   // the core shines through the middle beads
    '   col=mix(vec3(0.60,0.19,0.03),mix(vec3(0.90,0.33,0.05),vec3(1.0,0.56,0.10),1.0-rho),front);',
    '   col=mix(col,vec3(1.0,0.62,0.16),uDive*(1.0-front));',
    '   halo=mix(0.10+0.3*uDive,0.08+0.34*(1.0-rho)+0.45*pu,front);',
    '  }else{',
    '   float pu=exp(-pow((aTgt.x-uPulse.x)*2.2,2.0));',
    '   s=aTgt.w*(1.0+0.22*pu)*(0.9+0.1*sin(uT*1.3+aMisc.x*50.0));a=step(0.01,aTgt.w)*smoothstep(2.6,1.9,abs(w.y));',
    '   hot=clamp(smoothstep(0.35,0.8,aTgt.w)*0.9+0.6*pu,0.0,1.0);',
    '   col=mix(vec3(0.80,0.22,0.02),vec3(1.0,0.50,0.07),aTgt.w);',
    '   halo=0.05+0.12*aTgt.w+0.35*pu;',
    '  }',
    '  s*=mix(0.3,1.0,e);a*=tin;',
    '  a*=mix(1.0,uLod,step(1.5,aMisc.z));s*=mix(uBig,1.0,uLod);',   // 1212a small sizes: the half lattice, its lamps grown to the logo's proportion
    ' }else if(kind<1.5){',
    '  float tw=fract(aMisc.x*37.0);',
    '  s=aMisc.z;a=uFarA*uDust*(0.3+0.5*tw);',
    '  col=mix(vec3(0.42,0.64,0.95),vec3(1.0,0.60,0.2),step(0.42,tw));halo=0.22;hot=0.35;',
    ' }else{',
    '  s=aMisc.z;a=uFarA*(0.25+0.3*sin(uT*0.8+aMisc.x*40.0))*(1.0-uDive);',
    '  col=vec3(1.0,0.74,0.42);halo=0.35;hot=0.7;',
    ' }',
    ' vec2 sp=uC+uFocal*w.xy*inv;',
    ' a*=smoothstep(0.05,0.4,depth);',
    ' float r=uBase*s*uFocal*inv;',
    ' float coc=uCoc*uFocal*abs(inv-1.0/uFocus);',                // depth of field: out of the focus plane a bead grows soft
    ' float rr=min(sqrt(r*r+coc*coc),uMaxR);',
    ' float r1=max(rr,0.9);',
    ' a*=pow(min(r/r1,1.0),1.25);',
    ' vBlur=clamp(coc/r1,0.0,1.0);',
    ' vec2 dir=sp-uC;float dl=length(dir);dir=dl>0.5?dir/dl:vec2(0.0,1.0);',
    ' float L=min(dl*uStreak*inv,r1*9.0)/r1*0.5;',              // the dive: a bead smears along its own path past the camera
    ' a/=1.0+L*0.12;',
    ' vec2 pp=vec2(-dir.y,dir.x);',
    ' vec2 off=pp*aCorner.x*r1*2.3+dir*aCorner.y*r1*(2.3+L);',
    ' vUv=vec2(aCorner.x*2.3,aCorner.y*(2.3+L));vL=L;vAa=1.0/r1;vCol=col;vA=a;vHalo=halo*(1.0-0.6*vBlur);vHot=hot;',
    ' gl_Position=vec4((sp+off)/uRes*2.0-1.0,0.0,1.0);',
    '}'].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec2 vUv;varying vec3 vCol;varying float vA,vHalo,vAa,vL,vBlur,vHot;',
    'void main(){',
    ' float dy=max(abs(vUv.y)-vL,0.0);float dd=length(vec2(vUv.x,dy));',
    ' float ed=max(vAa,vBlur*0.55);',
    ' float disc=1.0-smoothstep(1.0-ed,1.0+vAa,dd);',            // in focus: one pixel of edge · out of focus: a soft disc
    ' float z=sqrt(max(0.0,1.0-dd*dd));float sharp=1.0-vBlur;',
    ' vec3 c=vCol*(0.70+0.30*z);',                                // a bead, darker towards its rim
    ' c=mix(c,vec3(1.0,0.95,0.84),clamp(vHot*(exp(-dd*dd*2.4)*sharp+0.4*vBlur),0.0,1.0));',   // the white-hot heart
    ' vec3 n=vec3(vUv.x,dy,z);',
    ' c+=pow(max(dot(n,vec3(-0.42,0.52,0.74)),0.0),20.0)*0.3*sharp*step(dd,1.0);',             // a small highlight: the bead is glass
    ' float hh=clamp(1.0-(dd-0.5)/1.8,0.0,1.0);float halo=hh*hh*hh*vHalo;',
    ' float a=disc*vA*(1.0-0.85*clamp(abs(vUv.y)/(vL+1.0),0.0,1.0)*step(0.02,vL));',          // a streak fades towards its two ends
    ' gl_FragColor=vec4(c*a+vCol*vec3(1.0,0.74,0.42)*halo*vA,a);',                            // the halo is added light (alpha 0)
    '}'].join('\n');
  var BVS = 'attribute vec2 aP;void main(){gl_Position=vec4(aP,0.0,1.0);}';
  /* the light pass: 1211b's background pass with the night, the end light, the flash and the grain taken out - the film frame under the
     canvas IS the night now. 1211b: bg = (mix(night + L, white, k) + rings) x vignette; the film already carries the night's vignette, so
     bg = (1 - k) x film + P with P = ((1 - k) L + k white + rings) x vignette -> premultiplied (P, alpha k): the glow adds, the core covers */
  var BFS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 uRes,uC;uniform vec4 uRing;',
    'uniform float uRs,uGc,uGlow,uLift,uNight,uPx,uT,uRay;',
    'void main(){',
    ' vec2 xy=gl_FragCoord.xy;vec2 uv=xy/uRes;',
    ' vec2 dv=xy-uC;float dist=length(dv);float dn=dist/uRs;',
    ' vec3 col=vec3(0.016,0.10,0.21)*exp(-dn*dn*0.24)*uLift;',                          // the air lifts behind the orb
    ' vec3 aura=vec3(exp(-dn*dn*0.5),exp(-dn*dn*0.9),exp(-dn*dn*1.8));',                // the core\'s volume light: red travels furthest
    ' col+=vec3(0.80,0.33,0.09)*aura*0.36*uGlow;',
    ' float body=1.0-smoothstep(0.0,1.04,dn);',
    ' col+=vec3(0.72,0.21,0.02)*body*body*0.34*uGlow;',                                 // warm light held inside the sphere
    ' float ang=atan(dv.y,dv.x);',
    ' float ry=sin(ang*7.0+uT*0.11)+sin(ang*13.0-uT*0.07+1.7)+sin(ang*3.0+uT*0.05+0.6);',
    ' ry=smoothstep(0.4,2.7,ry);',
    ' col+=vec3(1.0,0.56,0.2)*ry*exp(-dn*0.9)*smoothstep(0.2,1.0,dn)*0.26*uRay*uGlow;', // a fan of rays leaving the orb
    ' float dc=dist/uGc;',
    ' col+=vec3(1.0,0.48,0.08)*exp(-dc*dc*0.32)*0.5*uGlow;',
    ' float k=min(1.0,exp(-dc*dc*1.5)*uGlow);',
    ' col=mix(col,vec3(1.0,0.95,0.84),k);',                                             // the white-hot core: it COVERS what is under it (alpha k)
    ' float w=1.25*uPx;',
    ' float b1=(dist-uRing.x*uRs)/w,b2=(dist-uRing.z*uRs)/w;',
    ' col+=vec3(1.0,0.60,0.2)*min(1.0,exp(-b1*b1)*uRing.y+exp(-b2*b2)*uRing.w);',       // signal rings leaving the orb
    ' vec2 v=uv-0.5;col*=(1.0-dot(v,v)*0.95)*uNight;',                                  // 1211b's vignette, on the light only
    ' gl_FragColor=vec4(col,k);',                                                       // premultiplied: the glow is light (alpha 0), the core covers
    '}'].join('\n');

  var CZ0 = 3.7, BASE = 0.0415, F = 15;
  var LOD_LO = 45, LOD_HI = 70, BIG = 1.85;                        // DEVICE px of the orb's radius: the full 29-ring lattice above 70 (rings >= 9.7 px apart), the 15-ring half below 45

  function overlay(cv, o) {
    if (!cv) return null;
    o = o || {};
    var QC = QCx(), calm = o.calm != null ? !!o.calm : !!QC.reduced;
    var gl = null, prog = null, bprog = null, U = {}, BU = {}, buf = null, ibuf = null, qbuf = null, NIDX = 0, nO = 0;
    function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; }
    function link(vs, fs, attrs) {
      var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      for (var i = 0; i < attrs.length; i++) gl.bindAttribLocation(p, i, attrs[i]);
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); return p;
    }
    function unis(p, names) { var r = {}; for (var i = 0; i < names.length; i++) r[names[i]] = gl.getUniformLocation(p, names[i]); return r; }
    function build() {
      var r = rng(20091), LV = [], G = grid(29, 60, 1, LV), nF = QC.touch ? 230 : 380, nS = QC.touch ? 170 : 260, N, i, c, k;
      nO = G.length / 2; N = nO + nF + nS;
      var data = new Float32Array(N * 4 * F), idx = new Uint16Array(N * 6), CX = [-1, 1, 1, -1], CY = [-1, -1, 1, 1];
      for (i = 0; i < N; i++) {
        var x, y, z, s0, s1, s2, m0, m1, m2;
        if (i < nO) {
          var lat = G[i * 2], lon = G[i * 2 + 1];
          x = M.cos(lat) * M.sin(lon); y = M.sin(lat); z = M.cos(lat) * M.cos(lon);
          s0 = 2.2 + r() * 4.2; s1 = r() * 2 - 1; s2 = r() * 2 - 1;
          m0 = clamp(0.55 * M.abs(lat) / (M.PI / 2) + 0.45 * r(), 0, 1); m1 = 0; m2 = LV[i];      // the equator gathers first, the poles last · m2 = the lamp's level (1212a)
        } else if (i < nO + nF) {                                  // dust in depth: far behind the orb, beside it, and a few close to the lens
          do { z = r() < 0.16 ? 1.2 + r() * 1.5 : -0.4 - r() * 8; var sp = (CZ0 - z); x = (r() * 2 - 1) * sp * 0.95; y = (r() * 2 - 1) * sp * 0.8; } while (x * x + y * y + z * z < 3.4);
          s0 = s1 = s2 = 0; m0 = r(); m1 = 1; m2 = z > 1 ? 0.1 + r() * 0.14 : 0.22 + r() * 0.42;
        } else {                                                   // the outer shell: a faint second sphere of small lamps
          var u = r() * 2 - 1, th = r() * TAU, q = M.sqrt(1 - u * u), R2 = 1.36 + r() * 0.12;
          x = q * M.cos(th) * R2; y = u * R2; z = q * M.sin(th) * R2;
          s0 = s1 = s2 = 0; m0 = r(); m1 = 2; m2 = 0.14 + r() * 0.16;
        }
        for (c = 0; c < 4; c++) {
          k = (i * 4 + c) * F;
          data[k] = x; data[k + 1] = y; data[k + 2] = z; data[k + 3] = CX[c]; data[k + 4] = CY[c];
          data[k + 5] = s0; data[k + 6] = s1; data[k + 7] = s2; data[k + 8] = m0; data[k + 9] = m1; data[k + 10] = m2;
        }                                                          // aTgt (11-14) stays 0: the drifting-lamps end form of 1209 is not used
        k = i * 6; c = i * 4; idx[k] = c; idx[k + 1] = c + 1; idx[k + 2] = c + 2; idx[k + 3] = c; idx[k + 4] = c + 2; idx[k + 5] = c + 3;
      }
      NIDX = N * 6;
      prog = link(VS, FS, ['aPos', 'aCorner', 'aScat', 'aMisc', 'aTgt']);
      bprog = link(BVS, BFS, ['aP']);
      U = unis(prog, ['uRot', 'uRotF', 'uRot2', 'uRes', 'uC', 'uPulse', 'uCam', 'uFocal', 'uAsm', 'uPass', 'uStreak', 'uBase', 'uDive', 'uForm', 'uFarA', 'uFocus', 'uCoc', 'uMaxR', 'uT', 'uLod', 'uBig', 'uDust']);
      BU = unis(bprog, ['uRes', 'uC', 'uRing', 'uRs', 'uGc', 'uGlow', 'uLift', 'uNight', 'uPx', 'uT', 'uRay']);
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    try {
      var opt = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };   // orbfix: a premultiplied canvas - the lamps cover, the glow adds
      gl = cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt);
      if (!gl) return null;
      build();
    } catch (e) { return null; }

    /* ---- the size: the canvas covers the hero stage; 1211b's DPR (2.25 on a touch screen, 2 elsewhere) under a 4.2 Mpx budget.
            A phone's sliding toolbar never resizes it (a height change under 15% with the same width is ignored) ---- */
    var sw = 1, sh = 1, dpr = 1, lw = 0, lh = 0;
    function resize(force) {
      var w0 = cv.clientWidth, h0 = cv.clientHeight;
      if (!w0 || !h0) return;
      if (!force && w0 === lw && lh && M.abs(h0 - lh) < lh * 0.15) return;
      lw = w0; lh = h0; sw = w0; sh = h0;
      dpr = M.min(W.devicePixelRatio || 1, QC.touch ? 2.25 : 2);
      var cap = M.sqrt(4.2e6 / (sw * sh)); if (dpr > cap) dpr = cap;
      var w = M.round(sw * dpr), h = M.round(sh * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, cv.width, cv.height);
    }
    resize(true);
    var ro = null;
    if (W.ResizeObserver) { try { ro = new ResizeObserver(function () { resize(false); }); ro.observe(cv); } catch (e) { ro = null; } }

    /* ---- the motion: 1211b's numbers ---- */
    var T0 = o.t0 != null ? +o.t0 : 120, TIN = 1600;   // 1212f: o.t0 = the ignition starts when the hero asks (over the film's orb), not at page start                                    // THE IGNITION: the core first, the beads from depth lock at T0+TIN ms after the page starts
    var asm = (QC.still || calm) ? 1 : 0, spin = 0.35, yaw = 0, yawT = 0, vel = 0, time = 0, pulseT = -99, shown = false, last = 0;
    var born = performance.now();                                // the orb's clock starts when it is made (1211b: the hero's loop start at QC.ready), not at its first drawn frame
    var touching = false, lx = 0, lt = 0, mxs = 0, mys = 0, mx = 0, my = 0, ringK = 1;
    var P = { cx: 0, cy: 0, r: 0, yaw: 0, pitch: 0, free: 0, set: false };
    var ROT = new Float32Array(9), ROTF = new Float32Array(9), ROT2 = new Float32Array(9);
    function rot(out, ya, pi, ro) {                              // Rz(ro) * Rx(pi) * Ry(ya), column-major
      var c = M.cos(ya), s = M.sin(ya), cb = M.cos(pi), sb = M.sin(pi), cr = M.cos(ro), sr = M.sin(ro);
      var a0 = c, a1 = sb * s, a2 = -cb * s, b0 = 0, b1 = cb, b2 = sb, c0 = s, c1 = -sb * c, c2 = cb * c;
      out[0] = cr * a0 - sr * a1; out[1] = sr * a0 + cr * a1; out[2] = a2;
      out[3] = cr * b0 - sr * b1; out[4] = sr * b0 + cr * b1; out[5] = b2;
      out[6] = cr * c0 - sr * c1; out[7] = sr * c0 + cr * c1; out[8] = c2;
    }
    var lost = false;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; }, false);
    cv.addEventListener('webglcontextrestored', function () { try { build(); lost = false; resize(true); } catch (e) { lost = true; } }, false);

    function draw(now) {
      if (lost || !gl || !P.set || sw < 2) return false;
      var dts = last ? M.min(0.1, M.max(0.001, (now - last) / 1000)) : 1 / 60; last = now;
      time = M.max(time + 0.001, (now - born) / 1000);             // wall time since birth: the spin and the breathing keep 1211b's phase even if the film's track lands late
      if (asm < 1) { var x = clamp((now - T0) / TIN, 0, 1); asm = x >= 1 ? 1 : (1 - M.pow(2, -6 * x)) / (1 - 1 / 64); }   // expo ease-out, ~1.6 s
      if (pulseT < -50) pulseT = 2.6 + (M.max(0, now - T0) - TIN) / 1000;   // the first ring leaves the rim the moment the beads lock
      else pulseT += dts;
      if (W.__heroPulse != null) pulseT = +W.__heroPulse;
      if (!shown && asm >= 0.3) { shown = true; cv.classList.add('hero-live'); if (o.onLive) { try { o.onLive(); } catch (e) { /* */ } } }   // the canvas takes over from the lit poster mid-ignition
      /* turning: its own slow spin + the finger / the mouse, with inertia; the turn drifts a little on its own (the centre never does) */
      if (!calm) spin = 0.35 + time * 0.13;
      if (!touching) { yawT += vel * dts; vel *= M.exp(-dts / 0.75); }
      yaw += (yawT - yaw) * (1 - M.exp(-dts / 0.14));
      mxs += (mx - mxs) * (1 - M.exp(-dts / 0.35)); mys += (my - mys) * (1 - M.exp(-dts / 0.35));
      var w = cv.width, h = cv.height, as = smooth(asm), rr = M.max(1, P.r);
      var cyaw = P.yaw * M.PI / 180, cpit = P.pitch * M.PI / 180;
      /* THE FLOAT (1211b's numbers): the orb drifts a little on its own and with the pointer / the tilt around its home, only as far as
         the hero frees it (the first screen) - the loved shot has it 7 px right, 4 px down of home at second 4 */
      var drx = calm ? 0 : M.sin(time * 0.21) * 0.035 + M.sin(time * 0.13 + 1.2) * 0.02, dry = calm ? 0 : M.sin(time * 0.17 + 0.5) * 0.028;
      var cx = (P.cx + (mxs * 18 + drx * 160) * P.free) * dpr, cy = (sh - (P.cy + (mys * 12 + dry * 160) * P.free)) * dpr;
      var cz = CZ0, foc = rr * M.sqrt(CZ0 * CZ0 - 1) * dpr, focus = M.max(0.42, cz - 0.92), coc = 0.03;
      rot(ROT, spin + yaw + mxs * 0.7 - cyaw, 0.17 + mys * 0.42 + M.sin(time * 0.31) * 0.03 + cpit, -0.07);
      rot(ROTF, M.sin(time * 0.045) * 0.16 + (mxs * 0.22 + yaw * 0.05) - cyaw, mys * 0.14 + cpit, 0);
      rot(ROT2, -spin * 0.6 + yaw * 0.5 - cyaw, -0.3 + mys * 0.2 + cpit, 0.2);
      var Rs = foc / M.sqrt(cz * cz - 1), Gc = foc * 0.3 / cz;
      var lod = sstep(LOD_LO, LOD_HI, rr * dpr), dust = sstep(80, 150, rr);
      /* signal: two pulses cross the beads from the middle to the rim and leave the orb as thin rings */
      var T = 3.6, LIFE = 6.2, ra = 9, rb = 9, aa = 0, ab = 0, pu1 = 9, pu2 = 9, rk = ringK * (calm ? 0 : 1);
      if (pulseT > 0 && rk > 0) {
        var t1 = pulseT % (2 * T), t2 = (pulseT + T) % (2 * T);
        if (pulseT < T) t2 = 99;
        ra = t1 < LIFE ? 2.2 * M.pow(t1 / LIFE, 0.92) : 9; rb = t2 < LIFE ? 2.2 * M.pow(t2 / LIFE, 0.92) : 9;
        aa = ra < 2.2 ? smooth(map(ra, 0.98, 1.1)) * M.pow(1 - map(ra, 1.02, 2.2), 1.5) * 0.5 * rk : 0;
        ab = rb < 2.2 ? smooth(map(rb, 0.98, 1.1)) * M.pow(1 - map(rb, 1.02, 2.2), 1.5) * 0.5 * rk : 0;
        pu1 = ra; pu2 = rb;
      }

      gl.disable(gl.BLEND);
      var ext = Rs * 4.6, bx0 = M.max(0, M.floor(cx - ext)), by0 = M.max(0, M.floor(cy - ext)), bx1 = M.min(w, M.ceil(cx + ext)), by1 = M.min(h, M.ceil(cy + ext));
      var part = (bx1 - bx0) * (by1 - by0) < 0.9 * w * h;            // the orb's light reaches ~4.6 R: a small orb lights a small box, the rest stays clear (the film as it is)
      if (part) { gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); gl.scissor(bx0, by0, M.max(0, bx1 - bx0), M.max(0, by1 - by0)); }
      gl.useProgram(bprog);
      gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
      gl.uniform2f(BU.uRes, w, h); gl.uniform2f(BU.uC, cx, cy);
      gl.uniform1f(BU.uRs, Rs); gl.uniform1f(BU.uGc, Gc); gl.uniform1f(BU.uPx, dpr); gl.uniform1f(BU.uT, time);
      gl.uniform1f(BU.uGlow, smooth(M.min(1, asm * 2.2)) * (0.86 + 0.14 * M.sin(time * 0.9)));   // the core breathes
      gl.uniform1f(BU.uLift, 1); gl.uniform1f(BU.uNight, 1);
      gl.uniform1f(BU.uRay, calm ? 0.6 : 1);
      gl.uniform4f(BU.uRing, ra, aa, rb, ab);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (part) gl.disable(gl.SCISSOR_TEST);

      /* the beads: the far side (and the far dust, the far shell) first, then what faces you, then the dust near the lens */
      gl.enable(gl.BLEND);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
      gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3); gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 60, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 60, 12);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 60, 20); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 60, 32); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 60, 44);
      gl.uniformMatrix3fv(U.uRot, false, ROT); gl.uniformMatrix3fv(U.uRotF, false, ROTF); gl.uniformMatrix3fv(U.uRot2, false, ROT2);
      gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uC, cx, cy); gl.uniform2f(U.uPulse, pu1, pu2);
      gl.uniform1f(U.uCam, cz); gl.uniform1f(U.uFocal, foc); gl.uniform1f(U.uAsm, asm); gl.uniform1f(U.uStreak, 0);
      gl.uniform1f(U.uBase, BASE); gl.uniform1f(U.uDive, 0); gl.uniform1f(U.uForm, 0); gl.uniform1f(U.uT, time);
      gl.uniform1f(U.uFarA, as); gl.uniform1f(U.uFocus, focus); gl.uniform1f(U.uCoc, coc); gl.uniform1f(U.uMaxR, 0.1 * M.min(w, h));
      gl.uniform1f(U.uLod, lod); gl.uniform1f(U.uBig, BIG); gl.uniform1f(U.uDust, dust);
      gl.uniform1f(U.uPass, 0); gl.drawElements(gl.TRIANGLES, NIDX, gl.UNSIGNED_SHORT, 0);
      gl.uniform1f(U.uPass, 1); gl.drawElements(gl.TRIANGLES, NIDX, gl.UNSIGNED_SHORT, 0);
      return true;
    }

    /* the mouse (laptop), the finger (phone) and, where the phone gives it without asking, its tilt: passive, never preventDefault */
    var host = o.host || cv.parentNode, lsn = [];
    function on(t, ev, fn) { t.addEventListener(ev, fn, { passive: true }); lsn.push([t, ev, fn]); }
    if (!QC.touch) {
      on(W, 'mousemove', function (e) { mx = e.clientX / (W.innerWidth || 1) - 0.5; my = e.clientY / (W.innerHeight || 1) - 0.5; });
    } else if (W.DeviceOrientationEvent && typeof W.DeviceOrientationEvent.requestPermission !== 'function') {
      on(W, 'deviceorientation', function (e) { if (touching || e.gamma == null) return; mx = clamp(e.gamma / 50, -0.5, 0.5); my = clamp(((e.beta || 45) - 45) / 60, -0.5, 0.5); });
    }
    if (host) {
      on(host, 'touchstart', function (e) { var t = e.touches[0]; if (!t) return; touching = true; lx = t.clientX; lt = e.timeStamp; vel = 0; });
      on(host, 'touchmove', function (e) {
        var t = e.touches[0]; if (!t || !touching) return;
        var dx = t.clientX - lx, dtm = M.max(1, e.timeStamp - lt); lx = t.clientX; lt = e.timeStamp;
        yawT += dx * 0.0075; vel += (dx * 0.0075 / dtm * 1000 - vel) * 0.35;
        mx = t.clientX / (W.innerWidth || 1) - 0.5; my = t.clientY / (W.innerHeight || 1) - 0.5;
      });
      var up = function () { touching = false; vel = clamp(vel, -5, 5); };
      on(host, 'touchend', up); on(host, 'touchcancel', up);
    }

    return {
      canvas: cv,
      set: function (cx, cy, r, ya, pi, fr) { P.cx = +cx || 0; P.cy = +cy || 0; P.r = +r || 0; P.yaw = +ya || 0; P.pitch = +pi || 0; P.free = clamp(+fr || 0, 0, 1); P.set = true; },
      rings: function (k) { ringK = clamp(+k || 0, 0, 1); },
      draw: draw,
      resize: function () { resize(true); },
      busy: function () { return asm < 1 || touching || M.abs(yawT - yaw) > 1e-3 || M.abs(vel) > 1e-3; },
      state: function () { return { live: shown, asm: asm, cx: P.cx, cy: P.cy, r: P.r, lod: sstep(LOD_LO, LOD_HI, M.max(1, P.r) * dpr), dpr: dpr, w: cv.width, h: cv.height, lost: lost }; },
      destroy: function () {
        if (ro) ro.disconnect();
        lsn.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); });
        try { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { /* */ }
        gl = null;
      }
    };
  }

  W.QOrb = { mount: mount, overlay: overlay, grid: grid };
  /* 20-hero.js may have asked for the orb before this file ran (both defer): it waits in __qorbQ */
  var q = W.__qorbQ; W.__qorbQ = null;
  if (q) for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) { W.console && console.error(e); } }
})(window);

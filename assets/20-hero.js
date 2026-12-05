/* 20-hero.js - THE ORB: QCell's logo (a sphere of dots on latitude rings) alive.
   1. window.QOrb.mount(el, opts)  a small live orb for the header logo and the footer (Canvas 2D, 30 fps, only while on screen).
        opts: dots (about how many dots are drawn; default 400) · speed (turns; 1 = brisk, .35 = calm) · glow 0..1 (a painted
        core glow behind the dots: no per-frame cost) · rings (bool: signal rings) · interactive (bool: follows the pointer) ·
        mini (bool: the logo itself - front dots only, flat, crisp) · color (css colour, default #FA8D25).
        Returns { destroy() } or null.
   2. The hero (#top): raw WebGL, no library. Every dot is one quad in one static buffer; the vertex shader turns, projects,
      sizes and assembles it, so a frame costs the main thread a dozen uniforms and three draw calls whatever the dot count.
      The scroll progress comes from QC.pin (stored in P), the drawing happens in QC.loop. DOM: transform and opacity only.
   The copy lives in parts/20-hero.html. */
(function (W) {
  'use strict';
  var d = document, M = Math, QC = W.QC;
  if (!QC) return;
  var TAU = M.PI * 2, clamp = QC.clamp, map = QC.map;
  function smooth(t) { return t * t * (3 - 2 * t); }
  function rng(s) { var a = s >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = M.imul(a ^ a >>> 15, 1 | a); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* the logo's grid: latitude rings, the same angle between rings and between dots on a ring (the logo: 15 degrees, 11 rings x 24).
     thin 1: towards each pole the rings carry a half, then a quarter of the dots, so the poles never clot (2: only the last ring, a half).
     Returns [lat, lon, lat, lon ...]. */
  function grid(rings, seg, thin) {
    var out = [], st = M.PI / (rings + 1), h = (rings - 1) / 2;
    for (var k = -h; k <= h; k++) {
      var a = M.abs(k), n = !thin ? seg : thin === 2 ? (a > h - 1 ? seg / 2 : seg) : a > h - 2 ? seg / 4 : a > h - 4 ? seg / 2 : seg;
      for (var j = 0; j < n; j++) out.push(k * st, j * TAU / n);
    }
    out.push(M.PI / 2, 0, -M.PI / 2, 0);
    return out;
  }

  /* ================= QOrb.mount: the small orb (header logo, footer) ================= */
  function mount(el, o) {
    if (!el) return null;
    o = o || {};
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
      dpr = M.min(W.devicePixelRatio || 1, QC.touch ? 1.5 : 2);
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
    var ro = null, mm = null;
    if (W.ResizeObserver) { try { ro = new ResizeObserver(size); ro.observe(el); } catch (e) { ro = null; } }
    if (inter && !QC.touch) { mm = function (e) { tx = e.clientX / (W.innerWidth || 1) - 0.5; ty = e.clientY / (W.innerHeight || 1) - 0.5; }; W.addEventListener('mousemove', mm, { passive: true }); }
    var lp = QC.loop(el, draw);
    if (QC.reduced || QC.still) { last = 0; draw(performance.now()); }
    return {
      canvas: cv,
      destroy: function () {
        dead = true; if (lp && lp.stop) lp.stop(); if (ro) ro.disconnect(); if (mm) W.removeEventListener('mousemove', mm);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
      }
    };
  }
  W.QOrb = { mount: mount };

  /* ================= sound: two small warm moments ================= */
  if (W.QSound && W.QSound.define) {
    W.QSound.define('hero-dive', function (k, t) {                // soft rising air as the camera goes in
      k.noise(t, 1.5, 'bandpass', 240, 1900, 0.9, 0.15, 0.95, 0);
      k.osc(t, 'sine', 98, 196, 1.3, 0.6, 0.09, 0.8);
    });
    W.QSound.define('hero-bloom', function (k, t) {               // a warm low bloom and a soft bell as the orange floods
      k.osc(t, 'sine', 73.4, 110, 0.9, 0.25, 0.26, 1.7);
      k.osc(t, 'sine', 146.8, 220, 0.9, 0.3, 0.1, 1.4);
      k.noise(t, 1.1, 'lowpass', 480, 1400, 0.7, 0.09, 0.5, 0);
      k.bell(t + 0.32, 880, 0.2, 2.2, -0.1); k.bell(t + 0.5, 1318.5, 0.11, 2.4, 0.14);
    });
  }

  /* ================= the hero ================= */
  var VS = [
    'attribute vec3 aPos;attribute vec2 aCorner;attribute vec3 aScat;attribute vec3 aMisc;',
    'uniform mat3 uRot,uRotF;uniform vec2 uRes,uC,uPulse;',
    'uniform float uCam,uFocal,uAsm,uPass,uStreak,uBase,uDive,uEnd,uFarA;',
    'varying vec2 vUv;varying vec3 vCol;varying float vA,vHalo,vAa,vL,vSoft;',
    'void main(){',
    ' float kind=aMisc.y;vec3 w;float facing=1.0,front=0.0,e=1.0,tin=1.0;',
    ' vUv=vec2(0.0);vCol=vec3(0.0);vA=0.0;vHalo=0.0;vAa=1.0;vL=0.0;vSoft=uEnd;',
    ' if(kind<0.5){',
    '  vec3 hm=uRot*aPos;',
    '  float t=clamp(uAsm*1.6-aMisc.x*0.6,0.0,1.0);e=1.0-pow(1.0-t,4.0);tin=smoothstep(0.0,0.3,t);',
    '  vec3 sc=vec3(hm.xy*aScat.x+aScat.yz*1.3,hm.z*0.45-1.0-aScat.y);',
    '  w=mix(sc,hm,e);',
    '  float sw=(1.0-e)*2.6;float cs=cos(sw),sn=sin(sw);w.xy=vec2(w.x*cs-w.y*sn,w.x*sn+w.y*cs);',
    '  facing=(hm.z*uCam-1.0)/length(vec3(hm.xy,uCam-hm.z));front=step(0.0,facing);',
    '  if(abs(front-uPass)>0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    ' }else{',
    '  if(uPass>0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    '  w=uRotF*aPos;',
    ' }',
    ' float depth=uCam-w.z;',
    ' if(depth<0.03){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}',
    ' float inv=1.0/depth;float s;float a;float halo;vec3 col;',
    ' if(kind<0.5){',
    '  float rho=sqrt(max(0.0,1.0-facing*facing));',
    '  float sF=1.0-0.78*pow(rho,1.12);',                           // the logo: size falls with the distance from the middle
    '  float sB=mix(0.22-0.05*facing,0.92,uDive);',
    '  s=mix(sB,sF,front);',
    '  float pu=(exp(-pow((rho-uPulse.x)*5.0,2.0))+exp(-pow((rho-uPulse.y)*5.0,2.0)))*front;',
    '  s*=1.0+0.16*pu;',
    '  a=mix(mix(0.42,0.24,-facing),mix(0.84,1.0,facing),front);',
    '  a=mix(a,max(a,0.9),uDive);',
    '  col=mix(vec3(0.82,0.34,0.06),mix(vec3(0.96,0.46,0.07),vec3(1.0,0.535,0.03),facing),front);',
    '  col+=vec3(0.0,0.07,0.03)*pu;',
    '  col=mix(col,vec3(1.0,0.6,0.14),uDive*(1.0-front));',
    '  halo=mix(0.04+0.22*uDive,0.05+0.09*facing+0.2*pu,front);',
    '  s*=mix(0.3,1.0,e);a*=tin;',
    ' }else{',
    '  float tw=fract(aMisc.x*37.0);',
    '  s=aMisc.z;a=uFarA*(0.16+0.42*tw);',
    '  col=mix(vec3(0.5,0.72,0.95),vec3(1.0,0.58,0.18),step(0.7,tw));halo=0.14;',
    ' }',
    ' vec2 sp=uC+uFocal*w.xy*inv;',
    ' float edge=smoothstep(0.4,0.9,abs(sp.y-uC.y)/(0.5*uRes.y));',                // on the orange the dots stay as a faint band above and below the line
    ' a*=smoothstep(0.05,0.5,depth)*mix(1.0,kind<0.5?0.34*edge:0.0,uEnd);',
    ' col=mix(col,vec3(1.0,0.84,0.52),uEnd);halo*=1.0-uEnd;',
    ' float r=min(uBase*s*uFocal*inv,0.45*uRes.y);',
    ' float rr=max(r,0.8);a*=(r/rr)*(r/rr);',
    ' vec2 dir=sp-uC;float dl=length(dir);dir=dl>0.5?dir/dl:vec2(0.0,1.0);',
    ' float L=min(dl*uStreak*inv,rr*8.0)/rr*0.5;',              // the dive: a dot smears along its own path past the camera
    ' a/=1.0+L*0.12;',
    ' vec2 pp=vec2(-dir.y,dir.x);',
    ' vec2 off=pp*aCorner.x*rr*2.3+dir*aCorner.y*rr*(2.3+L);',
    ' vUv=vec2(aCorner.x*2.3,aCorner.y*(2.3+L));vL=L;vAa=1.0/rr;vCol=col;vA=a;vHalo=halo;',
    ' gl_Position=vec4((sp+off)/uRes*2.0-1.0,0.0,1.0);',
    '}'].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec2 vUv;varying vec3 vCol;varying float vA,vHalo,vAa,vL,vSoft;',
    'void main(){',
    ' float dy=max(abs(vUv.y)-vL,0.0);float dd=length(vec2(vUv.x,dy));',
    ' float disc=1.0-smoothstep(1.0-vAa,1.0+vAa,dd);',           // a sharp dot: one pixel of edge
    ' disc=mix(disc,exp(-dd*dd*1.5),vSoft);',                    // on the orange flood: a soft light
    ' float hh=clamp(1.0-(dd-0.55)/1.75,0.0,1.0);float halo=hh*hh*hh*vHalo;',
    ' vec3 c=vCol*(1.0+0.14*(1.0-min(dd,1.0)));',
    ' float a=disc*vA*(1.0-0.85*clamp(abs(vUv.y)/(vL+1.0),0.0,1.0)*step(0.02,vL));',   // a streak fades towards its two ends
    ' gl_FragColor=vec4(c*a+vCol*vec3(1.0,0.7,0.35)*halo*vA,a);',                   // the halo is added light (alpha 0)
    '}'].join('\n');
  var BVS = 'attribute vec2 aP;void main(){gl_Position=vec4(aP,0.0,1.0);}';
  var BFS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 uRes,uC,uFC;uniform vec4 uRing;',
    'uniform float uRs,uGc,uGlow,uLift,uNight,uFlood,uFw,uRim,uPx,uT;',
    'void main(){',
    ' vec2 xy=gl_FragCoord.xy;vec2 uv=xy/uRes;',
    ' float g=1.0-uv.y;',
    ' vec3 col=mix(vec3(0.008,0.118,0.2),vec3(0.02,0.224,0.38),g*g*(3.0-2.0*g));',     // #021E33 -> #053961
    ' float dist=length(xy-uC);float dn=dist/uRs;',
    ' col+=vec3(0.012,0.1,0.21)*exp(-dn*dn*0.3)*uLift;',                              // the night lifts behind the orb
    ' vec2 v=uv-0.5;col*=(1.0-dot(v,v)*0.75)*uNight;',                                         // vignette
    ' float body=1.0-smoothstep(0.0,1.06,dn);',
    ' col=mix(col,vec3(0.78,0.24,0.02),min(1.0,body*body*0.42*uGlow));',              // warm light inside the sphere
    ' col+=vec3(0.9,0.34,0.04)*exp(-dn*dn*1.25)*0.1*uGlow;',                          // and a soft aura around it
    ' float dc=dist/uGc;col=mix(col,vec3(1.0,0.5,0.07),min(1.0,exp(-dc*dc)*0.8*uGlow));',  // the core
    ' float w=1.25*uPx;',
    ' float b1=(dist-uRing.x*uRs)/w,b2=(dist-uRing.z*uRs)/w;',
    ' col=mix(col,vec3(1.0,0.56,0.14),min(1.0,exp(-b1*b1)*uRing.y+exp(-b2*b2)*uRing.w));',           // signal rings
    ' if(uFlood>0.0){',
    '  float fd=length(xy-uFC);',
    '  float gt=clamp(((xy.x-0.5*uRes.x)*0.6428-(xy.y-0.5*uRes.y)*0.766)/(uRes.x*0.6428+uRes.y*0.766)+0.5,0.0,1.0);',
    '  vec3 og=mix(vec3(0.992,0.640,0.230),vec3(0.949,0.420,0.140),gt);',             // their gradient, lit orange to ember
    '  vec2 q=(xy-uFC)/uRes.y;float asp=uRes.x/uRes.y;',
    '  vec2 s1=q-vec2(0.34*asp+0.05*sin(uT*0.11),0.31+0.04*cos(uT*0.09));',
    '  og=mix(og,vec3(1.0,0.93,0.76),0.74*exp(-dot(s1,s1)*4.2));',                    // a sun bloom, drifting
    '  vec2 s2=q-vec2(-0.42*asp+0.06*cos(uT*0.07),-0.33+0.05*sin(uT*0.1));',
    '  og=mix(og,vec3(0.93,0.36,0.08),0.26*exp(-dot(s2,s2)*3.6));',                    // an ember shade, drifting
    '  vec2 s3=q-vec2(-0.3*asp+0.07*sin(uT*0.05),0.2+0.05*sin(uT*0.08));',
    '  og=mix(og,vec3(1.0,0.86,0.6),0.4*exp(-dot(s3,s3)*7.0));',                     // a small warm orb
    '  og*=1.0-0.12*dot(q,q);',                                                       // the corners fall to ember
    '  og+=(fract(sin(dot(xy,vec2(39.346,11.135)))*43758.5453)-0.5)*0.022;',          // film grain
    '  float m=smoothstep(uFlood+uFw,uFlood-uFw,fd);',
    '  float rim=(fd-uFlood)/(uFw*1.5);',
    '  col=mix(col,og,m)+vec3(1.0,0.62,0.2)*exp(-rim*rim)*uRim;',
    ' }',
    ' col+=(fract(sin(dot(xy,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0;',         // no banding in the night
    ' gl_FragColor=vec4(col,1.0);',
    '}'].join('\n');

  function hero() {
    var sec = d.getElementById('top');
    if (!sec || !sec.classList.contains('hero')) return;
    var stage = sec.querySelector('.pin-stage'), safe = sec.querySelector('.pin-safe'), cv = sec.querySelector('.hero-cv');
    var words = sec.querySelector('.hero-words'), g1 = sec.querySelector('.hero-g1'), g2 = sec.querySelector('.hero-g2'), cue = sec.querySelector('.hero-cue'), scrim = sec.querySelector('.hero-scrim');
    var endL = sec.querySelector('.hero-end'), pk = sec.querySelector('.hero-proof-k'), pl = sec.querySelector('.hero-proof'), fb = sec.querySelector('.hero-fb');
    if (!stage || !safe) return;
    var calm = QC.reduced, P = 0;
    /* the orb's dots ride out in ink over the orange flood (the logo's own 97 dots: x, y, r) */
    var INK = [0,0.995,0.022,0.208,0.97,0.022,0.787,0.612,0.022,0.393,0.917,0.022,0.917,0.39,0.022,0.607,0.791,0.022,-0.204,0.973,0.023,0.976,-0.203,0.022,0.393,-0.917,0.022,-0.393,0.916,0.022,-0.787,0.612,0.022,-0.787,-0.613,0.022,0,-0.995,0.023,-0.393,-0.917,0.022,0.606,-0.791,0.023,0.976,0.203,0.023,0.787,-0.613,0.022,-0.976,-0.203,0.023,-0.607,-0.791,0.023,0.204,-0.974,0.023,-0.607,0.791,0.023,-0.203,-0.974,0.022,-0.977,0.203,0.023,-0.917,-0.39,0.023,0.918,-0.39,0.023,-0.918,0.39,0.023,0.812,0.417,0.028,-0.815,-0.417,0.028,0.813,-0.417,0.028,-0.811,0.417,0.029,0.422,0.809,0.032,0.422,-0.81,0.033,-0.421,0.809,0.033,-0.421,-0.81,0.033,-1.002,0.001,0.035,0.645,0.643,0.034,1.002,0.001,0.036,0.645,-0.644,0.035,-0.644,0.643,0.035,-0.644,-0.644,0.035,-0.861,0.223,0.036,0.86,-0.223,0.036,-0.86,-0.222,0.036,0.86,0.223,0.037,-0.222,0.858,0.039,0.223,0.859,0.039,0.222,-0.859,0.04,-0.228,-0.851,0.04,0.001,0.874,0.039,0.001,-0.874,0.04,0.446,0.673,0.04,-0.444,-0.673,0.041,-0.445,0.673,0.041,0.444,-0.674,0.041,0.676,-0.445,0.044,0.676,0.445,0.044,-0.676,-0.445,0.044,-0.676,0.445,0.045,0.867,0.001,0.047,-0.867,-0.001,0.048,0,-0.703,0.052,0,0.702,0.053,0.243,0.694,0.053,-0.241,0.694,0.053,0.242,-0.694,0.054,-0.243,-0.694,0.054,0.475,0.474,0.053,-0.475,0.474,0.053,-0.476,-0.474,0.055,0.475,-0.474,0.056,0.695,-0.243,0.056,-0.695,-0.243,0.056,-0.695,0.242,0.057,0.695,0.242,0.057,-0.26,0.493,0.059,0.26,0.493,0.059,-0.26,-0.494,0.058,0.26,-0.494,0.059,0.495,0.259,0.059,0.495,-0.259,0.06,-0.495,0.258,0.06,-0.494,-0.259,0.06,-0.704,0.001,0.061,0.703,-0.001,0.061,0,-0.502,0.063,0,0.499,0.065,-0.272,0.27,0.067,0.273,-0.271,0.068,0.272,0.27,0.067,-0.271,-0.27,0.067,-0.495,0.001,0.077,0.497,0.001,0.078,0,0.266,0.079,0,-0.267,0.079,0.263,0.001,0.1,-0.262,0.001,0.101,0,-0.001,0.117];
    var inkSpr = null;
    var ink = d.createElement('canvas'), ictx = ink.getContext ? ink.getContext('2d') : null, inkOn = false, idpr = 1, inkRx = 200, inkRy = 160;
    ink.className = 'hero-ink'; ink.setAttribute('aria-hidden', 'true'); stage.insertBefore(ink, safe);

    /* the proof line lands word by word: wrap its words (whatever is written there, inline tags kept) */
    var pws = [];
    if (pl) {
      (function split(node) {
        var kids = Array.prototype.slice.call(node.childNodes);
        for (var i = 0; i < kids.length; i++) {
          var k = kids[i];
          if (k.nodeType === 3) {
            var parts = k.nodeValue.split(/(\s+)/), fr = d.createDocumentFragment();
            for (var j = 0; j < parts.length; j++) {
              if (!parts[j]) continue;
              if (/^\s+$/.test(parts[j])) fr.appendChild(d.createTextNode(' '));
              else { var sp = d.createElement('span'); sp.className = 'hero-pw'; sp.textContent = parts[j]; fr.appendChild(sp); pws.push(sp); }
            }
            node.replaceChild(fr, k);
          } else if (k.nodeType === 1 && k.tagName !== 'BR') split(k);
        }
      })(pl);
      pl.classList.add('hero-split');
    }

    /* ---- the DOM side of the scroll: transform and opacity, written only when they change ---- */
    var memo = {};
    function put(key, el, tf, op) {
      if (!el) return;
      var v = tf + '|' + op; if (memo[key] === v) return; memo[key] = v;
      el.style.transform = tf; el.style.opacity = op;
    }
    var gone = false, armDive = true, armBloom = true;
    function dom(p) {
      var a = QC.ease.inOut(map(p, 0, 0.2)), b = QC.ease.inOut(map(p, 0, 0.15));
      put('g1', g1, 'translate3d(0,' + (-84 * a).toFixed(1) + 'px,0)', (1 - map(p, 0.03, 0.17)).toFixed(3));
      put('g2', g2, 'translate3d(0,' + (-44 * b).toFixed(1) + 'px,0)', (1 - map(p, 0.01, 0.12)).toFixed(3));
      if (cue) { var co = (1 - map(p, 0, 0.05)).toFixed(3); if (memo.cue !== co) { memo.cue = co; cue.style.opacity = co; } }
      if (scrim) { var so = (1 - map(p, 0, 0.1)).toFixed(3); if (memo.scrim !== so) { memo.scrim = so; scrim.style.opacity = so; } }
      var gn = p > 0.2; if (gn !== gone) { gone = gn; sec.classList.toggle('hero-gone', gn); }
      var eo = (glOK ? 0 : smooth(map(p, 0.46, 0.76))).toFixed(3);                    // WebGL paints the flood itself
      if (memo.end !== eo) { memo.end = eo; if (endL) endL.style.opacity = eo; }
      var k = QC.ease.out(map(p, 0.56, 0.65));                                        // the line starts arriving while the orange is still flooding: never an empty screen
      put('pk', pk, 'translate3d(0,' + (18 * (1 - k)).toFixed(1) + 'px,0)', k.toFixed(3));
      var n = pws.length;
      for (var i = 0; i < n; i++) {
        var s0 = 0.6 + 0.16 * (n > 1 ? i / (n - 1) : 0), e = QC.ease.out(map(p, s0, s0 + 0.09));
        put('w' + i, pws[i], 'translate3d(0,' + (0.42 * (1 - e)).toFixed(3) + 'em,0) scale(' + (1 + 0.1 * (1 - e)).toFixed(3) + ')', e.toFixed(3));
      }
      /* sound: once per pass, re-armed only well behind the moment */
      if (p > 0.25 && armDive) { armDive = false; if (p < 0.5) QC.sfx('hero-dive'); } else if (p < 0.1) armDive = true;
      if (p > 0.6 && armBloom) { armBloom = false; if (p < 0.85) QC.sfx('hero-bloom'); } else if (p < 0.42) armBloom = true;
      /* the header's small orb turns white while the screen is orange (a state at a threshold, not a position) */
      var fl = p > 0.62; if (fl !== W.__heroFlood) { W.__heroFlood = fl; d.documentElement.classList.toggle('hdr-flood', fl); }
    }

    /* ---- the picture: sizes read on resize only ---- */
    var sw = 1, sh = 1, safeH = 1, dpr = 1, cx0 = 0, cy0 = 0, Rpx = 100, wide = false, glOK = false;
    var mq = W.matchMedia ? W.matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)') : null;
    function layout() {
      sw = stage.clientWidth || 1; sh = stage.clientHeight || 1; safeH = safe.clientHeight || sh;
      wide = !!(mq && mq.matches);
      if (wide) { Rpx = M.min(0.4 * safeH, 0.245 * sw); cx0 = sw * 0.745; cy0 = safeH * 0.52; }
      else {                                                     // phone: the orb fills what the words leave; on a short screen its rim slips behind them (the scrim)
        var top = words ? words.offsetTop : safeH * 0.6, hd = 54, av = M.max(140, top - hd);
        Rpx = M.min(0.485 * sw, 0.6 * av); cx0 = sw / 2; cy0 = hd + M.max(Rpx, av * 0.5);
      }
      dpr = M.min(W.devicePixelRatio || 1, QC.touch ? 1.5 : 2);
      var cap = M.sqrt(4.4e6 / (sw * sh)); if (dpr > cap) dpr = cap;
      inkRx = ((pl ? pl.offsetWidth : sw * 0.6) / 2 + 36); inkRy = ((pl ? pl.offsetHeight : 140) / 2 + 74);          // the words' own box, read at rest: the dots keep clear of it
      idpr = QC.touch ? 1 : M.min(dpr, 1.25); var iw0 = M.round(sw * idpr), ih0 = M.round(sh * idpr);
      if (ink.width !== iw0 || ink.height !== ih0) { ink.width = iw0; ink.height = ih0; }
      if (glOK) {
        var w = M.round(sw * dpr), h = M.round(sh * dpr);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      } else if (fb) {
        var s = Rpx * 2.3; fb.style.width = fb.style.height = s + 'px'; fb.style.left = (cx0 - s / 2) + 'px'; fb.style.top = (cy0 - s / 2) + 'px';
      }
    }

    /* ---- WebGL ---- */
    var gl = null, prog = null, bprog = null, U = {}, BU = {}, buf = null, ibuf = null, qbuf = null, NIDX = 0;
    var CZ0 = 3.7, BASE = 0.0415;
    function compile(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; }
    function link(vs, fs, attrs) {
      var p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      for (var i = 0; i < attrs.length; i++) gl.bindAttribLocation(p, i, attrs[i]);
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); return p;
    }
    function unis(p, names) { var o = {}; for (var i = 0; i < names.length; i++) o[names[i]] = gl.getUniformLocation(p, names[i]); return o; }
    function build() {
      var r = rng(20091), G = grid(29, 60, 1), nO = G.length / 2, nF = QC.touch ? 190 : 320, N = nO + nF, F = 11;
      var data = new Float32Array(N * 4 * F), idx = new Uint16Array(N * 6), CX = [-1, 1, 1, -1], CY = [-1, -1, 1, 1], i, c, o;
      for (i = 0; i < N; i++) {
        var x, y, z, s0, s1, s2, m0, m1, m2;
        if (i < nO) {
          var lat = G[i * 2], lon = G[i * 2 + 1];
          x = M.cos(lat) * M.sin(lon); y = M.sin(lat); z = M.cos(lat) * M.cos(lon);
          s0 = 2.2 + r() * 4.2; s1 = r() * 2 - 1; s2 = r() * 2 - 1;
          m0 = clamp(0.55 * M.abs(lat) / (M.PI / 2) + 0.45 * r(), 0, 1); m1 = 0; m2 = 1;      // the equator gathers first, the poles last
        } else {
          do { z = -0.4 - r() * 8; var sp = (CZ0 - z); x = (r() * 2 - 1) * sp * 0.95; y = (r() * 2 - 1) * sp * 0.8; } while (x * x + y * y + z * z < 3.2);
          s0 = s1 = s2 = 0; m0 = r(); m1 = 1; m2 = 0.24 + r() * 0.4;
        }
        for (c = 0; c < 4; c++) {
          o = (i * 4 + c) * F;
          data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = CX[c]; data[o + 4] = CY[c];
          data[o + 5] = s0; data[o + 6] = s1; data[o + 7] = s2; data[o + 8] = m0; data[o + 9] = m1; data[o + 10] = m2;
        }
        o = i * 6; c = i * 4; idx[o] = c; idx[o + 1] = c + 1; idx[o + 2] = c + 2; idx[o + 3] = c; idx[o + 4] = c + 2; idx[o + 5] = c + 3;
      }
      NIDX = N * 6;
      prog = link(VS, FS, ['aPos', 'aCorner', 'aScat', 'aMisc']);
      bprog = link(BVS, BFS, ['aP']);
      U = unis(prog, ['uRot', 'uRotF', 'uRes', 'uC', 'uPulse', 'uCam', 'uFocal', 'uAsm', 'uPass', 'uStreak', 'uBase', 'uDive', 'uEnd', 'uFarA']);
      BU = unis(bprog, ['uRes', 'uC', 'uFC', 'uRing', 'uRs', 'uGc', 'uGlow', 'uLift', 'uNight', 'uFlood', 'uFw', 'uRim', 'uPx', 'uT']);
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      ibuf = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      qbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    function startGL() {
      try {
        var opt = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' };
        gl = cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt);
        if (!gl) return false;
        build();
        return true;
      } catch (e) { gl = null; return false; }
    }

    /* ---- the orb's motion ---- */
    var asm = (QC.still || calm) ? 1 : 0, spin = 0.35, yaw = 0, yawT = 0, vel = 0, time = 0, pulseT = -1.2, lastCz = CZ0, streak = 0, shown = false;
    var touching = false, lx = 0, lt = 0, mxs = 0, mys = 0, mx = 0, my = 0;
    var ROT = new Float32Array(9), ROTF = new Float32Array(9);
    function rot(out, ya, pi, ro) {                              // Rz(ro) * Rx(pi) * Ry(ya), column-major
      var c = M.cos(ya), s = M.sin(ya), cb = M.cos(pi), sb = M.sin(pi), cr = M.cos(ro), sr = M.sin(ro);
      var a0 = c, a1 = sb * s, a2 = -cb * s, b0 = 0, b1 = cb, b2 = sb, c0 = s, c1 = -sb * c, c2 = cb * c;
      out[0] = cr * a0 - sr * a1; out[1] = sr * a0 + cr * a1; out[2] = a2;
      out[3] = cr * b0 - sr * b1; out[4] = sr * b0 + cr * b1; out[5] = b2;
      out[6] = cr * c0 - sr * c1; out[7] = sr * c0 + cr * c1; out[8] = c2;
    }
    function frame(now, dt) {
      if (!glOK || sw < 2) return;
      var dts = dt / 1000, p = P;
      time += dts;
      if (asm < 1) asm = M.min(1, asm + dts / 1.6); else pulseT += dts;
      /* turning: its own slow spin + the finger / the mouse, with inertia */
      var end = smooth(map(p, 0.56, 0.74));
      if (!calm) spin += dts * 0.15 * (1 - 0.7 * end);
      if (!touching) { yawT += vel * dts; vel *= M.exp(-dts / 0.75); }
      var kf = 1 - M.exp(-dts / 0.14);
      yaw += (yawT - yaw) * kf;
      mxs += (mx - mxs) * (1 - M.exp(-dts / 0.35)); mys += (my - mys) * (1 - M.exp(-dts / 0.35));
      var dive = smooth(map(p, 0.16, 0.5)), free = 1 - smooth(map(p, 0.05, 0.4));
      rot(ROT, spin + yaw + mxs * 0.7 * free, 0.17 + (mys * 0.42 + M.sin(time * 0.31) * 0.03) * free, -0.07 * free);
      rot(ROTF, M.sin(time * 0.045) * 0.16 + (mxs * 0.22 + yaw * 0.05) * free, mys * 0.14 * free, 0);
      /* the camera: from outside, through the shell, to the core */
      var cz = CZ0 - (CZ0 - 0.22) * M.pow(map(p, 0, 0.56), 1.32);
      var sv = dts > 0 ? M.abs(lastCz - cz) / dts : 0; lastCz = cz;
      streak += (M.min(sv * 0.05, 0.45) - streak) * (1 - M.exp(-dts / 0.07));
      var foc = Rpx * M.sqrt(CZ0 * CZ0 - 1) * dpr;
      var cm = smooth(map(p, 0.02, 0.36));
      var cx = (cx0 + (sw / 2 - cx0) * cm + mxs * 16 * free) * dpr, cy = (sh - (cy0 + (safeH / 2 - cy0) * cm + mys * 10 * free)) * dpr;
      var Rs = foc / M.sqrt(M.max(cz * cz - 1, 0.0015)), Gc = foc * 0.3 / cz;
      var as = smooth(asm), w = cv.width, h = cv.height;
      /* the flood: orange light from the core to the corners */
      var fl = map(p, 0.47, 0.76), far = M.sqrt(w * w + h * h) * 0.5;
      /* the ink dots: only between the flood's start and the landed line; the middle stays clear for the words */
      var it = map(p, 0.5, 0.93);
      if (ictx && it > 0 && it < 1) {
        if (!inkOn) { inkOn = true; ink.style.opacity = '1'; }
        var ia = smooth(map(p, 0.52, 0.62)) * (1 - smooth(map(p, 0.82, 0.93))) * 0.8;
        var mn = M.min(sw, sh) * idpr, S = mn * 0.4 * M.exp(2.25 * it), icx = ink.width / 2, icy = safeH * 0.5 * idpr, erx = inkRx * idpr, ery = inkRy * idpr;
        var ang = it * 0.55 + time * 0.04, ca = M.cos(ang), sa = M.sin(ang), rmax = 30 * idpr, iw = ink.width, ih = ink.height;
        ictx.clearRect(0, 0, iw, ih);
        if (!inkSpr) {                                           // a soft out-of-focus light, painted once
          inkSpr = d.createElement('canvas'); inkSpr.width = inkSpr.height = 96; var sx = inkSpr.getContext('2d'), sg = sx.createRadialGradient(48, 48, 0, 48, 48, 48);
          sg.addColorStop(0, 'rgba(255,246,226,.95)'); sg.addColorStop(0.35, 'rgba(255,226,170,.6)'); sg.addColorStop(0.7, 'rgba(255,200,120,.2)'); sg.addColorStop(1, 'rgba(255,190,100,0)');
          sx.fillStyle = sg; sx.fillRect(0, 0, 96, 96);
        }
        for (var q = 0; q < INK.length; q += 3) {
          var ix = (INK[q] * ca - INK[q + 1] * sa) * S, iy = (INK[q] * sa + INK[q + 1] * ca) * S;
          var ee = M.sqrt(ix * ix / (erx * erx) + iy * iy / (ery * ery)); if (ee < 0.95) continue;
          var ir = M.min(INK[q + 2] * S, rmax), px = icx + ix, py = icy + iy;
          if (px < -ir || px > iw + ir || py < -ir || py > ih + ir) continue;
          var al = ia * smooth(map(ee, 0.95, 1.45)); if (al < 0.012) continue;
          ictx.globalAlpha = al; ictx.drawImage(inkSpr, px - ir * 1.7, py - ir * 1.7, ir * 3.4, ir * 3.4);
        }
        ictx.globalAlpha = 1;
      } else if (inkOn) { inkOn = false; ictx.clearRect(0, 0, ink.width, ink.height); ink.style.opacity = '0'; }

      gl.disable(gl.BLEND);
      gl.useProgram(bprog);
      gl.bindBuffer(gl.ARRAY_BUFFER, qbuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3);
      gl.uniform2f(BU.uRes, w, h); gl.uniform2f(BU.uC, cx, cy); gl.uniform2f(BU.uFC, w / 2, (sh - safeH / 2) * dpr);
      gl.uniform1f(BU.uRs, Rs); gl.uniform1f(BU.uGc, Gc); gl.uniform1f(BU.uPx, dpr); gl.uniform1f(BU.uT, time);
      gl.uniform1f(BU.uGlow, as * (0.85 + 0.15 * M.sin(time * 0.9)) * (1 + 0.5 * dive));
      gl.uniform1f(BU.uLift, 1 - 0.7 * dive); gl.uniform1f(BU.uNight, 1 - 0.8 * dive);
      /* two signal pulses: each crosses the dots from the middle to the rim, then leaves the orb as a thin ring */
      var T = 3.6, LIFE = 6.2, ra = 0, rb = 0, aa = 0, ab = 0, ringK = (1 - map(p, 0.01, 0.1)) * (calm ? 0 : 1);
      if (pulseT > 0 && ringK > 0) {
        var t1 = pulseT % (2 * T), t2 = (pulseT + T) % (2 * T);
        if (pulseT < T) t2 = 99;
        ra = t1 < LIFE ? 2.2 * M.pow(t1 / LIFE, 0.92) : 9; rb = t2 < LIFE ? 2.2 * M.pow(t2 / LIFE, 0.92) : 9;
        aa = ra < 2.2 ? smooth(map(ra, 0.98, 1.1)) * M.pow(1 - map(ra, 1.02, 2.2), 1.5) * 0.62 * ringK : 0;
        ab = rb < 2.2 ? smooth(map(rb, 0.98, 1.1)) * M.pow(1 - map(rb, 1.02, 2.2), 1.5) * 0.62 * ringK : 0;
      } else { ra = rb = 9; }
      gl.uniform4f(BU.uRing, ra, aa, rb, ab);
      gl.uniform1f(BU.uFlood, fl > 0 ? fl * fl * (far * 1.3 + 0.2 * far) + (fl >= 1 ? far : 0) : -1);
      gl.uniform1f(BU.uFw, (0.1 + 0.16 * fl) * far); gl.uniform1f(BU.uRim, 0.42 * (1 - smooth(map(fl, 0.55, 1))) * smooth(map(fl, 0, 0.12)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      /* the dots: the far side (and the far field) first, then the side that faces you */
      gl.enable(gl.BLEND);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibuf);
      gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 44, 12);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 44, 20); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 44, 32);
      gl.uniformMatrix3fv(U.uRot, false, ROT); gl.uniformMatrix3fv(U.uRotF, false, ROTF);
      gl.uniform2f(U.uRes, w, h); gl.uniform2f(U.uC, cx, cy); gl.uniform2f(U.uPulse, ringK > 0 ? ra : 9, ringK > 0 ? rb : 9);
      gl.uniform1f(U.uCam, cz); gl.uniform1f(U.uFocal, foc); gl.uniform1f(U.uAsm, asm); gl.uniform1f(U.uStreak, streak);
      gl.uniform1f(U.uBase, BASE); gl.uniform1f(U.uDive, dive); gl.uniform1f(U.uEnd, end);
      gl.uniform1f(U.uFarA, as);
      gl.uniform1f(U.uPass, 0); gl.drawElements(gl.TRIANGLES, NIDX, gl.UNSIGNED_SHORT, 0);
      if (cz > 1.001) { gl.uniform1f(U.uPass, 1); gl.drawElements(gl.TRIANGLES, NIDX, gl.UNSIGNED_SHORT, 0); }
      if (!shown) { shown = true; cv.classList.add('hero-live'); }
    }

    /* ---- start ---- */
    glOK = startGL();
    var fbOrb = null;
    if (!glOK) {
      sec.classList.add('hero-nogl');
      if (fb) fbOrb = mount(fb, { dots: 900, speed: 0.4, glow: 0.8, rings: true, interactive: true });
    } else {
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); glOK = false; }, false);
      cv.addEventListener('webglcontextrestored', function () { try { build(); glOK = true; cv.width = 0; layout(); } catch (e) { glOK = false; } }, false);
    }
    layout();
    if (W.ResizeObserver) { try { new ResizeObserver(layout).observe(stage); } catch (e) { /* */ } } else W.addEventListener('resize', layout);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);

    /* NO HALF STATES: one swipe enters the dive and a clock finishes it (QC.play); it never rests half way */
    QC.play(sec, { enter: 0.05, leave: 0.015, duration: 2100, back: 950 }, function (p) {
      P = p; dom(p);
      if (!glOK && fb) put('fb', fb, 'scale(' + (1 + 7 * M.pow(map(p, 0, 0.56), 1.6)).toFixed(3) + ')', (1 - map(p, 0.5, 0.75)).toFixed(3));
    });
    QC.loop(sec, frame);

    /* the mouse (laptop) or the finger's sideways movement (phone): passive, never preventDefault */
    if (!QC.touch) {
      W.addEventListener('mousemove', function (e) { mx = e.clientX / (W.innerWidth || 1) - 0.5; my = e.clientY / (W.innerHeight || 1) - 0.5; }, { passive: true });
    }
    sec.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (!t) return; touching = true; lx = t.clientX; lt = e.timeStamp; vel = 0; }, { passive: true });
    sec.addEventListener('touchmove', function (e) {
      var t = e.touches[0]; if (!t || !touching) return;
      var dx = t.clientX - lx, dtm = M.max(1, e.timeStamp - lt); lx = t.clientX; lt = e.timeStamp;
      yawT += dx * 0.0075; vel += (dx * 0.0075 / dtm * 1000 - vel) * 0.35;
    }, { passive: true });
    var up = function () { touching = false; vel = clamp(vel, -5, 5); };
    sec.addEventListener('touchend', up, { passive: true }); sec.addEventListener('touchcancel', up, { passive: true });
  }
  QC.ready(hero);
})(window);

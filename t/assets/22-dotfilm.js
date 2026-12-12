/* 22-dotfilm.js - 1212h: + FILM MODE (o.film): over the rendered Cycles film the dotted map is gone; the lamps are lights IN the film -
   the white-hot bead that falls from the orb, sparks and a ground ring on every strike, the lit land rising into the orb, the rings, the tail,
   the snake - all on the film's clock (f.draw(now, filmSeconds); f.film({ b: 4 bursts [x,y,age,k], bd: [x,y,a,size], g: [t0,dur] })).
   1212g THE DOT FILM: QCell's own short film, made of the site's signature (Dot Light lamps: a white-hot core, an
   orange halo; the 5G silk's cool blue for the river). His words 12-12: «It's not a full story, a full film for this company ... use our
   signature ... the particles ... they need to come down as like a snake ... Pick a bundle, dial it. They should be all over also that.»
   ONE WebGL canvas from the top of the hero down to the third plan card (it scrolls with the page natively: nothing is placed from the
   scroll number). Every lamp's position is computed in the vertex shader from ONE clock; the CPU only moves the camera and the head.
   THE STORY (phone, seconds from the first paint):
     0.0  night, dust in depth; the country waits as unlit ink dots
     0.2  THE FIRST LIGHT: one lamp in the sky (the first network in the country)
     0.7  it falls and strikes Banjul; the light leaps town to town up the river (Brikama, Farafenni, Soma, Janjanbureh, Basse),
          each name rides its strike; the land lights from every struck town, the river a cool blue fuse
     3.8  ALL THE COUNTRY lit
     4.45 THE GATHER: every lamp lifts and swirls up into the orb's place - the loved 1211b WebGL orb (21-orb.js) ignites under them
     5.6  «We innovate. Others follow.» lands; a quarter of the lamps stay as three slow rings round the orb (they pass BEHIND it)
     REST the rings turn, the dust drifts, a short tail of lamps hangs from the orb toward SCROLL: alive, never a still
     SWIPE THE SNAKE: the tail pours - a twin-strand river of lamps down the right edge, across the seam, round «Pick a bundle. Dial it.»,
          down the cards' edge; each card's gauge lights as the head passes; then it keeps flowing.
   API (20-hero.js drives it):  var f = QDotFilm.mount(canvas, { t0, rest, calm })
     f.layout({ heroW, heroH, frameH, orb:[cx,cy,R], pts:[[x,y]...], gauges:[{y, el}], height })   css px, canvas origin = hero top
     f.orb(cx, cy, R)   the orb's place on this frame          f.snake()   pour now (first swipe)
     f.draw(now)        one frame (the hero calls it in its rAF)    f.T()   film seconds    f.towns()  the struck towns on screen */
(function (W) {
  'use strict';
  var d = document, M = Math;
  var MAP = {"c":[[-1.394,0.375],[-1.424,0.357],[-1.422,0.342],[-1.417,0.312],[-1.437,0.251],[-1.437,0.191],[-1.459,0.159],[-1.456,0.129],[-1.468,0.101],[-1.449,0.06],[-1.427,0.051],[-1.403,0.035],[-1.322,-0.056],[-1.314,-0.039],[-1.296,-0.028],[-1.261,-0.038],[-1.236,-0.021],[-1.241,-0.0],[-1.269,0.013],[-1.241,0.055],[-1.236,0.101],[-1.192,0.15],[-1.129,0.156],[-1.109,0.171],[-1.079,0.178],[-1.064,0.2],[-1.069,0.232],[-1.042,0.215],[-1.035,0.215],[-1.056,0.194],[-1.065,0.173],[-1.089,0.17],[-1.061,0.164],[-1.035,0.156],[-1.015,0.172],[-0.986,0.15],[-0.932,0.12],[-0.885,0.124],[-0.885,0.166],[-0.865,0.189],[-0.809,0.164],[-0.819,0.157],[-0.838,0.166],[-0.855,0.181],[-0.864,0.148],[-0.866,0.127],[-0.877,0.12],[-0.882,0.106],[-0.88,0.08],[-0.833,0.035],[-0.822,0.016],[-0.809,0.013],[-0.656,0.027],[-0.586,0.013],[-0.57,0.014],[-0.556,0.013],[-0.543,0.005],[-0.536,-0.001],[-0.452,0.005],[-0.376,-0.015],[-0.348,-0.033],[-0.33,-0.032],[-0.306,-0.015],[-0.282,-0.016],[-0.262,-0.028],[-0.238,-0.062],[-0.217,-0.07],[-0.194,-0.06],[-0.175,-0.048],[-0.155,-0.054],[-0.128,-0.051],[-0.106,-0.025],[-0.063,-0.004],[0.015,-0.015],[0.019,-0.056],[0.017,-0.056],[0.008,-0.028],[-0.013,-0.015],[-0.064,-0.026],[-0.093,-0.033],[-0.133,-0.066],[-0.15,-0.069],[-0.166,-0.063],[-0.182,-0.07],[-0.192,-0.077],[-0.217,-0.085],[-0.249,-0.083],[-0.273,-0.056],[-0.299,-0.049],[-0.342,-0.063],[-0.403,-0.036],[-0.749,-0.001],[-0.799,-0.015],[-0.835,-0.001],[-0.903,0.061],[-0.92,0.071],[-0.934,0.08],[-0.943,0.067],[-0.938,0.045],[-0.959,0.048],[-0.955,0.068],[-0.969,0.074],[-0.964,0.082],[-0.955,0.087],[-1.008,0.102],[-1.062,0.101],[-1.169,0.081],[-1.151,0.047],[-1.151,0.023],[-1.163,-0.004],[-1.185,-0.025],[-1.201,-0.042],[-1.203,-0.066],[-1.195,-0.124],[-1.207,-0.147],[-1.086,-0.146],[-0.965,-0.146],[-0.844,-0.146],[-0.744,-0.145],[-0.663,-0.145],[-0.542,-0.144],[-0.422,-0.144],[-0.301,-0.144],[-0.193,-0.143],[-0.176,-0.188],[-0.172,-0.208],[-0.154,-0.251],[-0.113,-0.301],[-0.027,-0.349],[0.024,-0.333],[0.051,-0.302],[0.145,-0.354],[0.237,-0.379],[0.393,-0.352],[0.447,-0.326],[0.475,-0.296],[0.503,-0.212],[0.55,-0.18],[0.575,-0.179],[0.674,-0.224],[0.756,-0.201],[0.788,-0.169],[0.81,-0.107],[0.826,-0.082],[0.905,-0.026],[0.946,-0.012],[1.02,-0.037],[1.092,-0.079],[1.193,-0.115],[1.224,-0.12],[1.251,-0.12],[1.282,-0.137],[1.315,-0.136],[1.364,-0.115],[1.385,-0.093],[1.396,-0.066],[1.405,-0.058],[1.437,-0.037],[1.456,0.062],[1.381,0.125],[1.268,0.142],[1.187,0.158],[1.156,0.164],[1.088,0.21],[1.007,0.201],[0.925,0.204],[0.864,0.179],[0.845,0.163],[0.826,0.142],[0.783,0.137],[0.756,0.125],[0.719,0.091],[0.676,0.095],[0.605,0.095],[0.545,0.057],[0.515,0.023],[0.477,0.013],[0.43,-0.011],[0.36,-0.023],[0.296,-0.056],[0.296,-0.056],[0.204,-0.133],[0.155,-0.141],[0.113,-0.097],[0.096,-0.013],[0.07,0.041],[0.01,0.072],[-0.058,0.077],[-0.194,0.053],[-0.239,0.074],[-0.284,0.086],[-0.362,0.08],[-0.474,0.1],[-0.489,0.121],[-0.491,0.207],[-0.499,0.283],[-0.562,0.283],[-0.751,0.281],[-1.114,0.278],[-1.316,0.276],[-1.365,0.308],[-1.383,0.333],[-1.393,0.352]],"t":{"Banjul":[-1.225,-0.015],"Brikama":[-1.293,0.169],"Farafenni":[-0.272,-0.127],"Soma":[-0.207,0.007],"Janjanbureh":[0.538,-0.093],"Basse":[1.073,0.13]},"river":[[-1.225,-0.015],[-1.165,0.065],[-1.105,0.066],[-1.045,0.066],[-0.985,0.067],[-0.925,0.067],[-0.865,0.067],[-0.805,0.067],[-0.745,0.068],[-0.685,0.068],[-0.625,0.069],[-0.565,0.069],[-0.505,0.069],[-0.445,-0.025],[-0.385,-0.03],[-0.325,-0.031],[-0.265,-0.031],[-0.205,-0.042],[-0.145,-0.1],[-0.085,-0.122],[-0.025,-0.137],[0.019,-0.055],[-0.051,-0.126],[-0.042,-0.209],[0.001,-0.252],[0.022,-0.251],[0.035,-0.236],[0.085,-0.214],[0.184,-0.255],[0.267,-0.255],[0.297,-0.268],[0.337,-0.261],[0.38,-0.258],[0.4,-0.232],[0.38,-0.223],[0.324,-0.187],[0.331,-0.149],[0.417,-0.109],[0.437,-0.111],[0.507,-0.107],[0.523,-0.083],[0.555,-0.09],[0.59,-0.067],[0.651,-0.005],[0.671,-0.093],[0.682,-0.108],[0.706,-0.121],[0.72,-0.108],[0.71,-0.077],[0.734,-0.047],[0.774,-0.025],[0.817,0.047],[0.822,0.037],[0.834,0.027],[0.842,0.03],[0.847,0.033],[0.867,0.057],[0.909,0.101],[0.923,0.109],[0.969,0.109],[0.997,0.084],[1.077,0.109],[1.095,0.075],[1.089,0.061],[1.104,0.044],[1.116,0.023],[1.133,0.014],[1.133,0.043],[1.171,0.054],[1.172,0.014],[1.211,-0.008],[1.242,0.052],[1.266,0.023],[1.264,-0.015],[1.298,-0.021],[1.327,-0.029],[1.356,0.015],[1.39,0.019],[1.389,-0.024],[1.388,-0.049],[1.406,-0.067],[1.429,-0.077]]};
  if (MAP && !MAP.t.Kerewan) MAP.t.Kerewan = [-0.748, -0.05];               // the north bank, between Brikama and Farafenni
  var TS = [0, 0.75, 1.0, 1.3, 1.55, 1.85, 2.15];                      // strike times: 0 = the sky lamp, then the six towns (arrival)
  var TOWNS = ['Banjul', 'Brikama', 'Kerewan', 'Farafenni', 'Janjanbureh', 'Basse'];
  var V = 0.85, GATHER = 2.95, GDUR = 1.15;                               // the light spreads V map units / s from each struck town
  function h1(n) { var x = M.sin(n * 127.1 + 311.7) * 43758.5453; return x - M.floor(x); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var VS = [
    'precision highp float;',
    'attribute vec4 aA;attribute vec4 aB;',
    'uniform mat4 uVP;uniform float uT,uDpr,uMask,uFoc,uRing,uSeam;uniform vec2 uCv,uStar;uniform vec4 uFr,uOrb,uSn;',
    'uniform vec3 uTw[7];uniform float uTs[7];uniform vec2 uPts[64];uniform float uFilm;uniform vec4 uB[4];uniform vec4 uBd;uniform vec2 uG;',
    'varying vec3 vC;varying float vA,vSh;',
    'float h(float n){return fract(sin(n)*43758.5453);}',
    'vec2 px(vec4 c){vec2 n=c.xy/c.w;return vec2(uFr.x+(n.x*.5+.5)*uFr.z,uFr.y+(.5-n.y*.5)*uFr.w);}',
    'vec2 path(float s){float f=clamp(s,0.,1.)*63.;int i=int(min(floor(f),62.));return mix(uPts[i],uPts[i+1],f-float(i));}',
    'vec3 WARM(float r){return mix(vec3(1.,.56,.16),vec3(1.,.8,.5),r);}',
    'void main(){',
    ' float kind=aA.w,s=aB.w,gw=0.;vec2 P=vec2(-999.);float a=0.,sz=2.,w=3.2;vec3 col=WARM(h(s+2.));',
    ' if(uFilm>.5&&(kind<2.5||(kind>3.5&&kind<5.5)||(kind>6.5&&kind<7.5))){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vA=0.;vC=col;vSh=1.;return;}',  // 1212h film mode: the rendered film is the land; no dotted map
    ' if(kind<2.5){',                                                       // THE LAND: 0 field, 1 river, 2 town
    '  vec4 cp=uVP*vec4(aA.x,0.,aA.y,1.);P=px(cp);w=cp.w;',
    '  float tOn=aA.z,lit=smoothstep(tOn,tOn+.22,uT),fl=step(tOn,uT)*exp(-max(uT-tOn,0.)*4.2);',
    '  float gh=.13+.09*smoothstep(0.,.8,uT);',
    '  float base=kind>1.5?1.25:(kind>.5?1.:.8+.3*h(s+7.));',
    '  a=mix(gh,base,lit)+fl*.85;a*=.86+.14*sin(uT*(1.1+h(s+3.))*2.+s*37.);',
    '  sz=(kind>1.5?3.3:(kind>.5?2.4:2.+1.2*h(s+1.)))*(1.+fl*.4);',
    '  if(kind>.5&&kind<1.5)col=mix(vec3(.55,.8,1.),vec3(1.,.97,.9),.35*h(s+4.));',
    '  col=mix(col,vec3(1.,.97,.9),fl*.7);',
    '  float g=clamp((uT-aB.x)/'+GDUR.toFixed(2)+',0.,1.);g=g*g*g*(g*(g*6.-15.)+10.);',
    '  if(g>0.){bool rib=aB.z<0.&&uRing>.5;vec2 Q;float R=uOrb.z;float tz=aB.z<0.?h(s+18.):aB.z;',
    '   if(rib){float j=-aB.z-1.,rx=j<.5?1.34:(j<1.5?1.52:1.2),ry=j<.5?.3:(j<1.5?.44:.19),tl=j<.5?-.42:(j<1.5?.55:.06),sp=j<.5?.16:(j<1.5?-.12:.21);',
    '    float ph=aB.y+uT*sp;vec2 l=vec2(rx*cos(ph),ry*sin(ph))*R+(vec2(h(s+11.),h(s+12.))-.5)*R*.06;',
    '    Q=uOrb.xy+vec2(cos(tl)*l.x-sin(tl)*l.y,sin(tl)*l.x+cos(tl)*l.y);float fr=sin(ph);',
    '    float m=smoothstep(R*1.06,R*1.16,length(Q-uOrb.xy));m=mix(1.,m,uMask*smoothstep(.85,1.,g));',
    '    a=mix(a,(.5+.4*fr)*(.7+.3*sin(uT*1.7+s*19.))*m,g);sz=mix(sz,(1.9+1.3*h(s+5.))*(1.+.3*fr),g);}',
    '   else{Q=uOrb.xy+R*.9*sqrt(tz)*vec2(cos(aB.y),sin(aB.y));a*=1.-smoothstep(.62,1.,g);sz=mix(sz,1.5,g);}',
    '   vec2 Mc=P+vec2((h(s+3.)-.5)*110.,-(110.+170.*h(s+4.)));',
    '   vec2 B=mix(mix(P,Mc,g),mix(Mc,Q,g),g);float sw=sin(g*3.14159)*(.6+.7*h(s+5.))*(h(s+6.)<.5?-1.:1.);',
    '   vec2 rl=B-uOrb.xy;float cs=cos(sw),sn=sin(sw);P=uOrb.xy+vec2(cs*rl.x-sn*rl.y,sn*rl.x+cs*rl.y);',
    '   w=mix(w,uFoc,g);col=mix(col,vec3(1.,.9,.72),g*.4);}',
    ' }else if(kind<3.5){',                                                 // DUST in depth (bokeh near the lens)
    '  if(aB.x>.5){P=vec2(fract(aA.x+sin(uT*.07+s)*.03)*uCv.x,mod(aA.y*uFr.w*1.2-uT*(8.+10.*h(s+3.)),uFr.w*1.2)-uFr.w*.1);w=uFoc;gw=2.;',
    '   a=(.035+.04*h(s+1.))*smoothstep(0.,.4,uT)*(1.-.65*smoothstep(2.95,4.,uT))*(1.-uFilm);sz=14.+18.*h(s+2.);col=h(s+4.)<.3?vec3(.55,.75,1.):vec3(1.,.66,.36);}else{',
    '  vec3 p=aA.xyz+vec3(sin(uT*.05+s*9.)*.08,mod(aB.y*1.4+uT*.018,1.4)-.2,cos(uT*.04+s*7.)*.08);',
    '  vec4 cp=uVP*vec4(p,1.);P=px(cp);w=cp.w;a=(.12+.16*h(s+1.))*smoothstep(0.,.6,uT)*(1.-.55*uFilm);sz=1.1+1.1*h(s+2.);',
    '  col=h(s+3.)<.35?vec3(.5,.75,1.):WARM(h(s+4.));}',
    ' }else if(kind<4.5){',                                                 // THE STRIKES: the sky lamp falls on Banjul, then arcs town to town
    '  int i=int(aA.x);vec3 A=uTw[0],B=uTw[1];float tE=uTs[1];',
    '  for(int k=1;k<7;k++){if(k==i){A=uTw[k-1];B=uTw[k];tE=uTs[k];}}',
    '  float dur=i==1?.55:.34,u=aA.y,hd=clamp((uT-(tE-dur))/dur,0.,1.);',
    '  float L=length(B.xz-A.xz);vec3 p=mix(A,B,u);if(i>1)p.y+=4.*u*(1.-u)*(.16+.3*L);vec4 cB=uVP*vec4(B,1.);',
    '  float sg=floor(u*16.);p.xz+=(vec2(h(sg+float(i)*7.),h(sg+float(i)*7.+3.))-.5)*.035*sin(u*3.14159);',
    '  vec4 cp=uVP*vec4(p,1.);P=px(cp);w=cp.w;',
    '  if(i==1){vec2 Bs=px(cB),dv=Bs-uStar;P=mix(uStar,Bs,u*u)+vec2(-dv.y,dv.x)*.16*sin(u*3.14159);w=cB.w;}',
    '  float on=step(u,hd)*step(hd-.6,u)*step(tE-dur,uT);a=on*(.35+1.7*exp(-(hd-u)*10.))*exp(-max(uT-tE,0.)*4.5);',
    '  sz=2.4+1.6*exp(-(hd-u)*14.);col=vec3(1.,.95,.85);',
    ' }else if(kind<5.5){',                                                 // THE RINGS: each struck town sends one ring over the land
    '  int i=int(aA.x);vec3 Tp=uTw[1];float tE=uTs[1];for(int k=1;k<7;k++){if(k==i){Tp=uTw[k];tE=uTs[k];}}',
    '  float age=uT-tE,r=max(age,0.)*.34;vec4 cp=uVP*vec4(Tp+vec3(cos(aA.y)*r,0.,sin(aA.y)*r),1.);P=px(cp);w=cp.w;',
    '  a=step(0.,age)*pow(max(1.-age/.95,0.),2.)*.8;sz=1.8;col=vec3(1.,.88,.66);',
    '  if(aA.y<0.){cp=uVP*vec4(Tp,1.);P=px(cp);w=cp.w;gw=1.;a=smoothstep(0.,.25,age)*(.03+.08*exp(-age*3.))*(1.-smoothstep(2.95,3.8,uT));sz=30.+20.*exp(-age*2.);col=vec3(1.,.6,.26);}',
    ' }else if(kind<6.5){',                                                 // THE SNAKE: a twin-strand river of lamps along the path
    '  float sp=fract(aA.x+uSn.y*.045);float hd=uSn.x;bool bk=h(s+9.)<.2;',
    '  vec2 p=path(sp),tg=normalize(path(sp+.004)-path(sp-.004)+vec2(1e-4,0.)),nm=vec2(-tg.y,tg.x);',
    '  float pr=step(-.5,uSn.w),ph=sp*95.-uT*2.4+aA.y*3.14159,fr=sin(ph),hb=exp(-max(hd-sp,0.)*45.)*max(uSn.w,0.);',
    '  float rm=1.-.55*smoothstep(uSeam+40.,uSeam+140.,p.y);',
    '  P=p+nm*(cos(ph)*(pr>.5?7.+7.*hb:3.2)+aA.z*(pr>.5?4.5:1.6))*rm;',
    '  a=step(sp,hd)*smoothstep(0.,.012,sp)*uSn.z*(pr>.5?(.72+.3*fr)*(1.+2.6*hb)*(bk?.22:1.):(.42+.2*fr)*smoothstep(0.,.06,hd-sp)*(bk?0.:1.));',
    '  sz=(pr>.5?2.1+1.6*h(s+2.):1.6+1.1*h(s+2.))*(1.+.35*fr)*(1.+.9*hb)*(bk?3.4:1.);w=uFoc-fr*.3;col=mix(WARM(h(s+3.)),vec3(1.,.96,.88),pr>.5?.18+.5*hb:.1);',
    ' }else if(kind<7.5){',                                                 // THE FIRST LIGHT: one lamp in the sky
    '  float t=uT-.2,hd=clamp((uT-(uTs[1]-.55))/.55,0.,1.);vec4 cB=uVP*vec4(uTw[1],1.);vec2 Bs=px(cB),dv=Bs-uStar;w=uFoc;',
    '  if(aA.x<.5){P=uStar;a=(1.-smoothstep(uTs[1]-.6,uTs[1]-.5,uT))*(1.3+.25*sin(uT*9.));sz=6.5+1.5*sin(uT*5.);col=vec3(1.,.95,.86);}',
    '  else{P=mix(uStar,Bs,hd*hd)+vec2(-dv.y,dv.x)*.16*sin(hd*3.14159);a=(.5+.1*sin(uT*7.))*(1.-smoothstep(uTs[1],uTs[1]+.5,uT));sz=13.+7.*hd;col=vec3(1.,.8,.55);gw=1.;}',
    ' }else{w=uFoc;float sub=aA.z;',                                       // 1212h FILM LAMPS: lights IN the rendered land, on the film's clock
    '  if(sub<.5){vec2 P0=vec2(aA.x*uFr.z,uFr.w*(.5+.47*aA.y));float t0=uG.x+aB.x*.45,g=clamp((uT-t0)/uG.y,0.,1.);g=g*g*g*(g*(g*6.-15.)+10.);',
    '   a=smoothstep(uG.x-.45,uG.x+.15,uT)*(.55+.45*sin(uT*3.+s*17.));sz=1.5+1.5*h(s+1.);P=P0;',   // the lit land glints, then every lamp rises into the orb
    '   if(g>0.){bool rib=aB.z<0.;vec2 Q;float R=uOrb.z;',
    '    if(rib){float j=-aB.z-1.,rx=j<.5?1.34:(j<1.5?1.52:1.2),ry=j<.5?.3:(j<1.5?.44:.19),tl=j<.5?-.42:(j<1.5?.55:.06),sp=j<.5?.16:(j<1.5?-.12:.21);',
    '     float ph=aB.y+uT*sp;vec2 l=vec2(rx*cos(ph),ry*sin(ph))*R+(vec2(h(s+11.),h(s+12.))-.5)*R*.06;',
    '     Q=uOrb.xy+vec2(cos(tl)*l.x-sin(tl)*l.y,sin(tl)*l.x+cos(tl)*l.y);float fr=sin(ph);',
    '     float m=smoothstep(R*1.06,R*1.16,length(Q-uOrb.xy));m=mix(1.,m,uMask*smoothstep(.85,1.,g));',
    '     a=mix(a,(.5+.4*fr)*(.7+.3*sin(uT*1.7+s*19.))*m,g);sz=mix(sz,(1.8+1.2*h(s+5.))*(1.+.3*fr),g);}',
    '    else{Q=uOrb.xy+R*.9*sqrt(aB.z)*vec2(cos(aB.y),sin(aB.y));a*=1.-smoothstep(.62,1.,g);sz=mix(sz,1.4,g);}',
    '    vec2 Mc=P0+vec2((h(s+3.)-.5)*110.,-(90.+150.*h(s+4.)));vec2 B=mix(mix(P0,Mc,g),mix(Mc,Q,g),g);',
    '    float sw=sin(g*3.14159)*(.6+.7*h(s+5.))*(h(s+6.)<.5?-1.:1.);vec2 rl=B-uOrb.xy;float cs=cos(sw),sn=sin(sw);',
    '    P=uOrb.xy+vec2(cs*rl.x-sn*rl.y,sn*rl.x+cs*rl.y);col=mix(col,vec3(1.,.9,.72),g*.4);}',
    '  }else if(sub<1.5){int i=int(aB.x);vec4 Bq=uB[0];for(int k=1;k<4;k++){if(k==i)Bq=uB[k];}float age=Bq.z;',   // THE STRIKE: white-hot sparks + a ground ring
    '   if(age>=0.&&age<2.2){if(aB.z>=0.){vec2 dv=vec2(cos(aB.y),sin(aB.y)*.5-.42);float v=(70.+170.*aB.z)*Bq.w;',
    '    P=Bq.xy+dv*v*(1.-exp(-age*3.4))/3.4+vec2(0.,70.*Bq.w*age*age);a=exp(-age*2.4)*(1.1+.6*h(s+2.));',
    '    sz=(1.5+1.5*h(s+3.))*(1.+1.2*exp(-age*7.))*(.6+.4*Bq.w);col=mix(vec3(1.,.97,.9),WARM(h(s+4.)),smoothstep(0.,.45,age));}',
    '   else{float r=age*170.*Bq.w;P=Bq.xy+vec2(cos(aB.y),sin(aB.y)*.32)*r;a=pow(max(1.-age/1.05,0.),2.)*.85;sz=1.7;col=vec3(1.,.88,.66);}}',
    '  }else if(sub<2.5){P=uBd.xy;a=uBd.z*(1.2+.25*sin(uT*9.));sz=uBd.w*(1.+.12*sin(uT*5.));col=vec3(1.,.96,.88);}',   // THE BEAD: white-hot on the orb, then it falls
    '  else{P=uBd.xy;a=uBd.z*.5;sz=uBd.w*2.8;col=vec3(1.,.78,.5);gw=1.;}',
    ' }',
    ' float coc=abs(1./w-1./uFoc)*uFoc*2.2;vSh=1./(1.+coc*5.);',
    ' gl_PointSize=sz*uDpr*(uFoc/w)*(1.+coc*2.6)*2.6;',
    ' vA=a/(1.+coc*coc*6.);vC=col;if(gw>.5){vSh=-gw;vA=a;gl_PointSize=min(sz*uDpr*2.6*(uFoc/w),500.);}',
    ' gl_Position=vec4(P.x/uCv.x*2.-1.,1.-P.y/uCv.y*2.,0.,1.);',
    ' if(vA<.004)gl_Position=vec4(2.,2.,2.,1.);',
    '}'].join('\n');
  var FS = [
    'precision mediump float;varying vec3 vC;varying float vA,vSh;',
    'void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;',
    ' float core=1.-smoothstep(.1*vSh,.2+.18*vSh,r);float halo=exp(-r*r*7.)*.55;',
    ' vec3 c=mix(vC,vec3(1.,.98,.94),core*.85)*(core+halo);if(vSh<-1.5)c=vC*smoothstep(1.,.86,r)*(.6+.4*smoothstep(.55,.95,r));else if(vSh<0.)c=vC*exp(-r*r*4.2)*(1.-r*r);',
    ' gl_FragColor=vec4(c*vA,0.);}'].join('\n');

  /* THE LIGHT PASS (the film's first 5.5 s only): the light the lamps throw on the night - the first light in the sky as it falls, each
     struck town's flash and then its warm city glow, the whole country's glow - one quad over the hero frame, 8 soft lights, no texture */
  var LVS = 'attribute vec2 aQ;uniform vec2 uCv;uniform float uFH;varying vec2 vP;void main(){vP=vec2(aQ.x*uCv.x,aQ.y*uFH);gl_Position=vec4(aQ.x*2.-1.,1.-aQ.y*uFH/uCv.y*2.,0.,1.);}';
  var LFS = ['precision mediump float;varying vec2 vP;uniform vec4 uL[8];uniform vec3 uLC[8];',
    'float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
    'void main(){vec3 c=vec3(0.);for(int i=0;i<8;i++){vec4 L=uL[i];float d=length(vP-L.xy)/L.z;c+=uLC[i]*L.w/pow(1.+d*d,2.2);}',
    ' c+=(hh(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(max(c,0.),0.);}'].join('\n');

  function mat4Mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function persp(fovy, asp, n, f) { var t = 1 / M.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function look(e, c) {                                                     // a view matrix (column-major): rows s, u, -f
    var fx = c[0] - e[0], fy = c[1] - e[1], fz = c[2] - e[2], fl = M.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    var sx = -fz, sz = fx, sl = M.hypot(sx, sz); sx /= sl; sz /= sl;       // s = f x up (up = y)
    var ux = -sz * fy, uy = sz * fx - sx * fz, uz = sx * fy;                 // u = s x f
    var o = new Float32Array(16);
    o[0] = sx; o[4] = 0; o[8] = sz; o[12] = -(sx * e[0] + sz * e[2]);
    o[1] = ux; o[5] = uy; o[9] = uz; o[13] = -(ux * e[0] + uy * e[1] + uz * e[2]);
    o[2] = -fx; o[6] = -fy; o[10] = -fz; o[14] = fx * e[0] + fy * e[1] + fz * e[2];
    o[15] = 1; return o;
  }
  function inside(x, z, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  function mount(cv, o) {
    if (!MAP || !cv) return null;
    o = o || {};
    var gl = null;
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' }); } catch (e) { /* */ }
    if (!gl) return null;
    var touch = !!(W.matchMedia && W.matchMedia('(hover: none), (pointer: coarse)').matches);

    /* ---- the lamps (built once) ---- */
    var A = [], B = [], towns = TOWNS.map(function (n) { return MAP.t[n]; });
    var tw3 = [[towns[0][0] - 0.05, 1.55, towns[0][1] + 0.02]].concat(towns.map(function (t) { return [t[0], 0.012, t[1]]; }));
    function tOn(x, z) { var b = 99; for (var i = 0; i < 6; i++) { var dd = M.hypot(x - towns[i][0], z - towns[i][1]); b = M.min(b, TS[i + 1] + dd / V); } return b; }
    function land(x, z, kind, t, seed) {
      var dep = GATHER + 0.5 * (1 - (x + 1.47) / 2.93) + 0.38 * h1(seed + 9), rib = h1(seed + 13) < 0.27;
      A.push(x, z, t, kind);
      if (rib) { var j = M.floor(h1(seed + 14) * 3); B.push(dep, h1(seed + 15) * 6.2832, -(j + 1), seed); }
      else B.push(dep, h1(seed + 16) * 6.2832, h1(seed + 17), seed);
    }
    var poly = MAP.c, step = touch ? 0.034 : 0.026, n = 0, seed = 1;
    for (var z = -0.39; z < 0.39; z += step * 0.866) {
      n++;
      for (var x = -1.48 + (n % 2) * step / 2; x < 1.47; x += step) {
        var jx = x + (h1(seed) - 0.5) * step * 0.18, jz = z + (h1(seed + 1) - 0.5) * step * 0.18;
        if (inside(jx, jz, poly)) land(jx, jz, 0, tOn(jx, jz), seed);
        seed += 2;
      }
    }
    for (var i = 0; i < poly.length; i++) {                                // the coast and the borders: a brighter line of lamps
      var a = poly[i], b = poly[(i + 1) % poly.length], L = M.hypot(b[0] - a[0], b[1] - a[1]), k = M.max(1, M.round(L / (step * 0.75)));
      for (var q = 0; q < k; q++) { var u = q / k, bx = a[0] + (b[0] - a[0]) * u, bz = a[1] + (b[1] - a[1]) * u; land(bx, bz, 0, tOn(bx, bz) + 0.05, seed += 3); A[A.length - 1] = 0; }
    }
    var riv = MAP.river, acc = 0, rl = [0];
    for (i = 1; i < riv.length; i++) { acc += M.hypot(riv[i][0] - riv[i - 1][0], riv[i][1] - riv[i - 1][1]); rl.push(acc); }
    for (i = 1; i < riv.length; i++) {                                     // the river: a cool blue fuse from the coast inland
      var ra = riv[i - 1], rb = riv[i], RL = rl[i] - rl[i - 1], kk = M.max(1, M.round(RL / (step * 0.45)));
      for (q = 0; q < kk; q++) {
        u = q / kk; var rx = ra[0] + (rb[0] - ra[0]) * u, rz = ra[1] + (rb[1] - ra[1]) * u, dist = rl[i - 1] + RL * u;
        land(rx, rz, 1, TS[1] + 0.1 + dist / acc * (TS[6] + 0.25 - TS[1]), seed += 3);
      }
    }
    towns.forEach(function (t, ti) {                                       // each town: a tight cluster of bright lamps
      for (var c = 0; c < (touch ? 26 : 40); c++) {
        var r = 0.045 * M.sqrt(h1(seed + 1)), an = h1(seed + 2) * 6.2832;
        land(t[0] + M.cos(an) * r, t[1] + M.sin(an) * r * 0.8, 2, TS[ti + 1] + r * 1.4, seed += 3);
      }
    });
    for (i = 0; i < (touch ? 260 : 380); i++) { var hi = h1(i + 650) < 0.35; A.push((h1(i + 500) - 0.5) * (hi ? 6 : 4.4), hi ? 1.2 + h1(i + 600) * 1.8 : h1(i + 600) * 1.1 - 0.05, (h1(i + 700) - 0.5) * (hi ? 5 : 3.4), 3); B.push(0, h1(i + 800), 0, i + 900); }
    for (i = 0; i < (touch ? 12 : 18); i++) { var ex = h1(i + 5000); A.push(ex < 0.5 ? ex * 0.36 : 0.64 + (ex - 0.5) * 0.72, h1(i + 5100), 0, 3); B.push(1, 0, 0, i + 5200); }   // bokeh discs near the lens (the third depth)
    for (i = 1; i <= 6; i++) for (q = 0; q < (i === 1 ? 90 : 70); q++) { A.push(i, q / (i === 1 ? 89 : 69), 0, 4); B.push(0, 0, 0, i * 100 + q); }
    for (i = 1; i <= 6; i++) for (q = 0; q < 54; q++) { A.push(i, q / 54 * 6.2832, 0, 5); B.push(0, 0, 0, i * 77 + q); }
    for (i = 1; i <= 6; i++) { A.push(i, -1, 0, 5); B.push(0, 0, 0, i * 91); }                                 // one wide ground light per strike
    var NSN = touch ? 1700 : 2000;
    for (i = 0; i < NSN; i++) { A.push(i / NSN, i % 2, (h1(i + 3000) - 0.5) * 2 * (h1(i + 3100) < 0.25 ? 2.2 : 0.6), 6); B.push(0, 0, 0, i + 4000); }
    A.push(0, 0, 0, 7); B.push(0, 0, 0, 1); A.push(1, 0, 0, 7); B.push(0, 0, 0, 2);                             // the first light + its glow
    if (o.film) {                                                                 // 1212h: the film lamps (the gather, four strikes, the bead)
      for (i = 0; i < (touch ? 900 : 1300); i++) { var rb2 = h1(i + 7000) < 0.27; A.push(h1(i + 7100), M.pow(h1(i + 7200), 0.8), 0, 8); B.push(h1(i + 7300), h1(i + 7400) * 6.2832, rb2 ? -(M.floor(h1(i + 7500) * 3) + 1) : h1(i + 7600), i + 7700); }
      for (i = 0; i < 4; i++) { for (q = 0; q < 64; q++) { A.push(0, 0, 1, 8); B.push(i, h1(i * 97 + q + 8000) * 6.2832, h1(i * 89 + q + 8100), i * 131 + q + 8200); }
        for (q = 0; q < 48; q++) { A.push(0, 0, 1, 8); B.push(i, q / 48 * 6.2832, -1, i * 71 + q + 8600); } }
      A.push(0, 0, 3, 8); B.push(0, 0, 0, 9001); A.push(0, 0, 2, 8); B.push(0, 0, 0, 9002);
    }
    var COUNT = A.length / 4;

    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn('dotfilm', gl.getShaderInfoLog(x)); return null; } return x; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('dotfilm', gl.getProgramInfoLog(pr)); return null; }
    gl.useProgram(pr);
    function buf(arr) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return b; }
    var bA = buf(A), bB = buf(B), lA = gl.getAttribLocation(pr, 'aA'), lB = gl.getAttribLocation(pr, 'aB');
    function points() { gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, bA); gl.enableVertexAttribArray(lA); gl.vertexAttribPointer(lA, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bB); gl.enableVertexAttribArray(lB); gl.vertexAttribPointer(lB, 4, gl.FLOAT, false, 0, 0); }
    var lp = null, lq = null, lQ = -1, LU = {};
    (function () { var a = sh(gl.VERTEX_SHADER, LVS), b = sh(gl.FRAGMENT_SHADER, LFS); if (!a || !b) return; var p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; lp = p; lq = buf([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]); lQ = gl.getAttribLocation(p, 'aQ');
      ['uCv', 'uFH', 'uL', 'uLC'].forEach(function (k) { LU[k] = gl.getUniformLocation(p, k); }); })();
    gl.useProgram(pr);
    var U = {}; ['uVP', 'uT', 'uDpr', 'uMask', 'uFoc', 'uRing', 'uSeam', 'uCv', 'uStar', 'uFr', 'uOrb', 'uSn', 'uTw', 'uTs', 'uPts', 'uFilm', 'uB', 'uBd', 'uG'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform3fv(U.uTw, new Float32Array([].concat.apply([], tw3)));
    gl.uniform1fv(U.uTs, new Float32Array(TS));
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);

    /* ---- the clock, the camera, the path ---- */
    var t0 = o.t0 || performance.now(), off = o.rest ? 9 : 0, geo = null, orb = [0, 0, 100], dpr = 1, cw = 1, ch = 1;
    var idleLen = 0.14, snT = -1, pathLen = 1, gauges = [], gs = [], fed = 0, mask = o.rest ? 1 : 0;
    var FILM = !!o.film, TAIL = o.tail || 4.6, stNow = null, FB_ = new Float32Array([0, 0, -1, 1, 0, 0, -1, 1, 0, 0, -1, 1, 0, 0, -1, 1]), FBD = [0, 0, 0, 7], FG = [99, 1.15];
    function T(now) { if (FILM && stNow != null) return stNow; return (((now || performance.now()) - t0) / 1000) + off; }
    var FOC = 5;
    function cam(t) {                                                       // the country seen from high in the west: the coast low left, Basse high right;
      var k = clamp(t / 3.4, 0, 1), e = k * k * (3 - 2 * k), wide = isWide();  // THE ESTABLISHING SHOT: from high above, the country level,
      var q = clamp(t / 2.3, 0, 1), m = q * q * q * (q * (q * 6 - 15) + 10);       // the camera comes down and turns to the diagonal, then drifts
      var yaw = (wide ? 104 - 14 * m : 112 - 42 * m + 2 * e) * M.PI / 180, pit = (wide ? 74 - 24 * m : 82 - 24 * m + 2 * e) * M.PI / 180, dist = wide ? 5.2 - 1.5 * m - 0.2 * e : 8.6 - 3.4 * m - 0.3 * e;
      var fx = M.sin(yaw), fz = -M.cos(yaw), tgt = wide ? [-0.05, 0, 0.02] : [0.02, 0, -0.02];
      var eye = [tgt[0] - fx * dist * M.cos(pit), dist * M.sin(pit), tgt[2] - fz * dist * M.cos(pit)];
      FOC = dist; var asp = geo ? geo.heroW / geo.frameH : 0.5;
      return mat4Mul(persp((wide ? 30 : 37) * M.PI / 180, asp, 0.1, 40), look(eye, tgt));
    }
    function isWide() { return !!(geo && geo.heroW > geo.frameH * 0.9); }
    function cat(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return [0, 1].map(function (c) { return 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3); }); }
    function resample(pts) {
      var dense = [];
      for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[M.max(0, i - 1)], p3 = pts[M.min(pts.length - 1, i + 2)]; for (var s = 0; s < 24; s++) dense.push(cat(p0, pts[i], pts[i + 1], p3, s / 24)); }
      dense.push(pts[pts.length - 1]);
      var cl = [0]; for (i = 1; i < dense.length; i++) cl.push(cl[i - 1] + M.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
      var L = cl[cl.length - 1], out = [], j = 0;
      for (i = 0; i < 64; i++) { var want = L * i / 63; while (j < cl.length - 2 && cl[j + 1] < want) j++; var u = (want - cl[j]) / ((cl[j + 1] - cl[j]) || 1); out.push(dense[j][0] + (dense[j + 1][0] - dense[j][0]) * u, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * u); }
      return { flat: out, len: L };
    }
    function layout(g) {
      geo = g; orb = g.orb.slice();
      cw = cv.clientWidth || g.heroW; ch = g.height;
      var cap = touch ? 2 : 1.5; dpr = M.min(W.devicePixelRatio || 1, cap);
      if (cw * ch * dpr * dpr > 2.3e6) dpr = M.sqrt(2.3e6 / (cw * ch));
      cv.width = M.round(cw * dpr); cv.height = M.round(ch * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.useProgram(pr); var r = resample(g.pts); pathLen = r.len; idleLen = g.idle ? clamp(g.idle / r.len, 0.04, 0.4) : 0.14; gl.uniform2fv(U.uPts, new Float32Array(r.flat));
      gauges = g.gauges || []; gs = gauges.map(function (q) {                 // where on the path (0..1) the head passes each card's gauge
        var best = 1, bd = 1e9; for (var i = 0; i < 64; i++) { var dy = M.abs(r.flat[i * 2 + 1] - q.y); if (dy < bd) { bd = dy; best = i / 63; } } return best;
      });
    }
    function head(t) {                                                       // the visible length of the snake (0..1 of the path)
      var idle = idleLen + 0.012 * M.sin(t * 1.3);                             // before the swipe: a short tail from the orb toward SCROLL
      if (snT < 0) return t > TAIL ? idle * clamp((t - TAIL) / 0.8, 0, 1) : 0;
      var k = clamp((t - snT) / 2.3, 0, 1); k = 1 - M.pow(1 - k, 2.2);
      return idle + (1 - idle) * k;
    }
    function scr(m, x, y, z) { var c = [0, 0, 0, 0]; for (var r = 0; r < 4; r++) c[r] = m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]; return [(c[0] / c[3] * 0.5 + 0.5) * geo.heroW, (0.5 - c[1] / c[3] * 0.5) * geo.frameH]; }
    var LL = new Float32Array(32), LC = new Float32Array(24);
    function lights(t, m) {
      var sm = function (a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
      var gone = 1 - sm(GATHER, GATHER + 0.85, t), wide = isWide(), st = [geo.heroW * (wide ? 0.5 : 0.7), geo.frameH * 0.1];
      var bj = scr(m, towns[0][0], 0, towns[0][1]), hd = clamp((t - (TS[1] - 0.55)) / 0.55, 0, 1), dv = [bj[0] - st[0], bj[1] - st[1]], hk = hd * hd, bw = 0.16 * M.sin(hd * M.PI);
      var sx = st[0] + dv[0] * hk - dv[1] * bw, sy = st[1] + dv[1] * hk + dv[0] * bw;
      LL.set([sx, sy, 46, 0.22 * (1 - sm(TS[1], TS[1] + 0.5, t))], 0); LC.set([1, 0.78, 0.5], 0);
      for (var i = 0; i < 6; i++) {
        var p = scr(m, towns[i][0], 0, towns[i][1]), age = t - TS[i + 1];
        var I = age < 0 ? 0 : (0.42 * M.exp(-age * 3.2) + 0.07 * sm(0, 0.4, age)) * gone;
        LL.set([p[0], p[1], 30 + 34 * M.exp(-M.max(age, 0) * 2), I], (i + 1) * 4); LC.set([1, 0.55, 0.22], (i + 1) * 3);
      }
      var cc = scr(m, 0, 0, 0); LL.set([cc[0], cc[1], geo.frameH * 0.3, 0.05 * sm(0.8, 2.4, t) * gone], 28); LC.set([1, 0.6, 0.3], 21);
      gl.useProgram(lp); gl.bindBuffer(gl.ARRAY_BUFFER, lq); gl.enableVertexAttribArray(lQ); gl.vertexAttribPointer(lQ, 2, gl.FLOAT, false, 0, 0);
      if (lB !== lQ) gl.disableVertexAttribArray(lB); if (lA !== lQ) gl.disableVertexAttribArray(lA);
      gl.uniform2f(LU.uCv, cw, ch); gl.uniform1f(LU.uFH, geo.frameH); gl.uniform4fv(LU.uL, LL); gl.uniform3fv(LU.uLC, LC);
      gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(lQ);
    }
    function draw(now, st) {
      if (!geo) return;
      if (st != null) stNow = st;
      var t = T(now), hd = head(t), pour = snT < 0 ? 0 : clamp(1 - (t - snT - 2.3) / 1.2, 0, 1);
      if (!o.rest && t > (FILM ? FG[0] : GATHER) + GDUR + 0.9) mask = 1;
      gl.clear(gl.COLOR_BUFFER_BIT);
      var VP = cam(t);
      if (lp && !FILM && t < GATHER + 1.1) lights(t, VP);
      points();
      gl.uniformMatrix4fv(U.uVP, false, VP);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uMask, mask); gl.uniform1f(U.uFoc, FOC); gl.uniform1f(U.uSeam, geo.heroH); gl.uniform1f(U.uRing, isWide() ? 1 : 0);
      gl.uniform2f(U.uStar, geo.heroW * (isWide() ? 0.5 : 0.7), geo.frameH * 0.1);
      gl.uniform2f(U.uCv, cw, ch); gl.uniform4f(U.uFr, 0, 0, geo.heroW, geo.frameH);
      gl.uniform4f(U.uOrb, orb[0], orb[1], orb[2], 0);
      gl.uniform4f(U.uSn, hd, M.max(0, t - TAIL), clamp((t - TAIL + 0.1) / 0.6, 0, 1), snT < 0 ? -1 : M.max(0.35, pour));
      gl.uniform1f(U.uFilm, FILM ? 1 : 0); gl.uniform4fv(U.uB, FB_); gl.uniform4f(U.uBd, FBD[0], FBD[1], FBD[2], FBD[3]); gl.uniform2f(U.uG, FG[0], FG[1]);
      gl.drawArrays(gl.POINTS, 0, COUNT);
      for (var i = fed; i < gs.length; i++) { if (snT >= 0 && hd >= gs[i]) { if (gauges[i].el) gauges[i].el.classList.add('bx-on'); fed = i + 1; } else break; }
    }
    function project(t) {                                                    // the struck towns on screen (css px) for their names
      var m = cam(t), out = [];
      for (var i = 0; i < 6; i++) {
        var p = [towns[i][0], 0, towns[i][1], 1], c = [0, 0, 0, 0];
        for (var r = 0; r < 4; r++) c[r] = m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * p[3];
        out.push({ n: TOWNS[i], x: (c[0] / c[3] * 0.5 + 0.5) * geo.heroW, y: (0.5 - c[1] / c[3] * 0.5) * geo.frameH, t: TS[i + 1] });
      }
      return out;
    }
    return {
      layout: layout, draw: draw, T: T,
      orb: function (cx, cy, R) { orb[0] = cx; orb[1] = cy; orb[2] = R; },
      snake: function () { if (snT < 0) { snT = M.max(T(), TAIL - 0.2); W.__dfSnake = snT; } },
      film: function (f) { if (f.b) for (var k = 0; k < 4; k++) { var b = f.b[k]; if (b) { FB_[k * 4] = b[0]; FB_[k * 4 + 1] = b[1]; FB_[k * 4 + 2] = b[2]; FB_[k * 4 + 3] = b[3]; } else FB_[k * 4 + 2] = -1; }
        if (f.bd) FBD = f.bd; if (f.g) FG = f.g; },
      towns: function () { return geo ? project(T()) : []; },
      state: function () { return { t: T(), head: head(T()), snake: snT, fed: fed, count: COUNT, dpr: dpr, w: cv.width, h: cv.height }; }
    };
  }
  W.QDotFilm = { mount: mount, GATHER: GATHER, GDUR: GDUR, TS: TS };
  if (W.__qdfQ) { W.__qdfQ.forEach(function (f) { f(); }); W.__qdfQ = null; }
})(window);

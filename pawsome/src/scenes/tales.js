// Walnut reads five true stories out of a pop-up book. Pull the cord, and you hold the torch.
import { $, $$, Spring, Stage, calm, clamp, damp, el, lerp, pointer, rand, smooth, tick, touch } from '../lib/core.js';
import { NOISE, geometry, image, place, program, target, texture } from '../lib/gl.js';
import { Dog } from '../lib/dog.js';
import { gallop } from '../lib/gallop.js';
import { rnd } from '../lib/paper.js';
import { bus, buzz, sound, store, treat } from '../lib/play.js';
import { seasons, tales as T } from '../data/tales.js';

const { sin, cos, abs, max, min, PI } = Math, H = 1.06, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/* every piece of paper is hinged at its foot and lit by the same lamp, or by your torch */
const VS = `layout(location=0) in vec2 a; uniform vec4 u_box,u_pop,u_rot,u_cast; uniform vec3 u_win; uniform vec2 u_r,u_off; uniform float u_sway; out vec2 v;
void main(){ v=a; vec2 q=mix(u_box.xy,u_box.zw,a); float c=cos(u_rot.x),s=sin(u_rot.x); vec2 d=q-u_rot.yz; q=u_rot.yz+vec2(c*d.x-s*d.y,s*d.x+c*d.y)*u_rot.w+u_off;
  float h=max(0.,u_pop.y-q.y); q.x+=h*h*u_sway; float z=h*sin(u_pop.x); q.y+=h*(1.-cos(u_pop.x)); z+=q.x*sin(u_pop.z); q.x*=cos(u_pop.z); q=u_cast.xy+(q-u_cast.xy)*(1.+u_cast.z)+vec2(.5,1.)*u_cast.w;
  float w=1.-z*.6; vec2 C=vec2(.5,.62),A=(u_win.xy+C*u_win.z)/u_r*2.-1.,B=(q-C)*u_win.z/u_r*2.,g=A*w+B; gl_Position=vec4(g.x,-g.y,0.,w); }`;
const COMMON = `uniform vec3 u_win; uniform vec2 u_cv; uniform vec4 u_T; uniform float u_a,u_free;
vec2 at(){ return (vec2(gl_FragCoord.x,u_cv.x*u_cv.y-gl_FragCoord.y)/u_cv.y-u_win.xy)/u_win.z; }
float rr(vec2 p){ vec2 b=vec2(.5,.53),q=abs(p-b)-b+.16; return min(max(q.x,q.y),0.)+length(max(q,0.))-.16; }
float mask(vec2 p){ return 1.-smoothstep(-.7,.5,rr(p)*u_win.z); }
float hold(vec2 p){ float m=mask(p); return mix(m,max(m,1.-smoothstep(1.036,1.042,p.y)),u_free); }
vec3 lit(vec3 c,vec2 p,float z){ float d=length(p-u_T.xy),hot=exp(-d*d*20.),halo=exp(-d*d*4.6); vec3 n=vec3(.13,.19,.27)*(.55+1.25*z*z)+vec3(1.12,1.,.76)*(hot*.55+halo*.72); float l=1.16-.17*length(p-vec2(.2,.05)); return c*mix(vec3(l),n,u_T.z); }`;
const PAPER = `in vec2 v; out vec4 o; uniform sampler2D u_tex,u_pap; uniform vec4 u_uv; uniform float u_z,u_photo,u_lod,u_shade,u_gone; uniform vec3 u_tint; uniform vec2 u_e; ${COMMON} ${NOISE}
void main(){ vec2 p=at(),t=v*u_uv.xy+u_uv.zw; float m=hold(p)*u_a; if(m<=0.) discard; vec4 c=texture(u_tex,t,u_lod); if(u_gone>0.){ float k=smoothstep(u_gone*1.1-.06,u_gone*1.1,vn(p*46.)*.55+vn(p*13.+7.)*.45); c*=k; } if(c.a<.004) discard;
  float g=texture(u_pap,p*1.7+u_z*3.1).r-.5; c.rgb*=u_tint*(1.+g*mix(.20,.08,u_photo)); float hi=clamp(c.a-texture(u_tex,t-u_e,u_lod).a,0.,1.),lo=clamp(c.a-texture(u_tex,t+u_e,u_lod).a,0.,1.); c.rgb+=(hi*.26-lo*.16)*c.a*(1.-u_photo);
  o=vec4(lit(c.rgb,p,u_z)*(1.-u_shade),c.a)*m; }`;
const SHADE = `in vec2 v; out vec4 o; uniform sampler2D u_tex; uniform vec4 u_uv; uniform float u_lod,u_gone; uniform vec2 u_e; ${COMMON}
void main(){ vec2 p=at(),t=v*u_uv.xy+u_uv.zw; float m=hold(p); if(m<=0.) discard; float s=0.; for(int i=0;i<5;i++){ float a=float(i)*2.4; s+=textureLod(u_tex,t+vec2(cos(a),sin(a))*u_e*sqrt(float(i)),u_lod).a; } o=vec4(vec3(.01,.05,.10),1.)*s*.2*u_a*(1.-u_gone)*m; }`;
const SKY = `in vec2 v; out vec4 o; uniform vec3 u_c[7]; uniform float u_kind,u_t,u_back,u_dim,u_spin; uniform vec2 u_sun; uniform vec4 u_beam; uniform vec3 u_star; uniform sampler2D u_pap,u_map; ${COMMON} ${NOISE}
vec3 cut(vec3 c,vec3 s,float d,float e){ c*=1.-.40*exp(-max(d,0.)*30.); c=mix(s,c,smoothstep(-e,e,d)); return c+.07*(1.-smoothstep(0.,.0035,abs(d+.003))); }
void main(){ vec2 p=vec2(v.x,v.y*1.06),w=at(); float md=rr(p),fe=fwidth(md),m=(1.-smoothstep(-fe,fe*.4,md))*u_a; if(m<=0.) discard; float g=texture(u_pap,p*1.4).r-.5,e=.0016; vec3 c;
  if(u_back>.5){ c=vec3(.93,.90,.82)*(1.+g*.4)*(.72+.28*v.x); o=vec4(lit(c,w,.6),1.)*m; return; }
  if(u_kind>1.5&&u_kind<2.5){ c=u_c[6]; for(int i=5;i>=0;i--){ float f=float(i),y=.075+f*.092+.040*sin(p.x*3.1+f*1.15+u_t*.24)+.021*sin(p.x*8.3-u_t*.37+f*2.3); c=cut(c,u_c[i]*(1.+.22*f*.2*sin(p.x*5.+u_t*.5+f)),p.y-y,e); }
    vec2 q=p*vec2(17.,17.),k=floor(q); float r=hash(k+3.),d=length(fract(q)-.5-(vec2(hash(k+7.),hash(k+11.))-.5)*.6); c+=vec3(.9,1.,.92)*(1.-smoothstep(.03+.05*r,.05+.06*r,d))*step(.66,r)*step(p.y,.16+.1*r)*(.6+.4*sin(u_t*2.+r*40.)); }
  else { vec2 q=p-u_sun; float D=length(q),a=atan(q.y,q.x),r0=u_kind>2.5&&u_kind<3.5?.72:.105,st=u_kind>2.5&&u_kind<3.5?.052:u_kind>.5&&u_kind<1.5?.088:.112; vec2 q2=q-vec2(.004,.010); float D2=length(q2); c=u_c[0]; if(u_kind<2.5||u_kind>3.5) c=mix(c,vec3(1.,.99,.94),1.-smoothstep(.066,.068,D));
    if(u_kind>.5&&u_kind<1.5){ c=mix(c,vec3(.985,.96,.86),1.-smoothstep(.088,.090,D)); for(int i=0;i<4;i++){ float f=float(i); vec2 h=vec2(sin(f*2.3+.6),cos(f*3.1))*.050; c*=1.-.09*(1.-smoothstep(.012+.004*f,.0135+.004*f,length(q-h))); } }
    for(int i=1;i<7;i++){ float f=float(i),R=r0+st*f*(u_kind>2.5&&u_kind<3.5?.5+.12*f:1.)+(.012+.0045*f)*sin(a*(u_kind>2.5&&u_kind<3.5?14.:3.)+f*1.9+u_t*.10)+(.008+.003*f)*sin(a*(u_kind>2.5&&u_kind<3.5?23.:7.)-f*2.4-u_t*.08); c=cut(c,u_c[i],R-D2-.0*D,e); 
      if(u_kind>2.5&&u_kind<3.5&&i>4){ vec2 s=p*(i==5?15.:21.)+f*7.,k=floor(s); float r=hash(k+f),d=length(fract(s)-.5-(vec2(hash(k+7.),hash(k+11.))-.5)*.62),z=.025+.075*r*r; float on=(1.-smoothstep(z,z+.035,d))*step(.52,r)*step(R,D); c=mix(c,vec3(1.,.95,.78)*(.72+.45*sin(u_t*(1.+r*2.)+r*60.)*.5+.3),on); } }
    if(u_kind>2.5&&u_kind<3.5){ float R=.72; if(D<R+.004){ vec3 n=vec3(q.x,-q.y,sqrt(max(0.,R*R-D*D)))/R; float cT=.80,sT=.60; vec3 k=vec3(n.x,n.y*cT+n.z*sT*.62,n.z*cT-n.y*sT); k=normalize(k); float lat=asin(clamp(k.y,-1.,1.)),lon=atan(k.x,k.z)+u_spin; vec2 uv=vec2(lon/6.28318+.5,.5-lat/3.14159);
        float L=smoothstep(.44,.56,textureLod(u_map,uv,0.).r),S=smoothstep(.30,.62,textureLod(u_map,uv+vec2(-.0040,-.0075),2.).r); float ice=smoothstep(1.20,1.22,lat+.05*vn(uv*30.)); vec3 g2=mix(vec3(.13,.45,.76),vec3(.20,.56,.84),smoothstep(.2,.9,vn(uv*vec2(20.,12.)))); g2*=1.-.34*S*(1.-L); g2=mix(g2,mix(vec3(.45,.76,.52),vec3(.86,.80,.52),smoothstep(.48,.60,vn(uv*vec2(26.,17.)+3.))),L); g2=mix(g2,vec3(.94,.97,1.),ice);
        vec2 cu=uv*vec2(13.,8.)+vec2(u_t*.02,0.); float cl=fbm(cu),cs=fbm(cu+vec2(-.05,-.10)); g2*=1.-.26*smoothstep(.57,.64,cs)*(1.-smoothstep(.57,.59,cl)); g2=mix(g2,vec3(.97,.99,1.),smoothstep(.575,.590,cl)*.96); g2*=.52+.58*smoothstep(0.,.75,n.z); g2+=vec3(.25,.45,.7)*pow(1.-n.z,5.); c=mix(g2,c,smoothstep(R-.002,R+.002,D)); }
      vec2 s=p-u_star.xy; float al=dot(s,normalize(vec2(1.,-.42))),ac=abs(dot(s,normalize(vec2(.42,1.)))); c+=vec3(1.,.96,.8)*u_star.z*smoothstep(.26,0.,al)*step(0.,al)*(1.-smoothstep(0.,.007*(1.-al*3.6),ac)); }
    if(u_kind>.5&&u_kind<1.5) for(int i=0;i<2;i++){ vec2 O=i==0?vec2(.10,.86):vec2(.93,.80),r=p-O; float n=atan(r.x,-r.y)-(i==0?u_beam.x:u_beam.y); float b=(1.-smoothstep(.070,.075,abs(n)))*.13+(1.-smoothstep(.0,.075,abs(n)))*.17; c+=vec3(1.,.98,.74)*b*step(r.y,0.)*exp(-length(r)*.7); } }
  c=mix(c,u_c[6]*.92,.60*smoothstep(.30,.03,p.y)); c*=1.+g*.17; c=lit(c,w,1.)+c*u_T.z*(u_kind>2.5&&u_kind<3.5?.26:.18); o=vec4(c*(1.-u_dim),1.)*m; }`;
const DOTS = [`layout(location=0) in float i; uniform vec3 u_win,u_k; uniform vec2 u_r,u_adv; uniform float u_t; out vec2 s; float h(float x){ return fract(sin(i*12.9898+x)*43758.5453); }
void main(){ float d=.35+.65*h(3.); vec2 p=vec2(h(1.),h(2.))*vec2(1.4,1.5)+u_adv*d+vec2(sin(u_t*(.5+h(5.))+i)*.022,0.); p=vec2(mod(p.x,1.4)-.2,mod(p.y,1.5)-.2); vec2 g=(u_win.xy+p*u_win.z)/u_r*2.-1.; gl_Position=vec4(g.x,-g.y,0.,1.); gl_PointSize=u_k.x*(.4+.6*d)*(.6+.8*h(7.)); s=vec2(i*2.4+u_t*(.6+1.6*h(9.))*(h(4.)<.5?-1.:1.),h(8.)); if(h(6.)>u_k.y) gl_Position=vec4(9.); }`,
`in vec2 s; out vec4 o; uniform vec3 u_c1,u_c2; uniform float u_kind; ${COMMON} void main(){ vec2 p=at(),q=gl_PointCoord*2.-1.; float m=mask(p)*u_a,a; if(u_kind<.5) a=1.-smoothstep(.25,1.,length(q)); else { float c=cos(s.x),n=sin(s.x); q=vec2(c*q.x-n*q.y,n*q.x+c*q.y); q.y/=max(.25,abs(sin(s.x*.7+1.)))*.62; a=1.-smoothstep(.72,.86,length(vec2(q.x,q.y*(1.+.5*q.x)))); } a*=m; if(a<.01) discard; o=vec4(lit(mix(u_c1,u_c2,s.y),p,.5),1.)*a; }`];
const GLOW = `in vec2 v; out vec4 o; uniform vec4 u_g; ${COMMON} void main(){ vec2 p=at(); float d=length(v*2.-1.); o=vec4(u_g.rgb,0.)*pow(max(0.,1.-d),2.2)*u_g.a*mask(p); }`;
const LANDS = [[-150, 'the Pacific'], [-60, 'America'], [-15, 'the Atlantic'], [45, 'Europe'], [140, 'Asia'], [181, 'the Pacific']];

/* ---------- lines drawn by hand: four takes, played in a loop ---------- */
const takes = 4, wob = [...Array(takes)].map((_, i) => rnd(40 + i));
const path = (P, shut) => { const n = P.length, q = i => (shut ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]), f = v => v.toFixed(1); let d = `M${f(P[0][0])} ${f(P[0][1])}`; for (let i = 0; i < (shut ? n : n - 1); i++) { const a = q(i - 1), b = q(i), c = q(i + 1), e = q(i + 2); d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; } return shut ? d + 'Z' : d; };
function rim(w, h, r, n) {
  const q = r * PI / 2, L = [w - 2 * r, q, h - 2 * r, q, w - 2 * r, q, h - 2 * r, q], S = L.reduce((a, b) => a + b), C = [[w - r, r, -1], [w - r, h - r, 0], [r, h - r, 1], [r, r, 2]];
  return Array.from({ length: n }, (_, i) => { let s = i / n * S, k = 0; while (s > L[k]) s -= L[k++]; if (k % 2) { const [x, y, a0] = C[(k - 1) / 2], a = (a0 + s / q) * PI / 2; return [x + cos(a) * r, y + sin(a) * r, cos(a), sin(a)]; } return k === 0 ? [r + s, 0, 0, -1] : k === 2 ? [w, r + s, 1, 0] : k === 4 ? [w - r - s, h, 0, 1] : [0, h - r - s, -1, 0]; });
}
function squiggle(svg, r, gap, amp, n) {
  const { width: w, height: h } = svg.getBoundingClientRect(); if (!w) return; const N = Math.round(n * 5.2), P = rim(w, h, r * w, N); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.takes = [0, 1].map(k => wob.map((R, j) => path(P.map(([x, y, a, b], i) => { const s = i / N * PI * 2, o = gap + amp * sin(s * (n + k * 3) + k * 1.9 + j * .5) * (.7 + .3 * sin(s * 5 + k)) + amp * .4 * sin(s * (n * 1.6 | 0) + k * 4 + j) + (R() - .5) * .7; return [x + a * o, y + b * o]; }), true)));
}

export function tales() {
  const box = $('#tales'), book = $('#book'), page = $('#page'), arts = $$('.tale', box), tabs = $$('[role=tab]', box), how = $('#t-how'), gloom = box.querySelector('.gloom'), zz = box.querySelector('.w-z'), pet = $('#w-pet');
  const W = new Dog('reader'), pack = new Dog('miso'); let cur = 0, old = null, clk = 9, want = null, L = { w: 1, h: 1, win: [0, 0, 1] }, off = false, dark = 0, G, S = {}, heard = 0, still = 0;
  const cam = [new Spring(0, 40, 11), new Spring(0, 40, 11)], tor = [new Spring(.5, 90, 17), new Spring(.5, 90, 17)], hop = new Spring(0, 170, 10), nod = new Spring(0, 200, 14), lid = new Spring(0, 60, 14), jaw = new Spring(0, 300, 20), jolt = new Spring(0, 120, 7);
  const st8 = { owney: { v: 1, d: 0 }, stubby: { v: 0, d: 0 }, balto: { v: 1, d: 0, y: 0 }, laika: { v: 0, d: 2.2 }, bobby: { v: 0, d: .35 } }; let held = null, star = { t: 9, x: .2, y: .2 }, chew = 0;

  /* ---------- cutting the paper: one piece per frame ---------- */
  const pics = {};
  function* cut(gl, i, px) {
    const out = []; for (const l of T[i].layers) {
      const p = { ...l, up: new Spring(1.5, 90, 9), k: 1 }; let src;
      if (l.img) { const im = pics[l.img], [x, y, w] = l.at, h = w * im.naturalHeight / im.naturalWidth, pad = 46, k = im.naturalWidth / w; p.box = [x - pad, y - pad, x + w + pad, y + h + pad]; src = document.createElement('canvas'); src.width = Math.round((w + pad * 2) * k); src.height = Math.round((h + pad * 2) * k); const g = src.getContext('2d'); g.scale(k, k); g.translate(pad - x, pad - y); if (l.clip) { l.clip(g); g.clip(); } g.drawImage(im, x, y, w, h); }
      else { const [a, b, c, d] = l.box, k = px / 1000 * (l.res || 1); src = document.createElement('canvas'); src.width = Math.ceil((c - a) * k); src.height = Math.ceil((d - b) * k); const g = src.getContext('2d'); g.k = k; g.scale(k, k); g.translate(-a, -b); l.draw(g); }
      p.tex = texture(gl, src, { repeat: !!l.loop }); if (l.loop) { gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      p.q = (src.naturalWidth || src.width) / (p.box[2] - p.box[0]); p.b = p.box.map(v => v / 1000); p.lap = p.b[2] - p.b[0]; p.uv = [1, 1, 0, 0]; if (l.loop) { const w = p.lap; p.uv = [1.2 / w, 1, 0, 0]; p.b = [-.1, p.b[1], 1.1, p.b[3]]; } out.push(p); yield;
    } return out;
  }
  const make = i => { if (G.sets[i]) return; const px = clamp(L.win[2] * st.k, 480, 1050); G.sets[i] = { i, job: cut(st.gl, i, px), p: null, at: performance.now() }; const have = Object.values(G.sets).filter(s => s.i !== i && s.i !== cur && s.i !== old); if (have.length > 1) { const s = have.sort((a, b) => a.at - b.at)[0]; if (s.p) { s.p.forEach(p => st.gl.deleteTexture(p.tex)); delete G.sets[s.i]; } } };
  const work = i => { const s = G.sets[i]; if (!s || s.p) return true; const r = s.job.next(); if (r.done) s.p = r.value; return r.done; };

  const st = new Stage($('#c-tale'), {
    ahead: '70% 0px', px: 1.9e6,
    load: async () => { const a = await Promise.all([...T.map(t => image(`./img/tale/${t.id}.webp`)), image('./img/tale/land.webp'), W.load(), pack.load(), document.fonts.load('80px Story')]); T.forEach((t, i) => (pics[t.id] = a[i])); return { map: a[5] }; },
    init(gl) {
      G = { sets: {}, paper: program(gl, VS, PAPER), shade: program(gl, VS, SHADE), sky: program(gl, VS, SKY), dots: program(gl, ...DOTS), glow: program(gl, VS, GLOW), quad: geometry(gl, [2], new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])), pts: geometry(gl, [1], Float32Array.from({ length: 260 }, (_, i) => i + 1)), map: texture(gl, this.data.map, { repeat: true }) };
      const n = target(gl, 512, 512, { mip: true }), f = program(gl, `layout(location=0) in vec2 a; out vec2 v; void main(){ v=a; gl_Position=vec4(a*2.-1.,0.,1.); }`, `in vec2 v; out vec4 o; ${NOISE} void main(){ vec2 q=mat2(.86,.5,-.5,.86)*v; float f=vn(q*vec2(14.,120.))*.16+vn(q*vec2(130.,17.)+4.)*.14+vn(v*250.)*.34+vn(v*120.+9.)*.16+fbm(v*7.)*.26; o=vec4(vec3(f),1.); }`);
      n.bind(); f.use(); G.quad.draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); n.mips(); gl.bindTexture(gl.TEXTURE_2D, n.tex); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.MIRRORED_REPEAT); G.pap = n.tex; W.init(gl); pack.init(gl);
      const m = document.createElement('canvas'); m.width = 220; m.height = 90; const g = m.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(20, 80); g.lineTo(150, 80); g.quadraticCurveTo(190, 78, 198, 56); g.stroke(); g.beginPath(); g.roundRect(56, 46, 92, 24, 9); g.fill(); g.beginPath(); g.moveTo(36, 80); g.lineTo(30, 36); g.lineTo(60, 48); g.stroke(); g.beginPath(); g.ellipse(27, 26, 13, 20, .1, 0, 7); g.fill(); g.beginPath(); g.arc(33, 6, 7.5, 0, 7); g.fill(); G.sled = texture(gl, m);
      make(cur); while (!work(cur)); G.sets[cur].p.forEach(p => p.up.set(0)); old = null; clk = 9;
    },
    size(w, h) { measure(); L.w = w; L.h = h; },
    draw(gl, dt, t) { frame(gl, dt, t); }, fail() { box.classList.add('flat'); },
  });
  const measure = () => { const a = st.box.getBoundingClientRect(), b = page.getBoundingClientRect(), c = box.getBoundingClientRect(); L.win = [b.left - a.left, b.top - a.top, b.width]; L.sec = [b.left - c.left, b.top - c.top]; const s = b.width * .80; L.dog = [L.win[0] + b.width * .975 - W.asp * s, L.win[1] - s * .385, s]; Object.assign(pet.style, { left: `${b.width * .975 - W.asp * s + s * .02}px`, top: `${-s * .37}px`, width: `${s * .54}px`, height: `${s * .36}px` }); zz.style.left = `${b.width * .975 - W.asp * s + s * .50}px`; zz.style.top = `${-s * .36}px`; };

  /* ---------- what each story does when you pull at it ---------- */
  const calmT = t => (calm ? 3 : t), play = {
    owney(s, dt) { s.v = damp(s.v, held ? s.v : 1, .8, dt); s.d += s.v * dt; if (held || abs(s.v - 1) > .15) how.textContent = abs(s.v) < .1 ? 'Station stop' : `${Math.round(abs(s.v) * 34)} mph${s.v < 0 ? ', backwards' : ''}`; },
    stubby(s, dt, t) { if (!held) s.d = damp(s.d, sin(calmT(t) * .33) * .42, .8, dt); },
    balto(s, dt) { s.v = damp(s.v, held ? s.v : 1, .5, dt); s.d += dt * (.10 + .55 * s.v); s.y += dt * .30; if (held || abs(s.v - 1) > .2) how.textContent = abs(s.v) < .25 ? 'It stopped' : abs(s.v) > 2.4 ? 'That is a blizzard' : s.v < 0 ? 'Wind from the east' : 'Wind from the west'; },
    laika(s, dt) { s.v = damp(s.v, held ? 0 : .055, held ? 9 : 1.1, dt); s.d += s.v * dt; const lon = ((s.d * 57.3 + 180) % 360 + 360) % 360 - 180; if (s.used) how.textContent = 'Over ' + LANDS.find(l => lon < l[0])[1]; },
    bobby(s, dt) { if (!held) s.d += dt * (calm ? 0 : .085); s.d = ((s.d % 56) + 56) % 56; const q = (s.d + .22) % 56; how.textContent = `${1858 + Math.floor(q / 4)}, ${seasons[Math.floor(q % 4)].n}`; },
  };
  const drag = { owney: (s, d) => { s.v = clamp(s.v + d * 9, -2.4, 5); }, stubby: (s, d) => { s.d = clamp(s.d + d * 1.6, -.95, .95); }, balto: (s, d) => { s.v = clamp(s.v + d * 8, -4, 4); }, laika: (s, d) => { s.d -= d * 1.5; }, bobby: (s, d) => { s.d += d * 7; } };
  const season = () => { const d = st8.bobby.d, i = Math.floor(d % 4), k = smooth(.55, 1, d % 1), a = seasons[i], b = seasons[(i + 1) % 4], m = (x, y) => mix3(hex(x), hex(y), k); return { i, k, pal: a.pal.map((p, n) => m(p, b.pal[n])), leaf: m(a.leaf, b.leaf), lawn: m(a.lawn, b.lawn), lawn2: m(a.lawn2, b.lawn2), bare: lerp(a.bare, b.bare, k), snow: lerp(a.snow, b.snow, k) }; };

  function frame(gl, dt, t) {
    if (!G) return; const tt = calmT(t), { win } = L, story = T[cur], id = story.id, cv = [L.h, st.k], [mx, my] = pointer.at ? st.at() : [0, 0], inS = near(mx, my);
    play[id](st8[id], dt, t); clk += dt; dark = damp(dark, off ? 1 : 0, 9, dt); work(cur); if (clk > 2.2) { const n = (cur + 1) % T.length; make(n); work(n); } if (want !== null && clk > 1.15) { const w = want; want = null; show(w); }
    // the torch: your hand, or the word being read, or just somebody holding it
    const mine = off && inS && t - pointer.at < (touch ? 4 : 9), wd = reading && words[wi]; let tx, ty; if (mine) { [tx, ty] = [mx, my]; } else if (wd) { const r = wd.e.getBoundingClientRect(), b = st.box.getBoundingClientRect(); tx = r.left + r.width / 2 - b.left; ty = r.top + r.height / 2 - b.top; } else { tx = win[0] + win[2] * (.5 + .27 * sin(tt * .53)); ty = win[1] + win[2] * (.52 + .20 * sin(tt * .81 + 1)); }
    tor[0].to = tx; tor[1].to = ty; const X = tor[0].step(dt), Y = tor[1].step(dt); if (dark > .004) { gloom.style.transform = `translate(${(X - win[0] + L.sec[0]).toFixed(1)}px,${(Y - win[1] + L.sec[1]).toFixed(1)}px) scale(${L.w > 700 ? 11 : 9})`; } const torch = [(X - win[0]) / win[2], (Y - win[1]) / win[2], dark, 0];
    const hot = !touch && inS && mx > win[0] - 60 && mx < win[0] + win[2] + 60; cam[0].to = hot ? clamp((mx - win[0]) / win[2] * 2 - 1, -1.2, 1.2) : sin(tt * .30) * .5; cam[1].to = hot ? clamp((my - win[1]) / win[2] * 2 - 1, -1.2, 1.2) : cos(tt * .23) * .3; cam[0].step(dt); cam[1].step(dt); jolt.step(dt);
    const base = { u_win: win, u_r: [L.w, L.h], u_cv: cv, u_T: torch, u_pap: G.pap }, none = [0, 0, 0, 0], still0 = { u_pop: [0, H, 0, 0], u_rot: [0, 0, 0, 1], u_off: [0, 0], u_cast: none, u_sway: 0 };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.c.width, st.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); walnut(gl, dt, t, tt, X, Y, inS, mx, my);
    const sea = season(), sky = (i, o = {}) => { const s = T[i], S = st8[s.id], pal = s.id === 'bobby' ? sea.pal : (s.rgb ??= s.pal.map(hex)); G.sky.use({ ...base, ...still0, u_box: [0, 0, 1, H], u_a: 1, u_free: 0, u_c: pal.flat(), u_kind: s.sky, u_t: tt, u_back: 0, u_dim: 0, u_sun: s.sun, u_spin: st8.laika.d, u_beam: [.42 + S.d, -.50 + S.d * .9, 0, 0], u_star: [star.x + star.t * .55, star.y - star.t * -.23, star.t < 1.1 ? sin(star.t / 1.1 * PI) : 0], u_map: G.map, ...o }); G.quad.draw(); };
    star.t += dt; const turn = old === null ? 1 : smooth(.36, 1.02, clk), A = old !== null && G.sets[old]?.p;
    if (old === null || clk > .34) { sky(cur, { u_dim: old === null ? 0 : .5 * (1 - smooth(.5, 1.05, clk)) }); }
    if (G.sets[cur]?.p && (old === null || clk > .5)) { G.sets[cur].p.forEach(p => { p.up.to = clk > .62 + p.z * -.30 + .30 ? 0 : 1.5; if (calm) p.up.set(p.up.to); else p.up.step(min(dt, .022)); }); pieces(gl, cur, dt, tt, base, sea, torch); }
    if (A) { const B = turn * PI; if (clk < .52) { sky(old, { u_dim: .25 * smooth(.1, .4, clk) }); A.forEach(p => p.up.set(1.53 * smooth(.02 + (1 - p.z) * .10, .32 + (1 - p.z) * .10, clk))); pieces(gl, old, dt, tt, base, sea, torch); } else sky(old, { u_pop: [0, H, -B, 0], u_dim: .4 * sin(B), u_back: B > PI / 2 ? 1 : 0, u_a: 1 - smooth(.62, .92, turn) }); if (clk > 1.05) { old = null; box.classList.remove('turning'); } }
  }

  /** the pieces of one picture, back to front, each with its shadow */
  function pieces(gl, i, dt, tt, base, sea, torch) {
    const set = G.sets[i].p, s = st8[T[i].id], id = T[i].id, ww = L.win[2], [cx, cy] = [cam[0].x, cam[1].x], day = 1 - dark;
    for (const p of set) {
      const up = p.up.x, near = 1 - p.z, off2 = [-cx * (.004 + .030 * near), -cy * (.002 + .012 * near)], rot = [0, .5, H, 1]; let a = 1, tint = [1, 1, 1], gone = 0, uv = p.uv, sway = 0; if (abs(up) > 1.5 && p.up.to > 1) continue;
      if (p.loop) { const u = (s.d * p.loop / 1000 + 9) / p.lap; uv = [p.uv[0], 1, (u % 1), 0]; } if (p.sway) sway = p.sway * (sin(tt * 1.1 + p.box[0]) * .55 + sin(tt * 2.3 + 1) * .25) + (id === 'balto' ? p.sway * s.v * .5 : 0);
      if (id === 'owney' && !p.loop) { const j = sin(s.d * 21) * .0016 + jolt.x * .02; off2[1] += p.spin ? 0 : j; off2[0] += p.id === 'dog' ? sin(s.d * 10.5) * .0012 : 0; if (p.spin) { rot[0] = s.d * 12; rot[1] = p.turn[0] / 1000; rot[2] = p.turn[1] / 1000; } if (p.id === 'lamp') { rot[0] = sin(tt * 1.9) * .10 - (s.v - 1) * .12; rot[1] = p.turn[0] / 1000; rot[2] = p.turn[1] / 1000; } if (p.id === 'dog') { rot[0] = sin(s.d * 10.5 + 1) * .003; rot[1] = .6; rot[2] = .8; } }
      if (p.id === 'dog' && id !== 'owney') { const h = hop.x; off2[1] -= abs(h) * .03; if (id === 'stubby' || id === 'bobby' || id === 'balto') { rot[0] = sin(tt * .9) * .006 + h * .03; rot[1] = (p.b[0] + p.b[2]) / 2; rot[2] = p.b[3]; } }
      if (id === 'laika' && p.turn) { const f = sin(tt * .55); rot[3] = .84; off2[0] += f * .012; off2[1] += sin(tt * .73) * .012 + .052; rot[0] = -.10 + f * .035 + cx * .03 + hop.x * .05; rot[1] = .5; rot[2] = .56; } if (p.id === 'orbit') rot[0] = sin(tt * .1) * .03;
      if (p.id === 'fog') off2[0] += sin(tt * .16) * .05; if (p.tint) tint = sea[p.tint]; if (p.gone) gone = sea.bare; if (p.a === 'snow') a = sea.snow; if (a < .01 || gone > .985) continue;
      const lay = { ...base, u_box: p.b, u_tex: p.tex, u_uv: uv, u_free: p.free || 0, u_pop: [up, H, 0, 0], u_rot: rot, u_off: off2, u_sway: sway, u_gone: gone }, tx = p.q * 1000 / ww / st.k; // texels per screen pixel
      const gap = (p.gap ?? 1) * clamp(cos(up)), g2 = [1 / (p.loop ? p.lap * 1000 * p.q : (p.b[2] - p.b[0]) * 1000 * p.q), 1 / ((p.b[3] - p.b[1]) * 1000 * p.q)];
      if (gap > .05) { const bl = 10 * gap * tx * st.k; G.shade.use({ ...lay, u_a: .46 * a * clamp(cos(up)) * lerp(1, .8, dark), u_cast: [torch[0], torch[1], .055 * gap * dark, .013 * gap * day], u_lod: Math.log2(max(1, bl)), u_e: [g2[0] * bl, g2[1] * bl] }); G.quad.draw(); }
      const e = 1.15 * tx * st.k * (touch ? .8 : 1); G.paper.use({ ...lay, u_a: a, u_cast: [0, 0, 0, 0], u_z: p.z, u_photo: p.photo || 0, u_lod: p.blur ? p.blur * min(1, abs(s.v)) : 0, u_shade: .42 * abs(sin(up)), u_tint: tint, u_e: [g2[0] * e * .6, g2[1] * e] }); G.quad.draw();
      if (p.glow) { const [x, y, r, c] = p.glow, k = (.34 + .5 * dark) * (.92 + .08 * sin(tt * 11)); gl.blendFunc(gl.ONE, gl.ONE); G.glow.use({ ...base, u_a: 1, u_free: 0, u_box: [x / 1000 - r, y / 1000 - r, x / 1000 + r, y / 1000 + r], u_pop: [0, H, 0, 0], u_rot: rot, u_off: off2, u_cast: [0, 0, 0, 0], u_sway: 0, u_g: [...c, k * cos(up)] }); G.quad.draw(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      if (p.id === 'ridge' && up < .5) team(gl, s, tt, off2);
      if (id === 'balto' && p.id === 'dog') snow(tt, s.d, s.y, 1, 0, [.98, 1, 1], [.86, .95, 1], 11, .9);
    }
    if (id === 'balto') snow(tt, s.d * 1.9 + .3, s.y * 1.5, 1, 0, [1, 1, 1], [.94, .98, 1], 19, .45);
    if (id === 'bobby') { const w = [.10, 0, .30, .95], n = lerp(w[sea.i], w[(sea.i + 1) % 4], sea.k); s.fy = (s.fy || 0) + dt * .13; s.fx = (s.fx || 0) + dt * .05; if (n > .02) snow(tt, s.fx, s.fy * (sea.snow > .5 ? 1 : .8), n, sea.snow > .5 ? 0 : 1, sea.snow > .5 ? [1, 1, 1] : sea.leaf, sea.snow > .5 ? [.9, .96, 1] : mix3(sea.leaf, [1, 1, 1], .25), sea.snow > .5 ? 13 : 20, 1); }
    function snow(t2, ax, ay, n, kind, c1, c2, size, a) { G.dots.use({ ...base, u_a: a, u_free: 0, u_adv: [ax, ay], u_t: t2, u_k: [size * st.k * ww / 520, n, 0], u_kind: kind, u_c1: c1, u_c2: c2 }); G.pts.draw(gl.POINTS); }
  }
  /** eight dogs, one sled, very far away */
  function team(gl, s, tt, o) {
    const [wx, wy, ww] = L.win, y0 = wy + ww * (.700 + o[1]), dir = 1, sz = ww * .058, go = (s.d * .055) % 1.7 - .35, col = [.03, .13, .20, 1]; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(wx * st.k), 0, Math.round(ww * st.k), st.c.height);
    const X = u => wx + ww * (go + u + o[0]), Yg = x => { const u = ((x - wx) / ww * 1000 + 80) / 1160 * PI * 2; return y0 + ww * .001 * (20 * sin(u + 2.2) + 7 * sin(3 * u)) + ww * .012; };
    for (let i = 0; i < 8; i++) { const c = i >> 1, x = X(.115 + c * .062 + (i % 2) * .012), ph = tt * 13 + i * 1.7, g = gallop(pack, ph, 1, 0, tt); pack.breath = 0; const y = Yg(x) - g.z * sz * .5 - (i % 2) * 2; pack.draw(place(L.w, L.h, x - pack.asp * sz * .5 * dir, y - sz, sz * dir, sz, g.tilt), { flat: [col[0], col[1], col[2], 1] }); }
    const x = X(.012), y = Yg(x); G.paper.use({ u_win: L.win, u_r: [L.w, L.h], u_cv: [L.h, st.k], u_T: [0, 0, 0, 0], u_pap: G.pap, u_tex: G.sled, u_uv: [1, 1, 0, 0], u_box: [(x - wx) / ww, (y - wy) / ww - .0415, (x - wx) / ww + .11, (y - wy) / ww + .0035], u_pop: [0, H, 0, 0], u_rot: [sin(tt * 7) * .02, (x - wx) / ww, (y - wy) / ww, 1], u_off: [0, 0], u_cast: [0, 0, 0, 0], u_sway: 0, u_free: 0, u_a: 1, u_z: .7, u_photo: 1, u_lod: 0, u_shade: 0, u_tint: col.slice(0, 3), u_e: [0, 0], u_gone: 0 }); G.quad.draw(); gl.disable(gl.SCISSOR_TEST);
  }

  /* ---------- Walnut, behind the book ---------- */
  function walnut(gl, dt, t, tt, X, Y, inS, mx, my) {
    const [ox, oy, s] = L.dog, hx = ox + s * .24, hy = oy + s * .17, k = reading && words[wi]; heard = max(0, heard - dt); still = inS && t - pointer.at < 6 || reading || clk < 4 || chew ? 0 : still + dt; const nap = still > 9; zz.classList.toggle('on', nap && !calm); lid.to = nap ? 1 : clk < .9 ? .35 : 0; lid.step(dt); W.lid = clamp(lid.x);
    let look = [-.2 + sin(tt * .4) * .25, .15], dart = 0; if (nap) look = [-.3, .8]; else if (k) { const f = (wi % 9) / 9; look = heard > 0 ? [-.1, -.1] : [-.6 + f * .9, .95]; if (k.end && !heard) heard = .9; } else if (clk < 1.6) look = [.1, 1]; else if (off) look = [clamp((X - hx) / (s * .8), -1, 1), clamp((Y - hy) / (s * .7), -1, 1)]; else if (inS && t - pointer.at < 6) look = [clamp((mx - hx) / (s * .9), -1, 1), clamp((my - hy) / (s * .8), -1, 1)];
    chew = max(0, chew - dt); jaw.to = chew ? abs(sin(chew * 13)) * .02 : k && !k.mute ? .003 + abs(sin(t * 15)) * .010 : 0; jaw.step(dt); nod.to = nap ? .035 : clk < 1 ? .02 : 0; nod.step(dt); hop.step(dt);
    W.live(dt, tt, { look, dart, hy: nod.x + (chew ? sin(chew * 26) * .003 : 0), jaw: jaw.x, tilt: nap ? -.07 : k ? sin(tt * .8) * .04 : 0 }); const d = Math.hypot(X - hx, Y - hy) / 210, light = lerp(1, .20 + 1.0 * Math.exp(-d * d), dark);
    W.draw(place(L.w, L.h, ox, oy + s * .02, s), { light });
  }

  /* ---------- turning pages ---------- */
  function show(i, by) {
    i = (i + T.length) % T.length; if (i === cur && want === null) return; tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); if (by && touch) tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    if (st.ready && clk < 1.15) { want = i; return; } const keep = reading; stop(); if (st.ready) { old = cur; make(i); } cur = i; clk = 0; still = 0; box.classList.add('turning'); if (!st.ready) box.classList.remove('turning'); const s = T[i]; sound('paper'); setTimeout(() => sound('whoosh'), 380); setTimeout(() => { for (let k = 0; k < 4; k++) setTimeout(() => sound('pop'), k * 95); }, 780); buzz(8);
    setTimeout(() => { page.querySelector('b').textContent = s.n; page.querySelector('span').textContent = s.t; how.textContent = s.how; page.setAttribute('aria-label', `A pop-up picture: ${s.n}, ${s.t}. ${s.how}.`); }, 330);
    arts.forEach((a, k) => (a.hidden = k !== i)); read(i); if (keep) setTimeout(() => cur === i && start(0), 1500);
  }
  tabs.forEach((b, i) => { b.addEventListener('click', () => show(i, 1)); b.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const n = (i + d + T.length) % T.length; tabs[n].focus(); show(n); } }); });
  $('#t-prev').addEventListener('click', () => show((want ?? cur) - 1, 1)); $('#t-next').addEventListener('click', () => show((want ?? cur) + 1, 1));

  /* ---------- hands on the picture ---------- */
  const near = (x, y) => x > -400 && x < L.w + 400 && y > -120 && y < L.h + 160;
  page.addEventListener('pointerdown', e => { held = { x: e.clientX, y: e.clientY, d: 0, t: performance.now() }; page.setPointerCapture(e.pointerId); });
  page.addEventListener('pointermove', e => { if (!held) return; const d = (e.clientX - held.x) / L.win[2]; held.x = e.clientX; held.d += abs(d); if (held.d > .012) { const s = st8[T[cur].id]; s.used = 1; drag[T[cur].id](s, d); } });
  const drop = e => { if (held && e.type === 'pointerup' && held.d < .02 && performance.now() - held.t < 500) poke(); held = null; }; page.addEventListener('pointerup', drop); page.addEventListener('pointercancel', drop);
  const barks = { owney: 330, stubby: 210, balto: 230, bobby: 420 };
  function poke() { const id = T[cur].id, s = st8[id]; buzz(12); if (id === 'laika') { star = { t: 0, x: rand(.02, .3), y: rand(.08, .22) }; sound('ding'); return; } hop.v += 9; sound('bark', barks[id]); if (id === 'owney') { s.v = 3; jolt.v += 4; } if (id === 'balto') s.v = 3.6; }
  pet.addEventListener('click', () => { still = 0; treat(() => { const r = pet.getBoundingClientRect(); return [r.left + r.width * .42, r.top + r.height * .82]; }, () => { chew = 1.1; hop.v += 3; }); });

  /* ---------- reading aloud ---------- */
  let words = [], wi = -1, reading = false, acc = 0, line = -1, voice = false, said = null, prog = 0, grab = false; const syn = window.speechSynthesis, sayB = $('#t-say'), moon = $('#moon');
  try { syn?.getVoices(); } catch { /* no voices */ }
  const bank = arts.map(a => { const out = []; $$('span', a).forEach((s, li) => { const w = s.textContent.trim().split(/\s+/); s.textContent = ''; w.forEach((x, k) => { const e = el('i'); e.textContent = x; s.append(e, ' '); out.push({ e, x, li, end: k === w.length - 1, d: .15 + x.length * .055 + (/[.?]$/.test(x) ? .52 : /,$/.test(x) ? .24 : 0) }); }); }); return out; });
  arts.forEach((a, k) => (a.hidden = k > 0)); const read = i => { words = bank[i]; wi = -1; prog = 0; words.forEach(w => (w.e.className = '')); }; read(0);
  const mark = i => { if (i === wi) return; const a = min(i, wi), b = max(i, wi); for (let k = max(0, a); k <= min(words.length - 1, b); k++) words[k].e.className = k < i ? 'was' : k === i ? 'on' : ''; wi = i; acc = 0; moon.setAttribute('aria-valuenow', Math.round(100 * at())); };
  const at = () => (wi < 0 ? 0 : wi / (words.length - 1));
  const pick = () => { const v = syn.getVoices().filter(v => /^en/i.test(v.lang)); return v.find(x => /en.GB/i.test(x.lang) && /male|daniel|george|arthur|ryan/i.test(x.name) && !/female/i.test(x.name)) || v.find(x => /en.GB/i.test(x.lang)) || v[0]; };
  function speak(from) {
    const li = words[from].li, last = words.findLastIndex(w => w.li === li); line = li; if (!syn || !voice) return; syn.cancel(); const u = said = new SpeechSynthesisUtterance(words.slice(from, last + 1).map(w => w.x).join(' ')), v = pick(); if (v) { u.voice = v; u.lang = v.lang; } u.rate = .88; u.pitch = .62; const pos = []; let c = 0; for (let k = from; k <= last; k++) { pos.push(c); c += words[k].x.length + 1; }
    u.onstart = () => { if (said === u) { u.on = true; mark(from); } }; u.onboundary = e => { if (said !== u || e.name === 'sentence') return; let k = pos.findLastIndex(p => p <= e.charIndex); if (k >= 0) { u.exact = true; mark(from + k); } }; u.onend = () => { if (said !== u || !reading) return; mark(last); next(last); }; u.onerror = () => { if (said === u) voice = false; }; u.born = performance.now(); syn.speak(u);
  }
  const next = i => { if (i >= words.length - 1) return finish(); mark(i + 1); if (words[i + 1].li !== line || voice) speak(i + 1); };
  function start(from = 0) { reading = true; still = 0; voice = !!syn && syn.getVoices().length > 0; box.classList.add('telling'); sayB.setAttribute('aria-pressed', true); sayB.querySelector('b').textContent = 'Stop reading'; if (wi >= words.length - 1) from = 0; mark(from); speak(from); }
  function stop() { said = null; try { syn?.cancel(); } catch { /* fine */ } reading = false; box.classList.remove('telling'); sayB.setAttribute('aria-pressed', false); sayB.querySelector('b').textContent = 'Read it to me'; }
  function finish() { stop(); still = 9; const done = store.get('tales', []); if (!done.includes(T[cur].id)) store.set('tales', [...done, T[cur].id]); bus.emit('tale', T[cur].id); sound('snore'); }
  sayB.addEventListener('click', () => (reading ? stop() : start(wi > 0 && wi < words.length - 1 ? wi : 0)));
  addEventListener('pagehide', () => syn?.cancel()); let away = 0;

  /* ---------- the moon rolls over the bed, and they drop off one by one ---------- */
  const hill = $('#hill'), bed = $('#bed'), SLEEP = ['olive', 'doug', 'pickles', 'radar', 'biscuit'];
  bed.innerHTML = SLEEP.map(n => `<span data-n="${n}"><img class="open" src="./img/bed/${n}.webp" alt="" loading="lazy"><img class="shut" src="./img/bed/${n}-z.webp" alt="" loading="lazy"><b class="z"><i>z</i><i>z</i></b></span>`).join(''); const kids = $$('span', bed).map((e, i) => ({ e, sink: new Spring(0, 70, 9), up: new Spring(0, 160, 10), x: .5 + (i - 2) * .155, nap: false }));
  const arc = (f, w, h) => { const a = w * .59, x = (f - .5) * w, b = h; return [f * w, b * (1 - Math.sqrt(max(0, 1 - (x / a) ** 2))), Math.asin(clamp(x / a, -1, 1)) * b / a]; };
  moon.addEventListener('pointerdown', e => { grab = true; stop(); moon.setPointerCapture(e.pointerId); }); moon.addEventListener('pointermove', e => { if (!grab) return; const r = hill.getBoundingClientRect(), k = clamp(((e.clientX - r.left) / r.width - .08) / .84); mark(Math.round(k * (words.length - 1))); box.classList.toggle('telling', wi > 0); }); const let_ = () => (grab = false); moon.addEventListener('pointerup', let_); moon.addEventListener('pointercancel', let_);
  moon.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); stop(); mark(clamp(wi + d * 3, 0, words.length - 1)); } });

  /* ---------- the cord ---------- */
  const cord = $('#cord'), rope = $('#cord-s path'), N = 9; let P = [], pull = null, woke = 2, fired = false, seg = 20;
  const lay = () => { const w = box.clientWidth, small = w < 820, x = w * (small ? .865 : .873), len = small ? 168 : 236; seg = len / N; P = Array.from({ length: N + 1 }, (_, i) => ({ x, y: -20 + i * seg, px: x + (i ? .6 : 0), py: -20 + i * seg })); woke = 3; };
  function lights(v = !off) { off = v; box.classList.toggle('night', off); cord.setAttribute('aria-pressed', off); cord.setAttribute('aria-label', off ? 'Turn the lights on' : 'Turn the lights off'); sound('click'); buzz(18); still = 0; bus.emit('lights', off); }
  cord.addEventListener('pointerdown', e => { pull = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; fired = false; cord.setPointerCapture(e.pointerId); woke = 3; }); cord.addEventListener('pointermove', e => { if (!pull) return; pull.far = max(pull.far, Math.hypot(e.clientX - pull.x, e.clientY - pull.y)); pull.nx = e.clientX; pull.ny = e.clientY; }); const letGo = () => { pull = null; woke = 3; }; cord.addEventListener('pointerup', letGo); cord.addEventListener('pointercancel', letGo);
  cord.addEventListener('click', () => { if (fired) { fired = false; return; } P[N].y += 44; woke = 3; lights(); });
  function swing(dt) {
    if (!P.length) lay(); if (woke <= 0 && !pull) return; woke -= dt; const r = box.getBoundingClientRect(), h = P[N]; for (let i = 1; i <= N; i++) { const p = P[i], vx = (p.x - p.px) * .985, vy = (p.y - p.py) * .985; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + (i === N ? 900 : 520) * dt * dt; }
    if (pull?.nx) { const tx = pull.nx - r.left, ty = pull.ny - r.top - 14, dx = tx - P[0].x, dy = ty - P[0].y, l = Math.hypot(dx, dy) || 1, m = min(l, seg * N + 78); h.x = P[0].x + dx / l * m; h.y = P[0].y + dy / l * m; if (!fired && l > seg * N + 44) { fired = true; lights(); } }
    for (let k = 0; k < 14; k++) for (let i = 1; i <= N; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, give = pull ? .55 : 1, f = (l - seg) / l * give, wa = i === 1 ? 0 : i === N && pull ? 1 : .5, wb = i === N && pull ? 0 : i === 1 ? 1 : .5; a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb; }
    rope.setAttribute('d', path(P.map(p => [p.x, p.y]))); const g = P[N - 1]; cord.style.transform = `translate(${h.x.toFixed(1)}px,${h.y.toFixed(1)}px) rotate(${(-Math.atan2(h.x - g.x, h.y - g.y)).toFixed(3)}rad)`;
  }

  /* ---------- pencil lines, moon and bed run with the page ---------- */
  const boils = $$('[data-boil]', box).map(p => { const q = p.dataset.boil.split(',').map(s => s.split(' ').map(Number)); return { p, d: wob.map(R => path(q.map(([x, y]) => [x + (R() - .5) * 1.8, y + (R() - .5) * 1.8]))) }; }), sq = $$('.squig', box); let take = 0, bt = 0, on = false, bw = 0;
  const draw = () => { squiggle(sq[0], .16, 11, 4.4, 17); squiggle(sq[1], .29, 3.4, 1.7, 7); squiggle(sq[2], .10, 3.8, 2.2, 13); sq.forEach(s => s.takes && $$('path', s).forEach((p, k) => p.setAttribute('d', s.takes[k][0]))); boils.forEach(b => b.p.setAttribute('d', b.d[0])); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && bw !== box.clientWidth) { bw = box.clientWidth; draw(); lay(); } }, { rootMargin: '20% 0px' }).observe(box); addEventListener('resize', () => { if (on && bw !== box.clientWidth) { bw = box.clientWidth; draw(); lay(); if (st.ready) measure(); } });
  tick((dt, t) => {
    if (!on) { if (reading && (away += dt) > 2.5) stop(); return; } away = 0; if (!calm && (bt += dt) > .15) { bt = 0; take = (take + 1) % takes; sq.forEach(s => s.takes && $$('path', s).forEach((p, k) => p.setAttribute('d', s.takes[k][take]))); boils.forEach(b => b.p.setAttribute('d', b.d[take])); }
    swing(min(dt, .025)); if (reading) { acc += dt; const w = words[wi], u = said; if (voice && u && !u.on && performance.now() - u.born > 1600) voice = false; if (w && (!voice || (u?.on && !u.exact && !w.end)) && acc > w.d * (voice ? .92 : 1)) next2(); }
    const w = hill.clientWidth, h = parseFloat(getComputedStyle(hill).getPropertyValue('--b')) || 200; prog = damp(prog, at(), 5, dt); const f = .08 + prog * .84, [mx, my, ma] = arc(f, w, h); moon.style.transform = `translate(${mx.toFixed(1)}px,${(my - 12).toFixed(1)}px) rotate(${(prog * w * .84 / 23).toFixed(2)}rad)`; void ma;
    const sz = clamp(w * .115, 78, 150); kids.forEach(k => { const [x, y, a] = arc(k.x, w, h), nap = f > k.x - .015; if (nap !== k.nap) { k.nap = nap; k.e.classList.toggle('nod', nap); k.up.v += nap ? -1 : 5; } k.sink.to = nap ? .20 : .02; const s = k.sink.step(dt), u = k.up.step(dt); k.e.style.setProperty('--w', sz + 'px'); k.e.style.transform = `translate(${x.toFixed(1)}px,${(y - sz * (.80 - s + u * .10 + (calm ? 0 : sin(t * 1.5 + k.x * 20) * .008))).toFixed(1)}px) rotate(${(a + s * .5 * (k.x < .5 ? -1 : 1)).toFixed(3)}rad)`; });
  });
  function next2() { if (wi >= words.length - 1) return finish(); const i = wi + 1; mark(i); line = words[i].li; }
  return { st, show, lights, start, stop, poke, st8, get cur() { return cur; }, get words() { return words; }, mark, G: () => G, L };
}

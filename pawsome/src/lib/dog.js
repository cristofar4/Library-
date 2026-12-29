// The dog engine. One photo cut-out becomes a soft puppet: a grid of points, a few joints with
// painted-on weights, a depth map for turning the head, eyes that look at you, and springs for ears.
// Everything in a rig is written in picture coordinates: 0..1 across, 0..1 down.
import { geometry, image, program, texture } from './gl.js';
import { Spring, clamp, damp, rand, smooth } from './core.js';
import { dogs } from '../data/dogs.js';

const VS = `
layout(location=0) in vec2 a_uv; layout(location=1) in vec4 a_w0; layout(location=2) in vec4 a_w1; layout(location=3) in float a_z;
uniform vec4 u_j[8]; uniform vec4 u_t[8]; uniform float u_asp; uniform vec3 u_turn; uniform mat3 u_m; uniform vec4 u_breath; uniform float u_bend;
out vec2 v; out vec2 v_p;
void main(){
  vec2 p=vec2(a_uv.x*u_asp,a_uv.y); float w[8]=float[8](a_w0.x,a_w0.y,a_w0.z,a_w0.w,a_w1.x,a_w1.y,a_w1.z,a_w1.w);
  vec2 b=p-vec2(u_breath.x*u_asp,u_breath.y); p+=b*u_breath.w*exp(-dot(b,b)/(u_breath.z*u_breath.z));
  for(int i=0;i<8;i++){
    float k=w[i]; if(i==int(u_turn.z)) p+=u_turn.xy*a_z;
    if(k<=0.) continue;
    vec2 o=vec2(u_j[i].x*u_asp,u_j[i].y),d=(p-o)*(1.+(u_t[i].zw-1.)*k); float a=u_j[i].z*k,s=sin(a),c=cos(a);
    p=o+vec2(c*d.x-s*d.y,s*d.x+c*d.y)+u_t[i].xy*k;
  }
  v=a_uv; v_p=p; vec3 q=u_m*vec3(p,1.); gl_Position=vec4(q.xy,0.,1.);
}`;
const FS = `
in vec2 v; in vec2 v_p; out vec4 o;
uniform sampler2D u_tex; uniform vec4 u_eye[2]; uniform vec4 u_look; uniform vec2 u_blink; uniform vec4 u_flat; uniform float u_soft; uniform float u_a; uniform vec4 u_wash; uniform vec4 u_fade; uniform float u_light;
void main(){
  if(u_flat.a>0.){ float a=0.; for(int i=0;i<8;i++){ float f=float(i)*2.399; a+=texture(u_tex,v+vec2(cos(f),sin(f)*1.2)*.0072*exp2(u_soft*.5)*sqrt(float(i)+.5)*.42,u_soft-1.4).a; } a*=.125; if(v.x<0.||v.x>1.||v.y<0.) a*=.0+1.*smoothstep(.06,.0,max(max(-v.x,v.x-1.),-v.y)); o=vec4(u_flat.rgb,1.)*a*u_flat.a*u_a; return; }
  vec4 c=texture(u_tex,v);
  for(int i=0;i<2;i++){
    vec4 e=u_eye[i]; if(e.z<=0.) continue; vec2 d=(v-e.xy)/e.zw; float r=length(d); if(r>2.1) continue;
    vec2 g=(i==0?u_look.xy:u_look.zw); float k=1.-smoothstep(.45,1.15,r); c=texture(u_tex,v-g*e.zw*k);
    float b=u_blink[i]; if(b>.002){
      float L=mix(-1.25,.42+.36*(1.-d.x*d.x),b), m=(1.-smoothstep(.95,1.3,abs(d.x)))*smoothstep(-1.75,-1.15,d.y)*(1.-smoothstep(L-.09,L+.05,d.y));
      vec4 s=texture(u_tex,e.xy+e.zw*vec2(d.x*1.02,-1.45-(L-d.y)*.42)); s.rgb*=1.-.6*exp(-pow((L-d.y)/.17,2.))-.12*smoothstep(1.2,0.,L-d.y); c=mix(c,s,m);
    }
  }
  c.rgb=mix(c.rgb,u_wash.rgb*c.a,u_wash.a)*u_light;
  float f=u_fade.z>0.?1.-smoothstep(u_fade.x,u_fade.y,v.y):1.;
  o=c*u_a*f;
}`;
const ID = [0, 0, 1, 1], programs = new WeakMap();

/* ---------- painted weights ---------- */
function brush(p, asp) {
  const [k, ...a] = p;
  if (k === 'e') { const [cx, cy, rx, ry, i = .6, o = 1.2, r = 0] = a, c = Math.cos(r), s = Math.sin(r); return (u, v) => { const x = (u - cx) * asp, y = v - cy, X = (c * x + s * y) / (rx * asp), Y = (c * y - s * x) / ry; return 1 - smooth(i, o, Math.hypot(X, Y)); }; }
  if (k === 'c') { const [ax, ay, bx, by, ra, rb = ra, soft = .05, k0 = -1, k1 = 0] = a, dx = (bx - ax) * asp, dy = by - ay, l = dx * dx + dy * dy; return (u, v) => { const x = (u - ax) * asp, y = v - ay, t = clamp((x * dx + y * dy) / l), d = Math.hypot(x - dx * t, y - dy * t); return (1 - smooth(0, 1, (d - (ra + (rb - ra) * t)) / soft)) * smooth(k0, k1, t); }; }
  if (k === 'v') return (u, v) => smooth(a[1], a[0], v);
  if (k === 'u') return u => smooth(a[1], a[0], u);
}
export const weight = (list, asp) => { const add = list.filter(p => p[0] !== '-' && p[0] !== '*').map(p => brush(p, asp)), sub = list.filter(p => p[0] === '-').map(p => brush(p.slice(1), asp)), mul = list.filter(p => p[0] === '*').map(p => brush(p.slice(1), asp)); return (u, v) => { let w = 0; for (const f of add) w = Math.max(w, f(u, v)); for (const f of sub) w *= 1 - f(u, v); for (const f of mul) w *= f(u, v); return w; }; };

export class Dog {
  constructor(name, o = {}) {
    const s = this.s = dogs[name]; this.name = name; this.asp = s.w / s.h; this.o = o;
    this.names = Object.keys(s.j || {}); this.j = {}; this.w = {};
    this.names.forEach(n => { this.j[n] = { a: 0, x: 0, y: 0, sx: 1, sy: 1 }; this.w[n] = weight(s.j[n].w, this.asp); });
    const hw = this.w[s.turn || 'head'] || (() => 1), z = (s.z || []).map(([x, y, rx, ry, h]) => (u, v) => h * Math.exp(-(((u - x) / rx) ** 2 + ((v - y) / ry) ** 2)));
    this.depth = (u, v) => { let d = 0; for (const f of z) d += f(u, v); return d * hw(u, v); };
    this.turn = [0, 0]; this.look = [0, 0]; this.blink = [0, 0]; this.breath = 0; this.lid = 0;
    // springs that make it feel alive
    this.sp = { tx: new Spring(0, 46, 11), ty: new Spring(0, 46, 11), tilt: new Spring(0, 60, 9), gx: new Spring(0, 380, 34), gy: new Spring(0, 380, 34), eL: new Spring(0, 90, 6.5), eR: new Spring(0, 90, 6.5) };
    this.nextBlink = rand(1, 3); this.shut = 1; this.pa = 0; this.puff = 0;
  }
  load() { return image(this.s.src).then(i => (this.img = i)); }
  init(gl) {
    this.gl = gl; if (!programs.has(gl)) programs.set(gl, program(gl, VS, FS)); this.pr = programs.get(gl);
    const nx = this.s.nx || 30, ny = Math.round(nx / this.asp), c = document.createElement('canvas'), q = 3; c.width = nx * q; c.height = ny * q;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(this.img, 0, 0, c.width, c.height); const A = x.getImageData(0, 0, c.width, c.height).data;
    const pad = this.s.pad ?? 1, ink = (i, j) => { for (let b = -1 - pad * q; b <= q + pad * q; b++) for (let a = -1 - pad * q; a <= q + pad * q; a++) { const X = i * q + a, Y = j * q + b; if (X >= 0 && Y >= 0 && X < c.width && Y < c.height && A[(Y * c.width + X) * 4 + 3] > 4) return true; } return false; };
    const f = [], idx = [], at = new Map(), F = this.names.map(n => this.w[n]);
    const vert = (i, j) => { const k = (j + 9) * (nx + 40) + i + 9; if (!at.has(k)) { const u = i / nx, v = j / ny; at.set(k, at.size); f.push(u, v); for (let n = 0; n < 8; n++) f.push(F[n] ? F[n](u, v) : 0); f.push(this.depth(u, v)); } return at.get(k); };
    for (let j = -pad; j < ny + (this.s.cut ? 0 : pad); j++) for (let i = -pad; i < nx + pad; i++) if (ink(i, j)) { const a = vert(i, j), b = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1); idx.push(a, b, d, b, e, d); }
    this.geo = geometry(gl, [2, 4, 4, 1], new Float32Array(f), new Uint16Array(idx)); this.tex = texture(gl, this.img);
    this.J = new Float32Array(32); this.T = new Float32Array(32); return this;
  }
  /** where a point of the picture is right now, in dog units (x 0..aspect, y 0..1) */
  point(u, v) {
    let x = u * this.asp, y = v; const at = this.names.indexOf(this.s.turn || 'head');
    this.names.forEach((n, i) => {
      if (i === at) { const z = this.depth(u, v); x += this.turn[0] * z; y += this.turn[1] * z; }
      const k = this.w[n](u, v), j = this.j[n], [px, py] = this.s.j[n].p, dx = (x - px * this.asp) * (1 + (j.sx - 1) * k), dy = (y - py) * (1 + (j.sy - 1) * k), s = Math.sin(j.a * k), c = Math.cos(j.a * k);
      x = px * this.asp + c * dx - s * dy + j.x * k; y = py + s * dx + c * dy + j.y * k;
    }); return [x, y];
  }
  draw(m, o = {}) {
    const { gl, s } = this; if (!this.geo) return;
    for (let i = 0; i < 8; i++) { const n = this.names[i], j = n && this.j[n], p = n && s.j[n].p; this.J.set(j ? [p[0], p[1], j.a, 0] : [0, 0, 0, 0], i * 4); this.T.set(j ? [j.x, j.y, j.sx, j.sy] : ID, i * 4); }
    const e = s.eyes || [], g = this.look, G = s.gaze || [.34, .26], b = s.breath || [.5, .8, .3];
    this.pr.use({
      u_tex: this.tex, u_j: this.J, u_t: this.T, u_asp: this.asp, u_turn: [this.turn[0], this.turn[1], Math.max(0, this.names.indexOf(s.turn || 'head'))], u_m: m, u_breath: [b[0], b[1], b[2], this.breath],
      u_eye: [...(e[0] || [0, 0, 0, 0]), ...(e[1] || [0, 0, 0, 0])], u_look: [g[0] * G[0], g[1] * G[1], g[0] * G[0], g[1] * G[1]], u_blink: [clamp(this.blink[0] + this.lid), clamp(this.blink[1] + this.lid)],
      u_flat: o.flat || [0, 0, 0, 0], u_soft: o.soft || 0, u_a: o.a ?? 1, u_wash: o.wash || [0, 0, 0, 0], u_fade: o.fade ? [...o.fade, 1, 0] : [0, 0, 0, 0], u_light: o.light ?? 1,
    });
    this.geo.draw();
  }
  /** everyday life: look at something (-1..1), blink, breathe, let the ears swing */
  live(dt, t, o = {}) {
    const p = this.sp, j = this.j, [lx, ly] = o.look || [0, 0], S = this.s, T = S.turnBy || [.055, .045];
    p.tx.to = clamp(lx, -1.1, 1.1); p.ty.to = clamp(ly, -1.1, 1.1); p.tilt.to = o.tilt || 0; p.gx.to = clamp(lx * 1.3 + (o.dart || 0), -1, 1); p.gy.to = clamp(ly * 1.3, -1, 1);
    for (const k of ['tx', 'ty', 'tilt', 'gx', 'gy']) p[k].step(dt);
    this.turn[0] = p.tx.x * T[0]; this.turn[1] = p.ty.x * T[1]; this.look[0] = p.gx.x; this.look[1] = p.gy.x;
    if (j.head) { j.head.a = p.tilt.x + p.tx.x * (S.lean ?? .035); j.head.x = (o.hx || 0); j.head.y = (o.hy || 0); }
    // ears chase the head
    const hx = (o.hx || 0) + this.turn[0], hy = (o.hy || 0), a = j.head ? j.head.a : 0, vx = (hx - (this.hx0 ?? hx)) / dt, vy = (hy - (this.hy0 ?? hy)) / dt, va = (a - (this.a0 ?? a)) / dt; this.hx0 = hx; this.hy0 = hy; this.a0 = a;
    const E = S.ear || [.5, .35, .10], tw = this.twitch || 0; this.twitch = damp(tw, 0, 5, dt); if (Math.random() < dt * (S.twitchy || .12)) this.twitch = 1;
    p.eL.to = clamp(-vx * E[0] - va * .12 + vy * E[1], -.6, .6) + (o.ears || 0) * E[2] - tw * Math.sin(t * 38) * .12; p.eR.to = clamp(-vx * E[0] - va * .12 - vy * E[1], -.6, .6) - (o.ears || 0) * E[2];
    if (j.earL) j.earL.a = p.eL.step(dt); if (j.earR) j.earR.a = p.eR.step(dt);
    // blinks, sometimes two
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.shut = 0; this.nextBlink = Math.random() < .2 ? .24 : rand(2, 5.5); }
    if (this.shut < 1) this.shut = Math.min(1, this.shut + dt / .2); const b = Math.sin(Math.PI * this.shut) ** .7 || 0; this.blink[0] = this.blink[1] = this.shut < 1 ? b : 0;
    // breathing, faster when panting
    this.pa += dt * (o.pant ? 15 : 1.7); this.breath = Math.sin(this.pa) * (o.pant ? .010 : .012);
    if (j.jaw) { const y = o.pant ? (Math.sin(this.pa) * .5 + .5) * (S.pant || .016) : 0; j.jaw.y = damp(j.jaw.y, y + (o.jaw || 0), 22, dt); }
  }
}

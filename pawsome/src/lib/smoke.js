// Smoke you can push around: a small fluid simulation. The air lives on a coarse grid, the smoke in it on a finer one.
// Places are css pixels inside the stage, y down. Speeds are css pixels per second.
import { FULL, full, program, target } from './gl.js';
import { clamp } from './core.js';

const N = 8, NOISE_ = `float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
 vec2 swirl(vec2 p){ const float e=.05; return vec2(n(p+vec2(0,e))-n(p-vec2(0,e)),n(p-vec2(e,0))-n(p+vec2(e,0)))/(2.*e); }`;
const AIR = `in vec2 v; out vec4 o; uniform sampler2D u_v; uniform sampler2D u_curl; uniform sampler2D u_ink; uniform vec2 u_box; uniform vec2 u_px; uniform float u_dt; uniform float u_t; uniform float u_twist; uniform vec2 u_wind; uniform vec4 u_at[${N}]; uniform vec4 u_push[${N}];
${NOISE_}
void main(){
  vec2 a=texture(u_v,v-u_dt*texture(u_v,v).xy/u_box).xy*exp(-u_dt*.55);
  float c=texture(u_curl,v).x; vec2 g=vec2(abs(texture(u_curl,v+vec2(0,u_px.y)).x)-abs(texture(u_curl,v-vec2(0,u_px.y)).x),abs(texture(u_curl,v-vec2(u_px.x,0)).x)-abs(texture(u_curl,v+vec2(u_px.x,0)).x)); a+=g/(length(g)+1e-3)*c*u_twist*u_dt;
  float d=min(texture(u_ink,v).a,1.6); vec2 p=v*u_box; a+=(swirl(p/170.+vec2(0,u_t*.20))*(14.+60.*d)+swirl(p/58.-vec2(u_t*.31,u_t*.45))*130.*d+swirl(p/27.+vec2(u_t*.7,-u_t*.9))*105.*d)*u_dt; a+=(u_wind+vec2(0.,26.)*d)*u_dt;
  for(int i=0;i<${N};i++){ vec2 q=v*u_box-u_at[i].xy; float r=dot(q,q)/(u_at[i].z*u_at[i].z); if(r<9.) a=u_push[i].w>.5?mix(a,u_push[i].xy,exp(-r)):a+(u_push[i].xy+normalize(q+1e-3)*u_push[i].z)*exp(-r); }
  vec2 b=min(v,1.-v)*u_box; a*=smoothstep(-1.,14.,min(b.x,b.y))*.35+.65; o=vec4(clamp(a,-2600.,2600.),0.,1.);
}`;
const CURL = `in vec2 v; out vec4 o; uniform sampler2D u_v; uniform vec2 u_px; void main(){ o=vec4(.5*(texture(u_v,v+vec2(u_px.x,0)).y-texture(u_v,v-vec2(u_px.x,0)).y-texture(u_v,v+vec2(0,u_px.y)).x+texture(u_v,v-vec2(0,u_px.y)).x),0.,0.,1.); }`;
const DIV = `in vec2 v; out vec4 o; uniform sampler2D u_v; uniform sampler2D u_p; uniform vec2 u_px; uniform vec2 u_box; uniform vec4 u_well; void main(){ vec2 q=v*u_box-u_well.xy; float s=u_well.w*exp(-dot(q,q)/(u_well.z*u_well.z));
  o=vec4(texture(u_p,v).x*.8,.5*(texture(u_v,v+vec2(u_px.x,0)).x-texture(u_v,v-vec2(u_px.x,0)).x+texture(u_v,v+vec2(0,u_px.y)).y-texture(u_v,v-vec2(0,u_px.y)).y)-s,0.,1.); }`;
const PRESS = `in vec2 v; out vec4 o; uniform sampler2D u_p; uniform vec2 u_px; void main(){ vec2 c=texture(u_p,v).xy; o=vec4((texture(u_p,v+vec2(u_px.x,0)).x+texture(u_p,v-vec2(u_px.x,0)).x+texture(u_p,v+vec2(0,u_px.y)).x+texture(u_p,v-vec2(0,u_px.y)).x-c.y)*.25,c.y,0.,1.); }`;
const FREE = `in vec2 v; out vec4 o; uniform sampler2D u_v; uniform sampler2D u_p; uniform vec2 u_px; void main(){ o=vec4(texture(u_v,v).xy-.5*vec2(texture(u_p,v+vec2(u_px.x,0)).x-texture(u_p,v-vec2(u_px.x,0)).x,texture(u_p,v+vec2(0,u_px.y)).x-texture(u_p,v-vec2(0,u_px.y)).x),0.,1.); }`;
const INK = `in vec2 v; out vec4 o; uniform sampler2D u_v; uniform sampler2D u_s; uniform sampler2D u_word; uniform vec4 u_stamp; uniform vec2 u_box; uniform vec2 u_size; uniform float u_dt; uniform float u_t; uniform float u_keep; uniform vec4 u_well; uniform vec4 u_at[${N}]; uniform vec4 u_ink[${N}];
${NOISE_}
vec4 crisp(vec2 uv){ vec2 s=uv*u_size,b=floor(s-.5)+.5,f=s-b,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(b+w2/w)/u_size,l=(b-1.)/u_size,h=(b+2.)/u_size;
  vec4 c=(texture(u_s,vec2(m.x,l.y))*w.x*w0.y+texture(u_s,vec2(l.x,m.y))*w0.x*w.y+texture(u_s,m)*w.x*w.y+texture(u_s,vec2(h.x,m.y))*w3.x*w.y+texture(u_s,vec2(m.x,h.y))*w.x*w3.y)/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y);
  vec2 q=1./u_size; vec4 a=texture(u_s,uv+q*vec2(.5,.5)),d=texture(u_s,uv+q*vec2(-.5,.5)),e=texture(u_s,uv+q*vec2(.5,-.5)),g=texture(u_s,uv-q*.5); return mix(clamp(c,min(min(a,d),min(e,g)),max(max(a,d),max(e,g))),(a+d+e+g)*.25,.05); }
void main(){
  vec4 c=crisp(v-u_dt*texture(u_v,v).xy/u_box)*u_keep; vec2 p=v*u_box; float grain=.10+2.2*smoothstep(.36,.82,n(mat2(.8,.6,-.6,.8)*p/11.+u_t*vec2(7.3,-5.1))*.55+n(mat2(.5,.87,-.87,.5)*p/4.3-u_t*vec2(8.7,6.9))*.45);
  for(int i=0;i<${N};i++){ vec2 q=p-u_at[i].xy; float r=dot(q,q)/(u_at[i].w*u_at[i].w); if(r<9.) c+=grain*vec4(u_ink[i].rgb*u_ink[i].a,u_ink[i].a)*exp(-r); }
  if(u_stamp.a>0.) c+=vec4(u_stamp.rgb,1.)*texture(u_word,vec2(v.x,1.-v.y)).a*u_stamp.a;
  vec2 q=p-u_well.xy; if(u_well.w<0.) c*=1.-.35*exp(-dot(q,q)/(u_well.z*u_well.z*.5)); o=min(c,vec4(2.4));
}`;

export class Smoke {
  constructor(gl) { this.gl = gl; const P = f => program(gl, FULL, f); this.P = { air: P(AIR), curl: P(CURL), div: P(DIV), press: P(PRESS), free: P(FREE), ink: P(INK) }; this.quad = full(gl); this.list = []; this.wind = [0, 0]; this.well = [0, 0, 40, 0]; this.t = 0; }
  size(w, h) {
    const k = Math.max(w, h), a = 152 / k, b = Math.min(1.1, 700 / k), gl = this.gl, T = (s, n) => Array.from({ length: n }, () => target(gl, w * s, h * s, { float: true })); this.free?.(); this.w = w; this.h = h;
    [this.v0, this.v1, this.p0, this.p1, this.c] = T(a, 5); this.s0 = target(gl, w * b, h * b, { float: true, mip: true }); this.s1 = target(gl, w * b, h * b, { float: true, mip: true });
    for (const t of [this.v0, this.v1, this.p0, this.p1, this.c, this.s0, this.s1]) { t.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    this.free = () => [this.v0, this.v1, this.p0, this.p1, this.c, this.s0, this.s1].forEach(t => t.free()); this.pa = [1 / this.v0.w, 1 / this.v0.h];
  }
  /** a puff: push the air at x,y with dx,dy (or outwards with out) and leave some colour there */
  puff(x, y, dx, dy, c, amount, r = 30, out = 0, ink = r) { this.list.push({ x, y: this.h - y, dx, dy: -dy, c, amount, r, out, ink }); }
  /** a steady stream: for as long as it is called, the air at x,y moves with dx,dy */
  jet(x, y, dx, dy, c, amount, r, ink) { this.puff(x, y, dx, dy, c, amount, r, 0, ink); this.list.at(-1).set = 1; }
  /** the letters of a word turn into smoke */
  stamp(tex, c, amount) { this.mark = { tex, c, amount }; }
  pass(p, to, u) { to.bind(); p.use(u); this.quad.draw(); }
  step(dt, fade = .16) {
    const { gl, P, list } = this, box = [this.w, this.h], at = new Float32Array(N * 4), push = new Float32Array(N * 4), ink = new Float32Array(N * 4); this.t += dt; dt = clamp(dt, .004, .034);
    list.splice(0, N).forEach((s, i) => { at.set([s.x, s.y, s.r, s.ink], i * 4); push.set([s.dx, s.dy, s.out, s.set || 0], i * 4); ink.set([...s.c, s.amount], i * 4); }); for (let i = 0; i < N; i++) if (!at[i * 4 + 2]) at.set([-999, -999, 1, 1], i * 4);
    const well = [this.well[0], this.h - this.well[1], this.well[2], this.well[3]]; gl.disable(gl.BLEND);
    this.pass(P.curl, this.c, { u_v: this.v0.tex, u_px: this.pa });
    this.pass(P.air, this.v1, { u_v: this.v0.tex, u_curl: this.c.tex, u_ink: this.s0.tex, u_box: box, u_px: this.pa, u_dt: dt, u_t: this.t, u_twist: 26, u_wind: [this.wind[0], -this.wind[1]], u_at: at, u_push: push }); [this.v0, this.v1] = [this.v1, this.v0];
    this.pass(P.div, this.p1, { u_v: this.v0.tex, u_p: this.p0.tex, u_px: this.pa, u_box: box, u_well: well }); [this.p0, this.p1] = [this.p1, this.p0];
    for (let i = 0; i < 18; i++) { this.pass(P.press, this.p1, { u_p: this.p0.tex, u_px: this.pa }); [this.p0, this.p1] = [this.p1, this.p0]; }
    this.pass(P.free, this.v1, { u_v: this.v0.tex, u_p: this.p0.tex, u_px: this.pa }); [this.v0, this.v1] = [this.v1, this.v0];
    const m = this.mark; this.mark = null; this.pass(P.ink, this.s1, { u_v: this.v0.tex, u_s: this.s0.tex, u_word: m ? m.tex : this.s0.tex, u_stamp: m ? [...m.c, m.amount] : [0, 0, 0, 0], u_box: box, u_size: [this.s0.w, this.s0.h], u_dt: dt, u_t: this.t % 60, u_keep: Math.exp(-dt * fade), u_well: well, u_at: at, u_ink: ink }); [this.s0, this.s1] = [this.s1, this.s0];
    this.s0.mips(); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}

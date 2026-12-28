import * as T from '../../vendor/three.module.min.js';
import { DIST, world, col } from './paper.js';
// a rolling strip (sea, wheat, cloud): scalloped crest, engraved swell lines
const WAVE_F = `precision highp float; in vec2 v; out vec4 o; uniform vec3 uA,uB,uAmb,uInk,uShadeC; uniform float uSeed,uAmp,uLen,uOff,uStep,uShade,uFoam; float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float crest(float x){ float s=x/uLen+uSeed; float k=fract(s)-.5; float id=floor(s); float pk=1.-abs(k)*2.; float h=pow(pk,1.9)+.34*pow(max(0.,1.-abs(k-.16)*4.2),2.); return uAmp*(h*(.78+.36*hash(vec2(id,uSeed)))+.10*sin(x*2.1+uSeed*9.)); }
void main(){ float x=v.x+uOff; float y=v.y; float h=crest(x); float dx=.26; float sl=(crest(x+dx)-crest(x-dx))/(2.*dx); float d=(h-y)/sqrt(1.+sl*sl); 
 float sc=abs(sin(x*5.2+uSeed*3.))*.10*uFoam; d+=sc-.05*uFoam; float aa=fwidth(d);
 if(uShade>.5){ float m=smoothstep(-.75,.35,d-.12); o=vec4(uShadeC,m*.40); if(m<.01)discard; return; }
 float a=smoothstep(-aa,aa,d); if(a<.01)discard; vec3 c=mix(uA,uB,smoothstep(.1,3.4,d)); 
 float per=.150; float q=(d+.06*sin(x*3.+d*4.)+.03*noise(vec2(x*6.,d*8.)))/per; float th=mix(.52,.08,smoothstep(.2,3.2,d)); th*=.55+.6*noise(vec2(x*1.1+uSeed,d*1.7)); float l=smoothstep(th+.16,th-.16,abs(fract(q)-.5)*2.); c=mix(c,vec3(.985,.965,.92),l*step(.34,d)*.92);
 float ink=smoothstep(.030,.012,abs(d-.27))+smoothstep(.05,.02,abs(d-.27-.05*sin(x*7.)))*.0; float foam=step(d,.27); c=mix(c,vec3(.985,.965,.92),foam); c=mix(c,uInk,ink*.95);
 c*=.965+.07*noise(vec2(x,y)*22.); o=vec4(c*uAmb,a); }`;
const UNIT = new T.PlaneGeometry(1, 1);
export const lerp = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  TAU = Math.PI * 2;
export const rnd = (s) => {
  let a = (s * 1e4) | 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const outBack = (x) => {
    x = cl(x);
    const c = 1.6;
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2;
  },
  inCub = (x) => cl(x) ** 3,
  outCub = (x) => 1 - (1 - cl(x)) ** 3;
export class PaperScene {
  constructor(ctx) {
    this.x = ctx;
    this.s = new T.Scene();
    this.cam = new T.PerspectiveCamera(30, 1, 0.1, 200);
    this.cam.position.z = DIST;
    this.w = world();
    this.uTimes = [];
  }
  size(asp) {
    this.asp = asp;
    this.W = 10 * asp;
    this.tall = asp < 0.95;
    this.cam.aspect = asp;
    this.cam.updateProjectionMatrix();
    this.build();
  }
  clear() {
    const seen = new Set();
    this.s.traverse((o) => {
      if (o.geometry && o.geometry !== UNIT) o.geometry.dispose();
      if (o.material) {
        const m = o.material.uniforms?.map?.value;
        if (o.geometry === UNIT) {
          o.material.dispose();
          return;
        }
        if (m && m.isCanvasTexture && !seen.has(m)) {
          seen.add(m);
          m.dispose();
        }
        o.material.dispose();
      }
    });
    this.s.clear();
    this.sheet?.dispose();
    this.sheet = null;
  }
  cut(n, w, o = {}) {
    const g = this.x.paper.cut(n, w, { world: this.w, ...o });
    this.s.add(g);
    if (o.p) g.position.set(...o.p);
    if (o.r) g.rotation.set(...o.r);
    return g;
  }
  say(str, o) {
    const g = this.x.let.say(str, { world: this.w, ...o });
    this.s.add(g);
    if (o.p) g.position.set(o.p[0], Math.min(o.p[1], this.x.lid), o.p[2]);
    return g;
  }
  order(g, n) {
    g.face.renderOrder = n;
    if (g.shade) g.shade.renderOrder = n - 0.5;
  }
  // x as a fraction of half the screen, so layouts hold at any shape
  fx(k, z = 0) {
    return (((k * this.W) / 2) * (DIST - z)) / DIST;
  }
  strip({ z = 0, y = 0, amp = 0.7, len = 4, a, b, sp = 0, foam = 1, ink = '#121233', shade = '#080529', ord = 10 }) {
    const mk = (sh) => {
      const m = new T.Mesh(
        UNIT,
        new T.ShaderMaterial({
          glslVersion: T.GLSL3,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          vertexShader:
            'out vec2 v; uniform vec2 uE; uniform float uDy; void main(){ v=vec2((uv.x-.5)*uE.x,(uv.y-1.)*uE.y+2.8); gl_Position=projectionMatrix*modelViewMatrix*vec4(v.x,v.y+uDy,0.,1.); }',
          fragmentShader: WAVE_F,
          uniforms: {
            ...this.w,
            uE: { value: new T.Vector2(((this.W * (DIST - z)) / DIST) * 1.08, 11) },
            uDy: { value: sh ? 0.16 : 0 },
            uA: { value: col(a) },
            uB: { value: col(b) },
            uInk: { value: col(ink) },
            uShadeC: { value: col(shade) },
            uSeed: { value: Math.abs(z * 0.731 + 3.3) % 9 },
            uAmp: { value: amp },
            uLen: { value: len },
            uOff: { value: 0 },
            uShade: { value: sh },
            uFoam: { value: foam },
          },
        }),
      );
      m.frustumCulled = false;
      this.s.add(m);
      return m;
    };
    const w = {
      sh: mk(1),
      m: mk(0),
      z,
      y,
      sp,
      amp,
      set(y, off, k = 1) {
        for (const q of [w.sh, w.m]) {
          q.position.set(0, y, z);
          q.material.uniforms.uOff.value = off;
          q.material.uniforms.uAmp.value = amp * k;
        }
      },
    };
    w.sh.renderOrder = ord - 1;
    w.m.renderOrder = ord;
    return w;
  }
  rope(w = 0.03, color = 0x141217) {
    const m = new T.Mesh(UNIT, new T.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false }));
    m.frustumCulled = false;
    this.s.add(m);
    m.set = (ax, ay, bx, by, z = 0) => {
      m.position.set((ax + bx) / 2, (ay + by) / 2, z);
      m.rotation.z = Math.atan2(by - ay, bx - ax) - Math.PI / 2;
      m.scale.set(w, Math.hypot(bx - ax, by - ay), 1);
    };
    return m;
  }
  // Tobi, printed
  tobi(scale, { w = 3.3, h = 3.5, cy = 1.35, torch = false } = {}) {
    const k = this.x.tobi(torch),
      res = Math.min(420, Math.round(this.x.pxu * scale * 1.35));
    this.sheet = this.x.ink.sheet(w, h, cy, res);
    this.sheet.torch = torch;
    const t = this.sheet.tex;
    const g = this.x.paper.piece(t, w * scale, h * scale, w * res, h * res, {
      world: this.w,
      mode: 2,
      boil: 0,
      at: [0.5, (0 - (cy - h / 2)) / h],
      gap: 0.55,
      dark: 0.38,
    });
    g.k = scale;
    g.fig = k;
    this.s.add(g);
    return g;
  }
  ink(pose, yaw, step, o = {}) {
    const f = this.sheet.torch ? this.x.tobi(true) : this.x.tobi(false);
    f.set(pose);
    f.root.rotation.set(o.rx || 0, yaw, o.rz || 0);
    f.root.position.set(o.x || 0, o.y || 0, 0);
    const extra = o.with;
    if (extra) f.root.add(...extra);
    this.x.ink.print(f.root, this.sheet, { boil: step, line: 0.0105, per: 0.031, border: 0.055, ...o.print });
    if (extra) f.root.remove(...extra);
    f.root.position.set(0, 0, 0);
    f.root.rotation.set(0, 0, 0);
  }
  tick(t) {
    const st = Math.floor(t * 8);
    this.w.uStep.value = st % 97;
    this.s.traverse((o) => {
      if (o.material?.uniforms?.uTime) o.material.uniforms.uTime.value = t;
    });
    return st;
  }
}

// Down the well: its sides are shelves, and it goes on for a very long time.
import * as T from '../../vendor/three.module.min.js';
import { PaperScene, lerp, cl, ss, TAU, rnd, outBack } from './scene.js';
import { DIST, col, backdrop, pop } from './paper.js';
import * as M from '../moves.js';
import { spineAtlas } from '../spines.js';

const RING_F = `precision highp float; in vec2 v; out vec4 o; uniform vec3 uC,uAmb; uniform float uSeed,uR,uN,uRot,uStep,uShade,uDeep,uA,uDim; uniform sampler2D uSp;
float h1(float n){return fract(sin(n*91.17+uSeed*13.7)*43758.5453);} float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){ float r=length(v), a=atan(v.y,v.x)/6.2831853+.5+uRot; 
 if(uShade>.5){ float m=smoothstep(uR-1.9,uR+.2,r); o=vec4(.05,.0,.05,m*.62*uA); return; }
 float s=a*uN, id=mod(floor(s),uN), f=fract(s); float w=6.2831853*r/uN;            // one book per slice
 float top=uR-(h1(id)*1.25+.12*h1(id+7.)) ; float L=mod(id-1.+uN,uN), R=mod(id+1.,uN); float tl=uR-(h1(L)*1.25+.12*h1(L+7.)), tr=uR-(h1(R)*1.25+.12*h1(R+7.));
 float d=r-top, aa=fwidth(r)*1.2; if(d<-aa)discard; float cov=smoothstep(-aa*.5,aa*.5,d);
 float ex=min(f,1.-f)*w; float side=f<.5?tl:tr; float edge=max(d,0.); if(r<side){ edge=min(edge,ex); cov*=smoothstep(0.,aa,ex); } 
 vec3 c=uC*mix(.70,1.16,h1(id+31.)); float kind=h1(id+3.); 
 if(kind>.84)c=mix(c,vec3(.98,.95,.89),.90); else if(kind<.13)c=vec3(.085,.07,.09); else if(kind>.70)c=mix(c,vec3(1.,.76,.14),.86);
 float dark=dot(c,vec3(.3,.6,.1))<.22?1.:0.; vec3 ink=mix(vec3(.08,.06,.08),vec3(.97,.93,.84),dark);
 // real titles, printed along the spine
 vec2 cell=vec2(mod(floor(h1(id+17.)*64.),32.),floor(h1(id+17.)*2.)); vec2 su=vec2((cell.x+clamp(f,.03,.97))/32.,1.-(cell.y+clamp((d-.10)/3.6,0.,1.))/2.); float fx=fwidth(d)/3.6*768.; vec3 sp=textureLod(uSp,su,clamp(log2(max(fx,1.))-.4,0.,5.)).rgb*step(.10,d)*step(d,3.7);
 vec3 lb=dark>.5?vec3(.97,.94,.86):(h1(id+12.)>.5?vec3(.97,.94,.86):vec3(.09,.07,.09)); c=mix(c,lb,sp.g); vec3 ti=mix(ink,dot(lb,vec3(1.))>1.5?vec3(.09,.07,.09):vec3(.97,.94,.86),step(.5,sp.g)); c=mix(c,ti,smoothstep(.25,.7,sp.r)*.95); c+=sp.b*.10*(.5-f);
 float hx=(d*.75+f*w*.6)/.052; float sh=smoothstep(.32,.0,f*w)*.0+smoothstep(.55,1.,f)*.62; float hat=smoothstep(sh+.16,sh-.16,abs(fract(hx)-.5)*2.)*step(.04,sh); c=mix(c,ink,hat*.82*step(.03,ex));
 float gap=smoothstep(.030,.012,ex)*step(max(side,top),r); c=mix(c,vec3(.07,.04,.07),gap);
 float rim=smoothstep(.095,.075,edge); c=mix(c,vec3(.985,.965,.92),rim); c+=rim*(v.y/r*-.05);
 c*=.96+.08*noise(v*22.); c=mix(c,vec3(.10,.02,.08),uDeep); o=vec4(c*uDim,uA*cov); }`;
const HUES = [
  '#e2261f',
  '#ef4a2b',
  '#c91c33',
  '#e8361f',
  '#d02348',
  '#b51a55',
  '#8f1c6b',
  '#66227f',
  '#46289a',
  '#2f35ab',
  '#1f3fae',
  '#1b3fa8',
].map(col);
const hue = (i) => {
  const k = cl(i, 0, HUES.length - 1.001),
    a = Math.floor(k);
  return HUES[a].clone().lerp(HUES[a + 1], k - a);
};

// name, when it passes, angle, distance out, size, spin, paper colour
const THINGS = [
  ['key15', 1.2, 2.5, 2.5, 1.0, 1.1, '#ffc21c'],
  ['tea1', 1.9, 0.5, 2.7, 1.9, -0.7, '#fbf6ea'],
  ['cards3', 2.5, 3.9, 2.6, 1.35, 1.5, 0],
  ['chair7', 3.2, 5.6, 2.9, 2.3, 0.5, '#f2836b'],
  ['watch0', 3.8, 1.5, 2.4, 1.5, -0.9, '#ffc21c'],
  ['tea2', 4.4, 4.7, 2.7, 2.0, 0.8, '#8fd0e6'],
  ['cards11', 4.9, 0.1, 2.5, 1.35, -1.7, 0],
  ['rabbit2', 5.7, 2.75, 2.35, 2.5, 0.1, '#fbf6ea'],
  ['clock2', 6.2, 5.3, 3.0, 2.0, -0.35, '#f0a58f'],
  ['key2', 6.7, 1.0, 2.7, 1.7, 0.9, '#ffc21c'],
  ['cards14', 7.0, 4.2, 2.6, 1.35, 1.9, 0],
  ['book8', 7.6, 2.2, 2.9, 2.3, -0.5, '#8fd0e6'],
  ['queen1', 9.0, 0, 0, 5.2, 0, 0],
  ['cards3', 8.6, 5.9, 2.8, 1.2, -2.2, 0],
  ['cards11', 8.9, 2.1, 2.9, 1.2, 2.4, 0],
  ['cards14', 9.3, 3.6, 2.7, 1.2, -2, 0],
  ['hare12', 10.6, 3.35, 2.5, 3.3, 0.12, '#ffc21c'],
  ['tea17', 11.0, 0.3, 2.7, 1.9, 1, '#f2836b'],
  ['chair13', 11.5, 5, 2.9, 1.9, -0.8, '#8fd0e6'],
  ['fish9_1', 12.3, 1.9, 2.2, 2.1, 0.3, '#8fd0e6'],
  ['clock13', 12.6, 4.0, 2.7, 1.9, 0.5, '#ffc21c'],
  ['fish9_0', 13.0, 5.5, 2.3, 1.9, -0.4, '#f2836b'],
];
export class Fall extends PaperScene {
  static art = [...new Set(THINGS.map((t) => t[0]))];
  build() {
    this.clear();
    const { W, tall, s } = this;
    this.dim = { value: 1 };
    this.bg = backdrop(this.w, { a: '#7d0f1d', b: '#3d0614', kind: 1, per: 0.22, lo: 0.1, hi: 0.9, r: [0, 6] });
    s.add(this.bg);
    const g = new T.PlaneGeometry(1, 1);
    this.rings = [];
    for (let i = 0; i < 11; i++) {
      const mk = (shade) => {
        const m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            glslVersion: T.GLSL3,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            vertexShader:
              'out vec2 v; uniform float uExt; void main(){ v=(uv-.5)*uExt; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*uExt,0.,1.); }',
            fragmentShader: RING_F,
            uniforms: {
              ...this.w,
              uExt: { value: 1 },
              uC: { value: new T.Vector3() },
              uSeed: { value: 0 },
              uR: { value: 3.4 },
              uN: { value: 34 },
              uRot: { value: 0 },
              uShade: { value: shade },
              uDeep: { value: 0 },
              uA: { value: 1 },
              uDim: this.dim,
              uSp: { value: spineAtlas() },
            },
          }),
        );
        m.frustumCulled = false;
        s.add(m);
        return m;
      };
      this.rings.push({ sh: mk(1), m: mk(0) });
    }
    this.things = THINGS.map(([n, d, a, r, w, sp, f]) => {
      const k = tall ? 0.74 : 1,
        big = n === 'queen1',
        g = this.cut(n, w * (big ? (tall ? 0.78 : 1.08) : k), { mode: f ? 0 : 1, fill: f || '#ffffff', gap: 0.8, dark: 0.42 });
      Object.assign(g, { d, a, r, sp, big });
      return g;
    });
    this.me = this.tobi(tall ? 1.32 : 1.72, { w: 3.6, h: 3.6, cy: 1.25 });
    const f = { color: '#fbf6ea', gap: 0.45, dark: 0.5 };
    this.t1 = this.say(tall ? 'It was\ndeeper than\nit looked.' : 'It was deeper than it looked.', {
      ...f,
      size: tall ? 0.92 : 1.36,
      wt: 800,
      st: tall ? 87.5 : 100,
      ...(tall ? { fit: W - 0.7 } : { max: 6.4 }),
      p: tall ? [-W / 2 + 0.36, 3.95, 0] : [-W / 2 + 0.95, 2.75, 0],
    });
    this.t2 = this.say('OFF WITH HIS HEAD!', {
      ...f,
      color: '#ffc21c',
      color2: '#ffc21c',
      size: tall ? 1.02 : 1.72,
      wt: 900,
      st: 125,
      max: tall ? W - 0.3 : 8.4,
      lh: 0.9,
      p: tall ? [-W / 2 + 0.3, 4.05, 0] : [W / 2 - 8.3, 3.35, 0],
    });
    const drop = (tall ? 4.05 : 3.35) - this.t2.position.y;
    this.low = tall && drop > 0 ? drop + 0.35 : 0; // on a short screen the words sit lower, and so does he
    this.t3 = this.say('said the Queen, to everyone.', {
      ...f,
      size: tall ? 0.34 : 0.46,
      wt: 400,
      st: 87.5,
      max: W,
      p: tall ? [-W / 2 + 0.34, -0.02 - drop, 0] : [W / 2 - 8.2, -3.28 - drop, 0],
    });
  }
  frame(p, t) {
    const st = this.tick(t),
      { tall, W } = this,
      DZ = 3.3,
      D = p * 13.2 + 0.34 * Math.sin(t * 0.42),
      base = Math.floor(D),
      fr = D - base;
    this.rings.forEach(({ m, sh }, i) => {
      const z = 15 - (i + 1 - fr) * DZ,
        id = base + 10 - i + 0,
        k = base - i;
      const abs_ = base + (i - 3);
      const dist = DIST - z,
        depth = cl((i - fr) / 10);
      const seed = (abs_ * 7.31) % 50,
        u = m.material.uniforms,
        ext = (Math.max(this.asp, 1) * 10.6 * dist) / DIST;
      for (const q of [m, sh]) {
        q.position.z = q === m ? z : z - 0.01;
        const uu = q.material.uniforms;
        uu.uExt.value = ext * 1.05;
        uu.uSeed.value = seed;
        uu.uR.value = 3.55 + 0.25 * Math.sin(abs_ * 2.1) + (tall ? -0.55 : 0);
        uu.uRot.value = (abs_ % 2 ? 1 : -1) * (D * 0.018 + 0.06 * abs_) + abs_ * 0.37;
        uu.uA.value = i < 1 ? ss(0, 0.5, 1 - fr) : 1;
      }
      u.uC.value.copy(hue(abs_ * 0.82 - 0.4));
      u.uDeep.value = Math.pow(depth, 1.5) * 0.74;
      u.uN.value = 30 + Math.floor(seed % 7) * 2;
      m.position.x = sh.position.x = Math.sin(abs_ * 1.7 + t * 0.3) * 0.22;
      m.position.y = sh.position.y = Math.cos(abs_ * 2.3 + t * 0.24) * 0.2;
      m.renderOrder = -i * 10 + 1;
      sh.renderOrder = -i * 10;
    });
    const far = hue((base + 8) * 0.82);
    this.bg.u.a.value.copy(far).multiplyScalar(0.3);
    this.bg.u.b.value.copy(far).multiplyScalar(0.12);
    for (const g of this.things) {
      const q = D - g.d - 0.4,
        z = 1.5 + q * DZ;
      g.visible = z > -26 && z < 15.5;
      if (!g.visible) continue;
      const bob = Math.sin(t * 0.9 + g.d);
      if (g.big) {
        const k = ss(-2.4, -0.1, q),
          e = ss(0.55, 1.15, q);
        g.position.set(
          (tall ? 0.1 : -W * 0.245) - e * W * 1.1,
          (tall ? -2.55 : -0.45) + bob * 0.12 - (1 - k) * 1.2,
          lerp(-15, 2.2, k),
        );
        g.rotation.z = 0.05 * Math.sin(t * 7) * (q > -0.3 && q < 0.6) - e * 0.5;
      } else {
        const a = g.a + q * 0.16 + (tall ? 0 : 0),
          r = g.r * (tall ? 0.74 : 1.12);
        g.position.set(Math.cos(a) * r * (tall ? 0.8 : 1.32), Math.sin(a) * r * (tall ? 1.25 : 0.92) + bob * 0.12, z);
        g.rotation.set(0.35 * Math.sin(t * 0.8 + g.d), 0.55 * Math.sin(t * 0.7 + g.d * 2), g.sp * (q * 0.55 + t * 0.22));
      }
      const far_ = ss(-14, -25, z),
        near = ss(9, 14.5, z);
      g.u.uFog.value.copy(far).multiplyScalar(0.25);
      g.u.uFogA.value = ss(0, -24, z) * 0.72;
      g.u.uAlpha.value = (1 - far_) * (1 - near);
      g.renderOrder = 0;
      const ro = -Math.floor((14.5 - z) / DZ) * 10 + 5;
      g.face.renderOrder = ro;
      if (g.shade) g.shade.renderOrder = ro - 0.5;
    }
    const on = Math.max(ss(0.05, 0.12, p) * (1 - ss(0.36, 0.43, p)), ss(0.55, 0.62, p) * (1 - ss(0.8, 0.86, p)));
    this.dim.value = 1 - 0.46 * on;
    for (const g of this.things) if (!g.big) g.u.uBright.value = 1 - 0.36 * on;
    const tq = Math.floor(t * 12) / 12;
    this.ink(M.tumble(tq * 0.62 + p * 3), 0.35 * Math.sin(tq * 0.9 + p * 5), st);
    const m = this.me,
      q = ss(0.44, 0.56, p);
    m.position.set(
      (tall ? 0 : lerp(W * 0.19, W * 0.06, q)) + 0.28 * Math.sin(t * 0.9),
      (tall
        ? -1.65 - 0.6 * ss(0.02, 0.1, p) * (1 - ss(0.4, 0.47, p)) - (1.5 + this.low) * ss(0.5, 0.6, p) * (1 - ss(0.84, 0.92, p))
        : -2.1) +
        0.3 * Math.sin(t * 0.7 + 1),
      1.8,
    );
    m.rotation.z = 0.55 * Math.sin(t * 0.55 + p * 9) + (p - 0.5) * 2.2;
    m.face.renderOrder = 60;
    m.shade.renderOrder = 59;
    const zz = ss(0.9, 1, p);
    m.scale.setScalar(lerp(1, 0.12, zz));
    if (zz) {
      m.position.multiplyScalar(1 - zz * 0.8);
    }
    for (const [g, o] of [
      [this.t1, { from: 0.04, to: 0.16, out: 0.36, outTo: 0.43 }],
      [this.t2, { from: 0.56, to: 0.64, out: 0.8, outTo: 0.86, stag: 0.6 }],
      [this.t3, { from: 0.63, to: 0.72, out: 0.8, outTo: 0.86 }],
    ]) {
      pop(g, p, o);
      for (const w of g.words) {
        w.face.renderOrder = 80;
        w.shade.renderOrder = 79;
      }
    }
    if (this.t2.visible)
      for (const w of this.t2.words) {
        w.position.x = w.home.x + Math.sin(st * 9.1 + w.i * 3) * 0.045;
        w.position.y = w.home.y + Math.cos(st * 7.3 + w.i) * 0.045;
      }
  }
}

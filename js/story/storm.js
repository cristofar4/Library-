// A paper cyclone: twelve torn rings, a farm's worth of passengers, one way out.
import * as T from '../../vendor/three.module.min.js';
import { PaperScene, lerp, cl, ss, TAU, rnd, outBack, inCub, outCub } from './scene.js';
import { DIST, col, backdrop, pop } from './paper.js';
import * as M from '../moves.js';

const RING = `precision highp float; in vec2 v; out vec4 o; uniform vec3 uAmb,uA,uB; uniform float uR1,uR2,uH,uK,uFront,uSpin,uStep,uSeed,uShadow;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){ float s=.5,sg=uFront>.5?-1.:1.; for(int i=0;i<4;i++){ float r=mix(uR1,uR2,clamp(s,0.,1.)); s=(v.y-sg*uK*sqrt(max(0.,r*r-v.x*v.x)))/uH; }
 float r=mix(uR1,uR2,clamp(s,0.,1.)); float c=clamp(v.x/r,-1.,1.); float a=acos(c)*sg; float th=a/6.2831853*r*2.2+uSpin; float torn=.10*noise(vec2(th*9.,uSeed))+.05*noise(vec2(th*31.,uSeed+4.));
 float top=1.-torn, bot=torn*.8; float ax=fwidth(s)*1.4; float inS=smoothstep(-ax,ax,top-s)*smoothstep(-ax,ax,s-bot); float ex=(r-abs(v.x)); float inX=smoothstep(0.,.03,ex); float al=inS*inX; if(al<.01)discard;
 if(uShadow>.5){ o=vec4(.02,.10,.12,al*.30); return; }
 vec3 col=mix(uA,uB,smoothstep(.1,.95,abs(c))*(uFront>.5?.75:.35)+(uFront>.5?0.:.55)); float per=.115; float q=(s*uH+th*.16+.05*noise(vec2(th*2.,s*4.)))/per; float w=mix(.16,.78,smoothstep(.2,1.,abs(c)))*(uFront>.5?1.:.9)+(uFront>.5?0.:.18); w*=.55+.7*noise(vec2(th*1.3+uSeed,s*2.)); float l=smoothstep(w+.18,w-.18,abs(fract(q)-.5)*2.); vec3 ink=vec3(.06,.10,.13); col=mix(col,ink,l*.93);
 float rim=1.-smoothstep(.055,.085,min((top-s)*uH,(s-bot)*uH)); col=mix(col,vec3(.985,.965,.92),rim); float ln=smoothstep(.022,.010,abs(min((top-s),(s-bot))*uH-.085)); col=mix(col,ink,ln*.9); col*=.965+.07*noise(v*22.); o=vec4(col*uAmb,al); }`;
// what's up there: art, size, height, phase, laps, spin, colours
const RIDERS = [
  ['farm12', 3.5, 0.8, 0.1, 1.0, 0.25, '#ff6b4a', '#fbf6ea'],
  ['cow5', 2.0, 0.48, 0.45, 1.35, 0.9, '#fbf6ea', 0],
  ['bike9', 1.75, 0.64, 0.75, 1.2, 0.5, '#ffc21c', '#fbf6ea'],
  ['cow18', 1.5, 0.3, 0.92, 1.6, -1.1, '#f2a58f', 0],
  ['umbrella14', 1.6, 0.9, 0.55, 1.1, -0.8, '#ff6b4a', 0],
  ['chair7', 1.4, 0.4, 0.2, 1.5, 1.4, '#ffc21c', 0],
  ['horse14', 2.3, 0.7, 0.36, 1.15, -0.35, '#fbf6ea', '#f2a58f'],
  ['clock14', 1.3, 0.55, 0.02, 1.3, 1.0, '#ffc21c', 0],
  ['lamp2', 0.62, 0.22, 0.62, 1.7, -1.6, '#fbf6ea', 0],
  ['book8', 1.6, 0.95, 0.86, 1, 0.6, '#ff6b4a', '#fbf6ea'],
  ['farm18', 2.0, 0.16, 0.3, 1.8, -0.7, '#ffc21c', '#fbf6ea'],
  ['tea2', 1.1, 0.36, 0.78, 1.5, 1.2, '#8fb6ff', 0],
];

export class Storm extends PaperScene {
  static art = [
    ...new Set(RIDERS.map((r) => r[0])),
    'balloon2',
    'cloud1_1',
    'cloud1_0',
    'cloud1_3',
    'cloud3',
    'cloud5',
    'cloud6',
    'swan3',
    'swan5',
  ];
  static moon = (tall) => (tall ? { x: 0, y: 0.95, r: 1.72 } : { x: 0, y: 0.55, r: 2.55 });
  build() {
    this.clear();
    const { W, tall, s } = this,
      k = (this.k = tall ? 0.66 : 1);
    this.bg = backdrop(this.w, { a: '#8fe0cb', b: '#5cc3b1', per: 0.17, lo: 0.04, hi: 0.62, r: [-5, 6], ang: -0.1 });
    s.add(this.bg);
    this.cl = (
      tall
        ? [
            ['cloud5', -0.9, 0.4, 4.2, -9],
            ['cloud6', 1.0, 1.9, 5.0, -8],
            ['cloud1_1', 0.7, -1.4, 5, -10],
          ]
        : [
            ['cloud6', 1.0, 2.7, 6.4, -9],
            ['cloud5', -0.86, -0.5, 4.6, -8],
            ['cloud1_1', 0.78, -1.0, 6.0, -10],
            ['cloud3', -0.18, 0.1, 3.2, -11],
          ]
    ).map(([n, x, y, w, z], i) => {
      const g = this.cut(n, w * (tall ? 0.8 : 1), { fill: '#fbf6ea', gap: 0.8, dark: 0.28, shade: '#0c3a3c' });
      g.x0 = this.fx(x, z);
      g.y0 = y;
      g.z0 = z;
      this.order(g, 2 + i);
      return g;
    });
    // clouds that go by on the way up
    this.up = [...Array(9)].map((_, i) => {
      const n = ['cloud5', 'cloud1_0', 'cloud3', 'cloud1_3', 'cloud6'][i % 5],
        z = -7 + i * 1.15,
        g = this.cut(n, (3.4 + ((i * 1.7) % 3)) * (tall ? 0.8 : 1.25), {
          fill: '#fbf6ea',
          gap: 0.9,
          dark: 0.26,
          shade: '#0c3a3c',
        });
      g.x0 = this.fx(((i * 0.618) % 1) * 2.2 - 1.1, z);
      g.y0 = 7 + i * 2.5;
      g.z0 = z;
      this.order(g, z > -1 ? 78 + i : 30 + i * 0.1);
      return g;
    });
    this.wheat = [
      this.strip({ z: -5.5, y: -3.2, amp: 0.5, len: 2.3, a: '#f7c948', b: '#e39a1c', ink: '#3a2408', shade: '#0c3a3c', ord: 12 }),
      this.strip({
        z: -0.5,
        y: -4.35,
        amp: 0.5,
        len: 2.9,
        a: '#f5b82e',
        b: '#cf7f12',
        ink: '#3a2408',
        shade: '#3a2408',
        ord: 60,
      }),
      this.strip({ z: 2.2, y: -4.9, amp: 0.45, len: 3.6, a: '#eea21f', b: '#b9680c', ink: '#3a2408', shade: '#3a2408', ord: 64 }),
    ];
    // the cyclone
    const n = (this.n = 11),
      H = (this.H = tall ? 9.6 : 9.4);
    this.base = -4.2;
    this.prof = (h) => (tall ? 0.3 : 0.42) + (tall ? 1.55 : 3.0) * Math.pow(h, 1.35) + 0.22 * Math.sin(h * 9);
    this.rings = [];
    for (let i = 0; i < n; i++) {
      const h0 = i / n,
        h1 = (i + 1.25) / n,
        r1 = this.prof(h0),
        r2 = this.prof(h1) * 1.05,
        hh = (h1 - h0) * H,
        K = 0.23,
        ex = Math.max(r1, r2),
        sy = hh + ex * K * 2;
      const mk = (front, shadow) => {
        const g = new T.PlaneGeometry(ex * 2.04, sy);
        const m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            glslVersion: T.GLSL3,
            transparent: true,
            depthTest: false,
            depthWrite: false,
            vertexShader:
              'out vec2 v; uniform vec2 uC; void main(){ v=position.xy+uC; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: RING,
            uniforms: {
              ...this.w,
              uC: { value: new T.Vector2(0, hh / 2) },
              uA: { value: col('#fbf6ea') },
              uB: { value: col('#9ad8cf') },
              uR1: { value: r1 },
              uR2: { value: r2 },
              uH: { value: hh },
              uK: { value: K },
              uFront: { value: front },
              uSpin: { value: 0 },
              uSeed: { value: i * 3.7 },
              uShadow: { value: shadow },
            },
          }),
        );
        m.frustumCulled = false;
        s.add(m);
        return m;
      };
      const r = { b: mk(0, 0), sh: mk(1, 1), f: mk(1, 0), h0, hh, i };
      r.b.renderOrder = 20 + i * 0.1;
      r.sh.renderOrder = 32 + i * 0.5;
      r.f.renderOrder = 32.2 + i * 0.5;
      this.rings.push(r);
    }
    this.rid = RIDERS.map(([a, w, h, ph, lap, sp, f, f2]) => {
      const g = this.cut(a, w * k, { fill: f, fill2: f2 || f, gap: 0.7, dark: 0.34, shade: '#0c3a3c' });
      Object.assign(g, { h, ph, lap, sp });
      return g;
    });
    this.me = this.tobi(tall ? 1.0 : 1.22, { w: 3.5, h: 3.7, cy: 1.32 });
    this.moon = Storm.moon(tall);
    const bw = this.moon.r * 2 * 1.02;
    this.bal = this.cut('balloon2', bw, {
      fill: '#ff5a3c',
      fill2: '#ffc21c',
      grad: [0.2, 0.75],
      gap: 1,
      dark: 0.3,
      shade: '#0c3a3c',
      at: [0.5, 0.588],
    });
    this.order(this.bal, 50);
    this.rp = this.rope(0.035);
    this.rp.renderOrder = 51;
    this.bird = [
      ['swan3', 1.0],
      ['swan5', 0.9],
      ['swan3', 0.8],
    ].map(([n, w], i) => {
      const g = this.cut(n, w * k, { fill: '#fbf6ea', gap: 0.5, dark: 0.25 });
      this.order(g, 70 + i);
      return g;
    });
    const f = { color: '#0d3b44', gap: 0.32, dark: 0.2, shade: '#0c3a3c' };
    this.t1 = this.say(tall ? 'Then the\nweather got\ninvolved.' : 'Then the\nweather got\ninvolved.', {
      ...f,
      size: tall ? 0.72 : 1.26,
      fit: tall ? W - 0.75 : W * 0.42,
      plate: tall ? '#fbf6ea' : 0,
      wt: 800,
      st: tall ? 87.5 : 100,
      p: [-W / 2 + (tall ? 0.36 : 0.95), tall ? 4.05 : 3.9, 0],
    });
  }
  frame(p, t) {
    const st = this.tick(t),
      { tall, W, k } = this,
      H = this.H,
      sx = tall ? 0.1 : W * 0.185,
      rise = ss(0.52, 0.98, p),
      climb = rise * rise * 26 * 0.5 + rise * 13 * 0.5,
      cy = -climb * 1.25,
      spin = t * 0.9 + p * 5;
    const off = (h) => Math.sin(t * 1.5 - h * 4.2) * (0.18 + h * 0.65) * (tall ? 0.55 : 1) + Math.sin(h * 3 + 1) * 0.3,
      X = (h) => sx + off(h),
      Y = (h) => this.base + h * H + cy;
    this.bg.u.uOff.value.set(0, climb * 0.25);
    const dusk = ss(0.72, 1, p);
    this.bg.u.a.value.copy(col('#8fe0cb')).lerp(col('#2f8f97'), dusk);
    this.bg.u.b.value.copy(col('#5cc3b1')).lerp(col('#155a6b'), dusk);
    this.cl.forEach((g, i) => {
      g.position.set(g.x0 + Math.sin(t * 0.3 + i) * 0.4, g.y0 + cy * 0.5, g.z0);
    });
    this.up.forEach((g, i) => {
      g.visible = p > 0.5;
      g.position.set(g.x0 + Math.sin(t * 0.4 + i) * 0.25, g.y0 - climb * (1.35 + i * 0.05), g.z0);
    });
    this.wheat.forEach((w, i) =>
      w.set(w.y + cy * (1 + i * 0.14), t * (0.9 + i * 0.5) + Math.sin(t * 1.3 + i) * 0.5, 1 + 0.2 * Math.sin(t * 2 + i)),
    );
    for (const r of this.rings) {
      const x = X(r.h0 + 0.05),
        y = Y(r.h0);
      for (const m of [r.b, r.f, r.sh]) {
        m.position.set(x, y + r.hh / 2, -1.5 + (m === r.sh ? 0 : 0));
        m.material.uniforms.uSpin.value = (-Math.floor(spin * 12) / 12) * (3.4 - r.h0 * 1.9);
        m.rotation.z = 0.05 * Math.sin(t * 1.9 - r.i * 0.6);
      }
      r.sh.position.x += 0.1;
      r.sh.position.y -= 0.22;
    }
    const orbit = (h, a) => {
      const R = this.prof(h) + 0.75 * k + 0.35;
      return [X(h) + Math.cos(a) * R, Y(h) + Math.sin(a) * -R * 0.24, Math.sin(a)];
    };
    this.rid.forEach((g, i) => {
      const a = (g.ph + t * 0.085 * g.lap + p * 1.35 * g.lap) * TAU,
        [x, y, z] = orbit(g.h, a),
        f = z > 0,
        sc = 1 + z * 0.24;
      g.position.set(x, y + 0.12 * Math.sin(t * 2 + i), -1.4 + z * 1.6);
      g.scale.setScalar(sc);
      g.rotation.set(0, 0.5 * Math.sin(t * 1.1 + i), g.sp * Math.sin(t * 0.8 + i * 2) * 0.8 + g.sp * 0.3);
      this.order(g, f ? 44 + z * 4 + i * 0.01 : 14 + z * 3 + i * 0.01);
      g.u.uFog.value.copy(this.bg.u.b.value);
      g.u.uFogA.value = f ? 0 : 0.3;
    });
    // Tobi: caught in it, then hanging on to something better
    const m = this.me,
      tq = Math.floor(t * 12) / 12,
      grab = ss(0.46, 0.56, p),
      a = (0.3 + p * 2.05 + t * 0.02) * TAU,
      [ox, oy, oz] = orbit(0.5, a),
      b = this.bal,
      mo = this.moon,
      bx = lerp(W * 0.75, mo.x, outCub(ss(0.4, 0.58, p))) + (1 - ss(0.9, 1, p)) * 0.22 * Math.sin(t * 0.9),
      by = lerp(tall ? 3.2 : 4.4, mo.y, ss(0.56, 0.92, p)) + (1 - ss(0.9, 1, p)) * 0.14 * Math.sin(t * 1.3),
      bot = by - mo.r * 1.6;
    b.visible = p > 0.38;
    b.position.set(bx, by, 0);
    b.rotation.z = (1 - ss(0.88, 0.98, p)) * (0.06 * Math.sin(t * 0.9 + 1) + (1 - ss(0.5, 0.6, p)) * 0.16);
    const swing = (1 - ss(0.92, 1, p)) * (0.32 * Math.sin(t * 1.5) * (1 - rise * 0.5)),
      len = tall ? 0.75 : 0.55,
      hx = bx + Math.sin(swing) * len,
      hy = bot - Math.cos(swing) * len,
      sc = m.k;
    this.rp.visible = p > 0.38;
    this.rp.set(bx, bot + 0.12, hx, hy - 0.1);
    if (grab < 0.5) {
      this.ink(M.tumble(tq * 0.8 + p * 4), 0.4 * Math.sin(tq + p * 6), st);
      m.position.set(ox, oy - 1.2 * sc, 0);
      m.rotation.z = 0.5 * Math.sin(t * 1.4 + p * 9);
      m.scale.setScalar(1 + oz * 0.16);
      this.order(m, oz > -0.15 ? 49 : 15);
    } else {
      this.ink(M.hang(tq * 0.55), 0.25 * Math.sin(t * 0.7), st);
      const q = outBack(ss(0.51, 0.57, p));
      m.position.set(lerp(ox, hx, q), lerp(oy - 1.2 * sc, hy - 1.96 * sc, q), 0.1);
      m.rotation.z = swing * 0.8;
      m.scale.setScalar(1);
      this.order(m, 52);
    }
    this.bird.forEach((g, i) => {
      const c = ss(0.6, 0.94, p) * 1.5 - i * 0.16;
      g.visible = c > 0 && c < 1;
      g.position.set(lerp(-W * 0.65, W * 0.65, c), -1.6 + i * 1.5 + Math.sin(c * 6 + i) * 0.7, 1);
      g.scale.set(1, 0.8 + 0.2 * Math.sin(t * 8 + i), 1);
      g.rotation.z = 0.2 * Math.cos(c * 6 + i);
    });
    pop(this.t1, p, { from: 0.07, to: 0.18, out: 0.38, outTo: 0.45 });
    for (const w of this.t1.words) {
      w.face.renderOrder = 82;
      w.shade.renderOrder = 81;
    }
  }
}

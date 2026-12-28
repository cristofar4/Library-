// Open water, painted flats on rollers, a whale that is bigger than its book.
import * as T from '../../vendor/three.module.min.js';
import { PaperScene, lerp, cl, ss, TAU, rnd, outBack, inCub, outCub } from './scene.js';
import { DIST, col, backdrop, pop } from './paper.js';
import * as M from '../moves.js';
import { realMat, inkMat } from '../tobi.js';

export function bookBoat(P) {
  // an open book, lying flat: two leaves of pages curving up from the gutter, red boards beneath
  const g = new T.Group(),
    mk = (fn, nx, nz, tint, real, ink) => {
      const pos = [],
        idx = [],
        col = [];
      for (let i = 0; i <= nx; i++)
        for (let j = 0; j <= nz; j++) {
          const p = fn(i / nx, j / nz);
          pos.push(...p);
          col.push(...tint(i / nx, j / nz).map((v) => v * 255));
          if (i < nx && j < nz) {
            const k = i * (nz + 1) + j;
            idx.push(k, k + 1, k + nz + 1, k + 1, k + nz + 2, k + nz + 1);
          }
        }
      const b = new T.BufferGeometry();
      b.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      b.setAttribute('tint', new T.BufferAttribute(new Uint8Array(col), 4, true));
      b.setIndex(idx);
      b.computeVertexNormals();
      const m = new T.Mesh(b, ink);
      m.userData = { real, ink };
      g.add(m);
      return m;
    };
  const L = 1.55,
    D = 0.82,
    prof = (u) => 0.02 + 0.4 * Math.pow(Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5), 0.6) - 0.2 * u * u,
    lines = (u, v) => {
      const row = Math.floor(v * 15),
        on = v > 0.1 && v < 0.92 && u > 0.12 && u < 0.9 && (v * 15) % 1 > 0.42;
      return on ? [0.1, 0.09, 0.12, 0.92] : [0.985, 0.965, 0.92, 1];
    };
  const paper = inkMat('#fff', 0.12),
    red = inkMat('#fff', 0.08),
    side = inkMat('#fff', 0.0),
    rp = realMat({ roughness: 0.9, side: T.DoubleSide }),
    rr = realMat({ roughness: 0.6, side: T.DoubleSide });
  for (const s of [-1, 1]) {
    mk(
      (u, v) => [s * u * L, prof(u), (v - 0.5) * 2 * D],
      26,
      60,
      (u, v) => lines(u, v),
      rp,
      paper,
    );
    mk(
      (u, v) => [s * u * L, lerp(prof(u), -0.1, v), D],
      20,
      14,
      (u, v) => ((v * 7) % 1 > 0.5 ? [0.3, 0.26, 0.28, 1] : [0.985, 0.965, 0.92, 1]),
      rp,
      side,
    );
    mk(
      (u, v) => [s * u * L, lerp(-0.1, prof(u), v), -D],
      20,
      2,
      () => [0.95, 0.92, 0.85, 1],
      rp,
      side,
    );
    mk(
      (u, v) => [s * L, lerp(prof(1), -0.1, v), (0.5 - v * 0 - u) * 2 * D],
      4,
      14,
      (u, v) => ((v * 7) % 1 > 0.5 ? [0.3, 0.26, 0.28, 1] : [0.985, 0.965, 0.92, 1]),
      rp,
      side,
    );
    mk(
      (u, v) => [s * u * (L + 0.1), -0.11 - 0.1 * (1 - u) ** 2 + 0.05 * u, (v - 0.5) * 2 * (D + 0.1)],
      10,
      2,
      () => [0.886, 0.149, 0.122, 1],
      rr,
      red,
    );
    mk(
      (u, v) => [s * u * (L + 0.1), -0.11 - 0.1 * (1 - u) ** 2 + 0.05 * u - 0.07 * v, D + 0.1],
      10,
      1,
      () => [0.7, 0.09, 0.08, 1],
      rr,
      red,
    );
  }
  return g;
}
export class Sea extends PaperScene {
  static art = [
    'whale1',
    'whale10',
    'hokusai15',
    'ship3',
    'gull0',
    'gull1',
    'cloud1_1',
    'cloud1_0',
    'cloud3',
    'cloud5',
    'octopus1',
    'moon9',
  ];
  build() {
    this.clear();
    const { W, tall, s } = this,
      k = tall ? 0.62 : 1;
    this.bg = backdrop(this.w, { a: '#ff8b73', b: '#ffb49b', per: 0.15, lo: 0, hi: 0.85, r: [-3, 5.5] });
    s.add(this.bg);
    this.waves = [];
    const wave = (z, y, amp, len, a, b, sp) =>
      this.waves.push(this.strip({ z, y, amp, len, a, b, sp, ord: [10, 20, 30, 50, 60, 70][this.waves.length] }));
    this.sun = this.cut('moon9', tall ? 2.6 : 3.7, {
      mode: 1,
      fill: '#fbf6ea',
      gap: 0.5,
      dark: 0.22,
      p: [tall ? 0.85 : 4.7, tall ? 2.0 : 2.0, -16],
    });
    this.cl = (
      tall
        ? [
            ['cloud1_1', -2.6, 1.25, 6.4, -14],
            ['cloud1_0', 3.0, 0.55, 6.0, -12],
            ['cloud3', 3.4, 5.5, 3.4, -15],
          ]
        : [
            ['cloud1_1', -9.5, 0.9, 6.8, -14],
            ['cloud1_0', 9.2, 4.6, 5.8, -12],
            ['cloud3', 3.6, 5.2, 3.4, -15],
          ]
    ).map(([n, x, y, w, z]) => {
      const g = this.cut(n, w * (tall ? 0.72 : 1), { fill: '#fbf6ea', gap: 0.7, dark: 0.25, p: [x, y, z] });
      g.x0 = g.position.x;
      return g;
    });
    this.ship = this.cut('ship3', 2.3 * (tall ? 0.75 : 1), { fill: '#fbf6ea', at: [0.5, 0.06], gap: 0.5, dark: 0.25 });
    wave(-9, -0.6, 0.55, 2.6, '#6f86e8', '#4760d0', 0.1);
    wave(-6.5, -1.15, 0.7, 3.4, '#4b63da', '#2f47bd', -0.16);
    this.w1 = this.cut('whale10', tall ? 5.6 : 9.2, { fill: '#cfd6f4', fill2: '#8fa0e6', gap: 0.9, dark: 0.4, reg: 4 });
    wave(-4, -1.95, 0.85, 3.9, '#3450cf', '#2036a4', 0.22);
    this.big = this.cut('whale1', tall ? 4.9 : 6.7, {
      fill: '#ffffff',
      fill2: '#b9c4f1',
      grad: [0.1, 0.7],
      gap: 1.2,
      dark: 0.42,
      reg: 4,
      at: [0.5, 0],
    });
    this.hok = this.cut('hokusai15', tall ? 4.6 : 6.6, { mode: 1, gap: 0.9, dark: 0.4, at: [0.5, 0] });
    wave(-2, -2.5, 0.8, 4.4, '#2743c4', '#182c92', -0.3);
    this.me = this.tobi(tall ? 0.92 : 1.22, { w: 4.1, h: 3.4, cy: 0.95 });
    this.boat = bookBoat();
    this.oars = [-1, 1].map(() => {
      const g = new T.Group(),
        m = new T.Mesh(this.x.P.pencil, inkMat('#fff', 0.04));
      m.scale.set(1.25, 3.4, 1.25);
      m.rotation.z = Math.PI;
      m.position.y = -0.42;
      g.add(m);
      return g;
    });
    wave(1, -3.05, 0.72, 5.2, '#1d37b3', '#14257f', 0.42);
    wave(3.5, -3.9, 0.6, 6, '#182e9b', '#101d68', -0.55);
    this.gulls = (
      tall
        ? [
            ['gull0', -1.55, 0.55, 1.2],
            ['gull1', 1.6, 1.35, 0.95],
          ]
        : [
            ['gull0', 7.0, 2.7, 1.6],
            ['gull1', 1.4, 3.3, 1.15],
            ['gull0', -6.7, -0.1, 1.1],
          ]
    ).map(([n, x, y, w]) => {
      const g = this.cut(n, w * (tall ? 0.8 : 1), { fill: '#fbf6ea', gap: 0.5, dark: 0.25, at: [0.5, 0.5] });
      g.x0 = x;
      g.y0 = y;
      const l = new T.Mesh(
        new T.PlaneGeometry(0.022, 9),
        new T.MeshBasicMaterial({ color: 0x141217, transparent: true, opacity: 0.75, depthTest: false }),
      );
      l.position.y = 4.55;
      g.add(l);
      return g;
    });
    // jaws
    this.jaw = [1, -1].map((q) => {
      const n = tall ? 7 : 13,
        iw = 1400,
        ih = 900,
        t = this.x.paper.draw(iw, ih, (c) => {
          c.fillStyle = '#fff';
          c.fillRect(0, 0, iw, ih);
        });
      const m = new T.Mesh(
        new T.PlaneGeometry(W * 1.16, 8.6),
        new T.ShaderMaterial({
          glslVersion: T.GLSL3,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: { ...this.w, uQ: { value: q }, uN: { value: n }, uSz: { value: new T.Vector2(W * 1.16, 8.6) } },
          vertexShader:
            'out vec2 v; uniform vec2 uSz; void main(){ v=(uv-.5)*uSz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform float uQ,uN,uStep; uniform vec2 uSz; float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){ float y=v.y*uQ+uSz.y*.5; float arc=.55*(1.-pow(abs(v.x)/(uSz.x*.5),2.)); y-=arc*-1.*-1.; float s=v.x/uSz.x*uN; float id=floor(s),f=fract(s)-.5; float hgt=.95+.35*hash(vec2(id,uQ)); float tooth=(1.-pow(abs(f)*2.,2.2))*hgt; 
       float gum=y-1.25-.08*sin(v.x*3.+uQ); float dT=y-(1.25-tooth); float aa=fwidth(y)*1.2; float inT=smoothstep(-aa,aa,dT)*step(abs(f),.46); float inG=smoothstep(-aa,aa,gum); float a=max(inT,inG); if(a<.01){ float sh=smoothstep(-.5,.3,dT)*.4; if(sh<.01)discard; o=vec4(0.,0.,.05,sh); return; }
       vec3 cream=vec3(.985,.965,.90), ink=vec3(.075,.065,.085); vec3 c=cream; float e=smoothstep(.07,.03,abs(dT))+smoothstep(.045,.02,.46/uN*uSz.x-abs(f)/uN*uSz.x); float hat=smoothstep(.10,.34,f)*.75; float l=smoothstep(hat+.2,hat-.2,abs(fract((y*1.0+v.x*.5)/.10)-.5)*2.); c=mix(c,ink,max(clamp(e,0.,1.),l*step(.05,hat)));
       vec3 g=vec3(.055,.045,.07); float q=(y+.35*noise(vec2(v.x*.8,y*.8)))/.17; float th=.42*smoothstep(4.6,1.3,y)*(.5+noise(vec2(v.x*1.3,y))); float gl=smoothstep(th+.16,th-.16,abs(fract(q)-.5)*2.); g=mix(g,vec3(.44,.50,.80),gl*.8); g=mix(g,ink,smoothstep(.10,.03,abs(gum))); c=mix(c,g,inG); o=vec4(c,1.); }`,
        }),
      );
      m.frustumCulled = false;
      s.add(m);
      return m;
    });
    const f = { color: '#141a5c', gap: 0.3, dark: 0.2 };
    this.t1 = this.say('Page forty\nwas wet.', {
      ...f,
      size: tall ? 0.95 : 1.5,
      fit: W - 0.75,
      wt: 800,
      st: tall ? 87.5 : 100,
      p: tall ? [-W / 2 + 0.36, 4.0, 0] : [-W / 2 + 0.95, 3.45, 0],
    });
    this.t2 = this.say(tall ? 'Nobody told him\nabout the whale.' : 'Nobody told him\nabout the whale.', {
      ...f,
      size: tall ? 0.6 : 1.12,
      fit: W - 0.75,
      wt: 900,
      st: tall ? 87.5 : 100,
      p: tall ? [-W / 2 + 0.36, 4.05, 0] : [-W / 2 + 0.95, 3.85, 0],
    });
  }
  frame(p, t) {
    const st = this.tick(t),
      { tall, W } = this,
      rough = lerp(0.6, 1.5, ss(0.2, 0.8, p)),
      lift = outCub(ss(0, 0.12, p));
    let n = 0;
    this.bg.renderOrder = -100;
    this.sun.position.y = (tall ? 2.0 : 2.1) - p * 1.2;
    this.sun.rotation.z = 0.04 * Math.sin(t * 0.4);
    this.order(this.sun, 1);
    this.cl.forEach((g, i) => {
      g.position.x = g.x0 + Math.sin(t * 0.12 + i * 2) * 0.5 - p * (1 + i);
      this.order(g, 2 + i);
    });
    const W0 = this.waves,
      yy = (w, i) => w.y - (1 - lift) * (2.2 + i) + Math.sin(t * (0.8 + i * 0.07) + i * 1.9) * 0.16 * rough;
    W0.forEach((w, i) =>
      w.set(
        yy(w, i),
        Math.sin(t * 0.55 * (i % 2 ? 1 : 1.2) + i) * 0.55 * rough + p * 9 * w.sp + t * w.sp * 0.55,
        lerp(0.8, 1.25, ss(0.3, 0.8, p)),
      ),
    );
    this.ship.position.set((tall ? 1.05 : 2.6) - p * (tall ? 2.6 : 6) + 1.2, yy(W0[0], 0) + 0.15 + (1 - lift) * -0.5, -7.6);
    this.ship.rotation.z = 0.07 * Math.sin(t * 0.9) * rough;
    this.order(this.ship, 15);
    // the whale passes underneath first, then comes up properly
    const a = ss(0.26, 0.56, p),
      w1 = this.w1;
    w1.visible = a > 0 && a < 1;
    w1.position.set(lerp(W * 0.95, -W * 0.95, a), -2.2 + Math.sin(a * Math.PI) * (tall ? 1.5 : 2.2) + 0.1 * Math.sin(t), -5);
    w1.rotation.z = lerp(-0.28, 0.3, a);
    this.order(w1, 25);
    const b = outBack(ss(0.6, 0.76, p)),
      big = this.big;
    big.visible = p > 0.59;
    const eat = inCub(ss(0.8, 0.93, p));
    big.position.set(
      tall ? 0.35 : 4.7 - eat * 2.6,
      -10.6 + b * (tall ? 6.0 : 5.6) + 0.12 * Math.sin(t * 1.4) + eat * 1.5,
      -2.8 + eat * 6,
    );
    big.rotation.z = 0.16 - b * 0.1 + 0.025 * Math.sin(t * 1.1) + eat * 0.25;
    big.scale.setScalar(1 + eat * 0.9);
    this.order(big, 40);
    const h = this.hok;
    h.position.set(
      (tall ? -W * 0.46 : -W * 0.43) - (1 - lift) * 4 + 0.4 * Math.sin(t * 0.6) + ss(0.55, 0.8, p) * -5,
      (tall ? -3.9 : -4.6) + 0.22 * Math.sin(t * 0.8),
      -2.4,
    );
    h.rotation.z = 0.02 * Math.sin(t * 0.8);
    this.order(h, 45);
    // the boat rides wave five
    const w = W0[3],
      bx = tall ? lerp(0.2, -0.25, ss(0.55, 0.8, p)) : lerp(3.4, -1.7, ss(0.5, 0.74, p)),
      tq = Math.floor(t * 12) / 12,
      by = yy(w, 3) + (tall ? 0.62 : 0.72) + 0.22 * Math.sin(t * 1.5 + 1) * rough,
      roll = 0.1 * Math.sin(t * 1.5 + 2) * rough + ss(0.62, 0.78, p) * 0.22,
      f = (tq * 0.55 + p * 6) % 1,
      scared = ss(0.6, 0.68, p);
    const ps =
      scared > 0.5
        ? {
            ...M.row(f),
            ...{ mouth: [0.9, 0.6, -0.3], lid: 0, pupil: 0.18, brow: [1, 0.3], look: [0.7, 0.8], head: [-0.4, 0.62, 0] },
          }
        : M.row(f, { look: [0, 0] });
    const hands = [ps.hl, ps.hr];
    this.oars.forEach((o, i) => {
      const q = i ? 1 : -1;
      o.position.set(hands[i][0] + q * 0.1, hands[i][1], hands[i][2]);
      o.rotation.set(0.35 * Math.cos(f * TAU) - 0.1, 0, q * (0.95 + 0.2 * Math.sin(f * TAU)));
    });
    this.boat.position.set(0, 0.06, 0.12);
    const m = this.me,
      splash = 1 - ss(0, 0.1, p);
    this.ink(ps, tall ? 0.38 : 0.52, st, { with: [this.boat, ...this.oars], print: { border: 0.05 } });
    m.position.set(bx, by + splash * 6 + eat * 0.4, -0.8);
    m.rotation.z = roll + splash * 0.5;
    m.scale.setScalar(1 - eat * 0.35);
    this.order(m, 55);
    this.gulls.forEach((g, i) => {
      g.position.set(
        g.x0 + Math.sin(t * 0.5 + i * 2.2) * 0.5,
        g.y0 + Math.sin(t * 1.1 + i * 1.7) * 0.28 + (1 - lift) * 5 + ss(0.62, 0.72, p) * 6,
        1 + i * 0.1,
      );
      g.rotation.z = 0.14 * Math.sin(t * 1.1 + i);
      g.scale.y = 1 + 0.1 * Math.sin(t * 5 + i * 2);
      this.order(g, 75 + i * 2);
      g.children.at(-1).renderOrder = 74;
    });
    const j = ss(0.84, 0.97, p),
      jj = j < 1 ? j * j * (2.2 - 1.2 * j) : 1;
    this.jaw.forEach((q, i) => {
      const s = i ? -1 : 1;
      q.visible = p > 0.82;
      q.position.set(0, s * lerp(10.2, 3.38, jj), 2);
      q.scale.setScalar((DIST - 2) / DIST);
      q.renderOrder = 90 + i;
    });
    pop(this.t1, p, { from: 0.08, to: 0.19, out: 0.38, outTo: 0.45 });
    pop(this.t2, p, { from: 0.6, to: 0.72, out: 0.82, outTo: 0.87 });
    for (const g of [this.t1, this.t2])
      for (const w of g.words) {
        w.face.renderOrder = 82;
        w.shade.renderOrder = 81;
      }
  }
}

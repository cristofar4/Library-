// All the way up, where it is finally quiet. Then: the loudest thing in the building.
import * as T from '../../vendor/three.module.min.js';
import { PaperScene, lerp, cl, ss, TAU, rnd, outBack, inCub, outCub } from './scene.js';
import { DIST, col, backdrop, pop, font } from './paper.js';
import { Storm } from './storm.js';
import * as M from '../moves.js';

const BURST = [
  ['queen15', 3.0, 0.1, 0],
  ['hare12', 2.6, 2.75, '#ffc21c'],
  ['rabbit0', 2.3, 3.9, '#fbf6ea'],
  ['whale10', 4.8, 5.45, '#6f86e8'],
  ['tiger3', 2.7, 1.85, 0],
  ['cow5', 2.0, 4.65, '#fbf6ea'],
  ['bike9', 1.9, 0.95, '#ff6b4a'],
  ['octopus1', 2.4, 2.3, '#ff6b4a'],
  ['parrot8', 1.3, 1.45, '#3fd0a0'],
  ['key15', 0.8, 0.55, '#ffc21c'],
  ['cards3', 1.0, 5.0, 0],
  ['cards14', 1.0, 3.4, 0],
  ['tea1', 1.4, 5.9, '#8fd0e6'],
  ['farm12', 2.5, 4.25, '#ff6b4a'],
  ['clock14', 1.3, 3.15, '#ffc21c'],
  ['bat11', 1.7, 2.05, '#b9a2e8'],
];
export class Moon extends PaperScene {
  static art = [...new Set(BURST.map((b) => b[0])), 'moon8', 'moon9'];
  build() {
    this.clear();
    const { W, tall, s } = this;
    this.m0 = Storm.moon(tall);
    this.m1 = tall ? { x: 0.15, y: -2.55, r: 2.75 } : { x: 2.7, y: -2.95, r: 4.15 };
    this.m2 = tall ? { x: 0, y: -4.35, r: 2.35 } : { x: 0, y: -4.75, r: 3.05 };
    this.bg = backdrop(this.w, { a: '#0e0d11', b: '#34323b', per: 0.16, lo: 0.02, hi: 0.26, r: [6, -6] });
    s.add(this.bg);
    this.rays = backdrop(this.w, {
      a: '#e2261f',
      b: '#a80f1c',
      kind: 2,
      per: 1 / 34,
      lo: 0.5,
      hi: 0.5,
      c: [this.m2.x, this.m2.y + this.m2.r + (tall ? 1.7 : 2.1)],
      r: [0.3, 14],
    });
    this.rays.renderOrder = -9e5;
    s.add(this.rays);
    const r = rnd(0.77),
      st = new Float32Array(260 * 3),
      sz = new Float32Array(260);
    for (let i = 0; i < 260; i++) {
      st.set([this.fx(r() * 2 - 1, -14), ((r() * 2 - 1) * 5 * (DIST + 14)) / DIST, -14], i * 3);
      sz[i] = r();
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(st, 3));
    g.setAttribute('s', new T.BufferAttribute(sz, 1));
    this.stars = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { uT: { value: 0 }, uPx: { value: this.x.pxu }, uA: { value: 1 } },
        vertexShader:
          'attribute float s; varying float q; uniform float uT,uPx; void main(){ q=.55+.45*sin(uT*(1.+s*3.)+s*40.); gl_PointSize=uPx*(.02+.055*s*s*s)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying float q; uniform float uA; void main(){ vec2 p=abs(gl_PointCoord-.5)*2.; float d=p.x*p.y*9.+max(p.x,p.y)*.9; if(d>1.)discard; gl_FragColor=vec4(.98,.96,.90,q*uA); }',
      }),
    );
    this.stars.renderOrder = -10;
    s.add(this.stars);
    const w = this.m1.r * 2;
    this.asleep = this.cut('moon8', w, { fill: '#fbf6ea', gap: 1, dark: 0.6, reg: 0 });
    this.awake = this.cut('moon9', w, { mode: 1, gap: 1, dark: 0.6 });
    this.order(this.asleep, 10);
    this.order(this.awake, 11);
    this.me = this.tobi(tall ? 1.0 : 1.22, { w: 3.5, h: 3.4, cy: 1.22 });
    this.book = null;
    this.fly = BURST.map(([n, w, a, f]) => {
      const g = this.cut(n, w * (tall ? 0.62 : 1), { mode: f ? 0 : 1, fill: f || '#ffffff', gap: 0.9, dark: 0.4 });
      g.a = a;
      return g;
    });
    const f = { color: '#fbf6ea', gap: 0.4, dark: 0.6, shade: '#000000' },
      lx = -W / 2 + (tall ? 0.4 : 0.98);
    this.t1 = this.say(tall ? 'It was finally\nquiet.' : 'It was\nfinally quiet.', {
      ...f,
      size: tall ? 0.6 : 0.92,
      wt: 300,
      st: 100,
      lh: 1.1,
      p: [lx, tall ? 3.9 : 2.5, 0],
    });
    this.t2 = this.say('He hated it.', {
      ...f,
      size: tall ? 0.78 : 1.4,
      fit: W - 0.8,
      wt: 800,
      st: 100,
      p: [lx, tall ? 3.9 : 2.5, 0],
    });
    // type that breathes in: eight cuts of the same word, thin to enormous
    const mk = (str, wt, st, h, fw, fill, seg) => {
      const px = 300,
        c = document.createElement('canvas').getContext('2d');
      c.font = font(px, wt, st);
      const m = c.measureText(str).width,
        pad = 60,
        iw = Math.ceil(m + pad * 2),
        ih = Math.ceil(px * 0.74 + pad * 2),
        t = this.x.paper.draw(iw, ih, (q) => {
          q.font = font(px, wt, st);
          q.fillStyle = '#fff';
          q.fillText(str, pad, ih - pad);
        });
      const wu = (fw * iw) / m,
        hu = ((wu * ih) / iw) * h;
      const g = this.x.paper.piece(t, wu, hu, iw, ih, {
        world: this.w,
        mode: 3,
        fill,
        fill2: fill,
        boil: 0,
        gap: 0.7,
        dark: 0.55,
        shade: '#000000',
        seg: 1,
      });
      g.up = ((c.measureText(str).actualBoundingBoxAscent + pad - ih / 2) * hu) / ih; // from its middle to the top of the letters
      return g;
    };
    const full = tall ? W - 0.7 : W * 0.92;
    this.sh = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const q = i / 7,
        g = mk('SHHH', 100 + 800 * q, 62.5 + 62.5 * q, 1, full * lerp(0.16, tall ? 1 : 0.56, q ** 1.4), '#fbf6ea');
      s.add(g);
      this.order(g, 80);
      return g;
    });
    this.out = (tall ? ['SHHH', 'OUT!'] : ['SHHHOUT!']).map((q, i, a) => {
      const g = mk(q, 900, 125, tall ? 1.35 : 1.75, full, '#ffc21c');
      g.yy = tall ? (i ? 1.75 : 3.65) : 2.75;
      s.add(g);
      this.order(g, 90 + i);
      return g;
    });
    this.drop = Math.max(0, this.out[0].yy + this.out[0].up - this.x.lid);
  }
  frame(p, t) {
    const st = this.tick(t),
      { tall, W } = this,
      a = ss(0.125, 0.215, p),
      m0 = this.m0,
      m1 = this.m1,
      back = outBack(cl((p - 0.712) / 0.035)),
      L = (o) => lerp(lerp(m0[o], m1[o], a), this.m2[o], back),
      r = L('r'),
      shout = ss(0.715, 0.73, p),
      boom = cl((p - 0.715) / 0.285);
    const shake = shout * (1 - ss(0.72, 0.95, p) * 0.6) * 0.1,
      jx = Math.sin(st * 9.7) * shake,
      jy = Math.cos(st * 7.1) * shake;
    this.s.position.set(jx, jy, 0);
    this.rays.visible = shout > 0;
    this.rays.u.uAng.value = 0;
    this.rays.rotation.z = 0;
    this.stars.material.uniforms.uT.value = t;
    this.stars.material.uniforms.uA.value = ss(0, 0.08, p);
    this.stars.visible = shout < 0.5;
    const wake = p > 0.705;
    for (const g of [this.asleep, this.awake]) {
      g.position.set(L('x'), L('y') + 0.05 * Math.sin(t * 0.8), -0.6);
      g.scale.setScalar((r / m1.r) * (1 + 0.05 * shout * Math.sin(st * 5)));
      g.rotation.z = -0.1 * a + 0.02 * Math.sin(t * 0.5);
    }
    this.asleep.visible = !wake;
    this.awake.visible = wake;
    // on top of the world
    const m = this.me,
      sc = m.k,
      tq = Math.floor(t * 12) / 12,
      land = ss(0.14, 0.2, p),
      top = L('y') + r + 0.05 * Math.sin(t * 0.8),
      sx = L('x') - 0.15 * (1 - back);
    let ps,
      yaw = 0.22,
      y = top - 0.42 * sc - 0.06;
    if (p < 0.19) {
      ps = M.hang(tq * 0.5, { mouth: [0.3, 0.4, 0.2] });
      y = lerp(m0.y - m0.r * 1.6 - (tall ? 0.75 : 0.55) - 1.96 * sc, top - 0.1, ss(0.125, 0.19, p));
    } else if (p < 0.43) {
      const look = Math.floor(p * 40) % 3;
      ps = M.sit(tq, {
        head: [-0.06, [0, 0.5, -0.5][look], 0],
        look: [[0, 0.6, -0.6][look], 0.1],
        mouth: [0, 0.3, p < 0.28 ? 0.55 : -0.15],
        lid: p < 0.28 ? 0.55 : 0.15,
      });
    } else if (p < 0.575) {
      const tap = Math.max(0, Math.sin(tq * 9));
      ps = M.sit(tq, {
        head: [0.1, -0.12, 0.1],
        look: [-0.3, 0.1],
        mouth: [0, 0.34, -0.75],
        brow: [-0.55, -0.4],
        ang: -0.2,
        lid: 0.38,
        hr: [0.28, 0.8, 0.34],
        hrs: 'grip',
        hl: [-0.1, 0.92, 0.4],
        hls: 'mitt',
        fl: [-0.16, 0.02 + tap * 0.12, 0.32],
        fla: [-0.5 * tap, -0.1, 0],
      });
    } else if (p < 0.715) {
      const q = ss(0.575, 0.7, p);
      ps = M.inhale(q, tq);
      y = top - 0.1;
      yaw = 0.12;
    } else {
      ps = M.shout(cl((p - 0.715) / 0.05), tq);
      y = top - 0.12;
      yaw = -0.1;
    }
    this.ink(ps, yaw, st);
    m.position.set(lerp(m0.x, sx, a), y, 0.2);
    m.rotation.z = p < 0.19 ? 0.1 * Math.sin(t * 1.5) * (1 - land) : 0;
    this.order(m, 60);
    pop(this.t1, p, { from: 0.23, to: 0.295, out: 0.39, outTo: 0.43, stag: 0.4 });
    pop(this.t2, p, { from: 0.45, to: 0.5, out: 0.565, outTo: 0.6, stag: 0.4 });
    for (const g of [this.t1, this.t2])
      for (const w of g.words) {
        w.face.renderOrder = 82;
        w.shade.renderOrder = 81;
      }
    const q = cl((p - 0.6) / 0.115),
      n = Math.min(7, Math.floor(q * 8));
    this.sh.forEach((g, i) => {
      g.visible = q > 0 && p < 0.715 && i === n;
      g.position.set((tall ? 0 : -W * 0.19) + Math.sin(st * 8.3 + i) * 0.02 * n, (tall ? 3.0 : 2.35) - this.drop, 1);
      g.scale.setScalar(1 + 0.06 * Math.sin(((q * 8) % 1) * Math.PI));
    });
    this.out.forEach((g, i) => {
      const k = cl((p - 0.715 - i * 0.012) / 0.035);
      g.visible = k > 0;
      const o = outBack(k);
      g.position.set(Math.sin(st * 9.1 + i * 2) * 0.06, g.yy - this.drop + Math.cos(st * 6.3 + i) * 0.06, 1.2);
      g.scale.set(lerp(0.3, 1, o), lerp(0.3, 1, o), 1);
      g.rotation.z = (i ? -0.02 : 0.02) + Math.sin(st * 5.1) * 0.008;
    });
    this.fly.forEach((g, i) => {
      const k = cl((boom - 0.02 - (i % 5) * 0.02) / 0.45),
        o = outCub(k);
      g.visible = k > 0;
      const ox = sx,
        oy = top + 1.6,
        R = lerp(0.6, tall ? 4.4 : 6.9 + (i % 3) * 0.7, o),
        A = g.a + boom * 0.22 * (i % 2 ? 1 : -1);
      const x = ox * (1 - o * 0.75) + Math.cos(A) * R * (tall ? 0.58 : 1.0),
        y = oy * (1 - o) - (tall ? 0.9 : 0.5) * o + Math.sin(A) * R * (tall ? 1.0 : 0.62);
      g.position.set(x, y, -0.4 + o * 1.4);
      g.scale.setScalar(lerp(0.12, 1, o));
      g.rotation.set(0, 0, (i % 2 ? 1 : -1) * (1 - o) * 4 + 0.16 * Math.sin(t * 2.4 + i));
      this.order(g, 40 + i * 0.5);
    });
  }
}

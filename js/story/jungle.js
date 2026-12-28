// Lights out. You hold the torch; everything in here has eyes.
import * as T from '../../vendor/three.module.min.js';
import { PaperScene, lerp, cl, ss, TAU, rnd, outBack, inCub, outCub } from './scene.js';
import { DIST, col, backdrop, pop } from './paper.js';
import * as M from '../moves.js';

const eyeTex = (paper, iris, slit = 0.16) =>
  paper.draw(256, 112, (c, w, h) => {
    for (const s of [0, 1]) {
      c.save();
      c.translate(64 + s * 128, 56);
      c.scale(s ? -1 : 1, 1);
      c.fillStyle = iris;
      c.beginPath();
      c.moveTo(-54, -10);
      c.quadraticCurveTo(-4, -56, 50, 12);
      c.quadraticCurveTo(6, 50, -54, -10);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.beginPath();
      c.ellipse(-14, -16, 13, 6, -0.5, 0, TAU);
      c.fill();
      c.fillStyle = '#0b0a0c';
      c.beginPath();
      c.ellipse(2, 0, 50 * slit, 23, 0.1, 0, TAU);
      c.fill();
      c.restore();
    }
  });

export class Jungle extends PaperScene {
  static art = [
    'tiger3',
    'monkey6',
    'monkey7',
    'parrot8',
    'snake13',
    'leaves1',
    'leaves7',
    'leaves8',
    'leaves11',
    'leaves12',
    'leaves15',
    'leaves18',
    'fern7',
    'elephant2',
    'beetle16',
    'beetle2',
    'bat11',
  ];
  build() {
    this.clear();
    const { W, tall, s } = this,
      k = tall ? 0.66 : 1;
    this.R = tall ? 2.05 : 3.0;
    this.w.uTorch.value.set(0, 0, this.R, 1);
    this.w.uTorchC.value.set(1.02, 0.93, 0.74);
    this.bg = backdrop(this.w, { a: '#1c7a58', b: '#0b3527', per: 0.17, lo: 0.16, hi: 0.9, r: [6, -6] });
    s.add(this.bg);
    this.all = [];
    const L = (n, fx, y, w, z, rot, f, f2, ord, o = {}) => {
      const g = this.cut(n, w * k, {
        fill: f,
        fill2: f2 || f,
        gap: 0.5 + (z + 10) * 0.05,
        dark: 0.5,
        ink: '#06120e',
        paper: o.paper || '#eaf2dc',
        at: o.at || [0.5, 0],
        mode: o.mode || 0,
        sway: 0,
      });
      g.position.set(this.fx(fx, z), y, z);
      g.rotation.z = rot;
      g.scale.x = o.flip ? -1 : 1;
      g.r0 = rot;
      g.sw = o.sw ?? 0.02;
      g.x0 = g.position.x;
      g.y0 = y;
      g.par = (z + 12) * 0.05;
      this.order(g, ord);
      this.all.push(g);
      return g;
    };
    L('leaves11', -0.74, -5.4, 5.9, -9, 0, '#2c9c6a', '#0f5a3c', 5, { sw: 0.004 });
    L('leaves11', 0.8, -5.2, 5.4, -9, 0, '#2c9c6a', '#0f5a3c', 5, { flip: 1, sw: 0.004 });
    this.ele = L('elephant2', tall ? 0.1 : 0.12, -3.1, 5.6, -7.6, 0, '#a9bdb4', '#6d8a83', 8, { sw: 0.006 });
    L('leaves15', -0.42, -4.3, 5.6, -6, 0.04, '#35b86f', '#13613f', 11);
    L('leaves15', 0.56, -4.5, 6.2, -5.4, -0.05, '#2aa35f', '#0f5a3c', 12, { flip: 1 });
    this.mon = L('monkey6', tall ? 0.52 : 0.6, tall ? 1.0 : 0.7, 4.4, -4.6, -0.08, '#ffffff', 0, 14, {
      mode: 1,
      at: [0.5, 0.5],
      sw: 0.012,
    });
    this.par = L('parrot8', tall ? -0.52 : -0.6, tall ? 2.0 : 1.3, 2.35, -4, 0.05, '#ff4a2e', '#2b6ff0', 15, {
      at: [0.5, 0.5],
      sw: 0.02,
    });
    this.par.u.uGrad.value.set(0.35, 0.75);
    L('leaves8', -0.98, 1.0, 4.5, -3, -1.9, '#45c06f', '#157a4a', 18, { sw: 0.03 });
    L('leaves8', 1.02, 1.9, 4.8, -3.2, 1.8, '#2aa35f', '#0f5a3c', 18, { flip: 1, sw: 0.03 });
    L('leaves1', 0.02, 5.6, 4.0, -3.4, 3.1, '#8fd14f', '#2f8f4a', 17, { sw: 0.03 });
    this.snk = L('snake13', tall ? 0.15 : 0.14, tall ? 2.55 : 2.35, 2.9, -2.6, 0.1, '#ffc21c', '#f2836b', 20, {
      at: [0.5, 0.5],
      sw: 0.03,
    });
    this.tig = L('tiger3', 0, 0, tall ? 5.6 : 5.3, -1.6, 0, '#ffffff', 0, 34, { mode: 1, at: [0.69, 0.3], sw: 0.01 });
    this.me = this.tobi(tall ? 1.02 : 1.28, { w: 3.6, h: 3.1, cy: 1.16, torch: true });
    L('leaves12', -0.86, -5.0, 4.2, 0.6, 0.35, '#8fd14f', '#23804a', 50, { sw: 0.03 });
    L('leaves1', 0.84, -5.6, 4.6, 0.8, -0.35, '#45c06f', '#157a4a', 51, { sw: 0.03 });
    L('fern7', -0.62, -6.0, 2.5, 2, 0.3, '#ffffff', 0, 60, { mode: 1, sw: 0.05 });
    L('fern7', 0.36, -6.4, 2.3, 2.4, -0.25, '#ffffff', 0, 61, { mode: 1, sw: 0.05 });
    L('leaves18', 1.0, -5.6, 2.7, 3, 0.5, '#ffffff', 0, 62, { mode: 1, sw: 0.05 });
    L('leaves7', -1.06, -5.4, 4.4, 3.4, -0.5, '#1c6b45', '#0c3a28', 63, { sw: 0.05 });
    this.bug = [
      ['beetle16', 0.8],
      ['beetle2', 0.55],
    ].map(([n, w], i) => {
      const g = this.cut(n, w * k, { fill: i ? '#ff5fa2' : '#3fd0c0', gap: 0.2, dark: 0.5, ink: '#06120e' });
      this.order(g, 40);
      return g;
    });
    this.bat = [0, 1, 2].map((i) => {
      const g = this.cut('bat11', (1.5 - i * 0.25) * k, { fill: '#b9a2e8', fill2: '#5c3f9c', gap: 0.6, dark: 0.4 });
      this.order(g, 42 + i);
      return g;
    });
    // eyes first, bodies later
    const ty = eyeTex(this.x.paper, '#ffd42a'),
      tg = eyeTex(this.x.paper, '#b6ff5c', 0.3),
      to = eyeTex(this.x.paper, '#ff8a1f', 0.12);
    const E = (t, w, ord) => {
      const g = this.x.paper.piece(t, w * k, (w * k * 112) / 256, 256, 112, {
        world: this.w,
        mode: 2,
        boil: 0,
        gap: 0,
        glow: 1.5,
      });
      s.add(g);
      g.renderOrder = ord;
      g.face.renderOrder = ord;
      return g;
    };
    this.eyes = [
      [this.par, 0.22, 0.98, 0.5, ty],
      [this.mon, -0.32, 1.12, 0.46, tg],
      [this.snk, -0.98, 0.72, 0.42, ty],
      [this.ele, 1.15, 3.35, 0.6, tg],
    ].map(([o, x, y, w, t]) => {
      const g = E(t, w, 45);
      g.o = o;
      g.off = [x * k, y * k];
      return g;
    });
    const r = rnd(0.41);
    for (let i = 0; i < 9; i++) {
      const g = E(i % 3 ? ty : tg, 0.3 + r() * 0.22, 44);
      g.free = [this.fx(r() * 1.8 - 0.9, -5), r() * 6.4 - 2.6];
      g.position.set(...g.free, -5);
      this.eyes.push(g);
    }
    this.eyes.forEach((g, i) => {
      g.t0 = r() * 9;
      g.ev = 2.6 + r() * 3;
    });
    this.te = E(to, 1.25, 70);
    // the beam
    const bg = new T.BufferGeometry();
    bg.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3));
    bg.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
    bg.setIndex([0, 1, 2, 0, 2, 3]);
    this.beam = new T.Mesh(
      bg,
      new T.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { uA: { value: 1 } },
        vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v; uniform float uA; void main(){ float e=smoothstep(0.,.16,v.x)*smoothstep(1.,.84,v.x); gl_FragColor=vec4(vec3(1.,.88,.55)*(.34*(1.-v.y)+.05)*e*uA,1.); }',
      }),
    );
    this.beam.frustumCulled = false;
    this.beam.renderOrder = 56;
    s.add(this.beam);
    const f = { color: '#ffd42a', gap: 0.5, dark: 0.6, shade: '#000000' };
    this.t1 = this.say(tall ? 'Something was\nreading over\nhis shoulder.' : 'Something\nwas reading\nover his\nshoulder.', {
      ...f,
      size: tall ? 0.74 : 1.36,
      fit: tall ? W - 0.8 : W * 0.385,
      wt: 800,
      st: tall ? 87.5 : 100,
      p: tall ? [-W / 2 + 0.36, 4.1, 0] : [W * 0.055, 3.1, 0],
    });
  }
  frame(p, t) {
    const st = this.tick(t),
      { tall, W } = this,
      P = this.x.ptr,
      on = P.on ?? 0,
      open = ss(0.03, 0.11, p);
    // where the light goes when nobody is holding the mouse
    const key = [
      [0, -0.55, -0.6],
      [0.14, -0.5, 1.6],
      [0.27, 0.1, 2.3],
      [0.4, 0.58, 1.2],
      [0.52, 0.1, -0.3],
      [0.6, -0.62, 0.2],
      [0.72, tall ? -0.05 : -0.36, tall ? 0.2 : 0.5],
      [1, tall ? 0 : -0.36, 0.3],
    ];
    let i = 0;
    while (i < key.length - 2 && key[i + 1][0] < p) i++;
    const q = ss(key[i][0], key[i + 1][0], p),
      ax = (lerp(key[i][1], key[i + 1][1], q) * W) / 2 + 0.22 * Math.sin(t * 1.3),
      ay = lerp(key[i][2], key[i + 1][2], q) + 0.18 * Math.sin(t * 1.7 + 1);
    const hunt = ss(0.64, 0.74, p),
      u = on * (1 - hunt),
      lx = lerp(ax, P.x, u),
      ly = lerp(ay, P.y, u);
    if (this.lx === undefined || this.x.still) {
      this.lx = lx;
      this.ly = ly;
    }
    this.lx += (lx - this.lx) * 0.16;
    this.ly += (ly - this.ly) * 0.16;
    const flick = 1 - 0.06 * (Math.sin(t * 31) > 0.93) - 0.7 * (hunt > 0 && p < 0.7 && Math.sin(t * 43) > 0.2);
    this.w.uTorch.value.set(this.lx, this.ly, this.R * lerp(1, 1.18, hunt), open * flick);
    const amb = lerp(0.0, 1, open);
    this.w.uAmb.value.set(0.17 * amb, 0.25 * amb, 0.23 * amb);
    for (const g of this.all) {
      g.rotation.z = g.r0 + g.sw * Math.sin(t * 0.9 + g.x0 * 1.7);
      g.position.x = g.x0 - (p - 0.4) * 1.5 * g.par;
    }
    const near = (x, y) => Math.hypot(x - this.lx, y - this.ly) / this.R;
    // Tobi creeps along the bottom
    const tq = Math.floor(t * 12) / 12,
      sc = this.me.k,
      mx = lerp(-W * (tall ? 0.62 : 0.56), tall ? -0.35 : -W * 0.2, outCub(ss(0.02, 0.6, p))),
      my = tall ? -4.35 : -4.35,
      walk = p < 0.6,
      f = p * 8.5;
    const hx = mx + 0.3 * sc,
      hy = my + 0.98 * sc,
      dx = this.lx - hx,
      dy = this.ly - hy,
      side = dx > 0 ? 1 : -1;
    this.face = this.face === undefined || this.x.still ? side : this.face + (side - this.face) * 0.2;
    const el = Math.atan2(dy, Math.max(0.4, Math.abs(dx))),
      ry = 0.5 * Math.sin(el),
      rz = 0.5 * Math.cos(el),
      fear = ss(0.66, 0.72, p);
    const base = walk ? M.sneak(f) : M.sneak(0.12);
    const ps =
      fear > 0.5
        ? M.sneak(0.12, {
            hr: [0.24, 0.8, 0.4],
            hl: [-0.24, 1.16, 0.34],
            mouth: [0.65, 0.8, -0.75],
            pupil: 0.13,
            lid: 0,
            brow: [1, 0.35],
            look: [0.4, 0.75],
            head: [-0.3, 0.3, 0.1 * Math.sin(tq * 50)],
            hip: [0.012 * Math.sin(tq * 90), 0.58, 0],
          })
        : { ...base, hr: [0.2, 1.0 + ry, 0.16 + rz], head: [-el * 0.35 - 0.1, 0.08 * side, 0], look: [0.2, Math.sin(el) * 0.7] };
    this.ink(ps, fear > 0.5 ? 0.35 : lerp(-1.02, 1.02, (this.face + 1) / 2), st);
    const m = this.me;
    m.position.set(mx, my, -0.6);
    this.order(m, 55);
    m.u.uGlow.value = 0.34 * open;
    // beam: from the bulb to the rim of the pool
    const tip = [mx + side * (0.16 + rz) * sc * 0.92, my + (1.02 + ry) * sc],
      a = Math.atan2(this.ly - tip[1], this.lx - tip[0]),
      nx = -Math.sin(a),
      ny = Math.cos(a),
      rr = this.R * 0.8,
      b = this.beam.geometry.attributes.position;
    b.setXYZ(0, tip[0] - nx * 0.05, tip[1] - ny * 0.05, -0.5);
    b.setXYZ(1, tip[0] + nx * 0.05, tip[1] + ny * 0.05, -0.5);
    b.setXYZ(2, this.lx + nx * rr, this.ly + ny * rr, -0.5);
    b.setXYZ(3, this.lx - nx * rr, this.ly - ny * rr, -0.5);
    b.needsUpdate = true;
    this.beam.material.uniforms.uA.value = open * flick * (1 - fear);
    // tiger: two coals in the dark, then the rest of it
    const tx = mx + (tall ? 0.35 : 0.95),
      seen = ss(0.66, 0.74, p),
      up = outCub(ss(0.42, 0.6, p)),
      jump = inCub(ss(0.86, 0.97, p)),
      g = this.tig;
    g.visible = p > 0.44;
    g.scale.setScalar(1 + jump * 2.4);
    g.position.set(
      tx + jump * -1.2,
      (tall ? -0.75 : -0.55) + (1 - up) * 5 - jump * 1.2 + 0.06 * Math.sin(t * 2.2),
      -1.6 + jump * 4,
    );
    g.rotation.z = -0.05 + 0.05 * Math.sin(t * 1.4) + jump * 0.3;
    this.order(g, jump > 0.02 ? 80 : 34);
    g.u.uGlow.value = seen * 0.38 + jump * 0.5;
    g.u.uAlpha.value = 1;
    const e = this.te,
      bl = Math.max(0, Math.sin(((t * 0.33) % 1) * 40)) * ((t * 0.33) % 1 < 0.078 ? 1 : 0);
    e.visible = p > 0.3 && p < 0.72;
    e.position.set(lerp(-W * 0.42, tx + 0.02, ss(0.4, 0.58, p)), lerp(0.4, tall ? -0.45 : -0.2, ss(0.4, 0.58, p)), -1.2);
    e.scale.set(1, Math.max(0.04, ss(0.31, 0.335, p) * (1 - bl)), 1);
    e.u.uAlpha.value = 1 - seen;
    // everything else's eyes: shut when the light finds them
    this.eyes.forEach((g, i) => {
      const k = tall ? 0.66 : 1;
      if (g.o) g.position.set(g.o.position.x + g.off[0] * g.o.scale.x, g.o.position.y + g.off[1], g.o.position.z + 0.1);
      const d = near((g.position.x * DIST) / (DIST - g.position.z), (g.position.y * DIST) / (DIST - g.position.z)),
        c = ((t + g.t0) % g.ev) / 0.17,
        b = c < 1 ? Math.sin(c * Math.PI) : 0;
      const show = ss(0.012 + i * 0.006, 0.03 + i * 0.006, p) * (g.o ? ss(0.75, 1.05, d) : ss(0.9, 1.2, d));
      g.scale.set(1, Math.max(0.03, show * (1 - b)), 1);
      g.visible = show > 0.02;
      g.u.uAlpha.value = cl(show * 3) * (1 - ss(0.6, 0.7, p) * 0.7);
    });
    this.bug.forEach((g, i) => {
      const c = t * (0.05 + i * 0.03) + i * 0.4,
        x = lerp(-W * 0.6, W * 0.6, c % 1);
      g.position.set(i ? -x : x, (i ? -3.2 : -3.9) + 0.06 * Math.sin(t * 9), 0.2);
      g.rotation.z = (i ? 1.57 : 0) + 0.1 * Math.sin(t * 14);
    });
    this.bat.forEach((g, i) => {
      const c = ss(0.12, 0.46, p) * 1.3 - i * 0.1;
      g.visible = c > 0 && c < 1;
      g.position.set(lerp(W * 0.7, -W * 0.7, c), 1.6 + i * 0.8 + Math.sin(c * 9 + i) * 0.8, 1);
      g.scale.set(1, 0.55 + 0.45 * Math.abs(Math.sin(t * 9 + i)), 1);
      g.rotation.z = 0.2 * Math.sin(t * 3 + i);
    });
    pop(this.t1, p, { from: 0.46, to: 0.6, out: 0.8, outTo: 0.85, stag: 0.6 });
    for (const w of this.t1.words) {
      w.face.renderOrder = 82;
      w.shade.renderOrder = 81;
      w.u.uGlow.value = 1;
    }
  }
}

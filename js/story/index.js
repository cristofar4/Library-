// The director: which page we are on, how the next one arrives, and nobody waiting around.
import * as T from '../../vendor/three.module.min.js';
import { loadTobi, Tobi } from '../tobi.js';
import { InkPrinter } from './ink.js';
import { Paper, Lettering, pop } from './paper.js';
import { PaperScene, lerp, cl, ss, TAU, outBack, outCub } from './scene.js';
import { Library } from './library.js';
import { Post } from './post.js';
import { Fall } from './fall.js';
import { Sea } from './sea.js';
import { Jungle } from './jungle.js';
import { Storm } from './storm.js';
import { Moon } from './moon.js';

// length of each chapter in screens, and how much of it the next one overlaps
const PLAN = [
  ['night', 4.5, 0.22],
  ['fall', 2.2, 0.34],
  ['sea', 2.4, 0],
  ['jungle', 2.4, 0.42],
  ['storm', 2.3, 0.44],
  ['moon', 3.0, 0.72],
  ['home', 2.4, 0],
];
const SPAN = (() => {
  const o = {};
  let x = 0;
  for (const [n, len, over] of PLAN) {
    o[n] = [x, x + len];
    x += len - over;
  }
  o.total = x;
  return o;
})();
export const SCREENS = SPAN.total;
export const at = (n, p = 0) => (SPAN[n][0] + (SPAN[n][1] - SPAN[n][0]) * p) / SPAN.total;
const LIB = [
  'leaves8',
  'leaves7',
  'leaves1',
  'keyhole9',
  'cards3',
  'key15',
  'cards11',
  'tea1',
  'watch0',
  'cards14',
  'rabbit2',
  'key2',
  'queen15',
  'tiger3',
  'rabbit0',
  'horn12',
  'monkey7',
  'hare12',
  'cow5',
  'bike9',
  'whale10',
  'balloon2',
  'parrot8',
];

class Captions extends PaperScene {
  // words over the 3D set
  build() {
    this.clear();
    const { W, tall } = this,
      f = { color: '#fbf6ea', gap: 0.5, dark: 0.75, shade: '#000000' },
      L = -W / 2 + (tall ? 0.36 : 0.95);
    const S = (str, o) => this.say(str, { ...f, wt: 800, st: tall ? 87.5 : 100, fit: W - 0.75, ...o });
    this.c = [
      [
        S('This is Tobi.\nHe works nights.', { size: tall ? 0.66 : 1.02, p: [L, tall ? 4.05 : 3.3, 0] }),
        0.165,
        0.21,
        0.245,
        0.262,
      ],
      [
        S('He has one job.\nKeep the books quiet.', { size: tall ? 0.6 : 1.02, p: [L, tall ? 4.05 : 3.3, 0] }),
        0.268,
        0.31,
        0.34,
        0.358,
      ],
      [
        S(tall ? 'They only talk\nwhen he’s not\nlooking.' : 'They only talk\nwhen he’s not looking.', {
          size: tall ? 0.66 : 1.02,
          p: [L, tall ? 4.05 : -1.9, 0],
        }),
        0.4,
        0.44,
        0.5,
        0.525,
      ],
      [S('Except one.', { size: tall ? 0.7 : 1.12, p: [L, tall ? 3.4 : 3.6, 0] }), 0.572, 0.595, 0.632, 0.652],
      [S('So he opened it.', { size: tall ? 0.62 : 0.98, p: [L, tall ? 4.1 : 3.9, 0] }), 0.735, 0.765, 0.82, 0.845],
    ];
  }
  frame(p, t) {
    this.tick(t);
    let any = false;
    for (const [g, a, b, c, d] of this.c) {
      pop(g, p, { from: a, to: b, out: c, outTo: d, stag: 0.45 });
      any ||= g.visible;
      for (const w of g.words) {
        w.face.renderOrder = 82;
        w.shade.renderOrder = 81;
      }
    }
    return any;
  }
}
class Haul extends PaperScene {
  // everyone drags the page off
  static art = ['rabbit0', 'queen15', 'cow5', 'hare12', 'horse14', 'bike9'];
  build() {
    this.clear();
    const { tall } = this,
      k = (this.kk = tall ? 0.72 : 1.06);
    this.rp = this.rope(0.05, 0x5a3a1c);
    this.team = [
      ['horse14', 3.0, '#ffffff', -1],
      ['bike9', 1.9, '#ff6b4a', -1],
      ['rabbit0', 1.9, '#fbf6ea'],
      ['queen15', 2.3, 0],
      ['cow5', 2.3, '#fbf6ea'],
      ['hare12', 2.3, '#ffc21c'],
    ].map(([n, w, f, flip], i) => {
      const g = this.cut(n, w * k, { mode: f ? 0 : 1, fill: f || '#ffffff', gap: 0.6, dark: 0.35, at: [0.5, 0.02] });
      this.order(g, 40 - i * 2);
      g.fx = flip || 1;
      return g;
    });
    this.rp.renderOrder = 60;
  }
  frame(E, t) {
    this.tick(t);
    const k = this.kk;
    let x = E[0] - 0.8 * k;
    const gaps = [2.5, 1.7, 1.6, 1.7, 1.7, 1.2],
      n = this.team.length;
    for (let i = n - 1; i >= 0; i--) {
      const g = this.team[i],
        w = t * 8.5 - i * 1.3,
        h = Math.max(0, Math.sin(w));
      x -= gaps[i] * 0.5 * k;
      g.position.set(x, E[1] - 1.35 * k + h * 0.5 * k, 0);
      g.rotation.z = 0.13 * Math.sin(w + 0.7) + (i ? 0.08 : 0);
      g.scale.set(g.fx, 1 - 0.05 * (1 - h), 1);
      x -= gaps[i] * 0.5 * k;
    }
    const a = this.team[0].position;
    this.rp.set(a.x - 0.3 * k, a.y + 1.35 * k, E[0] + 0.15, E[1] + 0.1);
  }
}

export class Story {
  constructor(canvas, { still = false, lite = false } = {}) {
    const r = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: still,
    }));
    r.outputColorSpace = T.LinearSRGBColorSpace;
    r.autoClear = false;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.setClearColor(0x050a09, 1);
    this.paper = new Paper(r, new URL('../../assets/cut/', import.meta.url).href);
    if (lite) this.paper.shrink = 0.6;
    this.post = new Post(r);
    this.figs = {};
    this.k = 1;
    const self = this;
    this.ctx = {
      r,
      paper: this.paper,
      let: new Lettering(this.paper),
      ink: new InkPrinter(r),
      still,
      lite,
      ptr: { on: 0, nx: 0, ny: 0, x: 0, y: 0 },
      pxu: 80,
      lid: 5, // words start below this height, so the header never covers them
      tobi: (q) => (this.figs[q] ??= new Tobi(this.ctx.P, { torch: q }).ink()),
    };
    this.S = {
      fall: new Fall(this.ctx),
      sea: new Sea(this.ctx),
      jungle: new Jungle(this.ctx),
      storm: new Storm(this.ctx),
      moon: new Moon(this.ctx),
    };
    this.cap = new Captions(this.ctx);
    this.haul = new Haul(this.ctx);
    this.ready = new Set();
    this.sized = {};
  }
  // the first page first, the rest while you are reading it
  async open() {
    await Promise.all(
      [['900 40px Archivo'], ['100 40px Archivo'], ['500 40px Literata'], ['40px Hand']].map(([f]) => document.fonts.load(f)),
    );
    const [P] = await Promise.all([loadTobi(), this.paper.load(LIB)]);
    this.ctx.P = P;
    this.lib = new Library(this.ctx);
    this.fit('night');
    this.ready.add('night');
  }
  async rest(gap = 30) {
    const wait = () => new Promise((r) => setTimeout(r, gap));
    for (const [n, K] of [
      ['fall', Fall],
      ['sea', Sea],
      ['jungle', Jungle],
      ['storm', Storm],
      ['moon', Moon],
      ['home', Haul],
    ]) {
      await this.paper.load(K.art);
      for (const a of K.art) {
        this.r.initTexture(this.paper.tex[a]);
        if (gap) await wait();
      }
      this.fit(n);
      this.ready.add(n);
      await wait();
    }
  }
  size(w, h, px = 1, head = 0) {
    this.w = w;
    this.h = h;
    this.px = px;
    this.ctx.lid = 5 - (head / h) * 10;
    this.r.setPixelRatio(1);
    this.apply();
    this.sized = {};
    for (const n of this.ready) this.fit(n);
  }
  apply() {
    const W = Math.max(2, Math.round(this.w * this.px * this.k)),
      H = Math.max(2, Math.round(this.h * this.px * this.k));
    if (W === this.W && H === this.H) return;
    this.W = W;
    this.H = H;
    this.r.setSize(W, H, false);
    this.post.size(W, H);
    this.ctx.pxu = H / 10;
    this.ctx.let.res = Math.min(190, Math.max(60, ((this.h * this.px) / 10) * 1.25));
  }
  fit(n) {
    const a = this.w / this.h;
    if (!this.w || this.sized[n] === a) return;
    this.sized[n] = a;
    if (n === 'night' || n === 'home') {
      this.lib?.size(a);
      if (n === 'night') this.cap.size(a);
      else this.haul.size(a);
    } else this.S[n].size(a);
  }
  // the header reaches down to the first, the headline up to the second: nobody on the shelves talks from behind them
  between(top, bottom) {
    this.ctx.roof = 5 - (top / this.h) * 10;
    this.ctx.floor = 5 - (bottom / this.h) * 10;
  }
  // where the headline starts, so the opening picture can make room for it
  words(px) {
    this.ctx.words = { at: (px + 8) / this.h, top: 14 / this.h };
  }
  pointer(nx, ny, on) {
    const p = this.ctx.ptr,
      a = this.w / this.h;
    Object.assign(p, { nx, ny, x: nx * 5 * a, y: ny * 5, on });
  }
  // one chapter into a texture (or straight to the screen when it is alone)
  paperTo(n, p, t, to) {
    const S = this.S[n];
    S.frame(p, t);
    this.r.setRenderTarget(to);
    this.r.clear();
    this.r.render(S.s, S.cam);
  }
  film(mode, p, t, key) {
    const L = this.lib;
    L.frame(p, t, mode);
    if (L.portalOn && this.ready.has('fall')) {
      const f = this.post.target('p', 'flat');
      this.paperTo('fall', this.local('fall', this.g), t, f);
      L.portal.material.uniforms.tP.value = f.texture;
      L.portal.material.uniforms.uRes.value.set(this.W, this.H);
    }
    const rt = this.post.target(key, 'film');
    this.r.setRenderTarget(rt);
    this.r.clear();
    this.r.render(L.s, L.cam);
    return { texture: rt.texture, film: 1 };
  }
  local(n, g) {
    const [a, b] = SPAN[n];
    return cl((g * SPAN.total - a) / (b - a));
  }
  frame(g, t) {
    this.g = g;
    const x = g * SPAN.total,
      names = PLAN.map((p) => p[0]);
    let i = names.length - 1;
    while (i > 0 && x < SPAN[names[i]][0]) i--;
    const n = names[i],
      prev = names[i - 1],
      p = this.local(n, g),
      { post } = this;
    this.now = n;
    this.p = p;
    const mixing = i > 0 && x < SPAN[prev][1] && prev !== 'night';
    if (![n, mixing && prev].every((q) => !q || this.ready.has(q))) return false;
    if (n === 'night' || (prev === 'night' && x < SPAN.night[1])) {
      const q = this.local('night', g);
      this.now = 'night';
      this.p = q;
      const a = this.film('night', q, t, 'a');
      // the red book stays shut until there is something inside it
      if (this.lib.portalOn && !this.ready.has('fall')) return false;
      post.draw({ a, t, exp: 1 });
      if (this.cap.frame(q, t)) {
        this.r.setRenderTarget(null);
        this.r.render(this.cap.s, this.cap.cam);
      }
      return true;
    }
    if (!mixing) {
      if (n === 'home') post.draw({ a: this.film('home', p, t, 'a'), t });
      else this.paperTo(n, p, t, null);
      return true;
    }
    const k = (x - SPAN[n][0]) / (SPAN[prev][1] - SPAN[n][0]),
      a = post.target('a', 'flat'),
      b = post.target('b', 'flat');
    this.mix = k;
    this.paperTo(prev, this.local(prev, g), t, a);
    let B;
    if (n === 'home') B = this.film('home', p, t, 'b');
    else {
      this.paperTo(n, p, t, b);
      B = b;
    }
    const tall = this.w / this.h < 0.95,
      W = (10 * this.w) / this.h;
    if (n === 'sea') post.draw({ a, b: B, kind: 1, k, c: [0, -0.3], t });
    if (n === 'storm') post.draw({ a, b: B, kind: 2, k, t });
    if (n === 'moon') {
      const m = Storm.moon(tall);
      post.draw({ a, b: B, kind: 3, k, c: [m.x, m.y], r0: m.r * 1.03, t });
    }
    if (n === 'home') {
      const L = Math.hypot(0.95, -0.31),
        nx = 0.95 / L,
        ny = -0.31 / L,
        f0 = (W / 2) * nx + 5 * -ny + 0.7,
        f1 = -(W / 2) * nx + 5 * ny - 1.4,
        e = k * k * 0.35 + k * 0.65,
        f = lerp(f0, f1, e);
      post.draw({ a, b: B, kind: 4, k, fold: [nx, ny, f], t });
      const py = tall ? -2.6 : -2.2,
        D = (W / 2) * nx + py * ny - f,
        R = 0.62 * Math.PI,
        m = Math.max(0, 2 * D - R);
      const E = D < R ? [W / 2 + (R - D) * 0.9, py] : [W / 2 - nx * m, py - ny * m];
      this.haul.frame(E, t);
      this.r.setRenderTarget(null);
      this.r.render(this.haul.s, this.haul.cam);
    }
    return true;
  }
}

// The giant word. Letters are real type outlines at eight widths; we blend between them every frame,
// so a letter can get wider without getting fatter, and taller without squashing its round ends.
import W from '../data/word.json';
import { clamp } from './core.js';
import { geometry, program } from './gl.js';

const CAP = W.cap, SEG = 6;
// where each letter is allowed to stretch (font units, weight): inside its gaps, never across its strokes
const ZONES = { P: [[170, 290, .8], [762, 925, 1.2]], A: [[190, 520, .5], [520, 1230, 1]], W: [[190, 1240, 1]], S: [[385, 475, 1], [970, 1060, 1]], O: [[560, 872, 1]], M: [[190, 1230, 1]], E: [[449, 491, 1], [937, 973, 1]] };
const cdf = {}; for (const c in ZONES) {
  const n = 716, a = new Float32Array(n + 1); let s = 0;
  for (let i = 0; i <= n; i++) { const y = i / n * CAP; let d = 0; for (const [p, q, w] of ZONES[c]) { const m = (p + q) / 2, h = (q - p) / 2, x = Math.abs(y - m) / h; d += x < 1 ? w * Math.min(1, (1 - x) * 3.2) : 0; } s += d; a[i] = s; }
  for (let i = 0; i <= n; i++) a[i] /= s; cdf[c] = a;
}
const rise = (c, y) => { const a = cdf[c], f = clamp(y / CAP) * (a.length - 1), i = Math.min(a.length - 2, f | 0); return a[i] + (a[i + 1] - a[i]) * (f - i); };

export class Word {
  constructor(text = 'PAWSOME') { this.l = [...text].map(c => ({ c, g: W.g[c], a: 0, va: 0, h: 0, vh: 0, lift: 0 })); this.min = this.l.reduce((s, l) => s + l.g.a[0], 0); }
  init(gl) {
    this.gl = gl; this.geo = geometry(gl, [2], new Float32Array(6)); this.quad = geometry(gl, [2], new Float32Array(12));
    this.fill = program(gl, `layout(location=0) in vec2 a; uniform vec2 u_r; out vec2 p; void main(){ p=a; gl_Position=vec4(a.x/u_r.x*2.-1.,1.-a.y/u_r.y*2.,0.,1.); }`,
      `in vec2 p; out vec4 o; uniform vec4 u_c0; uniform vec4 u_c1; uniform vec2 u_y; void main(){ float k=smoothstep(u_y.x,u_y.y,p.y); vec4 c=mix(u_c0,u_c1,k); o=vec4(c.rgb*c.a,c.a); }`);
  }
  /** box in px (y, h, air). rooms: [[first, last, x, w, align]] -> which letters share which stretch of wall. want(i, x): width a letter would like (1 = normal). tall(i, x): extra height */
  step(dt, box, rooms, want, tall, snap) {
    const L = this.l, need = rooms.map(([a, b]) => { let s = 0; for (let i = a; i <= b; i++) s += L[i].g.a[0]; return s; }), T = [];
    const s = this.s = box.s || Math.min(...rooms.map((r, k) => r[5] / (need[k] * (box.air || 1.16)))), home = [];
    rooms.forEach(([a, b, x, w], k) => {
      let sum = 0, d = []; for (let i = a; i <= b; i++) { const v = L[i].g.a[0] * want(i, L[i].x || 0); d.push(v); sum += v; }
      let over = 0, free = 0, c = d.map((v, j) => { const g = L[a + j].g.a, t = v / sum * w / s, q = clamp(t, g[0] * .82, g[7]); over += t - q; if (q === t) free += t; return q; });
      c.forEach((v, j) => { const g = L[a + j].g.a; T[a + j] = free > 0 && v > g[0] && v < g[7] ? clamp(v + over * v / free, g[0] * .82, g[7]) : v; });
    });
    const n = Math.max(1, Math.ceil(dt / .01)), h = dt / n;
    L.forEach((l, i) => {
      const rest = l.g.a[0] * (box.air || 1.16) * 1.05, H = tall(i, l.x || 0) + clamp((rest - T[i]) / rest, -.35, .5) * box.h * .20;
      if (snap || !l.a) { l.a = T[i]; l.h = H; l.va = l.vh = 0; } else for (let k = 0; k < n; k++) { l.va += ((T[i] - l.a) * 90 - l.va * 11) * h; l.a += l.va * h; l.vh += ((H - l.h) * 80 - l.vh * 9) * h; l.h += l.vh * h; }
    });
    for (const [a, b, x, w, al] of rooms) { let used = 0; for (let i = a; i <= b; i++) used += L[i].a * s; let X = al < 0 ? x : al > 0 ? x + w - used : x + (w - used) / 2; for (let i = a; i <= b; i++) { const l = L[i]; l.left = X; l.w = l.a * s; l.x = X + l.w / 2; X += l.w; } }
    this.box = box; this.outline();
  }
  outline() {
    const { s, box } = this, out = [], base = box.y + box.h; let top = 1e9;
    for (const l of this.l) {
      const g = l.g, A = g.a; let k = 0; while (k < 6 && A[k + 1] < l.a) k++; const f = clamp((l.a - A[k]) / (A[k + 1] - A[k])), P = g.p[k], Q = g.p[k + 1];
      const extra = Math.max(0, box.h + l.h - CAP * s), sq = Math.min(1, l.a / A[0]) * s, X = v => l.left + v * sq, Y = v => base - l.lift - v * s - extra * rise(l.c, v); top = Math.min(top, base - box.h - l.h);
      let i = 0, sx = 0, sy = 0, px = 0, py = 0, fx = 0, fy = 0, lx = 0, ly = 0, m = 0;
      const get = () => { const v = P[i] + (Q[i] - P[i]) * f; i++; return v; }, to = (x, y) => { const a = X(x), b = Y(y); if (m++ > 0) out.push(fx, fy, lx, ly, a, b); lx = a; ly = b; };
      for (const c of g.d) {
        if (c === 'M') { px = sx = get(); py = sy = get(); fx = lx = X(px); fy = ly = Y(py); m = 0; }
        else if (c === 'L') { const x = get(), y = get(), n = Math.abs(y - py) > 200 ? 10 : 1; for (let q = 1; q <= n; q++) to(px + (x - px) * q / n, py + (y - py) * q / n); px = x; py = y; }
        else if (c === 'Q') { const cx = get(), cy = get(), x = get(), y = get(); for (let q = 1; q <= SEG; q++) { const t = q / SEG, r = 1 - t; to(r * r * px + 2 * r * t * cx + t * t * x, r * r * py + 2 * r * t * cy + t * t * y); } px = x; py = y; }
        else if (c === 'C') { const a = get(), b = get(), c1 = get(), d = get(), x = get(), y = get(); for (let q = 1; q <= SEG; q++) { const t = q / SEG, r = 1 - t; to(r ** 3 * px + 3 * r * r * t * a + 3 * r * t * t * c1 + t ** 3 * x, r ** 3 * py + 3 * r * r * t * b + 3 * r * t * t * d + t ** 3 * y); } px = x; py = y; }
      }
    }
    this.top = top; this.tri = new Float32Array(out);
  }
  /** needs a stencil buffer. c0 -> c1 from y0 to y1 */
  draw(W2, H2, c0, c1, y0, y1) {
    const gl = this.gl, b = this.box; this.geo.put(this.tri); this.fill.use({ u_r: [W2, H2], u_c0: c0, u_c1: c1, u_y: [y0, y1] });
    gl.enable(gl.STENCIL_TEST); gl.clear(gl.STENCIL_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.stencilMask(255); gl.stencilFunc(gl.ALWAYS, 0, 255);
    gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP); gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP); this.geo.draw();
    gl.colorMask(true, true, true, true); gl.stencilFunc(gl.NOTEQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    const x0 = -200, x1 = W2 + 200, t = this.top - 60, u = b.y + b.h + 60; this.quad.put(new Float32Array([x0, t, x1, t, x0, u, x1, t, x1, u, x0, u])).draw(); gl.disable(gl.STENCIL_TEST);
  }
}

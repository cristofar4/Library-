// Frank the dachshund, taken apart and put back together at any length.
// All positions are in his own picture: u across (0..1 of 900), v down (0..1 of 530).
import { image } from './gl.js';
import { lerp } from './core.js';
const A = 900 / 530, B = { ear: [.7, 0, .84, .3104], head: [.62, 0, 1, .4604], fore: [.585, .7198, .74, 1], hind: [0, .7, .095, 1], rear: [0, .4, .32, .9], front: [.4, .2, .82, .9] };
export const LEN = A, SHOULDER = .575, RUMP = .30;
let raw; const get = () => (raw ??= Promise.all(['ear', 'head', 'fore', 'hind', 'rear', 'front', 'belly'].map(n => image(`./img/f-${n}.webp`).then(i => [n, i]))).then(Object.fromEntries));
const shrink = (img, w, h, dark) => { // halve until close, so small Frank stays crisp
  let c = img, cw = img.width, ch = img.height; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  do { const nw = Math.max(w, Math.ceil(cw / 2)), nh = Math.max(h, Math.ceil(ch / 2)), d = document.createElement('canvas'); d.width = nw; d.height = nh; const x = d.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, cw, ch, 0, 0, nw, nh); c = d; cw = nw; ch = nh; } while (cw > w || ch > h);
  if (dark) { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(30,12,4,${dark})`; x.fillRect(0, 0, cw, ch); } return c;
};
export class Frank {
  /** h: css px tall, k: pixel ratio */
  async size(h, k) { const I = await get(), s = h * k; this.h = h; this.k = k; this.i = {}; for (const n in B) { const b = B[n]; this.i[n] = shrink(I[n], (b[2] - b[0]) * A * s, (b[3] - b[1]) * s); } for (const n of ['fore', 'hind']) { const b = B[n]; this.i[n + '2'] = shrink(I[n], (b[2] - b[0]) * A * s, (b[3] - b[1]) * s, .5); }
    this.th = Math.round(.30 * s); this.i.belly = shrink(I.belly, .611 * s, this.th * 1.02); return this; }
  put(x, n, u0, v0, img = n, a = 0, pu = 0, pv = 0) { const h = this.h, b = B[n]; x.save(); x.translate((u0 + pu) * A * h, (v0 + pv) * h); x.rotate(a); x.drawImage(this.i[img], (b[0] - pu) * A * h, (b[1] - pv) * h, (b[2] - b[0]) * A * h, (b[3] - b[1]) * h); x.restore(); }
  /** the coat: a strip of belly laid along a curve. at(q) -> [x, y, angle, thickness] in px */
  strip(x, from, to, step, at, wide = 1.35) { const t = this.i.belly, tw = t.width, k = this.k; for (let d = from; d < to; d += step) { const [X, Y, r, T] = at(d); const sx = ((d * k) % (tw - 6) + tw) % (tw - 6); if (r) { x.save(); x.translate(X, Y); x.rotate(r); x.drawImage(t, sx, 0, 3, t.height, -step * wide / 2, -T / 2, step * wide, T); x.restore(); } else x.drawImage(t, sx, 0, Math.min(tw - sx, step * k + 1), t.height, X, Y - T / 2, step + .7, T); } }
  tail(x, wag, y = 0) { const h = this.h; x.save(); x.translate(.105 * A * h, .505 * h + y); x.lineCap = 'round'; const g = x.createLinearGradient(0, 0, -.3 * h, -.3 * h); g.addColorStop(0, '#6b3a1c'); g.addColorStop(1, '#8a5128'); x.strokeStyle = g; let px = .03 * h, py = 0, a = Math.PI + .55 + wag * .25; for (let i = 0; i < 16; i++) { const l = .026 * h; const nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; x.lineWidth = h * (.058 - i * .0028); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; a += .035 + wag * .06; } x.restore(); }
  back(x, p) { const s = Math.sin(p.walk || 0) * (p.step || 0); this.put(x, 'hind', .092, .004, 'hind2', s * .32, .045, .74); this.put(x, 'hind', 0, 0, 'hind', -s * .32, .045, .74); }
  rear(x) { this.put(x, 'rear', 0, 0); }
  /** everything from the shoulder on. x is already moved to where the picture starts */
  front(x, p) {
    const h = this.h, w = p.walk || 0, st = p.step || 0, U = A * h, bob = Math.abs(Math.sin(w)) * st * -.012;
    this.put(x, 'fore', .055, Math.max(0, Math.cos(w)) * st * -.03, 'fore2', Math.sin(w) * st * .5, .635, .77);
    x.save(); x.translate(0, bob * h); this.put(x, 'front', 0, 0);
    // collar and tag
    x.lineCap = 'round'; x.lineWidth = .062 * h; x.strokeStyle = '#1168f5'; x.beginPath(); x.moveTo(.686 * U, .322 * h); x.quadraticCurveTo(.735 * U, .425 * h, .800 * U, .368 * h); x.stroke(); x.lineWidth = .014 * h; x.strokeStyle = '#ffffff55'; x.beginPath(); x.moveTo(.689 * U, .306 * h); x.quadraticCurveTo(.737 * U, .405 * h, .798 * U, .349 * h); x.stroke();
    x.save(); x.translate(.772 * U, .425 * h); x.rotate((p.tag || 0)); x.fillStyle = '#e3f740'; x.beginPath(); x.arc(0, .045 * h, .046 * h, 0, 7); x.fill(); x.fillStyle = '#0b1b3a'; x.beginPath(); x.arc(0, .012 * h, .010 * h, 0, 7); x.fill(); x.restore();
    this.put(x, 'fore', 0, Math.max(0, -Math.cos(w)) * st * -.03, 'fore', -Math.sin(w) * st * .5, .635, .77);
    // head, with the ear swinging on its own
    x.translate(.735 * U, .335 * h); x.rotate(p.head || 0); x.translate(-.735 * U + (p.reach || 0), -.335 * h); this.put(x, 'head', 0, 0);
    if (p.blink > .1) { x.save(); x.translate(.8745 * U, .094 * h); x.rotate(.12); x.fillStyle = '#6d3d1f'; x.beginPath(); x.ellipse(0, 0, .018 * U, .019 * h * p.blink, 0, 0, 7); x.fill(); x.strokeStyle = '#2a1408'; x.lineWidth = Math.max(.6, .006 * h); x.beginPath(); x.ellipse(0, 0, .017 * U, .012 * h, 0, .3, 2.8); x.stroke(); x.restore(); }
    this.put(x, 'ear', 0, 0, 'ear', p.ear || 0, .778, .035); x.restore();
  }
  /** the whole dog at E px longer than normal */
  draw(x, E, p) {
    const h = this.h, U = A * h, a = .24 * U, b = .48 * U + E, wave = p.wave || (() => 0); this.tail(x, p.wag || 0); this.back(x, p);
    this.strip(x, 0, b - a, 2.5, d => { const q = Math.min(1, Math.max(0, (d - .06 * U) / (.13 * U + E))), t = lerp(.4615, .4545, q), u = lerp(.747, .789, q); return [a + d, ((t + u) / 2) * h + wave(q), 0, (u - t) * h * 1.02]; });
    this.rear(x); x.save(); x.translate(E, 0); this.front(x, p); x.restore();
  }
}

// Scissors and paper: small shapes for the pop-up book. Units: the picture is 1000 wide, 1060 high, y down.
const TAU = Math.PI * 2, { sin, cos, max, min } = Math;
export const rnd = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** smooth line through points */
export function curve(c, p, close = true) {
  const n = p.length, at = i => (close ? p[(i + n) % n] : p[max(0, min(n - 1, i))]); c.beginPath(); c.moveTo(...p[0]);
  for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } if (close) c.closePath();
}
export const fill = (c, col) => { c.fillStyle = col; c.fill(); };
export const box = (c, x, y, w, h, col, r) => { c.fillStyle = col; if (r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h); };
export const poly = (c, p, col) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); fill(c, col); };
export const disc = (c, x, y, r, col, ry = r, a = 0) => { c.beginPath(); c.ellipse(x, y, r, ry, a, 0, TAU); fill(c, col); };
export const line = (c, p, col, w) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
export const hole = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(c); c.restore(); };
/** draw something so that it drops a soft shadow on the paper already there, but not on thin air */
export const on = (c, f, o = .34, b = 16) => { c.save(); c.globalCompositeOperation = 'source-atop'; c.shadowColor = `rgba(4,20,34,${o})`; c.shadowBlur = b * c.k; c.shadowOffsetX = 4 * c.k; c.shadowOffsetY = 8 * c.k; f(c); c.restore(); f(c); };
export const roll = (x, x0, x1, y, w) => { const u = (x - x0) / (x1 - x0) * TAU; for (const [a, n, p] of w) y += a * sin(u * n + p); return y; };
/** rolling ground. waves: [height, how many, where]; whole numbers tile */
export function land(c, x0, x1, y, w, col, foot = 1300) { c.beginPath(); c.moveTo(x0 - 2, foot); for (let x = x0 - 2; x <= x1 + 6; x += 6) c.lineTo(x, roll(x, x0, x1, y, w)); c.lineTo(x1 + 6, foot); c.closePath(); fill(c, col); }
export function peaks(c, x0, x1, base, h, n, R, col, shade, cap) {
  const W = x1 - x0, P = []; for (let i = 0; i < n; i++) P.push({ x: x0 + (i + .5 + (R() - .5) * .5) * W / n, h: h * (.55 + .45 * R()), w: W / n * (.80 + R() * .4), k: [R(), R(), R(), R(), R(), R()] }); P.sort((a, b) => b.h - a.h);
  for (const p of P) for (const o of [-W, 0, W]) {
    const x = p.x + o, y = base - p.h, w = p.w, k = p.k; if (x + w < x0 || x - w > x1) continue;
    on(c, () => { poly(c, [[x, y], [x + w * .22, y + p.h * (.20 + k[0] * .06)], [x + w * .30, y + p.h * .29], [x + w * .62, y + p.h * (.58 + k[1] * .08)], [x + w, base], [x + w, base + 300], [x - w, base + 300], [x - w, base], [x - w * .60, y + p.h * (.62 - k[2] * .08)], [x - w * .34, y + p.h * .34], [x - w * .16, y + p.h * (.13 + k[3] * .05)]], col); }, .22);
    poly(c, [[x, y], [x + w * .22, y + p.h * (.20 + k[0] * .06)], [x + w * .30, y + p.h * .29], [x + w * .62, y + p.h * (.58 + k[1] * .08)], [x + w, base], [x + w * .30, base], [x + w * .10, y + p.h * .66], [x + w * .17, y + p.h * .45], [x + w * .02, y + p.h * .25]], shade);
    if (cap) { poly(c, [[x, y], [x + w * .22, y + p.h * (.20 + k[0] * .06)], [x + w * .30, y + p.h * .29], [x + w * .22, y + p.h * .34], [x + w * .14, y + p.h * .28], [x + w * .07, y + p.h * .42], [x - w * .02, y + p.h * .30], [x - w * .10, y + p.h * .40], [x - w * .18, y + p.h * .27], [x - w * .27, y + p.h * .30], [x - w * .16, y + p.h * (.13 + k[3] * .05)]], cap); }
  }
}
export function pine(c, x, y, h, col, snow, fat = .27) {
  const w = h * fat, n = 5, side = s => { for (let i = 1; i <= n; i++) { const t = i / n, yy = y - h + h * .90 * t, ww = w * (.26 + .74 * t); c.quadraticCurveTo(x + s * ww * .58, yy - h * .055, x + s * ww, yy + h * .012); c.quadraticCurveTo(x + s * ww * .74, yy - h * .004, x + s * ww * .46, yy - h * .022); } };
  c.fillStyle = col; for (const s of [1, -1]) { c.beginPath(); c.moveTo(x, y - h); side(s); c.lineTo(x + s * h * .026, y - h * .12); c.lineTo(x + s * h * .030, y + h * .02); c.lineTo(x, y + h * .02); c.closePath(); c.fill(); }
  if (snow) { c.fillStyle = snow; for (let i = 1; i <= n; i++) { const t = i / n, yy = y - h + h * .90 * t, ww = w * (.26 + .74 * t); for (const s of [1, -1]) { c.beginPath(); c.moveTo(x + s * ww * 1.0, yy + h * .012); c.quadraticCurveTo(x + s * ww * .60, yy - h * .052, x + s * ww * .20, yy - h * .115); c.quadraticCurveTo(x + s * ww * .34, yy - h * .055, x + s * ww * .50, yy - h * .046); c.quadraticCurveTo(x + s * ww * .70, yy - h * .016, x + s * ww * 1.0, yy + h * .012); c.fill(); } } }
}
export function leaf(c, x, y, a, l, w, col) { const X = cos(a), Y = sin(a); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + X * l * .45 - Y * w, y + Y * l * .45 + X * w, x + X * l, y + Y * l); c.quadraticCurveTo(x + X * l * .45 + Y * w, y + Y * l * .45 - X * w, x, y); fill(c, col); }
/** a stem with pairs of leaves */
export function sprig(c, x, y, a, l, n, s, col, bend = .5, col2 = col) {
  const p = [[x, y]]; for (let i = 1; i <= n; i++) { a += bend / n; x += cos(a) * l / n; y += sin(a) * l / n; p.push([x, y, a]); } line(c, p, col, max(2, s * .07));
  p.slice(1).forEach(([X, Y, A], i) => { const k = 1 - .5 * i / n; leaf(c, X, Y, A - .82, s * k, s * k * .30, col2); leaf(c, X, Y, A + .82, s * k, s * k * .30, col); }); leaf(c, x, y, a, s * .55, s * .16, col);
}
export function tuft(c, x, y, h, n, R, col) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - .5) * 1.1, l = h * (.5 + R() * .5); leaf(c, x + (i / n - .5) * h * .9, y + 6, a, l, l * .07, col); } }
export function poppy(c, x, y, h, s, R, a = '#f2542d', b = '#cf3a1e') {
  const X = x + (R() - .5) * h * .34, Y = y - h, t = R() * 6; c.beginPath(); c.moveTo(x, y + 20); c.quadraticCurveTo(x, y - h * .55, X, Y); c.strokeStyle = '#16483f'; c.lineWidth = max(3, s * .085); c.lineCap = 'round'; c.stroke();
  if (s > 34) { leaf(c, x, y - h * .18, -2.5 + R() * .4, s * .95, s * .14, '#1c5c4d'); leaf(c, x, y - h * .30, -.7 - R() * .4, s * .85, s * .13, '#1c5c4d'); }
  on(c, () => { for (let i = 0; i < 4; i++) { const q = t + i * 1.63; c.beginPath(); const px = X + cos(q) * s * .36, py = Y + sin(q) * s * .28; curve(c, [0, 1, 2, 3, 4, 5].map(k => { const g = q + k * TAU / 6, r = s * (.50 + .07 * sin(k * 2.7 + i + t)); return [px + cos(g) * r, py + sin(g) * r * .80]; })); fill(c, i % 2 ? b : a); } }, .4, 12);
  disc(c, X, Y, s * .20, '#1a1722', s * .17); for (let i = 0; i < 9; i++) disc(c, X + cos(i * .7 + t) * s * .30, Y + sin(i * .7 + t) * s * .25, s * .026, '#1a1722');
}
export function sack(c, x, y, w, h, R, col = '#dcc69c', dark = '#b99f6e', mark) {
  // x,y: middle of its foot
  const k = () => 1 + (R() - .5) * .10; on(c, () => { curve(c, [[x - w * .50 * k(), y - h * .06], [x - w * .52 * k(), y - h * .45], [x - w * .36 * k(), y - h * .76], [x - w * .12, y - h * .86], [x - w * .17, y - h * 1.0], [x, y - h * .95], [x + w * .17, y - h * 1.01], [x + w * .12, y - h * .86], [x + w * .38 * k(), y - h * .74], [x + w * .52 * k(), y - h * .42], [x + w * .49 * k(), y - h * .05], [x, y + h * .02]]); fill(c, col); }, .42, 18);
  c.save(); curve(c, [[x + w * .16, y - h * .84], [x + w * .38, y - h * .74], [x + w * .52, y - h * .42], [x + w * .48, y - h * .05], [x + w * .05, y + h * .01], [x + w * .30, y - h * .30], [x + w * .26, y - h * .62]]); c.globalAlpha *= .42; fill(c, dark); c.restore();
  line(c, [[x - w * .13, y - h * .865], [x + w * .13, y - h * .865]], '#7a5a34', max(3, h * .035)); for (const q of [-.20, .02, .16]) line(c, [[x + w * q, y - h * .78], [x + w * q * 1.5, y - h * .52]], '#a88d5c66', 3);
  if (mark) { c.save(); c.translate(x - w * .04, y - h * .27); c.rotate(-.05); c.font = `${w * .26}px Story`; c.textAlign = 'center'; c.fillStyle = '#2a4d55'; c.globalAlpha *= .85; c.fillText(mark, 0, 0); c.restore(); }
}
export function cloud(c, x, y, s, col, R) { c.beginPath(); const n = 5; for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, r = s * (.26 + .20 * (1 - t * t) + R() * .06), X = x + t * s * .74, Y = y - r * .62; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } c.roundRect(x - s, y - s * .24, s * 2, s * .26, s * .13); fill(c, col); }
export const wall = (c, x, y, w, h, n, col) => { box(c, x, y, w, h, col); const k = w / (n * 2 - 1); for (let i = 0; i < n; i++) box(c, x + i * 2 * k, y - k * .9, k, k + 1, col); };
/** bare tree; returns the ends of its twigs */
export function tree(c, x, y, a, l, w, d, R, col, out = []) {
  const X = x + cos(a) * l, Y = y + sin(a) * l, b = (R() - .5) * l * .3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + X) / 2 - sin(a) * b, (y + Y) / 2 + cos(a) * b, X, Y); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
  if (d <= 0) out.push([X, Y, a]); else { const n = d > 1 ? 2 : 3; for (let i = 0; i < n; i++) tree(c, X, Y, a + (i - (n - 1) / 2) * (.62 + R() * .3) + (R() - .5) * .25, l * (.66 + R() * .16), w * .62, d - 1, R, col, out); if (R() < .6) tree(c, (x + X) / 2, (y + Y) / 2, a + (R() < .5 ? -1 : 1) * .8, l * .5, w * .5, d - 2, R, col, out); } return out;
}

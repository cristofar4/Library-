// Things on Hank's desk, drawn once: his laptop, the badge strap, the foil sticker, and the picture you can save.
const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const fade = (g, x0, y0, x1, y1, list) => { const q = g.createLinearGradient(x0, y0, x1, y1); list.forEach((c, i) => Array.isArray(c) ? q.addColorStop(c[0], c[1]) : q.addColorStop(i / (list.length - 1), c)); return q; };
export function bone(g, x, y, l, r, fill, a = 0) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = fill; g.beginPath(); for (const s of [-1, 1]) for (const v of [-1, 1]) { g.moveTo(s * l + r, v * r * .74); g.arc(s * l, v * r * .74, r, 0, 7); } g.rect(-l, -r * .78, l * 2, r * 1.56); g.fill(); g.restore(); }
const stick = (g, x, y, a, path, fill, inside) => { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = '#10203a55'; g.shadowBlur = 12; g.shadowOffsetY = 5; g.lineJoin = 'round'; g.lineWidth = 17; g.strokeStyle = g.fillStyle = '#fff'; g.stroke(path); g.shadowColor = 'transparent'; g.fillStyle = fill; g.fill(path); inside(g); g.restore(); };
const say = (g, t, x, y, size, c, w = 900) => { g.font = `${w} ${size}px Head, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(t, x, y); };

export function lid() {
  const W = 1000, H = 640, [c, g] = make(W, H), p = new Path2D(); p.roundRect(5, 5, W - 10, H - 10, [50, 50, 14, 14]);
  g.fillStyle = fade(g, 0, 0, W * .9, H, ['#fdfefe', '#e6ebf0', '#cfd7e0', '#bcc6d1']); g.fill(p); g.save(); g.clip(p);
  g.fillStyle = fade(g, 150, 0, 760, H, ['#ffffff00', '#ffffff00', '#ffffff9c', '#ffffff30', '#ffffff00']); g.fillRect(0, 0, W, H);
  g.strokeStyle = '#ffffffe0'; g.lineWidth = 7; g.stroke(p); g.fillStyle = fade(g, 0, H - 46, 0, H, ['#7c889600', '#6f7c8b70']); g.fillRect(0, H - 46, W, 46); g.fillStyle = '#5d6978'; g.fillRect(W * .13, H - 19, W * .74, 9); g.restore();
  g.strokeStyle = '#8d99a8'; g.lineWidth = 2.5; g.stroke(p);
  g.save(); g.shadowColor = '#fff'; g.shadowOffsetY = 3; bone(g, 505, 300, 64, 37, '#a3afbd', -.42); g.restore();
  let q = new Path2D(); q.roundRect(-118, -72, 236, 144, 26); stick(g, 208, 178, -.13, q, '#1168f5', g => { say(g, 'HR', 0, 8, 92, '#fff', 1000); say(g, 'Hound Resources', 0, 46, 25, '#cfe4ff', 700); });
  q = new Path2D(); q.arc(0, 0, 76, 0, 7); stick(g, 838, 156, .2, q, '#dff03a', g => { g.save(); g.clip(q); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(-92, 0, 78, 0, 7); g.moveTo(170, 0); g.arc(92, 0, 78, 0, 7); g.stroke(); g.restore(); });
  q = new Path2D(); q.roundRect(-150, -47, 300, 94, 47); stick(g, 756, 486, -.07, q, '#0b1b3a', g => say(g, 'I ate the mouse', 0, 13, 37, '#fff', 760));
  q = new Path2D(); q.roundRect(-104, -58, 208, 116, 14); stick(g, 206, 470, .1, q, '#ff6a1a', g => { say(g, 'DO NOT PET', 0, -4, 33, '#fff', 1000); say(g, '(please pet)', 0, 30, 25, '#ffe3cf', 700); });
  return c;
}
export function strap() {
  const W = 512, H = 64, [c, g] = make(W, H); g.fillStyle = '#0b1b3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff24'; g.fillRect(0, 5, W, 2.5); g.fillRect(0, H - 7.5, W, 2.5);
  g.font = '900 34px Head, "Arial Black", sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('PAWSOME', 152, 34); bone(g, 382, 32, 26, 9.5, '#e3f740'); return c;
}
export function foil(c) {
  const W = c.width, g = c.getContext('2d'), r = W / 2; g.clearRect(0, 0, W, W); g.save(); g.translate(r, r); const n = 22, q = new Path2D(); for (let i = 0; i <= n * 2; i++) { const a = i * Math.PI / n, d = r * (i % 2 ? .985 : .89); q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } q.closePath();
  const k = ['#ffd6f1', '#ffe9b0', '#d4ffd9', '#b8f0ff', '#cfd0ff', '#ffc9ea'], f = g.createConicGradient ? g.createConicGradient(.4, 0, 0) : fade(g, -r, -r, r, r, k); if (g.createConicGradient) for (let i = 0; i <= 18; i++) f.addColorStop(i / 18, k[i % 6]); g.fillStyle = f; g.fill(q);
  g.strokeStyle = '#ffffffcc'; g.lineWidth = r * .022; g.beginPath(); g.arc(0, 0, r * .81, 0, 7); g.moveTo(r * .5, 0); g.arc(0, 0, r * .5, 0, 7); g.stroke();
  const t = 'VERY GOOD DOG  \u2022  VERY GOOD DOG  \u2022  '; g.font = `900 ${r * .205}px Head, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3b2b6b'; for (let i = 0; i < t.length; i++) { g.save(); g.rotate(i / t.length * Math.PI * 2); g.fillText(t[i], 0, -r * .652); g.restore(); }
  bone(g, 0, 0, r * .2, r * .115, '#3b2b6b', -.5); g.restore(); return c;
}
/** a barcode only a dog can read */
export const bars = name => { let h = 7, x = 0, d = ''; for (const c of name + 'pawsome') h = (h * 33 + c.codePointAt(0)) >>> 0; while (x < 94) { h = (h * 1103515245 + 12345) >>> 0; const w = 1 + (h >>> 16) % 4, s = 1 + (h >>> 20) % 3; if (x + w > 96) break; d += `M${x} 0h${w}v34h-${w}z`; x += w + s; } return d; };

/** the badge on its strap, on orange: 1080 x 1350 */
export function poster(badge, sheet) {
  const W = 1080, H = 1350, [c, g] = make(W, H); g.fillStyle = fade(g, 0, 0, W, H, ['#ff9a3d', '#ff6a0a']); g.fillRect(0, 0, W, H);
  g.font = '1000 400px Head, "Arial Black", sans-serif'; const w = g.measureText('HIRED').width; g.save(); g.translate(W / 2, 0); g.scale((W - 90) / w, 1.18); g.textAlign = 'center'; g.fillStyle = '#ffffff40'; g.fillText('HIRED', 0, 350); g.restore();
  const bw = 610, bh = bw * badge.height / badge.width, x = W / 2, y = 236; g.save(); g.translate(x, y); g.rotate(.045);
  for (const s of [-1, 1]) { g.save(); g.beginPath(); g.moveTo(-23, 0); g.lineTo(23, 0); g.lineTo(23 + s * 60, -330); g.lineTo(-23 + s * 60, -330); g.closePath(); g.shadowColor = '#7a2c0055'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = '#0b1b3a'; g.fill(); g.clip(); g.shadowColor = 'transparent'; g.rotate(-Math.PI / 2 + s * .18); g.drawImage(sheet, -20, -23, 368, 46); g.restore(); }
  g.fillStyle = fade(g, -30, 0, 30, 0, ['#8d98a5', '#f6f8fa', '#9aa5b2']); g.beginPath(); g.roundRect(-34, -34, 68, 40, 12); g.fill(); g.beginPath(); g.roundRect(-13, 0, 26, 62, 13); g.fill();
  g.shadowColor = '#7a2c0088'; g.shadowBlur = 90; g.shadowOffsetY = 46; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-bw / 2, 40, bw, bh, 46); g.fill(); g.shadowColor = 'transparent'; g.save(); g.clip(); g.drawImage(badge, -bw / 2, 40, bw, bh); g.restore();
  g.fillStyle = '#c4501a'; g.beginPath(); g.roundRect(-46, 56, 92, 20, 10); g.fill(); g.fillStyle = fade(g, -13, 0, 13, 0, ['#8d98a5', '#f6f8fa', '#9aa5b2']); g.beginPath(); g.roundRect(-13, 0, 26, 74, 13); g.fill(); g.restore();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#0b1b3a'; g.font = '900 46px Head, "Arial Black", sans-serif'; g.fillText('PAWSOME', 60, H - 62); g.font = '600 30px Text, system-ui, sans-serif'; g.textAlign = 'right'; g.fillText('A website run entirely by dogs', W - 60, H - 64); return c;
}

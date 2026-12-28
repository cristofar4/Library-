// One texture with 64 book spines, set with the library's own titles.
// red = foil/ink, green = paper label, blue = raised bands
import * as T from '../vendor/three.module.min.js';
import { BOOKS } from './books.js';
import { font } from './story/paper.js';
let tex;
export const COLS = 32,
  ROWS = 2;
export function spineAtlas() {
  if (tex) return tex;
  const w = 64,
    h = 768,
    c = document.createElement('canvas');
  c.width = w * COLS;
  c.height = h * ROWS;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'lighter';
  const R = '#f00',
    G = '#0f0',
    B = '#00f',
    bar = (y, t, s = 6, col = R) => {
      x.fillStyle = col;
      x.fillRect(s, y, w - s * 2, t);
    };
  const line = (txt, y0, y1, size, wt, st, fam, col, dx = 0) => {
    x.save();
    x.translate(w / 2 + dx, (y0 + y1) / 2);
    x.rotate(Math.PI / 2);
    let s = size;
    x.font = font(s, wt, st, fam);
    const m = x.measureText(txt).width;
    if (m > y1 - y0) {
      s *= (y1 - y0) / m;
      x.font = font(s, wt, st, fam);
    }
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = col;
    x.fillText(txt, 0, 2);
    x.restore();
  };
  const gem = (y, r, k) => {
    x.fillStyle = R;
    x.beginPath();
    if (k % 3 == 0) x.arc(w / 2, y, r, 0, 7);
    else if (k % 3 == 1) {
      x.moveTo(w / 2, y - r * 1.4);
      x.lineTo(w / 2 + r, y);
      x.lineTo(w / 2, y + r * 1.4);
      x.lineTo(w / 2 - r, y);
    } else
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2,
          q = i % 2 ? r * 0.45 : r * 1.2;
        x[i ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * q, y + Math.sin(a) * q);
      }
    x.fill();
  };
  for (let i = 0; i < COLS * ROWS; i++) {
    const b = BOOKS[i % BOOKS.length],
      alt = i >= COLS,
      k = (i * 5 + (alt ? 3 : 0)) % 6;
    x.save();
    x.translate((i % COLS) * w, ((i / COLS) | 0) * h);
    x.beginPath();
    x.rect(0, 0, w, h);
    x.clip();
    const t = b.t.replace(/^(The|A) /, '').toUpperCase(),
      a = b.a.split(' ').at(-1).toUpperCase();
    if (k == 0) {
      bar(40, 5);
      bar(52, 3);
      x.fillStyle = G;
      x.fillRect(7, 110, w - 14, 430);
      line(t, 124, 526, 40, 800, 75, 'Archivo', R);
      bar(590, 3);
      gem(640, 12, i);
      bar(700, 3);
      bar(710, 6);
    }
    if (k == 1) {
      line(t, 50, 560, 56, 900, 62.5, 'Archivo', R);
      bar(600, 4);
      line(a, 616, 720, 26, 600, 100, 'Archivo', R);
    }
    if (k == 2) {
      bar(30, 3);
      gem(70, 14, i + 1);
      bar(110, 3);
      line(t, 140, 520, 34, 500, 100, 'Literata', R);
      bar(560, 3);
      gem(600, 14, i + 1);
      bar(640, 3);
      line(a, 655, 740, 22, 500, 100, 'Archivo', R);
    }
    if (k == 3) {
      for (const y of [60, 200, 340, 480, 620]) {
        bar(y, 12, 0, B);
        bar(y - 4, 2);
        bar(y + 14, 2);
      }
      line(t, 84, 330, 40, 800, 75, 'Archivo', R);
      gem(410, 13, i);
      gem(550, 13, i);
      gem(690, 13, i);
    }
    if (k == 4) {
      x.fillStyle = G;
      x.fillRect(0, 60, w, 120);
      gem(120, 22, 2);
      line(t, 210, 640, 46, 800, 87.5, 'Archivo', R);
      bar(680, 8);
      bar(700, 3);
    }
    if (k == 5) {
      bar(24, 10);
      bar(720, 10);
      line(t, 60, 640, 30, 700, 100, 'Archivo', R, 11);
      line(a, 60, 640, 20, 400, 100, 'Archivo', R, -16);
    }
    x.restore();
  }
  tex = new T.CanvasTexture(c);
  tex.colorSpace = T.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.anisotropy = 8;
  return tex;
}

// A pop-up book. The covers swing open and the paper stands up out of the fold.
import * as T from '../vendor/three.module.min.js';
import { font } from './story/paper.js';
import { voice, hash, cl, lerp, ss, Spring, calm } from './util.js';
import { snd } from './sound.js';
const PW = 2.25,
  PH = 3.05,
  TH = 0.17,
  PAPER = '#fbf6ea',
  INK = '#17161b';
// who stands up in which book: [cut-out, width, x, depth (-1 back to 1 front), paper colour (0 keeps its own), how far off the page]
const CAST = {
  'moby-dick': {
    s: ['waves', '#2450d6', '#7fa4ff'],
    p: [
      ['ship3', 1.15, 1.45, -0.1, '#fbf6ea'],
      ['gull0', 0.75, -1.5, -0.45, '#fbf6ea', 1.75],
      ['gull1', 0.55, 0.95, -0.6, '#fbf6ea', 2.25],
    ],
  },
  leagues: {
    s: ['waves', '#0f7f78', '#5fd4c2'],
    p: [
      ['fish9_1', 1.05, -1.4, 0.05, '#ffc21c', 0.75],
      ['fish9_0', 0.95, 1.45, 0.2, '#ff6b4a', 0.55],
      ['octopus17', 1.1, 1.5, -0.55, '#ff6b4a', 0.55],
    ],
  },
  'treasure-island': {
    s: ['waves', '#2aa7a0', '#a4ecdf'],
    p: [
      ['ship3', 1.05, -1.6, -0.35, '#fbf6ea'],
      ['key15', 0.42, 1.75, 0.2, '#ffc21c'],
      ['parrot8', 0.55, 1.15, 0.35, '#4fd08a', 0.25],
    ],
  },
  frankenstein: {
    s: ['bricks', '#3a3a48', '#6a6a80'],
    p: [
      ['clock14', 0.52, -1.6, -0.2, '#ffc21c'],
      ['cloud3', 1.1, 1.45, -0.55, '#8fa3b8', 1.6],
      ['lamp2', 0.34, 1.7, 0.15, '#ffc21c'],
    ],
  },
  dracula: {
    s: ['hills', '#17161b', '#7a1420'],
    p: [
      ['moon17', 0.95, 1.5, -0.6, '#ffd84a', 1.55],
      ['bat11', 1.25, -1.3, -0.25, '#ff5a4a', 1.75],
      ['bat9', 0.9, 1.35, 0.15, '#ff5a4a', 0.95],
    ],
  },
  'jane-eyre': {
    s: ['grass', '#3d5a48', '#86a892'],
    p: [
      ['chair7', 0.85, -1.45, 0.05, '#f4a3b8'],
      ['clock14', 0.5, 1.75, -0.25, '#fbf6ea'],
      ['lamp1', 0.6, 1.2, -0.5, '#ffc21c', 1.35],
    ],
  },
  'secret-garden': {
    s: ['grass', '#0f9467', '#8be3b4'],
    p: [
      ['fern7', 0.8, -1.65, -0.2, 0],
      ['leaves18', 0.75, 1.6, -0.3, 0],
      ['key2', 0.62, 1.3, 0.35, '#ffc21c', 0.15],
      ['swan3', 0.55, -1.1, 0.15, '#fbf6ea', 1.7],
    ],
  },
  alice: {
    s: ['grass', '#0f9467', '#8be3b4'],
    p: [
      ['hare12', 1.35, -1.5, 0.1, '#ffc21c'],
      ['queen15', 1.2, 1.5, 0.0, 0],
      ['cards3', 0.5, 0.85, -0.55, 0, 1.65],
      ['tea2', 0.5, -0.75, 0.45, '#fbf6ea'],
    ],
  },
  'war-of-the-worlds': {
    s: ['hills', '#6b2a18', '#e2653a'],
    p: [
      ['farm12', 1.1, -1.5, 0.05, '#ffd0a0'],
      ['cow18', 0.62, 1.55, 0.3, '#fbf6ea'],
      ['cloud5', 1.05, 1.5, -0.55, '#ff8a5a', 1.55],
    ],
  },
  'time-machine': {
    s: ['hills', '#4c2a86', '#b79be8'],
    p: [
      ['clock13', 1.0, -1.45, 0.05, '#ffc21c'],
      ['watch12', 0.72, 1.55, 0.15, '#7fe0d0', 0.1],
      ['clock2', 0.66, 1.35, -0.5, '#fbf6ea', 0.3],
    ],
  },
  'earth-to-moon': {
    s: ['clouds', '#fbf6ea', '#b9c6e8'],
    p: [
      ['moon8', 1.15, 1.45, -0.45, '#fff3c4', 1.25],
      ['balloon7', 0.82, -1.55, -0.2, '#ff6b4a', 0.75],
      ['star17', 0.7, -1.0, -0.65, '#8fb0ff', 1.7],
    ],
  },
  kwaidan: {
    s: ['waves', '#1f8a80', '#9fe6d8'],
    p: [
      ['moon17', 0.8, 1.45, -0.55, '#fff3c4', 1.6],
      ['leaves12', 1.0, -1.55, -0.2, '#ff8a72'],
      ['hokusai15', 1.2, 1.45, 0.25, 0],
    ],
  },
  'book-of-tea': {
    s: ['clouds', '#e7d7b4', '#c9b482'],
    p: [
      ['tea17', 1.15, -1.4, 0.1, '#7fc7b4'],
      ['tea1', 0.95, 1.4, 0.3, '#fbf6ea'],
      ['leaves7', 0.85, 1.6, -0.45, '#4f9a6e', 0.2],
    ],
  },
  'dorian-gray': {
    s: ['grass', '#0c5a42', '#4fc39a'],
    p: [
      ['chair13', 0.78, -1.5, 0.1, '#ffc21c'],
      ['leaves15', 1.15, 1.45, -0.3, '#7fe0b0'],
      ['keyhole9', 0.42, 1.55, 0.35, '#ffc21c', 0.2],
    ],
  },
  gatsby: {
    s: ['waves', '#143a8a', '#6d9bff'],
    p: [
      ['horn12', 1.0, -1.45, 0.15, '#ffc21c'],
      ['tea1', 0.6, 1.55, 0.35, '#fbf6ea'],
      ['lamp2', 0.32, 1.75, -0.25, '#7fe0b0'],
      ['swan5', 0.7, 1.1, -0.55, '#fbf6ea', 1.9],
    ],
  },
  metamorphosis: {
    s: ['bricks', '#5b3a9a', '#a98ae0'],
    p: [
      ['beetle2', 0.85, 1.5, 0.1, '#8be36a'],
      ['chair7', 0.85, -1.5, 0.0, '#ff8a72'],
      ['clock2', 0.55, -0.95, -0.55, '#fbf6ea', 1.3],
    ],
  },
  'sleepy-hollow': {
    s: ['hills', '#7a2f12', '#ff9a4a'],
    p: [
      ['moon17', 0.9, 1.5, -0.55, '#ffd84a', 1.35],
      ['horse14', 1.35, -1.35, 0.15, '#fbf6ea'],
      ['bat9', 0.75, 1.3, 0.1, '#17161b', 0.95],
    ],
  },
  midsummer: {
    s: ['grass', '#1b7a5a', '#8be3b4'],
    p: [
      ['moon8', 0.85, 1.5, -0.55, '#fff3c4', 1.55],
      ['fern7', 0.8, -1.65, -0.15, 0],
      ['leaves8', 0.95, 1.55, 0.0, '#4fc39a'],
      ['beetle2', 0.34, -1.05, 0.5, '#ffc21c'],
    ],
  },
  souls: {
    s: ['hills', '#8a6a3a', '#e0c48a'],
    p: [
      ['book8', 1.25, -1.4, 0.1, '#fbf6ea'],
      ['lamp1', 0.7, 1.45, -0.3, '#ffc21c', 0.9],
      ['fern7', 0.95, 1.45, 0.15, '#c9b06a'],
    ],
  },
  'call-of-the-wild': {
    s: ['hills', '#e9f4f8', '#9cc7da'],
    p: [
      ['farm12', 1.1, 1.45, 0.05, '#d9ecf5'],
      ['cloud3', 1.0, -1.45, -0.5, '#fbf6ea', 1.6],
      ['moon17', 0.7, 1.45, -0.6, '#fff3c4', 1.75],
    ],
  },
  'arabian-nights': {
    s: ['hills', '#d9912a', '#ffd98a'],
    p: [
      ['elephant2', 1.35, -1.4, 0.1, '#ff8a72'],
      ['lamp1', 0.7, 1.55, -0.4, '#ffc21c', 1.05],
      ['snake13', 0.7, 1.45, 0.35, '#5fd4a2'],
    ],
  },
  'pride-prejudice': {
    s: ['grass', '#5f8f4a', '#cfe8a4'],
    p: [
      ['umbrella0', 0.85, 1.45, -0.1, '#f4a3b8', 0.35],
      ['chair13', 0.75, -1.55, 0.1, '#fbf6ea'],
      ['horse14', 0.95, 1.3, 0.4, '#d9a066'],
    ],
  },
  sherlock: {
    s: ['bricks', '#4a3a30', '#8f7460'],
    p: [
      ['lamp2', 0.4, -1.75, -0.1, '#ffc21c'],
      ['watch0', 0.75, 1.55, 0.15, '#ffc21c', 0.1],
      ['hand6', 0.9, -1.0, 0.45, '#fbf6ea', 0.15],
      ['cloud6', 0.95, 1.45, -0.55, '#b9b6a8', 1.3],
    ],
  },
  'wind-willows': {
    s: ['waves', '#2f7f6a', '#a6e3c4'],
    p: [
      ['fern7', 0.8, 1.65, -0.2, 0],
      ['leaves15', 1.1, -1.5, -0.25, '#8be3b4'],
      ['fish9_0', 0.8, 1.4, 0.4, '#ff8a72', 0.25],
      ['swan3', 0.5, 1.05, -0.55, '#17161b', 2.0],
    ],
  },
  'peter-rabbit': {
    s: ['grass', '#4f9a3a', '#c4ec8a'],
    p: [
      ['leaves18', 0.75, -1.65, -0.2, 0],
      ['fern7', 0.7, 1.7, -0.2, 0],
      ['swan3', 0.55, 1.25, -0.5, '#ff8a72', 1.7],
      ['beetle16', 0.4, -1.25, 0.5, '#ff6b4a'],
    ],
  },
  oz: {
    s: ['bricks', '#ffc21c', '#ffe48a'],
    p: [
      ['tornado10', 0.95, 1.5, -0.45, '#a9b7c4', 0.55],
      ['farm12', 0.95, 1.2, 0.35, '#fbf6ea', 0.25],
      ['balloon2', 0.8, -1.6, -0.3, '#4fc39a', 0.9],
      ['lion5', 0.75, -1.35, 0.35, 0],
    ],
  },
  pinocchio: {
    s: ['waves', '#2aa7a0', '#a4ecdf'],
    p: [
      ['whale10', 1.35, 1.35, 0.3, '#8fb0ff'],
      ['clock13', 0.85, -1.55, 0.05, '#fbf6ea'],
      ['beetle16', 0.42, -0.85, 0.5, '#8be36a'],
    ],
  },
  'peter-pan': {
    s: ['clouds', '#fbf6ea', '#a9cbe8'],
    p: [
      ['ship3', 1.1, -1.5, 0.0, '#fbf6ea', 0.3],
      ['clock2', 0.62, 1.6, 0.15, '#ffc21c'],
      ['moon8', 0.85, 1.35, -0.55, '#fff3c4', 1.65],
    ],
  },
  'jungle-book': {
    s: ['grass', '#0c5a42', '#4fc39a'],
    p: [
      ['tiger3', 1.0, -1.55, 0.05, 0],
      ['monkey6', 0.95, 1.5, -0.1, 0, 0.35],
      ['snake13', 0.62, 1.2, 0.45, '#ffc21c'],
      ['leaves8', 1.0, 1.6, -0.6, '#0f9467', 0.9],
    ],
  },
  grimm: {
    s: ['grass', '#6b3a1c', '#c98a4a'],
    p: [
      ['farm18', 0.95, -1.5, 0.0, '#ffb27a'],
      ['key2', 0.55, 1.6, 0.3, '#ffc21c', 0.1],
      ['fern7', 0.75, 1.65, -0.35, 0],
      ['swan5', 0.6, 1.05, -0.6, '#17161b', 1.9],
    ],
  },
  andersen: {
    s: ['clouds', '#fbf6ea', '#8fb0ff'],
    p: [
      ['swan5', 0.8, -1.4, -0.25, '#ffc21c', 1.55],
      ['umbrella14', 0.95, 1.45, 0.0, '#ff6b4a', 0.35],
      ['star17', 0.62, -1.6, 0.15, '#8fb0ff', 0.1],
    ],
  },
  'velveteen-rabbit': {
    s: ['grass', '#4f9a6e', '#bfe8c4'],
    p: [
      ['horse14', 1.15, -1.45, 0.1, '#e0b080'],
      ['fern7', 0.75, 1.65, -0.2, 0],
      ['clock13', 0.7, 1.4, 0.35, '#fbf6ea'],
    ],
  },
};
const LIGHT = {
  Dark: ['#8fa8d8', 1.0, '#ffe3b4', 3.4],
  Space: ['#a9a4e8', 1.25, '#fff0d0', 3.4],
  Sea: ['#d9f0ff', 1.9, '#fff4de', 3.0],
  Love: ['#ffe4e0', 1.9, '#fff0dc', 3.0],
  Storybook: ['#fff6e4', 2.0, '#fff4de', 3.1],
  Wonder: ['#fff0d8', 1.8, '#fff0d8', 3.1],
  True: ['#fff6e4', 1.8, '#fff4de', 3.1],
};
const canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  },
  tex = (c) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  };
const rgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  },
  shade = (h, k) => {
    const c = rgb(h).map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));
    return `rgb(${c})`;
  };
const load = async (u) => {
  const r = await fetch(u);
  if (!r.ok) throw Error(u);
  return createImageBitmap(await r.blob());
};
// our cut-outs keep their white rim in half-strength alpha; turn that into printable paper
const keep = new Map();
async function cutTex(name, fill) {
  const id = name + fill;
  if (keep.has(id)) return keep.get(id);
  const b = await load(`assets/cut/${name}.webp`),
    k = Math.min(1, 640 / Math.max(b.width, b.height)),
    w = Math.round(b.width * k),
    h = Math.round(b.height * k),
    [c, x] = canvas(w, h);
  x.drawImage(b, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h),
    d = im.data,
    F = fill ? rgb(fill) : null,
    I = rgb(INK),
    P = rgb(PAPER);
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255,
      m = ss(0.55, 0.95, a),
      l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    for (let j = 0; j < 3; j++) {
      const v = F ? I[j] + (F[j] - I[j]) * l : d[i + j];
      d[i + j] = P[j] + (v - P[j]) * m;
    }
    d[i + 3] = 255 * ss(0.12, 0.42, a);
  }
  x.putImageData(im, 0, 0);
  const q = { t: tex(c), r: h / w };
  keep.set(id, q);
  return q;
}
// a long strip of ground, die-cut along the top
function ground(kind, a, b, seed) {
  const W = 1400,
    H = 260,
    [c, x] = canvas(W, H),
    top = (u) => {
      const n = u * Math.PI * 2;
      if (kind === 'waves') return 70 + 46 * Math.abs(Math.sin(n * 4.5 + seed)) + 10 * Math.sin(n * 2 + seed);
      if (kind === 'hills') return 92 + 48 * Math.sin(n * 1.3 + seed) + 16 * Math.sin(n * 3.1 + seed * 2);
      if (kind === 'clouds') {
        const f = (u * 9 + seed) % 1;
        return 118 - 66 * Math.sqrt(Math.max(0, 1 - (f * 2 - 1) ** 2)) - 14 * Math.sin(n + seed);
      }
      if (kind === 'bricks') return (u * 13 + seed) % 1 < 0.55 ? 52 : 98;
      const f = (u * 46 + seed * 7) % 1,
        i = Math.floor(u * 46 + seed * 7);
      return 110 - (1 - Math.abs(f * 2 - 1)) * (50 + 48 * hash(i, seed));
    };
  const path = (o) => {
    x.beginPath();
    x.moveTo(0, H);
    for (let i = 0; i <= 700; i++) x.lineTo(i * 2, top(i / 700) + o);
    x.lineTo(W, H);
    x.closePath();
  };
  path(0);
  x.fillStyle = PAPER;
  x.fill();
  path(13);
  x.save();
  x.clip();
  const g = x.createLinearGradient(0, 40, 0, H);
  g.addColorStop(0, b);
  g.addColorStop(1, a);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.lineWidth = 3;
  x.strokeStyle = shade(a[0] === '#' ? a : '#333333', -0.55);
  x.globalAlpha = 0.62;
  if (kind === 'bricks') {
    for (let r = 0; r < 7; r++) {
      const y = 60 + r * 34;
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
      for (let q = 0; q < 22; q++) {
        x.beginPath();
        const X = q * 70 + (r % 2) * 35;
        x.moveTo(X, y);
        x.lineTo(X, y + 34);
        x.stroke();
      }
    }
  } else if (kind === 'grass')
    for (let i = 0; i < 260; i++) {
      const X = hash(i, seed) * W,
        y = 110 + hash(i, seed + 1) * 120;
      x.beginPath();
      x.moveTo(X, y + 34);
      x.quadraticCurveTo(X + 2, y + 10, X + (hash(i, 9) - 0.5) * 20, y);
      x.stroke();
    }
  else
    for (let r = 1; r < 9; r++) {
      x.beginPath();
      x.lineWidth = 1.2 + r * 0.45;
      for (let i = 0; i <= 350; i++) x.lineTo(i * 4, top(i / 350) + 14 + r * 15 + 3 * Math.sin(i * 0.2 + r));
      x.stroke();
    }
  x.restore();
  return { t: tex(c), r: H / W };
}
// the title, cut out of paper
function letters(b) {
  const v = voice(Math.max(30, b.s)),
    W = 1500,
    words = b.t.split(' '),
    [m, q] = canvas(8, 8);
  q.font = font(200, v.wt, v.st);
  const lines = [];
  if (q.measureText(b.t).width > 1750 && words.length > 2) {
    let best = 1,
      bd = 1e9;
    for (let i = 1; i < words.length; i++) {
      const d = Math.max(q.measureText(words.slice(0, i).join(' ')).width, q.measureText(words.slice(i).join(' ')).width);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    lines.push(words.slice(0, best).join(' '), words.slice(best).join(' '));
  } else lines.push(b.t);
  const wide = Math.max(...lines.map((l) => q.measureText(l).width)),
    px = Math.min(250, (200 * (W - 90)) / wide),
    lh = px * 0.86,
    H = Math.ceil(lines.length * lh + px * 0.36),
    [c, x] = canvas(W, H);
  x.font = font(px, v.wt, v.st);
  x.textAlign = 'center';
  x.lineJoin = 'round';
  const y = (i) => px * 0.95 + i * lh;
  lines.forEach((l, i) => {
    x.strokeStyle = PAPER;
    x.lineWidth = px * 0.24;
    x.strokeText(l, W / 2, y(i));
  });
  const lum = rgb(b.k),
    dk = lum[0] * 0.3 + lum[1] * 0.59 + lum[2] * 0.11 > 165;
  lines.forEach((l, i) => {
    x.fillStyle = dk ? INK : b.k;
    x.fillText(l, W / 2, y(i));
  });
  return { t: tex(c), r: H / W, w: Math.min(3.7, (((wide * px) / 200 + 60) / W) * 3.7) / (((wide * px) / 200 + 60) / W) };
}
// every cover carries the book's own sound wave
export function cover(b, W = 760, H = 1030) {
  const [c, x] = canvas(W, H),
    c0 = rgb(b.k),
    dk = c0[0] * 0.3 + c0[1] * 0.59 + c0[2] * 0.11 > 150,
    ink = dk ? INK : '#fff6e0',
    gold = dk ? 'rgba(23,22,27,.7)' : '#ffd98a';
  x.fillStyle = b.k;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.035)`;
    x.fillRect(hash(i, 1) * W, hash(i, 2) * H, 2 + hash(i, 3) * 26, 1.4);
  }
  x.strokeStyle = gold;
  x.lineWidth = 8;
  x.strokeRect(38, 38, W - 76, H - 76);
  x.lineWidth = 2.5;
  x.strokeRect(54, 54, W - 108, H - 108);
  const v = voice(Math.max(14, b.s)),
    words = b.t.split(' ');
  let px = 190,
    L;
  for (; px > 40; px -= 6) {
    x.font = font(px, v.wt, v.st);
    L = [''];
    for (const w of words) {
      const t = L.at(-1) ? L.at(-1) + ' ' + w : w;
      if (x.measureText(t).width > W - 170 && L.at(-1)) L.push(w);
      else L[L.length - 1] = t;
    }
    if (L.every((l) => x.measureText(l).width <= W - 170) && L.length * px * 0.9 < H * 0.5) break;
  }
  x.fillStyle = ink;
  x.textBaseline = 'alphabetic';
  L.forEach((l, i) => x.fillText(l, 84, 110 + px * 0.78 + i * px * 0.9));
  x.font = font(40, 550, 100);
  x.fillText(b.a, 86, H - 92);
  const n = b.w.length,
    w = (W - 170) / n;
  x.fillStyle = gold;
  for (let i = 0; i < n; i++) {
    const h = 8 + 150 * (+b.w[i] / 9);
    x.fillRect(86 + i * w, H - 260 - h / 2, w * 0.62, h);
  }
  return c;
}
function page(b, side) {
  const [c, x] = canvas(700, 950);
  x.fillStyle = '#fdf8ec';
  x.fillRect(0, 0, 700, 950);
  const g = x.createLinearGradient(side ? 0 : 700, 0, side ? 120 : 580, 0);
  g.addColorStop(0, 'rgba(120,80,30,.38)');
  g.addColorStop(1, 'rgba(120,80,30,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 700, 950);
  x.fillStyle = 'rgba(23,22,27,.82)';
  x.font = font(31, 480, 100, 'Literata');
  const src = b.open.split(' '),
    half = Math.ceil(src.length / 2),
    words = side ? src.slice(half) : src.slice(0, half);
  let l = '',
    y = 660;
  const put = () => {
    x.fillText(l, side ? 78 : 62, y);
    y += 45;
    l = '';
  };
  for (const w of words) {
    if (x.measureText(l + ' ' + w).width > 560) {
      put();
      if (y > 900) break;
    }
    l = l ? l + ' ' + w : w;
  }
  if (l && y <= 905) put();
  return tex(c);
}

export class Popup {
  constructor(cv) {
    const r = (this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }));
    r.setClearColor(0, 0);
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    this.cv = cv;
    const s = (this.s = new T.Scene());
    this.cam = new T.PerspectiveCamera(26, 1, 0.1, 60);
    this.hemi = new T.HemisphereLight('#fff', '#d9b890', 1.8);
    this.key = new T.DirectionalLight('#fff', 3);
    this.key.position.set(-3.6, 6.2, 4.6);
    this.key.castShadow = true;
    const c = this.key.shadow;
    c.mapSize.set(2048, 2048);
    Object.assign(c.camera, { left: -4.2, right: 4.2, top: 4.4, bottom: -3.2, near: 1, far: 16 });
    c.bias = -0.0006;
    c.normalBias = 0.018;
    c.radius = 4;
    this.rim = new T.PointLight('#ffb070', 0, 9, 1.4);
    this.rim.position.set(0, 1.0, 1.7);
    s.add(this.hemi, this.key, this.rim);
    const tb = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.34 }));
    tb.rotation.x = -Math.PI / 2;
    tb.receiveShadow = true;
    s.add(tb);
    this.book = new T.Group();
    s.add(this.book);
    this.yaw = new Spring(0, 60, 11);
    this.pit = new Spring(0, 60, 11);
    this.items = [];
    this.t = -1;
    this.closing = 0;
    this.shift = 0;
  }
  size(w, h, side) {
    this.w = w;
    this.h = h;
    this.side = side;
    this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  async set(b) {
    const my = (this.id = b.id);
    this.t = -1;
    this.b = b;
    const set = CAST[b.id],
      M = (o, cast = true) => new T.MeshStandardMaterial({ roughness: 0.82, side: T.DoubleSide, ...o }),
      mats = [];
    const [plate, ...cuts] = await Promise.all([load(`assets/plates/${b.id}.webp`), ...set.p.map((p) => cutTex(p[0], p[4]))]);
    if (this.id !== my) return false;
    const G = this.book;
    G.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        for (const m of [].concat(o.material)) {
          if (m.map && !m.keep) m.map.dispose();
          m.dispose();
        }
      }
    });
    G.clear();
    this.items = [];
    const cloth = M({ color: b.k, roughness: 0.6 }),
      edge = M({ color: '#efe3c6', roughness: 0.95 }),
      box = (w, h, d, m) => {
        const q = new T.Mesh(new T.BoxGeometry(w, h, d), m);
        q.castShadow = q.receiveShadow = true;
        return q;
      };
    // right half stays put, left half swings
    this.left = new T.Group();
    this.left.position.y = TH + 0.05;
    G.add(this.left);
    const ct = tex(cover(b));
    ct.center.set(0.5, 0.5);
    ct.rotation = Math.PI;
    const front = M({ map: ct, roughness: 0.55 });
    const lc = box(PW + 0.1, 0.05, PH + 0.14, [cloth, cloth, cloth, front, cloth, cloth]);
    lc.position.set(-(PW + 0.1) / 2, -TH - 0.025, 0);
    this.left.add(lc);
    const rc = box(PW + 0.1, 0.05, PH + 0.14, cloth);
    rc.position.set((PW + 0.1) / 2, 0.025, 0);
    G.add(rc);
    const lp = box(PW, TH, PH, [edge, edge, M({ map: page(b, 0) }), edge, edge, edge]);
    lp.position.set(-PW / 2, -TH / 2, 0);
    this.left.add(lp);
    const rp = box(PW, TH, PH, [edge, edge, M({ map: page(b, 1) }), edge, edge, edge]);
    rp.position.set(PW / 2, 0.05 + TH / 2, 0);
    G.add(rp);
    const Y = TH + 0.05;
    const put = (t, w, ratio, x, z, lift, delay, o = {}) => {
      const h = w * ratio,
        g = new T.Group();
      g.position.set(x, Y, z);
      const m = new T.Mesh(new T.PlaneGeometry(w, h), M({ map: t, alphaTest: 0.5, ...(o.m || {}) }));
      m.material.keep = o.keep;
      m.position.y = h / 2 + lift;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      if (lift > 0.12) {
        const st = new T.Mesh(new T.PlaneGeometry(0.075, lift + h * 0.3), M({ color: PAPER }));
        st.position.set(0, (lift + h * 0.3) / 2, -0.012);
        st.castShadow = true;
        g.add(st);
      }
      g.visible = false;
      G.add(g);
      const it = {
        g,
        m,
        r: new Spring(0, 95, 7.5),
        at: delay,
        z,
        lift,
        sway: o.sway ?? (lift > 0.12 ? 0.05 : 0.018),
        ph: x * 2 + z * 3,
        hop: new Spring(0, 220, 9),
        y0: m.position.y,
        done: 0,
      };
      m.userData.it = it;
      this.items.push(it);
      return it;
    };
    // the classic plate at the back, on a coloured card
    {
      const pw = plate.width,
        ph = plate.height,
        land = pw / ph > 1.05,
        h = land ? 2.35 : 2.75,
        w = Math.min(3.6, (h * pw) / ph),
        pad = Math.round(Math.max(pw, ph) * 0.032),
        [c, x] = canvas(pw + pad * 2, ph + pad * 2);
      x.fillStyle = PAPER;
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(plate, pad, pad);
      put(tex(c), w, c.height / c.width, 0, -1.02, 0, 0.0, { sway: 0.006 });
      const [d, y] = canvas(1200, 640),
        dark = b.mood === 'Dark' || b.mood === 'Space';
      const top = (u) => 120 + 70 * Math.sin(u * Math.PI) * -1 + 30 * Math.abs(Math.sin(u * Math.PI * 7));
      const path = (o) => {
        y.beginPath();
        y.moveTo(0, 640);
        for (let i = 0; i <= 300; i++) y.lineTo(i * 4, top(i / 300) + o);
        y.lineTo(1200, 640);
        y.closePath();
      };
      path(0);
      y.fillStyle = PAPER;
      y.fill();
      path(15);
      y.save();
      y.clip();
      y.fillStyle = shade(set.s[2], dark ? -0.25 : 0.1);
      y.fillRect(0, 0, 1200, 640);
      y.strokeStyle = shade(set.s[1], dark ? -0.2 : 0);
      y.lineWidth = 4;
      for (let i = 0; i < 90; i++) {
        const a = (-Math.PI * i) / 89;
        y.beginPath();
        y.moveTo(600, 620);
        y.lineTo(600 + Math.cos(a) * 1200, 620 + Math.sin(a) * 1200);
        y.stroke();
      }
      y.restore();
      put(tex(d), 4.15, 640 / 1200, 0, -1.24, 0, 0.06, { sway: 0.004 });
    }
    set.p.forEach((p, i) => {
      const q = cuts[i];
      put(q.t, p[1] * 1.12, q.r, p[2], p[3] * 1.0, p[5] || 0, 0.16 + i * 0.1, { keep: true });
    });
    const [k, a, c2] = set.s;
    const g1 = ground(k, a, c2, 1.3),
      g2 = ground(k, shade2(a, 0.18), c2, 2.9);
    put(g2.t, 4.25, g2.r * 0.82, 0, 0.62, 0, 0.22, { sway: 0.006 });
    put(g1.t, 4.3, g1.r * 0.7, 0, 0.98, 0, 0.3, { sway: 0.006 });
    const l = letters(b);
    put(l.t, Math.min(4.1, l.w), l.r, 0, 1.3, 0, 0.42, { sway: 0.004 });
    const L = LIGHT[b.mood] || LIGHT.Storybook;
    this.hemi.color.set(L[0]);
    this.hemi.intensity = L[1];
    this.key.color.set(L[2]);
    this.key.intensity = L[3];
    this.rim.intensity = b.mood === 'Dark' ? 7 : b.mood === 'Space' ? 5 : 0;
    this.t = 0;
    this.closing = 0;
    this.thud = this.popn = 0;
    if (calm) {
      this.t = 9;
      this.items.forEach((i) => {
        i.r.x = i.r.to = 1;
      });
    }
    return true;
  }
  shut() {
    this.closing = this.closing || 0.0001;
    return new Promise((r) => setTimeout(r, calm ? 0 : 460));
  }
  look(nx, ny) {
    this.yaw.to = nx * 0.3;
    this.pit.to = ny * 0.1;
  }
  poke(nx, ny) {
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(nx, ny), this.cam);
    const h = ray.intersectObjects(this.items.map((i) => i.m))[0];
    if (h) {
      const it = h.object.userData.it;
      it.hop.v = 5.5;
      snd.pop(40 + Math.random() * 50, h.point.x / 2.5);
      return true;
    }
  }
  frame(t, dt) {
    if (this.t < 0) return;
    this.t += dt;
    if (this.closing) this.closing += dt;
    const T0 = this.t,
      back = this.closing ? 1 - ss(0.05, 0.42, this.closing) : 1,
      o = ss(0.3, 1.05, T0) * back,
      drop = T0 < 0.3 ? 1 - (T0 / 0.3) ** 2 : 0,
      bounce = T0 > 0.3 && T0 < 0.55 ? Math.sin(((T0 - 0.3) / 0.25) * Math.PI) * 0.07 : 0;
    if (T0 > 0.28 && !this.thud) {
      this.thud = 1;
      snd.thud(0.5);
    }
    this.left.rotation.z = -Math.PI * (1 - o) + 0.02 * o;
    this.book.position.y = drop * 3.2 + bounce;
    this.book.rotation.z = drop * 0.3;
    this.book.rotation.x = drop * -0.3;
    for (const i of this.items) {
      const go = T0 > 0.84 + i.at * 0.9 && !this.closing;
      i.r.to = go ? 1 : 0;
      if (go && !i.done) {
        i.done = 1;
        snd.pop(30 + 60 * i.at, i.g.position.x / 3);
      }
      if (this.closing) {
        i.r.k = 200;
        i.r.c = 26;
      }
      const r = i.r.step(dt),
        f = cl(1 - r, -0.25, 1);
      i.g.visible = r > 0.015;
      const s = i.z < 0 ? 1 : -1;
      i.g.rotation.x = ((s * f * Math.PI) / 2) * 0.985 + i.sway * Math.sin(t * 1.3 + i.ph) * 0.5;
      i.g.rotation.z = i.sway * Math.sin(t * 1.05 + i.ph * 1.7);
      i.m.position.y = i.y0 + Math.max(0, i.hop.step(dt)) * 0.35;
    }
    const yaw = this.yaw.step(dt),
      pit = this.pit.step(dt),
      cx = lerp(PW / 2, 0, o),
      asp = this.w / this.h,
      fit = this.side ? 1 : 1,
      need = this.side ? 5.2 / (asp * 0.6) : 5.1 / asp,
      D = Math.max(this.side ? 10.4 : 9.7, (need / 2 / Math.tan((13 * Math.PI) / 180)) * fit),
      a = yaw + Math.sin(t * 0.35) * 0.035,
      e = 0.5 - pit;
    const tx = cx,
      ty = 1.16 * o + 0.1,
      Cx = tx + Math.sin(a) * Math.cos(e) * D,
      Cy = ty + Math.sin(e) * D,
      Cz = Math.cos(a) * Math.cos(e) * D;
    this.cam.position.set(Cx, Cy, Cz);
    this.cam.lookAt(tx, ty, 0.05);
    if (this.side) this.cam.setViewOffset(this.w, this.h, this.w * 0.2, 0, this.w, this.h);
    else this.cam.clearViewOffset();
    this.r.render(this.s, this.cam);
  }
}
function shade2(h, k) {
  const n = rgb(h).map((v) =>
    Math.round(v * (1 - k))
      .toString(16)
      .padStart(2, '0'),
  );
  return '#' + n.join('');
}
export { CAST };

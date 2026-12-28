// The whole night, timed in beats. The site plays itself to this, and the film is cut to it.
import { SCENES, CUES, BEAT } from './sound.js';

// on this beat, be here in the story
const KEYS = [
  [0, 'night', 0],
  [4, 'night', 0.02],
  [6, 'night', 0.165],
  [7, 'night', 0.21],
  [9.2, 'night', 0.245],
  [9.8, 'night', 0.262],
  [10.4, 'night', 0.285],
  [11.2, 'night', 0.31],
  [14, 'night', 0.34],
  [14.7, 'night', 0.358],
  [16, 'night', 0.405],
  [17, 'night', 0.44],
  [20, 'night', 0.5],
  [20.8, 'night', 0.514],
  [21.2, 'night', 0.536],
  [23, 'night', 0.574],
  [23.6, 'night', 0.597],
  [25.4, 'night', 0.632],
  [28, 'night', 0.73],
  [29, 'night', 0.765],
  [31.4, 'night', 0.82],
  [35, 'night', 0.951],
  [36, 'fall', 0.05],
  [37.6, 'fall', 0.12],
  [41, 'fall', 0.38],
  [44, 'fall', 0.57],
  [46.6, 'fall', 0.82],
  [48, 'sea', 0.1],
  [49.4, 'sea', 0.18],
  [52.4, 'sea', 0.41],
  [54, 'sea', 0.56],
  [55.4, 'sea', 0.66],
  [57.8, 'sea', 0.84],
  [59.5, 'sea', 0.955],
  [60.2, 'jungle', 0.02],
  [61.6, 'jungle', 0.11],
  [64, 'jungle', 0.47],
  [65.4, 'jungle', 0.55],
  [68.8, 'jungle', 0.8],
  [70, 'jungle', 0.87],
  [72, 'storm', 0.183],
  [76, 'storm', 0.39],
  [78, 'storm', 0.48],
  [79.6, 'storm', 0.56],
  [83, 'storm', 0.8],
  [86, 'moon', 0.147],
  [88, 'moon', 0.24],
  [91.4, 'moon', 0.4],
  [93, 'moon', 0.47],
  [95.4, 'moon', 0.57],
  [96.4, 'moon', 0.61],
  [100, 'moon', 0.716],
  [102, 'home', 0.02],
  [105.4, 'home', 0.3],
  [108, 'home', 0.52],
  [110, 'home', 0.64],
  [112, 'home', 0.8],
  [116, 'home', 1],
];
export const STORY = 116,
  SHOUT = 100;
const PARTS = [
  [0, 'night'],
  [36, 'fall'],
  [48, 'sea'],
  [60, 'jungle'],
  [72, 'storm'],
  [84, 'moon'],
  [100, 'home'],
];

// a smooth line through every key that never runs backwards
export function timing(at) {
  const x = KEYS.map((k) => k[0]),
    y = KEYS.map((k) => at(k[1], k[2])),
    n = x.length,
    d = [],
    m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  m.push(0);
  const g = (b) => {
    if (b <= x[0]) return y[0];
    if (b >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (b > x[i + 1]) i++;
    const h = x[i + 1] - x[i],
      t = (b - x[i]) / h,
      u = t * t,
      w = u * t;
    return (2 * w - 3 * u + 1) * y[i] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * y[i + 1] + (w - u) * h * m[i + 1];
  };
  const when = (v) => {
    let a = 0,
      b = STORY;
    for (let i = 0; i < 40; i++) {
      const c = (a + b) / 2;
      g(c) < v ? (a = c) : (b = c);
    }
    return (a + b) / 2;
  };
  return {
    g,
    cues: CUES.map(([s, p, f]) => [when(at(s, p)), f]).sort((a, b) => a[0] - b[0]),
    when: (s, p) => when(at(s, p)),
    y,
    x,
  };
}

// what the band does on each beat of it
export function play(n, t, B) {
  if (n < 100) {
    if (n === 10 || n === 11) return; // he said shh
    if (n >= 21 && n < 24) {
      if (n === 23) {
        B.pizz(t, 'G4', 0.8, 0, 0.3);
        B.pizz(t + BEAT * 0.5, 'G4', 0.8, 0, 0.3);
        B.pizz(t + BEAT, 'Eb4', 0.95, 0, 1.2);
        B.pizz(t + BEAT, 'Eb3', 0.7, 0, 1.2);
      }
      return;
    } // caught. except one
    if (n >= 24 && n < 28) {
      if (n > 24)
        for (let k = 0; k < 4; k++) B.thump(t + (BEAT * k) / 4, 0.06 + 0.05 * (n - 25) + 0.012 * k, 58, { pan: k * 0.1 - 0.15 });
      return;
    }
    if (n >= 28 && n < 32) {
      B.bass(t, ['C2', 'C2', 'Ab1', 'G1'][n - 28], 0.8, 0.45);
      B.glass(t, ['C5', 'Eb5', 'Ab5', 'G5'][n - 28], 1.4, 0.16, n % 2 ? 0.4 : -0.4);
      return;
    }
    if (n >= 32 && n < 36) {
      for (let k = 0; k < 4; k++) {
        B.bow(t + (BEAT * k) / 4, ['G3', 'Ab3', 'B3', 'D4'][n - 32], BEAT / 4, 0.3 + (n - 32) * 0.22 + k * 0.04, -0.2);
        B.thump(t + (BEAT * k) / 4, 0.15 + (n - 32) * 0.13 + k * 0.03, 60);
      }
      if (n === 34) B.swell(t, BEAT * 2, 0.8);
      return;
    }
    if (n === 58 || n === 59) {
      if (n === 58) B.brass(t, ['C2', 'F#2'], 0.4, 0.9);
      for (let k = 0; k < 4; k++) B.bow(t + (BEAT * k) / 4, k % 2 ? 'C3' : 'F#2', BEAT / 4, 0.8 + 0.1 * k);
      return;
    } // jaws
    if (n === 60 || n === 61) {
      if (n === 60) B.glass(t, 'C6', 2, 0.14);
      return;
    } // in the dark
    if (n === 82) B.swell(t, BEAT * 2, 0.6);
    if (n === 98) B.swell(t, BEAT * 1.9, 0.9);
    if (n >= 84 && n < 96) {
      if (n % 4 === 0) {
        B.thump(t, 0.15, 46, { wet: 0.5 });
        B.glass(t, ['C6', 'G5', 'Eb6'][(n - 84) / 4], 3.4, 0.17, n % 8 ? 0.4 : -0.4);
      }
      return;
    }
    if (n >= 96) {
      const u = (n - 96) / 4;
      for (let k = 0; k < 4; k++) {
        const v = u + k / 16;
        B.thump(t + (BEAT * k) / 4, 0.2 + v * 0.6, 49, { wet: 0.3 });
        B.bow(t + (BEAT * k) / 4, 'G3', BEAT / 4, 0.25 + v * 0.8, -0.2);
        B.bow(t + (BEAT * k) / 4, 'G4', BEAT / 4, 0.15 + v * 0.8, 0.2);
        if (n > 97) B.bow(t + (BEAT * k) / 4, 'D5', BEAT / 4, 0.1 + v * 0.6, 0);
      }
      return;
    }
    let i = 0;
    while (i < PARTS.length - 1 && n >= PARTS[i + 1][0]) i++;
    const [a, s] = PARTS[i];
    if (n === a) {
      B.crash(t, s === 'fall' ? 0.5 : 0.35);
    }
    SCENES[s](n - a, t, B, 0.5);
    return;
  }
  if (n === 100) B.crash(t, 1);
  if (n === 116 || n === 132) B.crash(t, 0.6);
  if (n < 148) {
    const q = n - 100;
    SCENES.home(q, t, B, 1);
    if (n >= 132) SCENES.home(q, t, B, 0);
    if (n === 147) for (let k = 0; k < 4; k++) B.thump(t + (BEAT * k) / 4, 0.5 + k * 0.12, 62);
    return;
  }
  if (n === 148) {
    B.crash(t, 1);
    B.thump(t, 1, 44);
    B.brass(t, ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], 1.5, 1);
    B.crowd(t, 0.8, 1.5);
    B.bass(t, 'C2', 1, 1.5);
    B.ding(t, 0.3);
  }
  if (n === 150) B.shh(t + BEAT * 0.7, 0.5, 0.75);
  if (n === 153) B.ding(t, 0.5, 2093, 0.2); // and one small bell
}
export const END = 157;

// the picture jumps on the big beats: [beat, how hard, how much shake]
const HITS = [
  [10, 0.012, 0.2],
  [21, 0.02, 0.5],
  [28, 0.055, 1],
  [36, 0.03, 0],
  [44, 0.06, 0.9],
  [48, 0.03, 0],
  [52, 0.02, 0],
  [59.5, 0.05, 1.6],
  [70, 0.05, 1.2],
  [72, 0.03, 0],
  [78, 0.035, 0.5],
  [86, 0.02, 0.3],
  [100, 0.1, 2.2],
  [101, 0.03, 0.6],
  [102, 0.03, 0.6],
  [104, 0.03, 0.3],
  [108, 0.025, 0.5],
  [110, 0.04, 0.3],
  [112, 0.025, 0],
];
export function kick(b) {
  let s = 1,
    x = 0,
    y = 0;
  for (const [at, a, q] of HITS) {
    const d = b - at;
    if (d < 0 || d > 3) continue;
    s += a * Math.exp(-d * 3.6);
    if (q) {
      const k = q * Math.exp(-d * 4.2) * 0.011;
      x += k * Math.sin(d * 41 + at);
      y += k * Math.cos(d * 53 + at * 2);
    }
  }
  return [s + Math.abs(x) * 2 + Math.abs(y) * 2, x, y];
}

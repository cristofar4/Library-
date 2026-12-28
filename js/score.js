// The whole night, timed in beats. The site plays itself to this, and the film is cut to it.
import { SCENES, CUES, BEAT } from './sound.js';

// on this beat, be here in the story
const KEYS = [
  [0, 'night', 0], [4, 'night', .020], [6, 'night', .165], [7, 'night', .21], [9.2, 'night', .245], [9.8, 'night', .262], [10.4, 'night', .285], [11.2, 'night', .31], [14, 'night', .34], [14.7, 'night', .358], [16, 'night', .405], [17, 'night', .44], [20, 'night', .50], [20.8, 'night', .514], [21.2, 'night', .536], [23, 'night', .574], [23.6, 'night', .597], [25.4, 'night', .632], [28, 'night', .73], [29, 'night', .765], [31.4, 'night', .82], [35, 'night', .951],
  [36, 'fall', .05], [37.6, 'fall', .12], [41, 'fall', .38], [44, 'fall', .57], [46.6, 'fall', .82], [48, 'sea', .10], [49.4, 'sea', .18], [52.4, 'sea', .41], [54, 'sea', .56], [55.4, 'sea', .66], [57.8, 'sea', .84], [59.5, 'sea', .955], [60.2, 'jungle', .02], [61.6, 'jungle', .11], [64, 'jungle', .47], [65.4, 'jungle', .55], [68.8, 'jungle', .80], [70, 'jungle', .87], [72, 'storm', .183], [76, 'storm', .39], [78, 'storm', .48], [79.6, 'storm', .56], [83, 'storm', .80],
  [86, 'moon', .147], [88, 'moon', .24], [91.4, 'moon', .40], [93, 'moon', .47], [95.4, 'moon', .57], [96.4, 'moon', .61], [100, 'moon', .716], [102, 'home', .02], [105.4, 'home', .30], [108, 'home', .52], [110, 'home', .64], [112, 'home', .80], [116, 'home', 1],
];
export const STORY = 116, SHOUT = 100;
const PARTS = [[0, 'night'], [36, 'fall'], [48, 'sea'], [60, 'jungle'], [72, 'storm'], [84, 'moon'], [100, 'home']];

// a smooth line through every key that never runs backwards
export function timing(at) {
  const x = KEYS.map(k => k[0]), y = KEYS.map(k => at(k[1], k[2])), n = x.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i])); m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(0);
  const g = b => { if (b <= x[0]) return y[0]; if (b >= x[n - 1]) return y[n - 1]; let i = 0; while (b > x[i + 1]) i++; const h = x[i + 1] - x[i], t = (b - x[i]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * y[i] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * y[i + 1] + (w - u) * h * m[i + 1]; };
  const when = v => { let a = 0, b = STORY; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; g(c) < v ? a = c : b = c; } return (a + b) / 2; };
  return { g, cues: CUES.map(([s, p, f]) => [when(at(s, p)), f]).sort((a, b) => a[0] - b[0]), when: (s, p) => when(at(s, p)), y, x };
}

// what the band does on each beat of it
export function play(n, t, B) {
  if (n < 100) {
    if (n === 10 || n === 11) return; // he said shh
    if (n >= 21 && n < 24) { if (n === 23) { B.pizz(t, 'G4', .8, 0, .3); B.pizz(t + BEAT * .5, 'G4', .8, 0, .3); B.pizz(t + BEAT, 'Eb4', .95, 0, 1.2); B.pizz(t + BEAT, 'Eb3', .7, 0, 1.2); } return; } // caught. except one
    if (n >= 24 && n < 28) { if (n > 24) for (let k = 0; k < 4; k++) B.thump(t + BEAT * k / 4, .06 + .05 * (n - 25) + .012 * k, 58, { pan: k * .1 - .15 }); return; }
    if (n >= 28 && n < 32) { B.bass(t, ['C2', 'C2', 'Ab1', 'G1'][n - 28], .8, .45); B.glass(t, ['C5', 'Eb5', 'Ab5', 'G5'][n - 28], 1.4, .16, n % 2 ? .4 : -.4); return; }
    if (n >= 32 && n < 36) { for (let k = 0; k < 4; k++) { B.bow(t + BEAT * k / 4, ['G3', 'Ab3', 'B3', 'D4'][n - 32], BEAT / 4, .3 + (n - 32) * .22 + k * .04, -.2); B.thump(t + BEAT * k / 4, .15 + (n - 32) * .13 + k * .03, 60); } if (n === 34) B.swell(t, BEAT * 2, .8); return; }
    if (n === 58 || n === 59) { if (n === 58) B.brass(t, ['C2', 'F#2'], .4, .9); for (let k = 0; k < 4; k++) B.bow(t + BEAT * k / 4, k % 2 ? 'C3' : 'F#2', BEAT / 4, .8 + .1 * k); return; } // jaws
    if (n === 60 || n === 61) { if (n === 60) B.glass(t, 'C6', 2, .14); return; } // in the dark
    if (n === 82) B.swell(t, BEAT * 2, .6); if (n === 98) B.swell(t, BEAT * 1.9, .9);
    if (n >= 84 && n < 96) { if (n % 4 === 0) { B.thump(t, .15, 46, { wet: .5 }); B.glass(t, ['C6', 'G5', 'Eb6'][(n - 84) / 4], 3.4, .17, n % 8 ? .4 : -.4); } return; }
    if (n >= 96) { const u = (n - 96) / 4; for (let k = 0; k < 4; k++) { const v = u + k / 16; B.thump(t + BEAT * k / 4, .2 + v * .6, 49, { wet: .3 }); B.bow(t + BEAT * k / 4, 'G3', BEAT / 4, .25 + v * .8, -.2); B.bow(t + BEAT * k / 4, 'G4', BEAT / 4, .15 + v * .8, .2); if (n > 97) B.bow(t + BEAT * k / 4, 'D5', BEAT / 4, .1 + v * .6, 0); } return; }
    let i = 0; while (i < PARTS.length - 1 && n >= PARTS[i + 1][0]) i++; const [a, s] = PARTS[i]; if (n === a) { B.crash(t, s === 'fall' ? .5 : .35); } SCENES[s](n - a, t, B, .5); return;
  }
  if (n === 100) B.crash(t, 1); if (n === 116 || n === 132) B.crash(t, .6);
  if (n < 148) { const q = n - 100; SCENES.home(q, t, B, 1); if (n >= 132) SCENES.home(q, t, B, 0); if (n === 147) for (let k = 0; k < 4; k++) B.thump(t + BEAT * k / 4, .5 + k * .12, 62); return; }
  if (n === 148) { B.crash(t, 1); B.thump(t, 1, 44); B.brass(t, ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], 1.5, 1); B.crowd(t, .8, 1.5); B.bass(t, 'C2', 1, 1.5); B.ding(t, .3); }
  if (n === 150) B.shh(t + BEAT * .7, .5, .75); if (n === 153) B.ding(t, .5, 2093, .2); // and one small bell
}
export const END = 157;

// the picture jumps on the big beats: [beat, how hard, how much shake]
const HITS = [[10, .012, .2], [21, .02, .5], [28, .055, 1], [36, .03, 0], [44, .06, .9], [48, .03, 0], [52, .02, 0], [59.5, .05, 1.6], [70, .05, 1.2], [72, .03, 0], [78, .035, .5], [86, .02, .3], [100, .10, 2.2], [101, .03, .6], [102, .03, .6], [104, .03, .3], [108, .025, .5], [110, .04, .3], [112, .025, 0]];
export function kick(b) { let s = 1, x = 0, y = 0; for (const [at, a, q] of HITS) { const d = b - at; if (d < 0 || d > 3) continue; s += a * Math.exp(-d * 3.6); if (q) { const k = q * Math.exp(-d * 4.2) * .011; x += k * Math.sin(d * 41 + at); y += k * Math.cos(d * 53 + at * 2); } } return [s + Math.abs(x) * 2 + Math.abs(y) * 2, x, y]; }

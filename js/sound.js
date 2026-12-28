// Everything you hear is made here, live, from numbers. The drums are library noises: dropped books, page
// flips, pencil taps, and "shh" for a hi-hat. The tune is Beethoven's Fifth, because short short short long
// is also how you say Shh-h-h-OUT. It creeps about in C minor until someone shouts, then it is C major.
import { S, save } from './state.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const hz = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#') - (m[2] === 'b') + (m[3] - 4) * 12 - 9) / 12); };
export const BEAT = .5; // 120 to the minute
const rnd = (() => { let s = 1234; return () => (s = s * 16807 % 2147483647) / 2147483647; })();

/* ---------------------------------------------------------------- the band */
export class Band {
  constructor(c, out) {
    this.c = c; const g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.out = g(.9); const glue = c.createDynamicsCompressor(); glue.threshold.value = -15; glue.ratio.value = 3; glue.attack.value = .006; glue.release.value = .14; glue.knee.value = 10; const lim = c.createDynamicsCompressor(), trim = g(.86); lim.threshold.value = -4; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = .001; lim.release.value = .06; this.out.connect(glue); glue.connect(lim); lim.connect(trim); trim.connect(out);
    this.music = g(1); this.fx = g(1); this.music.connect(this.out); this.fx.connect(this.out);
    this.room = c.createConvolver(); this.room.buffer = this.hall(1.5); const wet = g(.55); this.room.connect(wet); wet.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; this.strings = {};
  }
  hall(len) { const { c } = this, n = c.sampleRate * len | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 - .45 * t; lp += (rnd() * 2 - 1 - lp) * k; d[i] = lp * (1 - t) ** 3.4 * .5; } for (const [ms, a] of [[11, .5], [19, .38], [27, .3], [41, .22]]) d[(ms + ch * 3) / 1000 * c.sampleRate | 0] += a; } return b; }
  // where a sound sits: level, left to right, how much room around it
  at(v = 1, pan = 0, wet = .15, bus = this.music) { const { c } = this, g = c.createGain(); g.gain.value = v; let n = g; if (pan) { const p = c.createStereoPanner(); p.pan.value = cl(pan, -1, 1); g.connect(p); n = p; } n.connect(bus); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(this.room); } return g; }
  env(t, pts) { const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); for (const [dt, v, exp] of pts) exp ? g.gain.exponentialRampToValueAtTime(Math.max(.0001, v), t + dt) : g.gain.linearRampToValueAtTime(Math.max(.0001, v), t + dt); return g; }
  osc(type, f, t, end, to) { const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) for (const [dt, v] of to) o.frequency.exponentialRampToValueAtTime(v, t + dt); o.start(t); o.stop(end); return o; }
  air(t, end) { const s = this.c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(t, rnd() * 1.8); s.stop(end); return s; }
  filt(type, f, q = .7, gain) { const b = this.c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (gain != null) b.gain.value = gain; return b; }
  chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }

  // ---- drums out of the stockroom
  thump(t, v = 1, f = 50, o = {}) { const a = this.at(v, o.pan, o.wet ?? .06, o.bus); this.chain(this.osc('sine', f * 2.9, t, t + .42, [[.035, f * 1.45], [.16, f]]), this.env(t, [[.003, .95], [.34, .0001, 1]]), a); this.chain(this.air(t, t + .07), this.filt('lowpass', 1500), this.env(t, [[.001, .5], [.045, .0001, 1]]), a); this.chain(this.osc('triangle', 196, t, t + .1, [[.07, 120]]), this.env(t, [[.002, .22], [.08, .0001, 1]]), a); }
  slap(t, v = 1, o = {}) { const a = this.at(v, o.pan, o.wet ?? .2, o.bus); for (const [d, k] of [[0, .55], [.011, .4], [.023, .75]]) this.chain(this.air(t + d, t + d + .2), this.filt('bandpass', 1900, .75), this.env(t + d, [[.001, k], [d > .02 ? .15 : .012, .0001, 1]]), a); this.chain(this.air(t, t + .1), this.filt('highpass', 6000), this.env(t, [[.001, .25], [.06, .0001, 1]]), a); this.chain(this.osc('triangle', 240, t, t + .14, [[.1, 160]]), this.env(t, [[.001, .5], [.1, .0001, 1]]), a); }
  hat(t, v = 1, len = .045, pan = .25) { const a = this.at(v, pan, .05); this.chain(this.air(t, t + len + .05), this.filt('highpass', 5200, .8), this.filt('peaking', 7800, 1.2, 7), this.env(t, [[.004, .5], [len, .0001, 1]]), a); }
  shh(t, v = 1, len = .5, pan = 0, bus) { const a = this.at(v, pan, .22, bus), e = this.env(t, [[Math.min(.07, len * .3), .55], [len * .7, .42], [len, .0001, 1]]); this.chain(this.air(t, t + len + .05), this.filt('highpass', 1700, .6), this.filt('peaking', 3100, 1.4, 11), this.filt('peaking', 5600, 1.6, 6), e, a); }
  tap(t, v = 1, pan = -.3, hi = 1) { const a = this.at(v, pan, .16); this.chain(this.osc('sine', 1750 * hi, t, t + .05, [[.03, 1420 * hi]]), this.env(t, [[.001, .5], [.028, .0001, 1]]), a); this.chain(this.osc('triangle', 610 * hi, t, t + .08), this.env(t, [[.001, .45], [.05, .0001, 1]]), a); this.chain(this.air(t, t + .02), this.filt('bandpass', 3200, 1), this.env(t, [[.001, .5], [.009, .0001, 1]]), a); }
  flip(t, v = 1, pan = 0, bus) { const a = this.at(v, pan, .14, bus), f = this.filt('bandpass', 1500, .8); f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(5200, t + .12); f.frequency.exponentialRampToValueAtTime(2600, t + .24); this.chain(this.air(t, t + .3), f, this.env(t, [[.02, .28], [.05, .12], [.11, .6], [.15, .2], [.26, .0001, 1]]), a); }
  ding(t, v = 1, f = 2093, pan = 0, bus) { const a = this.at(v, pan, .4, bus); for (const [k, g, d] of [[1, .5, 1.7], [2.005, .22, 1], [2.99, .14, .6], [4.18, .09, .4], [5.43, .05, .2]]) this.chain(this.osc('sine', f * k, t, t + d), this.env(t, [[.002, g], [d, .0001, 1]]), a); this.tap(t, v * .3, pan, 1.6); }

  crash(t, v = 1) { const a = this.at(v * .5, 0, .3); this.chain(this.air(t, t + 2.2), this.filt('highpass', 3200, .5), this.filt('peaking', 6200, .8, 5), this.env(t, [[.002, .8], [.12, .34], [2.1, .0001, 1]]), a); for (let i = 0; i < 5; i++) this.flip(t + .05 + i * .11, v * (.42 - i * .07), (i % 2 ? .6 : -.6)); this.slap(t, v * .4); }
  swell(t, len, v = 1) { const a = this.at(v, 0, .2), f = this.filt('highpass', 900, .7); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(5200, t + len); const e = this.env(t, [[len, .5, 1], [len + .03, .0001]]); this.chain(this.air(t, t + len + .05), f, e, a); }

  // ---- things with notes
  string(f, long, soft) { // one plucked string, worked out sample by sample and kept
    const key = `${f.toFixed(1)}${long}${soft}`; if (this.strings[key]) return this.strings[key]; const sr = this.c.sampleRate, n = sr * Math.min(2.2, long * 1.5) | 0, b = this.c.createBuffer(1, n, sr), y = b.getChannelData(0), s = .5, P = sr / f, N = Math.floor(P - s - .1), fr = P - s - N, ap = (1 - fr) / (1 + fr), dk = 10 ** (-3 / (f * long)); let lp = 0, xi = 0, xo = 0, top = 0; const ex = new Float32Array(N + 2), br = soft ? .28 : .62; for (let i = 0; i < N; i++) { lp += (rnd() * 2 - 1 - lp) * br; ex[i] = lp; } const pk = Math.max(1, N * .17 | 0);
    for (let i = 0; i < n; i++) { const x = i < N ? ex[i] - (i >= pk ? ex[i - pk] : 0) : 0, a = i >= N ? y[i - N] : 0, q = i > N ? y[i - N - 1] : 0, v = dk * ((1 - s) * a + s * q), o = ap * v + xi - ap * xo; xi = v; xo = o; y[i] = x + o; top = Math.max(top, Math.abs(y[i])); } const fade = sr * .02; for (let i = 0; i < n; i++) y[i] *= .9 / top * Math.min(1, (n - i) / fade); return this.strings[key] = b;
  }
  pizz(t, note, v = 1, pan = 0, long = .55) { const f = typeof note === 'string' ? hz(note) : note; for (const [d, det, k, p] of [[0, 0, .75, -.18], [.007, 7, .45, .2], [.013, -8, .4, .05]]) { const s = this.c.createBufferSource(); s.buffer = this.string(f, long, 0); s.detune ? s.detune.value = det : 0; const a = this.at(v * k, pan + p, .2); this.chain(s, this.filt('peaking', 420, 1, 4), this.filt('lowpass', 5200), a); s.start(t + d); } }
  bass(t, note, v = 1, len = .9) { const f = hz(note), s = this.c.createBufferSource(); s.buffer = this.string(f, 1.5, 1); const a = this.at(v, 0, .04), e = this.env(t, [[.002, 1], [len, .8], [len + .08, .0001, 1]]); this.chain(s, this.filt('lowpass', 1300), e, a); s.start(t); s.stop(t + len + .12); this.chain(this.osc('sine', f, t, t + len + .1), this.env(t, [[.008, .52], [len, .0001, 1]]), a); this.chain(this.osc('triangle', f * 2, t, t + .16), this.env(t, [[.002, .16], [.12, .0001, 1]]), a); }
  brass(t, notes, len = .3, v = 1, pan = 0) { const a = this.at(v * .34 / Math.sqrt([].concat(notes).length), pan, .24), lp = this.filt('lowpass', 500, 1.1); lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(1500 + 3200 * v, t + .045); lp.frequency.exponentialRampToValueAtTime(1100 + 1500 * v, t + Math.max(.12, len)); const e = this.env(t, [[.022, 1], [.09, .74], [Math.max(.1, len - .04), .66], [len + .05, .0001, 1]]); lp.connect(e); e.connect(a); for (const n of [].concat(notes)) for (const d of [-7, 6]) { const o = this.osc('sawtooth', hz(n), t, t + len + .08); o.detune.setValueAtTime(d - 55, t); o.detune.linearRampToValueAtTime(d, t + .045); o.connect(lp); } }
  bow(t, note, len, v = 1, pan = 0) { const f = hz(note), a = this.at(v * .2, pan, .25), lp = this.filt('lowpass', 2400, .8), e = this.env(t, [[.02, 1], [len * .6, .7], [len, .0001, 1]]); lp.connect(e); e.connect(a); for (const d of [-9, 0, 10]) { const o = this.osc('sawtooth', f, t, t + len + .02); o.detune.value = d; o.connect(lp); } }
  wood(t, note, v = 1, pan = 0) { const f = hz(note), a = this.at(v, pan, .2); for (const [k, g, d] of [[1, .7, .42], [3.98, .2, .09], [9.6, .09, .03]]) this.chain(this.osc('sine', f * k, t, t + d + .02), this.env(t, [[.002, g], [d, .0001, 1]]), a); }
  box(t, f, v = 1, pan = 0) { const a = this.at(v, pan, .35); for (const [k, g, d] of [[1, .55, .8], [2.01, .2, .35], [5.4, .08, .07]]) this.chain(this.osc('sine', f * k, t, t + d + .02), this.env(t, [[.002, g], [d, .0001, 1]]), a); }
  squeeze(t, notes, len, v = 1, pan = 0) { const L = [].concat(notes), a = this.at(v * .2 / Math.sqrt(L.length), pan, .16), lp = this.filt('lowpass', 2100, .9), e = this.env(t, [[.028, 1], [Math.max(.04, len - .05), .86], [len + .03, .0001]]); lp.connect(e); e.connect(a); for (const n of L) for (const [ty, k, d, g] of [['sawtooth', 1, -6, .6], ['square', 1, 7, .4], ['square', 2, 2, .14]]) { const o = this.osc(ty, hz(n) * k, t, t + len + .06), q = this.c.createGain(); o.detune.value = d; q.gain.value = g; o.connect(q); q.connect(lp); } }
  glass(t, note, len, v = 1, pan = 0) { const f = hz(note), a = this.at(v, pan, .8); this.chain(this.osc('sine', f, t, t + len), this.env(t, [[len * .3, .3], [len, .0001, 1]]), a); this.chain(this.osc('sine', f * 2.003, t, t + len), this.env(t, [[len * .4, .09], [len, .0001, 1]]), a); }

  // ---- voices
  mouth(t, freqs, len, v, form, o = {}) { const a = this.at(v, o.pan, o.wet ?? .3, o.bus), mix = this.c.createGain(); mix.gain.value = .5; const e = this.env(t, [[o.up ?? .03, 1], [len * .7, .75], [len, .0001, 1]]); form.forEach(([f0, f1, q, g]) => { const b = this.filt('bandpass', f0, q); b.frequency.setValueAtTime(f0, t); b.frequency.linearRampToValueAtTime(f1, t + len * .8); const k = this.c.createGain(); k.gain.value = g; mix.connect(b); b.connect(k); k.connect(e); }); e.connect(a); for (const f of freqs) { const s = this.osc('sawtooth', f, t, t + len + .02, [[len * .35, f * (o.lift || 1.08)], [len, f * (o.fall || .92)]]); s.detune.value = (rnd() - .5) * 36; s.connect(mix); } if (o.breath) { const n = this.air(t, t + len), k = this.c.createGain(); k.gain.value = o.breath; n.connect(k); k.connect(mix); } }
  crowd(t, v = 1, len = .9) { const L = []; for (const f of [131, 165, 196, 220, 262, 294, 330, 392, 440, 523]) L.push(f * (1 + (rnd() - .5) * .05), f * (1 + (rnd() - .5) * .07)); this.mouth(t, L, len, v * .42, [[760, 880, 5, 1.5], [1180, 1280, 7, 1], [2650, 2700, 8, .5]], { up: .035, breath: .5, wet: .5, lift: 1.12 }); }
  hey(t, v = 1) { const L = []; for (const f of [196, 247, 294, 330, 392]) L.push(f * (1 + (rnd() - .5) * .06), f * (1 + (rnd() - .5) * .06)); this.mouth(t, L, .26, v * .4, [[560, 430, 5, 1.4], [1750, 2050, 8, .9], [2600, 2750, 9, .4]], { up: .012, breath: .35, wet: .35 }); }
  // a book talking: a syllable or two of nothing in particular, as quiet or as loud as the line is
  blab(t, loud = 50, pan = 0, n = 1, bus = this.fx) { const k = loud / 100; for (let i = 0; i < n; i++) { const at = t + i * lerp(.085, .13, k) * (1 + rnd() * .3), len = lerp(.05, .16, k); if (k < .3) { const a = this.at(.5 + k, pan, .15, bus), f = this.filt('bandpass', 1500 + rnd() * 2200, 2.2); this.chain(this.air(at, at + len + .03), f, this.env(at, [[.012, .5], [len, .0001, 1]]), a); } else { const v = [[700, 900], [430, 1900], [380, 820], [560, 1500]][rnd() * 4 | 0], p = lerp(150, 285, k) * (1 + rnd() * .35); this.mouth(at, [p, p * 1.006], len, .22 + k * .42, [[v[0], v[0] * 1.1, 6, 1.3], [v[1], v[1] * .95, 8, .9], [2600, 2600, 9, .3]], { pan, up: .008, wet: .12, breath: .1, bus, lift: 1.15 }); } } }

  // ---- weather and animals
  whoosh(t, len = .5, v = 1, pan = 0, bus) { const a = this.at(v, pan, .2, bus), f = this.filt('bandpass', 300, .9); f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(3000, t + len * .55); f.frequency.exponentialRampToValueAtTime(420, t + len); this.chain(this.air(t, t + len + .02), f, this.env(t, [[len * .5, .6], [len, .0001, 1]]), a); }
  wave(t, len = 2, v = 1, pan = 0) { const a = this.at(v, pan, .2), f = this.filt('lowpass', 300, .5); f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1500, t + len * .45); f.frequency.linearRampToValueAtTime(320, t + len); this.chain(this.air(t, t + len + .05), f, this.env(t, [[len * .45, .42], [len, .0001]]), a); }
  growl(t, v = 1, len = .9) { const c = this.c, a = this.at(v, 0, .3), lp = this.filt('lowpass', 620, 1.4), am = c.createGain(); am.gain.value = .5; const l = this.osc('sawtooth', 27, t, t + len, [[len, 19]]), lg = c.createGain(); lg.gain.value = .5; l.connect(lg); lg.connect(am.gain); const e = this.env(t, [[.12, .9], [len * .6, .7], [len, .0001, 1]]); for (const f of [66, 99.5]) this.osc('sawtooth', f, t, t + len, [[len * .3, f * 1.35], [len, f * .8]]).connect(lp); const n = this.air(t, t + len), ng = c.createGain(); ng.gain.value = .55; n.connect(ng); ng.connect(lp); lp.connect(am); am.connect(e); e.connect(a); }
  moo(t, v = 1, pan = 0) { this.mouth(t, [172, 173.5], .95, v * .4, [[320, 480, 5, 1.3], [820, 900, 7, .7], [2300, 2300, 8, .15]], { pan, up: .12, wet: .35, lift: 1.12, fall: .78 }); }
  whale(t, v = 1) { const a = this.at(v * .5, .2, .9), o = this.osc('sine', 150, t, t + 2.1, [[.7, 265], [1.2, 215], [2.1, 92]]), l = this.osc('sine', 5.5, t, t + 2.1), g = this.c.createGain(); g.gain.value = 5; l.connect(g); g.connect(o.frequency); this.chain(o, this.env(t, [[.3, .55], [1.5, .4], [2.1, .0001, 1]]), a); }
  bird(t, v = 1, pan = .5) { const a = this.at(v, pan, .5); for (let i = 0; i < 3; i++) { const q = t + i * .11, f = 2300 + rnd() * 900; this.chain(this.osc('sine', f, q, q + .09, [[.04, f * 1.4], [.08, f * .9]]), this.env(q, [[.01, .2], [.08, .0001, 1]]), a); } }
  breath(t, len, v = 1) { const a = this.at(v, 0, .1), f = this.filt('bandpass', 700, 1.1); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + len); this.chain(this.air(t, t + len + .02), f, this.env(t, [[len * .92, .55], [len, .0001]]), a); }
  creak(t, len = .8, v = 1) { const a = this.at(v, .15, .3), f = this.filt('bandpass', 700, 9), o = this.osc('sawtooth', 21, t, t + len, [[len * .6, 58], [len, 34]]); f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(1150, t + len); this.chain(o, f, this.env(t, [[.05, .8], [len * .8, .5], [len, .0001, 1]]), a); }
}

/* ---------------------------------------------------------------- the tune, one beat at a time */
const W = .58; // a small swing
const SHORT = (b, n, t, k, notes, play) => { // three short, one long, starting on the off-beat of beat k
  const [a, z] = notes, q = n - k; if (q === 0) play(t + BEAT * W, a, .2); if (q === 1) { play(t, a, .2); play(t + BEAT * W, a, .2); } if (q === 2) play(t, z, .95); };
const MINOR = ['C', 'B', 'Ab', 'G', 'F', 'Eb', 'D'];
const TUNE = [[0, 'C4', 2], [2, 'E4', 2], [4, 'G4', 3], [7, 'F4', 1], [8, 'E4', 1], [9, 'D4', 1], [10, 'C4', 1], [11, 'D4', 1], [12, 'C4', 2]]; // the finale
const HARM = [['C', 'E', 'G'], ['C', 'F', 'A'], ['C', 'E', 'A'], ['B', 'D', 'G']];
export const SCENES = {
  night(n, t, B, p) {
    B.tap(t, .11, n % 2 ? .55 : -.55, n % 2 ? 1.15 : 1.45); const k = n % 8, b = ['C2', 'Eb2', 'F2', 'F#2', 'G2', 'F#2', 'F2', 'Eb2'][k]; B.bass(t, b, .62, .32); if (n % 2) B.tap(t, .34, .2, .62), B.slap(t, .07); B.hat(t + BEAT * W, .30); if (n % 4 === 3) B.hat(t + BEAT * .84, .18);
    SHORT(B, n % 16, t, 1, ['G4', 'Eb4'], (t, a, l) => { B.pizz(t, a, .5, -.2, l > .5 ? 1 : .4); B.pizz(t, a.replace('4', '3'), .3, .2, .4); }); SHORT(B, n % 16, t, 9, ['F4', 'D4'], (t, a, l) => { B.pizz(t, a, .5, .2, l > .5 ? 1 : .4); B.pizz(t, a.replace('4', '3'), .3, -.2, .4); }); if (n % 16 === 5) B.pizz(t + BEAT * W, 'C5', .22, .4); if (n % 16 === 13) B.pizz(t + BEAT * W, 'B4', .22, -.4);
  },
  fall(n, t, B) { // always falling, never landing
    for (let k = 0; k < 4; k++) { const i = n * 4 + k; for (let o = 3; o <= 6; o++) { const step = i % 28, oct = o - Math.floor(step / 7), f = hz(MINOR[step % 7] + (MINOR[step % 7] === 'C' ? 5 : 4)) * 2 ** (oct - 3), w = Math.exp(-((Math.log2(f / 700)) ** 2) / 1.5); if (w > .06) B.box(t + k * BEAT / 4, f, .20 * w, Math.sin(i * .7) * .7); } }
    B.thump(t, .55); B.flip(t + BEAT * .5, .24, n % 2 ? .5 : -.5); if (n % 2) B.slap(t, .3); B.bass(t, ['C3', 'B2', 'Bb2', 'A2', 'Ab2', 'G2', 'F#2', 'F2'][n % 8], .55, .3); if (n % 4 === 0) B.whoosh(t, 1, .25, n % 8 ? .6 : -.6);
  },
  sea(n, t, B) { // a shanty: the same four notes, seasick
    const r = BEAT / 3, k = n % 8, dom = k === 2 || k === 3 || k === 6; B.squeeze(t, dom ? 'G2' : 'C3', r * 1.3, .8, -.2); for (const j of [1, 2]) B.squeeze(t + r * j, dom ? ['D4', 'F4', 'B4'] : ['Eb4', 'G4', 'C5'], r * .5, .46, .25); B.bass(t, dom ? 'G1' : 'C2', .5, .3); B.thump(t, n % 2 ? .25 : .55); if (n % 2) B.slap(t, .20); B.tap(t + r * 2, .2, .4); if (n % 4 === 0) B.wave(t, 2.2, .5, n % 8 ? .5 : -.5);
    const L = [['G4', 'G4', 'G4'], ['Eb4'], ['F4', 'F4', 'F4'], ['D4'], ['G4', 'G4', 'G4'], ['C5'], ['D5', 'C5', 'B4'], ['C5']][k]; L.forEach((a, j) => { B.squeeze(t + r * j, a, L.length > 1 ? r * .7 : BEAT * .85, .95); B.pizz(t + r * j, a, .22, .1, .4); });
  },
  jungle(n, t, B) {
    const s = BEAT / 4, P = ['C4', 0, 'G3', 'Eb4', 0, 'G3', 'F4', 0, 'G3', 'Eb4', 0, 'Bb3']; for (let k = 0; k < 4; k++) { const a = P[(n * 4 + k) % 12]; if (a) B.wood(t + k * s, a, .42, (k % 2 ? .35 : -.35)); B.hat(t + k * s, k % 2 ? .10 : .2, .035, -.3); if ((n * 4 + k) % 8 === 6) B.wood(t + k * s, 'C5', .2, .5); }
    const m = n % 4; if (m === 0 || m === 2) B.thump(t, .7, 58); if (m === 1) B.thump(t + s * 2, .5, 86, { pan: .3 }); if (m === 2) B.thump(t + s * 3, .45, 72, { pan: -.3 }); if (m === 3) [1, 2, 3].forEach(k => B.thump(t + s * k, .4 + k * .06, 104 - k * 10, { pan: k * .2 - .4 })); B.bass(t, ['C2', 'C2', 'Eb2', 'Bb1'][m], .42, .34); if (n % 6 === 2) B.bird(t + .1, .3, n % 4 ? .7 : -.7); SHORT(B, n % 8, t, 4, ['G3', 'Eb3'], (t, a, l) => B.brass(t, a, l * .4, .42, .1));
  },
  storm(n, t, B, p = .5) {
    const s = BEAT / 4, k = n % 8, ch = k < 4 ? ['C4', 'Eb4', 'G4', 'Eb4'] : k < 6 ? ['C4', 'Eb4', 'Ab4', 'Eb4'] : ['B3', 'D4', 'G4', 'D4'], v = .7 + .5 * p; ch.forEach((a, j) => { B.bow(t + s * j, a, s * .95, v, j % 2 ? .3 : -.3); B.bow(t + s * j, a.replace('4', '5').replace('3', '4'), s * .8, v * .45, .1); }); B.thump(t, .7); if (n % 2) B.slap(t, .5); B.bass(t, k < 4 ? 'C2' : k < 6 ? 'Ab1' : 'G1', .6, .4); if (k === 7) for (let j = 0; j < 4; j++) B.thump(t + s * j, .3 + j * .1, 66, { pan: j * .2 - .3 }); if (n % 4 === 0) B.whoosh(t, 1.9, .5, n % 8 ? -.7 : .7); for (let j = 0; j < 4; j++) B.flip(t + s * j, .05 + .05 * j, .5 - j * .3);
    SHORT(B, k, t, 1, ['G4', 'Eb4'], (t, a, l) => B.brass(t, [a, a.replace('4', '3')], l * .45, .8, -.1)); SHORT(B, k, t, 5, ['F4', 'D4'], (t, a, l) => B.brass(t, [a, a.replace('4', '3')], l * .45, .85, .1));
  },
  moon(n, t, B, p = .3) { // the quiet before the finale: a drum under the breath, and a long way off a note or two
    if (p >= .715) return SCENES.home(n, t, B, 1); const up = cl((p - .52) / .19); if (up < .02) { if (n % 2 === 0) B.thump(t, .16, 46, { wet: .5 }); if (n % 8 === 0) B.glass(t, 'C6', 3.4, .16, -.4); if (n % 8 === 4) B.glass(t, 'G5', 3.4, .14, .4); if (n % 16 === 10) B.glass(t, 'Eb6', 2.4, .08, .1); } else { const m = up > .5 ? 4 : 2; for (let k = 0; k < m; k++) B.thump(t + BEAT * k / m, .16 + .62 * up, 49, { wet: .3 }); for (let k = 0; k < 4; k++) B.bow(t + BEAT * k / 4, 'G3', BEAT / 4, .25 + up * .9, -.2), B.bow(t + BEAT * k / 4, 'G4', BEAT / 4, .1 + up * .8, .2); }
  },
  home(n, t, B, full = 1) { // C major, and all the furniture joins in
    const s = BEAT / 4, bar = (n >> 2) % 4, k = n % 4, h = HARM[bar]; B.thump(t, .95); if (k % 2) B.slap(t, .62); for (let j = 0; j < 4; j++) B.hat(t + s * j + (j % 2 ? s * .16 : 0), [.12, .13, .36, .12][j], j === 2 ? .08 : .035); const R = ['C2', 'F1', 'A1', 'G1'][bar]; B.bass(t, R, .72, .2); B.bass(t + BEAT * .5, R.replace(/\d/, d => +d + 1), .5, .12); if (k === 3) B.bass(t + BEAT * .75, ['E2', 'G1', 'G1', 'B1'][bar], .5, .12);
    if (full) { const q = n % 16; for (const [at, a, l] of TUNE) if (at === q) { B.brass(t, [a, a.replace('4', '3')], l * BEAT * .82, .95, -.05); B.brass(t, a.replace('4', '5'), l * BEAT * .8, .45, .3); } if (k === 1) B.brass(t + BEAT * .5, h.map(a => a + 4), .1, .55, .35); if (k === 3 && bar !== 3) B.brass(t + BEAT * .5, h.map(a => a + 4), .1, .5, .35); SHORT(B, q, t, 13, ['G4', 'C5'], (t, a, l) => B.brass(t, [a, a.replace(/\d/, d => d - 1)], l > .5 ? .5 : .14, 1)); if (q === 7 || q === 15) B.hey(t + BEAT * .5, .8); }
    else { h.forEach((a, j) => B.wood(t + s * (j + (k % 2 ? 1 : 0)), a + (j ? 4 : 5), .3, j * .35 - .35)); if (k === 0) h.forEach((a, j) => B.pizz(t + j * .012, a + 4, .24, j * .3 - .3, .7)); SHORT(B, n % 8, t, 5, ['G4', bar === 1 ? 'A4' : 'E4'], (t, a, l) => B.pizz(t, a, .55, 0, l > .5 ? .9 : .4)); }
  },
  floors(n, t, B) { // while you are browsing: the same tune, sitting down
    const k = n % 4, bar = (n >> 2) % 4, h = HARM[bar]; B.bass(t, k % 2 ? ['G1', 'C2', 'E2', 'D2'][bar] : ['C2', 'F1', 'A1', 'G1'][bar], .5, .3); if (k % 2) B.tap(t, .26, .2, .62); B.hat(t + BEAT * W, .2); if (k === 0) h.forEach((a, j) => B.wood(t + j * .016, a + 4, .2, j * .3 - .3)); if (k === 2) B.wood(t + BEAT * W, h[1] + 5, .14, .4); const q = n % 32; for (const [at, a, l] of TUNE) if (at === q) B.pizz(t, a, .34, -.1, l > 1 ? 1 : .5); SHORT(B, q, t, 13, ['G4', 'C5'], (t, a) => B.pizz(t, a, .34, .1, .6));
  },
};

/* ---------------------------------------------------------------- what the story does, and when */
export const CUES = [
  ['night', .215, (t, B) => B.shh(t, .5, .75, .1)], ['night', .36, (t, B) => B.whoosh(t, .4, .2, .3)], ['night', .405, (t, B) => { for (let i = 0; i < 9; i++) B.blab(t + i * .13, 6 + i * 2, i % 2 ? .7 : -.7, 2, B.music); }], ['night', .458, (t, B) => { for (let i = 0; i < 8; i++) B.blab(t + i * .12, 26 + i * 4, i % 2 ? -.6 : .6, 2, B.music); }], ['night', .516, (t, B) => { B.thump(t, .5); B.shh(t + .02, .35, .3); }], ['night', .60, (t, B) => B.creak(t, .5, .4)], ['night', .625, (t, B) => B.whoosh(t, .6, .5, .2)], ['night', .73, (t, B) => { B.thump(t, 1); B.slap(t, .5); }], ['night', .745, (t, B) => { B.creak(t, 1.1, .5); B.crowd(t + .2, .18, 1.2); }], ['night', .84, (t, B) => B.whoosh(t, 1, .8)],
  ['fall', .57, (t, B) => { B.brass(t, ['C3', 'G3', 'C4', 'Eb4'], .5, 1); B.thump(t, 1); B.crowd(t, .3, .5); }], ['sea', .02, (t, B) => B.wave(t, 2.4, .9)], ['sea', .56, (t, B) => B.whale(t, .8)], ['sea', .86, (t, B) => B.whoosh(t, .5, .7)], ['sea', .955, (t, B) => { B.thump(t, 1, 42); B.slap(t, .7); }],
  ['jungle', .30, (t, B) => B.bird(t, .5, -.6)], ['jungle', .47, (t, B) => B.growl(t, .5, .7)], ['jungle', .86, (t, B) => { B.growl(t, 1, 1); B.slap(t, .5); }], ['storm', .12, (t, B) => B.whoosh(t, 1.6, .9, -.5)], ['storm', .33, (t, B) => B.moo(t, .7, .5)], ['storm', .48, (t, B) => { B.flip(t, .7); B.pizz(t, 'C5', .5); }],
  ['moon', .145, (t, B) => B.thump(t, .55, 44, { wet: .6 })], ['moon', .60, (t, B) => B.breath(t, 1.1, .8)], ['moon', .715, (t, B) => { B.crowd(t, 1, 1.5); B.brass(t, ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], 1, 1); B.thump(t, 1, 44); B.slap(t, 1); B.ding(t, .3); }], ['home', .52, (t, B) => { B.creak(t, .2, .3); B.thump(t, .4); }], ['home', .64, (t, B) => { B.flip(t, .6); B.ding(t + .12, .6); }], ['home', .80, (t, B) => B.crowd(t, .4, .9)],
];

/* ---------------------------------------------------------------- what the page says when you touch it */
export const FX = {
  tick(t, B) { const a = B.at(.22, 0, .1, B.fx); B.chain(B.osc('triangle', 900, t, t + .05), B.env(t, [[.001, .6], [.03, .0001, 1]]), a); },
  pop(t, B, loud = 50, pan = 0) { if (t < (B.quietTill || 0)) return; B.quietTill = t + .07; B.blab(t, loud, pan, 1 + (loud > 60)); },
  say(t, B, v = 50) { B.blab(t, v, .1, 4); }, page(t, B) { B.flip(t, .7, 0, B.fx); }, whoosh(t, B) { B.whoosh(t, .45, .45, 0, B.fx); }, thud(t, B, v = 1) { B.thump(t, v, 52, { bus: B.fx, wet: .15 }); },
  pluck(t, B, i, pan, v) { const f = hz('C3') * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][i] / 12), s = B.c.createBufferSource(); s.buffer = B.string(f, 1.2, 0); B.chain(s, B.at(.3 + .5 * v, pan, .25, B.fx)); s.start(t); },
  shout(t, B) { B.crowd(t, .7, 1.1); B.brass(t, ['C4', 'E4', 'G4', 'C5'], .7, .8); },
};

/* ---------------------------------------------------------------- live, in your browser */
let c, B, master, timer, show = null, next = 0, n = 0, scene = 'floors', from = 0, p = 0, last = {}, seenAt = -9, quiet = 0;
const now = () => c.currentTime + .02, ready = f => { if (snd.on && c && c.state === 'running') f(now(), B); };
function beat() { // looks a little way ahead and writes the next beats down
  if (!c || c.state !== 'running') return;
  if (show) { const upTo = c.currentTime + .25, tb = b => show.t0 + b * BEAT; while (show.n <= show.end && tb(show.n) < upTo) { if (tb(show.n) > c.currentTime - .02) show.play(show.n, Math.max(c.currentTime, tb(show.n)), B); show.n++; } while (show.i < show.cues.length && tb(show.cues[show.i][0]) < upTo) { const [b, f] = show.cues[show.i++]; if (tb(b) > c.currentTime - .02) f(Math.max(c.currentTime, tb(b)), B); } return; }
  if (next < c.currentTime) { next = c.currentTime + .06; }
  while (next < c.currentTime + .22) { const want = performance.now() - seenAt < 400 ? p.name : 'floors'; if (want !== scene) { scene = want; from = n; } if (!quiet) SCENES[scene](n - from, next, B, p.p ?? .5); next += BEAT; n++; }
}
const paint = () => { const b = document.querySelector('#snd'); b?.setAttribute('aria-pressed', snd.on); b?.setAttribute('aria-label', snd.on ? 'Turn the sound off' : 'Turn the sound on'); };
export const snd = {
  on: false,
  async toggle(v = !snd.on) {
    snd.on = v; S.sound = v; save(true); paint(); if (!v) { if (c) { master.gain.setTargetAtTime(0, c.currentTime, .05); setTimeout(() => { if (!snd.on) c.suspend(); }, 260); } return; }
    if (!c) { try { c = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { snd.on = false; paint(); return; } master = c.createGain(); master.gain.value = 0; master.connect(c.destination); B = new Band(c, master); B.music.gain.value = .62; timer = setInterval(beat, 60); document.addEventListener('visibilitychange', () => { if (snd.on) document.hidden ? c.suspend() : c.resume(); }); }
    await c.resume(); next = c.currentTime + .08; master.gain.setTargetAtTime(.85, c.currentTime, .08); snd.tick();
  },
  // the site plays itself: the band follows the score, and this is the clock the picture follows
  perform(play, cues, end) { const t0 = c && c.state === 'running' ? c.currentTime + .12 : null; if (t0 == null) { const a = performance.now() + 120; return () => (performance.now() - a) / 1000; } show = { play, cues, end, t0, n: 0, i: 0 }; return () => c.currentTime - t0 - (c.outputLatency || 0); },
  rest() { if (!show) return; show = null; if (c) { B.music.gain.cancelScheduledValues(c.currentTime); B.music.gain.setTargetAtTime(0, c.currentTime, .08); setTimeout(() => { B.music.gain.setTargetAtTime(quiet ? 0 : .62, c.currentTime, .2); }, 350); next = c.currentTime + .4; n = from = 0; } },
  // the story reports where it is; crossing a cue plays it once
  story(name, q) { if (show) { last[name] = q; return; } seenAt = performance.now(); p = { name, p: q }; if (!snd.on) { last[name] = q; return; } const was = last[name] ?? q; last[name] = q; if (q <= was || q - was > .25) return; for (const [s, at, f] of CUES) if (s === name && at > was && at <= q) ready(f); },
  hush(v = 1) { quiet = v; if (B) B.music.gain.setTargetAtTime(v ? 0 : .62, c.currentTime, .15); },
};
for (const k in FX) snd[k] = (...a) => ready((t, B) => FX[k](t, B, ...a));
paint();

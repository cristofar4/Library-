// Every move Tobi knows. Each one is a pure function: phase or progress in, pose out.
import { pose, mix } from './tobi.js';
const { sin, cos, PI, abs, max, min } = Math,
  TAU = PI * 2,
  cl = (x, a = 0, b = 1) => min(b, max(a, x));
export const ss = (a, b, x) => {
  x = cl((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const blinkAt = (t, every = 3.1, off = 0) => {
  const p = ((t + off) % every) / 0.16;
  return p < 1 ? sin(p * PI) : 0;
};

// a foot going round: on the ground for `duty` of the cycle, then swinging through
function step(f, len, lift, duty = 0.5) {
  f = ((f % 1) + 1) % 1;
  if (f < duty) {
    const k = f / duty;
    return { z: len * (1 - 2 * k), y: 0, a: k < 0.16 ? -0.45 * (1 - k / 0.16) : k > 0.72 ? ((k - 0.72) / 0.28) * 0.75 : 0 };
  }
  const k = (f - duty) / (1 - duty),
    e = k * k * (3 - 2 * k);
  return { z: len * (2 * e - 1), y: sin(k * PI) ** 0.85 * lift, a: 0.75 * (1 - k) ** 2 - 0.45 * k ** 2 };
}
const feet = (f, len, lift, duty, w = 0.13) => {
  const l = step(f, len, lift, duty),
    r = step(f + 0.5, len, lift, duty);
  return { fl: [-w, 0.13 + l.y, l.z], fr: [w, 0.13 + r.y, r.z], fla: [l.a, -0.08, 0], fra: [r.a, 0.08, 0] };
};

export const walk = (f, o = {}) => {
  const s = sin(f * TAU),
    b = cos(f * TAU * 2);
  return pose({
    hip: [-0.02 * s, 0.632 + 0.022 * b, 0],
    lean: [0.05, 0.16 * s, 0.03 * s],
    head: [-0.03 + 0.02 * b, -0.13 * s, -0.03 * s],
    hairlag: [-0.6 * s, b * 0.6],
    ...feet(f, 0.24, 0.16, 0.56),
    hl: [-0.4, 0.7 + 0.04 * abs(s), -0.3 * s + 0.1],
    hr: [0.4, 0.7 + 0.04 * abs(s), 0.3 * s + 0.1],
    el: [-0.5, -0.1, -1],
    er: [0.5, -0.1, -1],
    ...o,
  });
};
export const run = (f, o = {}) => {
  const s = sin(f * TAU),
    b = cos(f * TAU * 2);
  return pose({
    hip: [-0.02 * s, 0.66 + 0.055 * -b, 0.05],
    lean: [0.3, 0.24 * s, 0.04 * s],
    head: [-0.22, -0.2 * s, 0],
    hairlag: [-0.4 * s, -b * 1.2],
    squash: 1 + 0.035 * -b,
    ...feet(f, 0.42, 0.34, 0.38, 0.11),
    hl: [-0.36, 0.98 + 0.1 * s, -0.36 * s + 0.16],
    hr: [0.36, 0.98 - 0.1 * s, 0.36 * s + 0.16],
    hls: 'grip',
    hrs: 'grip',
    el: [-0.5, -0.6, -0.9],
    er: [0.5, -0.6, -0.9],
    mouth: [0.35, 0.5, 0.3],
    pupil: 0.36,
    lid: 0.02,
    ...o,
  });
};
export const sneak = (f, o = {}) => {
  const s = sin(f * TAU),
    b = cos(f * TAU * 2);
  return pose({
    hip: [0, 0.55 + 0.03 * b, -0.04],
    lean: [0.34, 0.1 * s, 0.04 * s],
    head: [-0.26, 0.1 * sin(f * TAU + 1), 0.05 * s],
    hairlag: [0, b * 0.5],
    ...feet(f, 0.22, 0.3, 0.58),
    hl: [-0.22, 1.02 + 0.05 * s, 0.4],
    hls: 'open',
    hla: [0.5, 0, 0],
    el: [-0.8, -0.6, 0],
    hr: [0.3, 0.96 + 0.03 * b, 0.56],
    hrs: 'grip',
    er: [0.7, -0.8, 0],
    mouth: [0, 0.22, -0.5],
    brow: [0.35, -0.25],
    ang: -0.12,
    pupil: 0.3,
    lid: 0.04,
    ...o,
  });
};
export const tumble = (t, o = {}) => {
  const a = (k, h, x = 0) => sin(t * TAU * k + h) + x;
  return pose({
    hip: [0, 0.68, 0],
    lean: [0.25 * a(0.9, 0), 0.4 * a(0.6, 1), 0.22 * a(0.8, 2)],
    head: [0.22 * a(1.1, 0.5), 0.4 * a(0.7, 2.4), 0.2 * a(0.9, 3)],
    hairlag: [a(1.3, 0), 1.4],
    hl: [-0.62 + 0.12 * a(1.5, 0), 1.45 + 0.36 * a(1.2, 0.6), 0.16 + 0.3 * a(1.4, 2)],
    hr: [0.62 + 0.12 * a(1.4, 2), 1.45 + 0.36 * a(1.25, 3.6), 0.16 + 0.3 * a(1.3, 5)],
    hls: 'open',
    hrs: 'open',
    el: [-0.8, -0.4, -0.3],
    er: [0.8, -0.4, -0.3],
    fl: [-0.3 + 0.1 * a(1.1, 1), 0.26 + 0.22 * a(1.3, 0), 0.28 * a(1.2, 1.8)],
    fr: [0.3 + 0.1 * a(1, 4), 0.26 + 0.22 * a(1.35, 3.1), 0.28 * a(1.15, 4.9)],
    fla: [0.6 * a(1.2, 1), -0.3, 0],
    fra: [0.6 * a(1.1, 3), 0.3, 0],
    kl: [-0.5, 0.1, 1],
    kr: [0.5, 0.1, 1],
    mouth: [0.75 + 0.2 * a(1.6, 0), 0.55, -0.2],
    brow: [0.95, 0.28],
    lid: 0,
    pupil: 0.2,
    look: [0.35 * a(0.8, 0), 0.3 * a(0.9, 1)],
    ...o,
  });
};
export const row = (f, o = {}) => {
  const s = sin(f * TAU),
    c = cos(f * TAU); // sits in the gutter of an open book
  return pose({
    hip: [0, 0.3, -0.1],
    lean: [0.1 - 0.34 * c, 0, 0],
    head: [-0.05 + 0.24 * c, 0.12 * sin(f * TAU + 0.8), 0],
    hairlag: [0, s * 0.8],
    fl: [-0.2, 0.16, 0.52],
    fr: [0.2, 0.16, 0.52],
    fla: [-0.45, -0.2, 0],
    fra: [-0.45, 0.2, 0],
    kl: [-0.35, 1, 0.2],
    kr: [0.35, 1, 0.2],
    hl: [-0.36, 0.72 + 0.1 * s, 0.34 + 0.22 * c],
    hr: [0.36, 0.72 + 0.1 * s, 0.34 + 0.22 * c],
    hls: 'grip',
    hrs: 'grip',
    el: [-1, -0.3, -0.4],
    er: [1, -0.3, -0.4],
    mouth: [0.12 + 0.1 * max(0, -c), 0.34, -0.5],
    brow: [0.1, -0.12],
    lid: 0.12,
    ...o,
  });
};
export const hang = (f, o = {}) => {
  const s = sin(f * TAU),
    c = cos(f * TAU),
    s2 = sin(f * TAU * 2);
  return pose({
    hip: [0.05 * s, 0.74, 0],
    lean: [0.06 * c, 0.16 * s, 0.1 * s],
    head: [-0.24 + 0.05 * c, -0.22 * s, -0.06 * s],
    hairlag: [s, 0.4],
    hl: [-0.16, 1.98, 0.06],
    hr: [0.16, 2.02, 0.06],
    hls: 'grip',
    hrs: 'grip',
    el: [-1, 0, 0.2],
    er: [1, 0, 0.2],
    fl: [-0.17 + 0.05 * s, 0.19 + 0.06 * s2, 0.2 * s],
    fr: [0.17 + 0.05 * s, 0.19 - 0.06 * s2, -0.2 * s],
    fla: [0.5, -0.1, 0],
    fra: [0.5, 0.1, 0],
    mouth: [0.25, 0.4, 0.1],
    brow: [0.6, 0.1],
    lid: 0.02,
    pupil: 0.32,
    look: [0, -0.35],
    ...o,
  });
};
export const sit = (t, o = {}) => {
  const s = sin(t * 2.1),
    s2 = sin(t * 2.1 + PI); // on a ledge at y=.42, legs dangling
  return pose({
    hip: [0, 0.52, -0.05],
    lean: [0.05 + 0.012 * sin(t * 1.7), 0, 0],
    squash: 1 + 0.01 * sin(t * 1.7),
    fl: [-0.16, 0.02, 0.3 + 0.16 * s],
    fr: [0.16, 0.02, 0.3 + 0.16 * s2],
    fla: [0.25 + 0.3 * s, -0.12, 0],
    fra: [0.25 + 0.3 * s2, 0.12, 0],
    kl: [-0.1, 0.7, 1],
    kr: [0.1, 0.7, 1],
    hl: [-0.47, 0.47, 0.1],
    hr: [0.47, 0.47, 0.1],
    hls: 'mitt',
    hrs: 'mitt',
    el: [-1, 0.1, -0.3],
    er: [1, 0.1, -0.3],
    hla: [-0.6, 0, 0],
    hra: [-0.6, 0, 0],
    lid: 0.2 + 0.8 * blinkAt(t),
    ...o,
  });
};
// one hand keeps the torch where it was, the other brings a finger up to his lips. q: how far it has come up, h: how hard he's blowing
export const shush = (ps, q, h, t) =>
  mix(
    ps,
    {
      ...ps,
      hl: [-0.22, 1.195 + 0.006 * sin(t * 34) * h, 0.6],
      hls: 'point',
      hla: [0.424, -1.484, 1.425],
      el: [-1, -0.7, 0.1],
      head: [0.05 + 0.02 * sin(t * 30) * h, -0.18, 0.04],
      mouth: [0.1 + 0.1 * h, 0.05, 0],
      ang: -0.3,
      brow: [-0.55, -0.38],
      lid: 0.3,
      pupil: 0.34,
    },
    q,
  );
export const inhale = (p, t = 0, o = {}) => {
  const a = ss(0, 1, p),
    q = a > 0.8 ? sin(t * 46) * 0.012 : 0;
  return mix(
    pose(),
    pose({
      hip: [q, 0.68, -0.05],
      lean: [-0.24, 0, 0],
      squash: 1.13,
      head: [-0.3 + q, 0, 0],
      hairlag: [0, -0.8],
      hl: [-0.52, 0.92, -0.1],
      hr: [0.52, 0.92, -0.1],
      hls: 'grip',
      hrs: 'grip',
      el: [-1, 0, -0.6],
      er: [1, 0, -0.6],
      fl: [-0.2, 0.13, 0.02],
      fr: [0.2, 0.13, 0.02],
      mouth: [0.3, 0.1, 0],
      lid: 1,
      brow: [0.7, -0.2],
      ...o,
    }),
    a,
  );
};
export const shout = (p, t = 0, o = {}) => {
  const a = ss(0, 0.1, p),
    k = sin(t * 60) * 0.014 * a;
  return mix(
    inhale(1, t),
    pose({
      hip: [k, 0.6, 0.08],
      lean: [0.3, 0, k],
      squash: 0.93 + 0.02 * sin(t * 40),
      head: [-0.34 + k, k, 0],
      hairlag: [k * 20, 1.6],
      hl: [-0.33, 1.2, 0.6],
      hr: [0.33, 1.2, 0.6],
      hls: 'open',
      hrs: 'open',
      hla: [0, 1.3, 0],
      hra: [0, -1.3, 0],
      el: [-1, -0.5, 0.1],
      er: [1, -0.5, 0.1],
      fl: [-0.3, 0.13, 0.05],
      fr: [0.3, 0.13, 0.05],
      mouth: [1, 1, 0.1],
      lid: 0.98,
      brow: [0.55, -0.42],
      ...o,
    }),
    a,
  );
};
export const tow = (f, o = {}) => {
  const s = sin(f * TAU),
    b = cos(f * TAU * 2); // hauling something heavy behind him
  return pose({
    hip: [0, 0.53 + 0.025 * b, 0.1],
    lean: [0.72, 0.08 * s, 0.03 * s],
    head: [-0.55, -0.08 * s, 0],
    squash: 1 + 0.02 * b,
    ...feet(f, 0.34, 0.16, 0.6, 0.14),
    hl: [-0.1, 1.02, 0.02],
    hr: [0.18, 0.98, 0.12],
    hls: 'grip',
    hrs: 'grip',
    el: [-0.8, -0.8, 0.5],
    er: [0.8, -0.8, 0.6],
    mouth: [0.42, 0.75, -0.6],
    lid: 0.55,
    brow: [-0.3, -0.36],
    ang: -0.25,
    hairlag: [0, b],
    ...o,
  });
};
// on the ladder: left hand holds on, right hand points the torch at (x,y,z), a direction in his own space
export const ladder = (t, d, o = {}) => {
  const L = Math.hypot(...d) || 1,
    [x, y, z] = d.map((v) => v / L),
    reach = 0.56,
    sx = 0.262,
    sy = 1.1,
    b = sin(t * 1.6) * 0.008;
  return pose({
    hip: [0, 0.645 + b, 0],
    lean: [0.03 - y * 0.1, x * 0.38, 0],
    squash: 1 + b,
    head: [-y * 0.42, cl(x * 0.85, -0.95, 0.95), -x * 0.05],
    look: [x * 0.55, y * 0.5],
    hr: [sx * cos(x * 0.38) + x * reach, sy + y * reach, max(0.1, z) * reach],
    hrs: 'grip',
    er: [0.6, -1, 0],
    hl: [-0.4, 1.12, 0.3],
    hls: 'grip',
    el: [-1, -0.6, 0],
    fl: [-0.15, 0.13, 0.06],
    fr: [0.15, 0.13, 0.06],
    lid: 0.1 + 0.9 * blinkAt(t, 3.7),
    pupil: 0.38,
    mouth: [0, 0.3, -0.1],
    brow: [0.15, -0.06],
    ...o,
  });
};
export const read = (t, o = {}) => {
  const s = sin(t * 1.5); // sitting, book in lap
  return pose({
    hip: [0, 0.22, -0.1],
    lean: [0.1 + 0.01 * s, 0, 0],
    squash: 1 + 0.01 * s,
    head: [0.36, 0.1 * sin(t * 0.8), 0],
    look: [0.42 * sin(t * 2.4), -0.55],
    fl: [-0.3, 0.13, 0.46],
    fr: [0.3, 0.13, 0.46],
    fla: [-0.35, -0.5, 0],
    fra: [-0.35, 0.5, 0],
    kl: [-0.8, 1, 0.2],
    kr: [0.8, 1, 0.2],
    hl: [-0.22, 0.6, 0.46],
    hr: [0.22, 0.6, 0.46],
    hls: 'mitt',
    hrs: 'mitt',
    el: [-1, -0.4, 0],
    er: [1, -0.4, 0],
    hla: [0, 0.8, 0],
    hra: [0, -0.8, 0],
    lid: 0.34 + 0.66 * blinkAt(t, 2.7),
    mouth: [0, 0.34, 0.8],
    ...o,
  });
};
export const sleep = (t, o = {}) => {
  const s = sin(t * 1.25);
  return pose({
    hip: [0, 0.22, -0.1],
    lean: [0.2 + 0.03 * s, 0, 0.05],
    squash: 1 + 0.028 * s,
    head: [0.42 + 0.05 * s, 0.18, 0.16],
    fl: [-0.24, 0.13, 0.52],
    fr: [0.24, 0.13, 0.5],
    fla: [-0.35, -0.6, 0],
    fra: [-0.35, 0.6, 0],
    kl: [-0.8, 1, 0.2],
    kr: [0.8, 1, 0.2],
    hl: [-0.24, 0.42, 0.34],
    hr: [0.24, 0.42, 0.34],
    el: [-1, -0.4, 0],
    er: [1, -0.4, 0],
    lid: 1,
    mouth: [0.14 + 0.1 * max(0, s), 0.14, 0],
    brow: [0.3, 0.14],
    ...o,
  });
};
export const cheer = (f, o = {}) => {
  const j = max(0, sin(f * TAU)),
    c = max(0, -sin(f * TAU));
  return pose({
    hip: [0, 0.64 + 0.42 * j - 0.13 * c, 0],
    squash: 1 + 0.08 * j - 0.1 * c,
    lean: [-0.06, 0, 0.06 * sin(f * TAU)],
    head: [-0.22 + 0.2 * c, 0, 0],
    hairlag: [0, -j * 1.4 + c],
    fl: [-0.2 - 0.1 * j, 0.13 + 0.46 * j, 0],
    fr: [0.2 + 0.1 * j, 0.13 + 0.4 * j, 0.02],
    fla: [0.6 * j, -0.2, 0],
    fra: [0.6 * j, 0.2, 0],
    kl: [-0.5, 0, 1],
    kr: [0.5, 0, 1],
    hl: [-0.52 - 0.1 * j, 1.35 + 0.62 * j, 0.16],
    hr: [0.52 + 0.1 * j, 1.35 + 0.62 * j, 0.16],
    hls: 'open',
    hrs: 'open',
    el: [-1, -0.4, 0],
    er: [1, -0.4, 0],
    mouth: [0.8, 0.72, 0.5],
    brow: [0.9, 0.1],
    lid: 0,
    pupil: 0.42,
    ...o,
  });
};
export const carry = (f, o = {}) => {
  const s = sin(f * TAU),
    b = cos(f * TAU * 2);
  return walk(f, {
    lean: [-0.14, 0.06 * s, 0.04 * s],
    head: [-0.1, 0.3, 0.06 * s],
    hl: [-0.2, 0.82 + 0.02 * b, 0.44],
    hr: [0.2, 0.82 + 0.02 * b, 0.44],
    hls: 'open',
    hrs: 'open',
    hla: [-1.2, 0, 0],
    hra: [-1.2, 0, 0],
    el: [-1, -0.4, -0.2],
    er: [1, -0.4, -0.2],
    mouth: [0, 0.25, -0.3],
    look: [0.4, 0.1],
    ...o,
  });
};
export const reach = (p, o = {}) => {
  const a = ss(0, 0.5, p),
    w = sin(p * PI * 4) * 0.04 * (1 - p); // up on tiptoe to turn the sign
  return mix(
    pose(),
    pose({
      hip: [w, 0.74, 0.04],
      lean: [-0.06, 0, 0.03],
      head: [-0.42, 0, 0],
      look: [0, 0.6],
      squash: 1.05,
      hl: [-0.3, 2.02, 0.3],
      hr: [0.3, 2.04, 0.3],
      hls: 'open',
      hrs: 'open',
      el: [-1, -0.2, 0],
      er: [1, -0.2, 0],
      fl: [-0.14, 0.22, 0],
      fr: [0.14, 0.22, 0],
      fla: [0.55, -0.1, 0],
      fra: [0.55, 0.1, 0],
      mouth: [0.1, 0.3, 0.3],
      ...o,
    }),
    a,
  );
};

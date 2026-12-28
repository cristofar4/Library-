// Every move Tobi knows. Each one is a pure function: phase or progress in, pose out.
import { pose, mix } from './tobi.js';
const { sin, cos, PI, abs, max, min } = Math, TAU = PI * 2, cl = (x, a = 0, b = 1) => min(b, max(a, x));
export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const blinkAt = (t, every = 3.1, off = 0) => { const p = ((t + off) % every) / .16; return p < 1 ? sin(p * PI) : 0; };

// a foot going round: on the ground for `duty` of the cycle, then swinging through
function step(f, len, lift, duty = .5) {
  f = ((f % 1) + 1) % 1;
  if (f < duty) { const k = f / duty; return { z: len * (1 - 2 * k), y: 0, a: k < .16 ? -.45 * (1 - k / .16) : k > .72 ? (k - .72) / .28 * .75 : 0 }; }
  const k = (f - duty) / (1 - duty), e = k * k * (3 - 2 * k); return { z: len * (2 * e - 1), y: sin(k * PI) ** .85 * lift, a: .75 * (1 - k) ** 2 - .45 * k ** 2 };
}
const feet = (f, len, lift, duty, w = .13) => { const l = step(f, len, lift, duty), r = step(f + .5, len, lift, duty); return { fl: [-w, .13 + l.y, l.z], fr: [w, .13 + r.y, r.z], fla: [l.a, -.08, 0], fra: [r.a, .08, 0] }; };

export const walk = (f, o = {}) => { const s = sin(f * TAU), b = cos(f * TAU * 2);
  return pose({ hip: [-.02 * s, .632 + .022 * b, 0], lean: [.05, .16 * s, .03 * s], head: [-.03 + .02 * b, -.13 * s, -.03 * s], hairlag: [-.6 * s, b * .6], ...feet(f, .24, .16, .56),
    hl: [-.40, .70 + .04 * abs(s), -.30 * s + .10], hr: [.40, .70 + .04 * abs(s), .30 * s + .10], el: [-.5, -.1, -1], er: [.5, -.1, -1], ...o }); };
export const run = (f, o = {}) => { const s = sin(f * TAU), b = cos(f * TAU * 2);
  return pose({ hip: [-.02 * s, .66 + .055 * -b, .05], lean: [.30, .24 * s, .04 * s], head: [-.22, -.20 * s, 0], hairlag: [-.4 * s, -b * 1.2], squash: 1 + .035 * -b, ...feet(f, .42, .34, .38, .11),
    hl: [-.36, .98 + .10 * s, -.36 * s + .16], hr: [.36, .98 - .10 * s, .36 * s + .16], hls: 'grip', hrs: 'grip', el: [-.5, -.6, -.9], er: [.5, -.6, -.9], mouth: [.35, .5, .3], pupil: .36, lid: .02, ...o }); };
export const sneak = (f, o = {}) => { const s = sin(f * TAU), b = cos(f * TAU * 2);
  return pose({ hip: [0, .55 + .03 * b, -.04], lean: [.34, .10 * s, .04 * s], head: [-.26, .10 * sin(f * TAU + 1), .05 * s], hairlag: [0, b * .5], ...feet(f, .22, .30, .58),
    hl: [-.22, 1.02 + .05 * s, .40], hls: 'open', hla: [.5, 0, 0], el: [-.8, -.6, 0], hr: [.30, .96 + .03 * b, .56], hrs: 'grip', er: [.7, -.8, 0], mouth: [0, .22, -.5], brow: [.35, -.25], ang: -.12, pupil: .30, lid: .04, ...o }); };
export const tumble = (t, o = {}) => { const a = (k, h, x = 0) => sin(t * TAU * k + h) + x;
  return pose({ hip: [0, .68, 0], lean: [.25 * a(.9, 0), .4 * a(.6, 1), .22 * a(.8, 2)], head: [.22 * a(1.1, .5), .4 * a(.7, 2.4), .2 * a(.9, 3)], hairlag: [a(1.3, 0), 1.4],
    hl: [-.62 + .12 * a(1.5, 0), 1.45 + .36 * a(1.2, .6), .16 + .30 * a(1.4, 2)], hr: [.62 + .12 * a(1.4, 2), 1.45 + .36 * a(1.25, 3.6), .16 + .30 * a(1.3, 5)], hls: 'open', hrs: 'open', el: [-.8, -.4, -.3], er: [.8, -.4, -.3],
    fl: [-.30 + .1 * a(1.1, 1), .26 + .22 * a(1.3, 0), .28 * a(1.2, 1.8)], fr: [.30 + .1 * a(1, 4), .26 + .22 * a(1.35, 3.1), .28 * a(1.15, 4.9)], fla: [.6 * a(1.2, 1), -.3, 0], fra: [.6 * a(1.1, 3), .3, 0], kl: [-.5, .1, 1], kr: [.5, .1, 1],
    mouth: [.75 + .2 * a(1.6, 0), .55, -.2], brow: [.95, .28], lid: 0, pupil: .20, look: [.35 * a(.8, 0), .3 * a(.9, 1)], ...o }); };
export const row = (f, o = {}) => { const s = sin(f * TAU), c = cos(f * TAU);   // sits in the gutter of an open book
  return pose({ hip: [0, .30, -.10], lean: [.10 - .34 * c, 0, 0], head: [-.05 + .24 * c, .12 * sin(f * TAU + .8), 0], hairlag: [0, s * .8], fl: [-.20, .16, .52], fr: [.20, .16, .52], fla: [-.45, -.2, 0], fra: [-.45, .2, 0], kl: [-.35, 1, .2], kr: [.35, 1, .2],
    hl: [-.36, .72 + .10 * s, .34 + .22 * c], hr: [.36, .72 + .10 * s, .34 + .22 * c], hls: 'grip', hrs: 'grip', el: [-1, -.3, -.4], er: [1, -.3, -.4], mouth: [.12 + .1 * max(0, -c), .34, -.5], brow: [.1, -.12], lid: .12, ...o }); };
export const hang = (f, o = {}) => { const s = sin(f * TAU), c = cos(f * TAU), s2 = sin(f * TAU * 2);
  return pose({ hip: [.05 * s, .74, 0], lean: [.06 * c, .16 * s, .10 * s], head: [-.24 + .05 * c, -.22 * s, -.06 * s], hairlag: [s, .4], hl: [-.16, 1.98, .06], hr: [.16, 2.02, .06], hls: 'grip', hrs: 'grip', el: [-1, 0, .2], er: [1, 0, .2],
    fl: [-.17 + .05 * s, .19 + .06 * s2, .20 * s], fr: [.17 + .05 * s, .19 - .06 * s2, -.20 * s], fla: [.5, -.1, 0], fra: [.5, .1, 0], mouth: [.25, .4, .1], brow: [.6, .1], lid: .02, pupil: .32, look: [0, -.35], ...o }); };
export const sit = (t, o = {}) => { const s = sin(t * 2.1), s2 = sin(t * 2.1 + PI);   // on a ledge at y=.42, legs dangling
  return pose({ hip: [0, .52, -.05], lean: [.05 + .012 * sin(t * 1.7), 0, 0], squash: 1 + .010 * sin(t * 1.7), fl: [-.16, .02, .30 + .16 * s], fr: [.16, .02, .30 + .16 * s2], fla: [.25 + .3 * s, -.12, 0], fra: [.25 + .3 * s2, .12, 0], kl: [-.1, .7, 1], kr: [.1, .7, 1],
    hl: [-.47, .47, .10], hr: [.47, .47, .10], hls: 'mitt', hrs: 'mitt', el: [-1, .1, -.3], er: [1, .1, -.3], hla: [-.6, 0, 0], hra: [-.6, 0, 0], lid: .20 + .8 * blinkAt(t), ...o }); };
export const shush = (p, t = 0, o = {}) => { const a = ss(0, .35, p), h = ss(.30, .55, p) * (1 - ss(.86, 1, p));   // brings a finger up and blows
  const A = pose({ hip: [0, .645, 0], lid: .16 + .84 * blinkAt(t) }), B = pose({ hip: [0, .632, .02], lean: [.13, .05, 0], head: [.10 + .03 * sin(t * 30) * h, -.05, .05], hr: [.055, 1.335 + .008 * sin(t * 34) * h, .70], hrs: 'point', er: [.9, -.55, .35], hra: [0, 1.5, 0],
    hl: [-.30, .72, .20], el: [-1, 0, -.4], mouth: [.12 + .10 * h, .06, 0], ang: -.30, brow: [-.55, -.38], lid: .30, pupil: .34, squash: 1 - .02 * h });
  return Object.assign(mix(A, B, a), { hrs: a > .4 ? 'point' : 'mitt' }, o); };
export const inhale = (p, t = 0, o = {}) => { const a = ss(0, 1, p), q = a > .8 ? sin(t * 46) * .012 : 0;
  return mix(pose(), pose({ hip: [q, .68, -.05], lean: [-.24, 0, 0], squash: 1.13, head: [-.30 + q, 0, 0], hairlag: [0, -.8], hl: [-.52, .92, -.10], hr: [.52, .92, -.10], hls: 'grip', hrs: 'grip', el: [-1, 0, -.6], er: [1, 0, -.6], fl: [-.20, .13, .02], fr: [.20, .13, .02], mouth: [.30, .10, 0], lid: 1, brow: [.7, -.2], ...o }), a); };
export const shout = (p, t = 0, o = {}) => { const a = ss(0, .10, p), k = sin(t * 60) * .014 * a;
  return mix(inhale(1, t), pose({ hip: [k, .60, .08], lean: [.30, 0, k], squash: .93 + .02 * sin(t * 40), head: [-.34 + k, k, 0], hairlag: [k * 20, 1.6], hl: [-.33, 1.20, .60], hr: [.33, 1.20, .60], hls: 'open', hrs: 'open', hla: [0, 1.3, 0], hra: [0, -1.3, 0], el: [-1, -.5, .1], er: [1, -.5, .1], fl: [-.30, .13, .05], fr: [.30, .13, .05], mouth: [1, 1, .1], lid: .98, brow: [.55, -.42], ...o }), a); };
export const tow = (f, o = {}) => { const s = sin(f * TAU), b = cos(f * TAU * 2);   // hauling something heavy behind him
  return pose({ hip: [0, .53 + .025 * b, .10], lean: [.72, .08 * s, .03 * s], head: [-.55, -.08 * s, 0], squash: 1 + .02 * b, ...feet(f, .34, .16, .60, .14), hl: [-.10, 1.02, .02], hr: [.18, .98, .12], hls: 'grip', hrs: 'grip', el: [-.8, -.8, .5], er: [.8, -.8, .6], mouth: [.42, .75, -.6], lid: .55, brow: [-.3, -.36], ang: -.25, hairlag: [0, b], ...o }); };
// on the ladder: left hand holds on, right hand points the torch at (x,y,z), a direction in his own space
export const ladder = (t, d, o = {}) => { const L = Math.hypot(...d) || 1, [x, y, z] = d.map(v => v / L), reach = .56, sx = .262, sy = 1.10, b = sin(t * 1.6) * .008;
  return pose({ hip: [0, .645 + b, 0], lean: [.03 - y * .10, x * .38, 0], squash: 1 + b, head: [-y * .42, cl(x * .85, -.95, .95), -x * .05], look: [x * .55, y * .5], hr: [sx * cos(x * .38) + x * reach, sy + y * reach, max(.10, z) * reach], hrs: 'grip', er: [.6, -1, 0], hl: [-.40, 1.12, .30], hls: 'grip', el: [-1, -.6, 0],
    fl: [-.15, .13, .06], fr: [.15, .13, .06], lid: .10 + .9 * blinkAt(t, 3.7), pupil: .38, mouth: [0, .3, -.1], brow: [.15, -.06], ...o }); };
export const read = (t, o = {}) => { const s = sin(t * 1.5);   // sitting, book in lap
  return pose({ hip: [0, .22, -.10], lean: [.10 + .01 * s, 0, 0], squash: 1 + .01 * s, head: [.36, .10 * sin(t * .8), 0], look: [.42 * sin(t * 2.4), -.55], fl: [-.30, .13, .46], fr: [.30, .13, .46], fla: [-.35, -.5, 0], fra: [-.35, .5, 0], kl: [-.8, 1, .2], kr: [.8, 1, .2],
    hl: [-.22, .60, .46], hr: [.22, .60, .46], hls: 'mitt', hrs: 'mitt', el: [-1, -.4, 0], er: [1, -.4, 0], hla: [0, .8, 0], hra: [0, -.8, 0], lid: .34 + .66 * blinkAt(t, 2.7), mouth: [0, .34, .8], ...o }); };
export const sleep = (t, o = {}) => { const s = sin(t * 1.25);
  return pose({ hip: [0, .22, -.10], lean: [.20 + .03 * s, 0, .05], squash: 1 + .028 * s, head: [.42 + .05 * s, .18, .16], fl: [-.24, .13, .52], fr: [.24, .13, .50], fla: [-.35, -.6, 0], fra: [-.35, .6, 0], kl: [-.8, 1, .2], kr: [.8, 1, .2], hl: [-.24, .42, .34], hr: [.24, .42, .34], el: [-1, -.4, 0], er: [1, -.4, 0], lid: 1, mouth: [.14 + .10 * max(0, s), .14, 0], brow: [.3, .14], ...o }); };
export const cheer = (f, o = {}) => { const j = max(0, sin(f * TAU)), c = max(0, -sin(f * TAU));
  return pose({ hip: [0, .64 + .42 * j - .13 * c, 0], squash: 1 + .08 * j - .10 * c, lean: [-.06, 0, .06 * sin(f * TAU)], head: [-.22 + .2 * c, 0, 0], hairlag: [0, -j * 1.4 + c], fl: [-.20 - .10 * j, .13 + .46 * j, 0], fr: [.20 + .10 * j, .13 + .40 * j, .02], fla: [.6 * j, -.2, 0], fra: [.6 * j, .2, 0], kl: [-.5, 0, 1], kr: [.5, 0, 1],
    hl: [-.52 - .1 * j, 1.35 + .62 * j, .16], hr: [.52 + .1 * j, 1.35 + .62 * j, .16], hls: 'open', hrs: 'open', el: [-1, -.4, 0], er: [1, -.4, 0], mouth: [.8, .72, .5], brow: [.9, .1], lid: 0, pupil: .42, ...o }); };
export const carry = (f, o = {}) => { const s = sin(f * TAU), b = cos(f * TAU * 2);
  return walk(f, { lean: [-.14, .06 * s, .04 * s], head: [-.10, .30, .06 * s], hl: [-.20, .82 + .02 * b, .44], hr: [.20, .82 + .02 * b, .44], hls: 'open', hrs: 'open', hla: [-1.2, 0, 0], hra: [-1.2, 0, 0], el: [-1, -.4, -.2], er: [1, -.4, -.2], mouth: [0, .25, -.3], look: [.4, .1], ...o }); };
export const reach = (p, o = {}) => { const a = ss(0, .5, p), w = sin(p * PI * 4) * .04 * (1 - p);   // up on tiptoe to turn the sign
  return mix(pose(), pose({ hip: [w, .74, .04], lean: [-.06, 0, .03], head: [-.42, 0, 0], look: [0, .6], squash: 1.05, hl: [-.30, 2.02, .30], hr: [.30, 2.04, .30], hls: 'open', hrs: 'open', el: [-1, -.2, 0], er: [1, -.2, 0], fl: [-.14, .22, 0], fr: [.14, .22, 0], fla: [.55, -.1, 0], fra: [.55, .1, 0], mouth: [.1, .3, .3], ...o }), a); };

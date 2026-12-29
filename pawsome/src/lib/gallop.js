// How each runner gallops. Every leg swings between two angles: backwards while it carries the dog,
// forwards while it folds up. [forward angle, backward angle, phase, fold, curl, tuck, bend]; + is backwards.
const PI = Math.PI, { sin, cos, max } = Math;
const G = {
  noodle: { hindN: [-.62, .03, 0, 0, 0, .22], hindF: [-.66, .03, -.5, 0, 0, .22], hockN: [.62, 0, 0, 0, 0], hockF: [.62, 0, -.5, 0, 0], foreN: [-.62, .10, PI * .92, 0, .25], rear: [-.16, .05, 0, 0, 0], bob: .14, pitch: .055, lead: .2 },
  miso: { hindN: [-.06, .62, 0, .10, .10], hindF: [-.10, .42, -.5, .10, .1], foreN: [-.05, .72, PI - .3, .16, .30], foreF: [-.10, .42, PI + .3, .12, .2], bob: .075, pitch: .055, lead: .2 },
  frankjr: { hindN: [-.42, .16, 0, .05, .10], foreN: [-.34, .30, PI - .3, .16, .25], foreF: [-.22, .36, PI + .25, .16, .25], bob: .10, pitch: .060, lead: .2 },
  dumpling: { hindN: [-.42, .40, 0, .16, .24], hindF: [-.36, .36, -.5, .16, .2], foreN: [-.42, .44, PI - .2, .20, .35], bob: .085, pitch: .060, lead: .2 },
  domino: { hindN: [-.62, .46, 0, .06, 0], hindF: [-.46, .60, -.55, .06, 0], hockN: [0, 0, 0, 0, 0, 0, .75], hockF: [0, 0, -.55, 0, 0, 0, .75], foreN: [-.72, .42, PI - .2, .04, 0], foreF: [-.55, .60, PI + .4, .04, 0], kneeN: [0, 0, PI - .2, 0, 0, 0, 1.15], kneeF: [0, 0, PI + .4, 0, 0, 0, 1.15], bob: .075, pitch: .055, lead: .2 },
  pip: { hindN: [-.46, .36, 0, .18, .28], hindF: [-.40, .40, -.5, .18, .28], foreN: [-.46, .40, PI - .2, .20, .38], foreF: [-.40, .44, PI + .35, .20, .38], bob: .080, pitch: .060, lead: .2 },
};
/** p: where in the stride (radians), amp: 0 standing .. 1 flat out, up: 0..1 flying. Returns how high and how tilted the body is. */
export function gallop(dog, p, amp, up = 0, t = 0, happy = 0) {
  const j = dog.j, g = G[dog.name], still = 1 - amp;
  for (const n in g) {
    const l = g[n]; if (!Array.isArray(l) || !j[n]) continue; const [a0, a1, ph, fold, curl, tuck, bend] = l, s = p + ph, f = max(0, -sin(s)), fore = n.startsWith('fore'), J = j[n];
    J.a = ((a0 + a1) / 2 - (a1 - a0) / 2 * cos(s)) * amp * (1 - up * .75) + (fore ? a0 * 1.1 : a1 * 1.1) * up; if (bend) J.a += bend * f ** 1.4 * amp; J.b = curl * f * amp; J.sy = 1 - fold * f * amp; if (tuck) J.sx = 1 - tuck * (.5 + .5 * cos(s)) * amp * (1 - up);
  }
  if (j.tail) j.tail.a = sin(p + 1) * .16 * amp + sin(t * 14) * (happy ? .34 : .13) * still; if (j.head) j.head.a = -sin(p + g.lead + .5) * g.pitch * .9 * amp;
  if (j.earL) { const e = sin(p + 1.9) * .34 * amp; j.earL.a = e - up * .5; j.earR.a = e * .8 + up * .5; }
  return { z: (.5 - .5 * cos(p + PI + g.lead)) * g.bob * amp, tilt: sin(p + g.lead) * g.pitch * amp - up * .10 };
}

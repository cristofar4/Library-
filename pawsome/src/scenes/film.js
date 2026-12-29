// Fetch, a film that does not stay in its frame. The page takes the colours along the film's edges, the ball flies out
// over the page, the big letters dance on the beat, and Noodle runs along the bottom where other films have a bar.
import { $, Spring, calm, clamp, ease, goTo, lerp, onSize, rand, tick, view } from '../lib/core.js';
import { fit } from '../lib/fit.js';
import { buzz } from '../lib/play.js';
import { reel } from '../data/fetch.js';

const ALL = 1440, BEAT = 30, QUIET = [[14, 15.4], [39.5, 40], [46.5, 48]], lum = (r, g, b) => .2126 * (r / 255) ** 2.2 + .7152 * (g / 255) ** 2.2 + .0722 * (b / 255) ** 2.2;
const R0 = 96, BOX = 720;
/** what the page needs, one entry per frame of the film */
function unroll({ light, ball }) {
  const c = Array(ALL), b = Array(ALL).fill(null); let last = null; for (const s of light.split(' ')) { const [f, h] = s.split(':'), n = i => parseInt(h.slice(i, i + 2), 16); c[parseInt(f, 16)] = ['#' + h.slice(0, 6), '#' + h.slice(6), lum(n(0), n(2), n(4)) + lum(n(6), n(8), n(10)) > .5]; }
  for (let i = 0; i < ALL; i++) last = c[i] ??= last; for (const [at, ...v] of ball) for (let i = 0; i < v.length; i += 3) b[at + i / 3] = [v[i] / 500, v[i + 1] / 500, v[i + 2] / 500]; return { c, b };
}

export function film() {
  const sec = $('#film'); if (!sec) return; const pin = $('#fi-pin'), v = $('#fi-v'), card = $('#fi-card'), row = $('#fi-word').firstElementChild, line = $('#fi-h'), ball = $('#fi-ball'), tap = $('#fi-tap'), woof = $('#fi-woof'), bar = $('#fi-bar'), dog = $('#fi-dog'), done = $('#fi-done'), at = $('#fi-at'), nav = $('#nav');
  const L = {}, grow = new Spring(0, 120, 21), punch = new Spring(1, 260, 13), dock = new Spring(0, 110, 15), run = new Spring(0, 70, 15); let D = null, letters = [], n = 0, beat = -1, on = false, inside = false, near = false, player = false, held = false, was = false, kind = '', tint = null, leg = 0, face = 1, thump = 0;

  /* ---------- where everything goes ---------- */
  onSize(() => {
    const w = pin.clientWidth, h = pin.clientHeight; if (!w) return; const tall = w / h < .95, small = w <= 820, A = tall ? 9 / 16 : 16 / 9, foot = small ? 88 : 98, top = 12, cw = Math.round(Math.min(w - (tall ? 20 : Math.max(48, w * .06)), (h - top - foot) * A)), ch = Math.round(cw / A);
    const s0 = Math.min(.8, h * (tall ? .52 : .50) / ch), base = h - (small ? 96 : 66), wt = small ? 88 : 98, up = base - ch * s0, rh = (up - wt) * (tall ? 1.42 : 1.75); Object.assign(L, { w, h, tall, small, A, cw, ch, s0, y0: base - ch * s0 / 2, y1: top + (h - top - foot) / 2, base, wt, rh, foot, low: h - foot / 2, right: Math.min(w - 14, w / 2 + cw / 2), dw: small ? 104 : 118 });
    card.style.width = cw + 'px'; card.style.height = ch + 'px'; bar.style.left = Math.max(14, w / 2 - cw / 2) + 'px'; bar.style.width = (L.bw = L.right - Math.max(14, w / 2 - cw / 2) - (small ? 60 : 64) - 14) + 'px'; row.parentElement.style.top = wt + 'px';
    const was = letters; letters = fit(row, 'FETCH', { w, rh, edge: tall ? 10 : w * .02 }).map((l, i) => ({ ...l, y: was[i]?.y || new Spring(0, 190, 8.5), r: was[i]?.r || new Spring(0, 160, 8) }));
    const k = tall ? 'p' : 'l'; if (k !== kind) { kind = k; D = unroll(reel[k]); tint = null; if (near) load(); }
  });
  document.fonts?.load('1000 100px Head').then(() => { const { w, rh, tall } = L; if (w) letters = fit(row, 'FETCH', { w, rh, edge: tall ? 10 : w * .02 }).map((l, i) => ({ ...letters[i], ...l })); });

  /* ---------- the film itself ---------- */
  v.removeAttribute('controls'); v.removeAttribute('src'); const pen = ball.getContext('2d'), skin = new Image(); skin.src = './img/ball.webp'; let clean = true;
  /** the ball outside the picture gets the same motion blur as inside: many see-through balls along its way, added up */
  function paint(dx, dy, turn) {
    pen.globalCompositeOperation = 'copy'; const d = Math.hypot(dx, dy), k = Math.min(1, 2.6 / (d || 1)), N = Math.max(1, Math.min(18, Math.ceil(d * k * 7))); pen.globalAlpha = 1 / N;
    for (let j = 0; j < N; j++) { const f = (j + .5) / N; pen.setTransform(1, 0, 0, 1, BOX / 2 + dx * k * f * R0, BOX / 2 + dy * k * f * R0); pen.rotate(turn + f * .11); pen.drawImage(skin, -R0, -R0, R0 * 2, R0 * 2); pen.globalCompositeOperation = 'lighter'; } clean = false;
  }
  function load() { near = true; const t = v.currentTime || 0, src = `./film/fetch-${kind}.mp4`; if (v.getAttribute('src') === src) return; v.poster = `./film/poster-${kind}.webp`; v.preload = 'auto'; v.src = src; if (t) v.currentTime = t; if (inside) play(); }
  const play = () => { tap.classList.remove('stop'); v.play()?.catch(e => { if (e.name === 'NotAllowedError') tap.classList.add('stop'); }); }, frame = (now, m) => { if (!held) n = Math.round((m.mediaTime + clamp(now + 16.7 - m.expectedDisplayTime, 0, 34) / 1000) * 60) % ALL; v.requestVideoFrameCallback(frame); }, exact = 'requestVideoFrameCallback' in v; if (exact) v.requestVideoFrameCallback(frame);
  let hid = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = !v.paused; v.pause(); } else if (hid && inside) play(); });
  const saver = navigator.connection?.saveData; new IntersectionObserver(([e]) => { if (e.isIntersecting && !near && !saver) load(); }, { rootMargin: '110% 0px' }).observe(sec);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (!on) nav.classList.remove('away'); const now = e.intersectionRatio > .3; if (now === inside) return; inside = now; if (!near || (calm && !player)) return; if (inside && !tap.classList.contains('stop')) play(); else if (!inside) v.pause(); }, { threshold: [0, .3, .31] }).observe(pin);

  /* ---------- hands ---------- */
  function loudly() { // the first tap: sound on, from the top, as big as it gets
    player = true; if (!near) load(); v.muted = false; v.currentTime = 0; n = 0; play(); woof.classList.add('up'); woof.setAttribute('aria-pressed', 'true'); woof.setAttribute('aria-label', 'The woofer'); bar.classList.add('on'); tap.setAttribute('aria-label', 'Pause the film'); dock.to = 1; if (calm) dock.x = 1; hop(1); buzz([14, 40, 14]);
    if (grow.to < .98) goTo(sec, Math.round((sec.offsetHeight - view.h) * .74));
  }
  const hop = k => { punch.v += 2.6 * k; letters.forEach((l, i) => { l.y.v -= rand(900, 1500) * k; l.r.v += (i % 2 ? 1 : -1) * rand(1, 3) * k; }); };
  tap.addEventListener('click', () => { if (!player) return loudly(); hop(.5); buzz(10); if (v.paused) { play(); tap.classList.add('go'); setTimeout(() => tap.classList.remove('go'), 700); tap.setAttribute('aria-label', 'Pause the film'); } else { v.pause(); tap.classList.add('stop'); tap.setAttribute('aria-label', 'Play the film'); } });
  woof.addEventListener('click', () => { if (!player) return loudly(); v.muted = !v.muted; woof.setAttribute('aria-pressed', !v.muted); punch.v += 1; buzz(10); if (!v.muted && v.paused) play(); });
  at.addEventListener('input', () => { if (!held) { held = true; was = !v.paused; v.pause(); } n = Math.min(ALL - 1, Math.round(at.value * 60)); v.currentTime = n / 60; });
  const drop = () => { if (!held) return; held = false; if (was) play(); }; for (const e of ['change', 'pointerup', 'pointercancel', 'blur']) at.addEventListener(e, drop);

  /* ---------- every frame ---------- */
  tick(dt => {
    if (!on || !D || !L.w) return; if (!exact && !held) n = Math.round(v.currentTime * 60) % ALL; const b = n / BEAT, live = !v.paused, R = sec.getBoundingClientRect();
    // it grows while you scroll
    grow.to = calm ? +player : ease.io(clamp(-R.top / Math.max(1, R.height - view.h) / .66)); if (calm) grow.x = grow.to; const g = clamp(grow.step(dt), 0, 1.02), shout = live && b >= 21 && b < 23 ? 1 : 0, sx = shout * rand(-5, 5), sy = shout * rand(-5, 5), s = lerp(L.s0, 1, g) * punch.step(dt), rot = lerp(L.tall ? -.055 : -.030, 0, g), cx = L.w / 2 + sx, cy = lerp(L.y0, L.y1, g) + sy, c = Math.cos(rot), q = Math.sin(rot);
    card.style.transform = `translate(${cx}px,${cy}px) rotate(${rot}rad) scale(${s}) translate(-50%,-50%)`; line.style.opacity = clamp(1 - g * 3.2); nav.classList.toggle('away', g > .55 && R.top < 40 && R.bottom > view.h * .7);
    // the page is lit by the film
    const C = D.c[n]; if (C !== tint) { tint = C; sec.style.setProperty('--a', C[0]); sec.style.setProperty('--b', C[1]); sec.style.setProperty('--on', C[2] ? '#0b1b3a' : '#ffffff'); }
    // the ball, whenever it leaves the picture
    let B = D.b[n], pop = 1, m1 = n; if (n > ALL - 11) { m1 = 0; B = D.b[0]; pop = ease.back(clamp((n - ALL + 11) / 10)); } const ry = B ? B[2] * L.A : 0, out = B && !calm && (Math.abs(B[0]) + B[2] > .985 || Math.abs(B[1]) + ry > .985); if (!out && !clean) { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, BOX, BOX); clean = true; }
    if (out) {
      const x = B[0] * L.cw / 2, y = B[1] * L.ch / 2, r = B[2] * L.cw / 2, E = pop < 1 ? null : D.b[m1 + 1], P = E ? B : pop < 1 ? B : D.b[m1 - 1] || B, Q = E || B; paint((Q[0] - P[0]) * L.cw / 2 / r, (Q[1] - P[1]) * L.ch / 2 / r, n * .11); ball.style.transform = `translate(${x + L.cw / 2}px,${y + L.ch / 2}px) scale(${r / R0 * pop})`;
      const X = cx + (x * c - y * q) * s, Y = cy + (x * q + y * c) * s, rr = r * s; if (live) for (const l of letters) { const lx = l.x + l.w / 2; if (Math.abs(X - lx) < l.w / 2 + rr && Y + rr > L.wt && Y - rr < L.wt + L.rh) { l.y.v += (Y < L.wt + L.rh / 2 ? 1 : -1) * 90; l.r.v += (lx - X) / l.w * .5; } }
    }
    // the letters: one of them jumps on every beat, all of them shake when Miso screams, and the card pushes them away
    const now = Math.floor(b); if (now !== beat) { beat = now; if (live && letters.length && !QUIET.some(([a, z]) => now >= a && now < z)) { const l = letters[now % 5]; l.y.v -= (v.muted ? 760 : 1250) * L.rh / 300; l.r.v += now % 2 ? 1.1 : -1.1; } }
    if (g < 1) for (const l of letters) { const far = (l.x + l.w / 2 - L.w / 2) / L.w, k = Math.min(1, g * 1.04) ** 2.2; l.e.style.translate = `${far * k * L.w * .5 + shout * rand(-9, 9)}px ${l.y.step(dt) - k * (L.wt + L.rh * 1.1) + shout * rand(-9, 9)}px`; l.e.style.rotate = `${l.r.step(dt) + shout * rand(-.05, .05)}rad`; }
    // the woofer
    thump = live ? +reel.thump[(n / 2) | 0] / 9 : 0; woof.style.setProperty('--k', (thump * (v.muted ? .45 : 1)).toFixed(2)); const m = dock.step(dt), wy = lerp(lerp(L.base, L.low, g), L.low, m); woof.style.transform = `translate(${lerp(L.w / 2, L.right, m)}px,${wy}px) translate(${-lerp(50, 100, clamp(m))}%,-50%) scale(${1 + thump * (v.muted ? .02 : .05)})`;
    // Noodle
    if (!player) return; if (!held) at.value = n / 60; run.to = lerp(-L.dw * .30, L.bw - L.dw, n / ALL); const X = run.step(dt), vel = run.v; if (Math.abs(vel) > 90) face = Math.sign(vel); else if (live) face = 1; leg += live || Math.abs(vel) > 20 ? dt * (24 + Math.min(40, Math.abs(vel) * .06)) : 0; const f = Math.floor(leg) % 12;
    dog.style.transform = `translateX(${X}px) scaleX(${face})`; dog.style.backgroundPosition = `${(f % 4) / 3 * 100}% ${((f / 4) | 0) / 2 * 100}%`; done.style.transform = `scaleX(${clamp((X + L.dw * .55) / L.bw)})`;
  });
  return { sec, v, L, get n() { return n; }, set n(k) { n = k; }, grow, loudly, get D() { return D; }, letters: () => letters };
}

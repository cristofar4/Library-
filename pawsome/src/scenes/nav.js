// Frank is the menu. The further you scroll, the longer he gets.
import { $, $$, Spring, calm, clamp, clock, damp, ease, el, goTo, lerp, lock, onSize, pointer, smooth, tick, touch, tween, view } from '../lib/core.js';
import { Frank, LEN, RUMP, SHOULDER } from '../lib/frank.js';
import { bus, loud, purse, setSound, sound, treat } from '../lib/play.js';

export function nav() {
  const bar = $('#nav'), track = $('#track'), cv = $('#c-frank'), x = cv.getContext('2d'), secs = $$('[data-name]'), items = secs.filter(s => s.dataset.nav != null || s.id === 'top');
  const list = items.map((s, i) => ({ s, id: s.id, name: s.dataset.nav || 'PAWSOME', i })), L1 = $('#labels'), L2 = $('#labels2'), frank = new Frank();
  for (const it of list) { it.a = el('li', '', it.i ? `<a href="#${it.id}">${it.name}</a>` : ''); it.b = el('li', '', `<span>${it.name}</span>`); L1.append(it.a); L2.append(it.b); }
  const E = new Spring(0, 62, 11.5), head = new Spring(0, 90, 9), ear = new Spring(0, 120, 6), pose = { walk: 0, step: 0, wag: 0, blink: 0, tag: 0 };
  let H = 72, small = false, W = 0, x0 = 0, ready = false, over = null, now = -1, blink = 2, last = '', offs = [], happy = 0, reach = 0;

  const measure = async () => {
    small = innerWidth <= 1200; H = parseFloat(getComputedStyle(bar).getPropertyValue('--h')); const k = Math.min(2, devicePixelRatio || 1), r = bar.getBoundingClientRect(), t = track.getBoundingClientRect(); W = r.width; x0 = t.left - r.left; Object.assign(L2.style, { left: x0 + 'px', top: t.top - r.top + 'px', width: t.width + 'px', height: t.height + 'px' });
    cv.width = (W + 40) * k; cv.height = (H + 34) * k; cv.style.width = W + 40 + 'px'; cv.style.height = H + 34 + 'px'; cv.style.transform = 'translate(-20px,-24px)'; await frank.size(H, k);
    const U = LEN * H, a0 = U * RUMP + 8, b = t.width - U * .43 - 4, wide = list.map(it => it.b.firstChild.offsetWidth);
    if (small) { const min = Math.min(118, t.width * .34), max = t.width - U - 2; list.forEach((it, i) => { it.E = lerp(min, max, i / list.length); it.w = wide[i]; }); }
    else { const show = list.slice(1), sum = show.reduce((s, it, i) => s + wide[i + 1], 0), n = show.length - 1 || 1, a = a0 + clamp(b - a0 - sum - 46 * n, 0, U + 6 - a0), gap = (b - a - sum) / n; let X = a; list[0].b.style.visibility = 'hidden'; show.forEach((it, i) => { it.x = X; it.w = wide[i + 1]; it.a.style.left = it.b.style.left = X + 'px'; X += it.w + gap; it.E = it.x + it.w + 7 - SHOULDER * U; }); list[0].E = a > U * .94 ? 0 : Math.max(0, show[0].E); }
    const mid = .607 * H - (small ? 17 + (H - 19) / 2 : 20 + (H - 22) / 2); track.style.setProperty('--y0', mid + 'px'); ready = true;
    offs = items.map(s => s.getBoundingClientRect().top + scrollY); x.setTransform(k, 0, 0, k, 0, 0); last = '';
  };
  onSize(measure); document.fonts?.ready.then(measure); setInterval(() => { offs = items.map(s => s.getBoundingClientRect().top + scrollY); }, 1500);

  // where the scroll is, in labels
  const where = () => { const y = view.y + view.h * .42; let i = 0; while (i < offs.length - 1 && y >= offs[i + 1]) i++; const n = offs[i + 1] ?? document.documentElement.scrollHeight; return [i, clamp((y - offs[i]) / Math.max(1, n - offs[i]))]; };
  tick((dt, t) => {
    if (!ready || menuOpen) return; const [i, f] = where(), a = list[i], b = list[i + 1];
    if (i !== now) { now = i; list.forEach((it, k) => { it.b.classList.toggle('now', k === i); it.a.firstElementChild?.toggleAttribute('aria-current', k === i); }); bus.emit('section', a); }
    const full = track.clientWidth - LEN * H - 4, rest = small ? lerp(a.E, b ? b.E : full, f) : lerp(a.E, b ? b.E : Math.min(full, a.E + 60), smooth(.55, 1, f)); E.to = clamp(over ? over.E - 2 : rest, 0, Math.max(0, full)); E.step(dt);
    const v = E.v, sp = Math.abs(v); pose.walk += dt * clamp(sp * .055, 0, 17); pose.step = damp(pose.step, smooth(6, 90, sp), 10, dt); happy = damp(happy, 0, .7, dt);
    const [mx, my] = [pointer.x, pointer.y], r = bar.getBoundingClientRect(), hx = r.left + x0 + E.x + .78 * LEN * H, near = !touch && my < 150 ? smooth(420, 40, Math.abs(mx - hx)) : 0; head.to = clamp(v * .0007, -.2, .25) + near * clamp((my - r.top - .2 * H) / 260, -.35, .35) * Math.sign(mx - hx || 1) + (over ? .16 + Math.sin(t * 13) * .03 : 0) + Math.sin(t * .8) * .025; pose.head = head.step(dt);
    ear.to = clamp(-v * .0016 - head.v * .10, -.55, .65); pose.ear = ear.step(dt); pose.tag = ear.x * .8; pose.wag = Math.sin(t * (6 + happy * 16)) * (.35 + happy * 1.5 + (over ? .7 : 0)); reach = damp(reach, over ? H * .05 : 0, 9, dt); pose.reach = reach;
    blink -= dt; if (blink < 0) blink = 2 + Math.random() * 4; pose.blink = blink < .16 ? Math.sin(blink / .16 * Math.PI) : 0;
    const amp = clamp(sp * .012, 0, 5), sag = clamp(E.x / 900) * 2.4; pose.wave = q => Math.sin(q * 9 - pose.walk * 1.1) * amp * Math.sin(q * Math.PI) + Math.sin(q * Math.PI) * sag;
    const cut = SHOULDER * LEN * H + E.x, sig = [E.x.toFixed(1), pose.head.toFixed(3), pose.ear.toFixed(3), pose.wag.toFixed(2), pose.blink.toFixed(1)].join(); if (sig === last) return; last = sig;
    x.save(); x.clearRect(0, 0, W + 40, H + 34); x.translate(20 + x0, 24); x.fillStyle = '#0b1b3a1c'; x.beginPath(); x.ellipse((cut + 20) / 2, H * .985, cut / 2 + 6, 3, 0, 0, 7); x.fill(); frank.draw(x, E.x, pose); x.restore();
    L2.style.setProperty('--cut', cut + 'px'); const y0 = parseFloat(track.style.getPropertyValue('--y0')) || 0, span = cut - RUMP * LEN * H;
    if (small) { const it = list[i], X = RUMP * LEN * H + span / 2; it.b.style.left = X - it.w / 2 + 'px'; it.b.style.setProperty('--y', y0 + pose.wave(.5) + 'px'); }
    else for (const it of list) if (it.i) { const q = clamp((it.x + it.w / 2 - RUMP * LEN * H) / Math.max(1, span)); it.b.style.setProperty('--y', y0 + pose.wave(q) + 'px'); it.a.style.setProperty('--y', y0 + 'px'); }
  });

  /* ---------- clicks ---------- */
  const go = id => { sound('yip'); goTo('#' + id); history.replaceState(null, '', '#' + id); };
  addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); if (!document.getElementById(id)) return; e.preventDefault(); if (menuOpen) behind(id); else go(id); });
  // from the long dog: the page changes behind him, then he lets go
  const behind = id => { sound('yip'); list.forEach(it => it.m.firstChild.toggleAttribute('aria-current', it.id === id)); goTo('#' + id, 0, true); history.replaceState(null, '', '#' + id); setTimeout(shut, calm ? 0 : 340); };
  if (!touch) for (const it of list.slice(1)) { it.a.addEventListener('pointerenter', () => { over = it; sound('step'); }); it.a.addEventListener('pointerleave', () => { over = null; }); }
  const say = () => { $('#purse b').textContent = purse.n; }; say(); bus.on('treat', () => { say(); const p = $('#purse'); p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); happy = 1; });
  const mouth = () => { const r = bar.getBoundingClientRect(); return [r.left + x0 + E.x + .985 * LEN * H, r.top + .21 * H]; };
  $('#purse').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); treat(mouth, () => { happy = 1.6; head.v = 6; }, [r.left + 20, r.top + 20], .5); });
  $('#sound').addEventListener('click', e => { setSound(!loud); }); bus.on('sound', on => $('#sound').setAttribute('aria-pressed', on));

  /* ---------- on a phone: the long, long dog ---------- */
  const menu = $('#menu'), cl = $('#c-long'), ch = $('#c-head'), ul = $('#menu-l'), long = new Frank(); let menuOpen = false, run = 0, tailOff;
  list.forEach((it, i) => { it.m = el('li', '', `<a href="#${it.id}">${i ? it.name : 'Front desk'}</a>`); ul.append(it.m); });
  async function open() {
    if (menuOpen) return; menuOpen = true; const me = ++run; menu.hidden = false; lock(true); $('#burger').setAttribute('aria-expanded', 'true'); void menu.offsetWidth; menu.classList.add('open'); sound('boing'); $('#shut').focus({ preventScroll: true });
    const w = innerWidth, h = innerHeight, k = Math.min(2, devicePixelRatio), n = list.length, top = 118, bottom = h - 74, gap = (bottom - top) / (n - 1), th = Math.min(60, gap * .66), F = th / .30, U = LEN * F, R = gap / 2, m = R + th / 2 + 12, xl = m, xr = w - m;
    ul.style.setProperty('--fs', Math.min(33, th * .54) + 'px'); list.forEach((it, i) => { it.m.style.top = top + gap * i - th / 2 + 'px'; it.m.style.height = th + 'px'; it.m.classList.remove('in'); it.m.firstChild.toggleAttribute('aria-current', i === now); });
    // the way his body goes: along, round, back, round ...
    const P = [], push = (X, Y, a) => { P.push([X, Y, a]); }, st = 3; const sx = Math.max(xl, U * .30 + 26), lap = 9;
    for (let i = 0; i < n; i++) { const Y = top + gap * i, right = i % 2 === 0, A = i === 0 ? sx : right ? xl : xr, Z = i === n - 1 ? (right ? w - U * .47 : U * .47) : right ? xr : xl, d = Math.sign(Z - A); for (let X = i ? A : A - lap; (Z - X) * d > 0; X += st * d) push(X, Y, right ? 0 : Math.PI); if (i < n - 1) { const cx = Z, cy = Y + R, s = right ? 1 : -1; for (let q = 0; q < Math.PI; q += st / R) push(cx + Math.sin(q) * R * s, cy - Math.cos(q) * R, right ? q : Math.PI - q); } }
    for (const c of [cl, ch]) { c.width = w * k; c.height = h * k; c.style.width = w + 'px'; c.style.height = h + 'px'; c.getContext('2d').setTransform(k, 0, 0, k, 0, 0); }
    await long.size(F, k); if (me !== run) return; const c = cl.getContext('2d'), g = ch.getContext('2d'), even = (n - 1) % 2 === 0;
    // shadow first, coat on top; the rear end sits at the start
    const off = [sx - .30 * U, top - .606 * F]; const rearEnd = wag => { c.save(); c.translate(...off); long.tail(c, wag); long.back(c, { walk: 0, step: 0 }); c.restore(); };
    const place = (e, t) => { const p = P[Math.min(P.length - 1, e)], fin = e >= P.length - 1; g.clearRect(0, 0, w, h); g.save(); const flip = Math.cos(p[2]) < 0; g.translate(p[0], p[1]); if (!fin || flip) { g.rotate(p[2]); if (flip) g.scale(1, -1); } g.translate(-SHOULDER * U + .10 * U, -.606 * F); long.front(g, { walk: t * 14, step: fin ? 0 : .8, head: fin ? Math.sin(t * 1.3) * .05 - .02 : .08 * Math.sin(t * 20), ear: fin ? Math.sin(t * 2.1) * .06 : .25 * Math.sin(t * 17), tag: Math.sin(t * 3) * .1, blink: t % 3.4 < .15 ? 1 : 0 }); g.restore(); };
    rearEnd(0); let done = 0; const lay = to => { const at = d => { const p = P[Math.min(P.length - 1, Math.round(d / st))]; return [p[0], p[1], p[2] || .0001, th * 1.03]; }; long.strip(c, done * st, to * st, st, at, 2.1); done = to; };
    lay(Math.min(P.length - 1, 26)); c.save(); c.translate(...off); long.rear(c); c.restore();
    await tween(calm ? .01 : .95, q => { if (me !== run) return; const to = Math.round(q * (P.length - 1)); if (to > done) lay(to); place(to, clock.t); const y = P[to][1]; list.forEach((it, i) => { if (y >= top + gap * i - 2 && q > .02 + i / n * .9) it.m.classList.add('in'); }); }, ease.io);
    if (me !== run) return; list.forEach(it => it.m.classList.add('in')); sound('yip'); tailOff?.(); tailOff = tick((dt, t) => { if (me !== run) return tailOff(); place(P.length, t); });
  }
  function shut() { if (!menuOpen) return; menuOpen = false; run++; lock(false); menu.classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!menuOpen) menu.hidden = true; }, 320); last = ''; }
  $('#burger').addEventListener('click', open); $('#shut').addEventListener('click', () => { shut(); $('#burger').focus({ preventScroll: true }); }); addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  bar.addEventListener('click', e => { if (small && !e.target.closest('button,a')) open(); });
  return { bar, mouth };
}

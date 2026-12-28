// The motion system: sprung spines in the navbar, a verlet ribbon, book-edge dividers, and letters that behave like loose type.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
export const pointer = {x: -999, y: -999}; addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, {passive: true});
let sv = 0, last = scrollY; const jobs = []; export const every = f => jobs.push(f);
const tick = () => { const d = scrollY - last; last = scrollY; sv += (d - sv) * .25; for (const f of jobs) f(sv); requestAnimationFrame(tick); };

// ---- navbar. Each book is an upright rod on a spring; scrolling pushes them over and they knock their neighbours.
export function spines(nav, items) {
  nav.innerHTML = items.map(([id, label, c, k, h, im]) => `<a class="sp" href="#${id}" style="--c:${c};--k:${k};--h:${h}px;--im:url(${new URL(im, document.baseURI)})"><b>${label}</b><em></em></a>`).join('');
  const el = [...nav.children], st = el.map(() => ({a: 0, v: 0, y: 0, w: 0})); let cur = -2;
  const secs = items.map(i => document.getElementById(i[0])), see = () => { let n = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) n = i; }); if (n !== cur) { cur = n; el.forEach((e, i) => i === n ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current')); if (!calm && n >= 0) st.forEach((s, i) => s.v += (i - n) * .9 + (i === n ? 0 : Math.sign(i - n) * 2.4)); } };
  addEventListener('scroll', see, {passive: true}); see(); if (calm) return;
  el.forEach((e, i) => { e.addEventListener('pointerenter', () => { st.forEach((s, j) => { if (j !== i) s.v += Math.sign(j - i) * 3.6 / Math.abs(j - i); }); }); });
  // they drop onto the shelf one at a time
  el.forEach((e, i) => { st[i].y = -90 - i * 26; st[i].a = (i % 2 ? 1 : -1) * 14; });
  every(v => { st.forEach((s, i) => { const hot = el[i].matches(':hover'); s.v += -s.a * .07 + v * .012 * (1 + i * .13); const l = st[i - 1], r = st[i + 1]; if (l && l.a - s.a > 5) { const p = (l.a - s.a - 5) * .22; s.v += p; l.v -= p; } if (r && s.a - r.a > 5) { const p = (s.a - r.a - 5) * .22; s.v -= p; r.v += p; } s.v *= .86; s.a = Math.max(-26, Math.min(26, s.a + s.v));
    const ty = i === cur ? -5 : hot ? -4 : 0; s.w += (ty - s.y) * .12; s.w *= .7; s.y += s.w; el[i].style.transform = `translateY(${s.y.toFixed(2)}px) rotate(${s.a.toFixed(2)}deg)`; }); });
}

// ---- bookmark ribbon: its length is how far you have read down the page
export function ribbon(cv) {
  if (calm) { cv.remove(); return; } const g = cv.getContext('2d'), N = 22, p = [...Array(N)].map((_, i) => ({x: 30, y: i * 4, px: 30, py: i * 4})); let W, H, len = 60; const fit = () => { const d = Math.min(devicePixelRatio, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; fit(); addEventListener('resize', fit);
  every(v => { const full = document.documentElement.scrollHeight - innerHeight, want = 46 + scrollY / full * (H - 90); len += (want - len) * .1; const seg = len / (N - 1), bx = W * .56, by = cv.getBoundingClientRect().top;
    p.forEach((q, i) => { if (!i) { q.x = q.px = bx; q.y = q.py = -4; return; } const vx = (q.x - q.px) * .955, vy = (q.y - q.py) * .955; q.px = q.x; q.py = q.y; q.x += vx + Math.sin(performance.now() / 900 + i * .35) * .012 * i - v * .006 * i / N; q.y += vy + .42 - v * .02; const dx = q.x + innerWidth - W - pointer.x, dy = q.y + by - pointer.y, d = Math.hypot(dx, dy); if (d < 46 && d) q.x += dx / d * (46 - d) * .22; });
    for (let k = 0; k < 12; k++) for (let i = 1; i < N; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d * (i === 1 ? 1 : .5); b.x -= dx * f; b.y -= dy * f; if (i > 1) { a.x += dx * f; a.y += dy * f; } }
    g.clearRect(0, 0, W, H); const w = W > 40 ? 8 : 5; for (let i = 1; i < N; i++) { const a = p[i - 1], b = p[i], tw = Math.cos((b.x - a.x) * .5 + i * .3) * .28 + .8, wa = w * tw; g.fillStyle = `hsl(${356 + tw * 4} 82% ${32 + tw * 12}%)`; g.beginPath(); g.moveTo(a.x - wa, a.y - .6); g.lineTo(a.x + wa, a.y - .6); if (i === N - 1) { g.lineTo(b.x + wa, b.y + 10); g.lineTo(b.x, b.y + 1); g.lineTo(b.x - wa, b.y + 10); } else { g.lineTo(b.x + wa, b.y + .6); g.lineTo(b.x - wa, b.y + .6); } g.fill(); } });
}

// ---- every section arrives as the top edge of an open book; scroll speed bends the pages
export function edges(list) {
  const E = list.map(([s, color, line]) => { s.insertAdjacentHTML('afterbegin', `<svg class="edge" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path fill="${line}"/><path fill="${line}" opacity=".55"/><path fill="${color}"/></svg>`); return {s, p: [...s.firstElementChild.children], b: 0, v: 0}; });
  const shape = (d, k) => { const top = 118 - k, m = Math.min(119, top + d * .82 + 4), c = Math.max(0, top - d); return `M0 121V${top}C170 ${c} 390 ${c} 500 ${m}C610 ${c} 830 ${c} 1000 ${top}V121Z`; };
  const set = (e, d) => { e.p[0].setAttribute('d', shape(d, 12)); e.p[1].setAttribute('d', shape(d * .95, 6)); e.p[2].setAttribute('d', shape(d * .88, 0)); }; E.forEach(e => set(e, 44)); if (calm) return;
  every(v => { for (const e of E) { const r = e.s.getBoundingClientRect().top; if (r < -40 || r > innerHeight + 160) continue; const k = r / innerHeight, want = 10 + 74 * Math.max(0, Math.min(1, k)) + Math.min(40, Math.abs(v) * .9); e.v += (want - e.b) * .06; e.v *= .84; e.b += e.v; set(e, Math.max(0, e.b)); } });
}

// ---- headings: loose metal type. Letters drop in as the heading arrives and lean away from the pointer.
export function type(h) {
  const s = h.textContent; h.setAttribute('aria-label', s); h.innerHTML = s.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<i>${c}</i>`).join('')}</span>`).join(' '); if (calm) return; const L = [...h.querySelectorAll('i')], st = L.map(() => ({a: 0, v: 0})); let on = false;
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (e.isIntersecting && !h.done) { h.done = 1; L.forEach((l, i) => l.animate([{transform: `translateY(-1.3em) rotate(${i % 2 ? 34 : -28}deg) scale(1.25)`, opacity: 0}, {opacity: 1, offset: .4}, {transform: 'translateY(.07em) rotate(-3deg) scaleY(.88)', offset: .72}, {transform: 'none', opacity: 1}], {duration: 640, delay: i * 26, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'backwards'})); } }, {threshold: .3}); io.observe(h);
  if (fine) every(v => { if (!on) return; const b = L.map(l => { const r = l.parentNode.getBoundingClientRect(); return [r.left + l.offsetLeft - l.parentNode.offsetLeft + l.offsetWidth / 2, r.top + r.height / 2]; }); L.forEach((l, i) => { const dx = b[i][0] - pointer.x, dy = b[i][1] - pointer.y, d = Math.hypot(dx, dy), q = st[i], want = d < 130 ? Math.sign(dx || 1) * (130 - d) * .22 : 0; q.v += (want - q.a) * .13 + v * .018 * Math.sin(i * 2.3); q.v *= .8; q.a += q.v; l.style.transform = Math.abs(q.a) > .05 ? `rotate(${q.a.toFixed(2)}deg) translateY(${(-Math.abs(q.a) * .12).toFixed(2)}px)` : ''; }); });
}

// a hanging thing on a pin: swings with scroll and when pushed
export function pendulum(get, rest, amp = 1) { if (calm) return; let a = rest, v = 0; every(s => { const e = get(); if (!e) return; const r = e.getBoundingClientRect(); let f = 0; if (pointer.x > r.left && pointer.x < r.right && pointer.y > r.top && pointer.y < r.bottom) f = (r.left + r.width / 2 - pointer.x) / r.width * .35; v += (rest - a) * .018 + s * .014 * amp + f; v *= .965; a += v; e.style.transform = `rotate(${a.toFixed(2)}deg)`; }); }

// list changes glide instead of jumping
export function flip(box, change) { const was = new Map([...box.children].map(c => [c.dataset.id, c.getBoundingClientRect()])); change(); if (calm) return; [...box.children].forEach((c, i) => { const a = was.get(c.dataset.id), b = c.getBoundingClientRect(); if (b.top > innerHeight + 300 || !c.dataset.id) return; const o = {duration: 620, easing: 'cubic-bezier(.25,1.25,.4,1)', fill: 'backwards'}; if (a) { const x = a.left - b.left, y = a.top - b.top; if (x || y) c.animate([{transform: `translate(${x}px,${y}px) rotate(${Math.max(-9, Math.min(9, x / 60))}deg)`}, {transform: 'none'}], o); } else c.animate([{transform: 'translateY(-70px) rotate(-7deg)', opacity: 0}, {transform: 'none', opacity: 1}], {...o, delay: Math.min(i, 14) * 24}); }); }
export const start = () => { if (!calm) requestAnimationFrame(tick); };

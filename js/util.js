// Small shared parts.
export const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const el = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  touch = matchMedia('(hover: none)').matches;
export const hash = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
// quotes in the texts come with every kind of mark; show them all the same way
export const bare = (s) => s.replace(/^[“”‘’"'\s]+|[“”‘’"'\s]+$/g, ''),
  said = (s) => `“${bare(s)}”`;
// how a voice looks: hairline and narrow for a whisper, wide and black for a shout
export const voice = (s) => ({ wt: Math.round(150 + 750 * (s / 100) ** 0.8), st: Math.round(66 + 59 * (s / 100)) });
export const speak = (e, s) => {
  const v = voice(s);
  e.style.fontWeight = v.wt;
  e.style.fontStretch = v.st + '%';
  return e;
};

// one clock for everything that moves
const jobs = new Set();
let last = 0,
  on = false;
function beat(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  for (const f of jobs) f(now / 1000, dt);
  if (jobs.size) requestAnimationFrame(beat);
  else on = false;
}
export function every(f) {
  jobs.add(f);
  if (!on) {
    on = true;
    last = performance.now();
    requestAnimationFrame(beat);
  }
  return () => jobs.delete(f);
}
// run something only while it can be seen
export function seen(e, f, o = {}) {
  let stop = null;
  const io = new IntersectionObserver(
    ([x]) => {
      if (x.isIntersecting && !stop) stop = every(f);
      else if (!x.isIntersecting && stop) {
        stop();
        stop = null;
      }
    },
    { rootMargin: o.margin || '80px' },
  );
  io.observe(e);
  return () => {
    io.disconnect();
    stop?.();
  };
}
export function once(e, f, t = 0.25) {
  const io = new IntersectionObserver(
    (x) => {
      if (x.some((q) => q.isIntersecting)) {
        io.disconnect();
        f();
      }
    },
    { threshold: t },
  );
  io.observe(e);
}
// a number on a spring
export class Spring {
  constructor(x = 0, k = 170, c = 16) {
    this.x = this.to = x;
    this.v = 0;
    this.k = k;
    this.c = c;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.v += ((this.to - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get still() {
    return Math.abs(this.v) < 0.01 && Math.abs(this.to - this.x) < 0.002;
  }
}

// headings that get louder as they arrive. data-swell="from,to" gives the volume of the first and last letter
export function swell(h) {
  const [a, b] = (h.dataset.swell || '100,100').split(',').map(Number),
    text = h.textContent.trim();
  h.setAttribute('aria-label', text);
  h.textContent = '';
  const all = text.replace(/\s/g, '').length;
  let i = 0;
  const L = [];
  for (const w of text.split(/\s+/)) {
    const ws = el('span', 'w');
    ws.setAttribute('aria-hidden', 'true');
    for (const c of w) {
      const s = el('span', 'l', c),
        v = lerp(a, b, all > 1 ? i / (all - 1) : 1);
      s.v = v;
      L.push(s);
      ws.append(s);
      i++;
    }
    h.append(ws, ' ');
  }
  const set = (s, v) => {
    const q = voice(v);
    s.style.fontWeight = q.wt;
    s.style.fontStretch = q.st + '%';
  };
  // it is measured at full volume first and its lines are fixed there, so nothing below it moves while it grows
  const W = [...h.children],
    lines = () => {
      h.querySelectorAll('br').forEach((e) => e.remove());
      h.style.whiteSpace = '';
      const now = L.map((s) => s.style.cssText);
      L.forEach((s) => set(s, s.v));
      const top = W.map((e) => e.offsetTop);
      L.forEach((s, j) => {
        s.style.cssText = now[j];
      });
      W.forEach((e, j) => {
        if (j && top[j] > top[j - 1] + 4) e.before(el('br'));
      });
      h.style.whiteSpace = 'nowrap';
    };
  h.lines = lines;
  if (!swell.on) {
    swell.on = true;
    const all = () => document.querySelectorAll('[data-swell]').forEach((e) => e.lines?.());
    let w = innerWidth;
    addEventListener('resize', () => {
      if (w !== (w = innerWidth)) all();
    });
    document.fonts?.ready.then(all);
  }
  L.forEach((s) => set(s, calm ? s.v : 0));
  lines();
  if (calm) return;
  once(
    h,
    () => {
      const t0 = performance.now();
      const stop = every(() => {
        const t = (performance.now() - t0) / 1000;
        let busy = false;
        L.forEach((s, j) => {
          const q = cl((t - j * 0.028) / 0.75);
          if (q < 1) busy = true;
          const e = q <= 0 ? 0 : 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2;
          set(s, cl(s.v * e, 0, 118));
        });
        if (!busy) stop();
      });
    },
    0.4,
  );
}
// a little figure from a sprite sheet
export class Sprite {
  constructor(sheet, cols, rows, size, cls = '') {
    this.e = el('i', 'spr ' + cls);
    this.cols = cols;
    this.rows = rows;
    this.size = size;
    this.e.style.cssText = `width:${size}px;height:${size}px;background:url(${sheet}) 0 0/${cols * size}px ${rows * size}px no-repeat`;
    this.e.setAttribute('aria-hidden', 'true');
  }
  show(row, f, n) {
    const i = ((Math.floor(f) % n) + n) % n;
    if (this.k === (this.k = row * 99 + i) && this.sz === this.size) return;
    this.sz = this.size;
    this.e.style.backgroundPosition = `${-i * this.size}px ${-row * this.size}px`;
  }
}

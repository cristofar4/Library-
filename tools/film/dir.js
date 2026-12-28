// the shot list: what the hand does on which beat. dir.step(b) returns what the mouse should do
(() => {
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)],
    cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    lerp = (a, b, t) => a + (b - a) * t;
  const io = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
    out = (k) => 1 - (1 - k) ** 3,
    io5 = (k) => (k < 0.5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2);
  const cur = document.createElement('div');
  cur.popover = 'manual';
  cur.id = 'fcur';
  let P = { x: -80, y: 500 },
    down = false,
    seenTop = 0,
    evs = [],
    mvs = [],
    scs = [],
    marks = [];
  const D = (window.dir = {
    $,
    $$,
    tall: false,
    P,
    marks,
    init(tall) {
      D.tall = tall;
      const st = document.createElement('style');
      st.textContent = tall
        ? `#fcur{position:fixed;inset:auto;margin:0;border:0;padding:0;background:none;overflow:visible;pointer-events:none;width:0;height:0}#fcur i{position:absolute;left:-27px;top:-27px;width:54px;height:54px;border-radius:50%;background:rgba(255,255,255,.42);border:3px solid rgba(255,255,255,.95);box-shadow:0 2px 12px rgba(0,0,0,.45);transform:scale(var(--z,1));opacity:var(--o,0)}`
        : `#fcur{position:fixed;inset:auto;margin:0;border:0;padding:0;background:none;overflow:visible;pointer-events:none;width:0;height:0}#fcur svg{position:absolute;left:-5px;top:-4px;width:44px;height:52px;overflow:visible;filter:drop-shadow(0 5px 5px rgba(0,0,0,.42));transform:scale(var(--z,1));transform-origin:5px 4px;opacity:var(--o,1)}`;
      document.head.append(st);
      cur.innerHTML = tall
        ? '<i></i>'
        : '<svg viewBox="0 0 44 52"><path d="M5 4v34.500l9-8.300 5.900 13.800 7.300-3.100-5.800-13.500h12.300z" fill="#17161b" stroke="#fff" stroke-width="3.400" stroke-linejoin="round"/></svg>';
      document.body.append(cur);
      cur.showPopover();
      const e = document.createElement('style');
      e.textContent =
        '*{user-select:none!important;-webkit-user-select:none!important}input{user-select:text!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}*{caret-color:auto}';
      document.head.append(e);
    },
    on: (b, f, keep) => evs.push({ b, f, keep }),
    mv: (a, b, to, o = {}) => mvs.push({ a, b, to, ...o }),
    sc: (a, b, to, e = io5) => scs.push({ a, b, to, e }),
    click: (b, len = 0.14) => {
      evs.push({ b, k: 'down' });
      evs.push({ b: b + len, k: 'up' });
    },
    type: (b, s, per = 0.1) => [...s].forEach((c, i) => evs.push({ b: b + i * per, key: c })),
    key: (b, k) => evs.push({ b, press: k }),
    at(to) {
      if (typeof to === 'function') to = to();
      if (Array.isArray(to))
        return typeof to[0] === 'number'
          ? { x: to[0], y: to[1] }
          : (() => {
              const r = (typeof to[0] === 'string' ? $(to[0]) : to[0]).getBoundingClientRect();
              return { x: r.left + r.width * (to[1] ?? 0.5), y: r.top + r.height * (to[2] ?? 0.5) };
            })();
      const r = (typeof to === 'string' ? $(to) : to).getBoundingClientRect();
      return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { ...P };
    },
    ready() {
      evs.sort((a, b) => a.b - b.b);
      mvs.sort((a, b) => a.a - b.a);
      scs.sort((a, b) => a.a - b.a);
    },
    step(b) {
      if (!D.began) {
        D.began = true;
        evs = evs.filter((e) => e.keep || e.b >= b - 0.001);
        const old = scs.filter((s) => s.b < b);
        for (const s of old) s.done = 1;
      }
      D.each?.(b);
      const acts = [];
      while (evs.length && evs[0].b <= b + 1e-6) {
        const e = evs.shift();
        if (e.f) e.f();
        else if (e.k) {
          down = e.k === 'down';
          acts.push([e.k]);
        } else if (e.key) acts.push(['type', e.key]);
        else acts.push(['key', e.press]);
      }
      const s = scs.filter((s) => b >= s.a).at(-1);
      if (s && !s.done) {
        s.from ??= scrollY;
        s.y1 ??= typeof s.to === 'function' ? s.to() : s.to;
        const k = cl((b - s.a) / (s.b - s.a));
        scrollTo(0, lerp(s.from, s.y1, s.e(k)));
        if (k >= 1) s.done = 1;
      }
      const m = mvs.filter((m) => b >= m.a).at(-1);
      if (m) {
        m.p0 ??= { ...P };
        const k = cl((b - m.a) / (m.b - m.a)),
          t = D.at(m.to),
          q = m.e ? m.e(k) : io(k),
          dx = t.x - m.p0.x,
          dy = t.y - m.p0.y,
          L = Math.hypot(dx, dy) || 1,
          bow = (m.bow ?? 0.08) * L * Math.sin(Math.PI * q);
        P.x = m.p0.x + dx * q - (dy / L) * bow;
        P.y = m.p0.y + dy * q + (dx / L) * bow;
        if (m.wob) {
          P.y += Math.sin(q * m.wob[0]) * m.wob[1];
        }
      }
      cur.style.left = P.x + 'px';
      cur.style.top = P.y + 'px';
      D.z = lerp(D.z ?? 1, down ? 0.78 : 1, 0.5);
      cur.style.setProperty('--z', D.z);
      if (!D.tall) cur.style.setProperty('--o', D.fade ?? 1);
      if (D.tall) {
        const lit = down || D.touch;
        D.o = lerp(D.o ?? 0, lit ? 1 : 0, lit ? 0.7 : 0.16) * (D.fade ?? 1);
        cur.style.setProperty('--o', D.o);
      }
      const top = $$('dialog[open]').length + ':' + ($$('dialog[open]').at(-1)?.id || '');
      if (top !== seenTop) {
        seenTop = top;
        try {
          cur.hidePopover();
          cur.showPopover();
        } catch {}
      }
      return { x: Math.round(P.x * 100) / 100, y: Math.round(P.y * 100) / 100, acts };
    },
  });
})();

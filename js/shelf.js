// Pick a volume: every book on one shelf, as tall as it is loud.
import { BOOKS, minutes, span } from './books.js';
import { $, $$, el, cl, lerp, seen, every, calm, touch, hash, said, speak, voice, Spring } from './util.js';
import { snd } from './sound.js';
// dark or light lettering, whichever reads better on that cloth
const light = (h) => {
  const n = parseInt(h.slice(1), 16),
    v = (c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
  return v(n >> 16) * 0.2126 + v((n >> 8) & 255) * 0.7152 + v(n & 255) * 0.0722 > 0.196;
};
export const ink = (b) => (light(b.k) ? '#17161b' : '#fffdf5');
// a strip of torn paper with a line on it
export function torn(w, h, seed = 1, k = 5) {
  let i = 0;
  const r = () => hash(seed, i++) * k,
    p = [],
    nx = Math.max(6, Math.round(w / 18)),
    ny = 4;
  for (let a = 0; a <= nx; a++) p.push(`${((w * a) / nx).toFixed(1)}px ${r().toFixed(1)}px`);
  for (let a = 1; a <= ny; a++) p.push(`${(w - r() * 1.5).toFixed(1)}px ${((h * a) / ny).toFixed(1)}px`);
  for (let a = nx; a >= 0; a--) p.push(`${((w * a) / nx).toFixed(1)}px ${(h - r()).toFixed(1)}px`);
  for (let a = ny - 1; a > 0; a--) p.push(`${(r() * 1.5).toFixed(1)}px ${((h * a) / ny).toFixed(1)}px`);
  return `polygon(${p.join(',')})`;
}
export const line = (b) => (b.s >= 40 ? b.L : b.Q);
export const wave = (b) => {
  const w = el('div', 'wave');
  w.setAttribute('aria-hidden', 'true');
  for (const c of b.w) {
    const i = el('i');
    i.style.setProperty('--h', c / 9);
    w.append(i);
  }
  return w;
};
const INK = [
  ['#fbf6ea', '#17161b'],
  ['#17161b', '#ffc21c'],
  ['#e2261f', '#fff6e0'],
  ['#2450d6', '#fff6e0'],
];
export function shelf({ open }) {
  const box = $('#spines'),
    rack = $('.rack'),
    player = $('#player'),
    none = $('#none'),
    st = { q: '', max: 1e9, by: 'loud' },
    sm = matchMedia('(max-width:760px)');
  const items = BOOKS.map((b, i) => {
    const e = el('button', `sp1 v${[0, 1, 0, 2, 1][i % 5]}`);
    e.type = 'button';
    e.style.cssText = `--s:${b.s / 100};--k:${b.k};--i:${ink(b)};--b:${light(b.k) ? 'rgba(23,22,27,.55)' : 'rgba(255,220,140,.75)'};--li:${light(b.k) ? '#17161b' : '#fbf6ea'};--lk:${light(b.k) ? '#fbf6ea' : '#17161b'}`;
    const n = el('span', 'n'),
      t = el('span', 't', b.t);
    n.dataset.n = b.s;
    n.setAttribute('aria-hidden', 'true');
    speak(t, b.s);
    e.append(n, t);
    e.setAttribute('aria-label', `${b.t}, ${b.a}. Loudness ${b.s} out of 100. ${span(minutes(b))}.`);
    return { b, e, t, i, up: new Spring(0, 260, 17), lean: new Spring(0, 200, 14), x: new Spring(0, 220, 18), on: true };
  });
  let cur = null,
    strip = null,
    order = [],
    fresh = 0;
  // titles set as large as their spine allows
  const cv = document.createElement('canvas').getContext('2d');
  function type() {
    const list = order.filter((o) => o.on);
    if (!list.length) return;
    const phone = sm.matches,
      sizes = list.map((o) => {
        const r = o.e.getBoundingClientRect();
        return phone
          ? [r.width - 44 - 26, 47]
          : [o.e.offsetHeight - 26 - 34 - 44 - (o.e.classList.contains('v1') ? 6 : 0), o.e.offsetWidth];
      });
    list.forEach((o, i) => {
      const [len, wide] = sizes[i],
        v = voice(o.b.s);
      cv.font = `${v.wt} 100px Archivo`;
      cv.fontStretch = 'normal';
      const w = cv.measureText(o.b.t).width * lerp(0.8, 1.16, o.b.s / 100);
      o.t.style.fontSize = cl(Math.min((len / w) * 100, wide * (phone ? 0.52 : 0.66)), 9, phone ? 24 : 40).toFixed(1) + 'px';
    });
  }
  const tops = () => new Map(items.map((o) => [o, o.e.isConnected && o.on ? o.e.getBoundingClientRect() : null]));
  function sort(animate = true) {
    const was = animate && !calm ? tops() : null,
      q = st.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    items.forEach((o) => {
      const s = `${o.b.t} ${o.b.a} ${o.b.mood} ${o.b.y} ${o.b.find}`.toLowerCase();
      o.on = q.every((w) => s.includes(w)) && minutes(o.b) <= st.max;
      o.e.hidden = !o.on;
    });
    order = [...items].sort((a, b) =>
      st.by === 'loud'
        ? a.b.s - b.b.s
        : st.by === 'az'
          ? a.b.t.replace(/^The /, '').localeCompare(b.b.t.replace(/^The /, ''))
          : a.b.words - b.b.words,
    );
    order.forEach((o) => box.append(o.e));
    say(null);
    type();
    const n = order.filter((o) => o.on).length;
    none.className = n ? 'none vh' : 'none';
    none.textContent =
      n === items.length
        ? ''
        : n
          ? `${n} ${n > 1 ? 'books' : 'book'}`
          : `Nothing here matches${st.q ? ` “${st.q.trim()}”` : ''}. Try “whale”, “Carroll” or “dark”, or give yourself more time.`;
    box.style.justifyContent = n < 14 ? 'center' : '';
    const vis = order.filter((o) => o.on);
    vis.forEach((o, i) => (o.e.tabIndex = i ? -1 : 0));
    if (was)
      vis.forEach((o, i) => {
        const a = was.get(o),
          b = o.e.getBoundingClientRect();
        if (a) {
          const dx = a.left - b.left,
            dy = a.bottom - b.bottom;
          if (Math.abs(dx) + Math.abs(dy) > 1)
            o.e.animate(
              [
                { transform: `translate(${dx}px,${dy}px)` },
                { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 34}px) rotate(${cl(-dx * 0.02, -9, 9)}deg)`, offset: 0.4 },
                { transform: 'none' },
              ],
              { duration: 620, delay: i * 7, easing: 'cubic-bezier(.3,.9,.3,1)', fill: 'backwards' },
            );
        } else
          o.e.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], {
            duration: 520,
            delay: i * 12,
            easing: 'cubic-bezier(.3,1.4,.5,1)',
            fill: 'backwards',
          });
      });
  }
  // measure lines again once their typeface is here
  if (!document.fonts.check('380 20px Literata'))
    document.fonts
      .load('380 20px Literata')
      .then(() => {
        const o = cur;
        if (o) {
          cur = null;
          say(o);
        }
      })
      .catch(() => {});
  // whoever you touch speaks
  function say(o) {
    if (o === cur) return;
    cur = o;
    if (strip) {
      const s = strip;
      strip = null;
      calm
        ? s.remove()
        : s
            .animate([{ transform: s.style.transform }, { transform: s.style.transform + ' scaleX(0)' }], {
              duration: 130,
              easing: 'ease-in',
              fill: 'forwards',
            })
            .finished.then(
              () => s.remove(),
              () => s.remove(),
            );
    }
    if (!o) return;
    const b = o.b,
      W = innerWidth,
      s = el('div', 'strip'),
      i = el('span', '', said(line(b))),
      [bg, fg] = INK[o.i % 4],
      q = b.s >= 40;
    s.style.cssText = `--bg:${bg};--fg:${fg}`;
    speak(i, q ? Math.max(b.s, 55) : b.s);
    if (!q) {
      i.style.fontFamily = 'Literata';
      i.style.fontWeight = 380;
    }
    s.append(i);
    s.setAttribute('aria-hidden', 'true');
    rack.append(s);
    const pad = sm.matches ? 14 : 40,
      big = sm.matches ? lerp(19, 34, b.s / 100) : lerp(24, 74, b.s / 100);
    i.style.fontSize = big + 'px';
    let w = i.offsetWidth;
    const max = W - pad * 2;
    if (w > max) {
      i.style.fontSize = (big * max) / w + 'px';
      w = i.offsetWidth;
    }
    const h = i.offsetHeight;
    i.style.clipPath = torn(w, h, o.i + 1);
    const r = o.e.getBoundingClientRect(),
      R = rack.getBoundingClientRect(),
      cx = r.left + r.width / 2 - R.left,
      left = cl(cx - w * 0.5, pad, W - pad - w),
      bot = sm.matches ? R.bottom - r.top + 3 : R.bottom - r.top + 30,
      rot = (hash(o.i, 5) - 0.5) * 5,
      ox = cl(cx - left, 10, w - 10);
    s.style.transformOrigin = `${ox}px 100%`;
    s.style.transform = `translate(${left}px,${-bot}px) rotate(${rot}deg)`;
    strip = s;
    if (!calm)
      s.animate(
        [
          { transform: `translate(${left}px,${-bot + 26}px) rotate(${rot * 3}deg) scale(.1,.4)` },
          { transform: `translate(${left}px,${-bot - 8}px) rotate(${rot * 1.4}deg) scale(1.05,1.06)`, offset: 0.6 },
          { transform: s.style.transform },
        ],
        { duration: 300, easing: 'cubic-bezier(.3,1,.4,1)' },
      );
    snd.pop(b.s, (cx / W) * 2 - 1);
    show(b);
  }
  function show(b) {
    if (fresh === b.id) return;
    fresh = b.id;
    player.style.setProperty('--k', b.k);
    player.innerHTML = `<button class="pic" aria-label="Open ${b.t}"><img src="assets/plates/${b.id}.webp" alt=""></button><div><h3></h3><p></p></div><div class="wv0"></div><div class="go"><button class="btn r" data-o>Open the book</button></div>`;
    speak($('h3', player), Math.max(18, b.s)).textContent = b.t;
    $('p', player).textContent = `${b.a}. ${span(minutes(b))
      .replace('hr', 'hours')
      .replace(/^1 hours/, '1 hour')} to read, ${b.ex.toLocaleString('en')} exclamation marks.`;
    const w = wave(b);
    $('.wv0', player).append(w);
    if (!calm)
      [...w.children].forEach((i, j) =>
        i.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], {
          duration: 380,
          delay: j * 3,
          easing: 'cubic-bezier(.3,1.5,.5,1)',
          fill: 'backwards',
        }),
      );
    for (const e of $$('.pic,[data-o]', player)) e.onclick = () => open(b, e);
  }
  items.forEach((o) => {
    o.e.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') say(o);
    });
    o.e.addEventListener('focus', () => {
      if (o.e.matches(':focus-visible')) say(o);
    });
    o.e.addEventListener('click', () => {
      say(o);
      open(o.b, o.e);
    });
  });
  rack.addEventListener('pointerleave', () => say(null));
  box.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const v = order.filter((o) => o.on),
      i = v.findIndex((o) => o.e === document.activeElement);
    if (i < 0) return;
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? v.length - 1 : d ? cl(i + d, 0, v.length - 1) : null;
    if (j == null) return;
    e.preventDefault();
    v[i].e.tabIndex = -1;
    v[j].e.tabIndex = 0;
    v[j].e.focus();
  });
  const chips = (id, list, val, fn) => {
    const f = $(id);
    list.forEach(([v, t]) => {
      const l = el('label'),
        i = el('input');
      i.type = 'radio';
      i.name = f.id;
      i.value = v;
      i.checked = v === val;
      l.append(i, el('span', '', t));
      f.append(l);
    });
    f.addEventListener('change', (e) => fn(e.target.value));
  };
  chips(
    '#time',
    [
      ['60', '1 hour'],
      ['180', '3 hours'],
      ['360', '6 hours'],
      ['1e9', 'All the time'],
    ],
    '1e9',
    (v) => {
      st.max = +v;
      sort();
      near();
    },
  );
  chips(
    '#order',
    [
      ['loud', 'Quiet to loud'],
      ['az', 'A to Z'],
      ['short', 'Shortest first'],
    ],
    'loud',
    (v) => {
      st.by = v;
      sort();
      near();
    },
  );
  // bring the shelf up under the search box, so you can watch it react
  const near = () => {
    const y = $('.find .pill').getBoundingClientRect().top,
      over = rack.getBoundingClientRect().bottom - (visualViewport?.height || innerHeight);
    if (over > 0 && y > 140) scrollBy({ top: y - 112, behavior: calm ? 'auto' : 'smooth' });
  };
  $('#q').addEventListener('input', (e) => {
    st.q = e.target.value;
    sort();
    near();
  });
  sort(false);
  show(BOOKS.find((b) => b.id === 'pinocchio'));
  document.fonts.ready.then(type);
  let rw = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== rw) {
      rw = innerWidth;
      type();
      say(null);
    }
  });
  if (calm) return { say, sort };
  // the shelf is an equaliser: the louder the book, the less it can sit still
  let beat = 0;
  seen(rack, (t, dt) => {
    const v = order.filter((o) => o.on),
      ci = cur ? v.indexOf(cur) : -1,
      phone = sm.matches;
    if (phone) {
      const mid = innerHeight * 0.52;
      let best = null,
        bd = 60;
      for (const o of v) {
        const r = o.e.getBoundingClientRect(),
          d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best !== cur) say(best);
    }
    v.forEach((o, i) => {
      const s = o.b.s / 100,
        d = i - ci,
        a = Math.max(0, Math.sin(t * (5.2 + s * 3) + o.i * 1.9)) ** 3 * Math.max(0, Math.sin(t * 1.3 + o.i * 0.8 + 1)) * s * s;
      if (phone) {
        o.x.to = ci < 0 ? 0 : !d ? 0 : 0;
        const x = Math.sin(t * 9 + o.i) * s * s * 1.6;
        o.e.style.transform = `translateX(${(x + (d === 0 ? Math.sin(t * 40) * s * 3 : 0)).toFixed(2)}px)`;
        return;
      }
      o.up.to = -(d === 0 ? 24 : 0) - a * (snd.on ? 24 : 15);
      o.lean.to = ci < 0 || !d || Math.abs(d) > 3 ? 0 : (Math.sign(d) * 3.4) / Math.abs(d);
      o.x.to = ci < 0 || !d || Math.abs(d) > 4 ? 0 : (Math.sign(d) * 7) / Math.abs(d);
      o.up.step(dt);
      o.lean.step(dt);
      o.x.step(dt);
      const j = d === 0 ? Math.sin(t * 46) * s * 1.6 : 0;
      o.e.style.transform = `translate(${(o.x.x + j).toFixed(2)}px,${o.up.x.toFixed(2)}px) rotate(${o.lean.x.toFixed(2)}deg)`;
    });
  });
  return { say, sort };
}

// A month on the wall. Books are pinned to the day you'll finish them; drag the pin and the reading changes to match.
import { BOOKS, minutes } from './books.js';
import { $, $$, el, cl, lerp, calm, hash, seen, once, every, Spring, Sprite, swell, touch } from './util.js';
import { S, save, watch, by, day, ymd, plus, today, gap, need, due, loans, example, nice } from './state.js';
import { face } from './inbox.js';
import { snd } from './sound.js';
const NS = 'http://www.w3.org/2000/svg',
  INKS = ['#e2261f', '#2450d6', '#0f9467', '#ff8a1c', '#7d3fc9', '#d63a7a'];
const mk = (t, a) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    return e;
  },
  mins = (n) =>
    n < 60
      ? `${n} ${n === 1 ? 'minute' : 'minutes'}`
      : n % 60
        ? `${Math.floor(n / 60)} hr ${n % 60} min`
        : `${n / 60} ${n === 60 ? 'hour' : 'hours'}`;
export function dates({ read, open, go }) {
  const sec = $('#dates');
  sec.innerHTML = `<div class="wrap dh"><h2 id="h3" data-swell="10,104"></h2><p class="lede"></p></div><div class="wrap dgrid"><div class="cal"><div class="rings" aria-hidden="true"></div><div class="leaf0"></div></div><div class="today"><h3></h3><ul></ul></div></div>`;
  const cal = $('.cal', sec),
    leaf = $('.leaf0', sec),
    T = today();
  let view = new Date(T.getFullYear(), T.getMonth(), 1),
    pins = [],
    drag = null,
    pg = null,
    cells = [],
    marks = [],
    first = true,
    title = '';
  $('.rings', sec).append(...Array.from({ length: 11 }, () => el('i')));
  // six weeks at most, Monday first
  function draw(dir) {
    const y = view.getFullYear(),
      m = view.getMonth(),
      lead = (new Date(y, m, 1).getDay() + 6) % 7,
      n = new Date(y, m + 1, 0).getDate(),
      rows = Math.min(6, Math.ceil((lead + n) / 7) + (gap(new Date(y, m, n), T) > -7 && gap(new Date(y, m, n), T) <= 0 ? 1 : 0)),
      page = el('div', 'page');
    page.innerHTML = `<header><h3></h3><div><button class="nav0" aria-label="Month before"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><button class="nav0" aria-label="Month after"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button></div></header><div class="wk" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}</div><div class="days"></div><svg class="ink" aria-hidden="true"></svg><div class="pins"></div>`;
    const h = $('h3', page);
    h.append(view.toLocaleDateString('en', { month: 'long' }), el('span', '', ` ${y}`));
    const [a, b] = $$('.nav0', page);
    a.onclick = () => turn(-1);
    b.onclick = () => turn(1);
    const days = $('.days', page);
    days.style.gridTemplateRows = `repeat(${rows},1fr)`;
    cells = [];
    for (let i = 0; i < rows * 7; i++) {
      const d = new Date(y, m, i - lead + 1),
        c = el('div', 'd', d.getDate());
      if (d.getMonth() !== m) c.classList.add('off');
      if (gap(d, T) === 0) c.classList.add('now');
      if (d < T) c.classList.add('gone');
      c.d = d;
      days.append(c);
      cells.push(c);
    }
    const old = pg;
    pg = page;
    if (old && dir && !calm) {
      leaf.append(page);
      if (dir > 0) {
        leaf.append(old);
        rip(old);
      } else
        page
          .animate([{ transform: 'translateY(-112%) rotate(-7deg)' }, { transform: 'none' }], {
            duration: 420,
            easing: 'cubic-bezier(.2,1.1,.4,1)',
          })
          .finished.then(() => old.remove());
      snd.page();
    } else {
      old?.remove();
      leaf.append(page);
    }
    pinup();
  }
  // the old month comes off in your hand
  function rip(p) {
    p.inert = true;
    p.classList.add('off0');
    let y = 0,
      v = -260,
      r = 0,
      w = (Math.random() - 0.5) * 60 + 40,
      x = 0,
      t = 0;
    const off = every((_, dt) => {
      t += dt;
      if (t < 0.14) r += dt * 60;
      else {
        v += 3600 * dt;
        y += v * dt;
        x += w * 2 * dt;
        r += w * dt;
      }
      p.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) perspective(1200px) rotateX(${Math.min(50, t * 80)}deg)`;
      if (y > 1500) {
        off();
        p.remove();
      }
    });
  }
  function turn(d) {
    view = new Date(view.getFullYear(), view.getMonth() + d, 1);
    draw(d);
    say();
  }
  const rect = (e) => {
      const a = e.getBoundingClientRect(),
        b = leaf.getBoundingClientRect();
      return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    },
    at = (d) => cells.find((c) => gap(c.d, d) === 0);
  function pinup() {
    const box = $('.pins', pg),
      was = new Map(pins.map((p) => [p.l.id, p]));
    box.replaceChildren();
    pins = [];
    const day0 = new Map();
    loans().forEach((l, i) => {
      const b = by(l.id),
        end = due(l),
        c = at(end);
      if (!c) return;
      const k = day0.get(+end) || 0;
      day0.set(+end, k + 1);
      const e = el('button', 'pin');
      e.type = 'button';
      const ph = el('span', 'ph');
      ph.append(face(b, 220));
      e.append(ph, el('span', 'cap', b.t), el('i', 'tack'));
      e.style.setProperty('--c', INKS[i % 6]);
      const o = was.get(l.id),
        p = {
          l,
          b,
          e,
          end,
          i,
          th: o?.th || (hash(i, 3) - 0.5) * 14,
          w: 0,
          rest: (hash(i, 3) - 0.5) * 13,
          k,
          x: new Spring(0, 240, 20),
          y: new Spring(0, 240, 20),
          s: new Spring(calm || !first ? 1 : 0, 170, 11),
        };
      label(p);
      pins.push(p);
      box.append(e);
      wire(p);
    });
    lay();
  }
  const label = (p) =>
    p.e.setAttribute(
      'aria-label',
      `${p.b.t}. Finish ${nice(p.end)}, ${mins(p.l.pace)} a day. Use the left and right arrow keys to move the day.`,
    );
  function lay() {
    const g = $('.days', pg);
    if (!g.offsetWidth) return;
    const c0 = rect(cells[0]);
    pins.forEach((p) => {
      const c = rect(at(p.end) || cells[0]),
        z = (p.z = cl(c.w * 0.94, 46, 108));
      p.e.style.setProperty('--z', z + 'px');
      p.home = [c.x + c.w * 0.52 + p.k * z * 0.34, c.y + Math.max(36, c.h * 0.42) + p.k * z * 0.1];
      if (!p.set) {
        p.x.x = p.home[0];
        p.y.x = p.home[1];
        p.set = 1;
      }
      p.x.to = p.home[0];
      p.y.to = p.home[1];
    });
    ink();
    hint();
    if (calm) pose(0, 0);
  }
  // a pencilled note, until you've moved one
  function hint() {
    $('.note', pg)?.remove();
    const p = pins[0];
    if (!p || S.dragged) return;
    const n = el('div', 'note', 'drag me');
    n.insertAdjacentHTML(
      'beforeend',
      '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M2 6c16-6 32 6 32 32M34 38l-9-8M34 38l5-11"/></svg>',
    );
    n.setAttribute('aria-hidden', 'true');
    $('.pins', pg).append(n);
    n.style.transform = `translate(${p.home[0] - 118}px,${p.home[1] - 52}px) rotate(-5deg)`;
  }
  // a felt-tip line runs from the day you start to the day you finish
  function ink() {
    const g = $('.ink', pg),
      G = $('.days', pg);
    g.replaceChildren();
    g.setAttribute('width', leaf.clientWidth);
    g.setAttribute('height', leaf.clientHeight);
    marks = [];
    loans().forEach((l, i) => {
      const a = day(l.start),
        b = drag?.l === l ? drag.end : due(l);
      let seg = null;
      const segs = [];
      for (const c of cells) {
        if (c.d >= a && c.d <= b) {
          const r = rect(c),
            row = Math.round(r.y);
          if (seg && seg.row === row) seg.b = r;
          else segs.push((seg = { row, a: r, b: r, s: gap(c.d, a) === 0 }));
          seg.e = gap(c.d, b) === 0;
        }
      }
      segs.forEach((q, j) => {
        const y = q.a.y + q.a.h - 9 - (i % 4) * 7,
          x0 = q.a.x + (q.s ? q.a.w * 0.22 : -2),
          x1 = q.b.x + (q.e ? q.b.w * 0.62 : q.b.w + 2),
          n = Math.max(2, Math.round((x1 - x0) / 26));
        let d = '';
        for (let k = 0; k <= n; k++)
          d += `${k ? 'L' : 'M'}${lerp(x0, x1, k / n).toFixed(1)} ${(y + (hash(k, i * 9 + j) - 0.5) * 2.6).toFixed(1)}`;
        const p = mk('path', { d, stroke: INKS[i % 6] });
        g.append(p);
        marks.push(p);
        if (first && !calm) {
          const L = p.getTotalLength();
          p.style.strokeDasharray = L;
          p.style.strokeDashoffset = L;
          p.dataset.l = L;
        }
      });
    });
  }
  function wire(p) {
    const e = p.e;
    let sx, sy, moved;
    e.addEventListener('pointerdown', (v) => {
      if (v.button) return;
      sx = v.clientX;
      sy = v.clientY;
      moved = false;
      const a = leaf.getBoundingClientRect();
      p.off = [v.clientX - a.left - p.x.x, v.clientY - a.top - p.y.x];
      e.setPointerCapture(v.pointerId);
      const mv = (v) => {
          if (!moved && Math.hypot(v.clientX - sx, v.clientY - sy) < 5) return;
          if (!moved) {
            moved = true;
            drag = p;
            e.classList.add('up');
            cal.classList.add('dragging');
            $('.note', pg)?.remove();
            S.dragged = 1;
            nap.to = 1;
            snd.tick();
          }
          const a = leaf.getBoundingClientRect();
          p.x.to = v.clientX - a.left - p.off[0];
          p.y.to = v.clientY - a.top - p.off[1];
          over(p);
          if (calm) {
            p.x.x = p.x.to;
            p.y.x = p.y.to;
            pose(0, 0);
          }
        },
        up = () => {
          e.removeEventListener('pointermove', mv);
          e.removeEventListener('pointerup', up);
          e.removeEventListener('pointercancel', up);
          e.classList.remove('up');
          cal.classList.remove('dragging');
          if (!moved) return;
          p.just = true;
          setTimeout(() => (p.just = false), 60);
          drag = null;
          nap.to = 2;
          nap.t = 1.7;
          commit(p);
          snd.thud(0.25);
        };
      e.addEventListener('pointermove', mv);
      e.addEventListener('pointerup', up);
      e.addEventListener('pointercancel', up);
    });
    e.addEventListener('click', () => {
      if (!p.just) open(p.b, e);
    });
    e.addEventListener('keydown', (v) => {
      const d = { ArrowRight: 1, ArrowDown: 7, ArrowLeft: -1, ArrowUp: -7 }[v.key];
      if (!d) return;
      v.preventDefault();
      const st = day(p.l.start),
        n = plus(p.end, d);
      if (n < later(st, T)) return;
      p.end = n;
      commit(p);
      if (n.getMonth() !== view.getMonth()) {
        view = new Date(n.getFullYear(), n.getMonth(), 1);
        draw(d);
      }
      const q = pins.find((q) => q.l.id === p.l.id);
      q?.e.focus({ preventScroll: true });
      snd.tick();
    });
  }
  const later = (a, b) => (a > b ? a : b);
  function over(p) {
    const x = p.x.to,
      y = p.y.to;
    let best = null,
      bd = 1e9;
    for (const c of cells) {
      if (c.d < later(day(p.l.start), T)) continue;
      const r = rect(c),
        d = Math.hypot(r.x + r.w * 0.52 - x, r.y + r.h * 0.42 - y);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    cells.forEach((c) => c.classList.toggle('aim', c === best));
    if (best && +best.d !== +p.end) {
      p.end = best.d;
      snd.tick();
    }
    ink();
    const n = paceFor(p);
    let t = $('.tell', p.e);
    if (!t) {
      t = el('span', 'tell');
      p.e.append(t);
    }
    t.textContent = `${mins(n)} a day`;
    const half = t.offsetWidth / 2 + 10,
      mid = leaf.getBoundingClientRect().left + x;
    t.style.left = `calc(50% + ${(cl(mid, half, innerWidth - half) - mid).toFixed(1)}px)`;
  }
  const paceFor = (p) => Math.max(1, Math.ceil(minutes(p.b) / (gap(day(p.l.start), p.end) + 1)));
  // the pages have to add up: a later day means fewer minutes
  function commit(p) {
    cells.forEach((c) => c.classList.remove('aim'));
    $('.tell', p.e)?.remove();
    if (example()) S.loans = loans().map((l) => ({ ...l }));
    const l = S.loans.find((l) => l.id === p.l.id);
    if (l) {
      l.pace = paceFor(p);
      while (l.pace > 1 && gap(due(l), p.end) > 0) l.pace--;
      while (gap(p.end, due(l)) > 0) l.pace++;
    }
    save();
  }
  function pose(t, dt) {
    for (const p of pins) {
      const vx = p.x.v;
      p.x.step(dt);
      p.y.step(dt);
      const s = p.s.step(dt),
        ax = dt ? (p.x.v - vx) / dt : 0;
      p.w += (-(p.th - p.rest) * 46 - p.w * 3.1 - cl(ax, -9000, 9000) * 0.012) * dt;
      p.th = cl(p.th + p.w * dt, -70, 70);
      p.e.style.transform = `translate(${p.x.x.toFixed(1)}px,${p.y.x.toFixed(1)}px) translate(-50%,-8px) rotate(${p.th.toFixed(2)}deg) scale(${s.toFixed(3)})`;
    }
  }
  // the one on the calendar desk is asleep, unless you move something
  const nap = new Sprite('assets/tobi/crew.webp', 8, 8, 230, 'nap');
  nap.to = 0;
  nap.t = 0;
  sec.append(nap.e);
  nap.show(5, 0, 8);
  const snooze = (t, dt) => {
    if (nap.to === 2 && (nap.t -= dt) < 0) nap.to = 0;
    nap.to === 0 ? nap.show(5, t * 4.5, 8) : nap.to === 1 ? nap.show(4, 0, 8) : nap.show(6, t * 9, 8);
  };
  // ---- what to do today
  function say() {
    const L = loans()
        .map((l) => ({ l, b: by(l.id), d: due(l) }))
        .sort((a, b) => a.d - b.d),
      next = L.find((q) => q.d >= T) || L[0],
      h = $('h2', sec),
      ex = example();
    const g = next ? gap(T, next.d) : 0,
      w = !next
        ? 'Nothing to finish.'
        : g < 0
          ? 'You’re late. Take your time.'
          : g === 0
            ? 'Finish by tonight.'
            : g === 1
              ? 'Finish by tomorrow.'
              : g < 7
                ? `Finish by ${next.d.toLocaleDateString('en', { weekday: 'long' })}.`
                : `Finish by ${next.d.toLocaleDateString('en', { month: 'long' })} ${next.d.getDate()}.`;
    if (w !== title) {
      title = w;
      h.removeAttribute('aria-label');
      h.textContent = w;
      delete h.dataset.on;
      swell(h);
    }
    $('.lede', sec).textContent = !next
      ? 'Put a book in your bag and it gets pinned to the day you’ll finish it.'
      : ex
        ? 'These three are examples until you put a book in your bag. Drag a photo to another day and the reading each day changes to fit.'
        : 'Drag a photo to another day and the reading each day changes to fit.';
    const now = L.filter((q) => day(q.l.start) <= T),
      ul = $('.today ul', sec),
      tot = now.reduce((a, q) => a + q.l.pace, 0);
    $('.today h3', sec).textContent = now.length ? `Today, ${mins(tot)}` : 'Nothing today';
    ul.replaceChildren(
      ...now.map((q) => {
        const li = el('li'),
          d = el('div'),
          at = S.places[q.b.id]?.d || 0,
          b1 = el('button', 'btn r', at > 0.002 ? 'Carry on' : 'Start');
        d.append(
          el('b', '', q.b.t),
          el('span', '', `${mins(q.l.pace)}${at > 0.002 ? `, you’re ${Math.round(at * 100)}% through` : ''}`),
        );
        b1.setAttribute('aria-label', `${b1.textContent} ${q.b.t}`);
        b1.onclick = () => read(q.b, b1);
        const f = face(q.b, 64);
        li.append(f, d, b1);
        return li;
      }),
    );
    if (!now.length) {
      const li = el('li', 'none0'),
        b1 = el('button', 'btn r', 'Find a book');
      b1.onclick = () => go('#shelf');
      li.append(b1);
      ul.append(li);
    }
  }
  let key = null;
  watch(() => {
    const k = JSON.stringify(loans());
    if (k !== key) {
      key = k;
      if (pg) pinup();
    }
    say();
  });
  const L0 = loans();
  if (L0.length) {
    const d = due(
      L0.slice()
        .sort((a, b) => due(a) - due(b))
        .find((l) => due(l) >= T) || L0[0],
    );
    if (
      L0.filter((l) => {
        const e = due(l);
        return e.getMonth() === T.getMonth();
      }).length === 0
    )
      view = new Date(d.getFullYear(), d.getMonth(), 1);
  }
  draw(0);
  new ResizeObserver(() => {
    pins.forEach((p) => (p.set = 0));
    lay();
  }).observe(leaf);
  if (calm) {
    first = false;
    ink();
    return { say };
  }
  once(
    cal,
    () => {
      cal.animate(
        [{ transform: 'translateY(-60px) rotate(-3deg)' }, { transform: 'rotate(1.4deg)', offset: 0.55 }, { transform: 'none' }],
        { duration: 700, easing: 'cubic-bezier(.3,1,.4,1)' },
      );
      marks.forEach((p, i) =>
        p.animate([{ strokeDashoffset: p.dataset.l }, { strokeDashoffset: 0 }], {
          duration: 700,
          delay: 350 + i * 160,
          easing: 'ease-in-out',
          fill: 'forwards',
        }),
      );
      pins.forEach((p, i) =>
        setTimeout(
          () => {
            p.s.to = 1;
            p.w = 160;
            snd.thud(0.2);
          },
          900 + i * 260,
        ),
      );
      setTimeout(() => {
        first = false;
      }, 2400);
    },
    0.35,
  );
  seen(cal, (t, dt) => {
    pose(t, dt);
    snooze(t, dt);
  });
  return { say };
}

// The navbar is a tightrope. Tobi walks it as you scroll, the links hang off it, and you can play it like a string.
import { $, $$, cl, lerp, every, calm, Sprite, el } from './util.js';
import { snd } from './sound.js';
const N = 72,
  C2 = 42000,
  H = 1 / 240;
export function tightrope({ go }) {
  const box = $('#rope'),
    svg = $('.line', box),
    PA = $('.pa', svg),
    PB = $('.pb', svg),
    mark = $('.mark', box),
    ends = $('.ends', box);
  const tags = $$('nav a', box).map((a, i) => ({ a, i, th: i % 2 ? 0.5 : -0.5, w: 0, sec: $(a.getAttribute('href')) }));
  const y = new Float32Array(N),
    v = new Float32Array(N),
    me = new Sprite('assets/tobi/walker.webp', 10, 5, 88, 'me');
  box.append(me.e);
  let x0 = 0,
    x1 = 1,
    Y = 62,
    W = 0,
    anchors = [],
    pos = 0,
    target = 0,
    dir = 1,
    dist = 0,
    idle = 0,
    spin = 0,
    lastS = scrollY,
    vs = 0,
    hid = false,
    acc = 0,
    amp = 0,
    bar = 0,
    low = 0;
  const node = (x) => cl((x - x0) / (x1 - x0)) * (N - 1),
    yAt = (x) => {
      const f = node(x),
        i = Math.min(N - 2, f | 0);
      return Y + lerp(y[i], y[i + 1], f - i);
    };
  function lay() {
    W = innerWidth;
    const small = W < 900;
    me.size = small ? 58 : 84;
    me.e.style.width = me.e.style.height = me.size + 'px';
    me.e.style.backgroundSize = `${me.size * 10}px ${me.size * 5}px`;
    Y = small ? 60 : 70;
    box.style.setProperty('--y', Y + 'px');
    x0 = mark.getBoundingClientRect().right + 10;
    x1 = ends.getBoundingClientRect().left - 10;
    svg.setAttribute('width', W);
    bar = ends.offsetTop + ends.offsetHeight;
    low = Math.max(bar, ...tags.map((t) => (t.a.offsetHeight ? Y + t.a.offsetHeight + 8 : 0)));
    const n = tags.length;
    tags.forEach((t, i) => {
      t.x = lerp(x0, x1, (i + (small ? 1 : 0.95)) / (n + (small ? 0.6 : 0.45)));
    });
    // scroll positions and the bit of rope that goes with each
    const end = document.documentElement.scrollHeight - innerHeight;
    anchors = [
      [0, x0 + me.size * 0.3],
      ...tags.map((t) => [Math.min(end, t.sec.offsetTop), t.x]),
      [end + 1, x1 - me.size * 0.28],
    ];
    for (let i = 1; i < anchors.length; i++) if (anchors[i][0] <= anchors[i - 1][0]) anchors[i][0] = anchors[i - 1][0] + 1;
  }
  const where = (s) => {
    let i = 0;
    while (i < anchors.length - 2 && s >= anchors[i + 1][0]) i++;
    const [a, b] = [anchors[i], anchors[i + 1]];
    return lerp(a[1], b[1], cl((s - a[0]) / (b[0] - a[0])));
  };
  // how far down the page the rope and whatever hangs off it reaches just now
  const roof = () => (document.documentElement.classList.contains('play') ? -Infinity : hid ? bar : low);
  const hit = (x, f) => {
    const c = node(x);
    for (let i = 1; i < N - 1; i++) {
      const d = (i - c) / 1.8;
      v[i] += f * Math.exp(-d * d);
    }
  };
  // strum it
  let py = null,
    lastNote = 0;
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' || document.documentElement.classList.contains('lock')) {
        py = null;
        return;
      }
      if (e.clientX > x0 + 6 && e.clientX < x1 - 6 && e.clientY < 140) {
        const r = yAt(e.clientX);
        if (py != null && (py - r) * (e.clientY - r) < 0) {
          const f = cl(Math.abs(e.clientY - py) * 55, 300, 1500) * Math.sign(e.clientY - py);
          hit(e.clientX, f);
          const n = performance.now();
          if (n - lastNote > 60) {
            lastNote = n;
            snd.pluck(Math.round(cl((e.clientX - x0) / (x1 - x0)) * 11), (e.clientX / W) * 2 - 1, cl(Math.abs(f) / 1500));
          }
        }
        py = e.clientY;
      } else py = null;
      if (e.clientY < 120) show(true);
    },
    { passive: true },
  );
  function show(q) {
    if (hid === !q) return;
    hid = !q;
    box.classList.toggle('up', hid);
    tags.forEach((t) => (t.w += (Math.random() - 0.5) * 5));
  }
  tags.forEach((t) => {
    t.a.addEventListener('click', (e) => {
      e.preventDefault();
      go(t.a.getAttribute('href'));
    });
    t.a.addEventListener('pointerenter', () => {
      t.w += 6;
      hit(t.x, 420);
      snd.tick();
    });
  });
  mark.addEventListener('click', (e) => {
    e.preventDefault();
    go('#story');
  });
  new ResizeObserver(lay).observe(document.body);
  addEventListener('resize', lay);
  lay();
  pos = where(scrollY);
  document.fonts.ready.then(lay);
  function step(t, dt) {
    const s = scrollY,
      ds = s - lastS;
    lastS = s;
    vs = lerp(vs, ds / dt, 0.25);
    acc = Math.sign(ds) === Math.sign(acc) ? acc + ds : ds;
    if (acc > 70 && s > 200) show(false);
    if (acc < -30 || s < 120) show(true);
    target = where(s);
    const d = target - pos,
      mv = Math.abs(d) < 0.6 ? 0 : cl(d * 5, -760, 760) * dt,
      sp = Math.abs(mv / dt);
    pos += mv;
    if (sp > 4) {
      dir = Math.sign(mv);
      idle = 0;
      dist += Math.abs(mv);
    } else idle += dt;
    // rope: a real wave equation, with his weight and the tags on it
    const me0 = node(pos),
      heavy = cl((x1 - x0) / 800, 0.3, 1);
    for (let k = Math.max(1, Math.round(dt / H)); k > 0; k--) {
      for (let i = 1; i < N - 1; i++) {
        const q = (i - me0) / 1.4;
        v[i] += (C2 * (y[i - 1] - 2 * y[i] + y[i + 1]) + 420 + 15500 * heavy * Math.exp(-q * q) - 3.4 * v[i]) * H;
      }
      for (let i = 1; i < N - 1; i++) y[i] += v[i] * H;
    }
    amp = 0;
    let p = `M${x0} ${Y}`;
    for (let i = 1; i < N; i++) {
      p += `L${(x0 + ((x1 - x0) * i) / (N - 1)).toFixed(1)} ${(Y + y[i]).toFixed(2)}`;
      amp = Math.max(amp, Math.abs(v[i]));
    }
    PA.setAttribute('d', p);
    PB.setAttribute('d', p);
    if (sp > 60) hit(pos, Math.sin(dist * 0.14) * 26);
    // him
    const S = me.size,
      r = yAt(pos);
    let off = 0.035,
      sc = 1;
    if (s >= anchors.at(-1)[0] - 40 && idle > 0.1) {
      me.show(3, t * 9, 8);
      sc = 1.16;
      off = 0.031;
    } else if (sp > 300) me.show(1, dist / (S * 0.16), 8);
    else if (sp > 4) me.show(0, dist / (S * 0.075), 10);
    else if (idle > 5 && amp < 60) {
      me.show(4, t * 5, 10);
      off = 0.271;
    } else me.show(2, t * (amp > 160 ? 22 : 8), 10);
    const sl = (yAt(pos + 9) - yAt(pos - 9)) / 18;
    me.e.style.transform = `translate(${(pos - S / 2).toFixed(1)}px,${(r - S * (1 - off)).toFixed(1)}px) rotate(${(Math.atan(sl) * 40).toFixed(1)}deg) scale(${(dir < 0 && sp > 4 ? -1 : 1) * sc},${sc})`;
    for (const q of tags) {
      const i = node(q.x) | 0;
      q.w += (-q.th * 62 - q.w * 2.3 + v[i] * 0.012 * (q.i % 2 ? 1 : -1) - cl(vs * 0.012, -40, 40) * (q.i % 2 ? 1 : 0.7)) * dt;
      q.th += q.w * dt;
      q.a.style.transform = `translate(${q.x.toFixed(1)}px,${yAt(q.x).toFixed(1)}px) translateX(-50%) rotate(${(q.th * 22).toFixed(2)}deg)`;
    }
    // which floor are we on
    const mid = s + innerHeight * 0.45;
    let cur = null;
    for (const q of tags) if (q.sec.offsetTop <= mid) cur = q;
    if (cur !== step.cur) {
      step.cur = cur;
      tags.forEach((q) => (q === cur ? q.a.setAttribute('aria-current', 'true') : q.a.removeAttribute('aria-current')));
    }
  }
  if (calm) {
    const still = () => {
      lay();
      pos = target = where(scrollY);
      y.fill(0);
      v.fill(0);
      const f = svg;
      PA.setAttribute('d', `M${x0} ${Y}L${x1} ${Y}`);
      PB.setAttribute('d', `M${x0} ${Y}L${x1} ${Y}`);
      me.show(2, 0, 10);
      me.e.style.transform = `translate(${pos - me.size / 2}px,${Y - me.size * 0.965}px)`;
      tags.forEach((q) => (q.a.style.transform = `translate(${q.x}px,${Y}px) translateX(-50%)`));
    };
    still();
    addEventListener('scroll', still, { passive: true });
    addEventListener('resize', still);
    return { hit, lay, roof, bump() {} };
  }
  every(step);
  return {
    hit,
    lay,
    roof,
    bump: () => {
      for (let i = 1; i < N - 1; i++) v[i] += (Math.random() - 0.5) * 2600;
      tags.forEach((t) => (t.w += (Math.random() - 0.5) * 20));
    },
  };
}

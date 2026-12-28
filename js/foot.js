// Where every word and picture came from, and the last word.
import { BOOKS } from './books.js';
import { $, $$, el, cl, lerp, calm, touch, hash, seen, once, voice, Spring, Sprite } from './util.js';
import { face } from './inbox.js';
import { snd } from './sound.js';
const WHAT = {
  balloon: 'Hot-air balloon',
  bat: 'Bat',
  beetle: 'Beetle',
  bike: 'Penny-farthing',
  book: 'Book',
  cards: 'Playing card',
  chair: 'Armchair',
  clock: 'Clock',
  cloud: 'Cloud',
  cow: 'Cow',
  elephant: 'Elephant',
  farm: 'House',
  fern: 'Fern',
  fish: 'Fish',
  gull: 'Seagull',
  hand: 'Hand',
  hare: 'The Hatter and the March Hare',
  hokusai: 'Great wave',
  horn: 'Gramophone',
  horse: 'Horse',
  key: 'Keys',
  keyhole: 'Keyhole',
  lamp: 'Street lamp',
  leaves: 'Leaf',
  lion: 'Lion',
  monkey: 'Monkey',
  moon: 'Moon',
  octopus: 'Octopus',
  parrot: 'Parrot',
  queen: 'The Queen of Hearts',
  rabbit: 'The White Rabbit',
  ship: 'Ship',
  shout: 'Megaphone',
  snake: 'Snake',
  star: 'Comet',
  swan: 'Swallow',
  tea: 'Teapot',
  tiger: 'Tiger',
  tornado: 'Cyclone',
  umbrella: 'Umbrella',
  watch: 'Pocket watch',
  whale: 'Whale',
};
export async function foot({ go }) {
  const ft = $('#prints');
  ft.innerHTML = `<div class="wrap fgrid"><div class="ftext"><h2 id="h6" data-swell="116,4">Where it all came from.</h2><dl><div><dt>The words</dt><dd>All 32 books are complete texts from <a href="https://www.gutenberg.org">Project Gutenberg</a>. They’re out of copyright in the United States. Anywhere else, check the rules where you live.</dd></div><div><dt>The pictures</dt><dd>Found on Pinterest. Each one belongs to whoever made it. Lift a print to see where it was found.</dd></div><div><dt>The letters</dt><dd>Archivo, Literata and Covered By Your Grace, free under the SIL Open Font License. The 3D runs on three.js, free under the MIT licence.</dd></div></dl></div><div class="piles"></div></div><div class="wrap"><button class="btn p" id="morecuts" aria-expanded="false" aria-controls="cuts">See all the cut-outs too</button><ul id="cuts" hidden></ul></div><div class="last"><button class="btn y" id="up">Back up to the top</button><div class="bigmark" role="img" aria-label="Shhhout">${[...'Shhhout'].map((c) => `<i aria-hidden="true">${c}</i>`).join('')}</div></div>`;
  // ---- the prints: four floating piles
  const src = await fetch('assets/plates/plates.json')
      .then((r) => r.json())
      .catch(() => ({})),
    piles = $('.piles', ft),
    n = 4,
    each = BOOKS.length / n,
    all = [],
    P = [];
  const cap = el('p', 'cap');
  cap.setAttribute('aria-live', 'polite');
  for (let p = 0; p < n; p++) {
    const box = el('ul', 'pile');
    P.push({ e: box, gap: new Spring(calm ? 1 : 0.06, 34, 6), k: 0 });
    for (let i = 0; i < each; i++) {
      const b = BOOKS[p * each + i],
        li = el('li'),
        a = el('a'),
        im = face(b, 190, 'ph');
      a.href = src[b.id]?.src || 'https://www.pinterest.com';
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', `The picture for ${b.t}, on Pinterest`);
      a.append(im, el('span', '', b.t));
      li.append(a);
      box.append(li);
      const c = { b, a, li, p, i, up: new Spring(0, 120, 13), big: false };
      all.push(c);
      const lift = (on) => {
        for (const o of all)
          if (o !== c) {
            o.up.to = 0;
            o.li.classList.remove('up');
          }
        c.up.to = on ? 1 : 0;
        li.classList.toggle('up', on);
        P[p].hot = on ? i : null;
        if (on) {
          snd.tick();
          if (!c.big) {
            c.big = true;
            const f = new Image();
            f.onload = () => {
              const r = f.width / f.height;
              const z = el('b');
              z.style.backgroundImage = `url(${f.src})`;
              im.replaceChildren(z);
            };
            f.src = `assets/plates/${b.id}.webp`;
          }
        }
        if (calm) draw(0, 0);
      };
      a.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') lift(true);
      });
      a.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') lift(false);
      });
      a.addEventListener('focus', () => lift(true));
      a.addEventListener('blur', () => lift(false));
      a.addEventListener('click', (e) => {
        if (touch && c.up.to < 1) {
          e.preventDefault();
          lift(true);
        }
      });
    }
    piles.append(box);
  }
  const draw = (t, dt) => {
    P.forEach((p, j) => {
      p.gap.step(dt);
      p.e.style.setProperty('--bob', calm ? 0 : Math.sin(t * 0.9 + j * 1.7).toFixed(4));
    });
    for (const c of all) {
      const p = P[c.p],
        u = c.up.step(dt),
        g = p.gap.x,
        over = p.hot != null && c.i > p.hot ? 1 : 0;
      c.li.style.transform = `translate3d(${(-(u * 74)).toFixed(1)}px,${(u * 74).toFixed(1)}px,${(c.i * (30 * g + 3) + u * 30 + (c.sh = lerp(c.sh || 0, over * 74, calm ? 1 : 1 - Math.exp(-dt * 9)))).toFixed(1)}px) rotateZ(${((hash(c.i, c.p) - 0.5) * 9 * (1 - u)).toFixed(2)}deg)`;
    }
  };
  if (calm) draw(0, 0);
  else {
    draw(0, 0.016);
    once(
      piles,
      () =>
        P.forEach((p, i) =>
          setTimeout(() => {
            p.gap.to = 1;
            snd.page();
          }, i * 130),
        ),
      0.3,
    );
    seen(piles, draw);
  }
  // ---- the cut-outs, as stickers
  const more = $('#morecuts'),
    ul = $('#cuts');
  more.onclick = async () => {
    const open = ul.hidden;
    ul.hidden = !open;
    more.setAttribute('aria-expanded', open);
    more.textContent = open ? 'Put the cut-outs away' : 'See all the cut-outs too';
    if (!open || ul.children.length) return;
    const d = await fetch('assets/cut/sources.json').then((r) => r.json());
    d.list.forEach(([name, url], i) => {
      const li = el('li'),
        a = el('a'),
        s = el('i');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', `${WHAT[name.replace(/[\d_]+/g, '')] || 'Picture'}, on Pinterest`);
      a.title = WHAT[name.replace(/[\d_]+/g, '')] || '';
      s.style.backgroundPosition = `${((i % d.cols) / (d.cols - 1)) * 100}% ${(((i / d.cols) | 0) / (d.rows - 1)) * 100}%`;
      s.style.backgroundSize = `${d.cols * 100}% ${d.rows * 100}%`;
      li.style.setProperty('--r', `${((hash(i, 3) - 0.5) * 16).toFixed(1)}deg`);
      li.style.setProperty('--d', `${Math.min(900, i * 11)}ms`);
      a.append(s);
      li.append(a);
      ul.append(li);
    });
  };
  $('#up').onclick = () => go('#story');
  // ---- the last word: put your finger on it
  const mark = $('.bigmark', ft),
    L = $$('i', mark),
    base = [4, 18, 32, 48, 68, 84, 100],
    V = base.map((v) => new Spring(calm ? v : 0, 90, 11)),
    zz = new Sprite('assets/tobi/crew.webp', 8, 8, 200, 'zz');
  let px = null,
    awake = 0,
    lastpop = -1;
  mark.append(zz.e);
  const paint = () =>
    L.forEach((e, i) => {
      const q = voice(cl(V[i].x, 0, 112));
      e.style.fontWeight = q.wt;
      e.style.fontStretch = q.st + '%';
    });
  paint();
  // he sits on the first h, whatever size the letters are
  const seat = (row, f, up) => {
    const z = (zz.size = Math.min(210, Math.max(96, mark.clientWidth * 0.145))),
      h = L[1];
    zz.e.style.width = zz.e.style.height = z + 'px';
    zz.e.style.backgroundSize = `${z * 8}px ${z * 8}px`;
    zz.show(row, f, 8);
    zz.e.style.transform = `translate(${h.offsetLeft + h.offsetWidth * 0.2}px,${(h.offsetTop + h.offsetHeight * 0.165 - z * up).toFixed(1)}px)`;
  };
  if (calm) {
    const size = new ResizeObserver(() => seat(5, 0, 0.912));
    size.observe(mark);
    size.observe(L[1]);
    return;
  }
  once(
    mark,
    () => {
      L.forEach((_, i) =>
        setTimeout(() => {
          V[i].to = base[i];
        }, i * 60),
      );
    },
    0.3,
  );
  const feel = (e) => {
    const r = mark.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    const i = cl(Math.floor(px * 7), 0, 6);
    if (i !== lastpop) {
      lastpop = i;
      snd.pop(base[i], px * 2 - 1);
    }
  };
  mark.addEventListener('pointermove', feel, { passive: true });
  mark.addEventListener('pointerdown', feel, { passive: true });
  mark.addEventListener('pointerleave', () => {
    px = null;
    lastpop = -1;
    V.forEach((v, i) => (v.to = base[i]));
  });
  seen(mark, (t, dt) => {
    if (px != null) {
      awake = Math.min(2.4, awake + dt * 3);
      V.forEach((v, i) => {
        const d = Math.abs((i + 0.5) / 7 - px) * 7;
        v.to = lerp(base[i] * 0.35, 112, Math.exp(-d * d * 0.55));
      });
    } else awake = Math.max(0, awake - dt);
    V.forEach((v) => v.step(dt));
    paint();
    if (awake > 0.3) seat(6, t * 9, 0.975);
    else seat(5, t * 3, 0.912);
  });
}

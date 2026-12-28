// Opens the library.
import { $, $$, el, cl, lerp, seen, every, calm, touch, swell, once, Sprite } from './util.js';
import { S, save, watch, loans, example } from './state.js';
import { snd } from './sound.js';
import { tightrope } from './nav.js';
import { shelf } from './shelf.js';
import { bookPage } from './book.js';
import { reader } from './reader.js';
import { inbox } from './inbox.js';
import { dates } from './dates.js';
import { card } from './card.js';
import { film } from './film.js';
import { foot } from './foot.js';
import { bag } from './bag.js';
import { menu } from './menu.js';
import { walkers } from './walkers.js';
import { timing, play, kick, STORY } from './score.js';

// ---- getting about
function go(id, focus = true) {
  const e = $(id),
    y = id === '#story' ? 0 : e.offsetTop + 1,
    a = scrollY,
    d = y - a;
  const land = () => {
    if (!focus) return;
    const h = $('h1,h2', e);
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  };
  if (calm || Math.abs(d) < 4) {
    scrollTo(0, y);
    land();
    return;
  }
  const T = cl((Math.abs(d) / innerHeight) * 190, 500, 1500),
    t0 = performance.now();
  snd.whoosh();
  let bad = false;
  const stop = () => {
    bad = true;
  };
  for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, stop, { once: true, passive: true });
  const off = every(() => {
    const k = cl((performance.now() - t0) / T),
      q = k < 0.5 ? 8 * k ** 4 : 1 - 8 * (1 - k) ** 4;
    if (bad) return off();
    scrollTo(0, a + d * q);
    if (k >= 1) {
      off();
      land();
    }
  });
}
const rope = tightrope({ go });
$$('a[href="#shelf"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (a.closest('#rope')) return;
    e.preventDefault();
    go('#shelf');
  }),
);
$('#skipstory').onclick = () => go('#shelf');

// ---- the story, driven by the scrollbar
const stage = $('.stage'),
  sec = $('#story'),
  canvas = $('canvas', stage);
let story,
  g = 0,
  forced = null;
const progress = () => cl((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
async function begin() {
  const { Story, SCREENS, at } = await import('./story/index.js');
  sec.style.height = `calc(${(SCREENS * 0.74).toFixed(2)} * 100vh + 100vh)`;
  rope.lay();
  const lite = Math.min(innerWidth, innerHeight) < 700 || navigator.deviceMemory < 4;
  story = new Story(canvas, { lite });
  const dpr = Math.min(devicePixelRatio || 1, lite ? 1.75 : 2);
  story.k = dpr > 1.4 ? 0.8 : 1;
  const bar = $('#rope .ends');
  let w = 0,
    h = 0;
  const fit = () => {
    const W = stage.clientWidth,
      H = stage.clientHeight;
    if (W === w && H === h) return;
    w = W;
    h = H;
    story.size(W, H, dpr, bar.offsetTop + bar.offsetHeight + 10);
    line();
  };
  const h1 = $('h1', hero);
  let words = 0;
  const line = () => story.words((words = hero.offsetTop + h1.offsetTop));
  fit();
  new ResizeObserver(line).observe(hero);
  await story.open();
  addEventListener('resize', fit);
  stage.classList.add('ready');
  story.rest();
  let t0 = null,
    slow = 0,
    n = 0,
    sum = 0,
    good = 0,
    ptr = null;
  g = progress();
  stage.addEventListener(
    'pointermove',
    (e) => {
      ptr = [(e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2, 1];
    },
    { passive: true },
  );
  stage.addEventListener('pointerleave', () => {
    if (ptr) ptr[2] = 0;
  });
  const P = [0, 0, 0];
  seen(
    stage,
    (t, dt) => {
      if (document.hidden) return;
      t0 ??= t;
      const G = forced ?? progress();
      g += (G - g) * (1 - Math.exp(-dt * (forced == null ? 10 : 60)));
      if (Math.abs(G - g) < 1e-5) g = G;
      if (ptr) {
        for (let i = 0; i < 2; i++) P[i] += (ptr[i] - P[i]) * 0.2;
        P[2] += (ptr[2] - P[2]) * 0.05;
        story.pointer(P[0], P[1], P[2]);
      }
      // keep it smooth: give up pixels before giving up frames. resizing wipes the picture, so do it before drawing
      sum += dt;
      if (++n === 24) {
        const a = sum / n;
        n = sum = 0;
        if (a > 0.025 && story.k > 0.42) {
          story.k *= 0.84;
          story.apply();
        } else if (a < 0.0125 && story.k < 1 && ++slow > 6) {
          slow = 0;
          story.k = Math.min(1, story.k * 1.1);
          story.apply();
        }
      }
      const o = cl(1 - (g - 0.006) / 0.022);
      story.between(rope.roof(), o ? words : h * 2);
      // a page that isn't here yet: stay on the last one that is
      const ok = story.frame(g, t - t0);
      if (ok) good = g;
      else story.frame(good, t - t0);
      stage.classList.add('on');
      stage.classList.toggle('late', !ok);
      if (!ok) $('.wait', stage).textContent = 'Fetching the next page…';
      stage.classList.toggle('mid', g > 0.035 && g < 0.97);
      hero.style.opacity = o;
      hero.style.visibility = o ? 'visible' : 'hidden';
      hero.style.transform = `translateY(${(1 - o) * -30}px)`;
      snd.story(story.now, story.p, story, dt);
    },
    { margin: '0px' },
  );
  window.story = story;
  window.storyAt = at;
}
const hero = $('.hero');
// no moving pictures wanted, or no 3D here: the same story as a comic strip
const PANELS = [
  [
    'nights',
    'This is Tobi. He works nights.',
    'Tobi, a small librarian in a yellow cardigan and red glasses, stands on a pile of books in a dark library, a torch in one hand and a finger to his lips.',
  ],
  ['one', 'He keeps the books quiet. Except one.', 'A red book slides off its shelf by itself while Tobi watches.', 1],
  ['opened', 'So he opened it.', 'The red book stands open. Inside is a tunnel lined with books, with playing cards flying out.'],
  ['head', 'Off with his head!', 'Tobi tumbles down the tunnel past the words Off with his head, said the Queen, to everyone.'],
  ['whale', 'Nobody told him about the whale.', 'Tobi rows an open book across paper waves with a whale rising beside him.'],
  ['tiger', 'Something was reading over his shoulder.', 'A tiger leans down over Tobi in a dark jungle.'],
  ['weather', 'Then the weather got involved.', 'Tobi hangs from a hot-air balloon while a cyclone carries houses past.', 1],
  [
    'shout',
    'The moon was quiet. He hated it.',
    'Tobi stands on the moon and shouts. Everyone from the books flies out around him.',
    1,
  ],
  [
    'morning',
    'Now the library can’t keep quiet, and nor can he.',
    'Morning. The bookcases spell Shhhout, the characters sit on top of them, and a sign says Loud please.',
    1,
  ],
];
function flat() {
  sec.classList.add('flat');
  const box = el('div', 'panels');
  for (const [f, say, alt, cap] of PANELS) {
    const fig = el('figure'),
      im = el('img');
    im.loading = 'lazy';
    im.width = 1080;
    im.height = 720;
    im.alt = alt;
    im.src = `assets/stills/${f}.webp`;
    fig.append(im);
    if (cap) fig.append(el('figcaption', '', say));
    box.append(fig);
  }
  sec.append(box);
  $('ol', sec).remove();
  const b = $('#live');
  b.textContent = 'Watch the film';
  b.onclick = () => go('#film');
}
if (!calm && !window.NOSTORY)
  (($('#live').onclick = live),
    begin().catch((e) => {
      console.warn(e);
      flat();
    }));
else flat();

// ---- the story plays itself, with sound, until you take over
let playing = null;
async function live() {
  if (!story || calm) return go('#film');
  if (playing) return;
  const TAKE = ['wheel', 'touchstart', 'pointerdown', 'keydown'],
    wait = $('.wait', stage);
  let off = null,
    gone = false;
  const stop = (done) => {
    if (gone) return;
    gone = true;
    playing = null;
    off?.();
    TAKE.forEach((k) => removeEventListener(k, take, true));
    forced = null;
    canvas.style.transform = '';
    stage.classList.remove('self', 'hold');
    document.documentElement.classList.remove('play');
    snd.rest();
    if (done === true) go('#shelf');
  };
  const take = (e) => {
    if (e.type === 'keydown' && /^(Shift|Control|Alt|Meta|Volume|Audio)/.test(e.key)) return;
    stop();
  };
  playing = stop;
  document.activeElement?.blur();
  scrollTo(0, sec.offsetTop);
  const sound = snd.toggle(true);
  await new Promise((r) => setTimeout(r));
  TAKE.forEach((k) => addEventListener(k, take, { capture: true, passive: true }));
  await sound;
  for (const w = performance.now(); !gone && story.ready.size < 2 && performance.now() - w < 9000;) {
    wait.textContent = 'Setting the pages…';
    stage.classList.add('hold');
    await new Promise((r) => setTimeout(r, 100));
  }
  if (gone) return;
  stage.classList.remove('hold');
  const tm = timing(window.storyAt),
    clock = snd.perform(play, tm.cues, STORY + 6),
    span = () => sec.offsetHeight - innerHeight;
  let hop = 1;
  while (hop < 20 && Math.abs(hop * devicePixelRatio - Math.round(hop * devicePixelRatio)) > 0.01) hop++; // scroll in whole screen pixels, or the headline trembles
  stage.classList.add('self');
  document.documentElement.classList.add('play');
  off = every(() => {
    const b = clock() * 2;
    if (b < 0) return;
    forced = tm.g(b);
    scrollTo(0, Math.round((sec.offsetTop + forced * span()) / hop) * hop);
    const [s, x, y] = kick(b);
    canvas.style.transform =
      s > 1.0004 ? `scale(${s.toFixed(4)}) translate(${(x * 100).toFixed(2)}%,${(y * 100).toFixed(2)}%)` : '';
    if (b > STORY + 1.5) stop(true);
  });
}
$('#snd').onclick = () => {
  const on = !snd.on;
  if (!on && playing) playing();
  snd.toggle(on);
  if (on) rope.bump();
};

// ---- floors
const read = reader(),
  openBook = bookPage({
    read,
    text: (b) => {
      go('#inbox', false);
      texts.talk(b);
    },
  });
shelf({ open: openBook });
const texts = inbox({ read, open: openBook });
dates({ read, open: openBook, go });
card({ go, open: openBook });
film({ live });
foot({ go });
bag({ read, open: openBook, go });
menu();
walkers();
$$('[data-swell]').forEach((h) => {
  if (h.textContent.trim() && !h.querySelector('.w')) swell(h);
});
watch(() => {
  const n = S.loans.length,
    b = $('#bagn');
  b.hidden = !n;
  b.textContent = n;
  $('#bagbtn').setAttribute('aria-label', n ? `My bag, ${n} ${n === 1 ? 'book' : 'books'}` : 'My bag, empty');
});

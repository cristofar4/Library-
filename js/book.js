// The page about one book: the pop-up, how loud it is, and what you can do with it.
import { BOOKS, minutes, span } from './books.js';
import { $, $$, el, cl, every, calm, said, bare, speak, voice } from './util.js';
import { S, save, by, has, borrow, giveBack, need, plus, today, nice, watch } from './state.js';
import { torn, wave, ink } from './shelf.js';
import { snd } from './sound.js';
const LOUD = [...BOOKS].sort((a, b) => a.s - b.s);
export const hours = (b) => {
  const m = minutes(b);
  return m < 60 ? `${m} minutes` : span(m).replace('hr', m < 75 ? 'hour' : 'hours');
};
export function strip(text, s, bg, fg, seed) {
  const w = el('div', 'say'),
    i = el('span', '', text);
  w.style.cssText = `--bg:${bg};--fg:${fg}`;
  speak(i, s);
  w.append(i);
  w.fit = () => {
    i.style.clipPath = torn(i.offsetWidth, i.offsetHeight, seed);
  };
  return w;
}
export function bookPage({ read, text }) {
  const dlg = $('#book');
  dlg.innerHTML = `<canvas aria-hidden="true"></canvas><img class="flat" alt=""><div class="panel"><div class="in"><h2 id="bt" tabindex="-1"></h2><p class="by"></p><div class="meter"><div class="lv"><b></b><span>out of 100 for loudness</span></div><div class="wv"></div><p class="ct"></p></div><div class="lines"></div><div class="do"><button class="btn r" id="bread">Read it</button><button class="btn p" id="bbag"></button></div><div class="chips" role="radiogroup" aria-labelledby="pl" id="pace"><b id="pl">Each day</b></div><p class="fin" role="status"></p><p class="more"><button id="btext">Text this book</button></p></div></div><div class="near"><button class="btn o" id="bq">Quieter</button><button class="btn o" id="bl">Louder</button></div><button class="x" id="bx" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
  const cv = $('canvas', dlg),
    pic = $('.flat', dlg),
    pace = $('#pace');
  let b,
    pop,
    stop,
    from,
    going = null,
    busy = false;
  [
    [15, '15 min'],
    [30, '30 min'],
    [60, '1 hour'],
  ].forEach(([v, t]) => {
    const l = el('label'),
      i = el('input');
    i.type = 'radio';
    i.name = 'pace';
    i.value = v;
    l.append(i, el('span', '', t));
    pace.append(l);
  });
  pace.addEventListener('change', (e) => {
    S.pace = +e.target.value;
    const l = has(b.id);
    if (l) l.pace = S.pace;
    save();
  });
  function state() {
    if (!b) return;
    const l = has(b.id),
      p = l?.pace || S.pace,
      k = need(b, p),
      end = l ? null : plus(today(), k - 1);
    $('#bbag').textContent = l ? 'Take it out of my bag' : 'Put it in my bag';
    $$('input', pace).forEach((i) => (i.checked = +i.value === p));
    const d = S.places[b.id]?.d;
    $('#bread').textContent = d > 0.002 && d < 0.995 ? 'Carry on reading' : 'Read it';
    const f = l ? plus(new Date(...l.start.split('-').map((v, i) => +v - (i === 1 ? 1 : 0))), k - 1) : end;
    $('.fin', dlg).textContent = k === 1 ? 'You’d finish it in one sitting.' : `You’d finish on ${nice(f)}.`;
  }
  watch(state);
  const size = () => {
    if (pop) {
      const side = innerWidth > 900;
      pop.size(dlg.clientWidth, side ? dlg.clientHeight : dlg.clientHeight * 0.5, side);
    }
  };
  // no title gets broken in the middle of a word
  const squeeze = (h) => {
    h.style.fontSize = '';
    for (let i = 0; i < 14 && h.scrollWidth > h.clientWidth + 1; i++)
      h.style.fontSize = parseFloat(getComputedStyle(h).fontSize) * 0.93 + 'px';
  };
  async function fill(n) {
    b = n;
    dlg.style.setProperty('--k', b.k);
    dlg.style.setProperty('--i', ink(b));
    dlg.classList.toggle('light', ink(b) === '#17161b');
    dlg.setAttribute('aria-label', b.t);
    const h = $('#bt');
    h.textContent = b.t;
    speak(h, Math.max(16, b.s));
    $('.by', dlg).textContent = `${b.a}, ${b.y}. ${hours(b).replace(/^./, (c) => c.toUpperCase())} to read.`;
    const lv = $('.lv b', dlg);
    lv.textContent = b.s;
    speak(lv, Math.max(20, b.s));
    $('.wv', dlg).replaceChildren(wave(b));
    $('.ct', dlg).textContent =
      `${b.ex.toLocaleString('en')} exclamation ${b.ex === 1 ? 'mark' : 'marks'} from first page to last.`;
    const q = strip(said(b.Q), Math.min(12, b.s), '#fff', '#17161b', b.words % 97),
      l = strip(said(b.L), Math.max(62, b.s), '#17161b', '#ffc21c', (b.words % 89) + 3);
    l.classList.add('l');
    q.classList.add('q');
    $('.lines', dlg).replaceChildren(el('h3', '', 'At its quietest'), q, el('h3', '', 'At its loudest'), l);
    requestAnimationFrame(() => {
      squeeze(h);
      q.fit();
      l.fit();
    });
    const i = LOUD.indexOf(b);
    $('#bq').disabled = !i;
    $('#bl').disabled = i === LOUD.length - 1;
    $('#bq').setAttribute('aria-label', i ? `Quieter: ${LOUD[i - 1].t}` : 'Quieter');
    $('#bl').setAttribute('aria-label', i < LOUD.length - 1 ? `Louder: ${LOUD[i + 1].t}` : 'Louder');
    state();
    pic.src = `assets/plates/${b.id}.webp`;
    $('.panel', dlg).scrollTop = 0;
    if (!calm) {
      [...$('.wave', dlg).children].forEach((i, j) =>
        i.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], {
          duration: 420,
          delay: 400 + j * 4,
          easing: 'cubic-bezier(.3,1.5,.5,1)',
          fill: 'backwards',
        }),
      );
    }
  }
  async function stage() {
    try {
      if (!pop) {
        const { Popup } = await import('./popup.js');
        pop = new Popup(cv);
      }
      size();
      await pop.set(b);
      dlg.classList.add('three');
      if (!stop) stop = every((t, dt) => pop.frame(t, dt));
    } catch (e) {
      console.warn('No 3D here, showing the picture instead.', e);
      dlg.classList.remove('three');
    }
  }
  async function open(n, e) {
    await going;
    from = e;
    await fill(n);
    if (!dlg.open) {
      dlg.showModal();
      document.documentElement.classList.add('lock');
      if (!calm) {
        const r = e?.getBoundingClientRect?.(),
          x = r ? r.left + r.width / 2 : innerWidth / 2,
          y = r ? r.top + r.height / 2 : innerHeight / 2;
        dlg.animate(
          [
            { clipPath: `circle(12px at ${x}px ${y}px)` },
            { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)` },
          ],
          { duration: 620, easing: 'cubic-bezier(.6,0,.2,1)' },
        );
      }
      snd.whoosh();
    }
    $('#bt').focus({ preventScroll: true });
    stage();
  }
  async function turn(d) {
    if (busy) return;
    const n = LOUD[LOUD.indexOf(b) + d];
    if (!n) return;
    busy = true;
    snd.page();
    if (pop) await pop.shut();
    await fill(n);
    await stage();
    busy = false;
  }
  async function leave() {
    if (!dlg.open) return;
    snd.thud(0.4);
    if (pop && !calm) {
      pop.shut();
      await dlg
        .animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 430, easing: 'ease-in' })
        .finished.catch(() => {});
    }
    if (!dlg.open) return; // the browser closes it itself on a second Escape
    const gone = new Promise((r) => dlg.addEventListener('close', r, { once: true }));
    dlg.close();
    await gone;
  }
  // pressing Escape twice closes it once, and the next book waits until this one has gone
  const close = () => (going ??= leave().finally(() => (going = null)));
  dlg.addEventListener('close', () => {
    stop?.();
    stop = null;
    if (pop) {
      pop.id = null;
      pop.t = -1;
    }
    if (!$$('dialog[open]').length) document.documentElement.classList.remove('lock');
    from?.isConnected && from.focus?.({ preventScroll: true });
  });
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  $('#bx').onclick = close;
  $('#bq').onclick = () => turn(-1);
  $('#bl').onclick = () => turn(1);
  dlg.addEventListener('keydown', (e) => {
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowLeft') turn(-1);
    if (e.key === 'ArrowRight') turn(1);
  });
  $('#bbag').onclick = () => {
    if (has(b.id)) giveBack(b.id);
    else {
      borrow(b.id);
      snd.thud(0.3);
      drop(b);
    }
  };
  $('#bread').onclick = () => read(b);
  $('#btext').onclick = async () => {
    from = null;
    const n = b;
    await close();
    text(n);
  };
  // the book jumps into the bag up in the corner
  function drop(b) {
    if (calm) return;
    const t = $('#bagbtn').getBoundingClientRect(),
      a = $('#bbag').getBoundingClientRect(),
      c = el('div', 'fly');
    c.style.cssText = `--k:${b.k};left:${a.left + a.width / 2 - 20}px;top:${a.top - 10}px`;
    dlg.append(c);
    const dx = t.left + t.width / 2 - a.left - a.width / 2,
      dy = t.top + t.height / 2 - a.top;
    c.animate(
      [
        { transform: 'none' },
        { transform: `translate(${dx * 0.5}px,${Math.min(dy, 0) - 90}px) rotate(200deg) scale(1.3)`, offset: 0.55 },
        { transform: `translate(${dx}px,${dy}px) rotate(360deg) scale(.3)` },
      ],
      { duration: 640, easing: 'cubic-bezier(.4,0,.6,1)' },
    ).finished.then(() => c.remove());
  }
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
  };
  cv.addEventListener('pointermove', (e) => pop?.look(...at(e)));
  cv.addEventListener('pointerdown', (e) => pop?.poke(...at(e)));
  addEventListener('resize', () => {
    if (dlg.open) {
      size();
      squeeze($('#bt'));
      $$('.say', dlg).forEach((s) => s.fit());
    }
  });
  return open;
}

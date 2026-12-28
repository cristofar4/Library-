// Your bag, seen from the bottom of it.
import { $, $$, el, cl, lerp, calm, hash, every } from './util.js';
import { S, by, giveBack, due, today, gap, mins } from './state.js';
import { cover } from './popup.js';
import { snd } from './sound.js';

const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const short = (d) => {
  const n = gap(today(), d),
    dm = d.toLocaleDateString('en', { day: 'numeric', month: 'short' });
  return n < 0
    ? `was due ${dm}`
    : n === 0
      ? 'due today'
      : n === 1
        ? 'due tomorrow'
        : n < 7
          ? `due ${d.toLocaleDateString('en', { weekday: 'long' })}`
          : `due ${dm}`;
};

export function bag({ read, open, go }) {
  const dlg = $('#bag'),
    btn = $('#bagbtn');
  dlg.innerHTML = `<div class="view" aria-hidden="true"><canvas width="900" height="880"></canvas></div><div class="low"><div class="btop"><h2 id="bagh" tabindex="-1"></h2><p class="lede"></p><div class="cta"></div></div><ul class="haul"></ul></div><button class="x" aria-label="Close the bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
  dlg.setAttribute('aria-labelledby', 'bagh');
  const X = $('canvas', dlg).getContext('2d'),
    haul = $('.haul', dlg),
    head = $('h2', dlg),
    say = $('.lede', dlg),
    cta = $('.cta', dlg);
  let sheet,
    stop,
    t0 = 0,
    waveAt = 0.7,
    falls = [],
    isOpen = false;
  const frame = (n) => {
    if (sheet) X.drawImage(sheet, (n % 4) * 900 + 3, (n >> 2) * 880 + 3, 894, 874, 3, 3, 894, 874);
  };

  function words() {
    const n = S.loans.length,
      daily = S.loans.reduce((s, l) => s + l.pace, 0);
    head.textContent = n ? (n === 1 ? 'One book in the bag.' : `${WORDS[n] || n} books in the bag.`) : 'Just a pencil.';
    say.textContent = n ? `That’s ${mins(daily)} of reading a day.` : 'Put a book in and he’ll look after it until it’s due.';
    const b = el('button', 'btn y', n ? 'See the dates' : 'Find a book');
    b.onclick = () => {
      close(true);
      go(n ? '#dates' : '#shelf');
    };
    cta.replaceChildren(b);
  }
  function item(l, i) {
    const b = by(l.id),
      li = el('li'),
      pic = el('button', 'cv'),
      t = el('div', 'tag'),
      d = S.places[b.id]?.d || 0,
      begun = d > 0.002 && d < 0.995;
    pic.setAttribute('aria-label', `About ${b.t}`);
    pic.append(cover(b));
    pic.onclick = () => {
      close(true);
      open(b);
    };
    const go = el('button', 'btn r', begun ? 'Carry on' : 'Read'),
      out = el('button', 'btn p', 'Take it out');
    go.onclick = () => {
      close(true);
      read(b);
    };
    out.onclick = () => lift(li, b, i);
    go.setAttribute('aria-label', `${go.textContent} ${b.t}`);
    out.setAttribute('aria-label', `Take it out, ${b.t}`);
    t.append(
      el('b', '', b.t),
      el('span', '', short(due(l)).replace(/^./, (c) => c.toUpperCase()) + (begun ? `, ${Math.round(d * 100)}% read` : '')),
      go,
      out,
    );
    li.append(pic, t);
    li.style.setProperty('--r', `${((hash(i, 8) - 0.5) * 9).toFixed(1)}deg`);
    return li;
  }
  function fill() {
    haul.replaceChildren(...S.loans.map(item));
    words();
  }

  // up through the opening, into his hands
  function lift(li, b, i) {
    const cv = $('.cv', li),
      done = () => {
        giveBack(b.id);
        fill();
        ($$('.cv', haul)[Math.min(i, S.loans.length - 1)] || head).focus({ preventScroll: true });
      };
    snd.whoosh();
    t0 = performance.now();
    waveAt = 0;
    if (calm) return done();
    const r = cv.getBoundingClientRect(),
      v = $('.view', dlg).getBoundingClientRect(),
      dx = v.left + v.width * 0.5 - r.left - r.width / 2,
      dy = v.top + v.height * 0.33 - r.top - r.height / 2,
      src = $('canvas', cv),
      fly = el('canvas', 'toss');
    fly.width = src.width;
    fly.height = src.height;
    fly.getContext('2d').drawImage(src, 0, 0);
    fly.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`;
    dlg.append(fly);
    li.style.visibility = 'hidden';
    fly
      .animate(
        [
          { transform: 'none' },
          { transform: `translate(${dx}px,${dy}px) scale(.2) rotate(200deg)`, opacity: 1, offset: 0.92 },
          { transform: `translate(${dx}px,${dy}px) scale(.1) rotate(230deg)`, opacity: 0 },
        ],
        { duration: 640, easing: 'cubic-bezier(.4,0,.7,.4)' },
      )
      .finished.then(() => {
        fly.remove();
        done();
      }, done);
  }

  const IDLE = [0, 1, 1, 0, 15, 15, 0, 0, 1, 2, 3, 4, 4, 5, 5, 4, 1, 0, 15, 15, 0, 2, 1, 0];
  function tick(t, dt) {
    // him: idles, blinks, and waves now and then
    const s = (performance.now() - t0) / 1000 - waveAt;
    frame(s >= 0 && s < 1.15 ? cl(5 + Math.floor(s * 8.8), 0, 15) : IDLE[((performance.now() / 200) | 0) % IDLE.length]);
    if (s > 7) {
      t0 = performance.now();
      waveAt = 0;
    }
    // the books land one after another
    for (const f of falls) {
      if (f.done) continue;
      f.t += dt;
      if (f.t < 0) continue;
      const h = dlg.clientHeight;
      f.v += 5200 * dt;
      f.y += f.v * dt;
      if (f.y >= 0) {
        f.y = 0;
        if (Math.abs(f.v) > 420) {
          if (!f.n) {
            snd.thud(0.7);
            f.w += (hash(f.i, 4) - 0.5) * 260;
          }
          f.n = 1;
          f.v *= -0.26;
        } else {
          f.v = 0;
          f.done = Math.abs(f.a) < 0.2 && Math.abs(f.w) < 2;
        }
      }
      f.w += (-f.a * 90 - f.w * 9) * dt;
      f.a += f.w * dt;
      const far = cl(-f.y / (h * 0.72)),
        k = lerp(1, 0.26, far);
      f.e.style.transform = f.done
        ? ''
        : `translateY(${f.y.toFixed(1)}px) scale(${k.toFixed(3)}) rotate(${(f.a + (f.n ? 0 : f.y * 0.12)).toFixed(2)}deg)`;
      f.e.style.opacity = 1;
    }
    if (falls.length && falls.every((f) => f.done)) {
      falls = [];
      haul.classList.remove('drop');
    }
  }

  const iris = (from, to, ms, fill) => {
    const r = btn.getBoundingClientRect(),
      at = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`,
      big = Math.hypot(innerWidth, innerHeight);
    return dlg.animate([{ clipPath: `circle(${from * big}px at ${at})` }, { clipPath: `circle(${to * big}px at ${at})` }], {
      duration: ms,
      easing: 'cubic-bezier(.5,0,.2,1)',
      fill,
    });
  };
  async function show() {
    if (isOpen) return;
    isOpen = true;
    sheet ??= await fetch('assets/tobi/bag-peek.webp')
      .then((r) => r.blob())
      .then(createImageBitmap)
      .catch(() => null);
    frame(0);
    fill();
    dlg.showModal();
    document.documentElement.classList.add('lock');
    head.focus({ preventScroll: true });
    snd.page();
    t0 = performance.now();
    waveAt = 0.7;
    if (calm) {
      frame(8);
      return;
    }
    iris(0, 1, 620);
    haul.classList.add('drop');
    falls = $$('li', haul)
      .slice(0, 8)
      .map((e, i) => {
        e.style.opacity = 0;
        return { e, i, t: -0.34 - i * 0.13, y: -dlg.clientHeight * 0.74, v: 0, a: 0, w: 0, n: 0 };
      });
    stop = every(tick);
  }
  function close(quick) {
    if (!isOpen) return;
    isOpen = false;
    const end = () => {
      stop?.();
      stop = null;
      document.documentElement.classList.remove('lock');
      if (dlg.open) dlg.close();
      if (!quick) btn.focus({ preventScroll: true });
    };
    if (calm || quick) return end();
    const a = iris(1, 0, 420, 'forwards');
    a.finished.then(() => {
      end();
      a.cancel();
    }, end);
  }
  btn.onclick = show;
  btn.setAttribute('aria-haspopup', 'dialog');
  $('.x', dlg).onclick = () => close();
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  $('.view', dlg).onclick = () => {
    t0 = performance.now();
    waveAt = 0;
    snd.pop(40);
  };
}

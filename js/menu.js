// The menu on a phone: the whole building, cut in half. Tap a floor and it fills the screen.
import { $, $$, el, cl, lerp, calm, every, voice, Spring, Sprite } from './util.js';
import { S } from './state.js';
import { snd } from './sound.js';

const FLOORS = [
  ['#story', 'Story', '#16423a', 6, 1],
  ['#shelf', 'Books', '#ffce2e', 26],
  ['#inbox', 'Texts', '#ff7a5c', 44],
  ['#dates', 'Dates', '#8fdcc6', 62],
  ['#card', 'Card', '#2a57e0', 82, 1],
  ['#film', 'Film', '#1d4a40', 104, 1],
];

export function menu() {
  const dlg = $('#menu'),
    btn = $('#menubtn');
  let stop,
    open = false;
  dlg.innerHTML = `<div class="top0"><button class="btn o" id="msnd" aria-pressed="false">Sound is off</button><button class="x" aria-label="Close the menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>${FLOORS.map(([h, t, c, , lt]) => `<a class="fl${lt ? ' lt' : ''}" href="${h}" style="--c:${c}" aria-label="${t}"><b aria-hidden="true">${[...t].map((x) => `<i style="font-style:normal">${x}</i>`).join('')}</b></a>`).join('')}`;
  const fl = $$('.fl', dlg),
    msnd = $('#msnd'),
    me = new Sprite('assets/tobi/walker.webp', 10, 5, 92, 'mm'),
    V = fl.map(() => new Spring(0, 130, 12)),
    slide = fl.map(() => new Spring(1, 170, 23));
  dlg.append(me.e);
  let y = 0,
    to = 0,
    cur = 0,
    start = 0,
    left = 0;
  const say = () => {
    msnd.textContent = snd.on ? 'Sound is on' : 'Sound is off';
    msnd.setAttribute('aria-pressed', snd.on);
  };
  msnd.onclick = () => {
    snd.toggle();
    say();
  };
  const here = () => {
    const mid = scrollY + innerHeight * 0.45;
    let c = 0;
    FLOORS.forEach(([h], i) => {
      if ($(h).offsetTop <= mid) c = i;
    });
    return c;
  };
  const paint = () =>
    fl.forEach((f, i) => {
      const v = voice(cl(V[i].x, 0, 112)),
        b = $('b', f);
      b.style.fontWeight = v.wt;
      b.style.fontStretch = v.st + '%';
      f.style.transform = `translateX(${(slide[i].x * (i % 2 ? 104 : -104)).toFixed(2)}%)`;
    });
  const spot = (i) => fl[i].offsetTop + fl[i].offsetHeight - 9;
  function tick(t, dt) {
    const s = t - start;
    fl.forEach((_, i) => {
      if (left) {
        slide[i].to = 1.3;
        V[i].to = 0;
      } else {
        if (s > i * 0.035) slide[i].to = 0;
        if (s > 0.14 + i * 0.06) V[i].to = FLOORS[i][3];
      }
      slide[i].step(dt);
      V[i].step(dt);
    });
    paint();
    if (left && slide.every((q) => q.x > 1)) {
      end();
      return btn.focus();
    }
    // he sits on the floor you are on, and runs down to the one you pick
    to = spot(cur);
    const d = to - y;
    y += Math.abs(d) < 1 ? d : cl(d * 9, -1500, 1500) * dt;
    const busy = Math.abs(d) > 3,
      z = me.size,
      x = dlg.clientWidth - z - 14;
    if (busy) me.show(1, t * 13, 8);
    else me.show(4, t * 5, 10);
    me.e.style.transform = `translate(${x}px,${(y - z * (busy ? 0.965 : 0.729)).toFixed(1)}px)`;
    me.e.style.opacity = left ? cl(1 - (t - left) * 9) : cl(s * 5 - 1);
  }
  function show() {
    if (open) return;
    open = true;
    left = 0;
    cur = here();
    fl.forEach((f, i) => {
      f.classList.remove('me');
      i === cur ? f.setAttribute('aria-current', 'true') : f.removeAttribute('aria-current');
      V[i].x = V[i].v = 0;
      V[i].to = 0;
      slide[i].x = 1;
      slide[i].to = 1;
      slide[i].v = 0;
    });
    dlg.classList.remove('pick', 'off');
    dlg.showModal();
    document.documentElement.classList.add('lock');
    say();
    snd.whoosh();
    if (calm) {
      V.forEach((v, i) => (v.x = FLOORS[i][3]));
      slide.forEach((q) => (q.x = 0));
      paint();
      y = spot(cur);
      me.show(4, 0, 10);
      me.e.style.transform = `translate(${dlg.clientWidth - me.size - 14}px,${y - me.size * 0.729}px)`;
      return;
    }
    paint();
    y = spot(cur);
    start = performance.now() / 1000;
    stop = every(tick);
  }
  // the floors close over the page like lift doors, and open again when you leave
  function leave() {
    if (calm || !stop) {
      end();
      return btn.focus();
    }
    if (left) return;
    left = performance.now() / 1000;
    dlg.classList.add('off');
    snd.whoosh();
  }
  function end() {
    stop?.();
    stop = null;
    document.documentElement.classList.remove('lock');
    if (dlg.open) dlg.close();
    open = false;
  }
  const land = (h) => {
    const e = $(h),
      hd = $('h1,h2', e);
    if (hd) {
      hd.tabIndex = -1;
      hd.focus({ preventScroll: true });
    }
  };
  fl.forEach((f, i) =>
    f.addEventListener('click', (e) => {
      e.preventDefault();
      if (left || dlg.classList.contains('pick')) return;
      const h = FLOORS[i][0],
        top = h === '#story' ? 0 : $(h).offsetTop + 1;
      if (calm) {
        end();
        scrollTo(0, top);
        return land(h);
      }
      cur = i;
      snd.pop(FLOORS[i][3], 0);
      f.classList.add('me');
      setTimeout(() => dlg.classList.add('pick'), 130);
      setTimeout(() => {
        document.documentElement.classList.remove('lock');
        scrollTo(0, top);
      }, 520);
      setTimeout(
        () =>
          dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).finished.then(() => {
            end();
            land(h);
          }),
        680,
      );
    }),
  );
  $('.x', dlg).onclick = leave;
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    leave();
  });
  dlg.addEventListener('close', () => {
    if (open) end();
  });
  btn.onclick = show;
}

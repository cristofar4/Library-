// Small librarians crossing the floorboards between the rooms. Tap one and it jumps.
import { $, el, cl, calm, seen, hash, said, speak, Spring, Sprite } from './util.js';
import { snd } from './sound.js';

// floor, what they do, how fast, where they start (part of the width), what they say when tapped
const CREW = [
  [3, 'carry', 46, 0.12, 'Mind your head!'],
  [3, 'wipe', 0, 0.86, 'Nearly done.'],
  [0, 'carry', 58, 0.7, 'Coming through!'],
  [0, 'read', 0, 0.16, 'Shh. Good bit.'],
];
const ACT = { carry: [0, 0.97, 7], wipe: [2, 0.933, 6], read: [3, 0.917, 3], cheer: [6, 0.986, 9] };

export function walkers() {
  for (const [floor, act, speed, at, line] of CREW) {
    const slab = $(`.slab[data-floor="${floor}"]`),
      W = () => slab.clientWidth,
      z = innerWidth < 900 ? 92 : 132,
      s = new Sprite('assets/tobi/crew.webp', 8, 8, z),
      b = el('button', 'bod'),
      say = el('span', 'mut', line);
    s.e.classList.add('in');
    b.setAttribute('aria-label', `A small librarian. ${line}`);
    b.append(s.e, say);
    slab.append(b);
    speak(say, act === 'read' ? 8 : 70);
    let x = at * W(),
      dir = speed ? (at > 0.5 ? -1 : 1) : at > 0.5 ? -1 : 1,
      up = 0,
      v = 0,
      glad = 0,
      turn = new Spring(dir, 160, 15);
    const seed = hash(floor, at) * 9;
    const draw = (t, dt) => {
      const a = glad > 0 ? ACT.cheer : ACT[act];
      if (glad > 0) glad -= dt;
      if (v || up) {
        v -= 1500 * dt;
        up = Math.max(0, up + v * dt);
        if (!up) v = 0;
      }
      if (speed && glad <= 0) {
        x += dir * speed * dt;
        if (x < z * 0.1) {
          dir = 1;
          turn.to = 1;
        }
        if (x > W() - z * 1.1) {
          dir = -1;
          turn.to = -1;
        }
      } else x = Math.min(x, W() - z);
      turn.step(dt);
      s.show(a[0], glad > 0 ? t * a[2] : speed ? (x * dir) / (z * 0.075) + 800 : t * a[2] + seed, 8);
      const k = turn.x;
      b.style.transform = `translate(${x.toFixed(1)}px,${(-up).toFixed(1)}px)`;
      s.e.style.transform = `translateY(${(z * (1 - a[1])).toFixed(1)}px) scaleX(${Math.abs(k) < 0.1 ? 0.1 : k.toFixed(2)})`;
      say.classList.toggle('on', glad > 0);
    };
    b.onclick = () => {
      glad = 1.5;
      v = 420;
      snd.pop(act === 'read' ? 6 : 72, (x / W()) * 2 - 1);
      if (calm) {
        say.classList.add('on');
        setTimeout(() => say.classList.remove('on'), 1600);
      }
    };
    if (calm) {
      draw(0, 0);
      glad = 0;
    } else seen(slab, draw, { margin: '160px' });
  }
}

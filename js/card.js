// A library card on a lanyard. It hangs from the floor above and you can throw it about.
import { BOOKS } from './books.js';
import { $, $$, el, cl, lerp, calm, hash, seen, once, voice, Spring } from './util.js';
import { S, save, watch } from './state.js';
import { font } from './story/paper.js';
import { keep } from './keep.js';
import { cut, pic } from './cut.js';
import { snd } from './sound.js';
export const FACES = [
  ['swan3', 'Swallow', '#8fd8c4'],
  ['rabbit0', 'Rabbit', '#e2261f'],
  ['cow18', 'Cow', '#ffc21c'],
  ['beetle2', 'Beetle', '#8be36a'],
  ['octopus17', 'Octopus', '#ff6b4a'],
  ['horse14', 'Horse', '#f4a3b8'],
  ['parrot8', 'Parrot', '#4fd08a'],
  ['elephant2', 'Elephant', '#7fa4ff'],
  ['monkey6', 'Monkey', '#ffc21c'],
  ['tiger0', 'Tiger', '#ff8a1c'],
  ['hare12', 'Hatter', '#39b7a8'],
  ['queen15', 'Queen', '#ffd84a'],
  ['lion5', 'Lion', '#fbf6ea'],
];
const LOUD = [...BOOKS].sort((a, b) => a.s - b.s),
  near = (v) => LOUD.reduce((a, b) => (Math.abs(b.s - v) < Math.abs(a.s - v) ? b : a)),
  INK = '#0a1512',
  PAPER = '#fbf6ea',
  W = 760,
  H = 1120;
const say = (v) => (v < 12 ? 'A whisper' : v < 32 ? 'A murmur' : v < 55 ? 'Ordinary talking' : v < 80 ? 'Loud' : 'Shouting');
const round = (x, a, b, w, h, r) => {
    x.beginPath();
    x.roundRect(a, b, w, h, r);
  },
  slot = (x) => {
    x.globalCompositeOperation = 'destination-out';
    round(x, W / 2 - 74, 34, 148, 30, 15);
    x.fill();
    x.globalCompositeOperation = 'source-over';
  };
function mark(x, a, y, px, col) {
  const w = [170, 260, 360, 480, 650, 780, 900],
    s = [70, 76, 82, 90, 102, 112, 125];
  x.fillStyle = col;
  [...'Shhhout'].forEach((c, i) => {
    x.font = font(px, w[i], s[i]);
    x.fillText(c, a, y);
    a += x.measureText(c).width - px * 0.02;
  });
}
export async function front(x, o) {
  const [n, , bg] = FACES[o.face],
    im = await cut(n);
  x.clearRect(0, 0, W, H);
  round(x, 0, 0, W, H, 44);
  x.fillStyle = PAPER;
  x.fill();
  mark(x, 46, 142, 62, INK);
  x.font = font(30, 560, 100);
  x.textAlign = 'right';
  x.fillStyle = INK;
  x.fillText('Library card', W - 48, 140);
  x.textAlign = 'left';
  const X = 46,
    Y = 172,
    w = W - 92,
    h = 560;
  x.save();
  round(x, X, Y, w, h, 14);
  x.clip();
  x.fillStyle = bg;
  x.fillRect(X, Y, w, h);
  x.fillStyle = 'rgba(0,0,0,.10)';
  for (let i = 0; i < 28; i += 2) {
    const a = (i * Math.PI) / 14,
      b = ((i + 1) * Math.PI) / 14;
    x.beginPath();
    x.moveTo(W / 2, Y + h * 0.62);
    x.lineTo(W / 2 + Math.cos(a) * 900, Y + h * 0.62 + Math.sin(a) * 900);
    x.lineTo(W / 2 + Math.cos(b) * 900, Y + h * 0.62 + Math.sin(b) * 900);
    x.fill();
  }
  x.restore();
  const k = Math.min((w - 40) / im.width, (h + 34) / im.height),
    iw = im.width * k,
    ih = im.height * k;
  x.save();
  x.shadowColor = 'rgba(0,0,0,.45)';
  x.shadowBlur = 18;
  x.shadowOffsetY = 12;
  x.drawImage(im, W / 2 - iw / 2, Y + h - ih + 14, iw, ih);
  x.restore();
  const v = voice(o.loud),
    name = o.name.trim() || 'Your name';
  let px = 132;
  do {
    px -= 3;
    x.font = font(px, v.wt, v.st);
  } while (x.measureText(name).width > w && px > 34);
  x.fillStyle = INK;
  x.globalAlpha = o.name.trim() ? 1 : 0.55;
  x.fillText(name, X - px * 0.04, Y + h + 34 + Math.max(px * 0.82, 74));
  x.globalAlpha = 1;
  x.font = font(31, 480, 100);
  const b = near(o.loud);
  x.fillText(`Reads as loud as ${b.t}`, X, Y + h + 196);
  const N = 74,
    y = H - 82;
  x.fillStyle = '#e2261f';
  let s = 7;
  for (const c of name) s = (s * 31 + c.charCodeAt()) % 9973;
  for (let i = 0; i < N; i++) {
    const q = 0.18 + 0.82 * hash(i, s) ** 1.6,
      z = 6 + (o.loud / 100) ** 0.8 * 104 * q;
    x.fillRect(X + (i * w) / N, y - z / 2, (w / N) * 0.6, z);
  }
  slot(x);
}
export async function back(x, o) {
  const sheet = await pic('assets/plates/thumbs.webp');
  x.clearRect(0, 0, W, H);
  round(x, 0, 0, W, H, 44);
  x.fillStyle = '#ffc21c';
  x.fill();
  x.fillStyle = INK;
  x.font = font(66, 880, 118);
  x.fillText('Stamps', 44, 148);
  x.font = font(30, 560, 100);
  x.textAlign = 'right';
  x.fillText(`${o.done.length} of 32`, W - 48, 144);
  x.textAlign = 'center';
  x.lineWidth = 3;
  LOUD.forEach((b, i) => {
    const c = i % 5,
      r = (i / 5) | 0,
      X = 46 + 67 + c * 133.6,
      Y = 262 + r * 129,
      d = o.done.indexOf(b.id);
    if (d < 0) {
      x.strokeStyle = 'rgba(10,21,18,.55)';
      x.setLineDash([7, 8]);
      x.beginPath();
      x.arc(X, Y, 51, 0, 7);
      x.stroke();
      x.setLineDash([]);
      x.fillStyle = 'rgba(10,21,18,.75)';
      const v = voice(b.s);
      x.font = font(34, v.wt, v.st);
      x.fillText(b.s, X, Y + 12);
      return;
    }
    if (o.wet === b.id) return;
    stamp(x, b, X, Y, sheet);
  });
  slot(x);
  x.textAlign = 'left';
}
function stamp(x, b, X, Y, sheet) {
  const n = BOOKS.indexOf(b),
    c = document.createElement('canvas');
  c.width = c.height = 220;
  const q = c.getContext('2d');
  q.drawImage(sheet, (n % 8) * 220, (n >> 3) * 220, 220, 220, 0, 0, 220, 220);
  q.globalCompositeOperation = 'saturation';
  q.fillStyle = '#888';
  q.fillRect(0, 0, 220, 220);
  q.globalCompositeOperation = 'screen';
  q.fillStyle = ['#a01218', '#17389a', '#0d5c40', '#5a2596'][n % 4];
  q.fillRect(0, 0, 220, 220);
  x.save();
  x.translate(X, Y);
  x.rotate((hash(n, 4) - 0.5) * 0.7);
  x.globalCompositeOperation = 'multiply';
  x.beginPath();
  x.arc(0, 0, 47, 0, 7);
  x.save();
  x.clip();
  x.drawImage(c, -50, -50, 100, 100);
  x.restore();
  x.strokeStyle = q.fillStyle;
  x.lineWidth = 7;
  x.beginPath();
  x.arc(0, 0, 53, 0, 7);
  x.stroke();
  x.restore();
}
export function card({ go, open }) {
  const sec = $('#card');
  sec.innerHTML = `<div class="wrap cgrid"><div class="ctext"><h2 id="h4" data-swell="1,116">Get a card.</h2><p class="lede">No queue and no email address. It’s kept in this browser and nowhere else.</p><form id="cform"><label class="nm">Your name<input id="cname" maxlength="22" autocomplete="given-name" enterkeyhint="done"></label><fieldset class="fc"><legend>Your picture</legend><div></div></fieldset><div class="vol"><label for="cloud">How loud do you read?</label><div class="fader"><div class="grv" aria-hidden="true"></div><input id="cloud" type="range" min="1" max="100"></div><p role="status"></p></div><div class="cdo"><button type="button" class="btn y" id="csave">Save my card</button><button type="button" class="btn o" id="cflip">See the stamps</button><p class="ok" role="status"></p></div></form></div><div class="hang"><svg class="lan" aria-hidden="true"><path class="a"/><path class="b" id="lanp"/><text dy="4.5"><textPath href="#lanp">${'SHHHOUT\u2002\u2002'.repeat(16)}</textPath></text><g class="clip"><rect x="-17" y="-70" width="34" height="13" rx="4"/><rect x="-5" y="-58" width="10" height="12"/><path d="M-10-46h20l3 14V-2a5 5 0 0 1-5 5H-8a5 5 0 0 1-5-5v-30z"/><path class="sh" d="M-5-38h10v26H-5z"/></g></svg><div class="ccard" tabindex="0" role="button"><div class="sp3"><canvas class="fr" width="${W}" height="${H}"></canvas><canvas class="bk3" width="${W}" height="${H}"></canvas></div></div><div class="note n1" aria-hidden="true">throw it about</div><div class="note n2" aria-hidden="true">tap to turn it over</div></div></div>`;
  S.vol ??= 50;
  const f = $('.fr', sec).getContext('2d'),
    k = $('.bk3', sec).getContext('2d'),
    hang = $('.hang', sec),
    box = $('.ccard', sec),
    spin = $('.sp3', sec),
    nm = $('#cname'),
    vol = $('#cloud'),
    out = $('.vol p', sec),
    ok = $('.ok', sec);
  let wet = null,
    turned = false,
    job = 0;
  const o = () => ({ name: S.name, face: S.face, loud: S.vol, done: S.done, wet });
  let dirty = false;
  async function paint() {
    if (dirty) return;
    dirty = true;
    await document.fonts.ready;
    dirty = false;
    const my = ++job;
    const c = document.createElement('canvas'),
      d = document.createElement('canvas');
    c.width = d.width = W;
    c.height = d.height = H;
    await Promise.all([front(c.getContext('2d'), o()), back(d.getContext('2d'), o())]);
    if (my !== job) return;
    f.clearRect(0, 0, W, H);
    f.drawImage(c, 0, 0);
    k.clearRect(0, 0, W, H);
    k.drawImage(d, 0, 0);
    box.setAttribute(
      'aria-label',
      `Library card. ${S.name || 'No name yet'}, ${FACES[S.face][1]}, reads as loud as ${near(S.vol).t}. ${S.done.length} of 32 stamps. Press to turn it over.`,
    );
  }
  const g = $('.grv', sec),
    bars = Array.from({ length: 40 }, (_, i) => {
      const b = el('i');
      b.style.height = `${8 + 92 * (i / 39) ** 1.3}%`;
      g.append(b);
      return b;
    });
  const grid = $('.fc div', sec);
  FACES.forEach(([, t], i) => {
    const l = el('label'),
      r = el('input'),
      p = el('i');
    r.type = 'radio';
    r.name = 'face';
    r.id = 'face' + i;
    r.checked = i === S.face;
    r.setAttribute('aria-label', t);
    p.style.backgroundPosition = `${(i / (FACES.length - 1)) * 100}% 0`;
    l.title = t;
    l.append(r, p);
    r.onchange = () => {
      S.face = i;
      save(true);
      paint();
      kick(9);
      snd.tick();
    };
    grid.append(l);
  });
  nm.value = S.name;
  nm.oninput = () => {
    S.name = nm.value;
    save(true);
    paint();
  };
  nm.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      nm.blur();
    }
  };
  const words = () => {
    const b = near(S.vol),
      a = el('button', '', b.t);
    a.type = 'button';
    a.onclick = () => open(b, a);
    out.replaceChildren(`${say(S.vol)}. About as loud as `, a, '.');
    vol.setAttribute('aria-valuetext', `${S.vol} out of 100. ${say(S.vol)}`);
    bars.forEach((b, i) => b.classList.toggle('on', i / 39 <= S.vol / 100));
    nm.style.fontWeight = voice(S.vol).wt;
    nm.style.fontStretch = voice(S.vol).st + '%';
  };
  vol.value = S.vol;
  let pv = S.vol;
  vol.oninput = () => {
    S.vol = +vol.value;
    save(true);
    words();
    paint();
    if (Math.abs(S.vol - pv) > 5) {
      kick(S.vol * 0.22);
      snd.pop(S.vol, 0.4);
      pv = S.vol;
    }
  };
  words();
  $('#csave').onclick = async () => {
    const c = document.createElement('canvas');
    c.width = W * 2 + 120;
    c.height = H + 80;
    const x = c.getContext('2d');
    x.fillStyle = '#2450d6';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(f.canvas, 40, 40);
    x.drawImage(k.canvas, W + 80, 40);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    ok.textContent = await keep(
      blob,
      `shhhout-card${
        S.name
          ? '-' +
            S.name
              .trim()
              .toLowerCase()
              .replace(/[^\p{L}\p{N}]+/gu, '-')
          : ''
      }.png`,
    );
  };
  const flip = (v) => {
    turned = v ?? !turned;
    $('#cflip').textContent = turned ? 'See the front' : 'See the stamps';
    tw.to = turned ? 180 : 0;
    tw.v += turned ? 240 : -240;
    snd.page();
    if (calm) {
      tw.x = tw.to;
      draw(0);
    }
  };
  $('#cflip').onclick = () => flip();
  // ---- the lanyard: a chain of points, with the card as the heavy one at the end
  const N = 13,
    P = Array.from({ length: N + 1 }, () => ({ x: 0, y: 0, a: 0, b: 0 })),
    tw = new Spring(0, 42, 4.6);
  let CW = 0,
    CH = 0,
    ax = 0,
    rope = 0,
    hold = null,
    live = false,
    land = 0;
  const L = $('.lan', sec),
    pa = $('.a', L),
    pb = $('.b', L),
    clip = $('.clip', L);
  function lay(reset) {
    const w = hang.clientWidth,
      h = hang.clientHeight;
    CW = box.offsetWidth;
    CH = box.offsetHeight;
    ax = w * 0.5;
    rope = cl(h - CH - 100, 84, 330);
    L.setAttribute('width', w);
    L.setAttribute('height', h);
    if (reset)
      P.forEach((p, i) => {
        p.x = p.a = ax + (i ? (i / N) * 46 : 0);
        p.y = p.b = calm ? (Math.min(i, N - 1) / (N - 1)) * rope + (i === N ? CH * 0.5 : 0) - 40 : -CH - 160 + i * 6;
        if (calm) p.x = p.a = ax;
      });
  }
  function step(h) {
    const seg = (rope + 40) / (N - 1);
    for (let i = 1; i <= N; i++) {
      const p = P[i],
        vx = (p.x - p.a) * 0.9965,
        vy = (p.y - p.b) * 0.9965;
      p.a = p.x;
      p.b = p.y;
      if (i === N && hold) {
        const tx = hold.x,
          ty = hold.y;
        p.x += (tx - p.x) * 0.3;
        p.y += (ty - p.y) * 0.3;
        continue;
      }
      p.x += vx;
      p.y += vy + 2900 * h * h;
    }
    for (let q = 0; q < 18; q++) {
      P[0].x = ax;
      P[0].y = -40;
      for (let i = 0; i < N; i++) {
        const a = P[i],
          b = P[i + 1],
          len = i === N - 1 ? CH * 0.5 : seg,
          dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 1,
          e = (d - len) / d;
        if (i < N - 1 && d < len) continue;
        const wa = i ? 1 : 0,
          wb = i === N - 1 ? 0.06 : 1,
          s = wa + wb;
        a.x += (dx * e * wa) / s;
        a.y += (dy * e * wa) / s;
        b.x -= (dx * e * wb) / s;
        b.y -= (dy * e * wb) / s;
      }
    }
  }
  function draw(dt) {
    const c = P[N - 1],
      m = P[N],
      an = Math.atan2(m.y - c.y, m.x - c.x) - Math.PI / 2,
      vx = ((m.x - m.a) / (dt || 1)) * (dt ? 1 : 0);
    tw.v += cl(vx, -900, 900) * 0.012;
    tw.step(dt);
    let d = `M${P[0].x} ${P[0].y}`;
    for (let i = 1; i < N - 1; i++)
      d += `Q${P[i].x.toFixed(1)} ${P[i].y.toFixed(1)} ${((P[i].x + P[i + 1].x) / 2).toFixed(1)} ${((P[i].y + P[i + 1].y) / 2).toFixed(1)}`;
    d += `L${(c.x + Math.sin(an) * 62).toFixed(1)} ${(c.y - Math.cos(an) * 62).toFixed(1)}`;
    pa.setAttribute('d', d);
    pb.setAttribute('d', d);
    clip.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(an * 57.3).toFixed(1)})`);
    box.style.transform = `translate(${(c.x - CW / 2).toFixed(1)}px,${(c.y - CH * 0.035).toFixed(1)}px) rotate(${(an * 57.3).toFixed(2)}deg)`;
    spin.style.transform = `rotateY(${tw.x.toFixed(1)}deg)`;
  }
  const kick = (v) => {
    P[N].a -= v * 0.5;
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const r = hang.getBoundingClientRect(),
      ox = e.clientX - r.left - P[N].x,
      oy = e.clientY - r.top - P[N].y;
    let far = 0,
      mv;
    const sx = e.clientX,
      sy = e.clientY;
    box.setPointerCapture(e.pointerId);
    box.addEventListener(
      'pointermove',
      (mv = (v) => {
        far = Math.max(far, Math.hypot(v.clientX - sx, v.clientY - sy));
        if (far < 5) return;
        const q = hang.getBoundingClientRect();
        let x = v.clientX - q.left - ox - ax,
          y = v.clientY - q.top - oy + 40;
        const R = (rope + 40 + CH * 0.5) * 1.04,
          d = Math.hypot(x, y);
        if (d > R) {
          x *= R / d;
          y *= R / d;
        }
        hold = { x: ax + x, y: y - 40 };
        box.classList.add('up');
        if (calm) {
          P[N].x = hold.x;
          P[N].y = hold.y;
          for (let i = 0; i < 30; i++) step(0.008);
          draw(0);
        }
      }),
    );
    const up = () => {
      box.removeEventListener('pointermove', mv);
      box.classList.remove('up');
      hold = null;
      if (far < 5) flip();
      if (calm) {
        lay(true);
        draw(0);
      }
    };
    box.addEventListener('pointerup', up, { once: true });
    box.addEventListener('pointercancel', up, { once: true });
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flip();
    }
  });
  // finishing a book brings you down here for the stamp
  document.addEventListener('stamped', async (e) => {
    wet = e.detail;
    await paint();
    go('#card');
    await new Promise((r) => setTimeout(r, calm ? 0 : 1500));
    if (!turned) flip(true);
    await new Promise((r) => setTimeout(r, calm ? 0 : 900));
    const s = el('div', 'stamper'),
      b = LOUD.findIndex((q) => q.id === wet),
      X = ((46 + 67 + (b % 5) * 133.6) / W) * 100,
      Y = ((262 + ((b / 5) | 0) * 129) / H) * 100;
    s.style.cssText = `right:${X}%;top:${Y}%`;
    s.innerHTML =
      '<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M44 8a16 16 0 0 1 32 0c0 22-9 30-9 62h-14c0-32-9-40-9-62z" fill="#a8602c" stroke="#3a1c08" stroke-width="5"/><rect x="18" y="70" width="84" height="36" rx="8" fill="#7a3e16" stroke="#3a1c08" stroke-width="5"/><rect x="12" y="106" width="96" height="20" rx="4" fill="#e2261f" stroke="#3a1c08" stroke-width="5"/></svg>';
    const hit = () => {
      wet = null;
      paint();
      snd.thud(1);
      kick(16);
      P[N].b -= 14;
    };
    if (calm) {
      hit();
      return;
    }
    $('.bk3', sec).after(s);
    const down = s.animate(
      [
        { transform: 'translate(50%,-190%) rotate(16deg)', opacity: 0 },
        { transform: 'translate(50%,-150%) rotate(8deg)', opacity: 1, offset: 0.35 },
        { transform: 'translate(50%,-72%)', offset: 0.55 },
        { transform: 'translate(50%,-72%)', offset: 0.7 },
        { transform: 'translate(50%,-230%) rotate(-14deg)', opacity: 0 },
      ],
      { duration: 1000, easing: 'cubic-bezier(.5,0,.5,1)' },
    );
    setTimeout(hit, 530);
    await down.finished.catch(() => {});
    s.remove();
  });
  watch(paint);
  lay(true);
  if (calm) {
    for (let i = 0; i < 200; i++) step(0.008);
    draw(0);
    addEventListener('resize', () => {
      lay(true);
      draw(0);
    });
    return;
  }
  let acc = 0;
  new ResizeObserver(() => {
    const was = CH;
    lay(!was);
  }).observe(hang);
  once(
    hang,
    () => {
      live = true;
      lay(true);
    },
    0.2,
  );
  seen(hang, (t, dt) => {
    if (!live) return;
    acc = Math.min(0.05, acc + dt);
    while (acc > 0.008) {
      step(0.008);
      acc -= 0.008;
    }
    draw(dt);
  });
}

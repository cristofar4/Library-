// Text a book. A phone the size of a wardrobe, looked after by very small librarians.
import { BOOKS } from './books.js';
import { $, $$, el, cl, lerp, calm, hash, seen, once, every, voice, speak, bare, Sprite, Spring } from './util.js';
import { by, S, save } from './state.js';
import { index, ask, shout, hush, last, spot, loud, dots } from './ask.js';
import { text } from './reader.js';
import { snd } from './sound.js';
// a good first question for every book, and the line it answers with
export const FIRST = {
  'moby-dick': ['Seen any whales lately?', 'There she blows!—there she blows! A hump like a snow-hill! It is Moby Dick!'],
  leagues: ['Are you civilised?', 'I am not what you call a civilised man!'],
  'treasure-island': ['Where’s the treasure?', 'Hang the treasure!'],
  frankenstein: [
    'Are you a monster?',
    'Was I, then, a monster, a blot upon the earth, from which all men fled and whom all men disowned?',
  ],
  dracula: ['Do you like garlic?', 'I never liked garlic before, but to-night it is delightful!'],
  'jane-eyre': ['Do you feel trapped?', 'I am no bird; and no net ensnares me'],
  'secret-garden': ['Where’s the key?', 'Perhaps it is the key to the garden!'],
  alice: [
    'Who are you?',
    'I—I hardly know, sir, just at present—at least I know who I was when I got up this morning, but I think I must have been changed several times since then.',
  ],
  'war-of-the-worlds': ['Is it safe to go out?', 'They are coming!'],
  'time-machine': ['What’s the future like?', 'But to me the future is still black and blank'],
  'earth-to-moon': ['How big is this gun?', 'nine hundred feet.'],
  kwaidan: ['Do you believe in ghosts?', 'If your angry ghost can help you to do that, some of us may be frightened...'],
  'book-of-tea': ['One cup or two?', 'The first cup moistens my lips and throat, the second cup breaks my loneliness'],
  'dorian-gray': ['Do you ever get old?', 'I would give my soul for that!'],
  gatsby: ['Coming to the party?', 'And I like large parties. They’re so intimate.'],
  metamorphosis: [
    'How did you sleep?',
    'One morning, when Gregor Samsa woke from troubled dreams, he found himself transformed in his bed into a horrible vermin.',
  ],
  'sleepy-hollow': [
    'Have you lost your head?',
    'the head, which should have rested on his shoulders, was carried before him on the pommel of his saddle!',
  ],
  midsummer: ['Are you dreaming?', 'I have had a dream, past the wit of man to say what dream it was.'],
  souls: ['What’s the real question?', 'How does it feel to be a problem?'],
  'call-of-the-wild': ['Good dog?', 'Be a good dog and all ’ll go well and the goose hang high.'],
  'arabian-nights': ['Can I make a wish?', 'What wouldst thou with me?'],
  'pride-prejudice': [
    'Married or single?',
    'Oh, single, my dear, to be sure! A single man of large fortune; four or five thousand a year.',
  ],
  sherlock: ['Got any clues yet?', 'It is a capital mistake to theorise before one has data.'],
  'wind-willows': ['Shall we take the boat?', 'half so much worth doing as simply messing about in boats.'],
  'peter-rabbit': ['What’s for supper?', 'bread and milk and blackberries for supper.'],
  oz: ['Where to?', 'Take me home to Aunt Em!'],
  pinocchio: ['Are you lying?', 'There are two kinds of lies, lies with short legs and lies with long noses.'],
  'peter-pan': ['How do I fly?', 'You just think lovely wonderful thoughts'],
  'jungle-book': ['Are you hungry?', 'My kill shall be thy kill if ever thou art hungry, O Kaa.'],
  grimm: ['What a big mouth you have.', 'The better to eat you with!'],
  andersen: ['What’s he wearing?', 'But the Emperor has nothing at all on!'],
  'velveteen-rabbit': ['Are you real?', 'Real isn’t how you are made'],
};
const NTH = Object.fromEntries(BOOKS.map((b, i) => [b.id, i]));
// one square portrait out of the sheet
export function face(b, size, cls = 'face0') {
  const i = NTH[b.id],
    e = el('i', cls);
  e.setAttribute('aria-hidden', 'true');
  e.style.cssText = `--fx:${i % 8};--fy:${i >> 3};width:${size}px;height:${size}px;background:url(assets/plates/thumbs.webp) ${-(i % 8) * size}px ${-(i >> 3) * size}px/${size * 8}px ${size * 4}px`;
  return e;
}
// speech balloons: dashed for a whisper, round for talking, spiky for a shout
export function balloon(w, h, v, seed, tail) {
  const r = Math.min(20, h / 2),
    P = [],
    amp = [0, 0, 6, 13][v],
    step = [9, 9, 17, 21][v],
    at = (d) => {
      const W = w - 2 * r,
        H = h - 2 * r,
        q = (Math.PI * r) / 2,
        L = [
          [W, (d) => [r + d, 0, 0, -1]],
          [
            q,
            (d) => {
              const a = -Math.PI / 2 + d / r;
              return [w - r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
            },
          ],
          [H, (d) => [w, r + d, 1, 0]],
          [
            q,
            (d) => {
              const a = d / r;
              return [w - r + Math.cos(a) * r, h - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
            },
          ],
          [W, (d) => [w - r - d, h, 0, 1]],
          [
            q,
            (d) => {
              const a = Math.PI / 2 + d / r;
              return [r + Math.cos(a) * r, h - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
            },
          ],
          [H, (d) => [0, h - r - d, -1, 0]],
          [
            q,
            (d) => {
              const a = Math.PI + d / r;
              return [r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)];
            },
          ],
        ];
      for (const [l, f] of L) {
        if (d <= l) return f(d);
        d -= l;
      }
      return L[0][1](0);
    };
  const per = 2 * (w + h - 4 * r) + 2 * Math.PI * r,
    n = Math.max(12, Math.round(per / step / 2) * 2),
    base = 2 * (w - 2 * r) + (h - 2 * r) + Math.PI * r; // the tail sits bottom left, or bottom right for you
  for (let i = 0; i < n; i++) {
    const d = (per * i) / n,
      [x, y, a, b] = at(d),
      k = amp ? (i % 2 ? amp * (0.55 + 0.75 * hash(i, seed)) : -amp * 0.28) : 0;
    P.push([x + a * k, y + b * k]);
  }
  let p = 'M' + P.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
  const tx = tail > 0 ? w - r - 6 : r + 6,
    s = tail;
  p += `M${tx + 9} ${h - 4}L${tx + s * 15} ${h + 15}L${tx - 9} ${h - 4}Z`;
  return p;
}
const NS = 'http://www.w3.org/2000/svg';
export function inbox({ read, open }) {
  const sec = $('#inbox');
  sec.innerHTML = `<div class="wrap ih"><h2 id="h2" data-swell="4,110">Text a book.</h2><p class="lede">Ask it anything. Every answer is a real line from that book, word for word.</p></div><div class="floor1"><div class="wall" aria-hidden="true"></div><svg class="tow" aria-hidden="true"><path/></svg><svg class="ladder" viewBox="0 0 90 620" preserveAspectRatio="none" aria-hidden="true"><path d="M14 6v612M76 6v612"/><path class="r" d="${Array.from({ length: 15 }, (_, i) => `M14 ${30 + i * 41}h62`).join('')}"/></svg><div class="phone"><div class="glass"><div class="chat"><header><button class="bk" aria-label="All the books"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><span class="av"></span><div class="who"><h3></h3><p></p></div><button class="op">Open</button></header><ol class="log" aria-live="polite" tabindex="0" aria-label="Messages"></ol><div class="quick"></div><form><input maxlength="90" autocomplete="off" enterkeyhint="send"><button class="send" aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 11l7-7 7 7"/></svg></button></form></div><div class="people" hidden><h3>Who do you want to text?</h3><ul></ul></div></div></div></div>`;
  const floor = $('.floor1', sec),
    wall = $('.wall', sec),
    phone = $('.phone', sec),
    log = $('.log', sec),
    quick = $('.quick', sec),
    form = $('form', sec),
    inp = $('input', form),
    people = $('.people', sec),
    chat = $('.chat', sec),
    tow = $('.tow path', sec);
  const store = (S.chats ??= {}),
    ready = {},
    used = {};
  let b,
    token = 0;
  // ---- the wall of tiles
  const order = [
      7, 25, 0, 4, 14, 22, 26, 28, 3, 30, 24, 12, 2, 31, 13, 5, 6, 27, 15, 21, 8, 23, 10, 17, 19, 9, 1, 29, 11, 20, 16, 18,
    ],
    cols = [[], [], [], [], []];
  order.slice(0, 27).forEach((n, i) => cols[i % 5].push([BOOKS[n], (i * 7 + ((i / 5) | 0) * 3) % 5]));
  const tile = (b, kind) => {
    const t = el('button', 'tile');
    t.type = 'button';
    t.tabIndex = -1;
    const nm = el('b', '', b.t);
    if (kind === 0) {
      t.classList.add('pic');
      const im = face(b, 250);
      t.append(im);
      const f = el('div', 'ft');
      f.append(nm, el('span', '', `${b.ex.toLocaleString('en')} exclamation ${b.ex === 1 ? 'mark' : 'marks'}`));
      t.append(f);
    } else {
      const d = el('div');
      d.append(nm, el('span', '', kind === 3 ? `${b.a}, ${b.y}` : bare(FIRST[b.id][1])));
      t.append(face(b, 58), d);
    }
    t.onclick = () => {
      talk(b);
      snd.tick();
    };
    t.b = b;
    return t;
  };
  const strips = cols.map((c, i) => {
    const s = el('div', 'colm');
    c.forEach(([b, n]) => s.append(tile(b, n)));
    wall.append(s);
    return { s, y: new Spring(calm ? 0 : 900 + i * 90, 38, 9.5), d: i % 2 ? 1 : -1 };
  });
  // ---- the list inside the phone, for fingers and keyboards
  const ul = $('ul', people);
  [...BOOKS]
    .sort((a, b) => a.t.replace(/^The /, '').localeCompare(b.t.replace(/^The /, '')))
    .forEach((b) => {
      const li = el('li'),
        t = el('button');
      t.type = 'button';
      const d = el('div');
      d.append(el('b', '', b.t), el('span', '', bare(FIRST[b.id][1])));
      t.append(face(b, 50), d);
      t.onclick = () => talk(b, true);
      li.append(t);
      ul.append(li);
    });
  $('.bk', sec).onclick = () => {
    people.hidden = false;
    chat.inert = true;
    if (!calm)
      people.animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], {
        duration: 320,
        easing: 'cubic-bezier(.16,1,.3,1)',
      });
    $('button', people).focus({ preventScroll: true });
  };
  $('.op', sec).onclick = (e) => open(b, e.currentTarget);
  // ---- messages
  const need = (id) =>
    (ready[id] ??= text(id)
      .then(index)
      .catch((e) => {
        delete ready[id];
        throw e;
      }));
  function put(m, live) {
    const li = el('li', m.me ? 'me' : 'it v' + m.v),
      box = el('div', 'bal'),
      p = el('p');
    if (m.sys) {
      li.className = 'sys';
      li.textContent = m.t;
      log.append(li);
      return li;
    }
    const src = m.t;
    if (m.w?.length) {
      const re = new RegExp(`([A-Za-z’'-]+)`, 'g');
      let i = 0;
      for (const q of src.matchAll(re)) {
        const k = q[0].toLowerCase().replace(/’/g, "'");
        if (m.w.some((w) => k.startsWith(w) && k.length < w.length + 5)) {
          p.append(src.slice(i, q.index), el('mark', '', q[0]));
          i = q.index + q[0].length;
        }
      }
      p.append(src.slice(i));
    } else p.textContent = src;
    if (!m.me) speak(p, [6, 44, 80, 104][m.v]);
    const svg = document.createElementNS(NS, 'svg'),
      path = document.createElementNS(NS, 'path');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(path);
    box.append(svg, p);
    li.append(box);
    if (!m.me) {
      li.style.setProperty('--k', b.k);
      if (m.p != null) {
        const a = el('button', 'from', `${Math.round(m.at * 100)}% through. Read from here`);
        a.onclick = () => read(b, a, m.p);
        li.append(a);
      }
      if (m.hide) {
        li.classList.add('hid');
        p.setAttribute('aria-hidden', 'true');
        const q = el('button', 'peel', 'Spoiler. Peel it off');
        q.onclick = () => {
          m.hide = 0;
          save(true);
          snd.page();
          p.removeAttribute('aria-hidden');
          const go = () => {
            li.classList.remove('hid');
            q.remove();
          };
          calm
            ? go()
            : q
                .animate([{ transform: 'none' }, { transform: 'translate(60%,120%) rotate(34deg)', opacity: 0 }], {
                  duration: 380,
                  easing: 'ease-in',
                })
                .finished.then(go);
        };
        box.append(q);
      }
    }
    log.append(li);
    const w = box.offsetWidth,
      h = box.offsetHeight;
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    path.setAttribute('d', balloon(w, h, m.me ? 1 : m.v, src.length, m.me ? 1 : -1));
    down(live);
    if (live && !calm) {
      if (m.me)
        box.animate([{ transform: 'translateY(60px) scale(.5)' }, { transform: 'none' }], {
          duration: 320,
          easing: 'cubic-bezier(.3,1.4,.5,1)',
        });
      else if (m.v === 3) {
        box.animate(
          [
            { transform: 'scale(.1) rotate(-10deg)' },
            { transform: 'scale(1.18) rotate(3deg)', offset: 0.55 },
            { transform: 'none' },
          ],
          { duration: 380, easing: 'cubic-bezier(.3,1,.4,1)' },
        );
        jolt = 1;
      } else if (m.v === 0) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 });
      else haul(li, box);
    }
    return li;
  }
  // the talk slides up to make room
  let sink = null;
  const down = (ease) => {
    if (!ease || calm) {
      sink?.();
      sink = null;
      log.scrollTop = 1e6;
      return;
    }
    if (sink) return;
    let y = log.scrollTop;
    sink = every((t, dt) => {
      const d = log.scrollHeight - log.clientHeight - y;
      y += d * (1 - Math.exp(-dt * 15));
      log.scrollTop = y;
      if (d < 0.7) {
        sink();
        sink = null;
        log.scrollTop = 1e6;
      }
    });
  };
  // an ordinary reply is dragged in on a rope
  function haul(li, box) {
    const s = new Sprite('assets/tobi/crew.webp', 8, 8, 74, 'hl'),
      rope = el('i', 'rp'),
      W = li.clientWidth;
    li.append(s.e, rope);
    const w = box.offsetWidth,
      h = box.offsetHeight,
      y = h - 66,
      T = 1150,
      t0 = performance.now();
    s.e.style.top = y + 'px';
    rope.style.top = y + 41 + 'px';
    const pull = () => {
      const k = cl((performance.now() - t0) / T),
        e = k < 0.12 ? 0 : 1 - (1 - (k - 0.12) / 0.88) ** 1.7,
        x = lerp(-w - 40, 0, e),
        m = x + w + 34 + k * 46;
      box.style.transform = `translateX(${x}px)`;
      s.show(1, k * 15, 8);
      s.e.style.transform = `translateX(${m}px)`;
      rope.style.transform = `translateX(${x + w - 4}px)`;
      rope.style.width = Math.max(0, m - x - w + 24) + 'px';
      if (k === 1) {
        off();
        box.style.transform = '';
        rope.remove();
        const run = every((t, dt) => {
          hx += 330 * dt;
          s.show(1, hx / 12, 8);
          s.e.style.transform = `translateX(${m + hx}px)`;
          if (m + hx > W + 60) {
            run();
            s.e.remove();
          }
        });
        let hx = 0;
      }
    };
    pull();
    const off = every(pull);
  }
  function chips() {
    quick.replaceChildren();
    const mine = store[b.id] || [];
    const add = (t, f) => {
      const q = el('button', '', t);
      q.type = 'button';
      q.onclick = () => {
        snd.tick();
        f();
      };
      quick.append(q);
    };
    if (!mine.some((m) => m.me && m.t === FIRST[b.id][0])) add(FIRST[b.id][0], () => send(FIRST[b.id][0]));
    add('Say something loud', () => send('Say something loud.', 'loud'));
    add('Whisper it', () => send('Whisper it.', 'hush'));
    if (!mine.some((m) => m.end)) add('How does it end?', () => send('How does it end?', 'end'));
  }
  async function send(q, kind) {
    const B = b,
      my = ++token,
      C = (store[B.id] ??= []),
      say = (m) => {
        C.push(m);
        while (C.length > 24) C.shift();
        save(true);
        return b === B ? put(m, true) : null;
      };
    $('.sys.dead', log)?.remove();
    say({ me: 1, t: q });
    const w = el('li', 'wait1');
    w.append(el('span', '', `Looking through ${B.words.toLocaleString('en')} words`));
    log.append(w);
    down(true);
    phone.classList.add('busy');
    let ix;
    try {
      [ix] = await Promise.all([need(B.id), new Promise((r) => setTimeout(r, calm ? 0 : 620))]);
    } catch {
      w.remove();
      phone.classList.remove('busy');
      if (b === B) put({ sys: 1, t: 'The book didn’t load. Check your connection and ask again.' });
      return;
    }
    w.remove();
    if (my === token) phone.classList.remove('busy');
    const U = (used[B.id] ??= new Set()),
      at = (l) => ({ t: l.t, v: l.v, p: l.p, at: ix.where(l.p) });
    let r;
    if (kind === 'loud') r = at(shout(ix, U));
    else if (kind === 'hush') r = { ...at(hush(ix, U)), v: 0 };
    else if (kind === 'end') r = { ...at(last(ix)), hide: 1, end: 1 };
    else if (q === FIRST[B.id][0] && !C.some((m) => m.first)) {
      const t = FIRST[B.id][1],
        p = spot(ix, t);
      r = { t: dots(t), v: loud(t), p, at: ix.where(p), first: 1 };
    } else {
      const a = ask(ix, q, U);
      if (a) r = { ...a, at: ix.where(a.p), w: a.words };
    }
    if (!r) {
      say({ sys: 1, t: `None of those words are in ${B.t}. Try others.` });
      return;
    }
    delete r.words;
    say(r);
    snd.say(r.v);
    cheer = r.v === 3 ? 1.6 : 0;
    hushy = r.v === 0 ? 2.4 : 0;
    if (b === B) chips();
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = inp.value.trim();
    if (!q) {
      inp.focus();
      return;
    }
    inp.value = '';
    send(q);
  });
  function talk(n, focus) {
    b = n;
    people.hidden = true;
    chat.inert = false;
    $('.av', sec).replaceChildren(face(b, 46));
    const h = $('.who h3', sec);
    h.textContent = b.t;
    speak(h, cl(b.s, 24, 78));
    h.style.fontSize = '';
    for (let z = 21; z > 16 && h.scrollWidth > h.clientWidth; z--) h.style.fontSize = z - 1 + 'px';
    for (let q = 100; q > 62 && h.scrollWidth > h.clientWidth; q -= 6) h.style.fontStretch = q + '%';
    $('.who p', sec).textContent = `Talking since ${b.y}`;
    inp.placeholder = 'Say something';
    inp.setAttribute('aria-label', `Message to ${b.t}`);
    $('.op', sec).setAttribute('aria-label', `Open ${b.t}`);
    phone.style.setProperty('--k', b.k);
    log.replaceChildren();
    const C = store[b.id];
    if (C?.length) C.forEach((m) => put(m));
    else put({ sys: 1, t: `${b.a}, ${b.y}` });
    chips();
    $$('.tile', wall).forEach((t) => t.classList.toggle('on', t.b === b));
    if (focus) inp.focus({ preventScroll: true });
    if (!calm && up.x < 0.5)
      phone.animate([{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }], {
        duration: 280,
        easing: 'cubic-bezier(.3,1,.4,1)',
      });
  }
  // ---- raising the phone
  const up = new Spring(calm ? 0 : 1, 60, 10),
    crew = [0, 1, 2, 3].map(() => {
      const s = new Sprite('assets/tobi/crew.webp', 8, 8, 150, 'cw');
      floor.append(s.e);
      return s;
    });
  let jolt = 0,
    cheer = 0,
    hushy = 0,
    started = calm,
    t0 = 0,
    done = calm,
    FW = 0,
    FH = 0,
    px = 0,
    pw = 0,
    ph = 0,
    sm = false;
  const lay = () => {
    FW = floor.clientWidth;
    FH = floor.clientHeight;
    sm = innerWidth < 900;
    px = phone.offsetLeft;
    pw = phone.offsetWidth;
    ph = phone.offsetHeight;
    const z = sm ? 86 : 150;
    crew.forEach((s) => {
      s.size = z;
      s.e.style.width = s.e.style.height = z + 'px';
      s.e.style.backgroundSize = `${z * 8}px ${z * 8}px`;
      s.k = null;
    });
  };
  const place = (s, x, y, flip, rot = 0) =>
    (s.e.style.transform = `translate(${(x - s.size / 2).toFixed(1)}px,${(y - s.size).toFixed(1)}px) rotate(${rot}deg) scaleX(${flip ? -1 : 1})`);
  function frame(t, dt) {
    if (!sm) {
      const r = floor.getBoundingClientRect(),
        q = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      for (const c of strips) {
        c.y.to = started ? q * 110 * c.d : 900;
        c.s.style.transform = `translateY(${c.y.step(dt).toFixed(1)}px)`;
      }
    }
    if (started && !done) {
      const k = (performance.now() - t0) / 1000;
      let pull = 0;
      for (let i = 0; i < 4; i++) pull += cl((k - 0.15 - i * 0.46) / 0.3) * 0.25;
      up.to = 1 - pull;
      if (k > 2.15) {
        done = true;
        up.to = 0;
        snd.thud(0.9);
        jolt = 1;
      }
    }
    up.step(dt);
    jolt = Math.max(0, jolt - dt * 2.4);
    cheer = Math.max(0, cheer - dt);
    hushy = Math.max(0, hushy - dt);
    const a = up.x * (sm ? 24 : 38),
      j = jolt * Math.sin(t * 60) * 1.1;
    phone.style.transform = `rotate(${(-a + j).toFixed(2)}deg)`;
    // where the top right corner has got to
    const R = (-a * Math.PI) / 180,
      ox = px,
      oy = FH,
      cx = ox + pw * Math.cos(R) + ph * Math.sin(R),
      cy = oy + pw * Math.sin(R) - ph * Math.cos(R),
      z = crew[0].size,
      G = FH;
    const pulling = up.x > 0.02 && !(done && up.x < 0.02);
    const base = Math.min(FW - z * 0.5, px + pw + (sm ? z * 0.35 : 210)),
      x1 = lerp(base, base - (sm ? 0 : 90), cl(up.x));
    if (pulling) {
      const step = started ? (1 - up.x) * 26 : 0;
      crew[0].show(1, step, 8);
      crew[1].show(1, step + 3, 8);
      place(crew[0], x1, G + z * 0.06, false);
      place(crew[1], x1 - z * 0.62, G + z * 0.06, false);
      const hx = x1 - z * 0.1,
        hy = G - z * 0.47;
      tow.setAttribute('d', `M${cx} ${cy + 26}Q${(cx + hx) / 2} ${(cy + hy) / 2 + (up.to < up.x - 0.02 ? 4 : 46)} ${hx} ${hy}`);
      tow.style.opacity = 1;
      crew[2].e.style.opacity = crew[3].e.style.opacity = 0;
    } else {
      tow.style.opacity = 0;
      crew.forEach((s) => (s.e.style.opacity = 1));
      const hop = cheer > 0;
      crew[0].show(hop ? 6 : 4, hop ? t * 9 : hushy > 0 ? 2 + ((t * 2) % 4) : Math.min(1.5, 0), 8);
      place(crew[0], sm ? px + pw * 0.2 : base - 60, sm ? cy + z * (hop ? 0.015 : 0.05) + j : G + z * (hop ? 0.015 : 0.05), true);
      crew[1].show(hop ? 6 : 3, t * (hop ? 9.5 : 3), 8);
      place(crew[1], sm ? px + pw * 0.16 : base + 46, sm ? cy + z * 0.1 : G + z * (hop ? 0.015 : 0.08), false);
      crew[1].e.style.opacity = sm ? 0 : 1;
      const sit = sm ? px + pw * 0.72 : px + pw * 0.7;
      crew[2].show(7, t * 5, 8);
      place(crew[2], sit, cy + z * 0.262 + j, false);
      crew[3].show(2, t * 6, 8);
      place(crew[3], px - (sm ? 200 : 26), G - ph * 0.56 + z * 0.07, true);
      crew[3].e.style.opacity = sm ? 0 : 1;
    }
  }
  // it opens in the middle of a conversation, so you can see how it works
  if (!Object.keys(store).length)
    store.alice = [
      { me: 1, t: FIRST.alice[0] },
      { t: FIRST.alice[1], v: 1, p: 153, at: 0.32, first: 1 },
    ];
  talk(by('alice'));
  lay();
  new ResizeObserver(lay).observe(floor);
  document.fonts.ready.then(() => {
    lay();
    talk(b);
  });
  if (calm) {
    frame(0, 0.016);
    addEventListener('resize', () => {
      lay();
      frame(0, 0.016);
    });
  } else {
    phone.style.transform = `rotate(${-(sm ? 24 : 38)}deg)`;
    seen(floor, frame);
    once(
      phone,
      () => {
        started = true;
        t0 = performance.now();
      },
      0.45,
    );
  }
  return { talk };
}

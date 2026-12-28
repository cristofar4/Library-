// The reader. Whole books, real pages, and every line set at the volume it is said.
import { minutes } from './books.js';
import { $, $$, el, cl, every, calm, Sprite } from './util.js';
import { S, save, has, giveBack } from './state.js';
import { wave } from './shelf.js';
import { split, loud } from './ask.js';
import { snd } from './sound.js';
const cache = {};
export const text = (id) =>
  (cache[id] ??= fetch(`books/${id}.json`)
    .then((r) => {
      if (!r.ok) throw Error(r.status);
      return r.json();
    })
    .catch((e) => {
      delete cache[id];
      throw e;
    }));
// in a long sentence only the last bit is shouted: “…she went to the door; but, alas for poor Alice!”
function clauses(b) {
  const out = [];
  for (const q of split(b)) {
    const k =
      q.length > 64 && q.includes('!')
        ? Math.max(
            ...[...q.slice(0, q.search(/!/) - 3).matchAll(/[;:,—]["”’]?\s*|[“‘]/g)].map((m) =>
              /[“‘]/.test(m[0]) ? m.index : m.index + m[0].length,
            ),
            0,
          )
        : 0;
    if (k > 8) out.push(q.slice(0, k), q.slice(k));
    else out.push(q);
  }
  return out;
}
function para(s) {
  if (s === '* * *') return el('p', 'orn', '* * *');
  if (s.startsWith('## ')) {
    const h = el('h4', 'sub');
    h.append(el('span', 's v1', s.slice(3)));
    return h;
  }
  const p = el('p', s.includes('\n') ? 'verse' : '');
  s.split(/(_[^_]+_)/).forEach((b) => {
    if (!b) return;
    const it = /^_[^_]+_$/.test(b),
      box = it ? el('i') : p;
    for (const q of clauses(it ? b.slice(1, -1) : b)) box.append(el('span', 's v' + loud(q), q));
    if (it) p.append(box);
  });
  return p;
}
// chapters, with the very long ones cut into sheets so the page never stalls
function sheets(ps, title) {
  const ch = [];
  let c = null,
    body = false;
  for (const s of ps) {
    if (s.startsWith('# ')) {
      if (!c || body) {
        ch.push((c = { h: [], p: [] }));
        body = false;
      }
      c.h.push(s.slice(2));
    } else {
      if (!c) ch.push((c = { h: [title], p: [] }));
      c.p.push(s);
      body = true;
    }
  }
  const out = [];
  let at = 0;
  const nth = new Map();
  ps.forEach((s, i) => nth.set(s, [...(nth.get(s) || []), i]));
  ch.filter((c) => c.p.length).forEach((c, i) => {
    let n = 0,
      q = { i, h: c.h, p: [], name: c.h.join('. ') };
    for (const s of c.p) {
      if (n > 24000) {
        out.push(q);
        q = { i, h: [], p: [], name: c.h.join('. ') };
        n = 0;
      }
      q.p.push(s);
      (q.n ??= []).push((at = nth.get(s).find((i) => i >= at) ?? at));
      n += s.length;
    }
    out.push(q);
  });
  return out;
}
export function reader() {
  const dlg = $('#reader');
  dlg.innerHTML = `<div class="rtop"><button class="rb" id="rx">Close</button><span class="t"></span><select id="rch" aria-label="Chapter"></select><button class="rb" id="raa" aria-expanded="false" aria-controls="rtools">Aa</button><div class="tools" id="rtools"><button class="rb" id="rhear" aria-pressed="false" hidden>Read it to me</button><button class="rb" id="rloud" aria-pressed="true">Loud type</button><div class="rgrp" role="group" aria-label="Light"><button class="rb" data-look="day">Day</button><button class="rb" data-look="night">Night</button><button class="rb" data-look="torch">Torch</button></div><div class="rgrp" role="group" aria-label="Text size"><button class="rb" id="rmin" aria-label="A−, smaller text">A−</button><button class="rb" id="rmax" aria-label="A+, larger text">A+</button></div></div></div><div class="desk"><div class="spread" tabindex="0" aria-label="Book pages"><div class="view"><div class="txt"></div></div><div class="gut"></div></div><div class="dark"></div></div><div class="rbot"><button class="rb" id="rprev">Back</button><div class="scrub"><div class="wv"></div><output></output><input type="range" min="0" max="1000" step="1" aria-label="Place in the book"></div><button class="rb" id="rnext">Turn</button><p class="pos" role="status"></p></div>`;
  const view = $('.view', dlg),
    txt = $('.txt', dlg),
    spread = $('.spread', dlg),
    scrub = $('.scrub input', dlg),
    tip = $('.scrub output', dlg),
    me = new Sprite('assets/tobi/walker.webp', 10, 5, 58);
  $('.scrub', dlg).append(me.e);
  const N = $('#rnext'),
    P = $('#rprev');
  let b,
    sh = [],
    ci = 0,
    pg = 0,
    pages = 1,
    cols = 2,
    W = 0,
    busy = false,
    sums = [],
    total = 1,
    from,
    bars = [],
    at = 0,
    stop = null,
    talk = null,
    dir = 1;
  const len = (c) => c.p.reduce((a, s) => a + s.length, 1),
    done = () => cl((sums[ci] + (len(sh[ci]) * (pg + 1)) / pages) / total),
    start = () => cl((sums[ci] + (len(sh[ci]) * pg) / pages) / total),
    put = (t, p) => (t.style.transform = `translateX(${-p * W}px)`);
  function measure() {
    W = spread.clientWidth;
    cols = W > 820 ? 2 : 1;
    const fs = S.font,
      lh = fs * 1.58,
      pad = cols === 2 ? cl(W * 0.055, 40, 76) : cl(W * 0.075, 22, 46),
      top = cols === 2 ? 46 : 30,
      H = Math.floor((spread.clientHeight - top * 1.9) / lh) * lh;
    txt.style.cssText = `--fs:${fs}px;--pad:${pad}px;--top:${top}px;height:${H}px;column-width:${W / cols - pad * 2 - 0.5}px;column-gap:${pad * 2}px`;
    spread.classList.toggle('one', cols === 1);
    const n = Math.max(1, Math.round((txt.scrollWidth - pad + pad) / (W / cols)));
    pages = Math.max(1, Math.ceil((n - 0.02) / cols));
  }
  function show(f) {
    const c = sh[ci];
    txt.replaceChildren(...c.h.map((h, i) => el(i ? 'h4' : 'h3', '', h)), ...c.p.map(para));
    measure();
    pg = f === 1 ? pages - 1 : Math.min(pages - 1, Math.floor((f || 0) * pages + 1e-6));
    put(txt, pg);
    state();
  }
  function state() {
    const d = done(),
      c = sh[ci];
    spread.style.setProperty('--d', d);
    $('#rch').value = c.i;
    const left =
        sh
          .slice(ci)
          .filter((q) => q.i === c.i)
          .reduce((a, q) => a + len(q), 0) -
        (len(c) * (pg + 1)) / pages,
      m = Math.round((left / total) * minutes(b));
    $('.pos', dlg).textContent =
      `${Math.round(d * 100)}% through. ${m < 1 ? 'Last page of this chapter' : `${m} ${m === 1 ? 'minute' : 'minutes'} left in this chapter`}.`;
    P.disabled = !ci && !pg;
    scrub.value = Math.round(d * 1000);
    scrub.setAttribute('aria-valuetext', `${Math.round(d * 100)} percent, ${c.name}`);
    bars.forEach((i, j) => i.classList.toggle('on', j / bars.length < d));
    S.places[b.id] = { c: ci, f: pg / pages, d };
    save(true);
  }
  // open the book at one paragraph, and light it up
  function find(n) {
    ci = Math.max(
      0,
      sh.findIndex((c) => c.n.at(-1) >= n),
    );
    show(0);
    const i = Math.max(
        0,
        sh[ci].n.findIndex((x) => x >= n),
      ),
      e = $$('p,.sub', txt)[i];
    if (!e) return;
    pg = Math.min(pages - 1, Math.max(0, Math.floor((e.offsetLeft - txt.offsetLeft) / W)));
    put(txt, pg);
    state();
    if (!calm)
      e.animate([{ background: 'rgba(255,194,28,.75)' }, { background: 'rgba(255,194,28,0)' }], {
        duration: 2600,
        easing: 'ease-in',
      });
  }
  function jump(f) {
    let i = 0;
    while (i < sh.length - 1 && sums[i + 1] / total <= f) i++;
    ci = i;
    show(cl((f * total - sums[i]) / len(sh[i]), 0, 0.9999));
  }
  async function go(d) {
    if (busy) return;
    if (d > 0 && ci === sh.length - 1 && pg === pages - 1) return finish();
    if (d < 0 && P.disabled) return;
    dir = d;
    const old = view.cloneNode(true),
      half = cols === 2;
    if (d > 0 ? pg < pages - 1 : pg > 0) {
      pg += d;
      put(txt, pg);
      state();
    } else {
      ci += d;
      show(d < 0 ? 1 : 0);
    }
    snd.page();
    if (calm) return;
    busy = true;
    // the sheet being lifted: one side is the page you leave, the other the page you reach
    const now = view.cloneNode(true),
      leaf = el('div', 'leaf'),
      F = el('div', 'face'),
      B = el('div', 'face bk'),
      [f, k] = d > 0 ? [old, now] : [now, old];
    leaf.setAttribute('aria-hidden', 'true');
    f.style.width = k.style.width = W + 'px';
    leaf.style.cssText = half ? `left:50%;width:50%;transform-origin:0 50%` : `left:0;width:100%;transform-origin:0 50%`;
    if (half) f.style.marginLeft = -W / 2 + 'px';
    F.append(f);
    if (half) B.append(k);
    leaf.append(F, B);
    const st = el('div', 'still');
    st.setAttribute('aria-hidden', 'true');
    if (half) {
      const c = old.cloneNode(true);
      c.style.width = W + 'px';
      st.style.cssText = d > 0 ? 'left:0;width:50%' : 'left:50%;width:50%';
      if (d < 0) c.style.marginLeft = -W / 2 + 'px';
      st.append(c);
      spread.append(st);
    } else if (d < 0) {
      const c = old.cloneNode(true);
      c.style.width = W + 'px';
      st.style.cssText = 'left:0;width:100%';
      st.append(c);
      spread.append(st);
    }
    spread.append(leaf);
    const end = half ? -180 : -112,
      kf = [
        { transform: 'rotateY(0deg) skewY(0deg)' },
        { transform: `rotateY(${end * 0.32}deg) skewY(-3.4deg)`, offset: 0.34 },
        { transform: `rotateY(${end * 0.72}deg) skewY(2.4deg)`, offset: 0.7 },
        { transform: `rotateY(${end}deg) skewY(0deg)` },
      ];
    await leaf
      .animate(d > 0 ? kf : kf.map((q) => ({ ...q, offset: q.offset == null ? undefined : 1 - q.offset })).reverse(), {
        duration: half ? 640 : 480,
        easing: 'cubic-bezier(.4,.06,.3,1)',
        fill: 'both',
      })
      .finished.catch(() => {});
    leaf.remove();
    st.remove();
    busy = false;
  }
  function finish() {
    hush();
    $('.theend', dlg)?.remove();
    const e = el('div', 'theend'),
      h = el('h3', '', 'The end.'),
      q = el('button', 'btn r', 'Stamp my card'),
      p = el(
        'p',
        '',
        S.done.includes(b.id)
          ? `You’ve read ${b.t} before. It’s already on your card.`
          : `That’s all of ${b.t}, every word. It goes on your library card.`,
      ),
      k = el('button', 'rb', 'Go back a page');
    k.style.color = 'inherit';
    k.style.borderColor = 'currentColor';
    q.onclick = () => {
      giveBack(b.id, true);
      delete S.places[b.id];
      save();
      e.remove();
      dlg.close();
      document.dispatchEvent(new CustomEvent('stamped', { detail: b.id }));
    };
    k.onclick = () => {
      e.remove();
      spread.focus();
    };
    e.append(h, p, q, k);
    spread.append(e);
    snd.shout?.();
    q.focus();
    if (!calm)
      h.animate(
        [{ transform: 'scale(.2) rotate(-12deg)' }, { transform: 'scale(1.1) rotate(2deg)', offset: 0.6 }, { transform: 'none' }],
        { duration: 520, easing: 'cubic-bezier(.3,1.2,.4,1)' },
      );
  }
  // ---- it can read to you, and it does the voices
  const syn = window.speechSynthesis,
    hear = $('#rhear'),
    voices = () => syn?.getVoices().filter((v) => /^en/i.test(v.lang)) || [];
  const can = () => {
    hear.hidden = !voices().length;
  };
  if (syn) {
    can();
    syn.addEventListener?.('voiceschanged', can);
  }
  const hush = () => {
    if (!talk) return;
    talk = null;
    syn.cancel();
    hear.setAttribute('aria-pressed', 'false');
    hear.textContent = 'Read it to me';
    $$('.now', txt).forEach((e) => e.classList.remove('now'));
  };
  async function tell(i) {
    const my = talk;
    if (!my) return;
    const L = $$('.s', txt);
    if (i >= L.length) {
      if (ci === sh.length - 1) return finish();
      await go(1);
      if (talk === my) tell(0);
      return;
    }
    const e = L[i],
      r = e.getClientRects()[0],
      v = view.getBoundingClientRect();
    if (r && r.left > v.right - 4) {
      await go(1);
      if (talk !== my) return;
    }
    $$('.now', txt).forEach((q) => q.classList.remove('now'));
    e.classList.add('now');
    const n = +e.className.match(/v(\d)/)[1],
      u = new SpeechSynthesisUtterance(e.textContent.trim()),
      vs = voices();
    u.voice = vs.find((q) => q.default) || vs[0];
    u.lang = u.voice.lang;
    u.volume = [0.45, 0.8, 1, 1][n];
    u.pitch = [0.85, 1, 1.18, 1.35][n];
    u.rate = [0.88, 1, 1.04, 1.1][n];
    u.onend = u.onerror = () => {
      if (talk === my) tell(i + 1);
    };
    if (!/\w/.test(u.text)) return tell(i + 1);
    syn.speak(u);
  }
  hear.onclick = () => {
    if (talk) return hush();
    talk = {};
    hear.setAttribute('aria-pressed', 'true');
    hear.textContent = 'Stop reading';
    const v = view.getBoundingClientRect(),
      L = $$('.s', txt);
    tell(
      Math.max(
        0,
        L.findIndex((e) => {
          const r = e.getClientRects()[0];
          return r && r.left >= v.left - 2;
        }),
      ),
    );
  };
  // ---- controls
  N.onclick = () => {
    hush();
    go(1);
  };
  P.onclick = () => {
    hush();
    go(-1);
  };
  $('#rx').onclick = () => dlg.close();
  $('#raa').onclick = (e) => {
    const o = $('#rtools').classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', o);
  };
  spread.addEventListener('pointerdown', () => {
    $('#rtools').classList.remove('open');
    $('#raa').setAttribute('aria-expanded', false);
  });
  $('#rch').onchange = (e) => {
    hush();
    ci = sh.findIndex((q) => q.i === +e.target.value);
    show(0);
  };
  const keepPlace = (f) => {
      const d = start();
      f();
      jump(d + 1e-7);
    },
    size = (d) => {
      hush();
      keepPlace(() => {
        S.font = cl(S.font + d, 15, 32);
      });
    };
  $('#rmax').onclick = () => size(2);
  $('#rmin').onclick = () => size(-2);
  const look = (v) => {
      S.look = v;
      dlg.classList.remove('night', 'torch');
      if (v !== 'day') dlg.classList.add(v);
      $$('[data-look]', dlg).forEach((e) => e.setAttribute('aria-pressed', e.dataset.look === v));
      save(true);
    },
    aloud = (v) => {
      S.loud = v;
      dlg.classList.toggle('aloud', v);
      $('#rloud').setAttribute('aria-pressed', v);
      save(true);
    };
  $$('[data-look]', dlg).forEach(
    (e) =>
      (e.onclick = () => {
        snd.tick();
        look(e.dataset.look);
      }),
  );
  $('#rloud').onclick = () => {
    hush();
    keepPlace(() => aloud(!S.loud));
  };
  dlg.addEventListener('keydown', (e) => {
    if (e.target.matches('select,input') || $('.theend', dlg)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !e.target.matches('button'))) {
      e.preventDefault();
      hush();
      go(1);
    }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      hush();
      go(-1);
    }
  });
  let sx = null;
  spread.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.theend')) sx = [e.clientX, e.clientY];
  });
  spread.addEventListener('pointerup', (e) => {
    if (!sx) return;
    const dx = e.clientX - sx[0],
      dy = e.clientY - sx[1];
    sx = null;
    if (getSelection().toString()) return;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      hush();
      go(dx < 0 ? 1 : -1);
    } else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
      const r = spread.getBoundingClientRect();
      hush();
      go(e.clientX - r.left > r.width * 0.4 ? 1 : -1);
    }
  });
  // the torch has a little weight, so it swings after your hand
  let beam = null,
    hand = null,
    swing = null;
  const shine = () => {
    dlg.style.setProperty('--x', beam[0].toFixed(1) + 'px');
    dlg.style.setProperty('--yy', beam[1].toFixed(1) + 'px');
  };
  dlg.addEventListener('pointermove', (e) => {
    const r = $('.desk', dlg).getBoundingClientRect();
    hand = [e.clientX - r.left + 60, e.clientY - r.top + 60];
    if (calm || !beam || !dlg.classList.contains('torch')) {
      beam = [...hand];
      return shine();
    }
    swing ??= every((t, dt) => {
      const k = 1 - Math.exp(-dt * 13);
      let far = 0;
      for (const i of [0, 1]) {
        const d = hand[i] - beam[i];
        beam[i] += d * k;
        far = Math.max(far, Math.abs(d));
      }
      shine();
      if (far < 0.4 || !dlg.open) {
        swing();
        swing = null;
        if (!dlg.open) beam = null;
      }
    });
  });
  const hint = (f) => {
    let i = 0;
    while (i < sh.length - 1 && sums[i + 1] / total <= f) i++;
    tip.textContent = sh[i]?.name.slice(0, 54) || '';
    const w = scrub.clientWidth,
      h = tip.offsetWidth / 2;
    tip.style.left = cl(f * w, h, w - h) + 'px';
  };
  scrub.addEventListener('pointermove', (e) => {
    const r = scrub.getBoundingClientRect();
    hint(cl((e.clientX - r.left) / r.width));
    tip.classList.add('on');
  });
  scrub.addEventListener('pointerleave', () => tip.classList.remove('on'));
  scrub.addEventListener('input', () => {
    hint(scrub.value / 1000);
    hush();
  });
  scrub.addEventListener('change', () => {
    jump(scrub.value / 1000);
    tip.classList.remove('on');
  });
  let rt;
  addEventListener('resize', () => {
    if (dlg.open) {
      clearTimeout(rt);
      rt = setTimeout(() => {
        const d = start();
        jump(d + 1e-7);
      }, 160);
    }
  });
  function walk(t, dt) {
    const w = scrub.clientWidth,
      to = done() * w,
      d = to - at;
    if (Math.abs(d) > w) at = to;
    const mv = Math.abs(d) < 0.5 ? d : cl(d * 4, -420, 420) * dt;
    at += mv;
    const v = Math.abs(mv / (dt || 1));
    if (v > 200) me.show(1, at / 9, 8);
    else if (v > 3) me.show(0, at / 4.4, 10);
    else me.show(4, t * 5, 10);
    me.e.style.transform = `translateX(${at - 29}px) scaleX(${v > 3 && mv < 0 ? -1 : 1}) translateY(${v > 3 ? 0 : 14}px)`;
  }
  dlg.addEventListener('close', () => {
    hush();
    stop?.();
    stop = null;
    $('.theend', dlg)?.remove();
    save();
    if (!$$('dialog[open]').length) document.documentElement.classList.remove('lock');
    from?.isConnected && from.focus?.({ preventScroll: true });
  });
  return async (book, e, para) => {
    b = book;
    from = e || document.activeElement;
    dlg.setAttribute('aria-label', b.t);
    $('.t', dlg).textContent = b.t;
    look(S.look);
    aloud(S.loud);
    sh = [];
    txt.style.cssText = '--fs:20px;--pad:40px;--top:40px';
    txt.replaceChildren(el('p', '', 'Fetching the book…'));
    $('.wv', dlg).replaceChildren(wave(b));
    bars = [...$('.wave', dlg).children];
    if (!dlg.open) dlg.showModal();
    document.documentElement.classList.add('lock');
    if (!calm)
      dlg.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], {
        duration: 520,
        easing: 'cubic-bezier(.16,1,.3,1)',
      });
    snd.whoosh();
    try {
      sh = sheets(await text(b.id), b.t);
    } catch {
      txt.replaceChildren(el('p', '', 'The book didn’t load. Check your connection, then close it and open it again.'));
      return;
    }
    sums = [];
    total = 0;
    for (const c of sh) {
      sums.push(total);
      total += len(c);
    }
    const seenCh = new Set();
    $('#rch').replaceChildren(
      ...sh
        .filter((c) => !seenCh.has(c.i) && seenCh.add(c.i))
        .map((c) => {
          const o = el('option', '', c.name.slice(0, 80));
          o.value = c.i;
          return o;
        }),
    );
    const p = S.places[b.id];
    ci = Math.min(p?.c || 0, sh.length - 1);
    await document.fonts.load('400 20px Literata');
    para == null ? show(p?.f || 0) : find(para);
    at = done() * scrub.clientWidth;
    if (calm) {
      me.show(4, 0, 10);
      me.e.style.transform = `translateX(${at - 29}px) translateY(14px)`;
    } else stop ??= every(walk);
    spread.focus({ preventScroll: true });
  };
}

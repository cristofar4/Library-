// Can I eat this? Olive the beagle answers with her whole head.
import { $, $$, Spring, Stage, calm, clamp, clock, damp, ease, el, lerp, pick, pointer, rand, scrollToY, smooth, tick, touch, tween, view, wait } from '../lib/core.js';
import { Dog } from '../lib/dog.js';
import { FULL, NOISE, full, place, program } from '../lib/gl.js';
import { bus, buzz, crumbs, sound } from '../lib/play.js';
import { WORD, foods } from '../data/foods.js';

// halftone hills on both sides of her, and a ripple that carries the answer outwards
const DOTS = `in vec2 v; out vec4 o; uniform vec2 u_px; uniform float u_t; uniform vec3 u_ring; uniform vec3 u_col; uniform float u_tint; uniform float u_s; uniform vec2 u_p; uniform vec4 u_tx[8]; uniform float u_in; ${NOISE}
void main(){ vec2 p=vec2(v.x,1.-v.y)*u_px, id=floor(p/u_s), c=(id+.5)*u_s, d=p-c; float side=abs(c.x/u_px.x-.5)*2.; vec2 q=c/u_px.y;
  float n=fbm(q*vec2(2.1,3.4)+vec2(u_t*.045,-u_t*.03)), hill=.50+.16*sin(q.x*3.1+u_t*.22)+.34*(n-.5); float w=smoothstep(.30,.0,abs(q.y-hill))*smoothstep(.24,.72,side); w*=.35+.95*vn(q*vec2(9.,26.)+vec2(u_t*.16,u_t*.05));
  float r=length(c-u_ring.xy), wave=exp(-pow((r-u_ring.z)/58.,2.)), in_=smoothstep(u_ring.z+40.,u_ring.z-40.,r)*u_tint; w+=wave*.85*smoothstep(1900.,300.,u_ring.z)*step(1.,u_ring.z); w+=.42*exp(-dot(c-u_p,c-u_p)/9000.);
  float room=1.; for(int i=0;i<8;i++){ vec4 b=u_tx[i]; if(b.z<=b.x) continue; vec2 e=max(abs(c-(b.xy+b.zw)*.5)-(b.zw-b.xy)*.5,0.); room*=smoothstep(4.,u_s*3.4,length(e)); } w*=mix(1.,room,u_in);
  w*=smoothstep(.02,.16,q.y)*smoothstep(1.,.86,q.y)*mix(1.,smoothstep(.40,.74,side),smoothstep(.40,.27,q.y)); float R=u_s*.46*sqrt(clamp(w,0.,1.)), a=1.-smoothstep(R-.7,R+.7,length(d)); if(R<.45) a=0.; vec3 base=mix(vec3(.045,.11,.24),vec3(.066,.41,.96),smoothstep(.45,1.,n+.25*(1.-side))); vec3 col=mix(base,u_col,clamp(in_+wave,0.,1.)); o=vec4(col,1.)*a*.92; }`;
const TINT = [[.94, .27, .17], [.94, .27, .17], [.96, .70, .05], [.07, .41, .96]];
const SPOT = { grapes: [.075, .38, 128, -8], banana: [.205, .47, 158, 10], pizza: [.080, .635, 170, -12], strawberry: [.275, .66, 92, 14], avocado: [.195, .83, 116, -16], burger: [.060, .90, 128, 6], orange: [.795, .42, 128, 8], egg: [.925, .38, 150, -9], cake: [.905, .64, 178, 4], blueberries: [.740, .65, 138, -4], cheese: [.805, .87, 136, 6], watermelon: [.945, .885, 150, -10] };
const up = s => s.charAt(0).toUpperCase() + s.slice(1), esc = s => s.replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`), norm = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

export function food() {
  const box = $('#food-top'), tray = $('#tray'), head = $('#food-h'), form = $('#ask'), inp = $('#ask-i'), sug = $('#sug'); let W = 0, H = 0, small = false, S = {}, O = { x: 0, y: 0, s: 1 }, fly = null, busy = false, act = null, chew = 0, ring = 0, tint = 0, col = TINT[3], typing = 0, open = 0, sniff = 0, happy = 0, turn = 0;
  const dog = new Dog('beagle'), hy = new Spring(0, 260, 13), hx = new Spring(0, 120, 14), jaw = new Spring(0, 260, 20);
  const pics = foods.filter(f => f.img), byKey = Object.fromEntries(foods.map(f => [f.k, f]));

  /* ---------- the food around her ---------- */
  const items = (touch || innerWidth <= 820 ? pics : pics.filter(f => SPOT[f.k])).map((f, i) => {
    const b = el('button', '', `<img src="./img/food/${f.k}.webp" alt="" draggable="false" loading="lazy">`); b.type = 'button'; b.setAttribute('aria-label', `Offer Olive ${f.n.toLowerCase()}`); tray.append(b); const it = { f, b, i, ph: rand(6) }; let s = null;
    b.addEventListener('pointerdown', e => { if (e.button || busy || fly) return; s = { x: e.clientX, y: e.clientY }; });
    b.addEventListener('pointermove', e => { if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (!fly && (small && e.pointerType !== 'mouse' ? dy < -9 && -dy > Math.abs(dx) * .7 : Math.hypot(dx, dy) > 6)) { try { b.setPointerCapture(e.pointerId); } catch { /* gone */ } launch(f, it); fly.held = true; sound('pop'); } if (fly?.held) carry(e); });
    const end = e => { s = null; if (fly?.held && fly.it === it) { it.skip = true; setTimeout(() => { it.skip = false; }, 60); fly.held = false; const [mx, my] = mouth(), near = Math.hypot(fly.x.x - mx, fly.y.x - my) < O.s * .52; e.type !== 'pointercancel' && near ? give(f) : back(); } }; b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('click', () => { if (it.skip || busy || fly) return; launch(f, it); give(f); }); return it;
  });
  function launch(f, it, label) { // a picture, or a word if there is no picture
    const e = el('div', it ? 'fly' : 'fly word', it ? `<img src="./img/food/${f.k}.webp" alt="">` : esc(label || f.n)), q = box.getBoundingClientRect(); box.append(e); let x, y, w, h; if (it) { const r = it.b.getBoundingClientRect(); x = r.left + r.width / 2 - q.left; y = r.top + r.height / 2 - q.top; w = it.b.offsetWidth; h = it.b.offsetHeight; e.style.width = w + 'px'; e.style.height = h + 'px'; it.b.classList.add('gone'); } else { const r = form.getBoundingClientRect(); x = r.left - q.left + 90; y = r.top - q.top + r.height / 2; w = e.offsetWidth; h = e.offsetHeight; }
    fly = { e, it, f, w, h, x: new Spring(x, 420, 30), y: new Spring(y, 420, 30), a: new Spring(it?.rot || 0, 90, 8), k: new Spring(1, 180, 14), o: 1 }; return fly;
  }
  const carry = e => { const q = box.getBoundingClientRect(); fly.x.to = e.clientX - q.left; fly.y.to = e.clientY - q.top - (e.pointerType === 'touch' ? 34 : 0); if (small) fly.k.to = 1.12; };
  const drop = (pop = true) => { const it = fly?.it; fly?.e.remove(); fly = null; if (it) { it.b.classList.remove('gone'); if (pop) sound('pop'); } };
  async function back() { const F = fly, q = box.getBoundingClientRect(); if (!F) return; const r = F.it.b.getBoundingClientRect(), x0 = F.x.x, y0 = F.y.x; await tween(.42, (k, t) => { F.x.set(lerp(x0, r.left + r.width / 2 - q.left, k)); F.y.set(lerp(y0, r.top + r.height / 2 - q.top, k) - Math.sin(Math.PI * t) * 50); F.k.to = 1; }, ease.io); drop(); }

  /* ---------- the verdict ---------- */
  // the dots step aside for the words
  const tx = new Float32Array(32); let aside = 0; const makeRoom = () => {
    const h = $('h2', head), L = [], ox = head.offsetLeft, oy = head.offsetTop, add = (x, y, w, t) => { if (w < 2) return; const l = L.find(l => Math.abs(l[1] - y) < 8); if (l) { l[0] = Math.min(l[0], x); l[2] = Math.max(l[2], x + w); l[3] = Math.max(l[3], y + t); } else L.push([x, y, x + w, y + t]); };
    const lines = e => { const q = e.getBoundingClientRect(), r = document.createRange(), T = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (T.nextNode()) { r.selectNodeContents(T.currentNode); for (const c of r.getClientRects()) add(ox + e.offsetLeft + c.left - q.left, oy + e.offsetTop + c.top - q.top, c.width, c.height); } };
    const S = $$('span', h); S.length ? S.forEach(s => add(ox + s.offsetLeft, oy + s.offsetTop, s.offsetWidth, s.offsetHeight)) : lines(h); lines($('p', head)); tx.fill(0); L.slice(0, 8).forEach((l, i) => tx.set(l, i * 4)); aside = calm ? 1 : 0;
  }; document.fonts?.ready.then(makeRoom);
  function write(q, word, cls, text, vet) { head.innerHTML = `<h2><span class="q">${q}</span> ${word ? `<span class="a ${cls}">${word}</span>` : ''}</h2><p>${text}${vet ? ' <b>If he already ate some, call your vet now.</b>' : ''}</p>`; makeRoom(); }
  const say = (f, label) => { write(esc(label || f.n) + '?', WORD[f.v], 'v' + f.v, f.t, f.vet); col = TINT[f.v]; ring = 1; const b = $('#bowls .b' + (f.v < 2 ? 0 : f.v)); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); bus.emit('ate', f); };
  async function give(f, label) {
    if (busy) return; busy = true; const id = ++turn; if (!fly) launch(f, items.find(i => i.f === f && !small) || null, label); const F = fly, x0 = F.x.x, y0 = F.y.x, eat = f.v >= 2, far = Math.hypot(x0 - mouth()[0], y0 - mouth()[1]) > 90;
    if (far) await tween(calm ? .2 : .62, (k, t) => { const [mx, my] = mouth(); F.x.set(lerp(x0, mx, k)); F.y.set(lerp(y0, my + (eat ? 0 : O.s * .10), k) - Math.sin(Math.PI * t) * 90); F.a.to = Math.sin(t * 6) * .3; }, ease.io);
    if (eat) {
      open = 1; const s0 = F.k.x, x1 = F.x.x, y1 = F.y.x; await tween(.24, k => { const [mx, my] = mouth(); F.x.set(lerp(x1, mx, k)); F.y.set(lerp(y1, my + O.s * .02, k)); F.k.set(lerp(s0, O.s * .16 / F.w, k)); F.o = 1 - smooth(.72, 1, k); }, ease.in); open = 0; const q = box.getBoundingClientRect(), [mx, my] = mouth(); drop(false); chew = 1.05; sound(f.k === 'my-homework' ? 'paper' : 'crunch'); buzz([12, 60, 12]); crumbs(q.left + mx, q.top + my, 10); await wait(480); sound('crunch'); act = { k: f.v === 3 ? 'yes' : 'so', t: 0 }; say(f, label); await wait(420); sound(f.v === 3 ? 'yip' : 'boof'); happy = f.v === 3 ? 2.4 : 1;
    } else {
      sniff = 1; await wait(calm ? 60 : 520); sniff = 0; act = { k: 'no', t: 0 }; sound('flap'); buzz([8, 60, 8, 60, 8]); say(f, label); await wait(130); const dir = F.x.x > O.x ? 1 : -1; let vx = dir * rand(380, 620), vy = -rand(520, 700), x = F.x.x, y = F.y.x, r = F.a.x; await tween(1.05, (k, t) => { const d = 1.05 / 60; vy += 1900 * clock.dt; x += vx * clock.dt; y += vy * clock.dt; r += dir * 7 * clock.dt; F.x.set(x); F.y.set(y); F.a.set(r); F.o = 1 - smooth(.8, 1, t); }, t => t); drop();
    }
    if (id === turn) { busy = false; }
  }
  const find = q => { q = norm(q); if (!q) return []; const T = (f, t) => t(norm(f.n)) || f.a.some(a => t(norm(a))), sing = q.replace(/(ies|es|s)$/, m => (m === 'ies' ? 'y' : '')), hit = t => foods.filter(f => T(f, t)); return [...new Set([...hit(n => n === q), ...hit(n => n === sing), ...hit(n => n.startsWith(q)), ...(q.length > 2 ? hit(n => n.includes(q) || (n.length > 3 && q.includes(n))) : [])])]; };
  const nameFor = (f, q) => { q = norm(q); const n = norm(f.n); if (n.startsWith(q) || !q) return f.n; const a = f.a.find(a => norm(a).startsWith(q)) || f.a.find(a => norm(a).includes(q)); return a ? up(a) : f.n; };
  function ask(q, f) {
    if (busy || fly) return; q = q.trim(); f ??= find(q)[0]; inp.blur(); inp.value = ''; suggest(); typing = 0; box.classList.remove('typing');
    if (f) { const l = q ? nameFor(f, q) : f.n; return give(f, l); } if (!q) { inp.focus(); return; }
    act = { k: 'so', t: 0 }; col = [.07, .41, .96]; ring = 1; sound('boof'); write(esc(up(q)) + '?', 'Not sure.', 'vx', 'I haven’t tried it. When I don’t know, it’s a no until your vet says otherwise.');
  }
  let sel = 0, list = []; function suggest() { const q = inp.value; list = q.trim() ? find(q).slice(0, small ? 3 : 5) : []; sel = 0; sug.innerHTML = list.map((f, i) => `<li><button type="button" class="${i ? '' : 'on'}" data-i="${i}">${esc(nameFor(f, q))}</button></li>`).join(''); box.classList.toggle('typing', !!list.length); }
  inp.addEventListener('input', () => { suggest(); typing = 3; if (Math.random() < .3) sniff = .3; }); inp.addEventListener('focus', () => { typing = 3; }); inp.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d && list.length && (e.key.includes('Up') || e.key.includes('Down') || inp.selectionStart === inp.value.length)) { sel = (sel + d + list.length) % list.length; [...sug.querySelectorAll('button')].forEach((b, i) => b.classList.toggle('on', i === sel)); e.preventDefault(); } });
  form.addEventListener('submit', e => { e.preventDefault(); ask(inp.value, list[sel]); }); sug.addEventListener('pointerdown', e => e.preventDefault()); sug.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(inp.value, list[+b.dataset.i]); });
  // the placeholder types itself
  const hints = ['jollof rice', 'grapes', 'cheese', 'my homework', 'suya', 'peanut butter', 'socks', 'mango']; let hi = 0, hc = 0, hw = 0; if (!calm) tick(dt => { if (!st.on || inp.value || document.activeElement === inp) return; hw -= dt; if (hw > 0) return; const s = hints[hi % hints.length]; hc++; if (hc <= s.length) { inp.placeholder = s.slice(0, hc); hw = .07 + Math.random() * .06; if (hc === s.length) hw = 2.2; } else if (hc < s.length * 2) { inp.placeholder = s.slice(0, s.length * 2 - hc) || ' '; hw = .028; } else { hc = 0; hi++; hw = .3; } });

  /* ---------- bowls ---------- */
  $$('#bowls .bowl').forEach(b => { $$('li', b).forEach((l, i) => { l.style.setProperty('--r', rand(-4, 4).toFixed(1) + 'deg'); l.style.setProperty('--s', rand(-50, 50).toFixed(0) + 'deg'); l.style.setProperty('--d', (i * .032 + rand(.10)).toFixed(2) + 's'); }); new IntersectionObserver(([e], io) => { if (e.isIntersecting) { b.classList.add('full'); io.disconnect(); if (!calm) for (let i = 0; i < 7; i++) setTimeout(() => sound('tock'), 400 + i * 120); } }, { rootMargin: innerWidth <= 820 ? '0px 0px -30% 0px' : '0px 0px -22% 0px' }).observe(b.querySelector(innerWidth <= 820 ? 'ul' : 'h3')); }); // phones: the No pile is taller than half the screen, so it starts falling early
  $('#bowls').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b || busy) return; const f = byKey[b.dataset.food], r = box.getBoundingClientRect(); if (r.bottom < view.h * .8) { scrollToY(scrollY + r.top); await wait(calm ? 50 : 750); } ask('', f); });

  /* ---------- Olive ---------- */
  const mouth = () => { const [x, y] = dog.point(.505, .57); return [O.x - dog.asp * O.s / 2 + x * O.s, O.y + y * O.s]; };
  function layout(w, h) {
    W = w; H = h; small = w <= 820; const top = small ? 282 : 306, bar = form.offsetTop; O = { x: w / 2, s: Math.min(bar + (small ? 34 : 40) - top, small ? 380 : 560) }; O.y = bar + (small ? 34 : 40) - O.s; makeRoom();
    if (small) items.forEach(it => { const k = { banana: 1.25, pineapple: 1.1 }[it.f.k] || 1, i = it.b.querySelector('img'); const set = () => { const a = i.naturalWidth / i.naturalHeight || 1, hh = Math.round(Math.min(92, 118 / a) * k); it.b.style.height = hh + 'px'; it.b.style.width = Math.round(hh * a) + 'px'; }; i.complete ? set() : i.addEventListener('load', set, { once: true }); i.loading = 'eager'; });
    else { const u = clamp(Math.min(w / 1440, h / 860), .62, 1.12); items.forEach(it => { const p = SPOT[it.f.k]; if (!p) { it.b.style.display = 'none'; return; } it.b.style.width = it.b.style.height = p[2] * u + 'px'; it.px = p[0] * w - p[2] * u / 2; it.py = p[1] * h - p[2] * u / 2; it.rot = p[3] * Math.PI / 180; }); }
  }
  const st = new Stage($('#c-food'), {
    aa: true, px: 2.4e6, load: () => dog.load(), init(gl) { S = { dots: program(gl, FULL, DOTS), full: full(gl) }; dog.init(gl); }, size: layout,
    draw(gl, dt, t) {
      const [px, py] = this.at(), [mx, my] = mouth(); if (typing > 0 && document.activeElement !== inp) typing -= dt; if (!small) for (const it of items) { if (it.px == null) continue; const dx = px - it.px - 60, dy = py - it.py - 60, near = Math.exp(-(dx * dx + dy * dy) / 26000); it.b.style.transform = `translate(${(it.px + (calm ? 0 : Math.sin(t * .6 + it.ph) * 7)).toFixed(1)}px,${(it.py + (calm ? 0 : Math.cos(t * .75 + it.ph * 2) * 9)).toFixed(1)}px) rotate(${(it.rot + Math.sin(t * .5 + it.ph) * .05 + near * .10).toFixed(3)}rad)`; }
      let want = 0; if (fly) { if (fly.held) { fly.x.step(dt); fly.y.step(dt); fly.a.to = clamp(fly.x.v * .0006, -.5, .5); want = smooth(O.s * 1.15, O.s * .35, Math.hypot(fly.x.x - mx, fly.y.x - my)); } fly.a.step(dt); fly.k.step(dt); fly.e.style.opacity = fly.o; fly.e.style.transform = `translate(${(fly.x.x - fly.w / 2).toFixed(1)}px,${(fly.y.x - fly.h / 2).toFixed(1)}px) rotate(${fly.a.x.toFixed(3)}rad) scale(${fly.k.x.toFixed(3)})`; }
      // where she looks: the food, the letters you type, or you
      const nx = O.x + O.s * .01, ny = O.y + O.s * .30; let L = [0, .1]; if (fly) L = [(fly.x.x - nx) / (small ? 170 : 420), (fly.y.x - ny) / (small ? 220 : 330)]; else if (typing > 0) L = [clamp((form.offsetLeft - form.offsetWidth / 2 + 40 + inp.value.length * 11 - nx) / 300, -.8, .8), .95]; else if (t - pointer.at < 4 && py > -100 && py < H + 60) L = [(px - nx) / (W * .36), (py - ny) / (H * .42)]; else L = [Math.sin(t * .5) * .7, Math.sin(t * .33) * .35 + .1]; L = L.map(v => clamp(v, -1.1, 1.1));
      // nod, shake, or so-so
      let tilt = 0, sway = 0, dip = 0, flare = 0; dog.sp.tilt.k = 60; dog.sp.tilt.c = 9; if (act) { act.t += dt; const a = act.t; if (act.k === 'yes') { const e = smooth(0, .1, a) * (1 - smooth(.75, 1.15, a)); dip = Math.sin(a * 15) * .052 * e; } else if (act.k === 'no') { const e = smooth(0, .10, a) * (1 - smooth(.85, 1.5, a)); tilt = Math.sin(a * 20) * .30 * e; sway = Math.sin(a * 20 + .5) * 1.5 * e; flare = e; dog.sp.tilt.k = 1400; dog.sp.tilt.c = 46; } else { const e = smooth(0, .15, a) * (1 - smooth(1.5, 2.1, a)); tilt = Math.sin(a * 6.2) * .17 * e; } if (a > 2.2) act = null; }
      hy.to = dip * 1.6 + (typing > 0 && !fly ? .02 : 0) + (sniff ? Math.sin(t * 34) * .008 + .02 : 0) - want * .012; hy.k = act ? 900 : 260; hy.c = act ? 40 : 13; hy.step(dt); hx.to = fly?.held ? clamp((fly.x.x - nx) / W, -.4, .4) * .22 * want : 0; hx.step(dt); chew = Math.max(0, chew - dt); happy = Math.max(0, happy - dt);
      jaw.to = chew ? -.026 + Math.sin(chew * 22) * .024 : open ? .042 : want * .038; jaw.step(dt); dog.j.jaw.sy = damp(dog.j.jaw.sy, chew ? .60 + Math.sin(chew * 22) * .20 : sniff ? .72 : 1 + want * .10 + open * .1, 26, dt);
      dog.live(dt, t, { look: [clamp(L[0] + sway, -1.6, 1.6), L[1]], tilt: tilt + (typing > 0 && inp.value.length > 2 ? .10 : 0), hx: hx.x, hy: hy.x, pant: !chew && !sniff && !act && (happy > 0 || want < .1), jaw: jaw.x, ears: want * .9 }); if (flare) { dog.j.earL.a += flare * (.34 + .26 * Math.sin(act.t * 20 + 1.2)); dog.j.earR.a -= flare * (.34 + .26 * Math.sin(act.t * 20 - 1.9)); }
      if (ring) { ring += dt * (900 + ring * 1.1); tint = 1; if (ring > 2600) ring = 0; } else tint = damp(tint, 0, .55, dt);
      gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); S.dots.use({ u_px: [W, H], u_t: calm ? 4 : t, u_ring: [mx, my, ring || (tint > .01 ? 4000 : 0)], u_col: col, u_tint: tint, u_s: small ? 9.5 : 12, u_p: !touch && t - pointer.at < 3 ? [px, py] : [-999, -999], u_tx: tx, u_in: aside = damp(aside, 1, 7, dt) }); S.full.draw();
      dog.draw(place(W, H, O.x - dog.asp * O.s / 2, O.y, O.s));
    },
  });
  return { st, dog, give, ask, find, get busy() { return busy; }, mouth };
}

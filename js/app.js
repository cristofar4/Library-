import {BOOKS, minutes, span} from './books.js';
import {calm, spines, ribbon, edges, type, pendulum, flip, start, every} from './motion.js';
import {makeReader} from './reader.js';
const $ = s => document.querySelector(s), by = id => BOOKS.find(b => b.id === id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), cover = b => `assets/covers/${b.id}.jpg`, art = k => `assets/art/${k}.jpg`;
const words = 'No One Two Three Four Five Six Seven Eight Nine Ten'.split(' '), many = n => words[n] ?? n;

// ---- dates are local calendar days, stored as y-m-d
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`, day = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d); }, plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const need = (b, pace) => Math.max(1, Math.ceil(minutes(b) / pace)), due = l => plus(day(l.start), need(by(l.id), l.pace) - 1), nice = d => d.toLocaleDateString('en', {weekday: 'long', day: 'numeric', month: 'long'});

// ---- saved in this browser only
let S = {loans: [], name: '', pic: 0, places: {}, returned: 0, pace: 30, sample: true};
try { const s = JSON.parse(localStorage.flyleaf); if (Array.isArray(s?.loans)) S = {...S, ...s, loans: s.loans.filter(l => by(l.id))}; } catch {}
if (S.sample && !S.loans.length) S.loans = [['alice', -1, 30], ['peter-pan', 0, 30], ['velveteen-rabbit', 2, 15]].map(([id, n, pace]) => ({id, pace, start: ymd(plus(today(), n))}));
const keep = () => { try { localStorage.flyleaf = JSON.stringify(S.sample ? {...S, loans: []} : S); } catch {} }, mine = () => { if (S.sample) { S.sample = false; S.loans = []; } };

// ---- navbar and moving parts
spines($('#spines'), [['shelves', 'Shelves', '#c4101c', '#fff', 44, 'assets/covers/oz.jpg'], ['dates', 'Dates', '#a9d2f7', '#0b2747', 38, art('reading_07')], ['loans', 'My shelf', '#1b1113', '#fff', 47, art('shelf_09')], ['film', 'Film', '#ffc531', '#3a1c00', 40, 'film/poster.jpg']]);
ribbon($('#ribbon'));
edges([[$('#shelves'), '#f7f3ea', '#e2453f'], [$('#dates'), '#3a221b', '#fffdf6'], [$('#loans'), '#1a0508', '#d9b48a'], [$('#film'), '#090203', '#c4101c'], [$('footer'), '#c4101c', '#f7f3ea']]);
{ const f = plus(today(), 4); $('#dates h2').textContent = `You’ll finish by ${f.toLocaleDateString('en', {weekday: 'long'})}`; }
document.querySelectorAll('[data-type]').forEach(type);

// ---- entrance
const pills = (box, name, list, val, fn) => { const d = document.createElement('div'); d.className = 'pills'; d.innerHTML = list.map(([v, t]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(v) === String(val) ? 'checked' : ''}><span>${t}</span></label>`).join(''); d.addEventListener('change', e => fn(e.target.value)); box.append(d); return d; };
let ring; const fits = m => { const n = BOOKS.filter(b => minutes(b) <= m).length; $('#fit').textContent = m > 9999 ? `All ${n} books are on the ring` : `${many(n)} books fit`; ring?.limit(+m); };
let limit = 99999; pills($('#time'), 'time', [[60, '1 hour'], [180, '3 hours'], [360, '6 hours'], [99999, 'All the time']], limit, v => fits(limit = +v)); fits(limit);
const gl = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } })();
if (gl) import('./ring.js').then(m => m.makeRing($('#ringc'), {calm, onPick: openBook})).then(r => { ring = r; fits(limit); addEventListener('scroll', () => r.scroll(scrollY / innerHeight), {passive: true}); r.scroll(scrollY / innerHeight); r.pause($('#open').open); }).catch(noRing); else noRing();
function noRing(e) { if (e) console.error(e); $('#ring').style.background = `linear-gradient(90deg,#090203e0,#09020340),url(${art('hall_08')}) center/cover`; $('#ringc').hidden = true; $('.ringui>p').textContent = 'Pick a book from the shelves below.'; }
$('#luck').onclick = () => { if (ring) return ring.luck(); const l = BOOKS.filter(b => minutes(b) <= limit); openBook(l[Math.random() * l.length | 0]); };

// ---- shelves
let mood = 'All';
pills($('#moods'), 'mood', ['All', 'Storybook', 'Wonder', 'Sea', 'Space', 'Love', 'Dark', 'True'].map(m => [m, m === 'Storybook' ? 'Storybooks' : m === 'Dark' ? 'After dark' : m]), 'All', v => { mood = v; shelves(); });
const tile = new Map(BOOKS.map(b => { const li = document.createElement('li'); li.dataset.id = b.id; li.innerHTML = `<button type="button"><span class="bk"><q aria-hidden="true">${esc(b.open.length > 150 ? b.open.slice(0, 150).replace(/\s\S*$/, '…') : b.open)}</q><img src="${cover(b)}" alt="" width="600" height="900" loading="lazy"></span><strong>${esc(b.t)}</strong><small>${esc(b.a)}, ${span(minutes(b))}</small></button>`; li.firstChild.onclick = () => openBook(b); return [b.id, li]; }));
const none = Object.assign(document.createElement('li'), {className: 'none', textContent: 'Nothing on the shelves matches that. Try an author’s surname, or choose All.'});
function shelves() { const q = $('#q').value.trim().toLowerCase(), o = $('#sort').value, l = BOOKS.filter(b => (mood === 'All' || b.mood === mood) && (!q || `${b.t} ${b.a} ${b.y} ${b.mood}`.toLowerCase().includes(q))); if (o === 'short') l.sort((a, b) => a.words - b.words); if (o === 'old') l.sort((a, b) => a.y - b.y); if (o === 'az') { const k = b => b.t.replace(/^(the|a) /i, ''); l.sort((a, b) => k(a).localeCompare(k(b))); } if (o === 'shelf') l.sort((a, b) => (b.mood === 'Storybook') - (a.mood === 'Storybook'));
  $('#count').textContent = `${l.length} ${l.length === 1 ? 'book' : 'books'}, every one complete and free to read`; flip($('#grid'), () => $('#grid').replaceChildren(...(l.length ? l.map(b => tile.get(b.id)) : [none]))); }
$('#q').oninput = shelves; $('#sort').onchange = shelves; shelves();

// ---- calendar
let month = new Date(today().getFullYear(), today().getMonth(), 1), fresh = null; const BAR = ['#e5322d', '#2f7fd0', '#f0a81c', '#1f8a5b', '#8a4bc7', '#e56aa0'];
function calendar(dir = 0) {
  const first = plus(month, -((month.getDay() + 6) % 7)), n = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), cells = Math.ceil(((month.getDay() + 6) % 7 + n) / 7) * 7, L = S.loans.map((l, i) => ({...l, i, a: day(l.start), b: due(l)}));
  let h = `<div class="calbar"><button id="calp" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="m15 4-8 8 8 8"/></svg></button><h3 aria-live="polite">${month.toLocaleDateString('en', {month: 'long', year: 'numeric'})}</h3><button id="caln" aria-label="Next month"><svg viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg></button></div><div class="week" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('')}</div><div class="days">`;
  for (let i = 0; i < cells; i++) { const d = plus(first, i), k = ymd(d), inn = d.getMonth() === month.getMonth(); if (!inn) { h += '<div class="day"></div>'; continue; } const end = L.filter(l => ymd(l.b) === k); h += `<div class="day ${i % 7 > 4 ? 'we' : ''} ${k === ymd(today()) ? 'today' : ''}"><span>${d.getDate()}</span>${L.filter(l => l.a <= d && l.b >= d).slice(0, 6).map(l => `<i class="run" style="--bar:${BAR[l.i % 6]};--n:${l.i % 6}"></i>`).join('')}${end.map((l, j) => { const b = by(l.id); return `<button class="pol" data-id="${l.id}" style="--r:${(l.i * 37 % 13) - 6}deg;--o:${j - (end.length - 1) / 2}" aria-label="Finish ${esc(b.t)} on ${nice(d)}. Open the book."><img src="${art(b.art)}" alt=""><span>${esc(b.t)}</span></button>`; }).join('')}</div>`; }
  const soon = L.filter(l => l.b >= today()).sort((a, b) => a.b - b.b)[0]; h += `</div><p>${S.sample ? 'These three loans are examples. Borrow a book and they clear away.' : soon ? `Next to finish: ${esc(by(soon.id).t)}, ${nice(soon.b)}.` : 'Nothing due. Borrow a book and it gets pinned here.'}</p>`;
  $('#cal').innerHTML = h; $('#calp').onclick = () => turn(-1); $('#caln').onclick = () => turn(1); $('#cal').querySelectorAll('.pol').forEach(p => p.onclick = () => openBook(by(p.dataset.id)));
  if (calm) return; if (dir) $('.days').animate([{transform: `perspective(1400px) rotateX(${dir * -70}deg)`, opacity: .2, transformOrigin: '50% 0'}, {transform: 'none', opacity: 1, transformOrigin: '50% 0'}], {duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)'}); }
function turn(d) { month = new Date(month.getFullYear(), month.getMonth() + d, 1); calendar(d); $(d < 0 ? '#calp' : '#caln').focus({preventScroll: true}); }
// polaroids fall onto their day, and the reading line draws itself to them
new IntersectionObserver(([e]) => { if (!e.isIntersecting || calm) return; $('#cal').querySelectorAll('.run').forEach((r, i) => r.animate([{transform: 'scaleX(0)'}, {transform: 'none'}], {duration: 200, delay: 150 + i * 70, fill: 'backwards'})); $('#cal').querySelectorAll('.pol').forEach((p, i) => p.animate([{transform: 'translate(60px,-420px) rotate(60deg) scale(1.9)', opacity: 0}, {opacity: 1, offset: .4}, {transform: 'rotate(-9deg) scale(.93)', offset: .75}, {transform: getComputedStyle(p).transform}], {duration: 850, delay: 350 + i * 170, easing: 'cubic-bezier(.35,0,.4,1)', fill: 'backwards'})); }, {threshold: .35}).observe($('#cal'));

// ---- my shelf and the library card
const FACES = ['flower_06', 'moon_00', 'japan_08', 'desert_02', 'space_10', 'garden_09'];
function loans() { $('#loanmsg').textContent = S.sample ? 'Three example loans, so you can see how it works. Your own start when you borrow.' : S.loans.length ? 'Open a book to carry on from your page.' : 'Your shelf is empty. Pull a book out of the ring or the shelves to fill it.';
  $('#shelf').innerHTML = `<div class="plank">${S.loans.map(l => `<div class="vol" data-id="${l.id}"><button data-open="${l.id}" aria-label="Open ${esc(by(l.id).t)}"><img src="${cover(by(l.id))}" alt=""></button></div>`).join('')}</div>${S.loans.map(l => { const b = by(l.id), p = Math.round((S.places[l.id]?.d || 0) * 100); return `<div class="ticket" data-id="${l.id}"><div><b>${esc(b.t)}</b><br><small>${p ? `${p}% read, finish` : 'Finish'} by ${nice(due(l))}</small></div><button data-back="${l.id}">Return</button></div>`; }).join('')}`; }
$('#shelf').onclick = async e => { const o = e.target.closest('[data-open]'), r = e.target.closest('[data-back]'); if (o) return openBook(by(o.dataset.open)); if (!r) return; const id = r.dataset.back, v = $(`.vol[data-id="${id}"]`); if (!calm) await v.animate([{transform: 'none'}, {transform: 'translateY(-50px) rotate(-12deg)', offset: .35}, {transform: 'translate(-60px,560px) rotate(-80deg)', opacity: 0}], {duration: 560, easing: 'cubic-bezier(.5,0,.8,.5)'}).finished; if (S.sample) mine(); else { S.loans = S.loans.filter(l => l.id !== id); S.returned++; } keep(); refresh(); $('#loanmsg').tabIndex = -1; $('#loanmsg').focus({preventScroll: true}); };
function card() { const m = S.sample ? 0 : S.loans.reduce((a, l) => a + minutes(by(l.id)), 0); $('#card').innerHTML = `<div class="lib"><img src="${art(FACES[S.pic % FACES.length])}" alt=""><input id="nm" aria-label="Your name on the library card" placeholder="Your name" maxlength="18" autocomplete="off"><dl><div><dt>On loan</dt><dd>${S.sample ? 0 : S.loans.length}</dd></div><div><dt>Returned</dt><dd>${S.returned}</dd></div><div><dt>Hours</dt><dd>${Math.round(m / 60)}</dd></div></dl><button id="face">Change the picture</button></div>`; $('#nm').value = S.name; $('#nm').oninput = e => { S.name = e.target.value; keep(); }; $('#face').onclick = () => { S.pic++; keep(); const i = $('.lib>img'); i.src = art(FACES[S.pic % FACES.length]); if (!calm) i.animate([{transform: 'perspective(700px) rotateY(90deg)'}, {transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.3,1.5,.5,1)'}); }; }
pendulum(() => $('.lib'), 4);
function refresh() { calendar(); loans(); card(); } refresh();

// ---- pulling a book out
const dlg = $('#open'); let cur, st, turnTo; const read = makeReader($('#reader'), {load: id => S.places[id], save: (id, p) => { S.places[id] = p; keep(); }}); $('#reader').addEventListener('close', loans);
pills($('#pace'), 'pace', [[15, '15 min'], [30, '30 min'], [60, '1 hour']], S.pace, v => { S.pace = +v; const l = !S.sample && S.loans.find(l => l.id === cur.id); if (l) { l.pace = S.pace; refresh(); } keep(); slip(); });
function slip() { const b = cur, l = !S.sample && S.loans.find(l => l.id === b.id), d = l ? due(l) : plus(today(), need(b, S.pace) - 1); $('#ot').textContent = b.t; $('#oa').textContent = `${b.a}, ${b.y}. About ${span(minutes(b))} to read.`; $('#oq').textContent = b.open; $('#due').textContent = need(b, S.pace) === 1 ? `${l ? 'You finish' : 'You’d finish'} it in one sitting.` : `${l ? 'You finish' : 'You’d finish'} on ${nice(d)}.`; $('#borrow').textContent = l ? 'On your shelf' : 'Borrow it'; $('#borrow').disabled = !!l; $('#full').href = `https://www.gutenberg.org/ebooks/${b.g}`; const pr = $(`#pace-${l ? l.pace : S.pace}`); if (pr) pr.checked = true; }
function openBook(b) { cur = b; slip(); if (!dlg.open) { dlg.showModal(); ring?.pause(true); } if (gl) scene3d(b).catch(e => { console.error(e); flat(b); }); else flat(b); }
const flat = b => { $('#stage').hidden = true; dlg.style.background = `#8d040d url(${cover(b)}) 24% 50%/auto 74% no-repeat`; $('#turn').hidden = true; };
$('#borrow').onclick = () => { mine(); if (!S.loans.some(l => l.id === cur.id)) S.loans.push({id: cur.id, pace: S.pace, start: ymd(today())}); keep(); const d = due(S.loans.at(-1)); month = new Date(d.getFullYear(), d.getMonth(), 1); slip(); refresh(); $('#due').textContent = `Pinned to ${nice(d)}.`; if (!calm) $('#due').animate([{transform: 'scale(1.7) rotate(-7deg)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)'}); };
$('#read').onclick = () => read(cur); $('#shut').onclick = () => dlg.close(); dlg.addEventListener('close', () => { ring?.pause(false); st?.stop(); });
const hop = d => openBook(BOOKS[(BOOKS.indexOf(cur) + d + BOOKS.length) % BOOKS.length]); $('#prev').onclick = () => hop(-1); $('#next').onclick = () => hop(1); $('#turn').onclick = () => turnTo?.();
dlg.addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') hop(1); if (e.key === 'ArrowLeft') hop(-1); });
let making, token = 0;
async function scene3d(b) {
  const my = ++token, M = await (making ??= (async () => { const m = await import('./stage.js'); await Promise.all(['40px "Dela Gothic One"', '40px Newsreader'].map(f => document.fonts.load(f))); const s = new m.Stage($('#stage'), {w: innerWidth, h: innerHeight, dpr: Math.min(devicePixelRatio, 2)}); s.buildRoom(await Promise.all(['secret-garden', 'peter-pan', 'jungle-book', 'grimm', 'oz', 'andersen'].map(m.coverTex))); return {m, s, font: await m.loadFont('assets/fonts/dela.json')}; })());
  const {m, s, font} = M, [cv, im] = await Promise.all([m.coverTex(b.id), m.artImg(b.art)]); if (my !== token || !dlg.open) return; st?.stop(true);
  const book = new m.Book(cv, b.c), burst = new m.Burst(font, b.t, b.bits, {width: 4.6, max: 1.05}); book.spreads = [[m.pagePlain(), m.pagePlain('Flyleaf')], [m.pageArt(im), m.pageTitle(b, b.y)], [m.pagePlain(), m.pageText(b)]]; s.scene.add(book.group, burst.group);
  let raf, t0 = performance.now(), page = 1, from = 1, pt = -9, W, H, px = 0, py = 0, mx = 0, my2 = 0; const mv = e => { mx = e.clientX / innerWidth - .5; my2 = e.clientY / innerHeight - .5; }; addEventListener('pointermove', mv);
  const lay = () => { W = innerWidth; H = innerHeight; s.size(W, H); const side = W > 860; side ? s.cam.setViewOffset(W, H, W * .17, 0, W, H) : s.cam.setViewOffset(W, H, 0, H * .23, W, H); }; lay();
  turnTo = () => { from = page; page = page === 1 ? 2 : 1; pt = (performance.now() - t0) / 1000; $('#turn').textContent = page === 1 ? 'Turn the page' : 'Turn back'; if (calm) frame(9); }; $('#turn').textContent = 'Turn the page';
  function frame(t) { if (innerWidth !== W || innerHeight !== H) lay(); const {ease: E, clamp: C} = m, pull = E(C(t / .9)), op = E(C((t - .75) / .8)), g = book.group; px += (mx - px) * .06; py += (my2 - py) * .06;
    g.position.set(-(1 - pull) * 5, (1 - pull) * 1.4 + pull * (.4 - 1.9 * op) + Math.sin(t * 1.6) * .04, -2.6 + pull * 4.4); g.rotation.set(-.95 * op + py * .1, (1 - pull) * 1.5 + Math.sin(Math.PI * pull) * -1.1 + .08 * op + px * .22, -.12 * op + (1 - op) * .1 * pull); g.scale.setScalar(.7 + .3 * pull + .08 * op); book.open(op);
    const a = C((t - 1.35) / .7), k = calm ? 1 : E(C((t - pt) / .75)); book.page(pt > 0 ? from + (page - from) * k : E(a)); burst.group.position.set(0, W / H < .9 ? 1.45 : 1.95, 1.6); burst.group.scale.setScalar(W / H < .9 ? .8 : 1); burst.group.rotation.set(-.06 + py * .12, .1 + px * .3, .07); const away = page === 2 ? C((t - pt) / .5) : 0; burst.set(pt > 0 && page === 1 ? t - pt - .3 : t - 1.75, away);
    const tall = W / H < .9; s.cam.position.set(px * 1.1, 1.7 - py * .5, tall ? 14.5 + (.9 - W / H) * 12 : 13); s.look.set(0, .2, 0); s.render(); }
  const loop = n => { frame((n - t0) / 1000); raf = requestAnimationFrame(loop); }; $('#stage').hidden = false; if (calm) { frame(9); addEventListener('resize', st0); } else raf = requestAnimationFrame(loop); function st0() { frame(9); }
  st = {stop(swap) { cancelAnimationFrame(raf); removeEventListener('pointermove', mv); removeEventListener('resize', st0); s.scene.remove(book.group, burst.group); burst.dispose(); book.spreads.flat().forEach(x => x.dispose()); cv.dispose(); book.group.traverse(o => o.geometry?.dispose()); st = null; if (!swap) token++; }};
}

// ---- film
const vid = $('#vid'), CH = [[0, 'Behind the shelf', 1.3], [4, 'Alice', 5.3], [6, 'Peter Rabbit', 7.3], [8, 'Moby-Dick', 9.3], [10, 'Oz', 11.3], [12, 'Dracula', 13.3], [14, 'Secret Garden', 15.3], [18, 'The vortex', 19.5], [22.5, 'Curtain', 24.4]];
$('#chapters').innerHTML = CH.map(([t, n], i) => `<li><button data-t="${t}" style="--r:${(i * 29 % 11) - 5}deg"><img src="film/ch${i}.jpg" alt="" loading="lazy"><span>${n}</span></button></li>`).join('');
$('#chapters').onclick = e => { const b = e.target.closest('button'); if (b) { vid.currentTime = +b.dataset.t; vid.play().catch(() => {}); } };
vid.ontimeupdate = () => { let n = 0; CH.forEach((c, i) => { if (vid.currentTime >= c[0]) n = i; }); [...$('#chapters').querySelectorAll('button')].forEach((b, i) => b.classList.toggle('on', i === n && vid.currentTime > 0)); };
new IntersectionObserver(([e]) => { if (!e.isIntersecting) vid.pause(); }).observe(vid);
if (!calm) every(() => { const r = $('.player').getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) $('#vid').style.transform = `rotateY(${((r.top + r.height / 2) / innerHeight - .5) * 22}deg)`; });

// ---- footer: letters stand like books and topple as the page ends
$('#giant').innerHTML = [...'Flyleaf'].map(c => `<i>${c}</i>`).join('');
if (!calm) { const L = [...$('#giant').children], q = L.map(() => ({a: 0, v: 0})); every(v => { const r = $('#giant').getBoundingClientRect(); if (r.top > innerHeight) { q.forEach((s, i) => { s.a = -24 - i * 5; }); return; } q.forEach((s, i) => { s.v += -s.a * .035 + v * .02 * Math.cos(i * 1.4); s.v *= .91; s.a += s.v; L[i].style.transform = `rotate(${s.a.toFixed(2)}deg) translateY(${(-Math.abs(s.a) * .35).toFixed(1)}px)`; }); }); }
fetch('assets/art/sources.json').then(r => r.json()).then(j => $('#credits').replaceChildren(...Object.entries(j).map(([k, u]) => { const li = document.createElement('li'), a = document.createElement('a'), i = new Image(); a.href = u; a.target = '_blank'; a.rel = 'noopener'; i.src = art(k); i.loading = 'lazy'; i.alt = `Pinterest image: ${k.replace('_', ' ')}`; a.append(i); li.append(a); return li; }))).catch(() => {});
start();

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

// ---- getting about
function go(id, focus = true) { const e = $(id), y = id === '#story' ? 0 : e.offsetTop + 1, a = scrollY, d = y - a; const land = () => { if (!focus) return; const h = $('h1,h2', e); h.tabIndex = -1; h.focus({ preventScroll: true }); }; if (calm || Math.abs(d) < 4) { scrollTo(0, y); land(); return; } const T = cl(Math.abs(d) / innerHeight * 190, 500, 1500), t0 = performance.now(); snd.whoosh(); let bad = false; const stop = () => { bad = true; }; for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, stop, { once: true, passive: true }); const off = every(() => { const k = cl((performance.now() - t0) / T), q = k < .5 ? 8 * k ** 4 : 1 - 8 * (1 - k) ** 4; if (bad) return off(); scrollTo(0, a + d * q); if (k >= 1) { off(); land(); } }); }
const rope = tightrope({ go });
$$('a[href="#shelf"]').forEach(a => a.addEventListener('click', e => { if (a.closest('#rope')) return; e.preventDefault(); go('#shelf'); })); $('#skipstory').onclick = () => go('#shelf');

// ---- the story, driven by the scrollbar
const stage = $('.stage'), sec = $('#story'), canvas = $('canvas', stage); let story, g = 0, forced = null;
const progress = () => cl((scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight));
async function begin() {
  const { Story, SCREENS, at } = await import('./story/index.js'); sec.style.height = `calc(${(SCREENS * .74).toFixed(2)} * 100vh + 100vh)`; rope.lay(); const lite = Math.min(innerWidth, innerHeight) < 700 || navigator.deviceMemory < 4; story = new Story(canvas, { lite }); const dpr = Math.min(devicePixelRatio || 1, lite ? 1.75 : 2); story.k = dpr > 1.4 ? .8 : 1; let w = 0, h = 0; const fit = () => { const W = stage.clientWidth, H = stage.clientHeight; if (W === w && H === h) return; w = W; h = H; story.size(W, H, dpr); }; fit(); await story.open(); addEventListener('resize', fit); stage.classList.add('ready'); story.rest();
  let t0 = null, slow = 0, n = 0, sum = 0, first = true, ptr = null; g = progress();
  stage.addEventListener('pointermove', e => { ptr = [e.clientX / w * 2 - 1, 1 - e.clientY / h * 2, 1]; }, { passive: true }); stage.addEventListener('pointerleave', () => { if (ptr) ptr[2] = 0; }); const P = [0, 0, 0];
  seen(stage, (t, dt) => { if (document.hidden) return; t0 ??= t; const G = forced ?? progress(); g += (G - g) * (1 - Math.exp(-dt * (forced == null ? 10 : 60))); if (Math.abs(G - g) < 1e-5) g = G; if (ptr) { for (let i = 0; i < 2; i++) P[i] += (ptr[i] - P[i]) * .2; P[2] += (ptr[2] - P[2]) * .05; story.pointer(P[0], P[1], P[2]); } const ok = story.frame(g, t - t0); if (ok && first) { first = false; stage.classList.add('on'); } stage.classList.toggle('late', !ok); if (!ok) $('.wait', stage).textContent = 'Fetching the next page…'; stage.classList.toggle('mid', g > .035 && g < .97); const o = cl(1 - (g - .006) / .022); hero.style.opacity = o; hero.style.visibility = o ? 'visible' : 'hidden'; hero.style.transform = `translateY(${(1 - o) * -30}px)`; snd.story(story.now, story.p, story, dt);
    // keep it smooth: give up pixels before giving up frames
    sum += dt; if (++n === 24) { const a = sum / n; n = sum = 0; if (a > .025 && story.k > .42) { story.k *= .84; story.apply(); } else if (a < .0125 && story.k < 1 && ++slow > 6) { slow = 0; story.k = Math.min(1, story.k * 1.1); story.apply(); } } }, { margin: '0px' });
  window.story = story; window.storyAt = at;
}
const hero = $('.hero'); if (!calm && !window.NOSTORY) begin().catch(e => { console.warn(e); sec.classList.add('flat'); }); else sec.classList.add('flat');

// ---- the story plays itself, with sound
function live() { go('#story', false); }

// ---- floors
const read = reader(), openBook = bookPage({ read, text: b => { go('#inbox', false); texts.talk(b); } }); shelf({ open: openBook });
const texts = inbox({ read, open: openBook }); dates({ read, open: openBook, go }); card({ go, open: openBook }); film({ live }); foot({ go }); bag({ read, open: openBook, go }); menu(); walkers();
$$('[data-swell]').forEach(h => { if (h.textContent.trim() && !h.querySelector('.w')) swell(h); });
watch(() => { const n = S.loans.length, b = $('#bagn'); b.hidden = !n; b.textContent = n; $('#bagbtn').setAttribute('aria-label', n ? `My bag, ${n} ${n === 1 ? 'book' : 'books'}` : 'My bag, empty'); });

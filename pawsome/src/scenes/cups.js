// Pick your pup cup. A coffee shop slider where the drink looks back at you: six flavours on one endless shelf,
// a real dog under the cream of each, and a barista who has never spelled a name right.
import { $, $$, Spring, Stage, calm, clamp, damp, ease, el, lerp, onSize, pick, pointer, rand, smooth, touch, tween, wait } from '../lib/core.js';
import { Dog } from '../lib/dog.js';
import { geometry, image, place, program, texture } from '../lib/gl.js';
import { pipe } from '../lib/pipe.js';
import { keep } from '../lib/keep.js';
import { bus, buzz, crumbs, sound, store } from '../lib/play.js';
import { cups, wrong } from '../data/cups.js';

const VS = `layout(location=0) in vec2 a; uniform mat3 u_m; uniform vec2 u_o; out vec2 v; void main(){ v=a; vec3 q=u_m*vec3(a-u_o,1.); gl_Position=vec4(q.xy,0.,q.z); }`;
// a picture, or two frames of a tumbling thing mixed together, in or out of focus
const PIC = `in vec2 v; out vec4 o; uniform sampler2D u_tex; uniform vec4 u_r0; uniform vec4 u_r1; uniform float u_mix; uniform float u_soft; uniform float u_lod; uniform float u_a; uniform vec4 u_wash; uniform float u_l;
vec4 S(vec2 q){ q=clamp(q,0.,1.); vec4 a=texture(u_tex,u_r0.xy+q*u_r0.zw); return u_mix>0.?mix(a,texture(u_tex,u_r1.xy+q*u_r1.zw),u_mix):a; }
vec4 D(vec2 q){ if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return vec4(0.); return textureLod(u_tex,u_r0.xy+q*u_r0.zw,u_lod); }
void main(){ vec4 c; if(u_soft<=0.) c=S(v); else { c=vec4(0.); for(int i=0;i<14;i++){ float h=float(i)*2.399; c+=D(v+vec2(cos(h),sin(h))*u_soft*sqrt((float(i)+.5)/14.)); } c/=14.; } c.rgb=mix(c.rgb*u_l,u_wash.rgb*c.a,u_wash.a); o=c*u_a; }`;
// the paper cup: light and shadow come from a 3D render, the print is wrapped around it live so it can turn
const CUP = `in vec2 v; out vec4 o; uniform sampler2D u_shade; uniform sampler2D u_spec; uniform sampler2D u_label; uniform float u_rot; uniform float u_a; uniform vec4 u_wash;
void main(){ vec4 s=texture(u_shade,v); if(s.a<.004){ o=vec4(0.); return; } vec2 p=vec2(168.,520.)+v*vec2(464.,592.); float X=(p.x-400.)/465.1, Y=(640.-p.y)/465.1, h=.95+Y/.97437, R=.42;
  for(int i=0;i<4;i++){ R=.355+.1082*h; h=.95+(Y+sqrt(max(R*R-X*X,0.))*.22495)/.97437; } float th=asin(clamp(X/R,-.9995,.9995));
  vec3 c=texture(u_label,vec2(th/6.283185+.5+u_rot,1.-h/1.34)).rgb*s.rgb/s.a*1.06+texture(u_spec,v).rgb*.9; o=vec4(mix(c,u_wash.rgb,u_wash.a),1.)*s.a*u_a; }`;
const SHADE = `in vec2 v; out vec4 o; uniform vec4 u_c; void main(){ vec2 p=(v-.5)*2.; float d=dot(p,p); o=vec4(u_c.rgb,1.)*u_c.a*(exp(-d*3.2)*.75+exp(-d*16.)*.45)*smoothstep(1.,.7,d); }`;
const FX = 400, CREAM = 404, BITS = { bean: 0, cube: 1, cookie: 2, stick: 3, choc: 4, foam: 5 }, TAU = Math.PI * 2, N = cups.length, REST = 1.5 / 7 - .5, mod = (a, n) => ((a % n) + n) % n;

/* ---------- the print ---------- */
function print(c, w = 1280) {
  const h = w / 2, C = document.createElement('canvas'), x = C.getContext('2d'); C.width = w; C.height = h; x.fillStyle = '#fffaf2'; x.fillRect(0, 0, w, h); x.fillStyle = c.deep; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  // PAWSOME goes once around, so you read it as the cup turns
  const top = h * .27, tall = h * .47; [...'PAWSOME'].forEach((l, i) => { x.save(); x.translate((i + .5) / 7 * w, top + tall); x.font = `1000 200px Head`; const m = x.measureText(l), W = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, H = m.actualBoundingBoxAscent, k = w / 7 * .90 / W; x.scale(k, tall / H); x.fillText(l, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 0); x.restore(); });
  const n = 3; x.fillRect(0, h * .795, w, h * .085); x.fillStyle = '#fffaf2'; x.font = `800 ${h * .055}px Head`; const u = w / n, line = `${c.n.toUpperCase()}  \u2022  100% DOG`; for (let i = 0; i < n; i++) x.fillText(line, (i + .5) * u, h * .857, u * .90);
  x.fillStyle = c.deep; x.font = `700 ${h * .032}px Text`; ['Like coffee, but it licks you back', 'Caution: contents may be excited', 'Do not leave alone with shoes'].forEach((s, i) => x.fillText(s, (i + .5) * u, h * .935)); return C;
}
/** the order side: a box for the name, straight at you */
function ticket(c, w = 1280) {
  const h = w / 2, C = document.createElement('canvas'), x = C.getContext('2d'); C.width = w; C.height = h; x.fillStyle = '#fffaf2'; x.fillRect(0, 0, w, h); const m = w / 2, B = { x: m - w * .176, y: h * .33, w: w * .352, h: h * .33 };
  x.fillStyle = c.deep; x.fillRect(0, h * .23, w, h * .012); x.fillRect(0, h * .795, w, h * .085); x.textAlign = 'center'; x.font = `800 ${h * .055}px Head`; x.fillStyle = '#fffaf2'; for (let i = 0; i < 3; i++) x.fillText(c.n.toUpperCase(), (i + .5) * w / 3, h * .857);
  x.fillStyle = c.deep; x.font = `760 ${h * .045}px Head`; x.fillText('MADE FOR', m, h * .305); x.lineWidth = h * .008; x.strokeStyle = c.deep; x.beginPath(); x.roundRect(B.x, B.y, B.w, B.h, h * .04); x.fillStyle = '#fff'; x.fill(); x.stroke();
  x.font = `700 ${h * .042}px Text`; x.textAlign = 'left'; [['Dog', 1], ['Decaf', 0], ['Cat', 0]].forEach(([t, on], i) => { const X = m - w * .155 + i * w * .113, Y = h * .715, q = h * .042; x.lineWidth = h * .007; x.strokeStyle = x.fillStyle = c.deep; x.strokeRect(X, Y - q * .86, q, q); x.fillText(t, X + q * 1.5, Y); if (on) { x.lineWidth = h * .013; x.strokeStyle = '#0b1b3a'; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + q * .1, Y - q * .5); x.lineTo(X + q * .45, Y - q * .05); x.lineTo(X + q * 1.25, Y - q * 1.25); x.stroke(); } });
  for (const s of [-1, 1]) { x.save(); x.translate(m + s * w * .34, h * .52); x.textAlign = 'center'; x.font = `800 ${h * .06}px Head`; x.fillText('PAWSOME', 0, 0); x.restore(); } return { C, B };
}

export function coffee() {
  const sec = $('#cups'), box = $('#cu-top'), bgs = $('#cu-bgs'), tags = $$('#cu-tags span'), say = $('#cu-say'), picks = $$('#cu-pick button'), A = $('#cu-a'), B = $('#cu-b'), Q = $('#cu-c'); if (!sec) return;
  let L = {}, cur = -1, prog, quad, T = {}, tex = [], sheet, spin = 0, mode = 'pick', drag = null, target = 0, pen = null, made = null, blobs = [], big = false, posed = false, hush = 0;
  const pos = new Spring(0, 90, 15), cam = { s: new Spring(1, 60, 12), y: new Spring(0, 60, 13) }, one = i => cups[mod(i, N)];
  // every cup on the shelf: how far the dog is out, how the cup is turned, what is stuck to his head
  const P = cups.map((c, i) => ({ c, i, pop: new Spring(0, 150, 11), out: false, squash: new Spring(0, 260, 12), rot: rand(.2), rv: 0, dollop: 0, side: rand(12), dog: new Dog(c.dog), look: [0, 0], jaw: 0, hold: 0 }));
  const flo = cups.map((c, k) => Array.from({ length: innerWidth < 820 ? 11 : 16 }, (_, i) => { const n = innerWidth < 820 ? 11 : 16, a = (i + rand(-.3, .3)) / n * TAU + k, z = i % 4 === 0 ? rand(.6, 1) : rand(-1, .15); return { kind: BITS[c.bits[i % c.bits.length]], x: z > .5 ? pick([-1, 1]) * rand(.80, 1.04) : Math.cos(a) * rand(.68, 1.05), y: z > .5 ? lerp(-.62, .9, i / n) : Math.sin(a) * rand(.62, 1.02) - .06, z, s: (z > .5 ? rand(1.5, 2) : lerp(.55, .95, (z + 1) / 1.15) * rand(.85, 1.15)), r: rand(TAU), sp: rand(.35, .9) * pick([-1, 1]), f: rand(12), ph: rand(TAU), ox: 0, oy: 0, vx: 0, vy: 0 }; }));

  /* ---------- the posters behind ---------- */
  function poster(i, from) {
    const c = one(i), d = el('div', 'cu-bg'), W = el('div', 'cu-word'); d.style.cssText = `--bg:${c.bg};--glow:${c.glow};--word:${c.word};--x:${L.cx}px;--y:${L.cy}px;--wy:${L.wy}px;--rh:${L.rh}px;--gap:${L.gap}px`; d.append(W); bgs.append(d); d.dataset.i = i;
    for (const row of L.small ? c.rows : [c.rows.join('')]) { const r = el('div'); W.append(r); lay(r, row); } const ls = $$('i', d);
    if (from == null || calm) { [...bgs.children].forEach(x => x !== d && x.remove()); return; }
    d.animate([{ clipPath: `circle(0px at ${L.cx}px ${L.cy}px)` }, { clipPath: `circle(${Math.hypot(L.w, L.h)}px at ${L.cx}px ${L.cy}px)` }], { duration: 760, easing: 'cubic-bezier(.45,0,.2,1)' }).finished.then(() => { while (bgs.firstChild && bgs.firstChild !== d) bgs.firstChild.remove(); }).catch(() => {});
    ls.forEach((l, k) => { const to = l.style.transform; l.animate([{ transform: `translateY(${from > 0 ? 105 : -105}%) ${to}` }, { transform: to }], { duration: 720, delay: 60 + 34 * k, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
  }
  // letters of one row, all the same height, stretched until they fill the width
  function lay(row, word) {
    const fs = L.rh / .716, W = L.w - L.edge * 2, air = L.rh * .045, probe = s => { row.innerHTML = ''; const e = [...word].map(l => { const i = el('i', '', l); i.style.fontSize = fs + 'px'; i.style.fontStretch = s + '%'; row.append(i); return i; }); return [e, e.reduce((a, i) => a + i.offsetWidth, 0)]; };
    const need = W - air * (word.length - 1), [, a] = probe(25), [, b] = probe(151); let s = clamp(25 + (need - a) / Math.max(1, b - a) * 126, 25, 151), [e, w] = probe(s); if (Math.abs(w - need) > 6 && s > 25 && s < 151) { s = clamp(s + (need - w) / Math.max(1, b - a) * 126, 25, 151); [e, w] = probe(s); }
    let X = L.edge; const k = clamp(need / w, .4, 1.7); for (const i of e) { const q = i.offsetWidth; i.style.transform = `translate(${X}px,0) scaleX(${k})`; X += q * k + air; }
  }
  onSize(() => {
    const w = box.clientWidth, h = box.clientHeight, small = w <= 820; if (!w) return; const tight = small && h < 700; Object.assign(L, { w, h, small, edge: small ? 10 : w * .025 });
    // the shelf: where the cup stands and how big one cup pixel is
    const base = small ? h - (tight ? 192 : 205) : h - 58, room = base - (small ? (tight ? 112 : 134) : 58); L.s = Math.min(room / 1160, small ? w / 700 : w / 1500); L.cx = w / 2; L.base = base; L.cy = base - 700 * L.s; L.step = small ? w * .70 : Math.min(w * .197, 300 * L.s + 200); L.far = small ? .52 : .46;
    if (small) { L.wy = tight ? 130 : 146; L.gap = 10; L.rh = clamp((base - 46 - L.wy - L.gap) / 2, 90, 200); } else { L.wy = 98; L.rh = Math.max(220, h * .50); L.gap = 0; }
    if (cur >= 0) poster(cur); where();
  });
  document.fonts?.load('1000 100px Head').then(() => { if (cur >= 0) poster(cur); T.fresh = true; });

  /* ---------- choosing ---------- */
  const X = i => L.cx + (i - pos.x) * L.step, near = i => clamp(1 - Math.abs(i - pos.x)), size = i => L.s * lerp(L.far, 1, smooth(0, 1, near(i)));
  function choose(i, quick) {
    const d = i - target; target = i; pos.to = i; if (cur === i) return; const was = cur; cur = i; const c = one(i); sec.style.setProperty('--bg', c.bg); sec.style.setProperty('--ink-c', c.ink); poster(i, was < 0 || quick ? null : d || 1);
    picks.forEach((b, k) => b.setAttribute('aria-pressed', k === mod(i, N))); say.innerHTML = `<b>${c.n}</b> ${c.say}`; tags.forEach(t => t.classList.remove('on')); if (mode !== 'pick') back(); if (was >= 0) { sound('whoosh'); store.set('cup', mod(i, N)); }
    const me = i; setTimeout(() => { if (cur !== me) return; tags.forEach((t, k) => { t.textContent = c.tags[k]; }); where(); tags.forEach(t => t.classList.add('on')); }, quick || calm ? 60 : 620);
  }
  const near6 = k => { const t = mod(target, N); let d = k - t; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return target + d; };
  picks.forEach((b, k) => b.addEventListener('click', () => { if (mod(cur, N) === k) return pop(P[k], 1); choose(near6(k)); }));
  function where() { if (!L.w) return; const s = L.s, [a, b] = tags; const put = (t, x, y) => { t.style.translate = `${clamp(x, 8, L.w - t.offsetWidth - 8)}px ${y}px`; }; if (L.small) { put(a, L.cx - 330 * s - a.offsetWidth * .5, L.base - 1010 * s); put(b, L.cx + 200 * s, L.base - 330 * s); } else { put(a, L.cx - 300 * s - a.offsetWidth, L.base - 930 * s); put(b, L.cx + 330 * s, L.base - 690 * s); } }

  /* ---------- the dog in the cream ---------- */
  function splash(p, n = 14, k = 1) { const s = size(at(p)), x = X(at(p)), y = L.base - (1108 - 330) * s; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rand(-1.15, 1.15), v = rand(380, 1050) * k * (.55 + s); blobs.push({ x: x + rand(-120, 120) * s, y: y + rand(-30, 40) * s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(.20, .62) * s * 144, r: rand(TAU), vr: rand(-7, 7), f: rand(12), t: 0 }); } if (blobs.length > 70) blobs.splice(0, blobs.length - 70); }
  const at = p => { let i = p.i + N * Math.round((pos.x - p.i) / N); return i; };
  function pop(p, again) { // under he goes, up he comes
    if (again) { p.hold = .20; p.pop.to = .18; p.out = false; buzz(10); sound('splat'); return; }
    p.out = true; p.pop.to = 1; p.pop.v = Math.max(p.pop.v, 7.5); p.squash.v += 9; p.dollop = calm ? 0 : 3.2; p.side = rand(12); p.jaw = .5; if (!calm) splash(p, 16); sound('pop'); setTimeout(() => sound(p.c.id === 'espresso' ? 'yip' : 'bark'), 90); shove(X(at(p)), L.cy, 620);
  }
  const shove = (x, y, f) => { for (const b of flo[mod(cur, N)]) { const [bx, by] = spot(b, cur), d = Math.hypot(bx - x, by - y) || 1, k = f * clamp(1.3 - d / (L.w * .9), .1, 1); b.vx += (bx - x) / d * k; b.vy += (by - y) / d * k; } };
  const spot = (b, i) => { const deep = 1 + b.z * .55; return [L.cx + b.x * L.w * .52 + (i - pos.x) * L.w * deep + b.ox + (touch ? 0 : (pointer.x / innerWidth - .5) * -26 * (b.z + 1.2)), L.h * .47 + b.y * L.h * .40 + b.oy + Math.sin(ck * .7 * Math.abs(b.sp) + b.ph) * 9 * deep]; };
  let ck = 0;

  /* ---------- ordering ---------- */
  const show = m => { mode = m; A.hidden = m !== 'pick'; B.hidden = m !== 'name'; Q.hidden = m !== 'done'; box.classList.toggle('busy', m !== 'pick'); if (m !== 'pick') tags.forEach(t => t.classList.remove('on')); };
  function back() { show('pick'); cam.s.to = 1; cam.y.to = 0; pen = null; for (const p of P) if (p.mine) { gl().deleteTexture(p.mine); p.mine = null; p.rv += 1.6; } }
  const gl = () => st.gl; const face = () => P[mod(cur, N)];
  $('#cu-order').addEventListener('click', () => { show('name'); cam.s.to = 1.10; const i = $('#cu-name'); i.value = store.get('me', ''); i.focus({ preventScroll: true }); i.select(); sound('click'); });
  B.addEventListener('submit', e => { e.preventDefault(); const i = $('#cu-name'), n = i.value.trim(); if (!n) { i.focus(); i.animate([{ translate: '-7px' }, { translate: '7px' }, { translate: '0' }], { duration: 160, iterations: 2 }); return; } store.set('me', n); i.blur(); serve(wrong(n)); });
  async function serve(name) {
    const p = face(), c = p.c, k = ticket(c, big ? 1792 : 1280); show('busy'); cam.s.to = L.small ? 1.34 : 1.42; cam.y.to = L.small ? .06 : -.10; made = { name, c }; sound('whoosh');
    if (st.ready) { // one fast turn hides the change of print
      const g = st.gl; let swapped = false; const r0 = p.rot, turn = 2 + mod(-r0, 1); p.busy = true; p.rv = 0;
      await tween(calm ? .01 : 1.25, q => { p.rot = r0 + turn * q; if (!swapped && q > .55) { swapped = true; p.mine = texture(g, k.C, { repeat: true }); } }, ease.io); if (!swapped) p.mine = texture(g, k.C, { repeat: true }); p.rot = 0; await wait(calm ? 0 : 160); await write(p, k, name); p.busy = false;
    }
    if (!made || made.name !== name) return; $('#cu-done').innerHTML = `<b>${name}.</b>Nailed it. Next!`; show('done'); p.jaw = .5; sound('bark'); buzz([10, 30, 10]); cam.s.to = 1.12; cam.y.to = 0; bus.emit('order', { name: name[0] + name.slice(1).toLowerCase(), cup: c.n });
    const r = box.getBoundingClientRect(); if (!calm) crumbs(r.left + L.cx, r.top + L.cy + 60, 16, [c.bg, '#e3f740', '#ffffff']);
  }
  // a real pen: every letter is drawn stroke by stroke in its box
  async function write(p, k, name) {
    const g = st.gl, { C, B: b } = k, x = C.getContext('2d'), S = pipe(name, b.x + b.w / 2, b.y + b.h * .15, b.w * .90, b.h * .70, .74), w = C.width, h = C.height, path = []; x.strokeStyle = x.fillStyle = '#0b1b3a'; x.lineCap = x.lineJoin = 'round'; const wob = name.length;
    // each letter leans its own way, like handwriting on a round cup
    const mid = {}; for (const s of S) for (const [X] of s.p) { const m = mid[s.i] ??= [1e9, -1e9]; m[0] = Math.min(m[0], X); m[1] = Math.max(m[1], X); }
    for (const s of S) { const pts = [], n = s.i + wob, lean = Math.sin(n * 2.4) * .07, cx = (mid[s.i][0] + mid[s.i][1]) / 2, cy = b.y + b.h / 2, dy = Math.sin(n * 1.9) * b.h * .045, z = 1 + Math.sin(n * 3.1) * .05, c1 = Math.cos(lean), s1 = Math.sin(lean); let run = 0; s.p.forEach(([X, Y], i) => { const a = (X - cx) * z, q = (Y - cy) * z, P = [cx + a * c1 - q * s1, cy + a * s1 + q * c1 + dy]; if (i) { const o = pts.at(-1).raw, d = Math.hypot(P[0] - o[0], P[1] - o[1]), m = Math.max(1, Math.round(d / 6)); for (let k = 1; k <= m; k++) { run += d / m; const X1 = lerp(o[0], P[0], k / m), Y1 = lerp(o[1], P[1], k / m), e = Math.sin(run / b.h * 9 + n) * s.r * .3; const v = [X1 + e, Y1 + e * .5]; v.raw = [X1, Y1]; pts.push(v); } } else { const v = [...P]; v.raw = P; pts.push(v); } }); path.push(...pts.map((q, i) => ({ q, up: i === 0, r: s.r }))); }
    let n = 0; const sub = document.createElement('canvas'); sub.width = Math.ceil(b.w); sub.height = Math.ceil(b.h); const y = sub.getContext('2d'), send = done => { if (!p.mine || !st.gl) return; y.drawImage(C, -Math.floor(b.x), -Math.floor(b.y)); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, p.mine); g.texSubImage2D(g.TEXTURE_2D, 0, Math.floor(b.x), Math.floor(b.y), g.RGBA, g.UNSIGNED_BYTE, sub); g.generateMipmap(g.TEXTURE_2D); };
    const go = q => { const to = Math.floor(q * path.length); let moved = false; while (n < to) { const e = path[n], a = path[n - 1]; x.lineWidth = e.r * 2; if (!e.up && a) { x.beginPath(); x.moveTo(...a.q); x.lineTo(...e.q); x.stroke(); } if (e.up) sound('scrib'); n++; moved = true; } if (moved) { send(); const e = path[Math.min(n, path.length) - 1]; pen = { u: e.q[0] / w, v: e.q[1] / h, up: path[n]?.up ? 1 : 0, p }; } };
    await tween(calm ? .01 : clamp(path.length / 230, .9, 2.6), go, t => t); go(1); send(); if (pen) pen.off = 1; await wait(calm ? 0 : 350); pen = null;
  }
  $('#cu-more').addEventListener('click', () => { made = null; back(); tags.forEach(t => t.classList.add('on')); face().out && pop(face(), 1); });
  $('#cu-save').addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { await keep(await picture(), `pup-cup-${made.name.toLowerCase()}.png`, `A ${made.c.n.toLowerCase()} pup cup for ${made.name}`, b); sound('ding'); } finally { b.disabled = false; } });
  /** one cup alone on a clear canvas, k = how many pixels per cup pixel */
  function shot(k) { const k0 = st.k, cw = st.c.width, ch = st.c.height, L0 = { ...L }, C = el('canvas'); C.width = 860 * k; C.height = 1400 * k; Object.assign(L, { w: 860, h: 1400, s: 1, cx: 430, base: 1330 }); st.c.width = C.width; st.c.height = C.height; st.k = k; posed = true; try { paint(st.gl, 0, ck); C.getContext('2d').drawImage(st.c, 0, 0); } finally { posed = false; Object.assign(L, L0); st.k = k0; st.c.width = cw; st.c.height = ch; } return C; }
  // a 4:5 picture to keep
  async function picture() {
    await document.fonts.load('1000 100px Head'); const W = 1080, H = 1350, c = made.c, C = el('canvas'), x = C.getContext('2d'); C.width = W; C.height = H; const g = x.createRadialGradient(W / 2, H * .47, 40, W / 2, H * .47, W * .82); g.addColorStop(0, c.glow); g.addColorStop(1, c.bg); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = c.word; x.textBaseline = 'alphabetic'; c.rows.forEach((r, j) => { const tall = 492; x.font = '1000 200px Head'; const m = x.measureText(r), w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft; x.save(); x.translate(34, 44 + tall + j * (tall + 26)); x.scale((W - 68) / w, tall / m.actualBoundingBoxAscent); x.fillText(r, m.actualBoundingBoxLeft, 0); x.restore(); });
    if (st.ready) { const k = .93, q = shot(k); x.drawImage(q, W / 2 - q.width / 2, H - 66 - q.height); }
    x.fillStyle = c.ink; x.textAlign = 'center'; x.font = '800 44px Head'; x.fillText('PAWSOME', W / 2, H - 62); x.font = '500 27px Text'; x.fillText('Spelling by dogs.', W / 2, H - 24); return C;
  }

  /* ---------- hands ---------- */
  const hit = (x, y) => { for (const d of [0, 1, -1]) { const i = Math.round(pos.x) + d, p = P[mod(i, N)], s = size(i), fx = (x - X(i)) / s + FX, fy = (y - L.base) / s + 1108; if (fx > 60 && fx < 740 && fy > 60 && fy < 1120) return { i, p, on: fy > 560 && Math.abs(fx - FX) < 240 ? 'cup' : 'dog' }; } return null; };
  box.addEventListener('pointerdown', e => { if (e.target.closest('.cu-ui') || e.button || mode === 'busy') return; const [x, y] = st.at(e.clientX, e.clientY); drag = { x, y, x0: x, p0: pos.x, t: performance.now(), id: e.pointerId, vx: 0, lx: x, lt: performance.now(), on: false }; });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = st.at(e.clientX, e.clientY), dx = x - drag.x0; if (!drag.on) { if (Math.abs(dx) < 9) return; if (Math.abs(y - drag.y) > Math.abs(dx) * 1.2) { drag = null; return; } drag.on = true; box.classList.add('drag'); } const n = performance.now(); if (n > drag.lt) drag.vx = lerp(drag.vx, (x - drag.lx) / (n - drag.lt), .5); drag.lx = x; drag.lt = n; pos.x = pos.to = drag.p0 - dx / (L.step * 1.15); pos.v = 0; }, { passive: true });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; box.classList.remove('drag'); if (e.type === 'pointercancel') { pos.to = target; return; }
    if (d.on) { const go = pos.x - d.vx * 170 / L.step, i = clamp(Math.round(go), target - 1, target + 1); pos.v = -d.vx * 1000 / L.step; if (i !== target) choose(i); else { pos.to = target; face().rv -= d.vx * .6; } return; }
    const h = hit(d.x, d.y); if (!h) { shove(d.x, d.y, 760); sound('click'); const s = L.s; for (let i = 0; i < 5; i++) blobs.push({ x: d.x, y: d.y, vx: rand(-260, 260), vy: rand(-480, -160), s: rand(.16, .34) * 144 * (.5 + s), r: rand(TAU), vr: rand(-6, 6), f: rand(12), t: 0 }); return; }
    if (h.i !== target) { choose(h.i); return; } if (h.on === 'cup') { h.p.rv += 5.2; h.p.squash.v -= 5; sound('whoosh'); buzz(8); shove(L.cx, L.base - 260 * L.s, 380); return; } pop(h.p, 1);
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('#cu-pick').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); choose(target + d); picks[mod(target, N)].focus({ preventScroll: true }); } });

  /* ---------- drawing ---------- */
  const st = new Stage($('#c-cups'), {
    load: async () => { const [shade, spec, ring, front, swirl, caramel, choc, bits, marker] = await Promise.all(['shade', 'spec', 'ring', 'front', 'swirl', 'caramel', 'choc', 'bits', 'marker'].map(n => image(`./img/cups/${n}.webp`))); await document.fonts?.load('1000 100px Head'); await P[mod(target, N)].dog.load(); return { shade, spec, ring, front, swirl, caramel, choc, bits, marker }; },
    init(g) {
      prog = { pic: program(g, VS, PIC), cup: program(g, VS, CUP), shade: program(g, VS, SHADE) }; quad = geometry(g, [2], new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])); T = {}; for (const k in this.data) T[k] = texture(g, this.data[k]); big = this.w * this.k > 1500; tex = cups.map(() => null);
      for (const p of P) { p.up = false; p.mine = null; } const first = P[mod(target, N)]; first.dog.init(g); first.up = true;
      // the others arrive one by one, nearest first
      (async () => { for (const d of [1, -1, 2, -2, 3]) { const p = P[mod(target + d, N)]; try { await p.dog.load(); } catch { continue; } await wait(60); if (st.gl !== g) return; if (!p.up) { p.dog.init(g); p.up = true; } } })();
    },
    draw(g, dt, t) { paint(g, dt, t); },
  });
  const pic = (g, tx, x, y, w, h, o = {}) => { prog.pic.use({ u_tex: tx, u_m: place(L.w, L.h, x, y, w, h, o.r || 0), u_o: o.o || [0, 0], u_r0: o.r0 || [0, 0, 1, 1], u_r1: o.r1 || [0, 0, 1, 1], u_mix: o.mix || 0, u_soft: o.soft || 0, u_lod: o.lod || 0, u_a: o.a ?? 1, u_wash: o.wash || [0, 0, 0, 0], u_l: o.l ?? 1 }); quad.draw(); };
  const cell = (k, f) => { const a = Math.floor(f) % 12; return [a / 12, k / 6, 1 / 12, 1 / 6]; };
  const bit = (g, k, x, y, s, r, f, o = {}) => { f = mod(f, 12); const q = f % 1; pic(g, T.bits, x, y, s, s, { r, o: [.5, .5], r0: cell(k, f), r1: cell(k, f + 1), mix: o.soft ? 0 : q, ...o }); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  function shelf(g, i, dt, t) { // one cup with everything in it
    const p = P[mod(i, N)], c = p.c, n = posed ? 1 : near(i), zoom = posed ? 1 : lerp(1, cam.s.x, n), s = (posed ? L.s : size(i)) * zoom, x = posed ? L.cx : X(i), y = (posed ? L.base : L.base - (1 - n) * 40 * L.s + (cam.y.x * L.h + (zoom - 1) * 330 * L.s) * n), q = p.squash.x * .055, sx = s * (1 - q * .6), sy = s * (1 + q), fx = v => x + (v - FX) * sx, fy = v => y + (v - 1108) * sy, far = 1 - smooth(.1, .8, n), haze = [...rgb(c.bg), far * .30], aa = posed ? 1 : 1 - smooth(1.1, 1.6, Math.abs(i - pos.x)); if (aa <= 0) return;
    if (x < -420 * s || x > L.w + 420 * s) return;
    prog.shade.use({ u_m: place(L.w, L.h, fx(FX), fy(1104), 640 * s, 120 * s), u_o: [.5, .5], u_c: [...rgb(c.deep).map(v => v * .35), .55 * aa] }); quad.draw();
    const shown = p.pop.x, open = shown > .30 && p.up; const lift = Math.max(0, Math.min(shown, .3)) * 90;
    if (!tex[p.i]) { if (budget <= 0) return; budget--; tex[p.i] = texture(g, print(c, big ? 1792 : 1280), { repeat: true }); }
    prog.cup.use({ u_m: place(L.w, L.h, fx(168), fy(520), 464 * sx, 592 * sy), u_o: [0, 0], u_shade: T.shade, u_spec: T.spec, u_label: p.mine && n > .4 ? p.mine : tex[p.i], u_rot: p.mine && n > .4 ? p.rot : p.rot + REST, u_a: aa, u_wash: haze }); quad.draw();
    const ringy = (tx, a = aa) => pic(g, tx, fx(92), fy(252), 616 * sx, 328 * sy, { wash: haze, a });
    if (!open) { const up = 1 + lift / 300; pic(g, T.swirl, fx(92), fy(580) - 536 * sy * up, 616 * sx, 536 * sy * up, { wash: haze, a: aa }); if (c.sauce) ringy(T[c.sauce]); }
    else {
      ringy(T.ring); if (c.side) { const k = BITS[c.side], o = c.side === 'stick' ? [[222, 232, 236, -.40, 1], [278, 214, 236, -.16, 7]] : [[585, 262, 290, .5, 1.3]]; for (const [a, b, z, r, f] of o) bit(g, k, fx(a), fy(b), z * s, r, f, { wash: haze }); }
      const F = c.fit, k = F.k, out = shown, dy = CREAM + (1 - out) * F.v * k * 1.04, top = dy - F.v * k, left = FX - F.u * k * p.dog.asp, cv = (CREAM + 24 - top) / k;
      const D = place(L.w, L.h, fx(left), fy(top), k * sx, k * sy); p.dog.draw(D, { fade: [cv - .035, cv + .02], wash: haze });
      if (p.dollop > 0 && n > .5) { const [u, v] = p.dog.point(...F.top), z = clamp(p.dollop * 3) * (p.dollop > 2.9 ? 1 - (p.dollop - 2.9) * 2 : 1); bit(g, BITS.foam, fx(left + u * k), fy(top + v * k), 176 * s * z, Math.sin(t * 2.3) * .06, .15); }
      ringy(T.front); if (c.sauce) ringy(T[c.sauce]);
    }
    if (pen && pen.p === p) { const a = (pen.u - .5 - p.rot) * TAU, h = (1 - pen.v) * 1.34, R = .355 + .1082 * h, u = 400 + R * Math.sin(a) * 465.1, v = 640 - ((h - .95) * .97437 - R * Math.cos(a) * .22495) * 465.1; pen.x = damp(pen.x ?? u, u, 40, dt); pen.y = damp(pen.y ?? v, v, 40, dt); pen.o = damp(pen.o ?? 1, pen.off ? 1.6 : 0, 9, dt); const m = 470 * s, k = pen.o; pic(g, T.marker, fx(pen.x) + k * 90 * s, fy(pen.y) - k * 60 * s - pen.up * 7 * s, m, m, { o: [.16, .8867], r: Math.sin(t * 31) * .02 + .02, a: clamp(2.2 - k * 1.4) }); }
  }
  let budget = 1;
  function paint(g, dt, t) {
    ck = t; budget = 1; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, st.c.width, st.c.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); if (!L.w) return;
    if (!posed) {
      if (T.fresh) { T.fresh = false; tex.forEach((x, i) => { if (x) { g.deleteTexture(x); tex[i] = null; } }); } pos.step(dt); cam.s.step(dt); cam.y.step(dt); if (cur < 0) choose(0, true); // first look
      const c0 = Math.round(pos.x); if (drag?.on && Math.abs(pos.x - target) > .5 && c0 !== target) { const keep = drag; keep.p0 += 0; choose(c0); pos.to = pos.x; }
      for (const p of P) {
        const i = at(p), n = near(i), want = p.up && n > .62 && (!drag?.on || n > .8); if (p.hold > 0) { p.hold -= dt; if (p.hold <= 0) pop(p); } else if (want && !p.out && p.pop.x < .3) { p.wait = (p.wait || 0) + dt; p.pop.to = .14; if (p.wait > (calm ? 0 : .16)) { p.wait = 0; pop(p); } } else if (!want && p.out) { p.out = false; p.pop.to = 0; p.dollop = 0; } else if (!want) p.pop.to = 0;
        if (calm) { p.pop.x = p.pop.to; p.pop.v = 0; } p.pop.step(dt); p.squash.step(dt); if (p.pop.x < 0) { p.pop.x = 0; p.pop.v = 0; } if (!p.busy) { p.rv = damp(p.rv, calm || p.mine ? 0 : .055, 2.1, dt); if (p.mine) p.rot = damp(p.rot, Math.round(p.rot), 6, dt); else p.rot += p.rv * dt; }
        if (p.dollop > 0) { p.dollop -= dt; if (p.dollop <= 0 && n > .5 && !calm) { const s = size(i), F = p.c.fit, [u, v] = p.dog.geo ? p.dog.point(...F.top) : [0, 0]; blobs.push({ x: X(i) + (u - F.u * p.dog.asp) * F.k * s, y: L.base + (CREAM - F.v * F.k + v * F.k - 1108) * s, vx: rand(60, 160) * pick([-1, 1]), vy: -190, s: 150 * s, r: 0, vr: rand(-4, 4), f: 0, t: 0 }); p.shake = .55; } }
        if (n > .02 && p.up) {
          p.jaw = Math.max(0, p.jaw - dt); p.shake = Math.max(0, (p.shake || 0) - dt); const [mx, my] = st.at(), F = p.c.fit, busy = mode === 'busy' || pen, idle = touch && t - pointer.at > 2.5; const lx = busy ? .12 : idle ? Math.sin(t * .6 + p.i) * .55 : clamp((mx - X(i)) / (L.w * .42), -1, 1), ly = busy ? .95 : idle ? Math.sin(t * .43 + p.i * 2) * .3 : clamp((my - (L.base - 860 * L.s)) / (L.h * .4), -1, 1);
          p.dog.live(dt, t, { look: [lx, ly], tilt: (p.shake ? Math.sin(t * 46) * .10 * p.shake / .55 : 0) + Math.sin(t * .5 + p.i) * .02, hy: clamp(-p.pop.v * .006, -.05, .05), pant: p.c.id === 'caramel' || p.c.id === 'cookies' || p.c.id === 'flat-white', jaw: p.jaw > .28 ? .03 * Math.sin((p.jaw - .28) / .22 * Math.PI) : 0, ears: p.pop.v * .02 }); void F;
        }
      }
    }
    // what floats behind, the shelf, what floats in front
    const c0 = Math.round(pos.x), floats = front => { if (posed) return; for (const i of [c0 - 1, c0, c0 + 1]) { if (Math.abs(i - pos.x) >= .98) continue; const F = flo[mod(i, N)]; for (const b of F) { if ((b.z > .5) !== front) continue; if (dt) { const k = 1 - Math.exp(-3.2 * dt); b.ox += b.vx * dt; b.oy += b.vy * dt; b.vx += (-b.ox * 26 * dt) - b.vx * k; b.vy += (-b.oy * 26 * dt) - b.vy * k; b.f += (calm ? 0 : dt * b.sp * 2.4) + Math.hypot(b.vx, b.vy) * dt * .012; } const [x, y] = spot(b, i), s = b.s * (L.small ? 62 : 84) * (L.small ? 1 : clamp(L.w / 1300, .8, 1.25)); if (x < -s || x > L.w + s) continue; const o = b.z > .5 ? .085 : b.z < -.55 ? .035 : 0; bit(g, b.kind, x, y, s, b.r + t * b.sp * .1 * (calm ? 0 : 1), b.f, { soft: o, lod: o ? 2.2 : 0, a: 1 - smooth(.5, .95, Math.abs(i - pos.x)) }); } } };
    floats(false); const order = posed ? [cur] : L.small ? [c0 - 1, c0 + 1, c0] : [c0 - 2, c0 + 2, c0 - 1, c0 + 1, c0]; for (const i of order) shelf(g, i, dt, t); floats(true);
    if (!posed) { for (const b of blobs) { b.t += dt; b.vy += 2100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; bit(g, BITS.foam, b.x, b.y, b.s * smooth(0, .06, b.t), b.r, b.f); } blobs = blobs.filter(b => b.y < L.h + 90 && b.t < 3); }
  }
  // without WebGL the first poster and its words still work
  setTimeout(() => { if (cur < 0) choose(store.get('cup', 0) % N, true); }, 0); target = pos.x = pos.to = 0;
  return { P, pos, cam, choose, pop, serve, shot, picture, stage: st, L };
}

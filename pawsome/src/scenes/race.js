// Race day. Cut-out dogs standing in a real 3D world: every one is a flat puppet with galloping
// legs, seen through one camera, with its own shadow thrown on the track by one sun.
import { $, Stage, calm, clamp, clock, damp, ease, el, lerp, pick, pointer, rand, smooth, touch, tween, view, wait } from '../lib/core.js';
import { Dog } from '../lib/dog.js';
import { gallop as stride } from '../lib/gallop.js';
import { FULL, NOISE, full, geometry, program, texture } from '../lib/gl.js';
import { bus, buzz, crumbs, sound, treat } from '../lib/play.js';

const LANE = 1.28, LEN = 62, SUN = [.62, -.34], TAU = Math.PI * 2;
const TEAM = [
  { k: 'noodle', name: 'Noodle', kind: 'whippet', about: 'Very fast. Then very asleep.', h: 1.30, v: 9.4, end: 'Already asleep' },
  { k: 'frankjr', name: 'Frank Jr.', kind: 'dachshund', about: 'His ears provide lift.', h: 1.16, v: 7.7, end: 'Landed safely' },
  { k: 'miso', name: 'Miso', kind: 'shiba', about: 'Runs when he feels like it.', h: 1.52, v: 8.6, end: 'Didn&rsquo;t want to win anyway' },
  { k: 'domino', name: 'Domino', kind: 'dalmatian', about: 'Fast, but has to say hello to people.', h: 1.92, v: 9.0, end: 'Made two new friends' },
  { k: 'dumpling', name: 'Dumpling', kind: 'pug', about: 'Mostly breathing. Some running.', h: 1.16, v: 6.9, end: 'Needs a chair' },
  { k: 'pip', name: 'Pip', kind: 'jack russell', about: 'Would win, if there were no leaves.', h: 1.26, v: 9.1, end: 'Caught the leaf' },
];
const GROUND = `in vec2 v; out vec4 o; uniform mat3 u_inv; uniform float u_mine; uniform float u_len; uniform sampler2D u_hd; uniform vec4 u_hr; uniform float u_ha; ${NOISE}
float line(float d,float w,float e){ return 1.-smoothstep(w-e,w+e,abs(d)); }
void main(){ vec3 g=u_inv*vec3(v*2.-1.,1.); vec2 p=g.xy/g.z; vec2 f=fwidth(p); float l=p.y/${LANE}, id=floor(l);
  float n=mix(vn(p*34.),.5,smoothstep(.012,.05,f.x))*.5+mix(vn(p*90.),.5,smoothstep(.004,.018,f.x))*.5, big=fbm(p*vec2(.35,.8)); vec3 c=mix(vec3(.045,.335,.90),vec3(.095,.46,1.),big*.75+n*.36); c*=.93+.07*step(.5,fract(id*.5+.01)); c+=vec3(.05,.10,.10)*step(abs(id-u_mine),.1);
  float wear=smoothstep(.16,.42,vn(p*vec2(9.,30.))+.26); float w=line((fract(l+.5)-.5)*${LANE},.036,f.y*.75); float x0=line(p.x,.05,f.x*.75)+line(p.x-u_len,.16,f.x*.75); float tick=line(fract(p.x/10.+.5)*10.-5.,.03,f.x*.75)*step(fract(l+.12),.24)*step(5.,p.x)*step(p.x,u_len-4.);
  // the painter lifted the lane lines where the headline goes
  if(u_ha>0.){ vec2 h=(p-u_hr.xy)/u_hr.zw; h.y=1.-h.y; vec2 far=max(max(-h,h-1.),0.); float k=1.-u_ha*smoothstep(.004,.055,textureLod(u_hd,clamp(h,0.,1.),5.7).a)*(1.-smoothstep(.0,.05,max(far.x,far.y))); w*=k; tick*=k; }
  c=mix(c,vec3(.95,.975,1.),clamp(w+x0+tick,0.,1.)*(.72+.28*wear)); vec2 q=v-vec2(.42,.62); c*=1.10-.34*dot(q,q)*1.3; o=vec4(c,1.); }`;
const PVS = `layout(location=0) in vec2 a; uniform mat3 u_g; uniform vec4 u_r; out vec2 v; out vec2 w; void main(){ v=vec2(a.x,1.-a.y); w=u_r.xy+a*u_r.zw; gl_Position=vec4((u_g*vec3(w,1.)).xy,0.,(u_g*vec3(w,1.)).z); }`;
const PFS = `in vec2 v; in vec2 w; out vec4 o; uniform sampler2D u_tex; uniform vec4 u_c; ${NOISE} void main(){ float a=texture(u_tex,v,-.6).a, k=smoothstep(.10,.34,vn(w*vec2(26.,30.))*.7+vn(w*7.)*.3+.06); a*=(.80+.20*k)*u_c.a; o=vec4(u_c.rgb,1.)*a; }`;
const DVS = `layout(location=0) in vec4 a; out vec3 v; void main(){ v=vec3(a.zw,1.); gl_Position=vec4(a.xy,0.,1.); }`, DFS = `in vec3 v; out vec4 o; void main(){ float r=length(vec2(fract(v.x)*2.-1.,v.y*2.-1.)), k=floor(v.x), w=step(99.5,k), a=(1.-smoothstep(.55,1.,r))*(k-100.*w)/100.; o=vec4(mix(vec3(.55,.76,1.),vec3(.96,.98,1.),w)*a,a); }`;

export function race() {
  const box = $('#race'), says = $('#race-b'); let W = 0, H = 0, small = false, S = {}, state = 'idle', t0 = 0, mine = 3, cam = { x: 0, pull: 0, up: 0 }, P, inv, Gm, signs = [], cheer = 0, taps = [], order = [], puff = [], leaf = null;
  const D = TEAM.map((d, i) => ({ ...d, i, lane: [3, 1, 2, 5, 0, 4][i], x: 0, vx: 0, off: 0, ph: rand(TAU), z: 0, dir: 1, face: 1, dog: new Dog(d.k), ex: 0, note: null })); D.forEach(d => { d.y = (d.lane + .5) * LANE; d.p = el('p'); says.append(d.p); });
  const PACK = { noodle: 2.1, frankjr: -2.0, miso: .1, domino: 1.5, dumpling: 1.5, pip: -2.4 };

  /* ---------- camera ---------- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  function look(t) {
    const px = touch ? Math.sin(t * .35) * .4 : (pointer.x / view.w - .5) * 2, py = touch ? 0 : (pointer.y / view.h - .5) * 2, x = cam.x, q = cam.pull, E = small ? [x - 2.5 - px * .3, -8.6 - q, 7.6 + q * .4] : [x - 3.1 - px * .5, -7.6 - q, 4.5 + py * .35 + q * .3], T = small ? [x + .15, 2.55 + cam.up * 1.9, 0] : [x + .30, 2.75 + cam.up * .7, .2], fov = small ? 43 : 38 * Math.min(1.15, Math.max(1, 1.6 / (W / H)));
    const f = norm(T.map((v, i) => v - E[i])), r = norm(cross(f, [0, 0, 1])), u = cross(r, f), F = 1 / Math.tan(fov * Math.PI / 360), a = W / H, sh = small ? .16 : .10; const row = (v, s) => [v[0] * s, v[1] * s, v[2] * s, -dot(E, v) * s], X = row(r, F / a), w = row(f, 1), Y = row(u, F).map((v, i) => v + w[i] * sh);
    P = [0, 1, 2, 3].map(i => [X[i], Y[i], w[i]]); Gm = [...P[0], ...P[1], ...P[3]]; inv = invert(Gm);
  }
  const invert = ([a, b, c, d, e, f, g, h, i]) => { const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, k = 1 / (a * A + b * B + c * C); return [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k, C * k, (b * g - a * h) * k, (a * e - b * d) * k]; };
  const mix3 = (...a) => [0, 1, 2].map(k => a.reduce((s, [v, w]) => s + v[k] * w, 0));
  const project = (x, y, z) => { const c = mix3([P[0], x], [P[1], y], [P[2], z], [P[3], 1]); return [(c[0] / c[2] * .5 + .5) * W, (.5 - c[1] / c[2] * .5) * H, c[2]]; };
  const ground = (px, py) => { const g = mul3(inv, px / W * 2 - 1, 1 - py / H * 2); return [g[0] / g[2], g[1] / g[2]]; }, mul3 = (m, x, y) => [m[0] * x + m[3] * y + m[6], m[1] * x + m[4] * y + m[7], m[2] * x + m[5] * y + m[8]];
  /** the picture plane of a dog, and the same plane flattened by the sun */
  function plane(d, shadow) {
    const s = d.dog.s, h = d.h, asp = d.dog.asp, th = d.tilt || 0, c = Math.cos(th), n = Math.sin(th), f = d.face, ax = asp * .5, bz = s.base, k = .55, A = [[f * c * h, f * n * h * -1], [0, 0]]; // in-plane: X' = f*(c*(px-ax) + n*(py-k)) * h ; Z' = (bz - (k + c*(py-k) - n*(px-ax))) * h
    const X = [f * c * h, f * n * h, f * (-c * ax - n * k) * h], Z = [n * h, -c * h, (bz - k + c * k - n * ax) * h]; const gx = d.wx, gy = d.y, gz = d.z;
    if (!shadow) return [...mix3([P[0], X[0]], [P[2], Z[0]]), ...mix3([P[0], X[1]], [P[2], Z[1]]), ...mix3([P[0], gx + X[2]], [P[1], gy], [P[2], gz + Z[2]], [P[3], 1])];
    const [a, b] = SUN; return [...mix3([P[0], X[0] + a * Z[0]], [P[1], b * Z[0]]), ...mix3([P[0], X[1] + a * Z[1]], [P[1], b * Z[1]]), ...mix3([P[0], gx + X[2] + a * (gz + Z[2])], [P[1], gy - .03 + b * (gz + Z[2])], [P[3], 1])];
  }

  /* ---------- paint on the track ---------- */
  function paint(gl, lines, H1 = 190) { const c = el('canvas'), x = c.getContext('2d'); const set = l => { x.font = `${l.w || 1000} ${H1 * (l.s || 1)}px Head`; if ('fontStretch' in x) x.fontStretch = l.st || 'normal'; }; let w = 0, h = 0; for (const l of lines) { set(l); l.m = x.measureText(l.t).width; w = Math.max(w, l.m); l.y = h + H1 * (l.s || 1) * .80; h += H1 * (l.s || 1) * (l.lh || .98); } c.width = Math.ceil(w + 20); c.height = Math.ceil(h + H1 * .12); x.fillStyle = '#fff'; for (const l of lines) { set(l); x.fillText(l.t, l.c ? (c.width - l.m) / 2 : 10, l.y); } const g = texture(gl, c); return { tex: g, a: c.width / c.height }; }
  const sign = (p, x, y, h, a = 1, c = [.96, .985, 1]) => { S.paint.use({ u_g: Gm, u_r: [x, y, h * p.a, h], u_tex: p.tex, u_c: [...c, a] }); S.q.draw(); };

  /* ---------- running ---------- */
  function gallop(d, dt) {
    const v = Math.abs(d.vx), amp = smooth(.2, 5.5, v), f = (1.05 + v * .135) * (d.h < 1.4 ? 1.14 : 1) * (d.k === 'dumpling' ? 1.16 : 1), before = d.ph; d.ph += TAU * f * dt; const up = d.fly || 0, q = stride(d.dog, d.ph, amp, up, clock.t, d.happy); if (d.dog.j.head) d.dog.j.head.a += d.turn || 0;
    d.tilt = q.tilt; d.z = q.z * d.h + up * 1.15;
    if (amp > .4 && !up) for (const [at, x] of [[1.1, -.40], [4.0, .28]]) if (Math.floor((d.ph + at) / TAU) !== Math.floor((before + at) / TAU)) for (let i = 0; i < 4; i++) puff.push({ x: d.wx + (x * d.dog.asp + rand(-.06, .06)) * d.h * d.face, y: d.y + rand(-.08, .04), z: .02, vx: d.vx * rand(.25, .6) - rand(1, 2.4) * d.face, vz: rand(1.1, 2.9), r: rand(.012, .034), t: 0, l: rand(.35, .6), c: Math.random() < .5 });
  }
  const tell = (d, text, s = 1.5) => { d.p.innerHTML = text; d.note = s; d.p.classList.add('show'); };
  function events(d, dt, t) { // everybody has a moment
    const u = d.x / LEN; let v = d.v * d.form;
    if (d.k === 'noodle') v *= u > .80 ? lerp(1, .86, (u - .80) / .2) : 1;
    if (d.k === 'dumpling') { v *= smooth(0, 1.6, t); if (!d.did && u > .34) { d.did = 1; tell(d, 'Still breathing!', 1.6); sound('snore'); } }
    if (d.k === 'frankjr') { if (!d.did && u > d.at) { d.did = 1; d.ex = 1.25; tell(d, 'Take-off!', 1.4); sound('whoosh'); } if (d.ex > 0) { d.ex -= dt; v *= 1.42; d.fly = Math.sin(clamp(1 - d.ex / 1.25) * Math.PI); } else d.fly = 0; }
    if (d.k === 'miso') { if (!d.did && u > d.at) { d.did = 1; d.ex = 1.5; tell(d, 'Not feeling it.', 1.3); } if (d.ex > 0) { d.ex -= dt; v *= .56; if (d.ex <= 0) tell(d, 'OK, now.', .9); } else if (d.did) v *= 1.17; }
    if (d.k === 'domino') { if (!d.did && d.moment && u > d.at) { d.did = 1; d.ex = 1.35; tell(d, 'Hello! Hello, you!', 1.4); sound('bark', 210); } if (d.ex > 0) { d.ex -= dt; v = d.ex > .3 ? 0 : v * .5; d.turn = Math.sin(clock.t * 10) * .06 - .1; d.happy = 1; } else { d.turn = 0; d.happy = 0; } }
    if (d.k === 'pip') { if (!d.did && d.moment && u > d.at) { d.did = 1; d.ex = 1.5; tell(d, 'LEAF!', 1.1); sound('yip'); leaf = { x: d.x - 1.4, y: d.y + .1, t: 0 }; } if (d.ex > 0) { d.ex -= dt; v = d.ex > .55 ? -5 : 4; d.dir = d.ex > .55 ? -1 : 1; } else d.dir = 1; }
    return v;
  }

  /* ---------- phases ---------- */
  async function go() {
    if (state !== 'idle') return; state = 'line'; box.classList.add('on'); bus.emit('race'); const base = Math.ceil(cam.x / 20) * 20; // put the start line just ahead of where we are
    D.forEach(d => { d.from = d.wx - base; d.did = 0; d.ex = 0; d.fly = 0; d.turn = 0; d.dir = 1; d.done = 0; d.form = rand(.955, 1.045); d.at = rand(.28, .62); d.moment = Math.random() < .72; d.cheer = 0; }); order = []; cheer = 0; leaf = null; const c0 = cam.x - base, W0 = S.head; signs = [];
    await tween(calm ? .1 : .9, k => { D.forEach(d => { d.x = lerp(d.from, -1.05 * (d.dog.asp * d.h) * .5 - .12, k); d.vx = 7 * (1 - k) + .01; }); cam.x = lerp(c0, small ? D[mine].x + .5 : .9, k); S.headA = 1 - k; }, ease.io); D.forEach(d => { d.vx = 0; }); state = 'set';
    for (const [w, s] of [['Ready', 'step'], ['Steady', 'step'], ['Walkies!', 'bark']]) { $('#race-count').innerHTML = `<i style="font-size:${w.length > 6 ? .44 : w.length > 5 ? .5 : .56}em">${w}</i>`; sound(s); buzz(12); if (w === 'Walkies!') break; await wait(620); }
    state = 'race'; t0 = clock.t; setTimeout(() => { $('#race-count').innerHTML = ''; }, 800);
  }
  function finish(d, t) { d.done = t; order.push(d); d.place = order.length; if (d.i === mine) { sound('ding'); buzz([20, 30, 20]); } if (d.place === 1) sound('bark'); if (order.length === D.length || (D[mine].done && order.length > 3 && t - D[mine].done > 1.6)) results(); }
  async function results() {
    if (state !== 'race') return; state = 'out'; for (const d of [...D].sort((a, b) => b.x - a.x)) if (!d.done) { d.done = clock.t - t0 + (LEN - d.x) / d.v; order.push(d); d.place = order.length; } await wait(900); const m = D[mine], n = ['first', 'second', 'third', 'fourth', 'fifth', 'last'][m.place - 1];
    const R = $('#race-res'); R.querySelector('h3').innerHTML = m.place === 1 ? `${m.name} won! He&rsquo;s not sure what that means.` : m.place === 6 ? `${m.name} came last and had the best time.` : `${m.name} came ${n}. He thinks he won.`; R.querySelector('ol').innerHTML = order.map(d => `<li class="${d.i === mine ? 'me' : ''}"><b>${d.place}</b><img src="${d.dog.s.src}" alt=""><div><b>${d.name}</b><span>${d.end}</span></div><i>${d.done.toFixed(2)} s</i></li>`).join('');
    box.classList.remove('on'); box.classList.add('over'); bus.emit('raced', m.place); if (m.place === 1) { const r = box.getBoundingClientRect(); for (let i = 0; i < 5; i++) setTimeout(() => crumbs(r.left + W * rand(.3, .7), r.top + H * .24, 12, ['#e3f740', '#ffffff', '#8ec5ff']), i * 140); }
  }
  function reset() { box.classList.remove('over'); state = 'idle'; D.forEach(d => { d.off = d.wx - cam.x; d.fly = 0; d.dir = 1; d.turn = 0; d.p.classList.remove('show'); }); }
  $('#race-res button').onclick = () => { reset(); setTimeout(go, 420); }; $('#race-go').onclick = go;
  $('#race-cheer button').addEventListener('pointerdown', () => { if (state !== 'race') return; const d = D[mine], t = clock.t; taps = taps.filter(q => t - q < 1.15); taps.push(t); if (taps.length > 8 && !d.over) { d.over = 1.1; taps = []; tell(d, 'You called?', 1.1); sound('yip'); } else { d.cheer = Math.min(1, d.cheer + .16); sound('squeak'); buzz(6); const r = box.getBoundingClientRect(), [x, y] = project(d.wx, d.y, d.h * 1.1); crumbs(r.left + x, r.top + y, 3, ['#e3f740', '#fff']); } });

  TEAM.forEach((d, i) => { const b = el('button', '', `<img src="./img/run/${d.k}.webp" alt="" loading="lazy" style="height:${{ noodle: 22, domino: 40, miso: 40 }[d.k] || 34}px">`); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `${d.name}, ${d.kind}`); b.onclick = () => { choose(i); sound('click'); sound('yip'); }; $('#race-pick').append(b); const li = el('li', '', `<img src="./img/run/${d.k}.webp" alt="" loading="lazy">`); D[i].li = li; $('#race-pos').append(li); });
  let floor = 0, edge = 0; const low = () => { const a = $('#race-who').getBoundingClientRect(), b = box.getBoundingClientRect(); floor = a.top - b.top - 8; edge = a.left - b.left; };
  function choose(i) { mine = i; [...$('#race-pick').children].forEach((b, k) => b.setAttribute('aria-checked', k === i)); D.forEach((d, k) => d.li.classList.toggle('me', k === i)); $('#race-who').innerHTML = `<b>${TEAM[i].name}</b>, ${TEAM[i].kind}. ${TEAM[i].about}`; low(); D[i].hop = .5; }
  choose(3);

  const st = new Stage($('#c-race'), {
    aa: true, px: 2.3e6, dpr: touch ? 1.6 : 1.6,
    async load() { await Promise.all([...D.map(d => d.dog.load()), document.fonts?.load('1000 100px Head'), document.fonts?.load('500 100px Head')]); return {}; },
    init(gl) {
      S = { g: program(gl, FULL, GROUND), full: full(gl), paint: program(gl, PVS, PFS), q: geometry(gl, [2], new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])), dust: program(gl, DVS, DFS), dg: geometry(gl, [4], new Float32Array(0), null, gl.DYNAMIC_DRAW), headA: 1 }; D.forEach(d => d.dog.init(gl));
      S.head = paint(gl, [{ t: 'Different sizes.', w: 500, s: .93, lh: 1.06 }, { t: 'Same zoomies.', w: 1000 }], 210); S.headS = paint(gl, [{ t: 'Different', w: 500, s: .98, lh: .98 }, { t: 'sizes.', w: 500, s: .98, lh: 1.04 }, { t: 'Same', w: 1000 }, { t: 'zoomies.', w: 1000 }], 190); S.nums = D.map((_, i) => paint(gl, [{ t: String(i + 1), w: 1000 }], 150)); S.marks = ['10 m', '20 m', 'No digging', '30 m', '40 m', 'Nearly', '50 m'].map(t => paint(gl, [{ t, w: 1000 }], 150)); S.fin = paint(gl, [{ t: 'Finish', w: 1000 }], 170); S.good = paint(gl, [{ t: 'Good', w: 1000 }, { t: 'dogs.', w: 1000 }], 190);
    },
    size(w, h) { W = w; H = h; small = w < 700; low(); },
    draw(gl, dt, t) {
      W = this.w; H = this.h; const s = this; if (state === 'idle') { S.headA = damp(S.headA, 1, 3, dt); cam.x += 5.4 * dt; D.forEach(d => { d.off = damp(d.off, PACK[d.k] * (small ? .62 : 1.12) + (small && !d.lane ? .40 : 0) + Math.sin(t * .5 + d.i * 2) * (small && !d.lane ? .10 : .28), 1.6, dt); d.vx = 6.4; d.x = cam.x + d.off; d.fly = 0; if (d.hop > 0) { d.hop -= dt; d.fly = Math.sin((1 - d.hop / .5) * Math.PI) * .45; } }); }
      if (state === 'race' || state === 'out') {
        const T = t - t0; for (const d of D) { let v = d.done ? (d.k === 'noodle' ? 3.4 : 4.2) : events(d, dt, T); if (d.done) { d.fly = 0; d.turn = 0; d.dir = 1; } d.cheer = damp(d.cheer, 0, .9, dt); if (d.i === mine) v += d.cheer * 1.9; if (d.over > 0) { d.over -= dt; v *= .25; d.turn = -.12; if (d.over <= 0) d.turn = 0; } d.vx = damp(d.vx, v, v < d.vx ? 6 : 3.2, dt); d.x += d.vx * dt; if (!d.done && d.x + d.dog.asp * d.h * .5 >= LEN) finish(d, T); }
        // on a phone the camera is led by its own lag, so your dog stays in the picture
        const lead = Math.max(...D.map(d => d.x)), me = D[mine].x, want = small ? me - .20 + clamp((lead - me) * .28, 0, .50) + D[mine].vx / 3.2 : Math.max(me + .4, Math.min(me + 2.5, lead - 1.2)); cam.x = damp(cam.x, Math.min(want, LEN + 5), 3.2, dt); if (state === 'race') D.forEach(d => { d.li.style.transform = `translateX(${clamp((d.x + 1) / LEN) * $('#race-pos').clientWidth}px)`; });
      } cam.pull = damp(cam.pull, state === 'race' ? .5 : 0, 2, dt); cam.up = damp(cam.up, state === 'idle' ? 0 : 1, 1.8, dt); for (const d of D) { d.wx = d.x; d.face = damp(d.face, d.dir, 14, dt); if (Math.abs(d.face) < .06) d.face = .06 * Math.sign(d.dir); gallop(d, dt); d.dog.breath = Math.sin(t * 9 + d.i) * .006; }
      look(t); gl.viewport(0, 0, this.c.width, this.c.height); const hd = small ? S.headS : S.head;
      // the headline lies above the runner's name, however short the screen is
      let gx, gy, hw, hh; const lay = (y, k) => { [gx, gy] = ground(W * (small ? .445 : .50), y); hw = W * k / (project(gx + .5, gy, 0)[0] - project(gx - .5, gy, 0)[0]); hh = hw / hd.a; const base = gy - hh * (small ? .43 : .37), [ax, ay] = project(gx - hw * .5, base, 0), [bx, by] = project(gx + hw * .5, base, 0); return lerp(ay, by, clamp((edge - ax) / (bx - ax))); };
      let y = H * (small ? .60 : .665), k = small ? .70 : .60; k *= 1 - .10 * clamp((lay(y, k) - floor) / 60); for (let i = 0; i < 3; i++) y -= Math.max(0, lay(y, k) - floor) * .85;
      S.g.use({ u_hd: hd.tex, u_hr: [gx - hw * .5, gy - hh * .5, hw, hh], u_ha: S.headA > .01 ? S.headA : 0, u_inv: inv, u_mine: D[mine].lane, u_len: state === 'idle' || state === 'line' && S.headA > .6 ? 1e5 : LEN }); S.full.draw();
      // words painted on the rubber
      if (S.headA > .01) sign(hd, gx - hw * .5, gy - hh * .5, hh, S.headA);
      if (state !== 'idle') { const near = x => Math.abs(x - cam.x) < 16; D.forEach(d => { if (near(1)) sign(S.nums[d.lane], .55, d.lane * LANE + .22, .84, 1 - S.headA); }); [[10, 1], [20, 3], [26, 0], [31, 4], [41, 2], [47, 3], [51, 0]].forEach(([x, l], i) => { if (near(x)) sign(S.marks[i], x + .25, l * LANE + .2, .9, .9); }); if (near(LEN)) for (const l of [0, 2, 4]) sign(S.fin, LEN - 3.3, l * LANE + .16, 1); if (near(LEN + 5)) sign(S.good, LEN + 1.4, 1.1, 5, 1); }
      if (leaf) { leaf.t += dt; }
      // shadows first, then dogs from the far lane to the near one
      const far = [...D].sort((a, b) => b.y - a.y); for (const d of far) d.dog.draw(plane(d, true), { flat: [.008, .055, .30, .60 - d.z * .16], soft: 2.6 + d.z * 2.2 }); for (const d of far) d.dog.draw(plane(d), { light: d.i === mine ? 1.05 : 1 });
      // crumbs of track, kicked up by paws
      puff = puff.filter(q => (q.t += dt / q.l) < 1); if (puff.length) { const A = []; for (const q of puff) { q.vz -= 9 * dt; q.x += q.vx * dt; q.z = Math.max(.01, q.z + q.vz * dt); const [x, y, w] = project(q.x, q.y, q.z), r = Math.max(.7, q.r * H / w * 1.5), a = Math.floor((1 - q.t * q.t) * 95) + (q.c ? 0 : 100), X = x / W * 2 - 1, Y = 1 - y / H * 2, rx = r / W * 2, ry = r / H * 2; for (const [i, k] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) A.push(X + (i * 2 - 1) * rx, Y + (k * 2 - 1) * ry, a + i * .998 + .001, k); } S.dust.use(); S.dg.put(new Float32Array(A)).draw(); }
      for (const d of D) if (d.note != null) { d.note -= dt; const [x, y] = project(d.wx + .2, d.y, d.z + d.h * 1.02); d.p.classList.toggle('show', x > -10 && x < W + 10 && d.note > 0); d.p.style.transform = `translate(${clamp(x - 20, 8, W - d.p.offsetWidth - 8)}px,${clamp(y - 44, 96, H - 60)}px)`; if (d.note <= 0) d.note = null; }
    },
  });
  return { st, D, go, get state() { return state; }, choose };
}

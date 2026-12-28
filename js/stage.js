// The red room: a shelf, one physical book with bending pages, and titles that burst out of it.
// Every method takes explicit progress values, so the site can ease them live and the film can step them frame by frame.
import * as T from '../vendor/three.module.min.js';
import {FontLoader} from '../vendor/FontLoader.js';
import {span, minutes} from './books.js';

export const PW = 2, PH = 3, D = .34;                       // page width, page height, book thickness
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = t => (t = clamp(t)) < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2;
export const out = t => 1 - (1 - clamp(t)) ** 4;
export const back = t => { t = clamp(t) - 1; return 1 + 2.4 * t ** 3 + 1.4 * t ** 2; };
export const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
const RED = '#c4101c', ICE = '#a9d2f7', PAPER = '#f7f3ea', INK = '#1b1113';

const loadImg = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const imgs = {}; export const image = u => imgs[u] ??= loadImg(u);
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});
const fit = (g, i, x, y, w, h) => { const k = Math.max(w / i.width, h / i.height), a = w / k, b = h / k; g.drawImage(i, (i.width - a) / 2, (i.height - b) / 2, a, b, x, y, w, h); };
function wrap(g, s, w) { const L = ['']; for (const x of s.split(' ')) { const t = (L.at(-1) + ' ' + x).trim(); g.measureText(t).width > w && L.at(-1) ? L.push(x) : L[L.length - 1] = t; } return L; }
const display = s => `${s}px "Dela Gothic One",sans-serif`, serif = s => `${s}px Newsreader,Georgia,serif`;

// ---- pages, drawn at 800x1200
export function pageArt(img) { const c = canvas(800, 1200), g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, 800, 1200); fit(g, img, 44, 44, 712, 1112); return tex(c); }
export function pageTitle(b, n) {
  const c = canvas(800, 1200), g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, 800, 1200);
  g.fillStyle = RED; g.fillRect(44, 44, 712, 300); g.fillStyle = PAPER; let s = 104, L; do { g.font = display(s -= 4); L = wrap(g, b.t, 650); } while (L.length * s > 250 || L.some(l => g.measureText(l).width > 650));
  L.forEach((l, i) => g.fillText(l, 72, 194 + (i - (L.length - 1) / 2) * s * 1.02 + s * .36));
  g.fillStyle = '#a9ccee'; { let k = 560; do g.font = display(k -= 10); while (g.measureText(n).width > 700); g.fillText(n, 34, n > 9 ? 610 + k * .36 : 800); }
  g.fillStyle = INK; g.strokeStyle = RED; g.lineWidth = 4;
  [['Written by', b.a], ['First out', b.y], ['Time to read', span(minutes(b))]].forEach(([k, v], i) => { const y = 880 + i * 96; g.beginPath(); g.moveTo(44, y); g.lineTo(756, y); g.stroke(); g.font = serif(34); g.fillStyle = RED; g.fillText(k, 48, y + 60); g.fillStyle = INK; g.font = display(30); g.fillText(v, 300, y + 60); });
  return tex(c);
}
export function pageText(b, from = 0) {
  const c = canvas(800, 1200), g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, 800, 1200); g.fillStyle = INK;
  let s = 66, L; do { g.font = serif(s -= 2); L = wrap(g, b.open, 640); } while (L.length * s * 1.36 > 900);
  L.forEach((l, i) => g.fillText(l, 80, 180 + i * s * 1.36)); return tex(c);
}
export function pagePlain(mark) { const c = canvas(800, 1200), g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, 800, 1200); if (mark) { g.fillStyle = RED; g.font = display(74); g.textAlign = 'center'; g.fillText(mark, 400, 620); } return tex(c); }

export class Book {
  constructor(coverTex, edge = '#8f0a14') {
    const g = this.group = new T.Group(), inner = this.inner = new T.Group(); g.add(inner);
    const paper = new T.MeshStandardMaterial({color: '#e9e2d3', roughness: .95}), board = new T.MeshStandardMaterial({color: edge, roughness: .6});
    const mk = (geo, m, x, y, z, p) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const bd = new T.BoxGeometry(PW + .1, PH + .14, .045), half = new T.BoxGeometry(PW, PH, D / 2);
    const cov = this.cover = new T.Group(); cov.position.z = D / 2; inner.add(cov);
    this.front = new T.MeshStandardMaterial({map: coverTex, roughness: .5});
    mk(bd, [board, board, board, board, this.front, board], PW / 2 + .05, 0, D / 2 + .022, cov); mk(bd, board, PW / 2 + .05, 0, -.022, inner);
    this.spine = mk(new T.BoxGeometry(.05, PH + .14, D + .08), board, -.02, 0, D / 2, inner);
    mk(half, paper, PW / 2, 0, D / 4, cov); mk(half, paper, PW / 2, 0, D / 4, inner);
    const pg = () => new T.MeshStandardMaterial({color: '#fff', roughness: .9});
    this.mL = pg(); this.mR = pg(); this.mF = pg(); this.mB = pg(); this.mB.side = T.BackSide;
    const pl = new T.PlaneGeometry(PW, PH);
    const l = mk(pl, this.mL, PW / 2, 0, -.004, cov); l.rotation.y = Math.PI; l.castShadow = false;
    mk(pl, this.mR, PW / 2, 0, D / 2 + .004, inner).castShadow = false;
    this.N = 22; const f = new T.PlaneGeometry(PW, PH, this.N, 1), b = f.clone(); b.setAttribute('position', f.attributes.position); b.setAttribute('normal', f.attributes.normal);
    for (let i = 0; i < b.attributes.uv.count; i++) b.attributes.uv.setX(i, 1 - b.attributes.uv.getX(i));
    this.sf = f; this.sheet = new T.Group(); this.sheet.position.z = D / 2 + .012; inner.add(this.sheet);
    for (const [q, m] of [[f, this.mF], [b, this.mB]]) { const o = mk(q, m, 0, 0, 0, this.sheet); o.frustumCulled = false; }
    this.spreads = []; this.open(0); this.page(0);
  }
  open(t) { this.cover.rotation.y = -Math.PI * t; this.inner.position.x = -PW / 2 * (1 - t); this.spine.visible = t < .98; }
  // page(2.4) = 40% of the way through the turn from spread 2 to spread 3
  page(p) {
    const S = this.spreads, i = Math.floor(p), t = p - i, a = S[i], b = S[i + 1] ?? a; if (!a) { this.sheet.visible = false; return; }
    const map = (m, x) => { if (m.map !== x) { const n = !m.map; m.map = x; if (n) m.needsUpdate = true; } };
    map(this.mL, a[0]); map(this.mR, t > 0 ? b[1] : a[1]); this.sheet.visible = t > 0; if (!t) return;
    map(this.mF, a[1]); map(this.mB, b[0]);
    const pos = this.sf.attributes.position, n = this.N; let x = 0, z = 0;
    for (let k = 0; k <= n; k++) { if (k) { const s = (k - .5) / n, w = Math.PI * t + 1.5 * Math.sin(Math.PI * t) * (.5 - s); x += Math.cos(w) * PW / n; z += Math.sin(w) * PW / n; } for (const r of [0, 1]) { pos.setX(k + r * (n + 1), x); pos.setZ(k + r * (n + 1), z); } }
    pos.needsUpdate = true; this.sf.computeVertexNormals();
  }
}

// ---- small objects that fly out with a title
const shape = (pts, d = .05) => { const s = new T.Shape(); pts(s); return new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: d * .4, bevelThickness: d * .4, bevelSegments: 2, curveSegments: 8}).center(); };
const star = shape(s => { for (let i = 0; i < 10; i++) { const r = i % 2 ? .07 : .18, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } });
const leaf = shape(s => { s.moveTo(0, -.22); s.quadraticCurveTo(.16, 0, 0, .22); s.quadraticCurveTo(-.16, 0, 0, -.22); }, .018);
const wing = shape(s => { s.moveTo(0, .02); s.bezierCurveTo(.1, .22, .3, .2, .27, .04); s.bezierCurveTo(.24, -.04, .16, 0, .14, -.06); s.bezierCurveTo(.12, -.18, .02, -.1, 0, -.04); s.bezierCurveTo(-.02, -.1, -.12, -.18, -.14, -.06); s.bezierCurveTo(-.16, 0, -.24, -.04, -.27, .04); s.bezierCurveTo(-.3, .2, -.1, .22, 0, .02); }, .014);
const BITS = {
  drop: [new T.SphereGeometry(.1, 14, 10).scale(1, 1.5, 1), ['#dff2ff', '#5fb2ee']], bubble: [new T.SphereGeometry(.13, 18, 14), ['#c5f2ff', '#7cd3ff']], coin: [new T.CylinderGeometry(.16, .16, .04, 22), ['#ffc531', '#ffe07a']],
  shard: [new T.OctahedronGeometry(.13).scale(.6, 1.5, .6), ['#e8f4ff', '#9fb9e6']], bat: [wing, ['#170b0c', '#3a0c10']], moth: [wing, ['#f1ef8a', '#fffbe0']], leaf: [leaf, ['#8fc046', '#e9b13d']],
  petal: [leaf.clone().scale(1.3, .75, 1), ['#ff8fb0', '#ffe1e8']], card: [new T.BoxGeometry(.24, .34, .012), ['#fff', '#ffd3d3']], star: [star, ['#ffd84a', '#fff3c4']]
};
const PALE = new T.Color(ICE);

export class Burst {
  constructor(font, title, bits, {width = 5.2, max = 1.05} = {}) {
    this.group = new T.Group(); this.letters = []; this.bits = [];
    const face = new T.MeshStandardMaterial({color: PALE, roughness: .3, metalness: .05, emissive: '#6fb4f0', emissiveIntensity: .28}), side = new T.MeshStandardMaterial({color: '#2f6fbe', roughness: .35, metalness: .1, emissive: '#1a4f9c', emissiveIntensity: .25});
    const lines = ['']; for (const w of title.split(' ')) (lines.at(-1) + ' ' + w).trim().length > 11 && lines.at(-1) ? lines.push(w) : lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim();
    const G = font.data.glyphs, wd = l => [...l].reduce((a, c) => a + (G[c]?.ha ?? 400), 0) / 1000, s = Math.min(max, width / Math.max(...lines.map(wd)));
    lines.forEach((l, li) => { let x = -wd(l) * s / 2; for (const ch of l) { const w = G[ch].ha / 1000 * s; if (ch !== ' ') {
      const geo = new T.ExtrudeGeometry(font.generateShapes(ch, s), {depth: s * .24, bevelEnabled: true, bevelSize: s * .018, bevelThickness: s * .03, bevelSegments: 3, curveSegments: 6}); geo.translate(-w / 2, -s * .36, -s * .12);
      const m = new T.Mesh(geo, [face, side]); m.castShadow = true; m.userData = {x: x + w / 2, y: ((lines.length - 1) / 2 - li) * s * 1.06, i: this.letters.length}; this.letters.push(m); this.group.add(m); } x += w; } });
    const [geo, cols] = BITS[bits], ms = cols.map(c => new T.MeshStandardMaterial({color: c, roughness: .35, metalness: bits === 'coin' ? .6 : .05, side: T.DoubleSide})), r = rng(title.length * 7919 + 3);
    for (let i = 0; i < 26; i++) { const m = new T.Mesh(geo, ms[i % 2]); m.castShadow = true; m.userData = {v: [(r() - .5) * 5.6, 3.2 + r() * 4.6, (r() - .72) * 3.2], w: [r() * 6, r() * 6, r() * 6], s: .7 + r() * 1.1, d: r() * .22}; this.bits.push(m); this.group.add(m); }
    this.set(0, 0);
  }
  // sec: seconds since the burst began; leave: 0..1 exit
  set(sec, leave = 0) {
    this.group.visible = sec > 0 && leave < 1; if (!this.group.visible) return;
    const n = this.letters.length;
    for (const m of this.letters) { const u = m.userData, t = clamp((sec - u.i / n * .28) / .62), k = back(t), l = ease(clamp(leave * 1.4 - u.i / n * .4)), f = Math.sin(sec * 2.1 + u.i * .7);
      m.position.set(u.x * (.25 + .75 * k), -2.6 + (u.y + 2.6) * k + f * .035 * t + l * 5, .4 * Math.sin(Math.PI * t) * 2); m.rotation.set((1 - k) * -1.5 + f * .03, (1 - k) * 1.3 + f * .05, (1 - t) * (u.i % 2 ? .9 : -.9) + l * .8); m.scale.setScalar(Math.max(.001, clamp(t * 2.2) * (1 - l))); }
    for (const m of this.bits) { const u = m.userData, s = Math.max(0, sec - u.d); m.position.set(u.v[0] * (1 - Math.exp(-1.5 * s)) * 1.1, -2.4 + u.v[1] * (1 - Math.exp(-1.9 * s)) - .32 * s * s, u.v[2] * (1 - Math.exp(-1.6 * s))); m.rotation.set(u.w[0] + s * u.w[1] * .5, u.w[1] + s * u.w[2] * .5, u.w[2]); m.scale.setScalar(Math.max(.001, u.s * clamp(s * 5) * (1 - ease(leave)))); }
  }
  dispose() { for (const m of this.letters) m.geometry.dispose(); }
}

export function beamTexture() { const c = canvas(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#a1050f'; g.fillRect(0, 0, 1024, 1024); g.translate(560, 420); g.rotate(-.9); g.filter = 'blur(16px)'; g.fillStyle = '#cf1a27'; g.fillRect(-900, -190, 2000, 330); g.fillStyle = '#e8323e'; g.fillRect(-900, -120, 2000, 90); g.fillStyle = '#a1050f'; for (const y of [-20, 52]) g.fillRect(-900, y, 2000, 15); return tex(c); }

export class Stage {
  constructor(cv, {w, h, dpr = 1, shadow = 1024, preserve = false} = {}) {
    const r = this.r = new T.WebGLRenderer({canvas: cv, antialias: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance'}); r.setPixelRatio(dpr); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping;
    const s = this.scene = new T.Scene(); s.background = new T.Color('#8d040d'); this.cam = new T.PerspectiveCamera(34, 1, .1, 80); this.cam.position.set(0, .6, 13); this.look = new T.Vector3(0, .3, 0);
    s.add(new T.HemisphereLight('#fff', '#b02a34', 1.15)); const k = this.key = new T.DirectionalLight('#fff1e0', 2.5); k.position.set(-6, 9, 8); k.castShadow = true; k.shadow.mapSize.set(shadow, shadow); k.shadow.radius = 5; k.shadow.bias = -.0006; k.shadow.normalBias = .02; Object.assign(k.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 34}); s.add(k);
    const e = new T.Scene(); e.background = new T.Color('#5a1015'); for (const [c, x, y, z, a, b] of [['#fff', -4, 5, 4, 5, 5], ['#bfe0ff', 5, 2, 3, 3, 6], ['#ff4050', 0, -5, 2, 9, 3]]) { const m = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(3), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }
    const p = new T.PMREMGenerator(r); s.environment = p.fromScene(e, .04).texture; s.environmentIntensity = .55; p.dispose();
    this.room = new T.Group(); s.add(this.room); this.size(w, h);
  }
  size(w, h) { this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  // tall shelves; face-out covers sit among coloured spines
  buildRoom(covers, {rows = [-4.6, -1.55], seed = 5} = {}) {
    const wall = new T.Mesh(new T.PlaneGeometry(34, 34), new T.MeshBasicMaterial({map: beamTexture()})); wall.scale.setScalar(.62); wall.position.set(0, 2, -4.6); this.room.add(wall); const sh = new T.Mesh(new T.PlaneGeometry(34, 34), new T.ShadowMaterial({opacity: .38, color: '#3a0006'})); sh.position.set(0, 3, -4.5); sh.receiveShadow = true; this.room.add(sh);
    const wood = new T.MeshStandardMaterial({color: '#8a0a13', roughness: .5}), R = rng(seed), cols = ['#f4efe6', '#c4101c', '#16171d', '#a9d2f7', '#e8d9b8', '#6d0912', '#1f3f7a', '#f4efe6'].map(c => new T.MeshStandardMaterial({color: c, roughness: .6})); let ci = 0;
    const add = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.room.add(o); return o; }, unit = new T.BoxGeometry(1, 1, 1);
    for (const y of rows) { add(unit, wood, 0, y - .1, -3.4).scale.set(30, .16, 2.2);
      for (let x = -11; x < 11;) { const q = R();
        if (q < .16 && covers.length) { const m = new T.MeshStandardMaterial({map: covers[ci++ % covers.length], roughness: .5}), o = add(unit, [cols[0], cols[0], cols[0], cols[0], m, cols[1]], x + .75, y + 1, -2.9); o.scale.set(1.34, 2, .16); o.rotation.x = -.14; x += 1.7; }
        else if (q < .24) { const o = add(new T.SphereGeometry(.42, 26, 18), cols[(R() * 8) | 0], x + .5, y + .42, -3); x += 1.1; }
        else { const w = .15 + R() * .24, h = 1.5 + R() * .8, o = add(unit, cols[(R() * 8) | 0], x + w / 2, y + h / 2, -3.3); o.scale.set(w, h, 1.4); if (R() < .06) { o.rotation.z = -.16; x += .3; } x += w + .012; } } }
  }
  render() { this.cam.lookAt(this.look); this.r.render(this.scene, this.cam); }
}
export const loadFont = async u => new FontLoader().parse(await (await fetch(u)).json());
export const coverTex = async id => { const c = canvas(600, 900); c.getContext('2d').drawImage(await image(new URL(`../assets/covers/${id}.jpg`, import.meta.url).href), 0, 0); return tex(c); };
export const artImg = k => image(new URL(`../assets/art/${k}.jpg`, import.meta.url).href);
export {T};

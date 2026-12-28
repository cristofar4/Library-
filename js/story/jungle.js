// Lights out. You hold the torch; everything in here has eyes.
import * as T from '../../vendor/three.module.min.js';
import { PaperScene, lerp, cl, ss, TAU, rnd, outBack, inCub, outCub } from './scene.js';
import { DIST, col, backdrop, pop } from './paper.js';
import * as M from '../moves.js';

const eyeTex = (paper, iris, slit = .16) => paper.draw(256, 112, (c, w, h) => { for (const s of [0, 1]) { c.save(); c.translate(64 + s * 128, 56); c.scale(s ? -1 : 1, 1); c.fillStyle = iris; c.beginPath(); c.moveTo(-54, -10); c.quadraticCurveTo(-4, -56, 50, 12); c.quadraticCurveTo(6, 50, -54, -10); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-14, -16, 13, 6, -.5, 0, TAU); c.fill(); c.fillStyle = '#0b0a0c'; c.beginPath(); c.ellipse(2, 0, 50 * slit, 23, .1, 0, TAU); c.fill(); c.restore(); } });

export class Jungle extends PaperScene {
  static art = ['tiger3', 'monkey6', 'monkey7', 'parrot8', 'snake13', 'leaves1', 'leaves7', 'leaves8', 'leaves11', 'leaves12', 'leaves15', 'leaves18', 'fern7', 'elephant2', 'beetle16', 'beetle2', 'bat11'];
  build() {
    this.clear(); const { W, tall, s } = this, k = tall ? .66 : 1; this.R = tall ? 2.05 : 3.0; this.w.uTorch.value.set(0, 0, this.R, 1); this.w.uTorchC.value.set(1.02, .93, .74);
    this.bg = backdrop(this.w, { a: '#1c7a58', b: '#0b3527', per: .17, lo: .16, hi: .9, r: [6, -6] }); s.add(this.bg); this.all = [];
    const L = (n, fx, y, w, z, rot, f, f2, ord, o = {}) => { const g = this.cut(n, w * k, { fill: f, fill2: f2 || f, gap: .5 + (z + 10) * .05, dark: .5, ink: '#06120e', paper: o.paper || '#eaf2dc', at: o.at || [.5, 0], mode: o.mode || 0, sway: 0 }); g.position.set(this.fx(fx, z), y, z); g.rotation.z = rot; g.scale.x = o.flip ? -1 : 1; g.r0 = rot; g.sw = o.sw ?? .02; g.x0 = g.position.x; g.y0 = y; g.par = (z + 12) * .05; this.order(g, ord); this.all.push(g); return g; };
    L('leaves11', -.74, -5.4, 5.9, -9, 0, '#2c9c6a', '#0f5a3c', 5, { sw: .004 }); L('leaves11', .80, -5.2, 5.4, -9, 0, '#2c9c6a', '#0f5a3c', 5, { flip: 1, sw: .004 });
    this.ele = L('elephant2', tall ? .1 : .12, -3.1, 5.6, -7.6, 0, '#a9bdb4', '#6d8a83', 8, { sw: .006 });
    L('leaves15', -.42, -4.3, 5.6, -6, .04, '#35b86f', '#13613f', 11); L('leaves15', .56, -4.5, 6.2, -5.4, -.05, '#2aa35f', '#0f5a3c', 12, { flip: 1 });
    this.mon = L('monkey6', tall ? .52 : .60, tall ? 1.0 : .7, 4.4, -4.6, -.08, '#ffffff', 0, 14, { mode: 1, at: [.5, .5], sw: .012 });
    this.par = L('parrot8', tall ? -.52 : -.60, tall ? 2.0 : 1.3, 2.35, -4, .05, '#ff4a2e', '#2b6ff0', 15, { at: [.5, .5], sw: .02 }); this.par.u.uGrad.value.set(.35, .75);
    L('leaves8', -.98, 1.0, 4.5, -3, -1.9, '#45c06f', '#157a4a', 18, { sw: .03 }); L('leaves8', 1.02, 1.9, 4.8, -3.2, 1.8, '#2aa35f', '#0f5a3c', 18, { flip: 1, sw: .03 }); L('leaves1', .02, 5.6, 4.0, -3.4, 3.1, '#8fd14f', '#2f8f4a', 17, { sw: .03 });
    this.snk = L('snake13', tall ? .15 : .14, tall ? 2.55 : 2.35, 2.9, -2.6, .1, '#ffc21c', '#f2836b', 20, { at: [.5, .5], sw: .03 });
    this.tig = L('tiger3', 0, 0, tall ? 5.6 : 5.3, -1.6, 0, '#ffffff', 0, 34, { mode: 1, at: [.69, .30], sw: .01 });
    this.me = this.tobi(tall ? 1.02 : 1.28, { w: 3.6, h: 3.1, cy: 1.16, torch: true });
    L('leaves12', -.86, -5.0, 4.2, .6, .35, '#8fd14f', '#23804a', 50, { sw: .03 }); L('leaves1', .84, -5.6, 4.6, .8, -.35, '#45c06f', '#157a4a', 51, { sw: .03 });
    L('fern7', -.62, -6.0, 2.5, 2, .30, '#ffffff', 0, 60, { mode: 1, sw: .05 }); L('fern7', .36, -6.4, 2.3, 2.4, -.25, '#ffffff', 0, 61, { mode: 1, sw: .05 }); L('leaves18', 1.0, -5.6, 2.7, 3, .5, '#ffffff', 0, 62, { mode: 1, sw: .05 }); L('leaves7', -1.06, -5.4, 4.4, 3.4, -.5, '#1c6b45', '#0c3a28', 63, { sw: .05 });
    this.bug = [['beetle16', .8], ['beetle2', .55]].map(([n, w], i) => { const g = this.cut(n, w * k, { fill: i ? '#ff5fa2' : '#3fd0c0', gap: .2, dark: .5, ink: '#06120e' }); this.order(g, 40); return g; });
    this.bat = [0, 1, 2].map(i => { const g = this.cut('bat11', (1.5 - i * .25) * k, { fill: '#b9a2e8', fill2: '#5c3f9c', gap: .6, dark: .4 }); this.order(g, 42 + i); return g; });
    // eyes first, bodies later
    const ty = eyeTex(this.x.paper, '#ffd42a'), tg = eyeTex(this.x.paper, '#b6ff5c', .3), to = eyeTex(this.x.paper, '#ff8a1f', .12);
    const E = (t, w, ord) => { const g = this.x.paper.piece(t, w * k, w * k * 112 / 256, 256, 112, { world: this.w, mode: 2, boil: 0, gap: 0, glow: 1.5 }); s.add(g); g.renderOrder = ord; g.face.renderOrder = ord; return g; };
    this.eyes = [[this.par, .22, .98, .50, ty], [this.mon, -.32, 1.12, .46, tg], [this.snk, -.98, .72, .42, ty], [this.ele, 1.15, 3.35, .60, tg]].map(([o, x, y, w, t]) => { const g = E(t, w, 45); g.o = o; g.off = [x * k, y * k]; return g; });
    const r = rnd(.41); for (let i = 0; i < 9; i++) { const g = E(i % 3 ? ty : tg, .30 + r() * .22, 44); g.free = [this.fx(r() * 1.8 - .9, -5), r() * 6.4 - 2.6]; g.position.set(...g.free, -5); this.eyes.push(g); } this.eyes.forEach((g, i) => { g.t0 = r() * 9; g.ev = 2.6 + r() * 3; });
    this.te = E(to, 1.25, 70);
    // the beam
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); bg.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); bg.setIndex([0, 1, 2, 0, 2, 3]);
    this.beam = new T.Mesh(bg, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ float e=smoothstep(0.,.16,v.x)*smoothstep(1.,.84,v.x); gl_FragColor=vec4(vec3(1.,.88,.55)*(.34*(1.-v.y)+.05)*e*uA,1.); }' })); this.beam.frustumCulled = false; this.beam.renderOrder = 56; s.add(this.beam);
    const f = { color: '#ffd42a', gap: .5, dark: .6, shade: '#000000' }; this.t1 = this.say(tall ? 'Something was\nreading over\nhis shoulder.' : 'Something\nwas reading\nover his\nshoulder.', { ...f, size: tall ? .74 : 1.36, fit: tall ? W - .8 : W * .385, wt: 800, st: tall ? 87.5 : 100, p: tall ? [-W / 2 + .36, 4.1, 0] : [W * .055, 3.1, 0] });
  }
  frame(p, t) {
    const st = this.tick(t), { tall, W } = this, P = this.x.ptr, on = P.on ?? 0, open = ss(.03, .11, p);
    // where the light goes when nobody is holding the mouse
    const key = [[0, -.55, -.6], [.14, -.50, 1.6], [.27, .10, 2.3], [.40, .58, 1.2], [.52, .10, -.3], [.60, -.62, .2], [.72, tall ? -.05 : -.36, tall ? .2 : .5], [1, tall ? 0 : -.36, .3]]; let i = 0; while (i < key.length - 2 && key[i + 1][0] < p) i++; const q = ss(key[i][0], key[i + 1][0], p), ax = lerp(key[i][1], key[i + 1][1], q) * W / 2 + .22 * Math.sin(t * 1.3), ay = lerp(key[i][2], key[i + 1][2], q) + .18 * Math.sin(t * 1.7 + 1);
    const hunt = ss(.64, .74, p), u = on * (1 - hunt), lx = lerp(ax, P.x, u), ly = lerp(ay, P.y, u); if (this.lx === undefined || this.x.still) { this.lx = lx; this.ly = ly; } this.lx += (lx - this.lx) * .16; this.ly += (ly - this.ly) * .16;
    const flick = 1 - .06 * (Math.sin(t * 31) > .93) - .7 * (hunt > 0 && p < .70 && Math.sin(t * 43) > .2); this.w.uTorch.value.set(this.lx, this.ly, this.R * lerp(1, 1.18, hunt), open * flick);
    const amb = lerp(.0, 1, open); this.w.uAmb.value.set(.17 * amb, .25 * amb, .23 * amb);
    for (const g of this.all) { g.rotation.z = g.r0 + g.sw * Math.sin(t * .9 + g.x0 * 1.7); g.position.x = g.x0 - (p - .4) * 1.5 * g.par; }
    const near = (x, y) => Math.hypot(x - this.lx, y - this.ly) / this.R;
    // Tobi creeps along the bottom
    const tq = Math.floor(t * 12) / 12, sc = this.me.k, mx = lerp(-W * (tall ? .62 : .56), tall ? -.35 : -W * .20, outCub(ss(.02, .60, p))), my = tall ? -4.35 : -4.35, walk = p < .60, f = p * 8.5; const hx = mx + .3 * sc, hy = my + .98 * sc, dx = this.lx - hx, dy = this.ly - hy, side = dx > 0 ? 1 : -1; this.face = this.face === undefined || this.x.still ? side : this.face + (side - this.face) * .2;
    const el = Math.atan2(dy, Math.max(.4, Math.abs(dx))), ry = .50 * Math.sin(el), rz = .50 * Math.cos(el), fear = ss(.66, .72, p);
    const base = walk ? M.sneak(f) : M.sneak(.12); const ps = fear > .5 ? M.sneak(.12, { hr: [.24, .80, .40], hl: [-.24, 1.16, .34], mouth: [.65, .8, -.75], pupil: .13, lid: 0, brow: [1, .35], look: [.4, .75], head: [-.30, .30, .10 * Math.sin(tq * 50)], hip: [.012 * Math.sin(tq * 90), .58, 0] }) : { ...base, hr: [.20, 1.0 + ry, .16 + rz], head: [-el * .35 - .1, .08 * side, 0], look: [.2, Math.sin(el) * .7] };
    this.ink(ps, fear > .5 ? .35 : lerp(-1.02, 1.02, (this.face + 1) / 2), st); const m = this.me; m.position.set(mx, my, -.6); this.order(m, 55); m.u.uGlow.value = .34 * open;
    // beam: from the bulb to the rim of the pool
    const tip = [mx + side * (.16 + rz) * sc * .92, my + (1.02 + ry) * sc], a = Math.atan2(this.ly - tip[1], this.lx - tip[0]), nx = -Math.sin(a), ny = Math.cos(a), rr = this.R * .8, b = this.beam.geometry.attributes.position; b.setXYZ(0, tip[0] - nx * .05, tip[1] - ny * .05, -.5); b.setXYZ(1, tip[0] + nx * .05, tip[1] + ny * .05, -.5); b.setXYZ(2, this.lx + nx * rr, this.ly + ny * rr, -.5); b.setXYZ(3, this.lx - nx * rr, this.ly - ny * rr, -.5); b.needsUpdate = true; this.beam.material.uniforms.uA.value = open * flick * (1 - fear);
    // tiger: two coals in the dark, then the rest of it
    const tx = mx + (tall ? .35 : .95), seen = ss(.66, .74, p), up = outCub(ss(.42, .60, p)), jump = inCub(ss(.86, .97, p)), g = this.tig; g.visible = p > .44; g.scale.setScalar(1 + jump * 2.4); g.position.set(tx + jump * -1.2, (tall ? -.75 : -.55) + (1 - up) * 5 - jump * 1.2 + .06 * Math.sin(t * 2.2), -1.6 + jump * 4); g.rotation.z = -.05 + .05 * Math.sin(t * 1.4) + jump * .3; this.order(g, jump > .02 ? 80 : 34); g.u.uGlow.value = seen * .38 + jump * .5; g.u.uAlpha.value = 1;
    const e = this.te, bl = Math.max(0, Math.sin(((t * .33) % 1) * 40)) * ((t * .33) % 1 < .078 ? 1 : 0); e.visible = p > .30 && p < .72; e.position.set(lerp(-W * .42, tx + .02, ss(.40, .58, p)), lerp(.4, tall ? -.45 : -.2, ss(.40, .58, p)), -1.2); e.scale.set(1, Math.max(.04, ss(.31, .335, p) * (1 - bl)), 1); e.u.uAlpha.value = 1 - seen;
    // everything else's eyes: shut when the light finds them
    this.eyes.forEach((g, i) => { const k = tall ? .66 : 1; if (g.o) g.position.set(g.o.position.x + g.off[0] * g.o.scale.x, g.o.position.y + g.off[1], g.o.position.z + .1); const d = near(g.position.x * DIST / (DIST - g.position.z), g.position.y * DIST / (DIST - g.position.z)), c = ((t + g.t0) % g.ev) / .17, b = c < 1 ? Math.sin(c * Math.PI) : 0; const show = ss(.012 + i * .006, .03 + i * .006, p) * (g.o ? ss(.75, 1.05, d) : ss(.9, 1.2, d)); g.scale.set(1, Math.max(.03, show * (1 - b)), 1); g.visible = show > .02; g.u.uAlpha.value = cl(show * 3) * (1 - ss(.60, .70, p) * .7); });
    this.bug.forEach((g, i) => { const c = t * (.05 + i * .03) + i * .4, x = lerp(-W * .6, W * .6, c % 1); g.position.set(i ? -x : x, (i ? -3.2 : -3.9) + .06 * Math.sin(t * 9), .2); g.rotation.z = (i ? 1.57 : 0) + .1 * Math.sin(t * 14); });
    this.bat.forEach((g, i) => { const c = ss(.12, .46, p) * 1.3 - i * .10; g.visible = c > 0 && c < 1; g.position.set(lerp(W * .7, -W * .7, c), 1.6 + i * .8 + Math.sin(c * 9 + i) * .8, 1); g.scale.set(1, .55 + .45 * Math.abs(Math.sin(t * 9 + i)), 1); g.rotation.z = .2 * Math.sin(t * 3 + i); });
    pop(this.t1, p, { from: .46, to: .60, out: .80, outTo: .85, stag: .6 }); for (const w of this.t1.words) { w.face.renderOrder = 82; w.shade.renderOrder = 81; w.u.uGlow.value = 1; }
  }
}

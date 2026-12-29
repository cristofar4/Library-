// Where's home? A wooden wall map of the world, upholstered in dogs. The wood, the fur and the
// shadows are baked into one picture; every piece that moves is real geometry cut from it.
import { $, Spring, Stage, calm, clamp, clock, damp, ease, el, lerp, pick, pointer, rand, smooth, touch, tween, view, wait } from '../lib/core.js';
import { FULL, full, geometry, image, program, texture } from '../lib/gl.js';
import { bus, buzz, crumbs, sound } from '../lib/play.js';
import { NOBODY, breeds } from '../data/breeds.js';

const EX = [-5900, 5900, -2560, 3040], RAD = Math.PI / 180, THICK = 60;
const toMap = ([l, f]) => { l *= RAD; f *= RAD; const a = f * f, b = a * a; return [l * (.8707 - .131979 * a + b * (-.013791 + b * (.003971 * a - .001529 * b))) * 2000, f * (1.007226 + a * (.015085 + b * (-.044475 + .028874 * a - .005916 * b))) * 2000]; };
const toGeo = (x, y) => { let f = y / 2000; for (let i = 0; i < 12; i++) { const Y = toMap([0, f / RAD])[1]; f -= (Y - y) / 2000 / 1.0; } const a = f * f, b = a * a; return [x / 2000 / (.8707 - .131979 * a + b * (-.013791 + b * (.003971 * a - .001529 * b))) / RAD, f / RAD]; };
const km = (a, b) => { const p = (b[1] - a[1]) * RAD, l = (b[0] - a[0]) * RAD, h = Math.sin(p / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(l / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };

const LIT = `vec3 lit(vec2 p){ vec2 d=(p-vec2(.32,.10))*vec2(1.05,1.15); float r=length(d); return mix(vec3(1.075,1.072,1.066),vec3(.90,.893,.88),smoothstep(.10,1.10,r)); }`;
const VS = `layout(location=0) in vec3 a_p; layout(location=1) in vec2 a_n; uniform vec4 u_cam; uniform vec4 u_rot; uniform vec4 u_scr; uniform vec4 u_z; uniform vec4 u_tl; out vec2 v; out vec2 v_n; out float v_z;
void main(){ float z=u_z.x-(1.-a_p.z)*u_z.y+(a_p.x-u_tl.z)*u_tl.x+(a_p.y-u_tl.w)*u_tl.y; vec2 q=a_p.xy+u_z.zw-u_cam.xy; float y1=q.y*u_rot.x-z*u_rot.y,z1=q.y*u_rot.y+z*u_rot.x,x2=q.x*u_rot.z+z1*u_rot.w,z2=-q.x*u_rot.w+z1*u_rot.z,w=(u_cam.w-z2)/u_cam.w;
  vec2 p=u_scr.xy+vec2(x2,-y1)*u_cam.z/w; gl_Position=vec4((p/u_scr.zw*2.-1.)*vec2(1.,-1.)*w,0.,w); v=a_p.xy; v_n=a_n; v_z=a_p.z; }`;
const FS = `in vec2 v; in vec2 v_n; in float v_z; out vec4 o; uniform int u_m; uniform sampler2D u_tex; uniform sampler2D u_wood; uniform vec4 u_ex; uniform float u_a; uniform vec4 u_sp; uniform vec2 u_px; ${LIT}
void main(){ vec3 L=lit(gl_FragCoord.xy/u_px*vec2(1.,-1.)+vec2(0.,1.)); L*=1.+u_sp.w*exp(-dot(v-u_sp.xy,v-u_sp.xy)/(u_sp.z*u_sp.z)); vec2 uv=vec2((v.x-u_ex.x)/(u_ex.y-u_ex.x),(u_ex.w-v.y)/(u_ex.w-u_ex.z));
  if(u_m==0){ vec2 e=smoothstep(vec2(0.),vec2(.02),uv)*smoothstep(vec2(0.),vec2(.02),1.-uv); o=vec4(texture(u_tex,uv).rgb*L,1.)*e.x*e.y; }
  else if(u_m==1){ vec3 w=texture(u_wood,v*vec2(.00042,.0006)).rgb; o=vec4(w*vec3(.56,.45,.35)*L,1.)*u_a; }
  else if(u_m==2) o=vec4(vec3(.15,.085,.04),1.)*u_a;
  else if(u_m==3) o=vec4(mix(vec3(.085,.045,.025),vec3(.42,.25,.13),v_z*v_z)*(.70+.65*max(0.,dot(v_n,vec2(-.55,.83))))*L,1.)*u_a;
  else o=vec4(texture(u_tex,uv,-.4).rgb*L*(1.+u_sp.w*.0)*(1.+.05*clamp(v_z,0.,1.)),1.)*u_a; }`;
const WALL = `in vec2 v; out vec4 o; ${LIT} void main(){ o=vec4(vec3(.872,.857,.835)*lit(vec2(v.x,1.-v.y)),1.); }`;

export function map() {
  const box = $('#map'), pups = $('#pups'), tag = $('#map-tag'), card = $('#home-card'), rail = $('#shelf ul');
  let W = 0, H = 0, small = false, M = {}, C = [], byIso = {}, P, G, S = {}, intro = -1, open = null, drag = null, hover = null, hoverC = null, tagT = 0, touched = false, home = 0, pan = null, drift = 0, party = 0;
  const cam = { x: new Spring(60, 30, 10.5), y: new Spring(390, 30, 10.5), s: new Spring(.12, 30, 10.5) }, rx = new Spring(0, 40, 11), ry = new Spring(0, 40, 11), sp = new Spring(0, 50, 12);

  /* ---------- geometry ---------- */
  async function build(gl) {
    const [{ default: data }, { default: earcut }] = await Promise.all([import('../data/world.json'), import('earcut')]); const V = [], I = []; C = [];
    for (const [iso, name, ps] of data) {
      const c = { iso, name, rings: [], z: new Spring(0, 150, 13), tx: new Spring(0, 90, 11), ty: new Spring(0, 90, 11), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, t0: I.length }, sides = [];
      ps.forEach((rs, k) => { const flat = [], holes = [], base = V.length / 5; rs.forEach((r, j) => { const d = r.split(' '); let x = 0, y = 0; const ring = []; if (j) holes.push(flat.length / 2); for (let i = 0; i < d.length; i += 2) { x += +d[i]; y += +d[i + 1]; ring.push([x, y]); flat.push(x, y); V.push(x, y, 1, 0, 0); if (!k && !j) { c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); } } c.rings.push(ring); sides.push([ring, j]); }); for (const i of earcut(flat, holes)) I.push(base + i); });
      c.tn = I.length - c.t0; c.s0 = I.length; for (const [r] of sides) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, k = V.length / 5; V.push(a[0], a[1], 1, nx, ny, b[0], b[1], 1, nx, ny, a[0], a[1], 0, nx, ny, b[0], b[1], 0, nx, ny); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } c.sn = I.length - c.s0;
      c.cx = (c.x0 + c.x1) / 2; c.cy = (c.y0 + c.y1) / 2; c.r = Math.min(c.x1 - c.x0, c.y1 - c.y0) / 2; c.b = breeds.find(b => b.iso === iso); if (c.b) { c.b.c = c; [c.cx, c.cy] = toMap(c.b.at); } C.push(c); byIso[iso] = c;
    }
    G = geometry(gl, [3, 2], new Float32Array(V), new Uint32Array(I)); const [a, b, c, d] = EX; G.quad = geometry(gl, [3, 2], new Float32Array([a, c, 1, 0, 0, b, c, 1, 0, 0, a, d, 1, 0, 0, b, c, 1, 0, 0, b, d, 1, 0, 0, a, d, 1, 0, 0]));
  }
  const piece = (gl, from, n) => { gl.bindVertexArray(G.va); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, from * 4); };
  const inside = (c, x, y) => { let q = false; for (const r of c.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) q = !q; } return q; };
  const hit = (x, y, near = 0) => { let c = C.find(c => inside(c, x, y)); if (near) { let d = near; for (const b of breeds) { const q = Math.hypot(b.c.cx - x, b.c.cy - y); if (q < d && b.c.r < 260) { d = q; c = b.c; } } } return c; };

  /* ---------- camera ---------- */
  const proj = (X, Y, Z = 0) => { const D = 2.1 * W / cam.s.x, cx = Math.cos(rx.x), sx = Math.sin(rx.x), cy = Math.cos(ry.x), sy = Math.sin(ry.x), qx = X - cam.x.x, qy = Y - cam.y.x, y1 = qy * cx - Z * sx, z1 = qy * sx + Z * cx, x2 = qx * cy + z1 * sy, z2 = -qx * sy + z1 * cy, w = (D - z2) / D; return [M.ox + x2 * cam.s.x / w, M.oy - y1 * cam.s.x / w]; };
  const unproj = (px, py) => { let X = cam.x.x + (px - M.ox) / cam.s.x, Y = cam.y.x - (py - M.oy) / cam.s.x; for (let i = 0; i < 4; i++) { const [a, b] = proj(X, Y); X += (px - a) / cam.s.x; Y -= (py - b) / cam.s.x; } return [X, Y]; };
  function layout(w, h) { W = w; H = h; small = w <= 900; const top = $('.map-head').offsetTop + $('.map-head').offsetHeight + (small ? 8 : 6), bot = h - (small ? 146 : 150); M = { top, bot, ox: w / 2, oy: (top + bot) / 2, fit: small ? (bot - top) / 4750 * 1.13 : Math.min(w * .985 / 11150, (bot - top) / 4780) }; aim(true); }
  function aim(now) { box.classList.toggle('zoomed', !!open); let x = 60, y = 395, s = M.fit; if (open) { const c = open.c; s = small ? M.fit * 1.30 : M.fit * 1.34; x = small ? c.cx : lerp(60, c.cx, .72); const lift = small ? (M.oy - (M.top + (M.bot - M.top) * .62)) / s : -70; y = small ? c.cy - lift * -1 : lerp(395, c.cy, .62) + 90; if (small) y = c.cy + ((M.top + 212) - M.oy) / s; } else if (small) x = cam.x.to; cam.x.to = x; cam.y.to = y; cam.s.to = s; if (now && !open) { cam.x.set(x); cam.y.set(y); cam.s.set(s); } }

  /* ---------- dogs ---------- */
  breeds.forEach(b => {
    const li = el('li', '', `<button type="button"><img src="./img/map/${b.id}.webp" alt="" draggable="false" loading="lazy"><span>${b.who.replace(' Mountain Dog', '')}</span></button>`), bt = li.firstChild; b.li = li; b.bt = bt; bt.setAttribute('aria-label', `${b.who}. Send him home.`); rail.append(li); let s = null;
    bt.addEventListener('pointerdown', e => { if (e.button) return; s = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    bt.addEventListener('pointermove', e => { if (!s || drag && drag.b !== b) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (!drag && (e.pointerType === 'mouse' ? Math.hypot(dx, dy) > 7 : dy < -9 && -dy > Math.abs(dx) * .7)) { bt.setPointerCapture(e.pointerId); lift(b, e); } if (drag) carry(e); });
    const up = e => { s = null; if (drag?.b === b) { release(e.type === 'pointercancel'); bt.skip = true; setTimeout(() => { bt.skip = false; }, 60); } }; bt.addEventListener('pointerup', up); bt.addEventListener('pointercancel', up);
    bt.addEventListener('click', () => { if (bt.skip || b.home || drag) return; touched = true; const r = bt.querySelector('img').getBoundingClientRect(), q = box.getBoundingClientRect(); make(b); b.X.set(r.left + r.width / 2 - q.left); b.Y.set(r.bottom - q.top); b.K.set(r.height / b.h); goHome(b); });
  });
  function make(b) { if (b.e) return; const e = el('button', 'pup fly', `<img src="./img/map/${b.id}.webp" alt="${b.who}" draggable="false">`); e.type = 'button'; e.setAttribute('aria-label', `${b.who}, ${b.where}`); b.e = e; b.h = Math.round((small ? 176 : 214) * b.tall); e.style.height = b.h + 'px'; b.X = new Spring(0, 420, 32); b.Y = new Spring(0, 420, 32); b.K = new Spring(.4, 130, 11); b.A = new Spring(0, 90, 8); pups.append(e); e.addEventListener('click', () => { if (b.home) open === b ? shut() : show(b); }); b.li.classList.add('held'); }
  function lift(b, e) { touched = true; if (open) shut(); const r = b.bt.querySelector('img').getBoundingClientRect(), q = box.getBoundingClientRect(); make(b); b.from = [r.left + r.width / 2 - q.left, r.bottom - q.top, r.height / b.h]; b.X.set(b.from[0]); b.Y.set(b.from[1]); b.K.set(b.from[2]); b.K.to = small ? .66 : .62; drag = { b }; sound('yip'); buzz(8); carry(e); }
  function carry(e) { const q = box.getBoundingClientRect(), b = drag.b; b.X.to = e.clientX - q.left; b.Y.to = e.clientY - q.top + b.h * b.K.to * .52 - (e.pointerType === 'touch' ? 46 : 0); drag.at = [b.X.to, e.clientY - q.top - (e.pointerType === 'touch' ? 24 : 0)]; const edge = small ? 46 : 0; if (edge) drag.pull = e.clientX < edge ? -1 : e.clientX > W - edge ? 1 : 0; }
  async function release(cancel) {
    const { b, at } = drag; drag = null; const [x, y] = unproj(...at), onShelf = at[1] > H - (small ? 138 : 172), c = onShelf ? null : hit(x, y, small ? 330 : 230); if (!cancel && c && c.iso === b.iso) return goHome(b, true);
    if (!cancel && !onShelf) { const d = Math.round(km(toGeo(x, y), b.at) / 10) * 10, n = d.toLocaleString('en'); label(c ? `${c.name}? No. ${d < 900 ? 'Warm' : 'Cold'}: ${n} km off.` : d < 700 ? `So close. That&rsquo;s the sea.` : 'That&rsquo;s the sea.', at[0], at[1] - 96, 2.4); sound('boof'); buzz([10, 40, 10]); b.A.v = 9; if (c) { c.z.v += 900; } await wait(520); }
    b.A.v = -4; const [fx, fy, fk] = b.from, x0 = b.X.x, y0 = b.Y.x, k0 = b.K.x; await tween(.5, (k, t) => { b.X.set(lerp(x0, fx, k)); b.Y.set(lerp(y0, fy, k) - Math.sin(t * Math.PI) * 60); b.K.set(lerp(k0, fk, k)); }, ease.io); b.e.remove(); b.e = null; b.li.classList.remove('held'); sound('step');
  }
  async function goHome(b, byHand) {
    b.going = true; const c = b.c; open = null; card.classList.remove('show'); if (small || !byHand) { open = b; aim(); open = null; } sound(byHand ? 'pop' : 'whoosh'); const x0 = b.X.x, y0 = b.Y.x, k0 = b.K.x, hop = byHand ? 40 : small ? 130 : 190, K = small ? .44 : .40;
    await tween(byHand ? .34 : .95, (k, t) => { const [x, y] = proj(c.cx, c.cy); b.X.set(lerp(x0, x, k)); b.Y.set(lerp(y0, y, k) - Math.sin(t * Math.PI) * hop); b.K.set(lerp(k0, K, k)); b.A.to = Math.sin(t * Math.PI * 2) * .12; }, ease.io);
    b.home = true; b.going = false; b.A.to = 0; b.e.classList.remove('fly'); b.li.style.width = b.li.offsetWidth + 'px'; void b.li.offsetWidth; b.li.classList.add('gone'); b.bt.tabIndex = -1; home++; $('#home-n').textContent = home; c.z.v -= 1500; sound('tock'); buzz(16); const q = box.getBoundingClientRect(), [x, y] = proj(c.cx, c.cy); crumbs(q.left + x, q.top + y, 12, ['#e9cfa3', '#c99b63', '#f6e3c0', '#8a5a2e']); for (const o of C) { const d = Math.hypot(o.cx - c.cx, o.cy - c.cy); if (o !== c && d < 2600) setTimeout(() => { o.z.v += 1000 * Math.exp(-d / 700); }, d * .16); }
    if (home === breeds.length) return finale(); show(b);
  }
  function show(b) { open = b; aim(); b.K.to = 1; b.K.v = 6; b.e.classList.add('big'); breeds.forEach(o => { if (o !== b && o.home) { o.K.to = small ? .30 : .32; o.e.classList.remove('big'); } }); card.querySelector('.hc-w').innerHTML = b.where[0].toUpperCase() + b.where.slice(1); card.querySelector('h3').innerHTML = b.who; card.querySelector('.hc-t').innerHTML = b.text; card.classList.add('show'); sound('bark', 180 + 240 * (1.1 - b.tall)); }
  function shut() { if (!open) return; open.K.to = small ? .30 : .32; open.e.classList.remove('big'); open = null; card.classList.remove('show'); aim(); }
  card.querySelector('button').onclick = shut;
  function finale() { party = 1; open = null; aim(); label('Everyone&rsquo;s home. You can have your sofa back.', W / 2, M.oy, 6); breeds.forEach((b, i) => setTimeout(() => { b.K.to = .5; b.K.v = 7; b.c.z.v += 1600; sound('yip'); }, i * 90)); bus.emit('allhome'); }
  const label = (html, x, y, s = 1.6) => { tag.innerHTML = html; tag.classList.add('show'); tagT = s; tag.at = [x, y]; const w = tag.offsetWidth; tag.style.transform = `translate(${clamp(x - w / 2, 10, W - w - 10)}px,${Math.max(M.top - 30, y)}px)`; };

  /* ---------- touching the map ---------- */
  const st = new Stage($('#c-map'), {
    aa: true, px: 2.6e6, dpr: touch ? 1.6 : 1.75, ahead: '110% 0px',
    async load() { const [m, w] = await Promise.all([image('./img/map.webp'), image('./img/wood.webp')]); return { m, w }; },
    async init(gl) { P = program(gl, VS, FS); S.wall = program(gl, FULL, WALL); S.full = full(gl); S.map = texture(gl, this.data.m); S.wood = texture(gl, this.data.w, { repeat: true }); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) { gl.bindTexture(gl.TEXTURE_2D, S.map); gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); } await build(gl); layout(this.w, this.h); if (intro < 0 && !calm) breeds.forEach(b => b.c.z.set(3000)); },
    fail() { box.insertBefore(Object.assign(new Image(), { src: './img/map.webp', alt: '', className: 'map-still' }), box.firstChild); },
    size: layout,
    draw(gl, dt, t) {
      const [px, py] = this.at(), over = py > M.top - 40 && py < H - 150 && t - pointer.at < 6 && (!touch || pointer.down || pan);
      if (intro < 0 && box.getBoundingClientRect().top < view.h * .55) { intro = 0; if (!calm) breeds.forEach((b, i) => { b.drop = .1 + (b.c.cx + 5000) / 10000 * .9 + Math.random() * .15; }); setTimeout(() => { if (!touched && !home) { const b = breeds[0], r = b.bt.querySelector('img').getBoundingClientRect(), q = box.getBoundingClientRect(); make(b); b.X.set(r.left + r.width / 2 - q.left); b.Y.set(r.bottom - q.top); b.K.set(r.height / b.h); goHome(b); } }, calm ? 200 : 1900); }
      if (intro >= 0) for (const b of breeds) if (b.drop > 0 && (b.drop -= dt) <= 0) { b.c.z.to = 0; b.c.z.k = 90; b.c.z.c = 14; b.c.land = true; }
      // camera
      if (small && !touched && !open && home < 2 && intro >= 0 && !breeds.some(b => b.going)) { drift += dt; cam.x.to = 300 + Math.sin(drift * .22 + 1.2) * 2600; } if (drag?.pull) cam.x.to = clamp(cam.x.to + drag.pull * 2600 * dt, -4400, 4600);
      cam.x.step(dt); cam.y.step(dt); cam.s.step(dt); const nx = touch ? Math.sin(t * .5) * .5 : clamp((px / W - .5) * 2, -1, 1), ny = touch ? Math.cos(t * .4) * .4 : clamp((py / H - .5) * 2, -1, 1); ry.to = nx * .075; rx.to = -ny * .055 + .02; rx.step(dt); ry.step(dt);
      // the wave under your hand
      const at = drag ? drag.at : over ? [px, py] : null; hover = at ? unproj(...at) : null; hoverC = hover ? hit(...hover, drag ? (small ? 330 : 230) : 0) : null; sp.to = hover ? .13 : 0; sp.step(dt);
      for (const c of C) {
        if (c.b?.drop > 0) continue; let z = 0, gx = 0, gy = 0; if (hover) { const d = Math.hypot(c.cx - hover[0], c.cy - hover[1]), q = Math.exp(-((Math.max(0, d - c.r * .5) / 620) ** 2)); z = (drag ? 150 : 105) * q + (c === hoverC ? (drag ? 260 : 170) : 0); if (c === hoverC) { gx = clamp((hover[0] - c.cx) / Math.max(300, c.r), -1, 1) * -.05; gy = clamp((hover[1] - c.cy) / Math.max(300, c.r), -1, 1) * -.05; } } if (open?.c === c) z += 210; if (party) z += 60 + 60 * Math.sin(t * 3 + c.cx * .002);
        c.z.to = z; c.tx.to = gx; c.ty.to = gy; if (Math.abs(c.z.to - c.z.x) + Math.abs(c.z.v) > .3 || c.z.x > .5) { c.z.step(dt); c.tx.step(dt); c.ty.step(dt); if (c.z.x < -30) { c.z.x = -30; c.z.v *= -.3; } if (c.land && c.z.x < 40) { c.land = false; c.z.k = 150; c.z.c = 13; sound('tock'); } }
      }
      if (hoverC && !drag && tagT <= 0 && !touch && !open) { const w = tag.offsetWidth; if (tag.c !== hoverC) { tag.innerHTML = hoverC.name.replace('Dem. Rep. Congo', 'DR Congo').replace(' of America', ''); tag.c = hoverC; } tag.classList.add('show'); tag.style.transform = `translate(${clamp(px - w / 2, 8, W - w - 8)}px,${py - 62}px)`; } else if (tagT > 0) { if ((tagT -= dt) <= 0) { tag.classList.remove('show'); tag.c = null; } } else { tag.classList.remove('show'); tag.c = null; }

      // draw
      gl.viewport(0, 0, this.c.width, this.c.height); S.wall.use(); S.full.draw(); const D = 2.1 * W / cam.s.x;
      const base = { u_cam: [cam.x.x, cam.y.x, cam.s.x, D], u_rot: [Math.cos(rx.x), Math.sin(rx.x), Math.cos(ry.x), Math.sin(ry.x)], u_scr: [M.ox, M.oy, W, H], u_ex: EX, u_px: [this.c.width, this.c.height], u_tex: S.map, u_wood: S.wood, u_sp: [...(hover || [0, 0]), 1500, sp.x], u_a: 1, u_tl: [0, 0, 0, 0], u_z: [0, 0, 0, 0], u_m: 0 };
      P.use(base); G.quad.draw(); const up = C.filter(c => c.z.x > 1.5 || c.z.x < -4).sort((a, b) => a.z.x - b.z.x), U = P.u;
      for (const c of up) { U.u_m(1); U.u_a(1); U.u_z([0, 0, 0, 0]); U.u_tl([0, 0, 0, 0]); piece(gl, c.t0, c.tn); }
      for (const c of up) { const z = c.z.x, fade = clamp((3000 - z) / 1700); if (z > 1.5) { U.u_m(2); U.u_tl([0, 0, 0, 0]); const n = z > 900 ? 6 : up.length > 26 && z < 40 ? 4 : 11; for (let i = 0; i < n; i++) { const a = i * 2.4, r = z * .20 * Math.sqrt((i + .5) / n); U.u_a(.52 / n * clamp(1.25 - z / 2600) * fade); U.u_z([0, 0, z * .30 + 7 + Math.cos(a) * r, -z * .44 - 11 + Math.sin(a) * r]); piece(gl, c.t0, c.tn); } } }
      for (const c of up) { const z = c.z.x, fade = clamp((3000 - z) / 1700); U.u_tl([c.tx.x, c.ty.x, c.cx, c.cy]); U.u_z([z, THICK, 0, 0]); U.u_a(fade); U.u_m(3); piece(gl, c.s0, c.sn); U.u_m(4); piece(gl, c.t0, c.tn); }

      // the dogs themselves
      for (const b of breeds) if (b.e) {
        if (b.home) { const [x, y] = proj(b.c.cx, b.c.cy, b.c.z.x); b.X.set(x); b.Y.set(y); b.A.to = Math.sin(t * 1.6 + b.at[0]) * .012; } else if (drag?.b === b) { b.X.step(dt); b.Y.step(dt); b.A.to = clamp(b.X.v * -.00042, -.4, .4); } b.K.step(dt); b.A.step(dt); const k = Math.max(.02, b.K.x), br = 1 + Math.sin(t * 2.2 + b.at[1]) * .008;
        b.e.style.transform = `translate(${b.X.x.toFixed(1)}px,${b.Y.x.toFixed(1)}px) translate(-50%,-100%) rotate(${b.A.x.toFixed(4)}rad) scale(${k.toFixed(4)},${(k * br).toFixed(4)})`;
      }
      if (open && !small) { const w = open.e.offsetWidth, left = open.X.x > W * .60, x = clamp(left ? open.X.x - w * .5 - 324 : open.X.x + w * .5 + 24, 20, W - 320), y = clamp(open.Y.x - open.h * .82, M.top - 40, H - 380); card.style.transform = `translate(${x}px,${y}px)`; }
    },
  });
  const cv = () => box.querySelector('#c-map');
  box.addEventListener('pointerdown', e => { if (e.target !== cv() || !C.length) return; pan = { x: e.clientX, y: e.clientY, c: cam.x.to, id: e.pointerId }; });
  box.addEventListener('pointermove', e => { if (!pan || !pointer.down) return; const dx = e.clientX - pan.x; if (Math.abs(dx) > 8) { pan.moved = true; touched = true; if (small) { if (open) { const k = open; shut(); pan.c = cam.x.x; } cam.x.to = clamp(pan.c - dx / cam.s.x, -4500, 4700); } } });
  const end = e => { const p = pan; pan = null; if (!p || p.moved || e.type === 'pointercancel' || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) return; const q = box.getBoundingClientRect(), px = e.clientX - q.left, py = e.clientY - q.top; if (py > H - 170 || py < M.top - 50) return; const [x, y] = unproj(px, py), c = hit(x, y, small ? 260 : 120); if (open && c !== open.c) shut(); if (!c) { return; } c.z.v += 1400; sound('tock'); buzz(6); if (c.b?.home) return show(c.b); if (c.b) { label(`${c.name}. He&rsquo;s still on the shelf.`, px, py - 74, 2.2); const l = c.b.li; rail.scrollTo({ left: l.offsetLeft - rail.clientWidth / 2 + l.offsetWidth / 2, behavior: 'smooth' }); l.animate([{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-6deg)' }, { transform: 'none' }, { transform: 'translateY(-10px) rotate(5deg)' }, { transform: 'none' }], { duration: 900, delay: 350 }); } else label(`${c.name}. ${pick(NOBODY)}`, px, py - 74, 1.9); };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  // on a computer the shelf slides when you lean on its ends
  if (!touch) { let v = 0; const loop = () => { requestAnimationFrame(loop); if (!st.on) return; const r = rail.getBoundingClientRect(), inS = pointer.y > r.top + 40 && pointer.y < r.bottom && !drag, e = 150; v = damp(v, inS ? (pointer.x < e ? -(1 - pointer.x / e) : pointer.x > W - e ? 1 - (W - pointer.x) / e : 0) : 0, 7, .016); if (Math.abs(v) > .01) rail.scrollLeft += v * 15; }; loop(); }
  return { st, breeds, goHome, show, shut, get C() { return C; }, cam, proj, unproj, hit };
}

// The entrance: three rings of covers around one small reader. Drag to spin, click to pull a book out.
import {T, coverTex, ease, out, back, clamp} from './stage.js';
import {BOOKS, minutes} from './books.js';
const RINGS = [[3.1, 8, .1, 1.5], [5.5, 11, 1.0, 2.1], [8.6, 13, 2.3, 2.95]];   // radius, count, height, panel height
export async function makeRing(cv, {onPick, calm}) {
  const r = new T.WebGLRenderer({canvas: cv, antialias: true, alpha: false}); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const s = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 80); s.background = new T.Color('#090203'); s.fog = new T.Fog('#090203', 14, 32);
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024; { const g = fc.getContext('2d'), a = g.createRadialGradient(512, 512, 0, 512, 512, 512); a.addColorStop(0, '#fff1e8'); a.addColorStop(.2, '#ff5a55'); a.addColorStop(.36, '#c4101c'); a.addColorStop(.62, '#3c0408'); a.addColorStop(1, '#090203'); g.fillStyle = a; g.fillRect(0, 0, 1024, 1024);
    g.filter = 'blur(5px)'; g.fillStyle = '#1b0204d0'; g.beginPath(); g.moveTo(507, 512); g.lineTo(517, 512); g.lineTo(536, 640); g.arc(512, 652, 16, 0, 7); g.lineTo(488, 640); g.fill(); }
  const ft = new T.CanvasTexture(fc); ft.colorSpace = T.SRGBColorSpace; const floor = new T.Mesh(new T.CircleGeometry(13, 64), new T.MeshBasicMaterial({map: ft, fog: false})); floor.rotation.x = -Math.PI / 2; floor.position.y = -.9; s.add(floor);
  // the reader: long coat, small book in hand
  const man = new T.Group(), k = new T.MeshBasicMaterial({color: '#0b0a10'}), part = (g, x, y, z = 0) => { const m = new T.Mesh(g, k); m.position.set(x, y, z); man.add(m); return m; };
  part(new T.SphereGeometry(.1, 20, 16), 0, 1.16); part(new T.CapsuleGeometry(.11, .16, 6, 14), 0, .9).scale.set(1.25, 1, .8); part(new T.CylinderGeometry(.13, .23, .5, 18), 0, .56); for (const x of [-.07, .07]) part(new T.CylinderGeometry(.045, .05, .36, 10), x, .18); for (const x of [-.18, .18]) part(new T.CapsuleGeometry(.04, .36, 4, 8), x, .76).rotation.z = x * 1.1;
  const bk = new T.Mesh(new T.BoxGeometry(.15, .2, .04), new T.MeshBasicMaterial({color: '#f7f3ea'})); bk.position.set(.24, .55, .06); man.add(bk); man.position.y = -.9; s.add(man);
  const tex = await Promise.all(BOOKS.map(b => coverTex(b.id))), rings = [], cards = []; let n = 0;
  for (const [R, c, y, h] of RINGS) { const g = new T.Group(); s.add(g); rings.push(g); const w = h * 2 / 3, a = w / R;
    const front = new T.CylinderGeometry(R, R, h, 10, 1, true, -a / 2, a), backG = front.clone(), uv = backG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    for (let i = 0; i < c; i++) { const id = (n * 7) % BOOKS.length, m = new T.Group(), mats = [T.FrontSide, T.BackSide].map(side => new T.MeshBasicMaterial({map: tex[id], side})); [front, backG].forEach((q, j) => { const o = new T.Mesh(q, mats[j]); o.userData.card = cards.length; m.add(o); });
      m.rotation.y = i / c * Math.PI * 2; g.add(m); cards.push({m, mats, id, y, R, n: n++, on: 1, k: 1, hov: 0, h: 0}); } }
  let rot = 0, vel = 0, spin = 0, px = 0, py = 0, mx = 0, my = 0, scroll = 0, vis = true, t0 = 0, last = 0, hover = -1, down = null, want = null; const ray = new T.Raycaster(), pt = new T.Vector2(9, 9);
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(() => { size(); if (calm) draw(1e5); }).observe(cv);
  const pick = e => { const b = cv.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(cards.filter(c => c.on > .5).map(c => c.m), true)[0]; return h ? h.object.userData.card : -1; };
  cv.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, r: rot, moved: 0}; });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (down) { const d = e.clientX - down.x; down.moved = Math.max(down.moved, Math.abs(d)); vel = (d - (down.l ?? 0)) * .004; down.l = d; if (!calm) rot += vel; else { rot += vel; draw(1e5); } } });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !down) { hover = pick(e); cv.style.cursor = hover < 0 ? 'grab' : 'pointer'; } }); cv.addEventListener('pointerleave', () => hover = -1);
  addEventListener('pointerup', e => { if (down && down.moved < 6 && e.target === cv) { const i = pick(e); if (i >= 0) onPick(BOOKS[cards[i].id]); } down = null; }); addEventListener('pointercancel', () => down = null);
  function draw(now) {
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    if (!down) { vel *= .95; rot += vel; } if (!calm && !down) rot += dt * .07; if (spin) { rot += spin * dt; spin *= Math.exp(-1.5 * dt); if (Math.abs(spin) < .25) { spin = 0; if (want) { const w = want; want = null; onPick(w); } } }
    px += (mx - px) * .05; py += (my - py) * .05; const tall = cam.aspect < .8, d = scroll;
    cam.position.set(px * 2.4, 8.2 - py * 1.4 - d * 6.4, (tall ? 15.5 : 12) - d * 8); cam.lookAt(0, (tall ? -2.6 : .3) + d * 1.2, 0); s.fog.near = tall ? 19 : 14; s.fog.far = tall ? 38 : 32; cam.rotation.z += d * .22;
    rings.forEach((g, i) => g.rotation.y = rot * [1.5, -1, .62][i] + d * [2, -1.4, 1][i]);
    for (const c of cards) { const f = calm ? 1 : clamp((t - .15 - c.n * .035) / 1.15), e = calm ? 1 : back(f); c.k += (c.on - c.k) * (calm ? 1 : .09); c.h += ((hover === c.m.children[0].userData.card ? 1 : 0) - c.h) * .16;
      const u = c.m; u.position.y = c.y * e + (1 - c.k) * -(c.y + 3.4) + (calm ? 0 : Math.sin(now / 900 + c.n * 1.7) * .06) + c.h * .22 + (1 - f) * 5; u.scale.set(e * (1 + c.h * .05), Math.max(.001, e) * (1 + c.h * .08), e * (1 + c.h * .05)); if (!f) u.scale.setScalar(.001);
      const l = (.08 + .92 * c.k) * (hover >= 0 && !c.h ? .82 : 1) * (.85 + .15 * f); c.mats[0].color.setScalar(l); c.mats[1].color.setScalar(l * .96); }
    r.render(s, cam);
  }
  const loop = n => { if (!vis || document.hidden || paused) { raf = 0; return; } draw(n); raf = requestAnimationFrame(loop); }; let raf = 0, paused = false; const kick = () => { if (!calm && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; kick(); }).observe(cv); document.addEventListener('visibilitychange', kick);
  size(); t0 = performance.now(); calm ? draw(1e5) : kick();
  return {
    scroll(v) { scroll = clamp(v); }, pause(v) { paused = v; kick(); },
    limit(max) { let n = 0; for (const c of cards) { c.on = minutes(BOOKS[c.id]) <= max ? 1 : 0; n += c.on; } if (!calm) vel += .05; else draw(1e5); return n; },
    luck() { const l = cards.filter(c => c.on); const b = BOOKS[l[Math.random() * l.length | 0].id]; if (calm) return onPick(b); want = b; spin = 7; }
  };
}

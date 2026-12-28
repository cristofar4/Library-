// The Flyleaf film. 25 s, 1080x1920, cut to 120 bpm. render(t) draws the exact frame at time t.
import {T, Stage, Book, Burst, pageArt, pageTitle, pagePlain, artImg, coverTex, loadFont, clamp, ease, out, back, rng} from '../js/stage.js';
import {BOOKS} from '../js/books.js';
export const DUR = 25;
const W = 1080, H = 1920, o = document.getElementById('o'), g = o.getContext('2d');
await Promise.all(['40px "Dela Gothic One"', '40px "Nanum Pen Script"', '40px Newsreader'].map(f => document.fonts.load(f)));
const B = id => BOOKS.find(b => b.id === id), cv = document.createElement('canvas'), st = new Stage(cv, {w: W, h: H, shadow: 2048, preserve: true}), font = await loadFont('../assets/fonts/dela.json');
const covers = await Promise.all(BOOKS.map(b => coverTex(b.id))); st.buildRoom([3, 13, 6, 10, 14, 20, 11, 4].map(i => covers[i]));
const chap = ['alice', 'peter-rabbit', 'moby-dick', 'oz', 'dracula', 'secret-garden'].map(B);
// hero book: red cover with the wordmark
const cc = document.createElement('canvas'); cc.width = 600; cc.height = 900; { const c = cc.getContext('2d'); c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, 600, 900); c.fillStyle = '#c4101c'; c.textAlign = 'center'; c.font = '112px "Dela Gothic One"'; c.fillText('Flyleaf', 300, 330); c.beginPath(); c.moveTo(130, 480); c.quadraticCurveTo(220, 420, 300, 490); c.quadraticCurveTo(380, 420, 470, 480); c.lineTo(470, 700); c.quadraticCurveTo(380, 640, 300, 710); c.quadraticCurveTo(220, 640, 130, 700); c.fill(); }
const ct = new T.CanvasTexture(cc); ct.colorSpace = T.SRGBColorSpace; const book = new Book(ct, '#c4101c'); st.scene.add(book.group);
book.spreads = [[pagePlain(), pagePlain('Flyleaf')], ...await Promise.all(chap.map(async (b, i) => [pageArt(await artImg(b.art)), pageTitle(b, i + 1)])), [pagePlain(), pagePlain()]]; book.page(0);
const bursts = chap.map(b => { const u = new Burst(font, b.t, b.bits, {width: 3.5, max: .95}); u.group.position.set(0, 2.45, 1.7); u.group.rotation.set(-.08, .16, .09); st.scene.add(u.group); return u; });
// the row we start behind
const row = new T.Group(); st.scene.add(row); { const R = rng(9); for (let i = -9; i < 10; i++) { if (!i) continue; const m = new T.Mesh(new T.BoxGeometry(.46, 4.6 + R() * .7, 2.4), new T.MeshBasicMaterial({color: ['#1d0406', '#2a0709', '#130305', '#360a0d'][(R() * 4) | 0]})); m.position.set(i * .5 + Math.sign(i) * .03, -.2 + R() * .2, 10); row.add(m); } for (const y of [-3, 3.2]) { const m = new T.Mesh(new T.BoxGeometry(14, .5, 2.6), new T.MeshBasicMaterial({color: '#0d0203'})); m.position.set(0, y, 10); row.add(m); } }
// ring of covers
const ring = new T.Group(); ring.visible = false; st.scene.add(ring); const curve = (r, a, h) => { const c = new T.CylinderGeometry(r, r, h, 12, 1, true, -a / 2, a), u = c.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); return c; }; const spin = [];
for (let k = 0; k < 7; k++) { const q = new T.Group(), n = 9, r = 3.6; q.position.y = 9 - k * 4.4; for (let i = 0; i < n; i++) { const m = new T.Mesh(curve(r, .56, r * .56 * 1.5), new T.MeshBasicMaterial({map: covers[(i * 5 + k * 7) % covers.length], side: T.DoubleSide})); m.rotation.y = i / n * Math.PI * 2; q.add(m); } ring.add(q); spin.push(q); }
const flash = await Promise.all(['hall_08', 'flower_06', 'japan_08', 'desert_02', 'hall_02', 'garden_09', 'moon_00', 'edit_07'].map(artImg));
const end = new Burst(font, 'Flyleaf', 'card', {width: 3.9, max: 1.5}); end.group.position.set(0, .8, 0); st.scene.add(end.group); const endBg = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({color: '#c4101c', roughness: .9})); endBg.position.z = -.9; endBg.receiveShadow = true; endBg.visible = false; st.scene.add(endBg);
const L = (a, b, t) => a + (b - a) * t, seg = (t, a, b) => clamp((t - a) / (b - a));
function draw3(t) {
  const ringOn = t >= 18 && t < 21, endOn = t >= 22.5; ring.visible = ringOn; st.room.visible = !ringOn && !endOn; book.group.visible = t < 18.05; row.visible = t < 3; endBg.visible = endOn; st.scene.background.set(ringOn ? '#0b0203' : '#8d040d');
  end.set(endOn ? t - 22.5 : 0, 0); const c = st.cam; if (t < 4 || t >= 16.3) bursts.forEach(u => u.set(0));
  if (ringOn) { const u = (t - 18) / 3, e = u * u * .6 + u * .4; c.position.set(0, L(9, -13, e), .01); c.up.set(Math.sin(u * 2.4), 0, Math.cos(u * 2.4)); st.look.set(0, -60, 0); spin.forEach((q, i) => q.rotation.y = (i % 2 ? 1 : -1) * (.4 + u * 2.6) + i); c.fov = 78; }
  else if (endOn) { const u = t - 22.5; c.up.set(0, 1, 0); c.fov = 34; c.position.set(Math.sin(u * .5) * .8 - .5, .5, 15 - out(u / 2.5) * 2); st.look.set(0, .1, 0); }
  else {
    c.up.set(0, 1, 0); c.fov = 34; const pull = ease(seg(t, .5, 1.5)), thru = ease(seg(t, 1, 2.5)), op = ease(seg(t, 2.5, 3.45)), shut = ease(seg(t, 16, 16.9)), lift = ease(seg(t, 16.8, 18)), k = op * (1 - shut);
    const beat = (t * 2) % 1, inC = t >= 4 && t < 16, ci = Math.floor((t - 4) / 2), cu = inC ? (t - 4) % 2 : 0, hit = inC && cu > .42 ? Math.exp(-(cu - .42) * 7) : 0;
    c.position.set(L(0, inC || t > 3 ? Math.sin(t * .8) * .5 : 0, thru), L(0, 1.9, thru) + hit * .1 * Math.sin(t * 90), L(14.6, 14.8 - (inC ? cu * .35 : 0), 1) - Math.sin(Math.PI * thru) * 5.4 - hit * .5); if (t > 2) row.position.z = 8 * seg(t, 1.8, 2.4);
    if (thru < 1) { c.position.z = L(14.6, 8, ease(seg(t, 1, 1.85))) + 6.8 * ease(seg(t, 1.85, 2.7)); if (t > 1.85) row.visible = false; }
    st.look.set(0, L(0, .55, thru), 0);
    // book pose
    const b = book.group; book.open(k); const bob = Math.sin(t * 2) * .05;
    b.position.set(L(0, L(0, 0, k), pull), L(-.2, L(.4, -1.35, k), pull) + bob * k + lift * .8, L(10, 1.8, pull)); if (t < 1.5 && pull < 1) b.position.z = L(10, 2, pull);
    b.rotation.set(L(0, -.98, k) - lift * .3, L(Math.PI / 2 * (1 - ease(seg(t, 1.1, 2.2))), .1, k) + (t > 1.5 && t < 2.6 ? Math.sin(Math.PI * seg(t, 1.5, 2.6)) * -.9 : 0) + lift * 6.283, L(0, -.14, k) + (1 - k) * .1 * seg(t, 1.4, 2.4)); b.scale.setScalar(L(1, 1.0, k) * (1 + lift * lift * 2.8));
    book.page(t < 4 ? 0 : t < 16 ? ci + ease(seg(cu, 0, .5)) : 6); if (t >= 4 && t < 16.3) bursts.forEach((u, i) => { const s = t - 4 - i * 2 - .4; u.set(s, seg(s, 1.42, 1.72)); });
  }
  c.updateProjectionMatrix(); st.render();
}
function frame(t) {
  g.globalAlpha = 1; if (t >= 21 && t < 22.5) { const u = (t - 21) / .1875, i = Math.floor(u), f = u - i, im = flash[i % 8], k = Math.max(W / im.width, H / im.height) * (1.22 - .16 * out(f)); g.save(); g.translate(W / 2, H / 2); g.rotate((i % 2 ? 1 : -1) * .05 * (1 - out(f))); g.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); g.restore();
    // a book-shaped window keeps the cut reading as one object
    const o2 = flash[(i + 3) % 8], w = 560, h = 840, x = W / 2 - w / 2, y = H / 2 - h / 2; g.save(); g.shadowColor = '#000a'; g.shadowBlur = 70; g.fillStyle = '#f7f3ea'; g.fillRect(x - 20, y - 20, w + 40, h + 40); g.restore(); const q = Math.max(w / o2.width, h / o2.height); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(o2, W / 2 - o2.width * q / 2, H / 2 - o2.height * q / 2, o2.width * q, o2.height * q); g.restore(); }
  else { draw3(t); g.drawImage(cv, 0, 0, W, H); }
}
const grain = document.createElement('canvas'); grain.width = grain.height = 256; { const c = grain.getContext('2d'), d = c.createImageData(256, 256), R = rng(1); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = R() * 255; d.data[i + 3] = 13; } c.putImageData(d, 0, 0); }
function over(t) {
  g.globalAlpha = 1; const fl = Math.max(0, ...[1.75, 18, 21, 22.5].map(x => t >= x ? Math.exp(-(t - x) * 11) : 0)); if (fl > .02) { g.globalAlpha = fl * .85; g.fillStyle = '#ffe9dc'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  if (t > 23.2) { g.globalAlpha = out((t - 23.2) / .5); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '118px "Nanum Pen Script"'; g.fillText('Pull one out.', W / 2, 1250 + 40 * (1 - out((t - 23.2) / .5))); g.globalAlpha = 1; }
  const R = rng(Math.round(t * 30) * 31 + 7); g.save(); g.translate(-R() * 256, -R() * 256); g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W + 256, H + 256); g.restore();
}
// subframes give real motion blur (180 degree shutter)
const acc = document.createElement('canvas'); acc.width = W; acc.height = H; const ag = acc.getContext('2d');
window.shoot = (t, sub = 1) => { for (let i = 0; i < sub; i++) { frame(Math.min(DUR - .001, t + i / sub / 60)); if (sub > 1) { ag.globalAlpha = 1 / (i + 1); ag.drawImage(o, 0, 0); } } if (sub > 1) { g.globalAlpha = 1; g.drawImage(acc, 0, 0); } over(t); return o.toDataURL('image/jpeg', .94); };
if (location.hash === '#play') { const t0 = performance.now(); const l = () => { shoot(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(l); }; l(); }
window.ready = true;

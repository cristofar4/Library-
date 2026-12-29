// Natural Earth outlines (public domain, via world-atlas) -> small projected shapes for the wall map. Run: node tools/world.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { presimplify, simplify, quantile } from 'topojson-simplify';
let T = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json')); T = presimplify(T); T = simplify(T, quantile(T, +(process.argv[2] || .72)));
const F = feature(T, T.objects.countries).features, R = Math.PI / 180;
const proj = ([l, f]) => { l *= R; f *= R; const a = f * f, b = a * a; return [l * (.8707 - .131979 * a + b * (-.013791 + b * (.003971 * a - .001529 * b))), f * (1.007226 + a * (.015085 + b * (-.044475 + .028874 * a - .005916 * b)))].map(v => Math.round(v * 2000)); };
const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const [a, b] = r[i], [c, d] = r[(i + 1) % r.length]; s += a * d - c * b; } return s / 2; };
const clean = r => r.filter((p, i) => { const q = r[(i + r.length - 1) % r.length]; return p[0] !== q[0] || p[1] !== q[1]; });
// countries that cross the date line come back in one piece
const whole = r => { let o = 0, p = r[0][0]; return r.map(([l, f]) => { if (l - p > 180) o -= 360; else if (l - p < -180) o += 360; p = l; return [l + o, f]; }); };
const out = []; let n = 0;
for (const f of F) {
  if (['010', '242'].includes(f.id)) continue; const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, P = [];
  for (const p of polys) { const rings = p.map(r => clean(whole(r).slice(0, -1).map(proj))).filter((r, i) => r.length > 2 && Math.abs(area(r)) > (i ? 120 : 260)); if (!rings.length || Math.abs(area(clean(whole(p[0]).slice(0, -1).map(proj)))) < 260) continue; P.push(rings); }
  if (!P.length) continue; P.sort((a, b) => Math.abs(area(b[0])) - Math.abs(area(a[0])));
  // deltas keep the file small
  out.push([f.id || '', f.properties.name, P.map(rs => rs.map(r => { n += r.length; let x = 0, y = 0; return r.flatMap(p => { const d = [p[0] - x, p[1] - y]; [x, y] = p; return d; }).join(' '); }))]);
}
writeFileSync('src/data/world.json', JSON.stringify(out)); console.log(out.length, 'countries', n, 'points', JSON.stringify(out).length >> 10, 'KB');

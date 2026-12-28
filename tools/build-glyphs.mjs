// TTF -> small typeface JSON (Latin only) for three.js extruded titles.
// usage: node tools/build-glyphs.mjs <path to opentype.module.js>
import fs from 'node:fs'; import path from 'node:path';
const ot = (await import(path.resolve(process.argv[2]))).default;
const b = fs.readFileSync('assets/fonts/DelaGothicOne.ttf');
const f = ot.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), s = 1000 / f.unitsPerEm, r = v => Math.round(v * s), glyphs = {};
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,-’!?&') {
  const g = f.charToGlyph(ch); let o = '';
  for (const c of g.path.commands) {
    if (c.type === 'M') o += `m ${r(c.x)} ${r(c.y)} `; if (c.type === 'L') o += `l ${r(c.x)} ${r(c.y)} `;
    if (c.type === 'Q') o += `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} `;
    if (c.type === 'C') o += `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} `;
  }
  glyphs[ch] = {ha: r(g.advanceWidth), o: o.trim()};
}
fs.writeFileSync('assets/fonts/dela.json', JSON.stringify({glyphs, resolution: 1000, ascender: r(f.ascender), descender: r(f.descender), boundingBox: {yMin: r(f.tables.head.yMin), yMax: r(f.tables.head.yMax)}, underlineThickness: 50, familyName: 'Dela'}));

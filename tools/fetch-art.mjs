// Downloads the chosen Pinterest images at 736px and records where each came from.
// usage: node tools/fetch-art.mjs <pins.json from the search step>
import fs from 'node:fs'; import {execFileSync} from 'node:child_process'; import {BOOKS} from '../js/books.js';
const pins = JSON.parse(fs.readFileSync(process.argv[2]));
const extra = ['hall_02','hall_09','hall_03','hall_08','shelf_09','shelf_08','reading_11','reading_07','flower_06','flower_02','flower_09','paper_13','paper_04','space_10','desert_02','moon_00','japan_08','garden_09','edit_07'];
const src = [];
for (const k of [...BOOKS.map(b => b.art), ...extra]) {
  const [q, i] = k.split('_'), u = pins[q][+i].src.replace('/236x/', '/736x/'), f = `assets/art/${k}.jpg`;
  src.push([k, u]); if (!fs.existsSync(f)) execFileSync('curl', ['-sf', '-m', '25', '-o', f, u]);
}
fs.writeFileSync('assets/art/sources.json', JSON.stringify(Object.fromEntries(src), null, 1));

// Checks that every line the library quotes is really in the book, word for word.   node tools/check-lines.mjs
import fs from 'fs';
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const root = new URL('..', import.meta.url),
  read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
const { LOUD } = await import(new URL('js/loud.js', root));
const { index, spot, fold } = await import(new URL('js/ask.js', root));
const src = read('js/inbox.js'),
  FIRST = Function(`return ${src.slice(src.indexOf('FIRST = ') + 8, src.indexOf('\n};', src.indexOf('FIRST = ')) + 2)}`)();
let bad = 0,
  n = 0;
for (const id of Object.keys(LOUD)) {
  const ps = JSON.parse(read(`books/${id}.json`)),
    all = ` ${fold(ps.join(' ').replace(/_/g, ''))} `,
    ix = index(ps),
    test = (k, t) => {
      n++;
      if (!all.includes(` ${fold(t)} `)) {
        bad++;
        console.log('NOT FOUND', id, k, t);
      }
    };
  test('loudest', LOUD[id].L);
  test('quietest', LOUD[id].Q);
  if (!FIRST[id]) {
    bad++;
    console.log('no first question', id);
  } else test('first answer', FIRST[id][1]);
  if (process.argv[2] === '-v' && FIRST[id]) {
    const p = spot(ix, FIRST[id][1]);
    console.log(id.padEnd(18), 'p', String(p).padEnd(5), ix.where(p).toFixed(3), FIRST[id][0], '->', FIRST[id][1].slice(0, 70));
  }
}
console.log(`${n} lines checked, ${bad} problems`);
process.exit(bad ? 1 : 0);

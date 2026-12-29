// The cup menu. rows = the giant word on a phone, bits = what floats around, fit = how the dog sits in the cup:
// k = picture height in cup pixels, u = what is over the middle of the cup, v = where the cream starts, top = where a dollop lands
export const cups = [
  { id: 'caramel', n: 'Caramel', dog: 'cCorgi', rows: ['CARA', 'MEL'], bg: '#ffa726', glow: '#ffd37a', word: '#fff4dc', ink: '#0b1b3a', deep: '#b4530a', say: 'Smooth, warm and low to the floor.', tags: ['Legs: fun size', 'Famous behind'], bits: ['cube', 'bean', 'cube'], sauce: 'caramel', fit: { k: 560, u: .485, v: .87, top: [.485, .25] } },
  { id: 'espresso', n: 'Espresso', dog: 'cChihua', rows: ['ESPR', 'ESSO'], bg: '#e63a22', glow: '#ff8a5c', word: '#ffe3d1', ink: '#ffffff', deep: '#a81f0c', say: 'Small. Strong. Up all night.', tags: ['One shot', 'Shakes by itself'], bits: ['bean'], fit: { k: 610, u: .585, v: .87, top: [.585, .285] } },
  { id: 'flat-white', n: 'Flat white', dog: 'samoyed', rows: ['FLAT', 'WHITE'], bg: '#4aa3ff', glow: '#b5dcff', word: '#ffffff', ink: '#0b1b3a', deep: '#0a4fc4', say: 'Not flat. Mostly foam.', tags: ['Foam: everywhere', 'Also on your trousers'], bits: ['foam', 'bean', 'foam'], fit: { k: 1360, u: .665, v: .395, top: [.67, .085] } },
  { id: 'cookies', n: 'Cookies', dog: 'cBorder', rows: ['COO', 'KIES'], bg: '#ff86b3', glow: '#ffd3e3', word: '#fff6fa', ink: '#0b1b3a', deep: '#c4246a', say: 'Comes in pieces. So does your sofa.', tags: ['Smarter than you', 'Herds the crumbs'], bits: ['cookie', 'choc', 'cookie'], side: 'cookie', fit: { k: 600, u: .55, v: .90, top: [.60, .235] } },
  { id: 'mocha', n: 'Mocha', dog: 'cDobe', rows: ['MO', 'CHA'], bg: '#55271b', glow: '#a55a3c', word: '#ffc38a', ink: '#ffffff', deep: '#55271b', say: 'Dark, rich, and a little judgy.', tags: ['Served with a look', 'Sit up straight'], bits: ['choc', 'bean', 'choc'], sauce: 'choc', fit: { k: 660, u: .50, v: .90, top: [.40, .35] } },
  { id: 'cappuccino', n: 'Cappuccino', dog: 'schnauzer', rows: ['CAPPU', 'CCINO'], bg: '#12795a', glow: '#54c79f', word: '#fbf0d6', ink: '#ffffff', deep: '#0d5a43', say: 'Comes with his own foam moustache.', tags: ['Grumpy on top', 'Sweet underneath'], bits: ['stick', 'bean', 'foam'], side: 'stick', fit: { k: 700, u: .45, v: .56, top: [.46, .06] } },
];

// Every coffee shop gets your name wrong. Ours is staffed by dogs.
const DOG = [[/^mar[ck]/, 'bark'], [/^mart/, 'bart'], [/^bar/, 'bark'], [/^ste(ph?|v)/, 'steak'], [/^how/, 'howl'], [/^gr/, 'grr'], [/^w[ao]/, 'woof'], [/^r[ou]/, 'ruff'], [/^fe/, 'fetch'], [/^tr[aei]/, 'treat'], [/^pau?/, 'paw'], [/^pe/, 'pet'], [/^ja/, 'jaw'], [/^s?am/, 'ham'], [/^bo/, 'bone'], [/^tay?/, 'tail'], [/^chi/, 'chee'], [/^er/, 'ear'], [/^fl/, 'floof'], [/^we/, 'wag'], [/^da/, 'dug']];
const END = [[/pher$/, 'fur'], [/[eo]r$/, 'ur'], [/a$/, 'uh'], [/[iy]$/, 'ee'], [/es$/, 'ez']];
const TYPO = [[/^chr/, 'kr'], [/^micha/, 'myka'], [/ph/, 'f'], [/^qu/, 'kw'], [/^jo$/, 'joe'], [/oh/, 'o'], [/ou/, 'u'], [/ah$/, 'a'], [/oe$/, 'owee'], [/eun$/, 'ayun'], [/ate$/, 'ayt'], [/ile$/, 'eel'], [/ing$/, 'in'], [/un/, 'oon'], [/ck/, 'k'], [/c(?=[aou])/, 'k'], [/ia/, 'eea'], [/ee|ea/, 'ii']];
const once = (w, list) => { for (const [a, b] of list) { const q = w.replace(a, b); if (q !== w) return q; } return w; };
/** wrong('Christopher') === 'KRISTOFUR' */
export function wrong(name) {
  const was = name.trim().split(/\s+/)[0].normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase().slice(0, 12); if (!was) return 'HOOMAN';
  let w = once(was, DOG); if (w === was) w = once(was, TYPO); w = once(w, END); if (w === was) w += w.at(-1); return w.slice(0, 11).toUpperCase();
}

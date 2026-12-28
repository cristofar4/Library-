// Ask a book something. The answer is always a line that is really in it.
import { bare } from './util.js';
const SAID = /[^.!?…]+(?:[.!?…]+[”"’')\]]*\s*|$)|[.!?…]+[”"’')\]]*\s*/g,
  HUSH = /\b(whisper|murmur|hush|softly|quietly|silen(t|ce)|breathed|under (his|her) breath|sigh)/i;
// a full stop after Mr or an initial is not the end of a sentence
const ABBR = /(?:^|[\s“‘"'(—])(?:Mr|Mrs|Ms|Dr|St|Messrs|Mme|Mlle|Prof|Capt|Col|Gen|Rev|Hon|Esq|Jr|Sr|vs|viz|No|Vol|[A-Z])\.\s*$/;
export function split(s) {
  const out = [];
  for (const q of s.match(SAID) || [s]) {
    if (out.length && ABBR.test(out.at(-1))) out[out.length - 1] += q;
    else out.push(q);
  }
  return out;
}
export const sentences = (s) => split(s.replace(/_/g, ''));
// curly, matching quotes: a line cut out of a conversation often keeps only one of the pair
export function tidy(s) {
  const t = s
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/(^|[\s(—])"/g, '$1“')
      .replace(/"/g, '”')
      .replace(/(^|[\s(—“])'(?=\w)/g, '$1‘')
      .replace(/'/g, '’'),
    i = bare(t);
  if (!/[“”]/.test(i)) return i;
  const a = i.search(/[“”]/),
    z = Math.max(i.lastIndexOf('“'), i.lastIndexOf('”'));
  return (i[a] === '”' ? '“' : '') + i + (i[z] === '“' ? '”' : '');
}
export const loud = (s) => {
  const caps = (s.match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !/^[IVXLC]+$/.test(w)).length,
    n = (s.match(/!/g) || []).length;
  return n > 1 || (caps && n) || caps > 2 ? 3 : n ? 2 : HUSH.test(s) ? 0 : 1;
};
const STOP = new Set(
  'a an the is are was were am be been being i you he she it we they me him her us them my your his its our their this that these those there here what who whom whose which when where why how do does did done have has had having can could will would shall should may might must of in on at to for from by with about into onto out up down over and or but if so than then as not no yes any some all both get got go going gone ever never just very too really please tell say said know think like want let see lately'.split(
    ' ',
  ),
);
const fold = (s) =>
    s
      .toLowerCase()
      .replace(/[‘’`]/g, "'")
      .replace(/[^a-z0-9' ]+/g, ' ')
      .replace(/(?<![a-z0-9])'|'(?![a-z0-9])/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  stem = (w) => {
    w = w.replace(/'(s|ll|re|ve|d|m|t)?$/, '');
    return w.length < 5 ? w.replace(/([^s])s$/, '$1') : w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s|ly|er)$/, '');
  };
export function index(ps) {
  const L = [],
    seen = new Map();
  let at = 0;
  ps.forEach((p, i) => {
    if (p[0] !== '#' && p !== '* * *')
      for (const s of sentences(p)) {
        const t = tidy(s);
        if (/[a-z]{2}/i.test(t)) {
          const f = fold(t),
            w = new Set(f.split(' ').map(stem));
          for (const x of w) seen.set(x, (seen.get(x) || 0) + 1);
          L.push({ t, f: ` ${f} `, w, p: i, v: loud(s), q: /[“"‘']/.test(s[0]) });
        }
      }
    at += p.length;
  });
  let c = 0;
  const ends = ps.map((p) => (c += p.length));
  return { L, ps, seen, total: at, where: (i) => (ends[i] - ps[i].length) / at };
}
// long sentences are cut at a comma, on both sides of the word, and say so with dots
function trim(t, words) {
  if (t.length <= 210) return t;
  const bits = t.split(/(?<=[;:,—])\s*/),
    hit = bits.findIndex((b) =>
      words.some((w) =>
        fold(b)
          .split(' ')
          .some((x) => stem(x) === w),
      ),
    );
  let a = Math.max(0, hit),
    z = a,
    n = bits[a].length;
  for (;;) {
    const up = z < bits.length - 1 && n + bits[z + 1].length < 180,
      dn = a > 0 && n + bits[a - 1].length < 180;
    if (!up && !dn) break;
    if (up) n += bits[++z].length;
    else n += bits[--a].length;
  }
  const s = bits
    .slice(a, z + 1)
    .join(' ')
    .replace(/— /g, '—')
    .replace(/[;:,—]$/, '');
  return (a ? '…' : '') + s + (z < bits.length - 1 ? '…' : '');
}
const pick = (list, used) => {
  const free = list.filter((l) => !used.has(l));
  return (free.length ? free : list)[Math.floor(Math.random() * Math.min(free.length || list.length, 5))];
};
export function ask(ix, q, used = new Set()) {
  const f = fold(q),
    words = f.split(' ').filter(Boolean),
    real = [...new Set(words.filter((w) => !STOP.has(w.replace(/'.*$/, ''))).map(stem))].filter((w) => ix.seen.has(w)),
    N = ix.L.length,
    idf = (w) => Math.log(1 + N / (ix.seen.get(w) || N));
  const len = (l) => (l.t.length < 14 ? -2.4 : l.t.length < 150 ? 0 : l.t.length < 240 ? -0.8 : -2) + (l.q ? 0.7 : 0),
    out = [];
  for (const l of ix.L) {
    let s = 0,
      n = 0;
    for (const w of real)
      if (l.w.has(w)) {
        s += idf(w);
        n++;
      }
    let run = 0;
    for (let i = 0; i < words.length; i++)
      for (let j = words.length; j > i + 1 + run; j--)
        if (l.f.includes(` ${words.slice(i, j).join(' ')} `)) {
          run = j - i;
          break;
        }
    if (run === words.length && run > 1) s += 9;
    else if (run > 1 && n) s += run * 0.8;
    if (s > 0) out.push([s + len(l) - (used.has(l) ? 7 : 0), l]);
  }
  if (!out.length) return null;
  out.sort((a, b) => b[0] - a[0]);
  const top = out[0][0],
    l = pick(
      out.filter((o) => o[0] > top - 1.2).map((o) => o[1]),
      used,
    );
  used.add(l);
  return { t: trim(l.t, real), p: l.p, v: l.v, words: real };
}
export const shout = (ix, used = new Set()) => {
  const c = ix.L.filter((l) => l.v === 3 && l.t.length < 110 && l.t.length > 5),
    d = c.length > 2 ? c : ix.L.filter((l) => l.v >= 2 && l.t.length < 110);
  const free = d.filter((l) => !used.has(l)),
    l = (free.length ? free : d)[Math.floor(Math.random() * (free.length || d.length))];
  used.add(l);
  return l;
};
export const hush = (ix, used = new Set()) => {
  const c = ix.L.filter((l) => l.v === 0 && l.t.length < 130 && l.t.length > 16),
    free = c.filter((l) => !used.has(l)),
    l = (free.length ? free : c)[Math.floor(Math.random() * (free.length || c.length))];
  used.add(l);
  return l;
};
export const last = (ix) => {
  const n = ix.L.length;
  for (let i = n - 1; i > n - 14; i--) if (ix.L[i].t.length > 18 && !/^(the end|finis)/i.test(ix.L[i].t)) return ix.L[i];
  return ix.L[n - 1];
};
export const spot = (ix, line) => {
  const f = ` ${fold(line)} `;
  return Math.max(
    0,
    ix.ps.findIndex((p) => ` ${fold(p.replace(/_/g, ''))} `.includes(f)),
  );
};
// a line that starts or stops halfway says so
export const dots = (t) => (/^[a-z]/.test(t) ? '…' : '') + t + (/[.!?…”’]$/.test(t) ? '' : '…');
export { fold, stem };

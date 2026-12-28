// What the library remembers about you. All of it stays in this browser.
import { BOOKS, minutes } from './books.js';
export const by = (id) => BOOKS.find((b) => b.id === id);
// dates are local calendar days, stored as y-m-d
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`,
  day = (s) => {
    const [y, m, d] = s.split('-');
    return new Date(y, m - 1, d);
  },
  plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n),
  today = () => plus(new Date(), 0),
  gap = (a, b) => Math.round((b - a) / 864e5);
export const nice = (d) => d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
export const mins = (n) =>
  n < 60
    ? `${n} ${n === 1 ? 'minute' : 'minutes'}`
    : n % 60
      ? `${Math.floor(n / 60)} hr ${n % 60} min`
      : `${n / 60} ${n === 60 ? 'hour' : 'hours'}`;
export const need = (b, pace) => Math.max(1, Math.ceil(minutes(b) / pace)),
  due = (l) => plus(day(l.start), need(by(l.id), l.pace) - 1);
const KEY = 'shhhout',
  first = { loans: [], places: {}, done: [], name: '', face: 0, pace: 30, sound: false, font: 20, look: 'day', loud: true };
export let S = { ...first };
try {
  const s = JSON.parse(localStorage[KEY]);
  if (Array.isArray(s?.loans)) S = { ...S, ...s, loans: s.loans.filter((l) => by(l.id) && l.start && l.pace > 0) };
} catch {}
// until you borrow something, three example loans show how it works
export const SAMPLE = [
  ['alice', -1, 30],
  ['peter-pan', 0, 30],
  ['velveteen-rabbit', 2, 15],
].map(([id, n, pace]) => ({ id, pace, start: ymd(plus(today(), n)) }));
export const example = () => !S.loans.length && !S.done.length,
  loans = () => (example() ? SAMPLE : S.loans),
  has = (id) => S.loans.find((l) => l.id === id);
const subs = new Set();
export const watch = (f) => {
  subs.add(f);
  f();
  return f;
};
export const save = (quiet) => {
  try {
    localStorage[KEY] = JSON.stringify(S);
  } catch {}
  if (!quiet) for (const f of subs) f();
};
export const borrow = (id, pace = S.pace) => {
  if (has(id)) return;
  S.loans.push({ id, pace, start: ymd(today()) });
  save();
};
export const giveBack = (id, finished) => {
  S.loans = S.loans.filter((l) => l.id !== id);
  if (finished && !S.done.includes(id)) S.done.push(id);
  save();
};

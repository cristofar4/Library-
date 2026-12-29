// A word that fills its line: every letter gets the same height and stretches until the row is full.
import { clamp, el } from './core.js';
/** row: a positioned box. w: how wide it is, rh: how tall the capitals are, edge: space left and right (all css px) */
export function fit(row, word, { w: W, rh, edge = 0, air = rh * .045, by = '' }) {
  const fs = rh / .716, probe = s => { row.innerHTML = ''; const e = [...word.replaceAll(' ', '\u00a0')].map(l => { const i = el('i', by, l); i.style.fontSize = fs + 'px'; i.style.fontStretch = s + '%'; row.append(i); return i; }); return [e, e.reduce((a, i) => a + i.offsetWidth, 0)]; };
  const need = W - edge * 2 - air * (word.length - 1), [, a] = probe(25), [, b] = probe(151); let s = clamp(25 + (need - a) / Math.max(1, b - a) * 126, 25, 151), [e, w] = probe(s); if (Math.abs(w - need) > 6 && s > 25 && s < 151) { s = clamp(s + (need - w) / Math.max(1, b - a) * 126, 25, 151); [e, w] = probe(s); }
  let X = edge; const k = clamp(need / w, .1, 1.7); return e.map(i => { const q = i.offsetWidth * k, at = X; i.style.transform = `translate(${X}px,0) scaleX(${k})`; X += q + air; return { e: i, x: at, w: q }; });
}

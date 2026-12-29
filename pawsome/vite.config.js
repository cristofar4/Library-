import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { credits } from './src/data/credits.js';
import { foods } from './src/data/foods.js';
import site from './site.config.js';
import { face } from './src/data/staff.js';
import { chips, skills, weak } from './src/data/jobs.js';
import { tales } from './src/data/tales.js';

// index.html stays short: <!--@name--> is replaced with src/html/name.html
// lists that live in src/data are printed into the page here, so they are there without any JavaScript
const text = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const lists = { site: k => text(k === 'share' ? `${(site.url || '.').replace(/\/$/, '')}/share.jpg` : site[k]), credits, chips: k => chips(k, k === 'skill' ? skills : weak), tales: k => tales.map((t, i) => (k === 'tabs' ? `<button type="button" role="tab" aria-selected="${!i}" tabindex="${i ? -1 : 0}" style="--c:${t.c}"><span class="im"><img src="./img/tale/${t.id}-s.webp" alt="" width="112" height="112" loading="lazy"></span><span><b>${t.n}</b><small>${t.y}</small></span><span class="go"><svg viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></span></button>` : `<article class="tale"${i ? ' data-later' : ''}><h3>${t.n}, ${t.y}</h3><p>${t.say.map(s => `<span>${s}</span>`).join(' ')}</p></article>`)).join(''), face: id => face(id), poke: id => face(id, 'button'), bars: n => Array.from({ length: +n }, (_, i) => `<i style="--h:${(22 + 70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .53 + +n))).toFixed(0)}%"></i>`).join(''), foods: v => foods.filter(f => v.includes(f.v)).map(f => `<li><button type="button" data-food="${f.k}">${f.n}</button></li>`).join('') };
const parts = { name: 'parts', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<!--@(\w+)-->/g, (_, n) => readFileSync(new URL(`./src/html/${n}.html`, import.meta.url), 'utf8')).replace(/<!--(\w+):(\w+)-->/g, (_, n, a) => lists[n](a)) }, handleHotUpdate({ file, server }) { if (file.endsWith('.html')) server.ws.send({ type: 'full-reload' }); } };

export default defineConfig({ base: './', plugins: [parts], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 }, server: { host: '127.0.0.1', port: 5180, strictPort: true } });

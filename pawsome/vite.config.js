import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { credits } from './src/data/credits.js';
import { foods } from './src/data/foods.js';
import site from './site.config.js';
import { face } from './src/data/staff.js';
import { chips, skills, weak } from './src/data/jobs.js';
import { cups } from './src/data/cups.js';

// index.html stays short: <!--@name--> is replaced with src/html/name.html
// lists that live in src/data are printed into the page here, so they are there without any JavaScript
const text = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const lists = { site: k => text(k === 'share' ? `${(site.url || '.').replace(/\/$/, '')}/share.jpg` : site[k]), credits, chips: k => chips(k, k === 'skill' ? skills : weak), cups: () => cups.map((c, i) => `<li><button type="button" aria-pressed="${!i}" aria-label="${c.n}" style="--c:${c.bg}"><img src="./img/cups/t-${c.id}.webp" alt="" width="120" height="150" loading="lazy"></button></li>`).join(''), face: id => face(id), poke: id => face(id, 'button'), bars: n => Array.from({ length: +n }, (_, i) => `<i style="--h:${(22 + 70 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .53 + +n))).toFixed(0)}%"></i>`).join(''), foods: v => foods.filter(f => v.includes(f.v)).map(f => `<li><button type="button" data-food="${f.k}">${f.n}</button></li>`).join('') };
const parts = { name: 'parts', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<!--@(\w+)-->/g, (_, n) => readFileSync(new URL(`./src/html/${n}.html`, import.meta.url), 'utf8')).replace(/<!--(\w+):(\w+)-->/g, (_, n, a) => lists[n](a)) }, handleHotUpdate({ file, server }) { if (file.endsWith('.html')) server.ws.send({ type: 'full-reload' }); } };

export default defineConfig({ base: './', plugins: [parts], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 }, server: { host: '127.0.0.1', port: 5180, strictPort: true } });

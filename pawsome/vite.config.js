import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { foods } from './src/data/foods.js';

// index.html stays short: <!--@name--> is replaced with src/html/name.html
// lists that live in src/data are printed into the page here, so they are there without any JavaScript
const lists = { foods: v => foods.filter(f => v.includes(f.v)).map(f => `<li><button type="button" data-food="${f.k}">${f.n}</button></li>`).join('') };
const parts = { name: 'parts', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<!--@(\w+)-->/g, (_, n) => readFileSync(new URL(`./src/html/${n}.html`, import.meta.url), 'utf8')).replace(/<!--(\w+):(\w+)-->/g, (_, n, a) => lists[n]([...a].map(Number))) }, handleHotUpdate({ file, server }) { if (file.endsWith('.html')) server.ws.send({ type: 'full-reload' }); } };

export default defineConfig({ base: './', plugins: [parts], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 }, server: { host: '127.0.0.1', port: 5180, strictPort: true } });

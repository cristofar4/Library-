import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// index.html stays short: <!--@name--> is replaced with src/html/name.html
const parts = { name: 'parts', transformIndexHtml: { order: 'pre', handler: h => h.replace(/<!--@(\w+)-->/g, (_, n) => readFileSync(new URL(`./src/html/${n}.html`, import.meta.url), 'utf8')) }, handleHotUpdate({ file, server }) { if (file.endsWith('.html')) server.ws.send({ type: 'full-reload' }); } };

export default defineConfig({ base: './', plugins: [parts], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 }, server: { host: '127.0.0.1', port: 5180, strictPort: true } });

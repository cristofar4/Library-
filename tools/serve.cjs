// Tiny static server: node tools/serve.cjs [port]
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  root = path.resolve(__dirname, '..');
const M = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  jpg: 'image/jpeg',
  png: 'image/png',
  mp4: 'video/mp4',
  woff2: 'font/woff2',
  webp: 'image/webp',
  webm: 'video/webm',
  wav: 'audio/wav',
  mjs: 'text/javascript',
  svg: 'image/svg+xml',
};
http
  .createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(root + path.sep)) return r.writeHead(403).end();
    fs.stat(f, (e, s) => {
      if (e || !s.isFile()) return r.writeHead(404).end('Not found');
      const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''),
        a = m ? +m[1] || 0 : 0,
        b = m && m[2] ? Math.min(+m[2], s.size - 1) : s.size - 1;
      r.writeHead(m ? 206 : 200, {
        'Content-Type': M[f.split('.').pop()] || 'application/octet-stream',
        'Content-Length': b - a + 1,
        'Accept-Ranges': 'bytes',
        ...(m && { 'Content-Range': `bytes ${a}-${b}/${s.size}` }),
      });
      fs.createReadStream(f, { start: a, end: b }).pipe(r);
    });
  })
  .listen(+process.argv[2] || 8080, '127.0.0.1');

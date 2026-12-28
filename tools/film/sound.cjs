// The soundtrack:  node sound.cjs out.wav sounds.json|- fromBeat toBeat [effects volume]
const { chromium } = require('playwright'),
  fs = require('fs'),
  SITE = process.env.SITE || 'http://localhost:8080';
(async () => {
  const [, , out, fx, a, b, v] = process.argv;
  const br = await chromium.launch();
  const p = await br.newPage();
  p.setDefaultTimeout(280000);
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => {
    if (m.type() == 'error') console.log(m.text().slice(0, 300));
  });
  await p.goto(SITE + '/tools/film/sound.html');
  await p.waitForFunction(() => document.title == 'ok');
  const list = fx === '-' ? [] : JSON.parse(fs.readFileSync(fx, 'utf8'));
  const r = await p.evaluate(([l, a, b, v]) => render(l, a, b, v), [list, +a, +b, v ? +v : 1]);
  fs.writeFileSync(out, Buffer.from(r.wav, 'base64'));
  console.log(out, r.n, 'sounds', r.ms + 'ms');
  await br.close();
})();

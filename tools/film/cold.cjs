// The cold open, eyes in the dark:  node cold.cjs outdir W H fromBeat toBeat fps
const { chromium } = require('playwright'),
  fs = require('fs'),
  SITE = process.env.SITE || 'http://localhost:8080';
(async () => {
  const [, , dir, W, H, a, b, fps] = process.argv;
  fs.mkdirSync(dir, { recursive: true });
  const br = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await br.newPage({ viewport: { width: 320, height: 200 } });
  p.setDefaultTimeout(120000);
  let bad = null;
  p.on('pageerror', (e) => (bad = e.message));
  p.on('console', (m) => {
    if (m.type() == 'error') console.log(m.text().slice(0, 400));
  });
  await p.goto(`${SITE}/tools/film/cold.html?w=${W}&h=${H}`);
  await p.waitForFunction(() => document.title == 'ok');
  const t0 = Date.now(),
    n = Math.round((b - a) * 0.5 * fps);
  for (let i = 0; i < n; i++) {
    const s = await p.evaluate((q) => shoot(q), +a + (i / fps) * 2);
    if (bad) throw new Error(bad);
    fs.writeFileSync(`${dir}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(s, 'base64'));
  }
  console.log(dir, n, 'frames', ((Date.now() - t0) / 1000 / n).toFixed(2), 's each');
  await br.close();
})().catch((e) => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});

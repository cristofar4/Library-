// The story, frame by frame:  node story.cjs outdir W H from to step [fps]   (frames i with i%step==from%step; skips the ones already there)
const { chromium } = require('playwright'),
  fs = require('fs'),
  SITE = process.env.SITE || 'http://localhost:8080';
(async () => {
  const [, , dir, W, H, a, b, st, fps = 60] = process.argv;
  fs.mkdirSync(dir, { recursive: true });
  const br = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await br.newPage({ viewport: { width: 320, height: 200 } });
  p.setDefaultTimeout(120000);
  let bad = null;
  p.on('pageerror', (e) => (bad = e.message));
  await p.goto(`${SITE}/tools/film/story.html?w=${W}&h=${H}&fps=${fps}`);
  await p.waitForFunction(() => document.title == 'ok');
  const t0 = Date.now();
  let n = 0;
  for (let i = +a; i < +b; i += +st) {
    const f = `${dir}/${String(i).padStart(5, '0')}.jpg`;
    if (fs.existsSync(f)) continue;
    const s = await p.evaluate((i) => shoot(i), i);
    if (bad) throw new Error(bad);
    fs.writeFileSync(f + '.tmp', Buffer.from(s, 'base64'));
    fs.renameSync(f + '.tmp', f);
    n++;
  }
  console.log(dir, a, b, 'done', n, 'frames', ((Date.now() - t0) / 1000 / Math.max(1, n)).toFixed(2), 's each');
  await br.close();
})().catch((e) => {
  console.log('FAILED', e.message);
  process.exit(1);
});

// The page itself, frame by frame:  node page.cjs outdir W H scale shots.js fromBeat toBeat fps [part/of] [1 for the phone version]
const { chromium } = require('playwright'),
  fs = require('fs'),
  SITE = process.env.SITE || 'http://localhost:8080';
(async () => {
  const [, , dir, W, H, sc, shots, a, b, fps, part = '0/1', tall = '0'] = process.argv,
    [pk, pn] = part.split('/').map(Number);
  fs.mkdirSync(dir, { recursive: true });
  const br = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const c = await br.newContext({
    viewport: { width: +W, height: +H },
    deviceScaleFactor: +sc,
    hasTouch: tall === '1',
    isMobile: tall === '1',
  });
  const p = await c.newPage();
  p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => {
    if (m.type() == 'error' && !/404/.test(m.text())) console.log(m.text().slice(0, 300));
  });
  await p.route('**/js/app.js', async (r) => {
    const f = await r.fetch();
    let t = await f.text();
    let hit = 0;
    for (const [re, to] of [
      [/const lite = [^;]+;/, 'const lite = false;'],
      [/Math\.min\(devicePixelRatio \|\| 1, lite \? 1\.75 : 2\)/, '(devicePixelRatio || 1)'],
      [/story\.k = dpr > 1\.4 \? 0?\.8 : 1/, 'story.k = 1'],
      [/if \(a > 0?\.025 && story\.k > 0?\.42\)/, 'if (false)'],
    ])
      t = t.replace(re, () => {
        hit++;
        return to;
      });
    if (hit !== 4) throw new Error('js/app.js has changed: only ' + hit + ' of 4 patches fit');
    await r.fulfill({ response: f, body: t });
  });
  await p.addInitScript(fs.readFileSync(__dirname + '/vt.js', 'utf8'));
  const story = +a < 117;
  if (!story)
    await p.addInitScript(() => {
      window.NOSTORY = 1;
    });
  const st = {
    loans: [
      { id: 'peter-pan', pace: 60, start: '2027-01-05' },
      { id: 'oz', pace: 15, start: '2027-01-03' },
    ],
    places: {},
    done: ['book-of-tea', 'peter-rabbit', 'moby-dick', 'metamorphosis', 'peter-pan', 'treasure-island'],
    name: 'Tobi',
    face: 2,
    pace: 30,
    vol: 80,
  };
  await p.addInitScript((s) => {
    if (!localStorage.shhhout) localStorage.shhhout = s;
  }, JSON.stringify(st));
  await p.goto(SITE + '/index.html', { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  if (story) {
    await p.waitForFunction(() => window.story && window.story.ready && window.story.ready.size >= 7, null, { timeout: 400000 });
  }
  const clip = tall === '1' ? 'whale-tall.webm' : 'whale.webm';
  if (fs.existsSync(__dirname + '/' + clip))
    await p.evaluate((clip) => {
      const v = document.querySelector('#film video');
      v.preload = 'auto';
      v.src = '/tools/film/' + clip;
      v.load();
      return new Promise((r) => {
        v.oncanplaythrough = r;
        setTimeout(r, 4000);
      });
    }, clip);
  // wake the pictures further down, then go back
  await p.evaluate(async () => {
    const e = document.querySelector('.day,.cell,[data-day]');
    for (const i of document.querySelectorAll('img[loading=lazy]')) i.loading = 'eager';
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  if (+b > 132 && +a < 142) {
    const near = async (sel, dy, ms) => {
      await p.evaluate(
        ([s, d]) => {
          const e = document.querySelector(s);
          scrollTo(0, e.offsetTop + d);
        },
        [sel, dy],
      );
      await p.waitForTimeout(ms);
    };
    await near('#dates', Math.round(+H * 0.52), 2600);
    await near('#card', Math.round(+H * 0.46), 4200);
  }
  await p.evaluate((y) => scrollTo(0, y), 0);
  await p.evaluate(fs.readFileSync(__dirname + '/dir.js', 'utf8'));
  await p.evaluate(fs.readFileSync(__dirname + '/end.js', 'utf8'));
  await p.evaluate(fs.readFileSync(shots, 'utf8'));
  await p.evaluate(
    async ({ story, a }) => {
      window.__T = a / 2;
      if (story) {
        const S = window.story,
          f = S.frame.bind(S);
        const { timing } = await import('/js/score.js');
        const tm = timing(window.storyAt);
        S.pointer = () => {};
        S.ctx.still = true;
        S.frame = (g, t) => {
          const b = window.__T * 2;
          return f(b < 10 || (b > 90 && b < 115) ? tm.g(b) : b < 118 ? Math.max(g, tm.g(Math.min(b, 116))) : g, window.__T);
        };
        const s = document.querySelector('#story');
        let hop = 1;
        while (hop < 20 && Math.abs(hop * devicePixelRatio - Math.round(hop * devicePixelRatio)) > 0.01) hop++;
        window.__sy = (b) => Math.round((s.offsetTop + tm.g(b) * (s.offsetHeight - innerHeight)) / hop) * hop;
      }
    },
    { story, a: +a },
  );
  await p.evaluate(async () => {
    const m = await import('/js/sound.js');
    window.__fx = [];
    m.snd.on = true;
    document.querySelector('#snd').setAttribute('aria-pressed', 'true');
    for (const k in m.FX)
      m.snd[k] = (...a) => {
        window.__fx.push([+(window.__T * 2).toFixed(3), k, ...a.map((x) => (typeof x == 'number' ? +x.toFixed(3) : x))]);
      };
    const ph = document.querySelector('#inbox .phone'),
      r = ph.getBoundingClientRect();
    window.dir.ib = Math.max(
      1,
      ph.offsetTop +
        (ph.offsetParent === document.querySelector('#inbox') ? 0 : ph.offsetParent.offsetTop) +
        ph.offsetHeight -
        innerHeight +
        14,
    );
  });
  let last = { x: -1, y: -1 },
    n = 0;
  const F0 = Math.round(+a * 0.5 * fps),
    F1 = Math.round(+b * 0.5 * fps);
  await p.evaluate(() => __freeze());
  const t0 = Date.now();
  for (let i = F0; i < F1; i++) {
    const T = i / fps,
      bt = T * 2;
    const r = await p.evaluate(
      ({ b, T, story, first }) => {
        window.__T = T;
        if (story && (b < 10 || (b > 100 && b < 115) || first) && window.__sy) scrollTo(0, window.__sy(b));
        return dir.step(b);
      },
      { b: bt, T, story, first: i === F0 },
    );
    if (r.x !== last.x || r.y !== last.y) {
      await p.mouse.move(r.x, r.y);
      last = r;
    }
    for (const q of r.acts) {
      if (q[0] == 'down') await p.mouse.down();
      else if (q[0] == 'up') await p.mouse.up();
      else if (q[0] == 'type') {
        await p.keyboard.type(q[1]);
        await p.evaluate((b) => window.__fx.push([b, 'key']), +bt.toFixed(3));
      } else await p.keyboard.press(q[1]);
    }
    await p.evaluate((ms) => __go(ms), 1000 / fps);
    if ((i - F0) % pn === pk) {
      await p.screenshot({ path: `${dir}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
      n++;
    }
  }
  if (pk === 0) fs.writeFileSync(`${dir}/fx-${a}.json`, JSON.stringify(await p.evaluate(() => window.__fx)));
  console.log(part, 'shots', n, ((Date.now() - t0) / 1000 / Math.max(1, F1 - F0)).toFixed(2), 's a frame');
  await br.close();
})().catch((e) => {
  console.log('FAILED', e.message.slice(0, 600));
  process.exit(1);
});

// The still opening pictures, for the moment before the 3D is ready and for anyone who asks for less motion:  node still.cjs
// Each one is the story's first frame with more wall and floor round it, at 100 pixels to a shelf unit, so that css/site.css can
// line it up with the 3D in any window. Run it again if you change the opening scene, or where its camera stands.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  SITE = process.env.SITE || 'http://localhost:8080';
// name, picture size, where the middle of the lens is in it, the window it stands for, and the space between the header and the headline
const SHOTS = [
  { name: 'hero', w: 2300, h: 1400, x: 1150, y: 700, fw: 1540, fh: 860, up: 300, down: 260 },
  { name: 'hero-tall', w: 1400, h: 2100, x: 700, y: 900, fw: 770, fh: 1460, up: 590, down: 140 },
];
(async () => {
  const br = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await br.newPage({ viewport: { width: 320, height: 200 } });
  p.setDefaultTimeout(120000);
  p.on('pageerror', (e) => console.log('ERR', e.message));
  // the dark corners belong to the window, not the picture, so the stylesheet adds those
  await p.route('**/js/story/post.js*', async (r) => {
    const f = await r.fetch(),
      t = await f.text(),
      body = t.replace('mix(.62,1.,vg)', '1.');
    if (body === t) throw new Error('js/story/post.js has changed: the dark corners are not where they were');
    await r.fulfill({ response: f, body });
  });
  for (const s of SHOTS) {
    await p.goto(`${SITE}/tools/film/story.html?w=${s.w}&h=${s.h}`);
    await p.waitForFunction(() => document.title == 'ok');
    const data = await p.evaluate(async (s) => {
      const { story } = window,
        L = story.lib;
      L.size(s.fw / s.fh);
      story.ctx.still = false; // this is what visitors see, not the film: a spare quote speaks for each one that is hidden
      L.lens = () => L.cam.setViewOffset(s.fw, s.fh, s.fw / 2 - s.x, s.fh / 2 - s.y, s.w, s.h);
      story.between(((s.y - s.up) / s.h) * story.h, ((s.y + s.down) / s.h) * story.h);
      story.frame(0, 0);
      const b = await new Promise((r) => document.querySelector('canvas').toBlob(r, 'image/webp', 0.82));
      return [...new Uint8Array(await b.arrayBuffer())];
    }, s);
    const f = path.join(__dirname, '../../assets/stills', s.name + '.webp');
    fs.writeFileSync(f, Buffer.from(data));
    console.log(s.name, s.w + 'x' + s.h, Math.round(data.length / 1024) + ' KB');
  }
  await br.close();
})().catch((e) => {
  console.log('FAILED', e.message);
  process.exit(1);
});

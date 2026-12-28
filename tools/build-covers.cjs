// Typesets every cover over its artwork and saves 600x900 JPEGs.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const {BOOKS} = await import(path.resolve('js/books.js'));
  const uri = (f, m) => `data:${m};base64,${fs.readFileSync(f).toString('base64')}`;
  const font = uri('assets/fonts/DelaGothicOne.ttf', 'font/ttf');
  const css = `@font-face{font-family:D;src:url(${font})}*{box-sizing:border-box;margin:0}body{width:600px;height:900px;overflow:hidden;font-family:D;position:relative;background:var(--c);color:var(--i)}
  .im{position:absolute;inset:0;background:var(--u) center/cover}h1{font-weight:400;line-height:.98;letter-spacing:-.02em;white-space:nowrap}p{font-size:23px;letter-spacing:.01em}
  .tx{position:absolute;left:38px;right:38px}.full .sh{position:absolute;inset:0;background:linear-gradient(transparent 45%,color-mix(in srgb,var(--c) 92%,transparent) 92%)}.full .tx{bottom:40px}.full p{margin-top:16px}
  .band .im{top:auto;height:var(--h)}.band .tx{top:36px}.band p{margin-top:12px}
  .arch .im{inset:44px 62px 270px;border-radius:300px 300px 0 0}.arch .tx{bottom:40px;text-align:center}.arch h1{display:inline-block;text-align:center}.arch p{margin-top:14px}
  .side .sh{position:absolute;inset:0;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 85%,transparent),transparent 62%)}.side .tx{transform-origin:0 0;transform:rotate(-90deg);left:34px;top:864px;width:828px;right:auto}.side p{margin-top:12px}
  .hinge{position:absolute;inset:0;background:linear-gradient(90deg,#0003,#fff3 2%,#0000 3.4%,#0004 4.6%,#0000 6.5%,#0000 96%,#0002)}`;
  const split = b => { const w = b.t.split(' '), max = b.lay === 'side' ? 14 : 11, L = ['']; for (const x of w) { const l = L[L.length - 1]; if (l && (l + ' ' + x).length > max) L.push(x); else L[L.length - 1] = (l + ' ' + x).trim(); } return L; };
  const br = await chromium.launch(); const todo = [...BOOKS];
  const work = async () => { const p = await br.newPage({viewport: {width: 600, height: 900}}); while (todo.length) { const b = todo.shift();
    await p.setContent(`<style>${css}</style><body class="${b.lay}" style="--c:${b.c};--i:${b.ink};--u:url(${uri(`assets/art/${b.art}.jpg`, 'image/jpeg')})"><div class=im></div><div class=sh></div><div class=tx><h1>${split(b).map(l => `<span>${l}</span>`).join('<br>')}</h1><p>${b.a}</p></div><div class=hinge></div>`);
    await p.evaluate(async lay => { await document.fonts.ready; await document.fonts.load('20px D'); const h = document.querySelector('h1'), [W, H] = {side: [828, 200], arch: [524, 150], band: [524, 300], full: [524, 330]}[lay]; let s = 190; const wd = () => Math.max(...[...h.children].map(e => e.offsetWidth)); do { s -= 2; h.style.fontSize = s + 'px'; } while (wd() > W || h.offsetHeight > H); document.body.style.setProperty('--h', 900 - document.querySelector('.tx').offsetHeight - 72 + 'px'); }, b.lay);
    await p.waitForTimeout(120); await p.screenshot({path: `assets/covers/${b.id}.jpg`, type: 'jpeg', quality: 84}); } };
  await Promise.all([work(), work(), work(), work()]);
  const p = await br.newPage({viewport: {width: 1640, height: 200}}); await p.setContent('<body style="margin:0;background:#888">' + BOOKS.map(b => `<img width=200 height=300 style="margin:2px" src="${uri(`assets/covers/${b.id}.jpg`, 'image/jpeg')}">`).join('')); await p.screenshot({path: process.argv[2], type: 'jpeg', quality: 80, fullPage: true});
  await br.close();
})();

// camera pushes, and the last shot: he wakes, cheers, remembers where he is, and shushes everyone
(() => {
  const { $, $$ } = dir,
    cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    lerp = (a, b, t) => a + (b - a) * t,
    io = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const zs = [];
  let last = null;
  // push in on part of a section between beats a..b, let go between c..d
  dir.zoom = (a, b, c, d, sec, about, s, at = [0.5, 0.5]) => zs.push({ a, b, c, d, sec, about, s, at });
  const camera = (b) => {
    for (const z of zs) {
      if (b < z.a || (b > z.d && z.off)) continue;
      const e = $(z.sec),
        k = b < z.b ? io(cl((b - z.a) / (z.b - z.a))) : 1 - io(cl((b - z.c) / (z.d - z.c)));
      if (!z.o) {
        const r = $(z.about).getBoundingClientRect(),
          q = e.getBoundingClientRect();
        z.o = [r.left + r.width * z.at[0] - q.left, r.top + r.height * z.at[1] - q.top];
      }
      const q = 1 + (z.s - 1) * k;
      e.style.transformOrigin = z.o[0] + 'px ' + z.o[1] + 'px';
      e.style.transform = k > 0.0005 ? 'scale(' + q + ')' : '';
      e.style.zIndex = k > 0.0005 ? 5 : '';
      e.style.position = 'relative';
      if (b > z.d) z.off = true;
    }
  };
  dir.end = (W, H) => {
    let on = false,
      gone = false,
      o = null;
    const size = dir.tall ? 190 : 250,
      me = document.createElement('i'),
      mark = $('.bigmark'),
      foot = $('#prints'),
      parts = dir.tall ? [...foot.children] : [foot],
      zz = $('.bigmark .zz');
    me.style.cssText =
      'position:absolute;pointer-events:none;display:block;width:' +
      size +
      'px;height:' +
      size +
      'px;background:url(/tools/film/finale.webp) 0 0/' +
      size * 8 +
      'px ' +
      size * 3 +
      'px no-repeat;z-index:4';
    zz.style.display = 'none';
    mark.append(me);
    if (getComputedStyle(mark).position === 'static') mark.style.position = 'relative';
    const show = (row, f) => {
      me.style.backgroundPosition = -(((Math.floor(f) % 8) + 8) % 8) * size + 'px ' + -row * size + 'px';
    };
    const base = 'position:fixed;inset:auto;margin:0;border:0;padding:0;pointer-events:none;';
    const iris = document.createElement('div');
    iris.popover = 'manual';
    iris.style.cssText = base + 'background:none;border-radius:50%;box-shadow:0 0 0 300vmax #0a1512;overflow:visible';
    const card = document.createElement('div');
    card.popover = 'manual';
    card.style.cssText =
      base +
      'inset:0;width:100vw;height:100vh;max-width:none;max-height:none;background:#0a1512;color:#fbf6ea;display:none;place-content:center;justify-items:center;text-align:center;overflow:hidden;font-family:Archivo';
    const word = document.createElement('div');
    word.style.cssText = 'line-height:.9;letter-spacing:-.02em;white-space:nowrap;font-size:' + (dir.tall ? 92 : 210) + 'px';
    for (const c of 'Shhhout') {
      const i = document.createElement('i');
      i.style.fontStyle = 'normal';
      i.textContent = c;
      word.append(i);
    }
    const line = document.createElement('p');
    line.textContent = '32 whole classics, free to read.';
    line.style.cssText =
      'margin:' + (dir.tall ? 20 : 34) + 'px 0 0;opacity:0;font-weight:450;font-size:' + (dir.tall ? 21 : 32) + 'px';
    card.append(word, line);
    document.body.append(iris, card);
    const vol = [4, 18, 32, 48, 68, 84, 100];
    dir.each = (b) => {
      camera(b);
      if (b < 142) return;
      dir.fade = 1 - cl((b - 148.4) / 0.6);
      if (dir.tall) for (const q of $$('.btn', foot)) q.style.opacity = 1 - cl((b - 145.7) / 0.5);
      // he sits on the second letter. asleep, then not
      if (on) {
        me.style.left = o.l;
        me.style.top = o.t;
      }
      const L = $$('i', mark).filter((i) => i !== me && i.textContent.length === 1),
        h = L[1].getBoundingClientRect(),
        m = mark.getBoundingClientRect(),
        z = o ? o.s : 1,
        x = (h.left + h.width / 2 - m.left) / z - size * 0.5,
        seat = b < 147.9 ? 0.175 : b < 149.7 ? 0.075 : 0.095,
        row = b < 147.9 ? 0 : b < 149.7 ? 1 : 2;
      const fs = parseFloat(getComputedStyle(mark).fontSize),
        topY = (h.top + h.height / 2 - m.top) / z - fs * (dir.capk ?? 0.372);
      if (!on) {
        me.style.left = x + 'px';
        me.style.top = topY - size * (1 - seat) + 'px';
      }
      show(row, row === 0 ? (b - 142) * 2.4 : row === 1 ? (b - 147.9) * 6 : cl((b - 149.7) * 5, 0, 7));
      if (b >= 149.3 && b < 153) {
        if (!on) {
          on = true;
          const keep = document.createElement('div');
          keep.style.cssText =
            'position:absolute;left:0;width:1px;height:1px;top:' + (document.documentElement.scrollHeight - 1) + 'px';
          document.body.append(keep);
          iris.showPopover();
          const r = me.getBoundingClientRect(),
            _ = 0;
          o = { x: r.left + r.width / 2, y: r.top + r.height * 0.42, s: 1, w: r.width, l: me.style.left, t: me.style.top };
          parts.forEach((e) => {
            const f = e.getBoundingClientRect();
            e.style.transformOrigin = o.x - f.left + 'px ' + (o.y - f.top) + 'px';
          });
        }
        const k = cl((b - 149.3) / 1.5),
          e = io(k),
          k2 = cl((b - 152) / 0.45),
          S = lerp(1, dir.tall ? 1.55 : 1.9, e),
          cx = lerp(o.x, W / 2, e),
          cy = lerp(o.y, H / 2, e),
          big = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)),
          small = o.w * S * 0.47;
        o.s = S;
        parts.forEach((e) => {
          e.style.transform = 'translate(' + (cx - o.x) + 'px,' + (cy - o.y) + 'px) scale(' + S + ')';
        });
        const q = b < 152 ? lerp(big, small, 1 - (1 - k) ** 2.4) : lerp(small, 0, k2 * k2);
        iris.style.left = cx - q + 'px';
        iris.style.top = cy - q + 'px';
        iris.style.width = iris.style.height = q * 2 + 'px';
      }
      if (b >= 152.45) {
        if (!gone) {
          gone = true;
          card.style.display = 'grid';
          card.showPopover();
        }
        [...word.children].forEach((e, i) => {
          const k = cl((b - 152.8 - i * 0.06) / 1.1),
            q = k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2,
            v = cl(vol[i] * q, 0, 112) / 100;
          e.style.fontWeight = Math.round(150 + 750 * Math.min(1, v ** 0.8));
          e.style.fontStretch = Math.round(66 + 59 * Math.min(1, v)) + '%';
          e.style.opacity = k > 0 ? 1 : 0;
        });
        line.style.opacity = cl((b - 154) / 0.8);
      }
    };
  };
})();

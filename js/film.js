// The cinema in the basement. Whatever is on the screen lights the audience.
import { $, $$, el, cl, lerp, calm, hash, seen, once, Spring } from './util.js';
import { cut, pic, shade } from './cut.js';
import { keep } from './keep.js';
import { snd } from './sound.js';
// who came: cut-out, height in seats, how much of it shows over the seat, which way it faces
const BACK = [
  ['parrot8', 1.9, 0.5],
  ['moon8', 1.15, 0.78],
  ['queen7', 2.2, 0.42],
  ['horse14', 1.9, 0.5, 1],
  ['rabbit2', 2.3, 0.47],
  ['beetle2', 2, 0.5],
  0,
  ['octopus17', 1.75, 0.72],
  ['bike9', 2.9, 0.36],
  ['cow18', 2.2, 0.44, 1],
  ['balloon7', 1.7, 0.74],
  0,
  ['tiger0', 2.1, 0.42, 1],
  ['whale1', 2.1, 0.55],
  ['hare12', 2, 0.5],
  ['elephant2', 1.9, 0.62],
  ['shout9', 1.9, 0.5],
];
const FRONT = [
  ['elephant2', 1.9, 0.6],
  ['crew', 1.9, 0.52],
  ['lion5', 1.42, 0.8],
  0,
  ['rabbit0', 2, 0.5],
  ['beetle2', 1.95, 0.52],
  ['crew', 1.75, 0.5],
  ['queen15', 2.1, 0.42],
  ['whale1', 2.1, 0.5, 1],
  ['cow5', 1.8, 0.52],
  ['octopus1', 1.7, 0.74],
];
const mmss = (t) => `${(t / 60) | 0}:${String(Math.floor(t % 60)).padStart(2, 0)}`;
export function film({ live }) {
  const sec = $('#film'),
    tall = matchMedia('(max-aspect-ratio: 9/10)').matches,
    src = `assets/film/shhhout${tall ? '-tall' : ''}`,
    post = `assets/film/poster${tall ? '-tall' : ''}.webp`;
  sec.innerHTML = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><clipPath id="bend" clipPathUnits="objectBoundingBox"><path d="${tall ? 'M0 0Q.5 .018 1 0V1Q.5 .982 0 1Z' : 'M0 0Q.5 .05 1 0V1Q.5 .95 0 1Z'}"/></clipPath></svg>
  <div class="wrap"><div class="marq"><i class="ch"></i><i class="ch"></i><b class="bulbs"></b><b class="bulbs"></b><h2 id="h5" data-swell="100,112">Now showing.</h2><div class="bill"><p>Shhhout, the film. Tobi’s whole night, cut to music.</p><div><button class="btn r" id="live2">Play it live instead</button><button class="btn" data-save="shhhout">Save it wide</button><button class="btn" data-save="shhhout-tall">Save it tall</button></div><p class="ok" role="status"></p></div></div></div>
  <div class="house${tall ? ' tall' : ''}"><canvas class="glow" width="96" height="54" aria-hidden="true"></canvas><div class="scr"><video playsinline preload="none" poster="${post}" src="${src}.mp4" aria-label="The Shhhout film. A tiny librarian called Tobi opens a noisy red book, falls through Wonderland, a sea with a whale, a jungle and a cyclone, shouts on the moon, and comes home to a library with a new sign: Loud please."></video><button class="big" aria-label="Play the film"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 22 80 50 34 78z"/></svg></button><div class="ctl"><button class="pp" aria-label="Play"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M7 4.5 19.5 12 7 19.500z"/><path class="b" d="M6.500 5h4v14h-4zM13.500 5h4v14h-4z"/></svg></button><input type="range" id="reel" min="0" max="1000" value="0" aria-label="Where in the film"><time>0:00</time><button class="mu" aria-label="Mute" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z"/><path class="wv" d="M16 8.500a5 5 0 0 1 0 7M18.600 5.600a9 9 0 0 1 0 12.800"/></svg></button><button class="fs" aria-label="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="wv" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div></div><div class="cur l" aria-hidden="true"></div><div class="cur r" aria-hidden="true"></div><div class="pelmet" aria-hidden="true"></div><canvas class="pit" aria-hidden="true"></canvas></div>`;
  const house = $('.house', sec),
    scr = $('.scr', sec),
    v = $('video', sec),
    big = $('.big', sec),
    reel = $('#reel'),
    time = $('time', sec),
    glow = $('.glow', sec).getContext('2d'),
    pit = $('.pit', sec),
    X = pit.getContext('2d'),
    ok = $('.ok', sec);
  // ---- playing it
  let idle,
    whole = false;
  const awake = () => {
      scr.classList.add('ui');
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (!v.paused && !scr.contains(document.activeElement?.closest?.('.ctl'))) scr.classList.remove('ui');
      }, 2200);
    },
    wait = (on) => scr.classList.toggle('loading', on),
    play = async () => {
      snd.hush();
      ok.textContent = '';
      try {
        await v.play();
      } catch (e) {
        if (e.name === 'AbortError') return;
        if (e.name === 'NotAllowedError') ok.textContent = 'It’s ready. Press play once more.';
        else if (whole) ok.textContent = 'The film won’t play in this browser. You can still save it.';
        else fetchAll();
      }
    },
    // Safari only plays a film that arrives in pieces. If the host can't do that, fetch all of it and play the copy
    fetchAll = async () => {
      whole = true;
      wait(true);
      ok.textContent = 'Fetching the film…';
      try {
        const r = await fetch(`${src}.mp4`);
        if (!r.ok) throw 0;
        v.src = URL.createObjectURL(new Blob([await r.blob()], { type: 'video/mp4' }));
        play();
      } catch {
        whole = false;
        ok.textContent = 'That didn’t download. Check your connection and try again.';
      }
      wait(false);
    },
    flip = () => (v.paused ? play() : v.pause());
  v.addEventListener('waiting', () => wait(true));
  for (const e of ['playing', 'canplay', 'pause', 'ended', 'error']) v.addEventListener(e, () => wait(false));
  big.onclick = play;
  $('.pp', sec).onclick = flip;
  v.onclick = () => {
    if (matchMedia('(hover: none)').matches && !v.paused && !scr.classList.contains('ui')) awake();
    else flip();
  };
  scr.addEventListener('pointermove', awake);
  scr.addEventListener('focusin', awake);
  const state = () => {
    const on = !v.paused && !v.ended;
    sec.classList.toggle('on', on);
    scr.classList.toggle('on', on);
    $('.pp', sec).setAttribute('aria-label', on ? 'Pause' : 'Play');
    awake();
    if (on)
      crowd.forEach((c, i) => {
        c.s.to = -0.1;
        c.s.v -= hash(i) * 1.2;
      });
  };
  v.onplay = v.onpause = state;
  const tick = () => {
    if (!v.duration) return;
    reel.value = (v.currentTime / v.duration) * 1000;
    reel.style.setProperty('--p', (v.currentTime / v.duration) * 100 + '%');
    time.textContent = `${mmss(v.currentTime)} / ${mmss(v.duration)}`;
    reel.setAttribute('aria-valuetext', `${mmss(v.currentTime)} of ${mmss(v.duration)}`);
  };
  v.ontimeupdate = v.onloadedmetadata = tick;
  reel.oninput = () => {
    if (v.duration) v.currentTime = (reel.value / 1000) * v.duration;
    else {
      v.preload = 'metadata';
      v.load();
    }
    tick();
  };
  $('.mu', sec).onclick = (e) => {
    v.muted = !v.muted;
    e.currentTarget.setAttribute('aria-pressed', v.muted);
    e.currentTarget.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute');
  };
  $('.fs', sec).onclick = () => {
    if (v.requestFullscreen)
      v.requestFullscreen().catch(() => {
        ok.textContent = 'Full screen isn’t allowed where you’re viewing this.';
      });
    else v.webkitEnterFullscreen?.();
  };
  v.addEventListener('fullscreenchange', () => {
    v.controls = document.fullscreenElement === v;
  });
  v.onended = () => {
    state();
    crowd.forEach((c, i) => {
      c.s.to = 0;
      c.cheer = 2.8;
    });
    if (!calm) for (const c of crowd) if (hash(c.i, 5) > 0.35) burst(c.x, c.y - c.h * 0.8, 7);
    snd.shout?.();
  };
  $('#live2').onclick = live;
  $$('[data-save]', sec).forEach(
    (b) =>
      (b.onclick = async () => {
        const was = b.textContent;
        b.disabled = true;
        b.textContent = 'Fetching it…';
        try {
          const r = await fetch(`assets/film/${b.dataset.save}.mp4`);
          if (!r.ok) throw 0;
          ok.textContent = await keep(new Blob([await r.blob()], { type: 'video/mp4' }), b.dataset.save + '.mp4');
        } catch {
          ok.textContent = 'That didn’t download. Check your connection and try again.';
        }
        b.disabled = false;
        b.textContent = was;
      }),
  );
  // ---- the audience
  let W = 0,
    H = 0,
    k = 1,
    crowd = [],
    seats = [],
    corn = [],
    kernels = [],
    ready = false;
  const small = Object.assign(document.createElement('canvas'), { width: 16, height: 9 }).getContext('2d'),
    beam = Object.assign(document.createElement('canvas'), { width: 24, height: 2 }).getContext('2d', {
      willReadFrequently: true,
    }),
    A = document.createElement('canvas').getContext('2d'),
    still = pic(post).catch(() => null);
  let poster;
  still.then((b) => (poster = b));
  async function seat() {
    const w = pit.clientWidth,
      h = pit.clientHeight;
    if (!w || (w === W && h === H)) return;
    W = w;
    H = h;
    k = Math.min(1.5, devicePixelRatio || 1);
    for (const c of [pit, A.canvas]) {
      c.width = W * k;
      c.height = H * k;
    }
    const list = [],
      chairs = [];
    for (const [row, u, y, all, off] of [
      [0, cl(W * 0.064, 66, 100), 0.66, BACK, 0.5],
      [1, cl(W * 0.098, 104, 150), 1, FRONT, 0],
    ]) {
      const n = Math.ceil(W / u / 1.08) + 2,
        step = u * 1.08;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2 + off) * step + W / 2,
          who = all[(((i + (row ? 3 : 1)) % all.length) + all.length) % all.length];
        chairs.push({ x, y: H * y, u, row });
        if (who) list.push({ i: list.length, who, x, y: H * y, u, row, s: new Spring(0, 90, 9), cheer: 0, ph: hash(i, row) * 9 });
      }
    }
    const crew = await pic('assets/tobi/crew.webp');
    await Promise.all(
      list.map(async (c) => {
        const [n, size, show, fl] = c.who;
        let im, box;
        if (n === 'crew') {
          im = crew;
          box = [60, 720, 240, 340];
        } else im = await cut(n).catch(() => null);
        if (!im) return;
        const iw = box ? box[2] : im.width,
          ih = box ? box[3] : im.height;
        c.h = size * c.u;
        c.w = (c.h * iw) / ih;
        c.show = show;
        c.fl = fl;
        c.white = shade(im, c.w * k, c.h * k, '#fff', box);
        c.black = shade(im, c.w * k, c.h * k, c.row ? '#040806' : '#0b1310', box);
      }),
    );
    if (w !== W) return;
    crowd = list.filter((c) => c.white);
    seats = chairs;
    ready = true;
    kernels = [0, 1, 2].map((j) => {
      const c = document.createElement('canvas'),
        x = c.getContext('2d');
      c.width = c.height = 40;
      x.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) {
        const a = i + hash(i, j) * 2;
        x.beginPath();
        x.arc(20 + Math.cos(a) * 8, 20 + Math.sin(a) * 8, 6 + hash(j, i) * 4, 0, 7);
        x.fill();
      }
      x.fillStyle = '#c9a045';
      x.beginPath();
      x.arc(20, 21, 4, 0, 7);
      x.fill();
      return c;
    });
    if (calm) draw(0, 0);
  }
  const burst = (x, y, n = 14) => {
    for (let i = 0; i < n && corn.length < 260; i++)
      corn.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 460,
        vy: -260 - Math.random() * 520,
        a: Math.random() * 6,
        va: (Math.random() - 0.5) * 14,
        r: 9 + Math.random() * 9,
        k: (Math.random() * 3) | 0,
      });
  };
  function light() {
    const f = v.readyState > 1 && (v.currentTime > 0 || !v.paused) ? v : poster;
    if (!f) return;
    small.drawImage(f, 0, 0, 16, 9);
    glow.imageSmoothingQuality = 'high';
    glow.drawImage(small.canvas, 0, 0, 96, 54);
    beam.drawImage(f, 0, 0, 24, 2);
    beam.globalCompositeOperation = 'screen';
    beam.fillStyle = '#4a4438';
    beam.fillRect(0, 0, 24, 2);
    beam.globalCompositeOperation = 'source-over';
  }
  const chair = (x, c, up) => {
    const w = c.u * 0.98,
      h = c.u * 0.74,
      t = c.y - h - up;
    x.beginPath();
    x.moveTo(c.x - w / 2, H + 9);
    x.lineTo(c.x - w / 2, t + w * 0.26);
    x.quadraticCurveTo(c.x - w / 2, t, c.x - w * 0.22, t);
    x.lineTo(c.x + w * 0.22, t);
    x.quadraticCurveTo(c.x + w / 2, t, c.x + w / 2, t + w * 0.26);
    x.lineTo(c.x + w / 2, H + 9);
    x.closePath();
    x.fill();
  };
  function draw(t, dt) {
    if (!ready) return;
    const x = A;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, W * k, H * k);
    x.setTransform(k, 0, 0, k, 0, 0);
    for (const row of [0, 1]) {
      for (const c of crowd) {
        if (c.row !== row) continue;
        c.s.step(dt);
        let up = c.s.x * c.u;
        if (c.cheer > 0) {
          c.cheer -= dt;
          up += Math.abs(Math.sin(t * 7 + c.ph)) * c.u * 0.34 * cl(c.cheer * 2);
        }
        const sway = calm ? 0 : Math.sin(t * 0.8 + c.ph) * 0.018 + Math.sin(t * 0.31 + c.ph * 3) * 0.02,
          by = c.y - c.u * 0.7 + c.h * (1 - c.show) - up;
        for (const [im, d] of [
          [c.white, row ? 2.6 : 1.8],
          [c.black, 0],
        ]) {
          x.save();
          x.translate(c.x, by);
          x.rotate(sway);
          if (c.fl) x.scale(-1, 1);
          x.drawImage(im, -c.w / 2, -c.h - d, c.w, c.h);
          x.restore();
        }
      }
      for (const c of seats) {
        if (c.row !== row) continue;
        x.fillStyle = '#fff';
        chair(x, c, row ? 2.4 : 1.6);
        x.fillStyle = row ? '#200608' : '#3a0d0e';
        chair(x, c, 0);
      }
      if (!row) {
        x.fillStyle = 'rgba(2,5,4,.45)';
        x.globalCompositeOperation = 'source-atop';
        x.fillRect(0, 0, W, H);
        x.globalCompositeOperation = 'source-over';
      }
    }
    corn = corn.filter((p) => {
      p.vy += 1500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.a);
      x.drawImage(kernels[p.k], -p.r, -p.r, p.r * 2, p.r * 2);
      x.restore();
      return p.y < H + 30;
    });
    light();
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalCompositeOperation = 'copy';
    X.drawImage(A.canvas, 0, 0);
    X.globalCompositeOperation = 'multiply';
    X.imageSmoothingQuality = 'high';
    X.drawImage(beam.canvas, 0, 0, 24, 1, 0, 0, W * k, H * k);
    X.globalCompositeOperation = 'destination-in';
    X.drawImage(A.canvas, 0, 0);
    X.globalCompositeOperation = 'source-over';
  }
  new ResizeObserver(seat).observe(pit);
  seat();
  if (calm) {
    house.classList.add('open');
    still.then(() => draw(0, 0));
    v.addEventListener('timeupdate', () => draw(0, 0));
  } else {
    once(
      house,
      () => {
        house.classList.add('open');
        snd.whoosh();
      },
      tall ? 0.3 : 0.45,
    );
    seen(house, draw);
  }
  // popcorn
  const hit = (e) => {
    const r = pit.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top,
      c = [...crowd].reverse().find((c) => Math.abs(c.x - x) < c.u * 0.5 && y > c.y - c.u * 0.7 - c.h * c.show && y < c.y);
    return c;
  };
  pit.addEventListener('click', (e) => {
    const c = hit(e);
    if (!c || calm) return;
    c.s.v += 6;
    burst(c.x, c.y - c.u * 0.8);
    snd.pop(30 + Math.random() * 60, (c.x / W) * 2 - 1);
  });
}

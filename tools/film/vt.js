// a clock I can stop: once frozen, nothing on the page moves unless __go(ms) says so
(() => {
  const W = window,
    R = { raf: W.requestAnimationFrame.bind(W), st: W.setTimeout.bind(W), pn: performance.now.bind(performance) };
  let virt = false,
    v = 0,
    id = 1e6,
    sch = false;
  const rafs = new Map(),
    tm = new Map(),
    an = new Map(),
    vids = new Set();
  performance.now = () => (virt ? v : R.pn());
  const RD = Date,
    off = new RD(2027, 0, 5, 10, 12).getTime() - RD.now();
  W.Date = class extends RD {
    constructor(...a) {
      a.length ? super(...a) : super(RD.now() + off);
    }
    static now() {
      return RD.now() + off;
    }
  };
  const pump = (t) => {
    const L = [...rafs.values()];
    rafs.clear();
    for (const f of L)
      try {
        f(t);
      } catch (e) {
        console.error('raf ' + e.message + e.stack);
      }
  };
  const sched = () => {
    if (!sch) {
      sch = true;
      R.raf((t) => {
        sch = false;
        if (!virt) pump(t);
      });
    }
  };
  W.requestAnimationFrame = (f) => {
    const i = ++id;
    rafs.set(i, f);
    if (!virt) sched();
    return i;
  };
  W.cancelAnimationFrame = (i) => rafs.delete(i);
  const fire = (i) => {
    const q = tm.get(i);
    if (!q) return;
    if (q.every) q.due += Math.max(4, q.every);
    else tm.delete(i);
    try {
      q.f(...q.a);
    } catch (e) {
      console.error('timer ' + e.message);
    }
    if (q.every && !virt && tm.has(i)) R.st(() => virt || fire(i), q.every);
  };
  const add = (f, ms, a, every) => {
    const i = ++id;
    ms = Math.max(0, +ms || 0) * (W.__quick || 1);
    tm.set(i, { f, a, due: performance.now() + ms, every: every ? ms : 0 });
    if (!virt) R.st(() => virt || fire(i), ms);
    return i;
  };
  W.setTimeout = (f, ms, ...a) => add(f, ms, a, false);
  W.setInterval = (f, ms, ...a) => add(f, ms, a, true);
  W.clearTimeout = W.clearInterval = (i) => tm.delete(i);
  // video follows the same clock
  const M = HTMLMediaElement.prototype,
    pg = Object.getOwnPropertyDescriptor(M, 'paused').get,
    pl = M.play,
    ps = M.pause;
  Object.defineProperty(M, 'paused', {
    get() {
      return this.__on === undefined ? pg.call(this) : !this.__on;
    },
  });
  M.play = function () {
    if (!virt) return pl.call(this);
    this.__on = true;
    vids.add(this);
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  };
  M.pause = function () {
    if (!virt) return ps.call(this);
    this.__on = false;
    vids.delete(this);
    this.dispatchEvent(new Event('pause'));
  };
  const anims = (dt) => {
    for (const a of document.getAnimations()) {
      let s = an.get(a);
      if (!s) {
        if (a.playState === 'finished' || a.playState === 'idle') continue;
        const t = Math.max(0, +a.currentTime || 0);
        try {
          a.pause();
          a.currentTime = t;
        } catch {
          continue;
        }
        an.set(a, { t });
        continue;
      }
      s.t += dt * Math.abs(a.playbackRate || 1);
      const end = a.effect.getComputedTiming().endTime;
      if (s.t >= end) {
        an.delete(a);
        try {
          a.finish();
        } catch {}
      } else a.currentTime = s.t;
    }
  };
  const settle = () => new Promise((r) => R.raf(() => R.raf(r)));
  W.__freeze = () => {
    v = R.pn();
    virt = true;
    anims(0);
  };
  W.__settle = settle;
  W.__go = async (ms) => {
    v += ms;
    for (let n = 0; n < 200; n++) {
      let best = null;
      for (const [i, q] of tm) if (q.due <= v && (!best || q.due < best[1].due)) best = [i, q];
      if (!best) break;
      fire(best[0]);
      await 0;
    }
    pump(v);
    await 0;
    await 0;
    anims(ms);
    await 0;
    for (const x of vids)
      if (x.duration) {
        const t = x.currentTime + ms / 1000;
        if (t < x.duration - 0.02)
          await new Promise((r) => {
            const k = R.st(r, 700);
            x.addEventListener(
              'seeked',
              () => {
                W.clearTimeout(k);
                r();
              },
              { once: true },
            );
            x.currentTime = t;
          });
      }
    await settle();
  };
})();

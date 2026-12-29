// Biscuit does the windows. Cream on the glass, a real dog behind it, and a sign he has not read.
import { $, Spring, Stage, calm, clamp, damp, ease, lerp, pointer, rand, smooth, touch, tween, view, wait } from '../lib/core.js';
import { FULL, NOISE, full, geometry, place, program, target, texture } from '../lib/gl.js';
import { Dog } from '../lib/dog.js';
import { Word } from '../lib/word.js';
import { bus, sound, treat } from '../lib/play.js';

const PX = `layout(location=0) in vec2 a; uniform vec2 u_r; out vec2 p; void main(){ p=a; gl_Position=vec4(a.x/u_r.x*2.-1.,1.-a.y/u_r.y*2.,0.,1.); }`;
const SKY = `in vec2 v; out vec4 o; uniform vec4 u_sun; uniform vec2 u_r;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ float y=1.-v.y; vec3 a=vec3(.176,.545,1.),b=vec3(.41,.735,1.),c=vec3(.79,.915,1.); vec3 k=mix(mix(a,b,smoothstep(0.,.55,y)),c,smoothstep(.42,1.,y));
  vec2 d=(vec2(v.x,y)*u_r-u_sun.xy)/u_sun.z; k=mix(k,vec3(.90,.965,1.),.62*exp(-dot(d,d))); k+=(h(gl_FragCoord.xy)-.5)/200.; o=vec4(k,1.); }`;
// one shader spreads the cream and takes it off again. r = height, g = wet, a = cover
const SMEAR = `in vec2 p; out vec4 o; uniform vec2 u_a; uniform vec2 u_b; uniform float u_w; uniform float u_d; uniform float u_seed; uniform int u_mode; uniform float u_cap; ${NOISE}
void main(){ vec2 ba=u_b-u_a; float l=length(ba); vec2 t=l>.01?ba/l:vec2(1,0), q=p-u_a; float al=dot(q,t), u=clamp(al,0.,l); vec2 e=q-t*u; float s=dot(q,vec2(-t.y,t.x))/u_w, c=dot(e,t)/u_w, r=length(e)/u_w, D=(u_d+al)/u_w;
  if(u_mode==0){ if(u_cap<.5&&al<-.10*u_w) discard;
    float w=r+(vn(vec2(D*1.7+u_seed*9.,s>0.?3.:8.))-.5)*.13; float m=1.-smoothstep(.94,.99,w); if(u_cap<.5) m*=smoothstep(-.10,-.01,al/u_w); if(m<=0.) discard;
    float R=mix(abs(s),r,u_cap), x=s+(vn(vec2(D*.45,u_seed*2.))-.5)*.35;
    float ridge=vn(vec2(x*4.2+u_seed*3.,D*.16)), comb=vn(vec2(x*11.+u_seed*5.,D*.10)), big=vn(vec2(s*.9+4.,D*.55+u_seed*5.));
    float body=pow(max(0.,1.-R*R*R*.97),.55), lip=smoothstep(.42,.84,R)*(1.-smoothstep(.86,1.,R));
    o=vec4((body*(.40+.26*ridge+.07*comb+.24*big)+lip*.17)*m,0.,0.,m);
  } else {
    float w=r+(vn(vec2(D*2.2+u_seed*5.,s*1.6))-.5)*(u_mode==1?.12:.22); float m=1.-smoothstep(.86,.97,w), rim=exp(-pow((w-1.02)/.07,2.))*min(1.,l/u_w)*smoothstep(-.6,-.1,c)*(1.-.75*smoothstep(.15,.7,c))*(u_mode==1?.30:.20);
    float st=smoothstep(.74,.95,vn(vec2(s*24.+u_seed,D*.07)))*(.35+.65*vn(vec2(s*7.,D*.5+3.)))*.055+smoothstep(.80,.97,r)*.05*vn(vec2(s*30.,D*.2)); if(m+rim<=.003) discard;
    o=vec4(st*m+rim,m,0.,m);
  }
}`;
const TONGUE_V = `layout(location=0) in vec2 a; uniform mat3 u_m; uniform vec4 u_box; out vec2 q; void main(){ q=mix(u_box.xy,u_box.zw,a); vec3 c=u_m*vec3(q,1.); gl_Position=vec4(c.xy,0.,1.); }`;
// a wet tongue pressed flat against the glass: q is in dog units, u_root where it leaves the mouth
const TONGUE_F = `in vec2 q; out vec4 o; uniform vec2 u_root; uniform vec3 u_t; uniform vec4 u_lip; ${NOISE}
void main(){ vec2 d=q-u_root; d.x-=u_t.y*d.y*d.y*3.; float L=u_t.x, y=d.y/L; if(y<-.4||y>1.05) discard;
  float w=mix(.082,.128,smoothstep(0.,.62,y))*mix(.86,1.,u_t.z), k=max(0.,(y-.52)/.48), hw=w*sqrt(max(0.,1.-pow(k,2.5))); float e=hw-abs(d.x), aa=fwidth(e)+.0008, m=smoothstep(-aa,aa,e);
  float X=(d.x+u_root.x-u_lip.x)/u_lip.z, lip=u_lip.y-u_lip.w*(X*X)+.004*sin(X*9.); m*=smoothstep(lip-.004,lip+.006,q.y); if(m<=0.) discard;
  float edge=smoothstep(0.,.034,e), tip=1.-smoothstep(.0,.06,(1.-y)*L); float groove=exp(-pow(d.x/(.0055+.004*y),2.))*smoothstep(.98,.55,y)*.36+exp(-pow(d.x/.030,2.))*.10;
  float bud=vn(d*620.)*.5+vn(d*260.)*.5; vec3 c=mix(vec3(.80,.28,.37),vec3(.965,.52,.585),edge); c=mix(c,vec3(1.,.70,.735),u_t.z*smoothstep(.25,.8,y)*edge*.62); c*=1.-groove; c*=.93+.13*bud;
  c*=mix(.42,1.,smoothstep(lip,lip+.075,q.y)); // shade under the lip
  float g=smoothstep(.62,.80,vn(vec2(d.x*70.,d.y*34.)+3.))*edge*u_t.z*.34+exp(-pow((d.x+.055*w/.12)/.011,2.))*smoothstep(.15,.5,y)*smoothstep(1.,.75,y)*.30; c+=g; o=vec4(c*m,m); }`;
const GLASS = `in vec2 v; out vec4 o; uniform sampler2D u_back; uniform sampler2D u_cream; uniform sampler2D u_sign; uniform vec4 u_box; uniform vec2 u_r; uniform float u_unit; uniform vec4 u_fog; uniform vec3 u_ray; uniform float u_t; ${NOISE}
float H(vec2 u){ return texture(u_cream,u).r; }
void main(){ vec2 p=vec2(v.x,1.-v.y)*u_r, e=1.3/vec2(textureSize(u_cream,0)); vec4 k=texture(u_cream,v); float h=k.r;
  vec2 g=vec2(H(v+vec2(e.x,0.))-H(v-vec2(e.x,0.)),H(v+vec2(0.,e.y))-H(v-vec2(0.,e.y))); g+=vec2(H(v+vec2(e.x,0.)*3.)-H(v-vec2(e.x,0.)*3.),H(v+vec2(0.,e.y)*3.)-H(v-vec2(0.,e.y)*3.))*.33; vec3 n=normalize(vec3(-g*u_unit*.5,1.));
  float cover=smoothstep(.028,.12,h), wet=k.g*(1.-cover);
  // what is behind, bent a little where the glass is wet
  float s1=vn(vec2(p.x*.55,p.y*.035)), s2=vn(vec2(p.x*.16+7.,p.y*.02)); vec2 bend=(n.xy*.007+vec2(s1-.5,s2-.5)*.0030)*wet; vec3 b=texture(u_back,v+bend).rgb;
  if(wet>.01) b=mix(b,texture(u_back,v+bend*2.6).rgb,.4*wet);
  // the sign, printed on the glass
  vec2 q=(p-u_box.xy)/u_box.zw; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 Q=vec2(q.x,q.y)+bend*vec2(1.,-1.)*.55; float a=texture(u_sign,Q).a, sh=texture(u_sign,Q-vec2(.004,.016),2.5).a; b=mix(b,b*.62,sh*.42); b=mix(b,vec3(1.),a*.985); }
  // smear left by the tongue
  float haze=wet*(.09+.13*smoothstep(.45,.9,s1)+.07*s2); b=mix(b,vec3(1.),haze); vec2 c=floor(p/5.5),f=fract(p/5.5)-.5; float r=hash(c); f+=vec2(hash(c+3.)-.5,hash(c+9.)-.5)*.6; b+=wet*step(.93,r)*smoothstep(.24,.05,length(f))*(.35+.5*hash(c+5.));
  // breath
  vec2 w=(p-u_fog.xy)/u_fog.z; w.y*=1.25; float fo=u_fog.w*exp(-dot(w,w))*(.8+.35*fbm(p*.02))*(1.-k.g*.75); b=mix(b,vec3(.94,.975,1.),clamp(fo,0.,.72));
  // two soft reflections that slide as you move
  float ry=(p.x+p.y*.55)/u_r.x, ra=smoothstep(.0,.03,ry-u_ray.x)*smoothstep(.0,.03,u_ray.x+.13-ry)+.6*smoothstep(.0,.02,ry-u_ray.x-.17)*smoothstep(.0,.02,u_ray.x+.205-ry); b+=ra*.055*smoothstep(1.1,.0,v.y*0.+p.y/u_r.y);
  // cream: soft light from the top left, a little sky in the shade, a wet shine, and its shadow on what is behind
  float sh=textureLod(u_cream,v+vec2(-.006,.012),3.6).r; b*=1.-.34*smoothstep(.05,.6,sh)*(1.-cover);
  vec3 l=normalize(vec3(-.42,.70,.72)); float d=dot(n,l), wrap=smoothstep(-.55,.80,d), low=textureLod(u_cream,v,3.4).r, dip=clamp((low-h)*1.6,0.,.6);
  vec3 col=mix(vec3(.735,.805,.925),vec3(1.,.992,.972),wrap); col-=dip*vec3(.26,.19,.09); col=mix(col,vec3(1.,.985,.955),.18*smoothstep(.2,.75,h));
  float sp=pow(max(dot(normalize(l+vec3(0,0,1)),n),0.),46.)*.30; col+=sp*smoothstep(.16,.5,h); b=mix(b,min(col,1.02),cover); o=vec4(b,1.); }`;

const SIGN = ['PLEASE DO NOT', 'LICK THE GLASS'];

export function hero() {
  const box = $('#glass'), dog = new Dog('gold'), word = new Word(); const S = { x: new Spring(0, 70, 13), y: new Spring(0, 110, 15), hx: new Spring(0, 120, 16), hy: new Spring(0, 170, 19), tilt: 0, tongue: 0, press: 0, lean: 0, pant: true, jaw: 0, guilt: 0, up: 0 };
  let prog, cream, A, signTex, dirty = true, L = {}, busy = false, auto = false, seed = 1, boxNow, grid, queue = [], done = false, lastFinger = null, fog = 0, stage, arrive = 0, told = false, tidy = 0;

  const layout = (w, h) => {
    const tall = h / w > .92, hD = tall ? Math.min(h * .82, w * 1.36) : Math.min(h * .90, w * .60), top = h * (tall ? .885 : .845) - .72 * hD;
    L = { w, h, tall, hD, wD: hD * dog.asp, cx: w * .5 - (.43 - .5) * hD * dog.asp, top };
    const nav = tall ? 80 : 88, side = tall ? w * .035 : w * .04; L.side = side; L.word = { y: nav, h: tall ? top + hD * .13 - nav : Math.min(h * .50, w * .30), air: tall ? 1.10 : 1.22 };
    const bw = Math.min(w * (tall ? .93 : .5), hD * 1.10), bh = bw * .335; L.band = { x: w / 2 - bw / 2, y: h - 34 - bh * 1.10 - (tall ? 6 : 10), w: bw, h: bh };
  };
  // which letters stand where: on a wide screen PAW and SOME step aside for his head
  const rooms = hx => { const { w, side } = L, W = w - side * 2; if (L.tall) return [[0, 6, side, W, 0, W]]; const g = L.hD * .292, base = W / 2 - g, l = Math.max(60, hx - g - side), r = Math.max(60, w - side - hx - g); return [[0, 2, side, l, -1, base], [3, 6, w - side - r, r, 1, base]]; };
  const cell = (x, y) => { const b = L.band, i = Math.floor((x - b.x) / b.w * 14), j = Math.floor((y - b.y) / b.h * 5); return i >= 0 && j >= 0 && i < 14 && j < 5 ? j * 14 + i : -1; };
  const wipe = (x, y, r) => { const b = L.band, n = 14, m = 5; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const X = b.x + (i + .5) / n * b.w, Y = b.y + (j + .5) / m * b.h; if (Math.hypot(X - x, Y - y) < r * .95) grid[j * n + i] = 0; } };
  const left = () => grid.reduce((a, b) => a + b, 0) / grid.length;

  function stamp(a, b, r, mode, d = 0, cap = 0) {
    const gl = stage.gl; if (!gl) return; cream.bind(); const x0 = Math.min(a[0], b[0]) - r * 1.5, x1 = Math.max(a[0], b[0]) + r * 1.5, y0 = Math.min(a[1], b[1]) - r * 1.5, y1 = Math.max(a[1], b[1]) + r * 1.5;
    prog.smear.use({ u_r: [L.w, L.h], u_a: a, u_b: b, u_w: r, u_d: d, u_seed: seed, u_mode: mode, u_cap: cap }); prog.dyn.put(new Float32Array([x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1])).draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); dirty = true;
  }
  const clear = () => { const gl = stage.gl; if (!gl) return; cream.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); grid = new Float32Array(70).fill(1); dirty = true; done = false; };
  // a zig-zag of cream, like someone dragged a cake along the window
  function path() {
    const b = L.band, P = [[.03, .24], [.5, .10], [.93, .20], [.99, .40], [.62, .44], [.06, .50], [.02, .72], [.42, .80], [.80, .78], [.96, .84]], out = [], R = Math.min(b.h * .205, 60);
    for (let i = 0; i < P.length - 1; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < 42; k++) { const t = k / 42, f = n => .5 * (2 * p[1][n] + (p[2][n] - p[0][n]) * t + (2 * p[0][n] - 5 * p[1][n] + 4 * p[2][n] - p[3][n]) * t * t + (3 * p[1][n] - p[0][n] - 3 * p[2][n] + p[3][n]) * t ** 3); out.push([b.x + f(0) * b.w, b.y + f(1) * b.h]); } }
    return [out, R];
  }
  function smear(s = .95) {
    seed = Math.random() * 40 + 1; const [P, R] = path(); let at = 0, d = 0; clear(); $('#again')?.classList.remove('show');
    const go = k => { const to = Math.floor(k * (P.length - 1)); while (at < to) { const a = P[at], b = P[at + 1], u = at / P.length, r = R * (.93 + .12 * Math.sin(at * .07 + seed)) * (.80 + .20 * smooth(0, .05, u)) * (1 - .58 * smooth(.88, 1, u)); stamp(a, b, r, 0, d, at === 0 || at === P.length - 2 ? 1 : 0); d += Math.hypot(b[0] - a[0], b[1] - a[1]); at++; } };
    const drops = () => { for (let i = 0; i < 9; i++) { const b = L.band, x = b.x + rand(-.02, 1.02) * b.w, y = b.y + (Math.random() < .5 ? rand(-.2, -.04) : rand(1.02, 1.15)) * b.h, r = rand(3, 9); stamp([x, y], [x + rand(-3, 3), y + rand(2, 9)], r, 0, i * 40, 1); } };
    if (s <= 0) { go(1); drops(); return Promise.resolve(); }
    sound('splat'); return tween(s, go, ease.sine).then(drops);
  }
  function sign() {
    const c = document.createElement('canvas'), w = 1100, h = Math.round(w * L.band.h / L.band.w); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    const fit = (t, y) => { let s = 200; const f = () => { x.font = `900 ${s}px Head, "Arial Black", sans-serif`; }; if ('fontStretch' in x) x.fontStretch = 'semi-condensed'; f(); s = Math.min(h * .53, s * (w * .97) / x.measureText(t).width); f(); x.fillText(t, w / 2, y); };
    fit(SIGN[0], h * .46); fit(SIGN[1], h * .93); return c;
  }

  /* ---------- the licking ---------- */
  const mouth = () => { const [x, y] = dog.point(.43, .60); return [L.ox + x * L.hD, L.oy + y * L.hD]; };
  async function lick(tx, ty) { // one long lick ending at tx, ty
    busy = true; const r = L.hD * .108, b = L.band, y1 = clamp(ty, L.top + L.hD * .44, L.h - r * .5), from = Math.min(L.h - r * .2, y1 + L.hD * .20); const rest = L.top + L.hD * .60, dx = tx - (L.cx + (.43 - .5) * L.wD);
    S.pant = false; S.x.to = dx * .72 / L.hD; S.hx.to = dx * .28 / L.hD; S.lean = clamp(dx / L.hD, -.6, .6) * .22;
    const need = y => (y - L.hD * .17 - rest) / L.hD; S.hy.to = clamp(need(from), -.17, .17); await wait(130);
    let last = null, d = 0; const k0 = seed; tween(.12, k => { S.tongue = k; }, ease.out); await wait(70); sound('lick');
    await tween(.30, k => {
      S.hy.to = lerp(clamp(need(from), -.17, .17), clamp(need(y1), -.17, .17), k); S.press = Math.min(1, k * 5); const [mx, my] = mouth(), p = [mx + S.lean * L.hD * .10, my + L.hD * .135];
      if (last) { const n = Math.max(1, Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / (r * .3))); seed = k0 + tx * .01; for (let i = 0; i < n; i++) { const a = [lerp(last[0], p[0], i / n), lerp(last[1], p[1], i / n)], c = [lerp(last[0], p[0], (i + 1) / n), lerp(last[1], p[1], (i + 1) / n)]; stamp(a, c, r, 1, d); d += Math.hypot(c[0] - a[0], c[1] - a[1]); wipe(c[0], c[1], r); } }
      last = p;
    }, ease.sine); seed = k0;
    S.press = 0; await tween(.13, k => { S.tongue = 1 - k; }, ease.in); S.jaw = -.02; await wait(60); S.jaw = 0; busy = false;
  }
  const dirtiest = () => { // the creamiest column, close to where he already is
    const b = L.band, r = L.hD * .108, me = L.cx + S.x.x * L.hD; let best = null, s = 0; for (let i = 0; i < 14; i++) { const X = b.x + (i + .5) / 14 * b.w; let c = 0, low = 0, high = 9; for (let k = -1; k <= 1; k++) for (let j = 0; j < 5; j++) { const v = grid[j * 14 + i + k]; if (i + k >= 0 && i + k < 14 && v) { c += v; low = Math.max(low, j); high = Math.min(high, j); } } const q = c - Math.abs(X - me) / b.w * 5; if (c && q > s) { s = q; best = [X, b.y + (high + .5) / 5 * b.h - r * .1]; } } return best || grid.some(v => v) && (() => { const k = grid.findIndex(v => v), i = k % 14, j = (k / 14) | 0; return [b.x + (i + .5) / 14 * b.w, b.y + (j + .5) / 5 * b.h]; })();
  };
  async function work() {
    if (auto) return; auto = true;
    while (auto) {
      if (!stage.on || document.hidden) { await wait(300); continue; }
      if (busy) { await wait(60); continue; }
      const q = queue.shift(); if (q) { await lick(...q); continue; }
      if (done) break; if (left() < .035) { finished(); break; }
      const d = dirtiest(); if (!d) { finished(); break; } await lick(...d); if (Math.random() < .16) { S.pant = true; S.tongue = 0; await wait(480); }
    }
    auto = false; S.x.to = S.hx.to = S.hy.to = S.lean = 0; S.pant = true;
  }
  function finished() { if (done) return; done = true; tidy = 1.4; grid.fill(0); S.guilt = 1; $('#again')?.classList.add('show'); if (!told) { told = true; sound('ding'); } bus.emit('sign'); setTimeout(() => { S.guilt = 0; }, 2600); }

  stage = new Stage($('#c-hero'), {
    ahead: '60% 0px', px: 2.3e6,
    load: async () => { await Promise.all([dog.load(), document.fonts.load('900 60px Head').catch(() => {})]); return {}; },
    init(gl) {
      prog = { sky: program(gl, FULL, SKY), smear: program(gl, PX, SMEAR), tongue: program(gl, TONGUE_V, TONGUE_F), glass: program(gl, FULL, GLASS), full: full(gl), dyn: geometry(gl, [2], new Float32Array(12)), unit: geometry(gl, [2], new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])) };
      dog.init(gl); word.init(gl); A = cream = signTex = null; layout(this.w, this.h); this.o.size.call(this, this.w, this.h);
      if (calm) { arrive = 1; smear(0); wipeAll(); cleared(); } else { smear(0); setTimeout(() => { sound('boing'); }, 200); setTimeout(work, 1350); }
    },
    size(w, h) {
      if (!prog) return; const gl = this.gl, first = !cream; layout(w, h); A?.free(); const had = cream; A = target(gl, w * this.k, h * this.k, { msaa: true }); const q = Math.min(1, 1150 / Math.max(w, h * .8)) * Math.min(this.k, 1.3); cream = target(gl, w * q, h * q, { float: true, mip: true });
      gl.deleteTexture(signTex); signTex = texture(gl, sign()); had?.free(); clear(); if (!first) { if (told) { grid.fill(0); done = true; } else smear(0); }
    },
    draw(gl, dt, t) {
      arrive = Math.min(1, arrive + dt / .95); const up = ease.back(clamp(arrive * 1.15 - .1)), sc = clamp(view.y / Math.max(1, view.h)), { w, h, hD } = L;
      const [px, py] = this.at(), idle = t - pointer.at > 4 || (touch && !pointer.down && t - pointer.at > 1.6); let lx = (px - (L.cx - .07 * L.wD)) / (w * .42), ly = (py - (L.top + .36 * hD)) / (h * .55);
      if (idle) { lx = Math.sin(t * .37) * .55 + Math.sin(t * .83) * .2; ly = Math.sin(t * .51) * .25 + .05; } if (busy) { lx = S.lean * .8; ly = -.25; } if (S.guilt) { lx = .95; ly = -.55; } if (sc > .06) ly = lerp(ly, .9, smooth(.06, .3, sc));
      for (const k of ['x', 'y', 'hx', 'hy']) S[k].step(dt); S.tilt = damp(S.tilt, S.guilt ? -.10 : S.lean * .55, 9, dt);
      dog.live(dt, t, { look: [lx, ly], tilt: S.tilt, hx: S.hx.x, hy: S.hy.x + (busy ? 0 : Math.sin(t * 1.1) * .004), pant: S.pant && !S.guilt, jaw: S.jaw, ears: S.guilt ? -1 : 0 }); dog.lid = damp(dog.lid, busy ? .34 : S.guilt ? .22 : 0, 10, dt);
      L.ox = L.cx - L.wD / 2 + S.x.x * hD; L.oy = L.top + (1 - up) * hD * .9 + sc * hD * .22;
      // letters make room for his head and swell under the pointer
      const hx = L.ox + .43 * L.wD, puls = smooth(0, 1, arrive), sv = clamp(Math.abs(view.v) / 5000) * 40;
      const near = (x, r) => Math.exp(-(((x - px) / (w * r)) ** 2)) * (idle || py > h * .7 ? 0 : 1);
      word.step(dt, L.word, rooms(hx), (i, x) => 1 + near(x, .10) * 1.3 + .08 * Math.sin(t * .9 + i * .8), (i, x) => (puls - 1) * L.word.h * (.55 + .06 * i) + Math.sin(t * 1.2 + i * .7) * 5 + sv + near(x, .09) * 16, !word.l[0].a);
      // --- behind the glass
      A.bind(); gl.disable(gl.BLEND); prog.sky.use({ u_sun: [L.cx, h * .62, Math.max(w * .30, hD * .52), 0], u_r: [w, h] }); prog.full.draw(); gl.enable(gl.BLEND);
      const wb = L.word; word.draw(w, h, [1, 1, 1, 1], [.90, .96, 1, .30], wb.y + wb.h * .22, wb.y + wb.h * 1.06);
      const m = place(w, h, L.ox, L.oy, hD); dog.draw(place(w, h, L.ox + hD * .012, L.oy + hD * .020, hD), { flat: [.03, .16, .42, .34], soft: 4.6 }); dog.draw(m);
      if (S.tongue > .02) { const len = .055 + .155 * S.tongue, j = dog.j.head, [rx, ry] = dog.point(.43, .575), [ax, ay] = dog.point(.43, .50), a = Math.atan2(rx - ax, ry - ay); const c = Math.cos(-a), s = Math.sin(-a); // follow the head's tilt
        const mm = [m[0] * c + m[3] * s, m[1] * c + m[4] * s, 0, -m[0] * s + m[3] * c, -m[1] * s + m[4] * c, 0, 0, 0, 1]; mm[6] = m[0] * rx + m[3] * ry + m[6]; mm[7] = m[1] * rx + m[4] * ry + m[7]; prog.tongue.use({ u_m: mm, u_box: [-.2, -.08, .2, .30], u_root: [0, 0], u_t: [len, S.lean, S.press], u_lip: [0, -.012, .11, .018] }); prog.unit.draw(); }
      A.resolve(); if (tidy > 0 && !calm) { tidy -= dt; cream.bind(); const q = Math.exp(-dt * 4.2), g2 = Math.exp(-dt * .55); gl.blendColor(q, g2, 1, 1); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); prog.sky.use({ u_sun: [0, 0, 1, 0], u_r: [w, h] }); prog.full.draw(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); dirty = true; } if (dirty) { cream.mips(); dirty = false; }
      // --- the glass
      const nose = dog.point(.42, .50); fog = damp(fog, busy ? .05 : .30 + .30 * Math.sin(dog.sp.tx.x + t * 1.7), 2.4, dt);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.disable(gl.BLEND);
      prog.glass.use({ u_back: A.tex, u_cream: cream.tex, u_sign: signTex, u_box: [L.band.x, L.band.y, L.band.w, L.band.h], u_r: [w, h], u_unit: L.band.h * .16, u_fog: [L.ox + nose[0] * hD, L.oy + nose[1] * hD + hD * .10, hD * .19, fog * up], u_ray: [.12 + (px / w - .5) * -.10 + sc * .3, 0, 0], u_t: t }); prog.full.draw(); gl.enable(gl.BLEND);
    },
    fail() { box.classList.add('still'); },
  });
  const wipeAll = () => { const b = L.band; for (let i = 0; i < 9; i++) { const x = b.x + b.w * (i + .5) / 9; stamp([x, b.y + b.h * 1.05], [x + 4, b.y - b.h * .05], b.w * .085, 1, i * 9); } finished(); };

  const cleared = () => { const gl = stage.gl; cream.bind(); gl.clearColor(0, .35, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); dirty = true; };

  /* ---------- the visitor licks too ---------- */
  const spot = e => { const [x, y] = stage.at(e.clientX, e.clientY); return [x, y]; };
  let press = null;
  box.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; press = { p: spot(e), t: performance.now(), moved: 0 }; lastFinger = press.p; });
  box.addEventListener('pointermove', e => {
    if (!stage.ready || !lastFinger || !press) return; const p = spot(e), l = Math.hypot(p[0] - lastFinger[0], p[1] - lastFinger[1]); press.moved += l; if (l < 2) return; const r = touch ? 20 : 17;
    seed = press.p[0]; stamp(lastFinger, p, r, 2, press.moved); wipe(p[0], p[1], r); lastFinger = p; if (left() < .035) finished();
  });
  const end = e => { if (!press) return; const p = press; press = lastFinger = null; if (e.type === 'pointercancel' || !stage.ready) return; if (p.moved < 9 && performance.now() - p.t < 400) { queue.push(p.p); if (queue.length > 3) queue.shift(); if (!auto) work(); } };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  $('#again')?.addEventListener('click', async () => { auto = false; await wait(80); S.guilt = 0; S.ears = 1; await smear(.85); await wait(350); work(); });
  const lips = () => { const [x, y] = mouth(), r = box.getBoundingClientRect(); return [x + r.left, y + r.top]; };
  $('#treat-hero')?.addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); S.pant = false; S.jaw = .026; S.hy.to = -.03; treat(lips, () => { S.hy.to = 0; S.y.v -= .5; tween(.95, (k, t) => { S.jaw = Math.sin(t * 27) * .011 * (1 - t * .4); }, t => t).then(() => { S.jaw = 0; S.pant = true; }); }, [r.left + 34, r.top + r.height / 2]); });
  return { dog, stage, S, mouth: () => { const [x, y] = mouth(), r = box.getBoundingClientRect(); return [x + r.left, y + r.top]; } };
}

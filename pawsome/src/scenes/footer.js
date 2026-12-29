// Floof is on the night shift. Every hair was rendered; the eyes, ears, tongue and petting are live.
import { $, Spring, Stage, calm, clamp, clock, damp, lock, pointer, rand, smooth, tick, touch, view } from '../lib/core.js';
import { FULL, NOISE, full, geometry, image, program, target, texture } from '../lib/gl.js';
import { bus, buzz, crumbs, sound, treat } from '../lib/play.js';
import site from '../../site.config.js';

const QUAD = `layout(location=0) in vec2 a; uniform vec4 u_box; uniform vec4 u_rot; uniform vec2 u_r; uniform float u_br; out vec2 v; out vec2 s;
void main(){ v=a; vec2 p=mix(u_box.xy,u_box.zw,a); p.y+=(1.-a.y)*u_br; p.x+=(a.x-.5)*u_br*1.3*a.y; vec2 d=p-u_rot.xy; float c=cos(u_rot.z),q=sin(u_rot.z); p=u_rot.xy+vec2(c*d.x-q*d.y,q*d.x+c*d.y); s=vec2(p.x/u_r.x,1.-p.y/u_r.y); gl_Position=vec4(s*2.-1.,0.,1.); }`;
// fur: strands slide under your hand and catch the light the other way
const FUR = `in vec2 v; in vec2 s; out vec4 o; uniform sampler2D u_tex; uniform sampler2D u_nap; uniform vec2 u_k; uniform float u_flip; uniform float u_t; uniform vec4 u_flat; ${NOISE}
void main(){ vec2 w=vec2(u_flip>0.?1.-v.x:v.x,v.y); if(u_flat.a>0.){ float a=0.; for(int i=0;i<8;i++){ float f=float(i)*2.4; a+=texture(u_tex,w+vec2(cos(f),sin(f))*.035*sqrt(float(i)+.5)*.4,4.).a; } o=vec4(u_flat.rgb,1.)*a*.125*u_flat.a; return; }
  vec3 n=texture(u_nap,s).rgb; float hair=.45+1.1*vn(w*vec2(420.,70.)); vec2 d=n.xy*hair; d.x*=u_flip>0.?-1.:1.; vec2 g=vec2(sin(u_t*1.3+w.y*13.+w.x*5.),cos(u_t*1.1+w.x*11.))*.00045;
  vec4 c=texture(u_tex,w-d*u_k-g); float l=dot(n.xy,vec2(-.35,-.94)); c.rgb*=1.+smoothstep(0.,.5,abs(l))*sign(l)*(l<0.?.19:.26)*(.55+.6*hair); o=c; }`;
const EYE = `in vec2 v; out vec4 o; uniform vec2 u_look; uniform float u_lid; uniform float u_low; uniform float u_big; uniform float u_side; ${NOISE}
void main(){ vec2 p=v*2.-1.; float r=length(p), e=fwidth(r), m=1.-smoothstep(1.-e*1.5,1.,r); if(m<=0.) discard; vec3 n=vec3(p,sqrt(max(0.,1.-r*r))); vec3 L=normalize(vec3(-.35,-.75,.62)); float d=clamp(dot(n,L)*.5+.62,0.,1.);
  vec3 c=vec3(.97,.98,1.)*mix(.70,1.03,d); vec2 q=(p-u_look*.40)/(1.-.10*length(u_look)); float k=length(q), ir=.62*u_big, pu=.44*u_big; vec3 iris=mix(vec3(.05,.12,.42),vec3(.18,.42,.98),smoothstep(-.6,.6,q.y))*(.8+.4*vn(vec2(atan(q.y,q.x)*9.,k*4.)));
  c=mix(c,iris,1.-smoothstep(ir-e*2.,ir,k)); c=mix(c,vec3(.012,.02,.07),1.-smoothstep(pu-e*2.,pu,k)); float h1=1.-smoothstep(.10,.13,length(q-vec2(-.20,-.24))),h2=1.-smoothstep(.035,.06,length(q-vec2(.17,.17))); c+=h1*.95+h2*.6; c*=1.-.30*smoothstep(.75,1.,r);
  float top=-1.15+u_lid*1.75+(u_lid*.32-.06)*(1.-p.x*p.x)*.9+p.x*u_side*.16*(1.-u_lid), low=1.12-u_low*.72-u_low*.18*(1.-p.x*p.x); float a=1.-smoothstep(top-e*1.5,top+e*1.5,p.y), b=smoothstep(low-e*1.5,low+e*1.5,p.y); float under=smoothstep(.30,.0,p.y-top); c*=1.-.42*under*(1.-a);
  float f=vn(vec2(p.x*46.,p.y*9.))*.5+vn(vec2(p.x*90.+7.,p.y*15.))*.5; vec3 lid=mix(vec3(.24,.36,.86),vec3(.50,.64,1.),d)*(.80+.42*f); lid*=1.-.34*smoothstep(.13,.0,top-p.y); lid+=.10*smoothstep(.05,.0,abs(top-p.y-.10)); vec3 lo=mix(vec3(.26,.38,.86),vec3(.52,.66,1.),.4)*(.80+.42*f);
  c=mix(c,lid,a); c=mix(c,lo,b); o=vec4(c*m,m); }`;
const STROKE = `in vec2 v; out vec4 o; uniform vec4 u_ab; uniform vec2 u_r; uniform vec3 u_v; void main(){ vec2 p=vec2(v.x,1.-v.y)*u_r,a=u_ab.xy,b=u_ab.zw,ba=b-a; float h=clamp(dot(p-a,ba)/max(dot(ba,ba),.001),0.,1.),d=length(p-a-ba*h)/u_v.z; float m=exp(-d*d*2.2); o=vec4(u_v.xy*m,0.,m*.5); }`;
const EAR = [.54, .06173, .80, .70216], PIV = [.588, .115], EYES = [[.4433, .3565], [.5565, .3565]], ER = .0438;

export function footer() {
  const box = $('#night'), zz = box.querySelector('.zz'); let P, L = {}, nap, last = null, love = 0, awake = 0, ball, boop = 0, sleepy = 6, purr = 0, blink = 3;
  const eL = new Spring(0, 55, 4.6), eR = new Spring(0, 55, 4.6), lx = new Spring(0, 130, 19), ly = new Spring(0, 130, 19), lid = new Spring(.5, 90, 15), low = new Spring(.1, 90, 15), big = new Spring(1, 120, 10), tng = new Spring(0, 130, 10), sq = new Spring(0, 160, 9);
  const dlg = $('#credits'), shut = () => { dlg.classList.add('bye'); setTimeout(() => { dlg.close(); dlg.classList.remove('bye'); lock(false); }, calm ? 0 : 260); };
  $('#credits-b').addEventListener('click', e => { if (!dlg.showModal) return; e.preventDefault(); e.stopPropagation(); dlg.showModal(); lock(true); sound('paper'); }); $('#credits-x').addEventListener('click', shut); dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); }); dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
  if (site.email) { const b = $('#foot-big'); b.innerHTML = `<a href="mailto:${site.email}">${site.email}</a>`; b.style.setProperty('--fit', `calc((100vw - 36px) / ${(site.email.length * .56).toFixed(1)})`); }
  $('#foot-s').innerHTML = (site.social || []).map(s => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>`).join(' ');
  const layout = (w, h) => { // as big as he can be without his hair in the words above him
    const tall = w <= 820, high = h > w * .9, top = tall ? (w < 400 ? 308 : 290) : high ? 250 : 94 + clamp(w * .054, 40, 78) * .87, sit = tall ? .985 : .955, iw = Math.min(tall ? Math.max(w * 1.95, h * .80) : high ? w * 1.45 : Math.min(w * .90, h * 1.36), (h - top) / sit * 2000 / 1296), ih = iw * 1296 / 2000; L = { w, h, iw, ih, x: w / 2 - iw / 2, y: h - ih * sit }; L.at = (u, v) => [L.x + u * iw, L.y + v * ih]; };
  const st = new Stage($('#c-floof'), {
    ahead: '100% 0px', px: 2.4e6,
    load: async () => { const [body, ear, tongue] = await Promise.all(['floof', 'floof-ear', 'floof-tongue'].map(n => image(`./img/${n}.webp`))); return { body, ear, tongue }; },
    init(gl) { P = { fur: program(gl, QUAD, FUR), eye: program(gl, QUAD, EYE), stroke: program(gl, FULL, STROKE), fade: program(gl, FULL, `out vec4 o; void main(){ o=vec4(0.); }`), full: full(gl), q: geometry(gl, [2], new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1])), body: texture(gl, this.data.body), ear: texture(gl, this.data.ear), tongue: texture(gl, this.data.tongue), none: texture(gl, new ImageData(1, 1), { mip: false }) }; layout(this.w, this.h); nap = target(gl, this.w / 5, this.h / 5, { float: true }); gl.bindFramebuffer(gl.FRAMEBUFFER, nap.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); },
    size(w, h) { layout(w, h); if (P && nap) { nap.free(); nap = target(this.gl, w / 5, h / 5, { float: true }); } if (!ball.held) { ball.x = w * (w <= 820 ? .82 : .80); ball.y = h * .45; ball.r = w <= 820 ? 35 : 42; } },
    draw(gl, dt, t) {
      const { w, h, iw, ih } = L, [px, py] = this.at(), head = L.at(.5, .36), over = py > L.at(0, .03)[1] && Math.abs(px - head[0]) < iw * (.24 + .3 * clamp((py - L.y) / ih));
      // hands on: brush the fur
      if (last && (touch ? pointer.down : true) && !ball.held) { const dx = px - last[0], dy = py - last[1], l = Math.hypot(dx, dy); if (l > .6 && l < 260 && over) { const q = Math.min(1, l / 16) / l; nap.bind(); P.stroke.use({ u_ab: [last[0], last[1], px, py], u_r: [w, h], u_v: [dx * q, dy * q, touch ? 46 : 58] }); P.full.draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); love = Math.min(1.6, love + l * .0016); const side = px < w / 2 ? eL : eR; side.v += dx * .010; if ((purr -= l) < 0) { purr = 420; sound('snore'); } } }
      last = [px, py]; love = damp(love, 0, .42, dt); boop = damp(boop, 0, 2.2, dt);
      nap.bind(); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.blendColor(0, 0, 0, 0); const keep = Math.exp(-dt * .55); gl.blendColor(keep, keep, keep, keep); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); P.fade.use(); P.full.draw(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // eyes: the ball wins, then you, then sleep
      const moving = ball.held || Math.hypot(ball.vx, ball.vy) > 26, still = t - pointer.at; if (moving) awake = 3.2; else awake = Math.max(0, awake - dt); sleepy = still < 5 || awake ? 0 : sleepy + dt;
      const [tx, ty] = awake ? [ball.x, ball.y] : still < 5 ? [px, py] : [head[0] + Math.sin(t * .3) * 200, h]; lx.to = clamp((tx - head[0]) / (iw * .33), -1, 1); ly.to = clamp((ty - head[1]) / (ih * .52), -1, 1); lx.step(dt); ly.step(dt);
      const asleep = sleepy > 3 && !love; zz.classList.toggle('on', asleep); blink -= dt; if (blink < 0) blink = rand(2.5, 6); const bl = blink < .17 ? Math.sin(blink / .17 * Math.PI) : 0;
      lid.to = awake ? .04 : asleep ? 1 : love > .25 ? .70 + Math.min(.3, love * .3) : .50 + .05 * Math.sin(t * .7) - ly.x * .06; low.to = love > .25 ? .55 : awake ? 0 : .14; big.to = awake ? 1.17 : 1; lid.step(dt); low.step(dt); big.step(dt); tng.to = love > .45 || awake > 1.2 ? 1 : asleep ? .30 : 0; tng.step(dt); sq.to = 0; sq.step(dt);
      eL.to = Math.sin(t * .9) * .018 + (awake ? .13 : 0) - lx.x * .03; eR.to = -Math.sin(t * .9 + .6) * .018 - (awake ? .13 : 0) - lx.x * .03; if (Math.random() < dt * .09) eL.v += 1.5; if (Math.random() < dt * .09) eR.v -= 1.5; eL.step(dt); eR.step(dt);
      // draw
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const br = (Math.sin(t * (asleep ? 1.1 : 1.6)) * .5 + .5) * -ih * .011 + sq.x * ih, R = [w, h], none = [0, 0, 0, 1];
      EYES.forEach(([u, v], i) => { const [x, y] = L.at(u, v), r = ER * iw, yy = y + br * .64; P.eye.use({ u_box: [x - r, yy - r, x + r, yy + r], u_rot: none, u_r: R, u_br: 0, u_look: [lx.x, ly.x], u_lid: clamp(Math.max(lid.x, bl * 1.02)), u_low: clamp(low.x), u_big: big.x, u_side: i ? -1 : 1 }); P.q.draw(); });
      const fur = (tex, b, rot, k, flip, flat, brr = br) => { P.fur.use({ u_tex: tex, u_nap: k[0] ? nap.tex : P.none, u_box: b, u_rot: rot, u_r: R, u_br: brr, u_k: k, u_flip: flip ? 1 : 0, u_t: t, u_flat: flat || [0, 0, 0, 0] }); P.q.draw(); };
      fur(P.body, [L.x, L.y, L.x + iw, L.y + ih], none, [.0125, .0125 * iw / ih], 0);
      if (tng.x > .02) { const s = clamp(tng.x, 0, 1.25), [x0, y0] = L.at(.46, .565), [x1, y1] = L.at(.54, .565 + .15 * (.35 + .65 * s)), yy = br * .5; fur(P.tongue, [x0, y0 + yy, x1, y1 + yy], [w / 2, y0, Math.sin(t * 9) * .02 * love, 0], [0, 0], 0, null, 0); }
      for (const [e, f] of [[eL, 1], [eR, 0]]) { const a = f ? 1 - EAR[2] : EAR[0], b = f ? 1 - EAR[0] : EAR[2], bx = [...L.at(a, EAR[1]), ...L.at(b, EAR[3])], pv = L.at(f ? 1 - PIV[0] : PIV[0], PIV[1]); bx[1] += br * .8; bx[3] += br * .8; pv[1] += br * .8; const sh = iw * .009; fur(P.ear, [bx[0] + (f ? sh : -sh), bx[1] + sh, bx[2] + (f ? sh : -sh), bx[3] + sh * 1.4], [pv[0], pv[1], e.x, 0], [0, 0], f, [.05, .10, .42, .38], 0); fur(P.ear, bx, [pv[0], pv[1], e.x, 0], [.030, .019], f, null, 0); }
      const z = L.at(.60, .12); zz.style.transform = `translate(${z[0]}px,${z[1]}px)`;
    },
  });

  /* ---------- the ball ---------- */
  const be = $('#ball'); ball = { x: innerWidth * .8, y: 200, vx: 0, vy: 0, r: 40, a: 0, held: false, seen: false }; let grab = null, trail = [];
  be.addEventListener('pointerdown', e => { const [x, y] = st.at(e.clientX, e.clientY); grab = [x - ball.x, y - ball.y]; ball.held = true; trail = []; be.setPointerCapture(e.pointerId); sound('squeak'); });
  be.addEventListener('pointermove', e => { if (!ball.held) return; const [x, y] = st.at(e.clientX, e.clientY); ball.x = clamp(x - grab[0], ball.r, L.w - ball.r); ball.y = clamp(y - grab[1], ball.r, L.h - ball.r); trail.push([clock.t, ball.x, ball.y]); trail = trail.filter(p => clock.t - p[0] < .1); });
  const drop = () => { if (!ball.held) return; ball.held = false; const a = trail[0], b = trail.at(-1), d = a && b ? Math.max(.016, b[0] - a[0]) : 1; ball.vx = a ? clamp((b[1] - a[1]) / d, -2600, 2600) : rand(-700, 700); ball.vy = a ? clamp((b[2] - a[2]) / d, -2600, 2600) : -900; if (Math.hypot(ball.vx, ball.vy) < 60) { ball.vx = rand(-620, 620); ball.vy = -760; } };
  be.addEventListener('pointerup', drop); be.addEventListener('pointercancel', drop); be.addEventListener('click', e => { if (e.detail === 0) { ball.vx = rand(-900, 900); ball.vy = -1100; } });
  tick(dt => {
    if (!st.on || !L.w) return; if (!ball.held) {
      ball.vy += 1900 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; const fl = L.h - ball.r - 6; if (ball.y > fl) { if (ball.vy > 90) sound('tock'); ball.y = fl; ball.vy *= -.66; ball.vx *= .86; if (Math.abs(ball.vy) < 60) ball.vy = 0; } if (ball.y < ball.r && ball.vy < 0) { ball.y = ball.r; ball.vy *= -.6; } if (ball.x < ball.r || ball.x > L.w - ball.r) { ball.x = clamp(ball.x, ball.r, L.w - ball.r); ball.vx *= -.72; sound('tock'); }
      // boop
      const [nx, ny] = L.at?.(.5, .50) || [0, 0], dx = ball.x - nx, dy = ball.y - ny, d = Math.hypot(dx, dy), rr = ball.r + L.iw * .045; if (d < rr && d > 0 && dx * ball.vx + dy * ball.vy < 0) { const ux = dx / d, uy = dy / d, v = ball.vx * ux + ball.vy * uy; ball.vx -= 1.75 * v * ux; ball.vy -= 1.75 * v * uy; ball.x = nx + ux * rr; ball.y = ny + uy * rr; if (Math.abs(v) > 120) { sq.v += .35; eL.v += 3; eR.v -= 3; blink = .17; sound('boof'); buzz(15); bus.emit('boop'); } }
    } ball.a += ball.vx * dt / ball.r; be.style.transform = `translate(${ball.x - ball.r}px,${ball.y - ball.r}px) rotate(${ball.a}rad)`;
  });

  /* ---------- a wet nose went over the logo ---------- */
  const logo = $('#smudge'), wet = $('#wet-m'); let smear = 0, on = false; logo.addEventListener('pointermove', e => { smear = Math.min(70, smear + Math.hypot(e.movementX, e.movementY) * .9); if (!on) { on = true; const off = tick(dt => { smear = damp(smear, 0, 1.5, dt); wet.setAttribute('scale', smear.toFixed(1)); if (smear < .3) { wet.setAttribute('scale', 0); on = false; off(); } }); } });
  return { st, eat: () => treat(() => { const [x, y] = L.at(.5, .56), r = box.getBoundingClientRect(); return [x + r.left, y + r.top]; }, () => { love = 1.2; }) };
}

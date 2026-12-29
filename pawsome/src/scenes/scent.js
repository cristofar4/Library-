// Eau de Toilette: a perfume advert for noses. The smoke is a real little fluid, so you can stir it, and she breathes it in.
// The bottle is baked glass: two maps say where each ray of light ends up, so whatever is behind it bends through it.
import { $, $$, Spring, Stage, calm, clamp, clock, damp, ease, el, lerp, pointer, rand, seen, smooth, touch, tween, view } from '../lib/core.js';
import { FULL, full, image, place, program, target, texture } from '../lib/gl.js';
import { Dog } from '../lib/dog.js';
import { Smoke } from '../lib/smoke.js';
import { buzz, sound } from '../lib/play.js';
import { scents } from '../data/scents.js';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
/** the baked map of the glass, from 8 bits back to a smooth surface */
const BEND = `in vec2 v; out vec4 o; uniform sampler2D u_t; vec2 rd(int k){ ivec2 s=textureSize(u_t,0),q=ivec2(s.x/2,s.y),c=ivec2(v*vec2(q)); vec2 a=texelFetch(u_t,c+ivec2(k*q.x,0),0).rg,m=vec2(0.),w=vec2(0.); for(int y=-3;y<=3;y++) for(int x=-3;x<=3;x++){ ivec2 e=clamp(c+ivec2(x,y),ivec2(0),q-1); vec2 b=texelFetch(u_t,e+ivec2(k*q.x,0),0).rg,g=step(abs(b-a),vec2(2.600/255.))*exp(-float(x*x+y*y)/9.); m+=b*g; w+=g; } m=(m/w*255.-128.)/127.; return sign(m)*m*m*2.400; } void main(){ o=vec4(rd(0),rd(1)); }`;
const AD = `in vec2 v; out vec4 o;
uniform vec2 u_box; uniform sampler2D u_dog; uniform sampler2D u_nrm; uniform sampler2D u_ink; uniform sampler2D u_t0; uniform sampler2D u_t1; uniform sampler2D u_glass; uniform sampler2D u_bend; uniform sampler2D u_gold; uniform sampler2D u_bone; uniform sampler2D u_tag;
uniform vec3 u_c; uniform vec3 u_liq; uniform vec3 u_b0; uniform vec3 u_b1; uniform vec3 u_light; uniform vec4 u_spot; uniform float u_k; uniform float u_t; uniform vec4 u_flask; uniform vec4 u_cap; uniform vec3 u_level; uniform vec2 u_fade; uniform vec4 u_face; uniform float u_fire;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float reach(vec2 p){ vec2 d=u_light.xy-p; return 1./(1.+dot(d,d)/(u_spot.w*u_spot.w)); }
vec3 wall(vec2 p){ vec2 q=(p-u_spot.xy)/u_spot.z; vec3 c=u_b0+u_b1*(exp(-dot(q,q))*1.15+.55*reach(p)*reach(p)); float d=p.y-u_flask.y; c*=1.-.62*smoothstep(-6.,70.,d); vec2 e=vec2(p.x-u_flask.x,d-4.)/(u_flask.z*vec2(.95,.20)); return c+u_liq*exp(-dot(e,e))*.42; }
vec3 scene(vec2 p){
  vec2 uv=vec2(p.x/u_box.x,1.-p.y/u_box.y),e=1.6/vec2(textureSize(u_ink,0)); vec3 c=wall(p); vec4 s=texture(u_ink,uv); float R=reach(p);
  vec2 g=vec2(texture(u_ink,uv+vec2(e.x,0)).a-texture(u_ink,uv-vec2(e.x,0)).a,texture(u_ink,uv-vec2(0,e.y)).a-texture(u_ink,uv+vec2(0,e.y)).a); vec3 N=normalize(vec3(-g*2.600,1.)),L=normalize(vec3(u_light.xy-p,u_light.z));
  vec2 to=(u_light.xy-p)/u_box*vec2(1.,-1.); to*=min(1.,130./max(1.,length((u_light.xy-p)))); float sh=0.; for(int i=1;i<6;i++) sh+=textureLod(u_ink,uv+to*float(i)*.17,.6+float(i)*.62).a; float d=exp(-sh*.46)*(.55+.45*max(dot(N,L),0.)); vec3 hue=s.rgb/max(s.a,.001),sm=hue*(.22+(1.350*R+.55)*d)+vec3(.30)*d*d*R*(1.-exp(-s.a*.7)); float back=1.-exp(-s.a*1.300);
  c=mix(c,sm,back*.92);
  float a=texture(u_t0,vec2(uv.x,1.-uv.y)).a*(1.-smoothstep(0.,.22,u_k)),k=n(mat2(.8,.6,-.6,.8)*p/24.)*.50+n(mat2(.5,.87,-.87,.5)*p/9.)*.30+n(mat2(.96,-.28,.28,.96)*p/3.6)*.20,b=texture(u_t1,vec2(uv.x,1.-uv.y)).a*smoothstep(k-.16,k+.16,u_k*1.340-.17); c=mix(c,vec3(1.,.975,.93)*(.74+.42*R),max(a,b)*(1.-back*.30));
  vec4 D=texture(u_dog,uv); if(D.a>.004){
    vec3 m=texture(u_nrm,uv).rgb,A=D.rgb/D.a; vec2 q=m.rg*2.-1.; vec3 M=vec3(q,sqrt(max(.02,1.-dot(q,q)))); float y=dot(A,vec3(.3,.59,.11)); A=mix(A,u_c*(.05+y*1.900),m.b);
    float K=max(dot(M,L),0.); K=K*.86+.14*max(M.z,0.); vec3 near=textureLod(u_ink,uv,4.5).rgb; float rim=pow(clamp(dot(M.xy,vec2(.93,-.30)),0.,1.),2.2),lo=1.-smoothstep(u_fade.x,u_fade.y,p.y);
    vec3 col=A*(u_b1*.62+.10+vec3(1.,.96,.91)*(.20+1.420*K)*(.18+R*1.050)+near*.46*(.5+.5*K))+(A*.72+.04)*rim*(u_c*.70+.16); col=mix(col,1.-exp(-col*1.150),.72); c=c*(1.-D.a*lo)+col*D.a*lo;
  }
  vec2 q=(p-u_face.xy)/u_face.z; float front=(1.-exp(-s.a*.82))*(1.-u_face.w*exp(-dot(q,q))); return mix(c,sm*1.05,front*.66);
}
vec4 tile(float i,vec2 m){ return texture(u_glass,vec2((i+m.x)/5.,m.y)); }
vec4 gold(vec2 q){ vec4 g=texture(u_gold,vec2((q.x+.8)/1.6,(1.913-q.y)/2.)); vec2 c=q-vec2(u_cap.x,1.860+u_cap.y); float s=sin(u_cap.z),k=cos(u_cap.z); c=vec2(k*c.x+s*c.y,-s*c.x+k*c.y); vec2 b=vec2(c.x/1.020+.5,.5-c.y/.680); if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){ vec2 f=vec2(mod(u_cap.w,4.),floor(u_cap.w/4.)); vec4 z=texture(u_bone,(f+clamp(b,.006,.994))/4.); g=g*(1.-z.a)+z; } return g; }
void main(){
  vec2 p=vec2(v.x,1.-v.y)*u_box,q=(p-u_flask.xy)/u_flask.z; q.y=-q.y; float mir=0.; vec2 q0=q; if(q.y<0.){ mir=-q.y; q.y=-q.y*1.040; }
  float s=sin(u_flask.w),k=cos(u_flask.w); q=vec2(k*q.x+s*q.y,-s*q.x+k*q.y); vec2 m=vec2((q.x+.8)/1.6,(1.913-q.y)/2.); vec3 c; bool in_=m.x>.004&&m.x<.996&&m.y>.004&&m.y<.996; float on=in_?tile(4.,m).r:0.,R=reach(p),face=1.; if(mir>0.) face=exp(-mir*6.)*.34;
  if(on<.996||mir>0.) c=scene(p);
  if(on>.004){
    float lv=u_level.x+q.x*u_level.y+sin(q.x*7.+u_t*8.)*u_level.z,w=smoothstep(-.007,.007,lv-q.y),T=mix(tile(2.,m).r,tile(1.,m).r,w),room=1.-tile(3.,m).r,th=room*w; vec4 b=texture(u_bend,m); vec2 d=mix(b.zw,b.xy,w); vec3 G;
    if(mir>0.) G=u_liq*th*.55; else { G=scene(p+vec2(d.x,-d.y)*u_flask.z)*T; G*=exp(-(1.-u_liq)*th*1.500); G+=u_liq*th*(.13+.42*R+.16*smoothstep(1.2,.2,q.y)); }
    float x=clamp((u_light.x-u_flask.x)/260.,-1.,1.); vec3 l=tile(0.,m).rgb; l=l*l*1.25; G+=(1.-T)*(u_c*.10*(.4+R)+.012)+l.r*(.42-.38*x)*vec3(1.,.97,.93)*1.300+l.g*(.42+.38*x)*mix(vec3(1.),u_c,.35)*1.300+l.b*mix(vec3(.8),u_c,.4);
    float sf=room*smoothstep(-.004,.004,q.y-lv)*(1.-smoothstep(.020,.052,q.y-lv)); G=mix(G,u_liq*.9+.30,sf*.42);
    vec2 z=vec2(q.x*(1.+.10*q.x*q.x)/.860+.5,(.930-q.y)/.430); if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.) G=mix(G,vec3(1.,.97,.90)*(.62+.55*R),texture(u_tag,z).a*.95);
    c=mix(c,G,on*face);
  }
  if(q.x>-.79&&q.x<.79&&q.y<3.2){ vec4 g=gold(q); g.rgb=(g.rgb+g.a*vec3(.170,.105,.028))*mix(vec3(1.),u_c+.35,.20)*(.62+.62*R); c=c*(1.-g.a*face)+g.rgb*face; }
  vec2 j=(p-vec2(u_flask.x,u_flask.y-1.740*u_flask.z))/(u_flask.z*.34); c+=u_c*u_fire*exp(-dot(j,j))*.8;
  vec2 vg=v-.5; c*=1.-dot(vg,vg)*.42; c+=(h(p+u_t)-.5)*.020; o=vec4(c,1.);
}`;

export function scent() {
  const sec = $('#scent'); if (!sec) return; const row = $('#sc-row'), text = $('#sc-text'), hit = $('#sc-flask'), bless = $('#sc-bless'), dog = new Dog('model'), L = {}, S = { i: 0 };
  const now = { c: hex(scents[0].c), l: hex(scents[0].l), b0: hex(scents[0].b[0]), b1: hex(scents[0].b[1]) }, want = { c: now.c, l: now.l, b0: now.b0, b1: now.b1 }, light = { x: new Spring(0, 60, 13), y: new Spring(0, 60, 13) };
  const cap = { y: 0, v: 0, x: 0, spin: 0, w: 0, a: new Spring(0, 90, 7), up: false }, rock = new Spring(0, 190, 7), slosh = new Spring(0, 62, 2.1), hx = new Spring(0, 130, 12), hy = new Spring(0, 130, 12); let smoke = null, k = 1, fire = 0, lid = 0, act = { t: -9, no: 0 }, quake = 0, glad = 0, last = null, still = 0;

  /* ---------- where everything stands ---------- */
  function layout(w, h) {
    const small = w <= 820 || w < h, U = small ? clamp(Math.min(w * .262, h * .150), 82, 170) : clamp(Math.min(h * .195, w * .115), 96, 230), by = h - (small ? 132 : h * .110), fx = small ? Math.max(16 + U * .74, w * .245) : w * .550, dh = small ? Math.min(h * .535, w * 1.050) : Math.min(h * .870, w * .46), nx = fx + U * (small ? .06 : .16), ny = by - U * (small ? 2.300 : 2.120);
    Object.assign(L, { w, h, small, U, by, fx, dh, dx: nx - .115 * dh * dog.asp, dy: Math.max(small ? 96 : 66, ny - .43 * dh) }); L.top = L.dy + dh * .058; hit.style.cssText = `width:${U * 1.36}px;height:${U * 2.1}px;transform:translate(${fx - U * .68}px,${by - U * 2.06}px)`;
  }
  /** the name, as big as the page allows, on its own see-through sheet */
  function word(c, i) {
    const { w, h, small } = L, r = c.width / w, x = c.getContext('2d'), t = scents[i].name; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; const W = small ? w - 34 : L.fx - L.U * .80 - Math.max(24, w * .052), F = f => { x.font = `500 ${f}px Voice, serif`; }; F(100);
    const m = Math.max(...t.map(s => x.measureText(s).width)), f = Math.min(small ? (L.top - 76) / (.76 + (t.length - 1) * .84) : h * .300, W / m * 100), y = small ? (t.length > 1 ? L.top - f * .84 : Math.min(L.top, 92 + f * .8)) : Math.max(90, h * .16) + f * .72; F(f); x.textBaseline = 'alphabetic'; t.forEach((s, j) => x.fillText(s, small ? 15 : Math.max(24, w * .052), y + j * f * .84)); return c;
  }
  function tag(c, i) { const x = c.getContext('2d'), t = scents[i].name.join(' '); x.clearRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 25px Text, sans-serif'; x.letterSpacing = '7px'; x.fillText('PAWSOME', 259, 48); x.letterSpacing = '0px'; let f = 92; do { x.font = `500 ${f}px Voice, serif`; f -= 4; } while (x.measureText(t).width > 470); x.fillText(t, 256, 146); x.font = '600 21px Text, sans-serif'; x.fillText('100 ml. Not for cats.', 256, 205); return c; }

  /* ---------- the stage ---------- */
  const st = new Stage($('#sc-gl'), {
    dpr: touch ? 1.5 : 1.6, px: 2.1e6,
    load: async () => { const I = n => image(`./img/scent/${n}.webp`), r = await Promise.all([I('glass'), I('bend'), I('gold'), I('bone'), I('light'), dog.load(), document.fonts?.load('500 60px Voice').catch(() => 0)]); return { glass: r[0], bend: r[1], gold: r[2], bone: r[3], light: r[4] }; },
    init(gl) {
      if (!gl.half) throw Error('no float targets'); const D = this.data, q = this.quad = full(gl); dog.init(gl); this.nrm = texture(gl, D.light); this.skin = dog.tex; this.ad = program(gl, FULL, AD); this.tx = { glass: texture(gl, D.glass), gold: texture(gl, D.gold), bone: texture(gl, D.bone) };
      const b = this.bend = target(gl, D.bend.width / 2, D.bend.height, { float: true }), p = program(gl, FULL, BEND), raw = texture(gl, D.bend, { mip: false }); gl.disable(gl.BLEND); b.bind(); p.use({ u_t: raw }); q.draw(); gl.enable(gl.BLEND); gl.deleteTexture(raw);
      smoke = this.smoke = new Smoke(gl); this.lc = el('canvas'); this.lc.width = 512; this.lc.height = 256; this.tag = texture(gl, tag(this.lc, S.i));
    },
    size(w, h) {
      const gl = this.gl, W = this.c.width, H = this.c.height; if (w !== smoke.w || h !== smoke.h) smoke.size(w, h); this.A?.free(); this.B?.free(); this.A = target(gl, W, H); this.B = target(gl, W * .5, H * .5); layout(w, h);
      this.wc = [el('canvas'), el('canvas')]; this.wc.forEach(c => { c.width = Math.round(w * Math.min(2, this.k * 1.15)); c.height = Math.round(c.width * h / w); }); this.w0 && gl.deleteTexture(this.w0); this.w1 && gl.deleteTexture(this.w1); this.w0 = texture(gl, word(this.wc[0], S.i)); this.w1 = texture(gl, word(this.wc[1], S.i)); light.x.set(L.fx + L.U * 1.2); light.y.set(L.by - L.U * 2.2);
    },
    draw(gl, dt, t) {
      if (!L.w) return; for (const n of ['c', 'l', 'b0', 'b1']) now[n] = now[n].map((x, i) => damp(x, want[n][i], 3.4, dt)); const T = t - act.t, no = act.no, { U } = L;
      // the bone jumps, turns in the air and lands on its nozzle again
      if (cap.up) { cap.v -= 15 * dt; cap.y += cap.v * dt; cap.spin += cap.w * dt; if (cap.y <= 0) { cap.y = 0; if (cap.v < -1.4) { cap.v *= -.30; cap.w *= .3; rock.v += rand(-.5, .5); sound('tock'); buzz(6); } else { cap.up = false; cap.v = 0; } } } else cap.spin = damp(cap.spin, Math.round(cap.spin / Math.PI) * Math.PI, 9, dt);
      cap.a.to = cap.up ? cap.a.to : 0; cap.a.step(dt); rock.step(dt); slosh.step(dt); fire = damp(fire, 0, 7, dt); quake = damp(quake, 0, 5, dt); if (k < 1) k = Math.min(1, k + dt / 1.5);
      const mouth = [L.fx + rock.x * -1.7 * U, L.by - 1.74 * U]; if (T > .05 && T < .52) { const far = U * smooth(.05, .30, T) * 1.500, big = act.big ? 1.3 : 1; for (let i = 0; i < 4; i++) { const r = i ? Math.sqrt(Math.random()) : 0, a = -Math.PI / 2 + .40 + rand(-.42, .42) * (.4 + r), v = rand(420, 700) * (1 - r * .55) * U / 108, d = 5 + far * r; smoke.jet(mouth[0] + Math.cos(a) * d, mouth[1] - 4 + Math.sin(a) * d, Math.cos(a) * v, Math.sin(a) * v, now.c, (i ? 15 : 30) * big * dt, U * (.12 + .16 * r), U * (.09 + .13 * r)); } fire = Math.max(fire, .7); }
      else if (T > 1.2 && !calm) smoke.jet(mouth[0], mouth[1] - 7, Math.sin(t * 1.9) * 26, -74 - 18 * Math.sin(t * .8), now.c, 7 * dt, U * .10, U * .055);
      // her nose: it finds the bottle or your finger, sniffs in little pulls, and then her eyes fall shut
      const N = dog.point(.105, .435), nose = [L.dx + N[0] * L.dh, L.dy + N[1] * L.dh], hot = clock.t - pointer.at < 2.6 && S.over, at = hot ? st.at() : [L.fx, L.by - U * 1.6], idle = [Math.sin(t * .31) * .35 - .2, Math.sin(t * .23 + 1) * .3 + .1], q = T < 3.4 || hot ? 1 : 0, look = [lerp(idle[0], clamp((at[0] - nose[0]) / (L.dh * .55), -1, 1), q), lerp(idle[1], clamp((at[1] - nose[1]) / (L.dh * .5), -1, 1), q)];
      const sniff = Math.max(smooth(.42, .55, T) * (1 - smooth(no ? .95 : 1.35, no ? 1.05 : 1.6, T)), glad > .35 ? smooth(.35, .6, glad) : 0), pull = sniff * Math.max(0, Math.sin(t * 31)); let ears = sniff * .4, tilt = sniff * -.02, X = 0, Y = 0, shut = 0;
      if (!no) { const e = smooth(1.45, 1.75, T) * (1 - smooth(3.0, 3.5, T)), g = Math.max(e, smooth(.75, 1, glad)); shut = g; Y = -.016 * g; tilt -= .055 * g; ears += .8 * g; }
      else { const u = smooth(.95, 1.12, T) * (1 - smooth(2.9, 3.4, T)), i = smooth(1.45, 1.9, T) * (1 - smooth(1.98, 2.02, T)), o = smooth(1.98, 2.03, T) * (1 - smooth(2.12, 2.6, T)); X = .034 * u + .012 * i - .085 * o; Y = -.02 * i + .055 * o; tilt += .09 * u - .10 * i + .02 * o; ears += -2.2 * u - 1.5 * i; shut = Math.max(i, o, smooth(2.05, 2.1, T) * (1 - smooth(2.5, 2.8, T))); if (T > 2.75 && T < 3.6) tilt += Math.sin(T * 34) * .07 * (1 - smooth(3.1, 3.6, T)); if (u > .1 && i < .1) { look[0] = .9; look[1] = -.4; } if (T > 1.99 && !act.done) atchoo(nose); }
      hx.to = X; hy.to = Y - pull * .004; lid = damp(lid, shut, 13, dt); dog.lid = lid; dog.live(dt, t, { look, tilt, hx: hx.step(dt), hy: hy.step(dt), ears }); const J = dog.j.nose; J.sy = 1 + pull * .10; J.sx = 1 + pull * .07; J.y = -pull * .006; glad = damp(glad, 0, .55, dt);
      // the air
      smoke.well = sniff > .02 ? [nose[0] - U * .04, nose[1], U * .36, -pull * 46] : [nose[0], nose[1], 30, 0]; smoke.wind = [0, clamp(view.v * .9, -900, 900)]; const busy = T < 5 || hot || clock.t - still < 3; if (!calm || busy) smoke.step(calm ? dt * .6 : dt, k < 1 ? .30 : .13);
      // light goes where you go
      light.x.to = hot ? at[0] : L.fx + U * (1.15 + .5 * Math.sin(t * .5)); light.y.to = hot ? at[1] - 20 : L.by - U * (2.1 + .3 * Math.cos(t * .37)); light.x.step(dt); light.y.step(dt);
      const M = place(L.w, L.h, L.dx, L.dy, L.dh); for (const [to, tex] of [[this.A, this.skin], [this.B, this.nrm]]) { to.bind(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); dog.tex = tex; dog.draw(M); } dog.tex = this.skin;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.disable(gl.BLEND); const f = ((Math.round(cap.spin / Math.PI * 16) % 16) + 16) % 16, qx = quake * rand(-7, 7), qy = quake * rand(-7, 7);
      this.ad.use({ u_box: [L.w, L.h], u_dog: this.A.tex, u_nrm: this.B.tex, u_ink: smoke.s0.tex, u_t0: this.w0, u_t1: this.w1, u_glass: this.tx.glass, u_bend: this.bend.tex, u_gold: this.tx.gold, u_bone: this.tx.bone, u_tag: this.tag, u_c: now.c, u_liq: now.l, u_b0: now.b0, u_b1: now.b1, u_light: [light.x.x, light.y.x, L.small ? 135 : 200], u_spot: [L.small ? L.w * .62 : L.w * .66, L.dy + L.dh * .36, L.dh * .62, L.dh * .60], u_k: k, u_t: t % 100, u_flask: [L.fx + qx, L.by + qy * .3, U, rock.x], u_cap: [cap.x, cap.y, cap.a.x, f], u_level: [1.03, slosh.x, clamp(Math.abs(slosh.v) * .006, 0, .02)], u_fade: [L.dy + L.dh * .60, L.dy + L.dh * .86], u_face: [L.dx + L.dh * .30, L.dy + L.dh * .24, L.dh * .30, .72], u_fire: fire });
      this.quad.draw(); gl.enable(gl.BLEND);
    },
  });

  /* ---------- what you can do ---------- */
  function spray(big) { act = { t: clock.t, no: scents[S.i].no, big }; hit.classList.add('used'); cap.up = true; cap.v = 3.9; cap.w = Math.PI * rand(5, 7) * (Math.random() < .5 ? -1 : 1); cap.a.v += rand(-3, 3); rock.v += rand(1.2, 1.8) * (Math.random() < .5 ? -1 : 1); slosh.v += rand(-3, 3); still = clock.t; sound('spray'); buzz([10, 30, 26]); }
  function atchoo([x, y]) { act.done = 1; quake = 1; sound('sneeze'); buzz([30, 20, 70]); for (let i = 0; i < 5; i++) smoke.puff(x - 6 - i * 4, y + 10 + i * 8, -1500 + i * 60, 520 - i * 260, [1, 1, 1], .16, 60 + i * 12, 700, 16); rock.v -= 3.4; slosh.v += 7; bless.style.transform = `translate(${clamp(x + L.dh * .10, 16, L.w - 190)}px,${y + L.dh * .19}px)`; bless.classList.remove('on'); void bless.offsetWidth; bless.classList.add('on'); }
  function pickScent(i, quiet) {
    if (i === S.i) return spray(); const o = scents[S.i], n = scents[i]; S.i = i; if (st.ready) { const gl = st.gl; [st.w0, st.w1] = [st.w1, st.w0]; [st.wc[0], st.wc[1]] = [st.wc[1], st.wc[0]]; gl.deleteTexture(st.w1); st.w1 = texture(gl, word(st.wc[1], i)); gl.deleteTexture(st.tag); st.tag = texture(gl, tag(st.lc, i)); k = calm ? 1 : 0; if (!calm) { smoke.stamp(st.w0, hex(o.c).map(v => v * .5 + .5), 1.1); const W = L.small ? L.w : L.w * .45; for (let j = 0; j < 7; j++) smoke.puff(rand(.05, .95) * W, (L.small ? 130 : L.h * .3) + rand(-40, 90), rand(-260, 260), rand(-60, 240), hex(o.c), .001, 60, 90); } }
    want.c = hex(n.c); want.l = hex(n.l); want.b0 = hex(n.b[0]); want.b1 = hex(n.b[1]); sec.style.setProperty('--c', n.c); drops.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    const p = $('.sc-line', text), dd = $$('dd', text); $('h2', text).textContent = n.name.join(' '); [[p, n.line], ...dd.map((e, j) => [e, n.notes[j]])].forEach(([e, s], j) => { e.textContent = s; e.style.setProperty('--i', j); e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); }); if (!quiet) spray(1);
  }
  const drops = scents.map((s, i) => { const b = el('button', 'sc-drop', '<i></i>'); b.type = 'button'; b.style.setProperty('--c', s.c); b.setAttribute('aria-label', s.name.join(' ')); b.setAttribute('aria-pressed', i === 0); b.addEventListener('click', () => pickScent(i)); row.append(b); return b; }); text.setAttribute('aria-live', 'polite');
  hit.addEventListener('click', () => spray());
  // stir with one finger, sideways or round and round; a tap leaves a cloud
  const spot = e => { const r = sec.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, free = e => !e.target.closest('button');
  sec.addEventListener('pointerdown', e => { S.over = true; if (!smoke || !free(e)) return; const [x, y] = last = spot(e); still = clock.t; smoke.puff(x, y, rand(-30, 30), -60, now.c, .95, L.U * .42, 430, L.U * .34); sound('puff'); buzz(8); whiff(x, y, .8); });
  sec.addEventListener('pointermove', e => { S.over = true; if (!smoke || !L.w) return; const [x, y] = spot(e); if (last) { const dx = x - last[0], dy = y - last[1], d = Math.hypot(dx, dy), n = Math.min(6, Math.ceil(d / 22)); if (d > 1.5) { still = clock.t; for (let i = 0; i < n; i++) smoke.puff(last[0] + dx * (i + 1) / n, last[1] + dy * (i + 1) / n, dx * 9 / n, dy * 9 / n, now.c, clamp(d / 26, .05, .30) / n * (e.pointerType === 'touch' ? 2 : 1), L.U * .30, 0, L.U * .20); whiff(x, y, .05); } } last = [x, y]; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) sec.addEventListener(n, () => { last = null; if (n !== 'pointerup' || touch) S.over = clock.t - pointer.at < .2 && n === 'pointerup'; });
  /** smoke near her nose makes her happy, unless it is shampoo */
  function whiff(x, y, v) { const N = dog.point(.105, .435), d = Math.hypot(x - L.dx - N[0] * L.dh, y - L.dy - N[1] * L.dh); if (d > L.dh * .34) return; if (scents[S.i].no) { if (clock.t - act.t > 3.6) act = { t: clock.t - .4, no: 1 }; } else glad = Math.min(1.25, glad + v * (1 - d / (L.dh * .34)) * 1.6); }
  seen(sec, () => { if (calm) return; const go = () => (st.ready ? setTimeout(() => clock.t - act.t > 2 && (spray(1), hit.classList.remove('used')), 350) : setTimeout(go, 200)); go(); }, { at: .5 });
  return { st, L, S, spray, pick: pickScent, dog, get smoke() { return smoke; }, get age() { return clock.t - act.t; } };
}

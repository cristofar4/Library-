// Cut paper: engravings on card with a white die-cut edge, bevelled rim, soft drop shadow, a little line boil.
// World frame: at z = 0 the screen is always 10 units tall.
import * as T from '../../vendor/three.module.min.js';
export const DIST = 5 / Math.tan((15 * Math.PI) / 180);
export const col = (h) => {
  const n = parseInt(h.slice(1), 16);
  return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const NOISE = `float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;

// shared by everything in a scene: light, darkness, boil
export const world = () => ({
  uStep: { value: 0 },
  uAmb: { value: new T.Vector3(1, 1, 1) },
  uTorch: { value: new T.Vector4(0, 0, 1, 0) },
  uTorchC: { value: new T.Vector3(1, 0.93, 0.74) },
  uLightDir: { value: new T.Vector2(0.55, -0.85) },
});

const VS = `uniform float uCurl,uSway,uTime,uFreq; out vec2 vUv; out vec3 vW; out float vL; uniform vec2 uSize; uniform float uPad;
void main(){ vec2 k=(uv-.5)*uPad+.5; vUv=k; vec3 p=position; p.xy*=uPad; float a=(k.x-.5)*uCurl; float sl=0.; if(abs(uCurl)>.001){float R=uSize.x/uCurl; p.x=sin(a)*R; p.z+=(cos(a)-1.)*R; sl=-sin(a);} 
 float f=sin(k.x*3.1+k.y*2.3+uTime*uFreq); p.z+=f*uSway; sl+=cos(k.x*3.1+k.y*2.3+uTime*uFreq)*uSway*2.; vec3 n=normalize(normalMatrix*vec3(sl,0.,1.)); vL=n.x*-.42+n.y*.35+n.z*.83; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FACE = `precision highp float; uniform sampler2D map; uniform vec3 uInk,uPaper,uF1,uF2,uAmb,uTorchC,uFog; uniform vec4 uTorch; uniform float uMode,uStep,uBoil,uAlpha,uReg,uFogA,uGlow,uBright,uLin; uniform vec2 uPx,uGrad; in vec2 vUv; in vec3 vW; in float vL; out vec4 o; ${NOISE}
vec3 lit(vec3 c){ if(uTorch.w>0.){ float d=length((vW.xy-uTorch.xy)); float f=smoothstep(uTorch.z,uTorch.z*.52,d)*.86+smoothstep(uTorch.z*1.5,0.,d)*.22; c=c*(uAmb+uTorchC*f*uTorch.w); } else c*=uAmb; return c; }
void main(){ vec2 u=vUv; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)discard; 
 u+=(vec2(noise(vUv*9.+uStep*7.7),noise(vUv*9.+31.+uStep*5.3))-.5)*uBoil*uPx; vec4 t=texture(map,u); vec3 c; float a;
 if(uMode>1.5){ a=smoothstep(.35,.65,t.a); if(uMode>2.5){ c=mix(uF2,uF1,smoothstep(uGrad.x,uGrad.y,vUv.y)); a=smoothstep(.5-clamp(fwidth(t.a),.04,.5),.5+clamp(fwidth(t.a),.04,.5),t.a);} else c=t.rgb/max(t.a,.02); if(a<.01)discard; 
  float h=texture(map,u+vec2(-1.,1.)*uPx*1.6).a-texture(map,u+vec2(1.,-1.)*uPx*1.6).a; if(uMode>2.5) c+=-h*.16; }
 else { float e=clamp(fwidth(t.a)*.9,.03,.24); a=smoothstep(.25-e,.25+e,t.a); if(a<.01)discard; float art=smoothstep(.75-e,.75+e,t.a);
  if(uMode<.5){ float l=t.r; float reg=smoothstep(.62,.88,texture(map,u-uPx*vec2(uReg,-uReg*.7)).a); vec3 f=mix(uF2,uF1,smoothstep(uGrad.x,uGrad.y,vUv.y)); vec3 pc=mix(uPaper,f,reg); c=mix(uInk,pc,smoothstep(.06,.94,l)); c=mix(uPaper,c,art);}
  else c=t.rgb;
  float h=texture(map,u+vec2(-1.,1.)*uPx*2.2).a-texture(map,u+vec2(1.,-1.)*uPx*2.2).a; c+=-h*.42*(1.-art); }
 if(!gl_FrontFacing){ c=uPaper*.90; }
 c*=.965+.07*noise(vUv/uPx*.55); c*=mix(.72,1.04,smoothstep(-.2,1.,gl_FrontFacing?vL:-vL)); c=mix(lit(c)+c*uGlow,uFog,uFogA)*uBright; if(uLin>0.){ c=pow(max(c,0.),vec3(2.2))*uLin; if(a<.5)discard; a=1.; } o=vec4(c,a*uAlpha); }`;
const SHADE = `precision highp float; uniform sampler2D map; uniform float uBlur,uDark,uMode,uAlpha; uniform vec4 uTorch; uniform vec3 uShadeC; in vec2 vUv; in vec3 vW; out vec4 o;
float s(vec2 u){ vec2 e=smoothstep(vec2(-.10),vec2(.0),u)*smoothstep(vec2(1.10),vec2(1.),u); float a=textureLod(map,clamp(u,0.,1.),uBlur).a; a=uMode<1.5?smoothstep(.0,.5,a):a; return a*e.x*e.y; }
void main(){ vec2 d=vec2(exp2(uBlur))/vec2(textureSize(map,0))*.7; float a=(s(vUv)*2.+s(vUv+d)+s(vUv-d)+s(vUv+vec2(d.x,-d.y))+s(vUv+vec2(-d.x,d.y)))/6.; float k=1.; if(uTorch.w>0.){float q=length(vW.xy-uTorch.xy); k=smoothstep(uTorch.z*1.3,uTorch.z*.3,q);} a*=uDark*uAlpha*k; if(a<.004)discard; o=vec4(uShadeC,a); }`;

export class Paper {
  constructor(r, base) {
    this.r = r;
    this.base = base;
    this.tex = {};
    this.meta = {};
    this.white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.white.needsUpdate = true;
  }
  load(names) {
    return Promise.all(
      names.map(
        (n) =>
          this.tex[n]?.ready ??
          (() => {
            const t = (this.tex[n] = new T.Texture());
            t.colorSpace = T.NoColorSpace;
            t.flipY = false;
            t.generateMipmaps = true;
            t.minFilter = T.LinearMipmapLinearFilter;
            t.anisotropy = 4;
            return (t.ready = fetch(new URL(n + '.webp', this.base))
              .then((r) => {
                if (!r.ok) throw Error(n);
                return r.blob();
              })
              .then(async (f) => {
                const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
                let b = await createImageBitmap(f, o);
                if (this.shrink) {
                  const w = Math.round(b.width * this.shrink),
                    c = await createImageBitmap(f, { ...o, resizeWidth: w, resizeQuality: 'high' });
                  b.close();
                  b = c;
                }
                t.image = b;
                t.needsUpdate = true;
                return t;
              }));
          })(),
      ),
    );
  }
  // a cut-out. w = width in world units; at = anchor (0..1, 0..1)
  cut(name, w, o = {}) {
    const t = typeof name === 'string' ? this.tex[name] : name,
      iw = t.image?.width || t.userData?.w || 1,
      ih = t.image?.height || t.userData?.h || 1,
      h = o.h ?? (w * ih) / iw;
    return this.piece(t, w, h, iw, ih, o);
  }
  piece(
    t,
    w,
    h,
    iw,
    ih,
    {
      world: W,
      at = [0.5, 0.5],
      mode = 0,
      fill = '#ffffff',
      fill2,
      grad = [0, 1],
      ink = '#141217',
      paper = '#fbf6ea',
      boil = 2,
      reg = 3,
      gap = 0.5,
      dark = 0.34,
      shade = '#0a0612',
      seg = 1,
      curl = 0,
      sway = 0,
      freq = 1.4,
      glow = 0,
    } = {},
  ) {
    const g = new T.Group(),
      geo = new T.PlaneGeometry(w, h, seg, seg > 1 ? Math.max(1, seg >> 1) : 1);
    geo.translate((0.5 - at[0]) * w, (0.5 - at[1]) * h, 0);
    const bend = {
        uCurl: { value: curl },
        uSway: { value: sway },
        uTime: { value: 0 },
        uFreq: { value: freq },
        uSize: { value: new T.Vector2(w, h) },
      },
      alpha = { value: 1 };
    const u = {
      ...W,
      ...bend,
      map: { value: t },
      uPad: { value: 1 },
      uMode: { value: mode },
      uInk: { value: col(ink) },
      uPaper: { value: col(paper) },
      uF1: { value: col(fill) },
      uF2: { value: col(fill2 || fill) },
      uGrad: { value: new T.Vector2(...grad) },
      uBoil: { value: boil },
      uReg: { value: reg },
      uPx: { value: new T.Vector2(1 / iw, 1 / ih) },
      uAlpha: alpha,
      uFog: { value: col('#000000') },
      uFogA: { value: 0 },
      uGlow: { value: glow },
      uBright: { value: 1 },
      uLin: { value: 0 },
    };
    const opt = { glslVersion: T.GLSL3, vertexShader: VS, transparent: true, depthWrite: false, depthTest: false };
    const face = new T.Mesh(geo, new T.ShaderMaterial({ ...opt, fragmentShader: FACE, uniforms: u, side: T.DoubleSide }));
    face.frustumCulled = false;
    g.face = face;
    g.u = u;
    g.w = w;
    g.h = h;
    if (gap) {
      const pad = 1.22,
        su = {
          ...W,
          ...bend,
          map: { value: t },
          uPad: { value: pad },
          uBlur: { value: Math.log2(Math.max(2, (gap * 0.16 * iw) / w)) },
          uDark: { value: dark },
          uMode: { value: mode },
          uAlpha: alpha,
          uShadeC: { value: col(shade) },
        };
      const s = new T.Mesh(geo, new T.ShaderMaterial({ ...opt, fragmentShader: SHADE, uniforms: su, side: T.DoubleSide }));
      s.position.set(0.16 * gap, -0.24 * gap, -0.02 * gap);
      s.frustumCulled = false;
      g.add(s);
      g.shade = s;
      g.gap = gap;
      g.su = su;
    }
    g.add(face);
    return g;
  }
  // flat colour shape drawn on a canvas (waves, clouds, hills…)
  draw(iw, ih, fn, o) {
    const c = document.createElement('canvas');
    c.width = iw;
    c.height = ih;
    fn(c.getContext('2d'), iw, ih);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    t.premultiplyAlpha = false;
    return t;
  }
}

/* ---------------------------------------------------------------- printed backdrops */
export function backdrop(W, { a, b, kind = 0, per = 0.13, lo = 0.02, hi = 0.55, ang = 0, c = [0, 0], r = [0, 10], inkA = 1 }) {
  const m = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...W,
      a: { value: col(a) },
      b: { value: col(b) },
      uK: { value: kind },
      uPer: { value: per },
      uLH: { value: new T.Vector2(lo, hi) },
      uAng: { value: ang },
      uC: { value: new T.Vector2(...c) },
      uR: { value: new T.Vector2(...r) },
      uAsp: { value: 1.6 },
      uOff: { value: new T.Vector2() },
      uInkA: { value: inkA },
    },
    vertexShader:
      'out vec2 v; uniform float uAsp; void main(){v=position.xy*vec2(5.*uAsp,5.); gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `precision highp float; in vec2 v; out vec4 o; uniform vec3 a,b,uAmb,uTorchC; uniform vec4 uTorch; uniform float uK,uPer,uAng,uStep,uInkA; uniform vec2 uLH,uC,uR,uOff; ${NOISE}
    void main(){ vec2 p=v+uOff; vec2 q=p-uC; float g,s; vec2 n=vec2(noise(p*1.3+uStep),noise(p*1.3+9.+uStep))-.5;
     if(uK<.5){ float ca=cos(uAng),sa=sin(uAng); s=(-sa*q.x+ca*q.y+n.x*.05)/uPer; g=clamp((dot(q,vec2(-sa,ca))-uR.x)/(uR.y-uR.x),0.,1.);} 
     else if(uK<1.5){ float r=length(q); s=r/uPer+n.x*.4; g=clamp((r-uR.x)/(uR.y-uR.x),0.,1.);} 
     else { float an=atan(q.y,q.x)/6.28318; float k=floor(1./uPer); s=an*k; g=clamp((length(q)-uR.x)/(uR.y-uR.x),0.,1.);} 
     float th=mix(uLH.x,uLH.y,g)+(noise(p*3.)-.5)*.10; float d=abs(fract(s)-.5)*2.; float aa=clamp(fwidth(s)*2.,.02,.6); float m=smoothstep(th+aa,th-aa,d)*step(.004,th); if(uK>1.5&&length(q)<uR.x)m=0.;
     vec3 c=mix(a,b,m*uInkA); c*=.975+.05*noise(p*60.); c*=1.-.16*smoothstep(4.,11.,length(v*vec2(.72,1.))); 
     if(uTorch.w>0.){float dd=length(v-uTorch.xy); float f=smoothstep(uTorch.z,uTorch.z*.52,dd)*.86+smoothstep(uTorch.z*1.5,0.,dd)*.22; c*=uAmb+uTorchC*f*uTorch.w;} else c*=uAmb; o=vec4(c,1.); }`,
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1e6;
  mesh.u = m.uniforms;
  return mesh;
}

/* ---------------------------------------------------------------- pop-up lettering */
const STRETCH = [
  [62.5, 'extra-condensed'],
  [75, 'condensed'],
  [87.5, 'semi-condensed'],
  [100, 'normal'],
  [112.5, 'semi-expanded'],
  [125, 'expanded'],
];
export const font = (px, wt, st, fam = 'Archivo') =>
  `${Math.round(wt)} ${STRETCH.reduce((a, b) => (Math.abs(b[0] - st) < Math.abs(a[0] - st) ? b : a))[1]} ${px}px ${fam}`;
const rag = (s) => () => {
  s = (s * 16807 + 11) % 2147483647;
  return s / 2147483647;
};
const mc = document.createElement('canvas').getContext('2d');
export class Lettering {
  constructor(paper) {
    this.p = paper;
    this.res = 110;
  }
  // lines wrap to `max` units. returns a group whose .words can be animated one by one
  say(
    str,
    {
      world: W,
      size = 1,
      wt = 800,
      st = 100,
      color = '#fbf6ea',
      color2,
      max = 99,
      align = 'left',
      lh = 0.98,
      track = -0.018,
      gap = 0.32,
      dark = 0.42,
      fam,
      shade,
      anchor = 'top',
      space = 0.26,
      fit = 0,
      plate,
    } = {},
  ) {
    if (plate) {
      space = 0.1;
      lh *= 1.16;
      track = 0;
    }
    if (fit) {
      mc.font = font(100, wt, st, fam);
      if ('letterSpacing' in mc) mc.letterSpacing = track * 100 + 'px';
      const w = Math.max(
        ...str.split('\n').map((l) => l.split(/\s+/).reduce((a, q) => a + mc.measureText(q).width / 100 + space, -space)),
      );
      size = Math.min(size, fit / w);
    }
    const res = this.res,
      px = size * res,
      pad = Math.ceil(px * 0.3),
      g = new T.Group();
    g.words = [];
    let lines = [[]],
      x = 0,
      sp = size * space;
    mc.font = font(px, wt, st, fam);
    const ls = track * px;
    if ('letterSpacing' in mc) mc.letterSpacing = ls + 'px';
    const words = str.split(/(\s+)/).filter(Boolean);
    for (const w of words) {
      if (/^\s+$/.test(w)) {
        if (w.includes('\n')) {
          lines.push([]);
          x = 0;
        }
        continue;
      }
      const wd = mc.measureText(w).width / res;
      if (x && x + wd > max) {
        lines.push([]);
        x = 0;
      }
      lines.at(-1).push({ w, wd, x });
      x += wd + sp;
    }
    lines = lines.filter((l) => l.length);
    const H = lines.length * size * lh;
    let i = 0;
    g.lineW = 0;
    lines.forEach((l, li) => {
      const last = l.at(-1),
        lw = last.x + last.wd,
        off = align === 'left' ? 0 : align === 'right' ? -lw : -lw / 2;
      g.lineW = Math.max(g.lineW, lw);
      for (const { w, wd, x } of l) {
        const iw = Math.ceil(wd * res) + pad * 2,
          ih = Math.ceil(px * 1.25) + pad,
          t = this.p.draw(iw, ih, (c) => {
            if (plate) {
              const m = pad * 0.42,
                y0 = ih - pad * 0.95 - px * 0.84,
                y1 = ih - pad * 0.95 + px * 0.24,
                r = rag(i * 7 + w.length);
              c.fillStyle = plate;
              c.beginPath();
              const nx = Math.max(6, Math.round(iw / 26));
              for (let k = 0; k <= nx; k++) c.lineTo(m + ((iw - 2 * m) * k) / nx, y0 + r() * px * 0.05);
              for (let k = 0; k <= 5; k++) c.lineTo(iw - m - r() * px * 0.05, y0 + ((y1 - y0) * k) / 5);
              for (let k = nx; k >= 0; k--) c.lineTo(m + ((iw - 2 * m) * k) / nx, y1 - r() * px * 0.05);
              for (let k = 5; k >= 0; k--) c.lineTo(m + r() * px * 0.05, y0 + ((y1 - y0) * k) / 5);
              c.fill();
            }
            c.font = font(px, wt, st, fam);
            if ('letterSpacing' in c) c.letterSpacing = ls + 'px';
            c.fillStyle = plate ? color : '#fff';
            c.textBaseline = 'alphabetic';
            c.fillText(w, pad, ih - pad * 0.95);
          });
        const base = (pad * 0.95) / ih,
          m = this.p.piece(t, iw / res, ih / res, iw, ih, {
            world: W,
            at: [0, base],
            mode: plate ? 2 : 3,
            fill: color,
            fill2: color2 || color,
            grad: [0.15, 0.8],
            boil: 0,
            gap,
            dark,
            shade,
          });
        m.position.set(x + off - pad / res, (anchor === 'top' ? 0 : anchor === 'middle' ? H / 2 : H) - (li + 0.8) * size * lh, 0);
        m.home = m.position.clone();
        m.i = i++;
        m.line = li;
        if (plate) m.rotation.z = (i % 2 ? 1 : -1) * 0.018;
        m.w = wd;
        g.add(m);
        g.words.push(m);
      }
    });
    g.H = H;
    g.size = size;
    return g;
  }
}
const cl = (x) => Math.min(1, Math.max(0, x));
export const spring = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.2 * x) * Math.cos(9.5 * x) * (1 - x * x * x));
// flips words up like a pop-up book, folds them down again
export function pop(g, p, { from = 0, to = 1, stag = 0.5, out = 2, outTo = 2.2, dir = 1 } = {}) {
  const n = g.words.length,
    k = (p - from) / (to - from),
    q = cl((p - out) / (outTo - out));
  g.visible = k > 0 && q < 1;
  if (!g.visible) return;
  for (const m of g.words) {
    const d = n > 1 ? (m.i / (n - 1)) * stag : 0,
      a = cl((k - d) / (1 - stag)),
      s = spring(a),
      f = cl(q * (1 + stag) - d * 1),
      e = f * f;
    m.rotation.x = dir * (-1.72 * (1 - s) + 1.72 * e);
    m.visible = a > 0.001 && f < 1;
    m.position.y = m.home.y;
    m.u.uAlpha.value = cl(a * 6) * (1 - cl((f - 0.72) / 0.28));
  }
}
export { cl };

// Tobi, the night librarian. Sculpted parts + rubber-hose limbs, posed by plain numbers so every
// movement is a pure function of time (which is also how the film records him frame by frame).
import * as T from '../vendor/three.module.min.js';

const V = (x, y, z) => new T.Vector3(x, y, z),
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const BASE = new URL('../assets/tobi/', import.meta.url);

/* ------------------------------------------------------------- parts */
let parts;
// the shapes travel as text, because some hosts won't serve a raw binary file
const unpack = (s) => {
  const t = atob(s),
    u = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
  return u.buffer;
};
async function sculpt() {
  const r = await fetch(new URL('tobi.json', BASE)),
    { parts: list, data } = await r.json(),
    bin = unpack(data),
    out = {};
  for (const [k, m] of Object.entries(list)) {
    const g = new T.BufferGeometry(),
      p = new Int16Array(bin, m.o[0], m.n * 4),
      pos = new Float32Array(m.n * 3),
      nrm = new Float32Array(m.n * 3),
      n = new Int8Array(bin, m.o[1], m.n * 4);
    for (let i = 0; i < m.n; i++)
      for (let j = 0; j < 3; j++) {
        pos[i * 3 + j] = (p[i * 4 + j] / 32767) * m.s + m.c[j];
        nrm[i * 3 + j] = n[i * 4 + j] / 127;
      }
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nrm, 3));
    g.setAttribute('tint', new T.BufferAttribute(new Uint8Array(bin, m.o[2], m.n * 4), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bin, m.o[3], m.i), 1));
    out[k] = g;
  }
  return out;
}
export const loadTobi = () => (parts ??= sculpt());

/* ------------------------------------------------------------- knitted wool */
let knitTex;
function knit() {
  if (knitTex) return knitTex;
  const n = 128,
    h = new Float32Array(n * n),
    seg = (x, y, ax, ay, bx, by) => {
      const dx = bx - ax,
        dy = by - ay,
        t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      return Math.hypot(x - ax - dx * t, y - ay - dy * t);
    };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let d = 9;
      const u = x / n,
        v = y / n;
      for (const oy of [-1, 0, 1]) {
        d = Math.min(
          d,
          seg(u, v, 0.5, 0.02 + oy, 0.16, 0.72 + oy),
          seg(u, v, 0.5, 0.02 + oy, 0.84, 0.72 + oy),
          seg(u, v, -0.5, 0.02 + oy, -0.16, 0.72 + oy),
          seg(u, v, 1.5, 0.02 + oy, 1.16, 0.72 + oy),
        );
      }
      h[y * n + x] = Math.sqrt(Math.max(0, 1 - (d / 0.235) ** 2)) + 0.05 * Math.sin((u * 3 + v * 9) * 6.283);
    }
  const px = new Uint8Array(n * n * 4),
    H = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        gx = (H(x - 1, y) - H(x + 1, y)) * 2.6,
        gy = (H(x, y - 1) - H(x, y + 1)) * 2.6,
        l = Math.hypot(gx, gy, 1);
      px[i] = ((gx / l) * 0.5 + 0.5) * 255;
      px[i + 1] = ((gy / l) * 0.5 + 0.5) * 255;
      px[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      px[i + 3] = clamp(H(x, y)) * 255;
    }
  knitTex = new T.DataTexture(px, n, n);
  knitTex.wrapS = knitTex.wrapT = T.RepeatWrapping;
  knitTex.generateMipmaps = true;
  knitTex.minFilter = T.LinearMipmapLinearFilter;
  knitTex.magFilter = T.LinearFilter;
  knitTex.anisotropy = 4;
  knitTex.needsUpdate = true;
  return knitTex;
}

/* ------------------------------------------------------------- materials: real light / printed ink */
// every part carries colour + baked shade in "tint"
export function realMat(o = {}) {
  const { wool = 0, ...rest } = o,
    m = new T.MeshPhysicalMaterial({ roughness: 0.75, metalness: 0, envMapIntensity: 1, ...rest });
  m.onBeforeCompile = (s) => {
    s.uniforms.uKnit = { value: knit() };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 tint; ${wool === 2 ? 'attribute vec2 kuv;' : ''} varying vec4 vTint; varying vec3 vObj; varying vec2 vK;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvTint=tint; vObj=position; vK=${wool === 2 ? 'kuv' : 'vec2(0.)'};`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vTint; varying vec3 vObj; varying vec2 vK; uniform sampler2D uKnit; float knitH;`,
      )
      .replace(
        '#include <color_fragment>',
        `vec3 tc=pow(vTint.rgb,vec3(2.2)); diffuseColor.rgb*=tc; float bake=mix(.34,1.,vTint.a); diffuseColor.rgb*=mix(vec3(bake),pow(vec3(bake),vec3(.72,1.,1.12)),.7);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        wool
          ? `
        vec2 kuv=${wool === 1 ? 'vec2(atan(vObj.x,vObj.z)/6.28318*30.,vObj.y*17.)' : 'vK*vec2(9.,17.)'};
        vec2 dx=dFdx(kuv),dy=dFdy(kuv); ${wool === 1 ? 'if(abs(dx.x)>8.)dx.x=0.; if(abs(dy.x)>8.)dy.x=0.;' : ''}
        vec4 kt=textureGrad(uKnit,kuv,dx,dy); vec3 kn=kt.xyz*2.-1.; kn.xy*=.85;
        vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 tg=q1p*dx.x+q0p*dy.x,bt=q1p*dx.y+q0p*dy.y; float dt=max(dot(tg,tg),dot(bt,bt)); float sc=dt==0.?0.:inversesqrt(dt);
        normal=normalize(tg*(kn.x*sc)+bt*(kn.y*sc)+normal*kn.z); diffuseColor.rgb*=mix(.62,1.08,kt.a);`
          : '#include <normal_fragment_maps>',
      );
  };
  m.customProgramCacheKey = () => 'tobi' + wool;
  return m;
}
// one pass writes flat colour, normal+depth and light, later drawn as an engraving
const INK_V = `in vec4 tint; out vec4 vT; out vec3 vN; out float vZ; void main(){vT=tint; vN=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vZ=-p.z; gl_Position=projectionMatrix*p;}`;
const INK_F = `precision highp float; in vec4 vT; in vec3 vN; in float vZ; uniform vec3 uFlat; uniform float uId,uLift; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){vec3 n=normalize(vN); if(!gl_FrontFacing)n=-n; float l=clamp(dot(n,normalize(vec3(-.55,.75,.62)))*.62+.42,0.,1.); l*=mix(.30,1.,vT.a); l=clamp(l+uLift,0.,1.); o0=vec4(vT.rgb*uFlat,l); o1=vec4(n.xy*.5+.5,vZ,uId);}`;
let nextId = 1;
export const inkMat = (flat = '#fff', lift = 0) =>
  new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: INK_V,
    fragmentShader: INK_F,
    uniforms: {
      uFlat: { value: new T.Color(flat).convertLinearToSRGB() },
      uId: { value: (nextId++ % 60) / 60 },
      uLift: { value: lift },
    },
    side: T.DoubleSide,
  });

/* eyes live on the lenses: pupils, lids and worry are all drawn in the shader */
const LENS_V = `varying vec2 vP; varying vec3 vN2; varying float vZ2; void main(){vP=position.xy/${'0.186'}; vN2=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); vZ2=-p.z; gl_Position=projectionMatrix*p;}`;
const LENS_C = `uniform vec2 uLook; uniform float uLid,uLow,uPupil,uSide,uGlow,uAng; varying vec2 vP; varying vec3 vN2; varying float vZ2;
float aa(float d){return smoothstep(fwidth(d)*.8,-fwidth(d)*.8,d);}
vec4 eye(){ vec2 p=vP; vec3 skin=vec3(.478,.29,.20); vec3 c=mix(vec3(.985,.965,.92),vec3(.80,.77,.74),smoothstep(.55,1.05,length(p-vec2(0.,-.12)))); 
 float r=mix(.20,.50,uPupil); vec2 q=p-uLook*(.96-r)-vec2(-uSide*.10,0.); c=mix(c,vec3(.045,.035,.04),aa(length(q)-r)); c=mix(c,vec3(1.),aa(length(q-vec2(-.34,.36)*r)-r*.26)); c=mix(c,vec3(1.),aa(length(q-vec2(.30,-.34)*r)-r*.12)*.8);
 float lid=p.y-mix(1.25,-.25,uLid)-uAng*uSide*p.x-.10*(1.-p.x*p.x); float low=-(p.y+mix(1.25,.0,uLow)-.12*(1.-p.x*p.x));
 float e=min(-lid,-low); c=mix(c,vec3(.05,.03,.03),aa(-(e)-.0)*aa(e-.10)*0.+aa(abs(e)-.055)*step(e,.12)); c=mix(c,skin,aa(-lid-.0)); c=mix(c,skin*.92,aa(-low-.0)); return vec4(c,1.);}`;
function lensMats(side) {
  const u = {
    uLook: { value: new T.Vector2() },
    uLid: { value: 0 },
    uLow: { value: 0 },
    uPupil: { value: 0.5 },
    uSide: { value: side },
    uGlow: { value: 0 },
    uAng: { value: 0 },
  };
  const real = new T.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.9 });
  real.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vP; varying vec3 vN2; varying float vZ2;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xy/0.186; vN2=vec3(0.); vZ2=0.;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + LENS_C)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=pow(eye().rgb,vec3(2.2));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pow(eye().rgb,vec3(2.2))*uGlow;');
  };
  real.customProgramCacheKey = () => 'lens';
  const ink = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: { ...u, uId: { value: 0.97 } },
    vertexShader: LENS_V.replaceAll('varying', 'out'),
    fragmentShader:
      'precision highp float;' +
      LENS_C.replaceAll('varying', 'in') +
      ' uniform float uId; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){vec4 e=eye(); o0=vec4(e.rgb,.96); o1=vec4(normalize(vN2).xy*.5+.5,vZ2,uId);}',
  });
  return { real, ink, u };
}
/* the mouth is a patch in front of the face */
const MOUTH_C = `uniform float uOpen,uWide,uSmile; varying vec2 vM; float aam(float d){return smoothstep(fwidth(d),-fwidth(d),d);}
vec4 mouth(){ vec2 p=vM; float w=mix(.16,.92,uWide); float bend=uSmile*.34*(p.x*p.x/(w*w)-.45); float y=p.y-bend; float hx=clamp(1.-p.x*p.x/(w*w),0.,1.); float up=sqrt(hx)*mix(.0,.46,uOpen)+.0, dn=sqrt(hx)*mix(.0,.86,uOpen);
 float d=max(y-up,-(y+dn)); d=max(d,abs(p.x)-w); float line=abs(length(vec2(max(abs(p.x)-w*.93,0.),y))-0.)-.055; vec3 dark=vec3(.16,.03,.04); vec3 c=dark; float a=0.;
 a=max(a,aam(line)*(1.-smoothstep(.05,.16,uOpen))); c=mix(vec3(.13,.05,.045),dark,step(.05,uOpen));
 if(uOpen>.03){ float in_=aam(d); float rim=aam(d-.06); c=mix(vec3(.13,.05,.045),dark,in_); vec2 q=p-vec2(0.,-dn-mix(.1,-.12,uOpen)); float tongue=aam(length(q/vec2(w*.8,.55))-1.); c=mix(c,vec3(.86,.27,.25),tongue*in_); float teeth=aam(max(-(y-up*.50),d+.03)); c=mix(c,vec3(.99,.96,.90),teeth*smoothstep(.28,.5,uOpen)); a=max(a,rim);} return vec4(c,a);}`;
function mouthMats() {
  const u = { uOpen: { value: 0 }, uWide: { value: 0.5 }, uSmile: { value: 0.6 } };
  const vs = '#include <common>\nvarying vec2 vM;';
  const real = new T.MeshStandardMaterial({ roughness: 0.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  real.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', vs)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=uv*2.-1.;')
      .replace('#include <common>\nvarying vec2 vM;', '#include <common>\nvarying vec2 vM;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + MOUTH_C)
      .replace(
        '#include <color_fragment>',
        'vec4 mm=mouth(); if(mm.a<.01)discard; diffuseColor=vec4(pow(mm.rgb,vec3(2.2)),mm.a);',
      );
  };
  real.defines = { USE_UV: '' };
  real.customProgramCacheKey = () => 'mouth';
  const ink = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: { ...u },
    vertexShader:
      'out vec2 vM; out float vZ; void main(){vM=uv*2.-1.; vec4 p=modelViewMatrix*vec4(position,1.); vZ=-p.z; gl_Position=projectionMatrix*p;}',
    fragmentShader:
      'precision highp float;' +
      MOUTH_C.replaceAll('varying', 'in') +
      'in float vZ; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main(){vec4 m=mouth(); if(m.a<.5)discard; o0=vec4(m.rgb,.97); o1=vec4(.5,.5,vZ,.9);}',
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  return { real, ink, u };
}

/* ------------------------------------------------------------- limbs */
class Hose {
  constructor(real, ink, tint, rad, n = 16, m = 11) {
    this.n = n;
    this.m = m;
    this.rad = rad;
    const g = (this.g = new T.BufferGeometry()),
      c = (n + 1) * (m + 1);
    this.p = new Float32Array(c * 3);
    this.q = new Float32Array(c * 3);
    const col = new Uint8Array(c * 4),
      kuv = new Float32Array(c * 2),
      idx = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const k = i * (m + 1) + j,
          t = tint(i / n);
        col.set([...t.slice(0, 3).map((x) => x * 255), (t[3] ?? 1) * 255], k * 4);
        kuv[k * 2] = j / m;
        kuv[k * 2 + 1] = (i / n) * 0.62;
        if (i < n && j < m) idx.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1);
      }
    g.setAttribute('position', new T.BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.BufferAttribute(this.q, 3));
    g.setAttribute('tint', new T.BufferAttribute(col, 4, true));
    g.setAttribute('kuv', new T.BufferAttribute(kuv, 2));
    g.setIndex(idx);
    this.mesh = new T.Mesh(g, real);
    this.mesh.userData = { real, ink };
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  // curve through a (start), e (elbow pull), b (end)
  set(a, e, b, ref) {
    const { n, m, p, q, rad } = this,
      c = (this.c ??= V()),
      d = (this.d ??= V()),
      x = (this.x ??= V()),
      y = (this.y ??= V());
    let k = 0;
    x.copy(ref);
    const cx = 2 * e.x - (a.x + b.x) / 2,
      cy = 2 * e.y - (a.y + b.y) / 2,
      cz = 2 * e.z - (a.z + b.z) / 2;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = 1 - t;
      c.set(
        s * s * a.x + 2 * s * t * cx + t * t * b.x,
        s * s * a.y + 2 * s * t * cy + t * t * b.y,
        s * s * a.z + 2 * s * t * cz + t * t * b.z,
      );
      d.set(s * (cx - a.x) + t * (b.x - cx), s * (cy - a.y) + t * (b.y - cy), s * (cz - a.z) + t * (b.z - cz));
      if (d.lengthSq() < 1e-9) d.set(0, -1, 0);
      d.normalize();
      x.addScaledVector(d, -x.dot(d));
      if (x.lengthSq() < 1e-6) x.set(d.y, d.z, -d.x).addScaledVector(d, -(d.y * d.x + d.z * d.y - d.x * d.z));
      x.normalize();
      y.crossVectors(d, x);
      const r = rad(t);
      for (let j = 0; j <= m; j++, k++) {
        const w = (j / m) * 6.28318,
          cs = Math.cos(w),
          sn = Math.sin(w),
          nx = x.x * cs + y.x * sn,
          ny = x.y * cs + y.y * sn,
          nz = x.z * cs + y.z * sn;
        p[k * 3] = c.x + nx * r;
        p[k * 3 + 1] = c.y + ny * r;
        p[k * 3 + 2] = c.z + nz * r;
        q[k * 3] = nx;
        q[k * 3 + 1] = ny;
        q[k * 3 + 2] = nz;
      }
    }
    this.end = d;
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

/* ------------------------------------------------------------- the pose */
// hands and feet are targets in his own space (feet at y=0, facing +z)
export const REST = {
  hip: [0, 0.65, 0],
  lean: [0, 0, 0],
  squash: 1,
  head: [0, 0, 0],
  look: [0, 0],
  lid: 0.16,
  low: 0,
  pupil: 0.42,
  ang: 0,
  brow: [0, 0],
  mouth: [0, 0.42, 0.7],
  hl: [-0.42, 0.62, 0.12],
  hr: [0.42, 0.62, 0.12],
  hls: 'mitt',
  hrs: 'mitt',
  hla: [0, 0, 0],
  hra: [0, 0, 0],
  el: [-0.6, -0.3, -0.7],
  er: [0.6, -0.3, -0.7],
  fl: [-0.17, 0.13, 0],
  fr: [0.17, 0.13, 0],
  fla: [0, -0.12, 0],
  fra: [0, 0.12, 0],
  kl: [-0.15, 0, 1],
  kr: [0.15, 0, 1],
  hairlag: [0, 0],
};
export function mix(a, b, t) {
  // blend two poses
  const o = {};
  for (const k in a) {
    const x = a[k],
      y = b[k] ?? x;
    o[k] = typeof x === 'number' ? x + (y - x) * t : Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : t < 0.5 ? x : y;
  }
  return o;
}
export const pose = (...p) => Object.assign({}, REST, ...p);

const inkSwap = (o) => {
    if (o.isMesh && o.userData.ink) {
      o.material = o.userData.ink;
    }
  },
  realSwap = (o) => {
    if (o.isMesh && o.userData.real) o.material = o.userData.real;
  };
const Y = V(0, 1, 0),
  tmpQ = new T.Quaternion(),
  tmpE = new T.Euler();

export class Tobi {
  constructor(P, { torch = false, coat } = {}) {
    const root = (this.root = new T.Group()),
      coatC = new T.Color(coat || '#fff');
    const skin = realMat({ roughness: 0.52, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new T.Color('#c9744e') }),
      wool = realMat({
        roughness: 0.92,
        wool: 1,
        sheen: 1,
        sheenRoughness: 0.45,
        sheenColor: new T.Color('#ffd257').multiplyScalar(0.5),
        color: coatC,
      }),
      sleeve = realMat({
        roughness: 0.92,
        wool: 2,
        sheen: 1,
        sheenRoughness: 0.45,
        sheenColor: new T.Color('#ffd257').multiplyScalar(0.5),
        color: coatC,
      }),
      cloth = realMat({ roughness: 0.88 }),
      hair = realMat({ roughness: 0.95, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new T.Color('#6b4a3a') }),
      gloss = realMat({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }),
      felt = realMat({ roughness: 0.95, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new T.Color('#8fd0e6') });
    const ks = {
      skin: inkMat(),
      wool: inkMat(coat || '#fff', 0.06),
      hair: inkMat('#fff', -0.35),
      white: inkMat('#fff', 0.14),
      red: inkMat('#fff', 0.05),
      blue: inkMat(),
      dark: inkMat('#fff', -0.1),
      btn: inkMat(),
    };
    const add = (to, k, real, ink) => {
      const m = new T.Mesh(P[k], real);
      m.userData = { real, ink };
      m.castShadow = m.receiveShadow = true;
      to.add(m);
      return m;
    };
    this.torso = new T.Group();
    this.torso.rotation.order = 'YXZ';
    this.neck = new T.Group();
    this.neck.position.set(0, 0.575, 0);
    this.neck.rotation.order = 'YXZ';
    this.torso.add(this.neck);
    root.add(this.torso);
    add(this.torso, 'torso', wool, ks.wool);
    add(this.torso, 'btn', gloss, ks.btn);
    add(this.torso, 'collar', cloth, ks.white);
    add(this.torso, 'bow', cloth, ks.red);
    add(this.neck, 'head', skin, ks.skin);
    this.hair = add(this.neck, 'hair', hair, ks.hair);
    add(this.neck, 'glasses', gloss, ks.red);
    const pen = (this.pencil = add(this.neck, 'pencil', gloss, ks.white));
    pen.position.set(0.3, 0.95, -0.02);
    pen.rotation.set(-0.25, 0.2, -1.02);
    pen.scale.setScalar(1.12);
    // lenses, slightly domed
    this.lens = [-1, 1].map((s) => {
      const g = new T.CircleGeometry(0.186, 40, 0, 6.2832),
        a = g.attributes.position;
      const G = new T.SphereGeometry(0.42, 32, 14, 0, 6.2832, 0, Math.asin(0.186 / 0.42));
      G.rotateX(Math.PI / 2);
      G.translate(0, 0, -0.42 * Math.cos(Math.asin(0.186 / 0.42)));
      G.computeVertexNormals();
      g.dispose();
      const m = lensMats(s),
        M = new T.Mesh(G, m.real);
      M.userData = m;
      M.position.set(s * 0.212, 0.475, 0.474);
      M.rotation.y = s * 0.168;
      M.receiveShadow = true;
      this.neck.add(M);
      return m.u;
    });
    // brows
    const bg = new T.CapsuleGeometry(0.024, 0.15, 6, 12);
    bg.rotateZ(Math.PI / 2);
    bg.setAttribute(
      'tint',
      new T.BufferAttribute(
        new Uint8Array(bg.attributes.position.count * 4).map((_, i) => [27, 20, 18, 255][i % 4]),
        4,
        true,
      ),
    );
    this.brows = [-1, 1].map((s) => {
      const m = new T.Mesh(bg, hair);
      m.userData = { real: hair, ink: ks.dark };
      m.castShadow = true;
      this.neck.add(m);
      return m;
    });
    // mouth, wrapped on the face
    const mg = new T.PlaneGeometry(0.36, 0.3, 16, 12),
      mp = mg.attributes.position;
    for (let i = 0; i < mp.count; i++) {
      const x = mp.getX(i),
        y = mp.getY(i) + 0.205;
      const f = 1 - (x / 0.425) ** 2 - ((y - 0.33) / 0.285) ** 2,
        h = 1 - (x / 0.5) ** 2 - ((y - 0.52) / 0.46) ** 2;
      mp.setY(i, y);
      mp.setZ(i, Math.max(f > 0 ? 0.05 + 0.385 * Math.sqrt(f) : 0, h > 0 ? 0.455 * Math.sqrt(h) : 0) + 0.012);
    }
    mg.computeVertexNormals();
    const mm = mouthMats();
    this.mouthU = mm.u;
    const mo = new T.Mesh(mg, mm.real);
    mo.userData = mm;
    mo.renderOrder = 2;
    this.neck.add(mo);
    // limbs
    const yel = [1, 0.76, 0.11],
      cuff = [0.86, 0.6, 0.06],
      nav = [0.12, 0.165, 0.3],
      sk = [0.478, 0.29, 0.2];
    const sl = (t) => (t > 0.86 ? [...cuff, 0.8] : [...yel, 0.62 + 0.38 * clamp(t * 4)]),
      lg = (t) => (t > 0.9 ? [...sk, 0.9] : [...nav, 0.45 + 0.55 * clamp(t * 2.2)]);
    const sr = (t) =>
        (0.1 - 0.012 * Math.sin(t * 3.1)) * (t > 0.86 ? 0.93 : 1) +
        (t > 0.84 && t < 0.88 ? 0.006 : 0) +
        0.016 * clamp((t - 0.5) * 2) * (t < 0.86),
      lr = (t) => (t > 0.9 ? 0.062 : 0.098 + 0.01 * t);
    this.arm = [0, 1].map(() => {
      const h = new Hose(sleeve, ks.wool, sl, sr);
      root.add(h.mesh);
      return h;
    });
    this.leg = [0, 1].map(() => {
      const h = new Hose(cloth, ks.dark, lg, lr);
      root.add(h.mesh);
      return h;
    });
    this.hands = [-1, 1].map((s) => {
      const g = new T.Group(),
        k = {};
      for (const n of ['open', 'mitt', 'point', 'grip']) {
        k[n] = add(g, 'hand_' + n, skin, ks.skin);
        k[n].scale.x = -s;
      }
      if (s > 0)
        for (const n in k) {
          k[n].userData.flip = 1;
        }
      g.k = k;
      g.scale.setScalar(1.12);
      root.add(g);
      return g;
    });
    this.shoes = [-1, 1].map((s) => {
      const g = new T.Group();
      add(g, 'shoe', felt, ks.blue);
      add(g, 'sole', cloth, ks.white);
      add(g, 'fluff', cloth, ks.white);
      g.rotation.order = 'YXZ';
      root.add(g);
      return g;
    });
    // mirrored hands need their winding flipped
    for (const g of this.hands)
      for (const n in g.k)
        if (g.k[n].scale.x < 0) {
          const m = g.k[n];
          m.geometry = mirrored(m.geometry);
          m.scale.x = 1;
        }
    if (torch) {
      this.torch = add(this.hands[1], 'torch', gloss, ks.dark);
      this.torch.position.set(0, 0.15, 0.045);
      this.beam = new T.Object3D();
      this.beam.position.set(0, 0.26, 0);
      this.torch.add(this.beam);
      const lg2 = new T.CircleGeometry(0.068, 24);
      lg2.rotateX(-Math.PI / 2);
      this.bulb = new T.Mesh(lg2, new T.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false }));
      this.bulb.position.y = 0.256;
      const bi = new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: INK_V.replace('in vec4 tint;', '').replace('vT=tint', 'vT=vec4(1.,.95,.7,1.)'),
        fragmentShader: INK_F,
        uniforms: { uFlat: { value: new T.Color(1, 1, 1) }, uId: { value: 0.5 }, uLift: { value: 1 } },
      });
      this.bulb.userData = { real: this.bulb.material, ink: bi };
      this.torch.add(this.bulb);
    }
    this.set(REST);
  }
  set(p) {
    const r = this;
    r.pose = p;
    const [hx, hy, hz] = p.hip,
      sq = p.squash;
    r.torso.position.set(hx, hy, hz);
    r.torso.rotation.set(p.lean[0], p.lean[1], p.lean[2]);
    r.torso.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    r.neck.rotation.set(p.head[0], p.head[1], p.head[2]);
    r.neck.scale.set(Math.sqrt(sq), 1 / sq, Math.sqrt(sq));
    r.torso.updateMatrix();
    r.hair.rotation.set(p.hairlag[1] * 0.12, 0, p.hairlag[0] * 0.12);
    r.hair.scale.set(1 + Math.abs(p.hairlag[0]) * 0.03, 1 + p.hairlag[1] * 0.06, 1);
    r.lens.forEach((u) => {
      u.uLook.value.set(p.look[0], p.look[1]);
      u.uLid.value = p.lid;
      u.uLow.value = p.low;
      u.uPupil.value = p.pupil;
      u.uAng.value = p.ang;
    });
    r.brows.forEach((b, i) => {
      const s = i ? 1 : -1;
      b.position.set(s * 0.215, 0.715 + p.brow[0] * 0.07, 0.462 - p.brow[0] * 0.02);
      b.rotation.set(-0.35, s * 0.25, s * p.brow[1]);
    });
    r.mouthU.uOpen.value = p.mouth[0];
    r.mouthU.uWide.value = p.mouth[1];
    r.mouthU.uSmile.value = p.mouth[2];
    const ref = (r._ref ??= V()),
      a = (r._a ??= V()),
      b = (r._b ??= V()),
      e = (r._e ??= V()),
      pole = (r._p ??= V());
    const ik = (A, B, l1, l2, pl) => {
      const d = b.copy(B).sub(A),
        L = d.length() || 1e-4,
        u = d.multiplyScalar(1 / L);
      const k = L > l1 + l2 ? L / (l1 + l2) : 1;
      l1 *= k;
      l2 *= k;
      const x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1),
        h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      pole.set(...pl);
      pole.addScaledVector(u, -pole.dot(u));
      if (pole.lengthSq() < 1e-6) pole.set(0, 0, 1);
      pole.normalize();
      return e.copy(A).addScaledVector(u, x).addScaledVector(pole, h);
    };
    [
      ['hl', 'hls', 'hla', 'el', -1],
      ['hr', 'hrs', 'hra', 'er', 1],
    ].forEach(([h, sh, ang, el, s], i) => {
      a.set(s * 0.262, 0.462, -0.005).applyMatrix4(r.torso.matrix);
      const B = V(...p[h]);
      const E = ik(a, B, 0.32, 0.32, p[el]).clone();
      r.arm[i].set(a, E, B, ref.set(0, 0, 1).applyQuaternion(r.torso.quaternion));
      const g = r.hands[i];
      g.position.copy(B);
      tmpQ.setFromUnitVectors(Y, r.arm[i].end);
      g.quaternion.copy(tmpQ).multiply(new T.Quaternion().setFromEuler(tmpE.set(p[ang][0], p[ang][1], p[ang][2], 'YXZ')));
      for (const n in g.k) g.k[n].visible = n === p[sh];
    });
    [
      ['fl', 'fla', 'kl', -1],
      ['fr', 'fra', 'kr', 1],
    ].forEach(([f, ang, k, s], i) => {
      a.set(s * 0.165, -0.05, 0).applyMatrix4(r.torso.matrix);
      const B = V(...p[f]);
      const E = ik(a, B, 0.27, 0.27, p[k]).clone();
      r.leg[i].set(a, E, B, ref.set(1, 0, 0));
      r.shoes[i].position.copy(B);
      r.shoes[i].rotation.set(p[ang][0], p[ang][1], p[ang][2]);
    });
    return r;
  }
  ink() {
    this.root.traverse(inkSwap);
    return this;
  }
  real() {
    this.root.traverse(realSwap);
    return this;
  }
}
const mir = new Map();
function mirrored(g) {
  if (mir.has(g)) return mir.get(g);
  const c = g.clone(),
    p = c.attributes.position,
    n = c.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    p.setX(i, -p.getX(i));
    n.setX(i, -n.getX(i));
  }
  const x = Array.from(g.index.array);
  for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]];
  c.setIndex(x);
  mir.set(g, c);
  return c;
}

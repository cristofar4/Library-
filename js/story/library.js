// The library itself: letters twelve feet high, built out of bookshelves. Night and morning.
import * as T from '../../vendor/three.module.min.js';
import { spineAtlas } from '../spines.js';
import { BOOKS } from '../books.js';
import { Tobi, realMat } from '../tobi.js';
import { rnd, lerp, cl, ss, TAU, outBack, outCub, inCub } from './scene.js';
import { font } from './paper.js';

export const GLYPH = {
  S: ['111', '100', '111', '001', '111'],
  H: ['101', '101', '111', '101', '101'],
  O: ['111', '101', '101', '101', '111'],
  U: ['101', '101', '101', '101', '111'],
  T: ['111', '010', '010', '010', '010'],
};
const CW = 1,
  CH = 1.07,
  CD = 0.82,
  TH = 0.062;
export const LW = 3 * CW,
  LH = 5 * CH,
  FRONT = CD / 2;
const C = (h) => new T.Color(h),
  V = new T.Vector3();
// the opening on a tall screen: how far his chin is below the middle of the lens, and the shelves above it
const CHIN = 1.6,
  CROWN = 6.98;

function join(list) {
  // merge plain geometries: position, normal, uv + any extra per-vertex floats
  const out = {},
    idx = [];
  let n = 0;
  for (const g of list) {
    for (const k in g.attributes) (out[k] ??= { a: [], s: g.attributes[k].itemSize }).a.push(...g.attributes[k].array);
    const i = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()];
    for (const v of i) idx.push(v + n);
    n += g.attributes.position.count;
  }
  const b = new T.BufferGeometry();
  for (const k in out) b.setAttribute(k, new T.Float32BufferAttribute(out[k].a, out[k].s));
  b.setIndex(idx);
  return b;
}
const box = (x, y, z, w, h, d, extra) => {
  const g = new T.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  if (extra)
    for (const k in extra)
      g.setAttribute(k, new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(extra[k]), 1));
  return g;
};
export function patch(mat, key, uni, { vh = '', vb = '', fh = '', fc = '', fe = '', fn = '' }) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + vh)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vb);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + fh)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + fc)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + fn)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + fe);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
const caseGeo = (() => {
  let g;
  return () =>
    (g ??= join([
      box(0, 0, -CD / 2 + 0.02, CW, CH, 0.04, { aK: 2 }),
      box(-CW / 2 + TH / 2, 0, 0, TH, CH, CD, { aK: 0 }),
      box(CW / 2 - TH / 2, 0, 0, TH, CH, CD, { aK: 0 }),
      box(0, CH / 2 - TH / 2, 0, CW, TH, CD, { aK: 0 }),
      box(0, -CH / 2 + TH / 2, 0, CW, TH, CD, { aK: 0 }),
    ]));
})();
const bookGeo = (() => {
  let g;
  return () => {
    if (g) return g;
    const n = 7,
      p = [],
      N = [],
      uv = [],
      f = [],
      ix = []; // rounded spine, cloth sides, pages everywhere else
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        x = u - 0.5,
        z = 0.5 + 0.055 * Math.cos(x * Math.PI) - 0.055,
        nx = x * 1.5,
        nz = Math.sqrt(1 - Math.min(0.8, nx * nx));
      for (const y of [0, 1]) {
        p.push(x, y, z);
        N.push(nx, 0, nz);
        uv.push(u, y);
        f.push(0);
      }
      if (i < n) {
        const a = i * 2;
        ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const q = (v, nn, k, inset = 0) => {
      const b = p.length / 3;
      v.forEach((c, i) => {
        p.push(...c);
        N.push(...nn);
        uv.push(
          ...[
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ][i],
        );
        f.push(k);
      });
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    q(
      [
        [-0.5, 0, -0.5],
        [-0.5, 0, 0.445],
        [-0.5, 1, 0.445],
        [-0.5, 1, -0.5],
      ],
      [-1, 0, 0],
      1,
    );
    q(
      [
        [0.5, 0, 0.445],
        [0.5, 0, -0.5],
        [0.5, 1, -0.5],
        [0.5, 1, 0.445],
      ],
      [1, 0, 0],
      1,
    );
    q(
      [
        [-0.5, 1, 0.445],
        [0.5, 1, 0.445],
        [0.5, 1, -0.5],
        [-0.5, 1, -0.5],
      ],
      [0, 1, 0],
      2,
    );
    q(
      [
        [-0.5, 0, -0.5],
        [0.5, 0, -0.5],
        [0.5, 0, 0.445],
        [-0.5, 0, 0.445],
      ],
      [0, -1, 0],
      2,
    );
    g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('aF', new T.Float32BufferAttribute(f, 1));
    g.setIndex(ix);
    return g;
  };
})();

export const PAL = ['#e2261f', '#ffc21c', '#f7efdc', '#2450d6', '#0f9467', '#ff6b4a', '#17161b', '#f4a3b8', '#39b7a8', '#7d3fc9'];
export const bookColor = (i) => BOOKS[i % BOOKS.length].k ?? PAL[(i * 7 + (i >> 2)) % PAL.length];

export class Library {
  constructor(ctx) {
    this.x = ctx;
    this.s = new T.Scene();
    this.cam = new T.PerspectiveCamera(32, 1, 0.05, 120);
    this.up = 0;
    this.u = {
      uLed: { value: 1 },
      uDay: { value: 0 },
      uSp: { value: spineAtlas() },
      uCase: { value: C('#0d3b30') },
      uLip: { value: C('#f3e8cf') },
    };
    this.r = rnd(0.137);
    this.mats();
  }
  mats() {
    const { u } = this;
    this.mCase = patch(new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }), 'case', u, {
      vh: 'attribute float aK; attribute float aLit; varying float vK,vL2; varying vec3 vP;',
      vb: 'vK=aK; vL2=aLit; vP=position;',
      fh: 'varying float vK,vL2; varying vec3 vP; uniform vec3 uCase,uLip; uniform float uLed,uDay;',
      fc: `float lip=step(${(CD / 2 - 0.004).toFixed(4)},vP.z); diffuseColor.rgb=mix(uCase,uLip,lip);`,
      fe: `float dn=clamp((${(CH / 2).toFixed(3)}-vP.y)/${CH.toFixed(3)},0.,1.); totalEmissiveRadiance+=(1.-lip)*vL2*uLed*mix(vec3(1.,.62,.24),vec3(.9,.42,.12),dn)*(exp(-dn*2.6)*1.15+.10)*(vK>1.5?1.:.55); totalEmissiveRadiance+=lip*vL2*uLed*vec3(1.,.72,.36)*.16;`,
    });
    this.mBook = patch(new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62 }), 'book', u, {
      vh: 'attribute float aF; attribute vec3 aB; varying float vF; varying vec3 vB; varying vec2 vU;',
      vb: 'vF=aF; vB=aB; vU=uv;',
      fh: 'varying float vF; varying vec3 vB; varying vec2 vU; uniform sampler2D uSp; uniform float uLed,uDay;',
      fc: `if(vF<.5){ vec2 cell=vec2(mod(vB.x,32.),floor(vB.x/32.)); vec2 su=vec2((cell.x+clamp(vU.x,.02,.98))/32.,1.-(cell.y+1.-clamp(vU.y,.004,.996))/2.); vec3 sp=texture2D(uSp,su).rgb; float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 ink=lum>.22?vec3(.012,.010,.014):vec3(.95,.82,.55); vec3 lab=lum>.55?vec3(.02,.018,.025):vec3(.92,.86,.72); vec3 base=mix(diffuseColor.rgb,lab,sp.g); vec3 ti=mix(ink,lab.r>.5?vec3(.012,.01,.014):vec3(.95,.82,.55),step(.5,sp.g)); diffuseColor.rgb=mix(base,ti,sp.r*.94)*(1.+sp.b*(.5-vU.x)*.6); } else if(vF>1.5){ diffuseColor.rgb=vec3(.86,.78,.60)*(.82+.18*step(.5,fract(vU.x*9.))); }`,
      fe: 'float gd=mix(.30,1.,vU.y*vU.y); totalEmissiveRadiance+=diffuseColor.rgb*vB.y*uLed*vec3(1.,.74,.42)*gd*(vF<.5?1.15:.8);',
    });
  }
  letter(ch, at) {
    const g = new T.Group(),
      cells = [],
      r = this.r;
    GLYPH[ch].forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v === '1') cells.push({ i, j, x: (i - 1) * CW, y: (4.5 - j) * CH, books: [] });
      }),
    );
    const cm = new T.InstancedMesh(caseGeo().clone(), this.mCase, cells.length),
      lit = this.litOf(cm, cells.length),
      m = new T.Matrix4();
    cells.forEach((c, k) => cm.setMatrixAt(k, m.makeTranslation(c.x, c.y, 0)));
    cm.castShadow = cm.receiveShadow = true;
    const L = [];
    cells.forEach((c, k) => {
      c.k = k;
      if (at === 2 && c.i === 1 && c.j === 2) {
        c.red = true;
        return;
      }
      let x = -CW / 2 + TH + 0.02;
      const end = CW / 2 - TH - 0.015,
        pile = r() < 0.16;
      if (pile) {
        let y = 0;
        const n = 2 + ((r() * 3) | 0);
        for (let q = 0; q < n; q++) {
          const w = 0.12 + r() * 0.07,
            h = 0.72 - q * 0.07;
          L.push({ c, w, h, d: 0.5, x: -0.02 + (r() - 0.5) * 0.06, y: y + w / 2, rz: Math.PI / 2, pile: 1 });
          y += w + 0.002;
        }
        return;
      }
      while (x < end - 0.07) {
        const w = 0.085 + r() * r() * 0.11 + r() * 0.03,
          h = 0.6 + r() * 0.28,
          d = 0.5 + r() * 0.14;
        if (x + w > end) break;
        const last = x + w + 0.1 > end && r() < 0.6;
        L.push({ c, w, h, d, x: x + w / 2 + (last ? 0.035 : 0), y: 0, rz: last ? 0.1 + r() * 0.06 : 0 });
        x += w + 0.003 + (last ? 0.1 : 0);
        if (r() < 0.04) x += 0.1;
      }
    });
    const bm = new T.InstancedMesh(bookGeo().clone(), this.mBook, L.length),
      aB = new T.InstancedBufferAttribute(new Float32Array(L.length * 3), 3);
    bm.geometry.setAttribute('aB', aB);
    aB.setUsage(T.DynamicDrawUsage);
    const col = new T.Color();
    L.forEach((b, k) => {
      b.k = k;
      b.id = (r() * 64) | 0;
      b.base = [b.x, -CH / 2 + TH + b.y, CD / 2 - 0.045 - b.d / 2 - r() * 0.05];
      b.c.books.push(b);
      aB.setXYZ(k, b.id, 0, r());
      bm.setColorAt(k, col.set(bookColor(b.id)));
    });
    bm.castShadow = bm.receiveShadow = true;
    g.add(cm, bm);
    Object.assign(g, { cells, L, cm, bm, lit, aB, ch });
    L.forEach((b) => this.putBook(g, b));
    this.s.add(g);
    return g;
  }
  litOf(m, n) {
    const a = new T.InstancedBufferAttribute(new Float32Array(n), 1);
    a.setUsage(T.DynamicDrawUsage);
    m.geometry.setAttribute('aLit', a);
    return a;
  }
  putBook(g, b, out = 0, rz = 0, up = 0) {
    const m = (this._m ??= new T.Matrix4()),
      q = (this._q ??= new T.Quaternion()),
      e = (this._e ??= new T.Euler()),
      p = (this._p ??= new T.Vector3()),
      s = (this._s ??= new T.Vector3());
    e.set(out * 0.12, 0, b.rz + rz);
    q.setFromEuler(e);
    if (b.pile) p.set(b.c.x + b.base[0] + b.h / 2, b.c.y + b.base[1], b.base[2] + out);
    else p.set(b.c.x + b.base[0] + (b.rz ? 0.0 : 0), b.c.y + b.base[1] + up, b.base[2] + out);
    s.set(b.w, b.h, b.d);
    m.compose(p, q, s);
    g.bm.setMatrixAt(b.k, m);
    g.bm.instanceMatrix.needsUpdate = true;
  }
  // light level of one shelf (0 asleep … 1 talking)
  light(g, c, v) {
    if (Math.abs((c.v ?? -1) - v) < 0.004) return;
    c.v = v;
    g.lit.setX(c.k, v);
    g.lit.needsUpdate = true;
    for (const b of c.books) g.aB.setY(b.k, v);
    g.aB.needsUpdate = true;
  }
}

/* ------------------------------------------------------------- the room */
const GAP = 0.55,
  BASE = 0.16;
export const WHISPERS = [
  ['“Call me Ishmael.”', 0],
  ['“Curiouser and curiouser!”', 7],
  ['“Pieces of eight!”', 2],
  ['“Listen to them—the children of the night.”', 4],
  ['“I am no bird; and no net ensnares me…”', 5],
  ['“You see, but you do not observe.”', 22],
  ['“Lord, what fools these mortals be!”', 17],
  ['“What is REAL?”', 31],
  ['“Second to the right, and straight on till morning.”', 27],
  ['“There is no place like home.”', 25],
  ['“Good hunting!”', 28],
  ['“The sea is everything.”', 1],
  ['“Poop-poop!”', 23],
  ['“Oh, oh! You hurt!”', 26],
  ['“Is the spring coming?”', 6],
  ['“I bid you welcome…”', 4],
  ['“Can’t repeat the past?”', 14],
  ['“But the Emperor has nothing at all on!”', 30],
  ['“Stop thief!”', 24],
  ['“What’s happened to me?”', 15],
  ['“Tell me, glass, tell me true!”', 29],
  ['“Ulla, ulla, ulla, ulla…”', 8],
  ['“Dead men don’t bite…”', 2],
  ['“Is there anybody there?”', 4],
];

export function canvasTex(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}
const ragged = (c, x0, y0, x1, y1, r, k = 5) => {
  c.beginPath();
  const nx = Math.round((x1 - x0) / 22),
    ny = 5;
  for (let i = 0; i <= nx; i++) c.lineTo(x0 + ((x1 - x0) * i) / nx, y0 + r() * k);
  for (let i = 1; i <= ny; i++) c.lineTo(x1 - r() * k * 1.6, y0 + ((y1 - y0) * i) / ny);
  for (let i = nx; i >= 0; i--) c.lineTo(x0 + ((x1 - x0) * i) / nx, y1 - r() * k);
  for (let i = ny - 1; i > 0; i--) c.lineTo(x0 + r() * k * 1.6, y0 + ((y1 - y0) * i) / ny);
  c.closePath();
};

Object.assign(Library.prototype, {
  size(asp) {
    this.asp = asp;
    this.cam.aspect = asp;
    this.cam.updateProjectionMatrix();
    const tall = asp < 0.95;
    if (this.tall !== tall) {
      this.tall = tall;
      this.build();
    }
    const k = Math.tan((16 * Math.PI) / 180);
    this.fit = (w, h) => Math.max(w / 2 / (k * asp), h / 2 / k);
  },
  build() {
    const { s, x, tall, u } = this;
    s.clear();
    this._lanes = null;
    this.day = undefined;
    this.wasBusy = null;
    this.r = rnd(0.137);
    const R = this.r;
    this.S = tall ? 1.5 : 1;
    // letters
    this.L = [...'SHHH'].map((c, i) => {
      const g = this.letter(c, i);
      g.home = tall ? [((i % 2 ? 1 : -1) * (LW + GAP)) / 2, BASE + (i < 2 ? LH + 0.42 : 0)] : [(i - 1.5) * (LW + GAP), BASE];
      g.position.set(g.home[0], g.home[1], 0);
      return g;
    });
    const X0 = tall ? 0 : 1.5 * (LW + GAP) + LW / 2 + 0.95 + LW / 2;
    this.O = [...'OUT'].map((c, i) => {
      const g = this.letter(c);
      g.home = tall ? [(i - 1) * (LW + GAP), BASE] : [X0 + i * (LW + GAP), BASE];
      g.visible = false;
      return g;
    });
    const wood = (this.wood = new T.MeshStandardMaterial({ color: '#0a2a22', roughness: 0.5 })),
      brass = new T.MeshStandardMaterial({ color: '#ffc21c', roughness: 0.35, metalness: 0.2 });
    for (const g of [...this.L, ...this.O]) {
      const p = new T.Mesh(new T.BoxGeometry(LW + 0.1, 0.12, CD + 0.12), wood);
      p.position.y = -0.06;
      p.castShadow = p.receiveShadow = true;
      g.add(p);
      if (this.O.includes(g)) {
        g.wh = [-1.2, 1.2].map((q) => {
          const w = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.14, 20), brass);
          w.rotation.x = Math.PI / 2;
          w.position.set(q, -0.02, FRONT + 0.1);
          w.castShadow = true;
          g.add(w);
          return w;
        });
      }
    }
    this.all = [...this.L, ...this.O].flatMap((g) => g.cells.map((c) => ({ g, c })));
    this.shh = this.all.filter((q) => this.L.includes(q.g) && !q.c.red);
    // wall and floor
    const lf = ['leaves8', 'leaves7', 'leaves1'].map((n) => x.paper.tex[n]?.image).filter(Boolean),
      wp = canvasTex(1024, 1024, (c, w, h) => {
        c.fillStyle = '#000';
        c.fillRect(0, 0, w, h);
        const tmp = document.createElement('canvas');
        tmp.width = tmp.height = 300;
        const q = tmp.getContext('2d', { willReadFrequently: true });
        const art = lf.map((im) => {
          q.clearRect(0, 0, 300, 300);
          const k = 280 / Math.max(im.width, im.height);
          q.drawImage(im, 10, 10, im.width * k, im.height * k);
          const d = q.getImageData(0, 0, 300, 300),
            a = d.data;
          for (let i = 0; i < a.length; i += 4) {
            const art = a[i + 3] > 185,
              l = a[i];
            a[i] = a[i + 1] = a[i + 2] = 255;
            a[i + 3] = art ? (l > 128 ? 70 : 215) : 0;
          }
          const o = document.createElement('canvas');
          o.width = o.height = 300;
          o.getContext('2d').putImageData(d, 0, 0);
          return o;
        });
        if (!art.length) return;
        const N = 4;
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const a = art[(i + j * 2) % art.length],
              px = ((i + (j % 2 ? 0.5 : 0)) * w) / N,
              py = (j * h) / N;
            for (const ox of [0, -w]) {
              c.save();
              c.translate(px + 128 + ox, py + 128);
              c.rotate((i + j) % 2 ? 0.5 : -0.5);
              c.scale((i % 2 ? -1 : 1) * 0.8, 0.8);
              c.globalAlpha = 0.9;
              c.drawImage(a, -150, -150);
              c.restore();
            }
          }
      });
    wp.colorSpace = T.NoColorSpace;
    wp.wrapS = wp.wrapT = T.RepeatWrapping;
    Object.assign(u, {
      uWp: { value: wp },
      uW1: { value: C('#0e3d32') },
      uW2: { value: C('#1d6a55') },
      uF1: { value: C('#3a2114') },
    });
    const wall = new T.Mesh(
      new T.PlaneGeometry(90, 34),
      patch(new T.MeshStandardMaterial({ roughness: 0.9 }), 'wall', u, {
        vh: 'varying vec3 vW;',
        vb: 'vW=(modelMatrix*vec4(position,1.)).xyz;',
        fh: 'varying vec3 vW; uniform sampler2D uWp; uniform vec3 uW1,uW2;',
        fc: 'float pat=texture2D(uWp,vW.xy/7.2).r; diffuseColor.rgb=mix(uW1,uW2,pat); float sk=smoothstep(1.02,1.0,vW.y); diffuseColor.rgb=mix(diffuseColor.rgb,uW1*.62,sk); diffuseColor.rgb*=1.-.5*smoothstep(.02,.0,abs(vW.y-1.01));',
      }),
    );
    wall.position.set(0, 17, -CD / 2 - 0.55);
    wall.receiveShadow = true;
    s.add(wall);
    const floor = new T.Mesh(
      new T.PlaneGeometry(90, 40),
      patch(new T.MeshStandardMaterial({ roughness: 0.42 }), 'floor', u, {
        vh: 'varying vec3 vW;',
        vb: 'vW=(modelMatrix*vec4(position,1.)).xyz;',
        fh: 'varying vec3 vW; uniform vec3 uF1; float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        fc: 'float pw=.62; float ix=floor(vW.z/pw); float ln=4.6; float iz=floor((vW.x+h1(vec2(ix,3.))*ln)/ln); vec2 fr=vec2(fract((vW.x+h1(vec2(ix,3.))*ln)/ln)*ln,fract(vW.z/pw)*pw); float gp=smoothstep(.022,.008,min(min(fr.x,ln-fr.x),min(fr.y,pw-fr.y))); float gr=.5+.5*sin(vW.x*1.3+sin(vW.z*26.+ix*9.)*1.6+h1(vec2(ix,iz))*30.); diffuseColor.rgb=uF1*(.72+.5*h1(vec2(ix,iz)))*(1.-gr*.10); diffuseColor.rgb*=1.-gp*.75;',
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = 19;
    floor.receiveShadow = true;
    s.add(floor);
    // light
    this.hemi = new T.HemisphereLight('#7fb8a8', '#1a2420', 0.5);
    s.add(this.hemi);
    this.spot = new T.SpotLight('#ffdfae', 0, 0, 0.1, 0.55, 0);
    this.spot.castShadow = true;
    this.spot.shadow.mapSize.set(x.lite ? 1024 : 2048, x.lite ? 1024 : 2048);
    this.spot.shadow.bias = -0.0006;
    this.spot.shadow.normalBias = 0.02;
    this.spot.shadow.camera.near = 1;
    this.spot.shadow.camera.far = 40;
    s.add(this.spot, this.spot.target);
    this.sun = new T.DirectionalLight('#fff4de', 0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(x.lite ? 1024 : 2048, x.lite ? 1024 : 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -22;
    sc.right = 22;
    sc.top = 16;
    sc.bottom = -8;
    sc.far = 60;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.radius = 3;
    s.add(this.sun, this.sun.target);
    this.moonL = new T.DirectionalLight('#7fa8ff', 0.5);
    this.moonL.position.set(-8, 9, 10);
    s.add(this.moonL);
    this.warm = new T.PointLight('#ffca7a', 0, 7, 1.6);
    s.add(this.warm);
    this.redL = new T.PointLight('#ff4a2a', 0, 9, 1.4);
    s.add(this.redL);
    // Tobi on a pile of books
    this.me = new Tobi(x.P, { torch: true }).real();
    this.me.root.scale.setScalar(this.S);
    s.add(this.me.root);
    this.at = tall ? [0.95, 2.3] : [2.75, 2.3];
    const pl = (n, px, pz, seed) => {
      const g = bookGeo().clone(),
        m = new T.InstancedMesh(g, this.mBook, n),
        a = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      g.setAttribute('aB', a);
      let y = 0;
      const q = rnd(seed),
        M4 = new T.Matrix4(),
        Q = new T.Quaternion(),
        e = new T.Euler();
      for (let i = 0; i < n; i++) {
        const w = (0.15 + q() * 0.07) * this.S,
          h = (1.25 - i * 0.06 + q() * 0.12) * this.S,
          d = (0.86 - i * 0.02) * this.S;
        e.set(0, 0, Math.PI / 2);
        Q.setFromEuler(e);
        const Q2 = new T.Quaternion().setFromEuler(new T.Euler(0, (q() - 0.5) * 0.34, 0));
        Q.premultiply(Q2);
        const off = new T.Vector3(h / 2, y + w / 2, 0).applyQuaternion(Q2);
        M4.compose(off, Q, new T.Vector3(w, h, d));
        m.setMatrixAt(i, M4);
        const id = (q() * 64) | 0;
        a.setXYZ(i, id, 0, 0);
        m.setColorAt(i, new T.Color(bookColor(id)));
        y += w + 0.002;
      }
      m.castShadow = m.receiveShadow = true;
      m.position.set(px, 0, pz);
      m.topY = y;
      s.add(m);
      return m;
    };
    this.pile = pl(4, this.at[0], this.at[1], 0.33);
    this.piles = [pl(6, this.at[0] + 1.9 * this.S, this.at[1] - 0.7, 0.71), pl(3, tall ? -1.9 : -7.4, 2.0, 0.55)];
    // the beam
    const bg = new T.CylinderGeometry(1, 0.055, 1, 40, 1, true);
    bg.translate(0, 0.5, 0);
    this.beam = new T.Mesh(
      bg,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { uA: { value: 1 } },
        vertexShader:
          'varying float y; varying vec3 n,e; void main(){ y=position.y; vec4 m=modelViewMatrix*vec4(position,1.); e=normalize(-m.xyz); n=normalize(normalMatrix*vec3(normal.x,0.,normal.z)); gl_Position=projectionMatrix*m; }',
        fragmentShader:
          'varying float y; varying vec3 n,e; uniform float uA; void main(){ float f=pow(abs(dot(normalize(n),normalize(e))),1.7); gl_FragColor=vec4(vec3(1.,.80,.46)*f*uA*(.30*pow(1.-y,1.6)+.035),0.); }',
      }),
    );
    this.beam.frustumCulled = false;
    s.add(this.beam);
    this.beam.renderOrder = 5;
    this.redbook();
    this.strips();
    this.morning();
  },
  // red cloth, yellow letters, do not
  redbook() {
    const { s, x } = this,
      w = 1.9,
      h = 2.62,
      d = 0.42,
      g = (this.rb = new T.Group()),
      red = '#d81f1c';
    const kh = x.paper.tex.keyhole9?.image;
    const cover = canvasTex(760, 1048, (c, W, H) => {
      c.fillStyle = red;
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = `rgba(${i % 2 ? '255,160,120' : '60,0,0'},.055)`;
        c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 14, 1);
      }
      c.strokeStyle = '#ffc21c';
      c.lineWidth = 9;
      c.strokeRect(38, 38, W - 76, H - 76);
      c.lineWidth = 3;
      c.strokeRect(54, 54, W - 108, H - 108);
      c.fillStyle = '#ffc21c';
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      const L = (t, y, sz, wt, st, mw) => {
        c.font = font(sz, wt, st);
        const m = c.measureText(t).width;
        if (m > mw) c.font = font((sz * mw) / m, wt, st);
        c.fillText(t, W / 2, y);
      };
      L('DO', 300, 230, 900, 125, 560);
      L('NOT', 505, 230, 900, 125, 580);
      L('OPEN', 706, 230, 900, 125, 580);
      if (kh) {
        const q = document.createElement('canvas');
        q.width = 130;
        q.height = Math.round((130 * kh.height) / kh.width);
        const k = q.getContext('2d');
        k.translate(0, q.height);
        k.scale(1, -1);
        k.drawImage(kh, 0, 0, q.width, q.height);
        const D = k.getImageData(0, 0, q.width, q.height),
          a = D.data;
        for (let i = 0; i < a.length; i += 4) {
          const dk = a[i] < 128 && a[i + 3] > 185;
          a[i + 3] = dk ? 255 : 0;
          a[i] = 255;
          a[i + 1] = 194;
          a[i + 2] = 28;
        }
        k.putImageData(D, 0, 0);
        c.drawImage(q, W / 2 - 65, 765, 130, q.height);
      }
    });
    const back = canvasTex(760, 1048, (c, W, H) => {
      c.fillStyle = '#ffc21c';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = '#d81f1c';
      c.lineWidth = 5;
      for (let y = -W; y < H + W; y += 26) {
        c.beginPath();
        for (let q = 0; q <= W; q += 20) c.lineTo(q, y + q * 0.5 + Math.sin(q * 0.05 + y) * 6);
        c.stroke();
      }
      c.fillStyle = '#f7efdc';
      ragged(c, 150, 380, W - 150, 640, rnd(0.3), 6);
      c.fill();
      c.fillStyle = '#17161b';
      c.textAlign = 'center';
      c.font = font(44, 500, 100, 'Literata');
      c.fillText('This book belongs to', W / 2, 490);
      c.font = '78px Hand';
      c.fillText('nobody. Put it back.', W / 2, 575);
    });
    const M = (o) => new T.MeshStandardMaterial({ roughness: 0.55, ...o }),
      cloth = M({ color: red }),
      pg = M({ color: '#efe3c6', roughness: 0.9 });
    const bc = new T.Mesh(new T.BoxGeometry(w, h, 0.05), cloth);
    bc.position.set(w / 2, 0, -d / 2);
    const sp = new T.Mesh(new T.BoxGeometry(0.05, h, d), cloth);
    sp.position.set(0, 0, 0);
    const pages = new T.Mesh(new T.BoxGeometry(w - 0.1, h - 0.14, d - 0.07), pg);
    pages.position.set(w / 2 - 0.02, 0, 0);
    const hinge = (this.hinge = new T.Group());
    hinge.position.set(0, 0, d / 2);
    const fc = new T.Mesh(new T.BoxGeometry(w, h, 0.05), [cloth, cloth, cloth, cloth, M({ map: cover }), M({ map: back })]);
    fc.position.set(w / 2, 0, 0);
    hinge.add(fc);
    this.portal = new T.Mesh(
      new T.PlaneGeometry(w - 0.16, h - 0.2),
      new T.ShaderMaterial({
        uniforms: { tP: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uOn: { value: 0 } },
        vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform sampler2D tP; uniform vec2 uRes; uniform float uOn; varying vec2 v; void main(){ vec3 c=texture2D(tP,gl_FragCoord.xy/uRes).rgb; vec2 q=min(v,1.-v)*vec2(1.7,2.4); float e=smoothstep(0.,.16,min(q.x,q.y)); c*=mix(.62,1.,mix(1.,e,1.-uOn)); gl_FragColor=vec4(c,0.); }',
      }),
    );
    this.portal.position.set(w / 2 - 0.02, 0, d / 2 - 0.025);
    this.portal.material.blending = T.NoBlending;
    g.add(bc, sp, pages, hinge, this.portal);
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    g.dims = [w, h, d];
    const H2 = this.L[2];
    g.cell = [H2.home[0], H2.home[1] + 2.5 * CH, 0];
    g.k0 = (CH - TH * 2 - 0.06) / h;
    s.add(g);
    // in the shelf we only see its spine
    this.rs = new T.Mesh(new T.BoxGeometry(0.2, 0.84, 0.56), [
      cloth,
      cloth,
      pg,
      cloth,
      M({
        map: canvasTex(96, 400, (c, W, H) => {
          c.fillStyle = red;
          c.fillRect(0, 0, W, H);
          c.fillStyle = '#ffc21c';
          c.fillRect(8, 14, W - 16, 6);
          c.fillRect(8, H - 20, W - 16, 6);
          c.save();
          c.translate(W / 2, H / 2);
          c.rotate(Math.PI / 2);
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = font(54, 900, 75);
          c.fillText('DO NOT OPEN', 0, 4, H - 70);
          c.restore();
        }),
      }),
      cloth,
    ]);
    this.rs.castShadow = true;
    s.add(this.rs);
    const cut = [
      ['cards3', 0.5, 0],
      ['key15', 0.34, '#ffc21c'],
      ['cards11', 0.5, 0],
      ['tea1', 0.6, '#f7efdc'],
      ['watch0', 0.5, '#ffc21c'],
      ['cards14', 0.5, 0],
      ['rabbit2', 0.72, '#f7efdc'],
      ['key2', 0.4, '#ffc21c'],
    ];
    this.bits = cut.map(([n, w2, f], i) => {
      const q = this.stand(n, w2, f);
      q.a = i * 2.399 + 0.4;
      return q;
    });
  },
  stand(n, w, fill, o = {}) {
    const q = this.x.paper.cut(n, w, {
      world: (this.pw ??= {
        uStep: { value: 0 },
        uAmb: { value: new T.Vector3(1, 1, 1) },
        uTorch: { value: new T.Vector4() },
        uTorchC: { value: new T.Vector3() },
        uLightDir: { value: new T.Vector2() },
      }),
      mode: fill ? 0 : 1,
      fill: fill || '#ffffff',
      gap: 0,
      ...o,
    });
    const m = q.face.material;
    m.depthTest = m.depthWrite = true;
    m.transparent = false;
    q.u.uLin.value = 1.1;
    q.visible = false;
    this.s.add(q);
    return q;
  },
  // things the books say, on slips of paper
  strips() {
    const mk = (txt, bg, ink, fam = 'Literata', wt = 500, px = 60) => {
      const q = document.createElement('canvas').getContext('2d');
      q.font = font(px, wt, 100, fam);
      const tw = Math.ceil(q.measureText(txt).width),
        W = tw + 90,
        H = Math.round(px * 1.9),
        t = canvasTex(W, H, (c) => {
          c.fillStyle = bg;
          ragged(c, 6, 6, W - 6, H - 6, rnd(txt.length * 0.137), 7);
          c.fill();
          c.font = font(px, wt, 100, fam);
          c.fillStyle = ink;
          c.textBaseline = 'middle';
          c.fillText(txt, 45, H / 2 + 3);
        });
      const h = 0.46,
        m = new T.Mesh(
          new T.PlaneGeometry((h * W) / H, h, 12, 1),
          new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }),
        );
      m.geometry.translate((h * W) / H / 2, 0, 0);
      m.w = (h * W) / H;
      m.visible = false;
      m.renderOrder = 8;
      this.s.add(m);
      return m;
    };
    const pal = [
      ['#f7efdc', '#17161b'],
      ['#ffc21c', '#17161b'],
      ['#f7efdc', '#17161b'],
      ['#ff6b4a', '#17161b'],
    ];
    this.slips = WHISPERS.map(([t], i) => mk(t, ...pal[i % 4]));
    const L = [
      '“FIRE!!!”',
      '“Hooray! Hooray! Hooray!”',
      '“Haw! Haw! Haw!”',
      '“There she blows!”',
      '“Prizes! Prizes!”',
      '“Hurrah!”',
      '“Caw! Caw!”',
      '“O my! O my! O my!”',
      '“At Last! At Last!”',
      '“Off with his head!”',
    ];
    this.louds = L.map((t, i) =>
      mk(
        t,
        ...[
          ['#e2261f', '#fff6e0'],
          ['#17161b', '#ffc21c'],
          ['#f7efdc', '#17161b'],
          ['#2450d6', '#fff6e0'],
        ][i % 4],
        'Archivo',
        900,
        62,
      ),
    );
  },
});

/* ------------------------------------------------------------- acting */
import * as M from '../moves.js';
const kf = (keys, p) => {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] <= p) i++;
  const a = keys[i],
    b = keys[i + 1],
    t = ss(a[0], b[0], p);
  return a[1].map((v, k) => lerp(v, b[1][k], t));
};
const hash = (a, b) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
Object.assign(Library.prototype, {
  // everything that only exists by daylight
  morning() {
    const { s, x, tall } = this;
    this.crew = [0, new T.Color(0.86, 0.11, 0.55), new T.Color(0.1, 0.42, 5.2)].map((c, i) => {
      const t = new Tobi(x.P, { coat: c || undefined }).real();
      t.root.scale.setScalar((i ? 0.92 : 1) * (tall ? 1.25 : 1));
      t.root.visible = false;
      s.add(t.root);
      return t;
    });
    this.ropes = [0, 1, 2].map(() => {
      const m = new T.Mesh(
        new T.CylinderGeometry(0.022, 0.022, 1, 6),
        new T.MeshStandardMaterial({ color: '#d9b98a', roughness: 0.9 }),
      );
      m.castShadow = true;
      m.visible = false;
      s.add(m);
      return m;
    });
    this.hoist = [0, 1].map(() => {
      const m = new T.Mesh(
        new T.CylinderGeometry(0.045, 0.045, 1, 8),
        new T.MeshStandardMaterial({ color: '#c79a5e', roughness: 0.9 }),
      );
      m.visible = false;
      s.add(m);
      return m;
    });
    const T0 = LH + BASE; // who came back with him, and where they stand: letter, x along its top, size, colour
    const A = [
      ['queen15', 0, 0.1, 2.5, 0],
      ['cards3', 0, 1.15, 0.72, 0],
      ['cards14', 0, 1.5, 0.72, 0],
      ['tiger3', 1, -0.1, 2.1, 0],
      ['rabbit0', 2, -0.45, 1.75, '#f7efdc'],
      ['horn12', 2, 0.95, 1.35, '#ffc21c'],
      ['monkey7', 3, 0.1, 1.7, 0],
      ['hare12', 4, 0, 2.3, '#ffc21c'],
      ['cow5', 5, 0, 2.2, '#f7efdc'],
      ['bike9', 6, 0.1, 1.9, '#ff6b4a'],
    ];
    this.cast = A.map(([n, l, ox, w, f]) => {
      const q = this.stand(n, w, f, { at: [0.5, 0.02] });
      q.l = [...this.L, ...this.O][l];
      q.ox = ox;
      q.up = T0;
      return q;
    });
    this.flyers = [
      ['whale10', 5.2, '#8fb0ff'],
      ['balloon2', 2.2, '#ff5a3c'],
      ['parrot8', 1.0, '#2fbf8f'],
    ].map(([n, w, f]) => {
      const q = this.stand(n, w, f);
      const l = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 14, 5), new T.MeshBasicMaterial({ color: '#3a2114' }));
      l.position.y = 7.3;
      q.add(l);
      return q;
    });
    // the sign
    const face = (a, b, bg, ink) =>
      canvasTex(1024, 512, (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.strokeStyle = ink;
        c.lineWidth = 12;
        c.strokeRect(26, 26, W - 52, H - 52);
        c.fillStyle = ink;
        c.textAlign = 'center';
        const L = (t, y, sz, mw) => {
          c.font = font(sz, 900, 125);
          const m = c.measureText(t).width;
          if (m > mw) c.font = font((sz * mw) / m, 900, 125);
          c.fillText(t, W / 2, y);
        };
        L(a, 270, 210, 880);
        L(b, 430, 130, 600);
      });
    const M0 = (q) => new T.MeshStandardMaterial({ roughness: 0.5, ...q }),
      edge = M0({ color: '#3a2114' });
    this.sign = new T.Group();
    const bd = new T.Mesh(new T.BoxGeometry(3.6, 1.8, 0.1), [
      edge,
      edge,
      edge,
      edge,
      M0({ map: face('QUIET', 'PLEASE', '#f7efdc', '#17161b') }),
      M0({ map: face('LOUD', 'PLEASE', '#e2261f', '#ffd84a') }),
    ]);
    bd.castShadow = true;
    bd.position.y = -1.35;
    this.sign.add(bd);
    for (const q of [-1.3, 1.3]) {
      const l = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 14, 6), edge);
      l.position.set(q, 6.55, 0);
      this.sign.add(l);
    }
    this.sign.visible = false;
    s.add(this.sign);
  },
  // the books talk behind his back. one slip at a time per slot, all of it a function of the clock
  // rows a voice can come from: [row, left edge, right edge]. no two voices ever share the same bit of wall
  lanes(loud) {
    const { tall } = this,
      key = loud ? 'l' : 's',
      Tx = this.at[0];
    if ((this._lanes ??= {})[key]) return this._lanes[key];
    const a = tall
      ? loud
        ? [
            [1, -3.5, 3.5],
            [6, -3.5, 3.5],
            [3, -3.5, 3.5],
            [8, -3.5, 3.5],
            [4, -3.5, 3.5],
          ]
        : [
            [1, -3.5, 3.5],
            [7, -3.5, Tx - 1.05],
            [4, -3.5, 3.5],
            [5, -3.5, 3.5],
            [3, -3.5, 3.5],
            [8, -3.5, Tx - 1.05],
            [6, -3.5, Tx - 1.0],
          ]
      : loud
        ? [
            [1, 0.1, 7.3],
            [3, -7.3, -0.1],
            [0, -7.3, -0.1],
            [2, 0.1, 7.3],
            [4, 0.1, 7.3],
            [2, -7.3, -0.1],
          ]
        : [
            [1, 0.1, 7.3],
            [2, -7.3, Tx - 1.1],
            [0, -7.3, -0.1],
            [3, -7.3, Tx - 1.1],
            [1, -7.3, -0.1],
            [0, 0.1, 7.3],
            [2, Tx + 1.5, 7.5],
            [3, Tx + 1.5, 7.5],
          ];
    return (this._lanes[key] = a.map(([row, x0, x1]) => ({
      row,
      x0,
      x1,
      cells: this.shh.filter((q) => {
        const r = q.c.j + (tall && q.g.home[1] < 3 ? 5 : 0),
          x = q.g.home[0] + q.c.x;
        return r === row && x > x0 - 0.3 && x < x1 + 0.3;
      }),
    })));
  },
  // the books talk behind his back. one voice at a time per lane, all of it a function of the clock
  talk(t, crowd, P, R, set, gain = 1) {
    const { tall } = this,
      loud = set === 'loud',
      K = (tall ? 1.7 : 1.16) * (loud ? 1.4 : 1),
      pool = loud ? this.louds : this.slips,
      L = this.lanes(loud),
      n = loud ? L.length : Math.round(lerp(tall ? 3 : 4, L.length, crowd)),
      busy = new Map(),
      { roof, floor, still } = this.x,
      free = roof != null,
      room = ((this.room ??= {})[set] ??= []),
      ease = 1 - Math.exp(-9 * cl(Math.min(0.1, t - (this.tt ?? t))));
    let said = 0;
    this.tt = t;
    if (free) this.cam.updateMatrixWorld();
    for (const q of this.slips) q.visible = false;
    for (const q of this.louds) q.visible = false;
    // (a recording has no spares, so that it joins up with the film's story frames)
    for (let j = 0; j < (free && !still ? L.length : n); j++) {
      const l = L[j],
        T1 = lerp(3.6, 2.1, crowd) + hash(j, 3) * 1.3,
        f = t / T1 + hash(j, 7) * 9,
        c = Math.floor(f),
        q = (f - c) * T1;
      // no voices behind the caption. on a short screen its words reach one row lower
      const hush = tall ? l.row < (this.x.lid < 4.05 ? 4 : 3) : l.row > 2 && l.x0 < 2;
      if (!l.cells.length || (!loud && crowd > 0.5 && hush)) continue;
      const cell = l.cells[Math.floor(hash(c, j + 11) * l.cells.length)],
        x = cell.g.position.x + cell.c.x,
        y = cell.g.position.y + cell.c.y,
        near = P ? ss(R * 0.8, R * 1.45, Math.hypot(x - P[0], y - P[1])) : 1;
      if (free) {
        // behind the header or the headline: roll the slip away, and let the next one in line speak
        const edge = (q) => V.set(x, y + 0.33 + q * K, FRONT + 0.34).project(this.cam).y * 5,
          may = +(said < n && edge(0.23) < roof && edge(-0.23) > floor);
        said += may;
        room[j] = lerp(room[j] ?? may, may, ease);
      }
      const amt = near * gain * (room[j] ?? 1),
        e = ss(0, 0.1, q) * (1 - ss(T1 - 0.35, T1 - 0.15, q)) * amt;
      if (e < 0.01) continue;
      busy.set(cell.c, e);
      cell.c.books.forEach((bk, i) => {
        if (i % 3 === c % 3)
          this.putBook(cell.g, bk, e * (0.16 + 0.05 * Math.sin(t * 21 + i)), 0.05 * Math.sin(t * 25 + i * 2) * e, 0.03 * e);
      });
      cell.g.moved = true;
      // every lane has its own few lines, so nobody says the same thing twice at once
      const W = l.x1 - l.x0,
        set0 = pool.filter((_, i) => i % L.length === j),
        fit = set0.filter((m) => m.w * K * 0.8 <= W),
        list = fit.length ? fit : set0,
        m = list[(c * 7 + j) % list.length],
        k = Math.min(K, W / m.w),
        w = m.w * k;
      m.visible = true;
      const sx = Math.max(0.001, Math.min(1.04, outBack(cl(q / 0.26))) * amt * (1 - ss(T1 - 0.3, T1 - 0.06, q))),
        off = cell.g.position.x - cell.g.home[0],
        a = l.x0 + off,
        b = l.x1 + off,
        px = Math.min(Math.max(x - 0.3, a), b - w),
        left = x > px + w * 0.6;
      m.scale.set(sx * k, k, 1);
      m.position.set(left ? px + w * (1 - sx) : px, y + 0.3 + 0.03 * Math.sin(t * 3 + j), FRONT + 0.34 + j * 0.012);
      m.rotation.set(-0.1, 0, (hash(c, j) - 0.5) * (W > 5 && w > 4 ? 0.07 : 0.13) + 0.01 * Math.sin(t * 17 + j));
    }
    this.wasBusy?.forEach((e, c) => {
      if (!busy.has(c)) {
        const g = this.L.find((g) => g.cells.includes(c)) || this.O.find((g) => g.cells.includes(c));
        c.books.forEach((b) => this.putBook(g, b));
      }
    });
    this.wasBusy = busy;
    return busy;
  },
  // on a phone the words need the lower half, so the opening moves up, and back a little, until his face is clear of them.
  // the still picture that comes first is placed by the same sums, in css/site.css
  lens(a) {
    const { cam, asp, tall } = this,
      { words } = this.x;
    let zoom = 1,
      up = 0;
    if (a && tall && words) {
      const u0 = Math.min(asp / 7.7, 1 / 14.6),
        u = Math.min(u0, Math.max(0.78 * u0, (words.at - words.top) / (CHIN + CROWN)));
      zoom = lerp(1, u / u0, a);
      up = a * Math.max(0, 0.5 - words.at + CHIN * u);
    }
    if (cam.zoom === zoom && this.up === up) return;
    cam.zoom = zoom;
    this.up = up;
    cam.setViewOffset(asp, 1, 0, up, asp, 1);
  },
  night(p, t) {
    const { cam, tall, x, me, at, S, u } = this;
    this.mode(0);
    this.lens(1 - ss(0.055, 0.15, p));
    const st = Math.floor(t * 12) / 12,
      D = (this.D ??= {});
    const D0 = (this.D0 = tall ? this.fit(7.7, 14.6) : this.fit(15.4, 8.6)),
      Tx = at[0],
      Ry = this.rb.cell[1],
      Rx = this.rb.cell[0],
      hold = this.hold ?? 0;
    // camera
    const base = tall ? [0, 5.6, D0, 0, 4.45, 0] : [0, 2.75, D0, 0, 2.28, 0],
      near = tall ? [Tx - 0.1, 3.9, 11.6, Tx - 0.1, 3.6, 0] : [Tx - 2.05, 2.15, 8.7, Tx - 2.05, 1.95, 0],
      near2 = tall ? [Tx - 0.2, 3.8, 11.2, Tx - 0.2, 3.55, 0] : [Tx - 1.9, 2.1, 8.4, Tx - 1.9, 1.9, 0],
      cho = tall ? [0.2, 5.9, D0 * 0.93, 0.1, 5.2, 0] : [-0.7, 3.0, D0 * 0.88, -0.5, 2.62, 0],
      red = tall ? [Rx, Ry + 0.3, 8.2, Rx, Ry + 0.2, 0] : [Rx, Ry + 0.1, 5.6, Rx, Ry, 0],
      out = tall ? [Rx + 0.25, Ry + 0.3, 9.0, Rx + 0.25, Ry + 0.15, 0] : [Rx + 0.1, Ry + 0.25, 7.6, Rx + 0.1, Ry + 0.1, 0];
    const c = kf(
        [
          [0, base],
          [0.055, base],
          [0.15, near],
          [0.31, near2],
          [0.4, cho],
          [0.5, cho],
          [0.585, red],
          [0.64, red],
          [0.74, out],
          [0.82, out],
        ],
        p,
      ),
      w = 1 - ss(0.55, 0.62, p);
    const sway = [0.1 * Math.sin(t * 0.37) + (x.ptr.nx || 0) * 0.55 * w, 0.06 * Math.sin(t * 0.51) + (x.ptr.ny || 0) * 0.22 * w];
    // the book: wobbles, leaps, opens, swallows you
    const rb = this.rb,
      W = rb.dims[0],
      leap = ss(0.62, 0.735, p),
      open = ss(0.735, 0.84, p),
      dive = ss(0.82, 0.995, p),
      wob = ss(0.575, 0.6, p) * (1 - ss(0.62, 0.64, p));
    const bz = c[2] - (tall ? 6.6 : 5.0),
      ctr = [c[0] + open * W * 0.5, c[1] - 0.02];
    this.rs.visible = leap < 0.02;
    this.rs.position.set(Rx + 0.0, Ry - CH / 2 + TH + 0.42, FRONT - 0.3 + wob * (0.1 + 0.1 * Math.sin(t * 31)));
    this.rs.rotation.set(0, 0, wob * 0.14 * Math.sin(t * 37));
    rb.visible = leap >= 0.02;
    const k = lerp(0.3, 1, outCub(leap));
    rb.scale.setScalar(k);
    const spin = 1 - leap;
    rb.position.set(
      lerp(Rx, ctr[0] - W * 0.5 * 1, outCub(leap)),
      lerp(Ry, ctr[1], outCub(leap)) + Math.sin(leap * Math.PI) * 0.5 + 0.04 * Math.sin(t * 1.7) * leap * (1 - dive),
      lerp(FRONT + 0.2, bz, leap),
    );
    rb.rotation.set(
      -0.1 * leap * (1 - dive) + spin * 0.3,
      spin * 2.2 + 0.1 * Math.sin(t * 0.9) * leap * (1 - dive) - 0.16 * leap * (1 - open),
      spin * -0.7 + 0.03 * Math.sin(t * 1.3) * (1 - dive),
    );
    this.hinge.rotation.y = -open * 2.86 - 0.02 * Math.sin(t * 2) * open;
    // eye: dive into the page
    const pagePos = new T.Vector3(W / 2 - 0.02, 0, rb.dims[2] / 2 - 0.025)
        .applyEuler(rb.rotation)
        .multiplyScalar(k)
        .add(rb.position),
      kk = Math.tan((16 * Math.PI) / 180),
      dz = Math.min(((W - 0.16) * 0.5) / (kk * this.asp), ((rb.dims[1] - 0.2) * 0.5) / kk) * 0.9;
    const e = dive * dive * (3 - 2 * dive);
    cam.position.set(lerp(c[0] + sway[0], pagePos.x, e), lerp(c[1] + sway[1], pagePos.y, e), lerp(c[2], pagePos.z + dz, e));
    cam.lookAt(lerp(c[3], pagePos.x, e), lerp(c[4], pagePos.y, e), lerp(c[5], pagePos.z, ss(0, 0.4, dive)));
    cam.updateMatrixWorld();
    this.portal.material.uniforms.uOn.value = ss(0.55, 0.95, dive);
    this.portalOn = open > 0.02 && leap > 0.5;
    this.bits.forEach((q, i) => {
      const f = cl((p - 0.755 - i * 0.006) / 0.16),
        o = outCub(f);
      q.visible = f > 0 && f < 1 && dive < 0.8;
      const R = o * (tall ? 1.7 : 2.7),
        a = q.a;
      q.position.set(
        pagePos.x + Math.cos(a) * R,
        pagePos.y + Math.sin(a) * R * (tall ? 1.4 : 0.75) + 0.3 * o,
        pagePos.z + 0.15 + o * 1.5,
      );
      q.rotation.set(0, 0, a + f * 4 * (i % 2 ? 1 : -1));
      q.scale.setScalar(Math.min(1, f * 7) * (1 - ss(0.8, 1, f)));
    });
    // where the light points
    const ray = (this._ray ??= new T.Raycaster()),
      auto = () => {
        const a = t * 0.42;
        return tall
          ? [Math.sin(a * 1.3) * 2.5, 5.7 + Math.sin(a * 0.9 + 1) * 4.4]
          : [Math.sin(a) * 5.6 - 0.6, 2.9 + Math.sin(a * 1.7 + 0.6) * 1.7];
      };
    let P = auto();
    const on = (x.ptr.on || 0) * (1 - ss(0.3, 0.36, p));
    if (on > 0) {
      ray.setFromCamera(new T.Vector2(x.ptr.nx, x.ptr.ny), cam);
      const o = ray.ray.origin,
        d = ray.ray.direction,
        q = (FRONT - o.z) / d.z,
        hx = cl(o.x + d.x * q, -9, 9),
        hy = cl(o.y + d.y * q, 0.1, tall ? 13 : 7.2);
      P = [lerp(P[0], hx, on), lerp(P[1], hy, on)];
    }
    const turn = ss(0.355, 0.385, p) * (1 - ss(0.515, 0.535, p)),
      aw = tall ? [3.4, 0.3] : [9.5, 1.0];
    P = [lerp(P[0], aw[0], turn), lerp(P[1], aw[1], turn)];
    const toR = ss(0.53, 0.56, p);
    P = [lerp(P[0], Rx, toR), lerp(P[1], Ry, toR)];
    if (p > 0.12 && p < 0.36 && !on) {
      const q = ss(0.12, 0.15, p) * (1 - ss(0.33, 0.36, p));
      P = [
        lerp(P[0], Tx - (tall ? 2.6 : 4.4) + Math.sin(t * 0.6) * 0.5, q),
        lerp(P[1], (tall ? 2.6 : 1.5) + Math.sin(t * 0.8) * 0.3, q),
      ];
    }
    {
      const rx = tall ? 2.0 : 1.75,
        top = this.pile.topY + 2.5 * S,
        dx = P[0] - Tx,
        v = ss(top + 1.2, top + 0.1, P[1]);
      if (Math.abs(dx) < rx && toR < 0.01) P = [Tx + lerp(dx, (dx < 0 ? -1 : 1) * rx, v), P[1]];
    }
    if (D.P === undefined || x.still) D.P = P;
    D.P = [D.P[0] + (P[0] - D.P[0]) * 0.14, D.P[1] + (P[1] - D.P[1]) * 0.14];
    P = D.P;
    // Tobi on his pile
    const r = me.root;
    r.position.set(at[0], this.pile.topY, at[1]);
    const sh = [at[0], this.pile.topY + 1.15 * S, at[1]],
      d = [P[0] - sh[0], P[1] - sh[1], FRONT + 1.7 - sh[2] + (turn > 0.5 ? 1 : 0)],
      yaw = -0.12;
    const cy = Math.cos(-yaw),
      sy = Math.sin(-yaw),
      dl = [d[0] * cy + d[2] * sy, d[1], -d[0] * sy + d[2] * cy];
    let ps = M.ladder(t, [dl[0], dl[1], Math.max(dl[2], 0.6)], {
      hl: [-0.4, 0.66 + 0.02 * Math.sin(t * 2), 0.16],
      hls: 'mitt',
      el: [-1, -0.2, -0.5],
    });
    const seeC = ss(0.13, 0.17, p) * (1 - ss(0.3, 0.34, p));
    if (seeC > 0) {
      const h = 0.5 + 0.5 * Math.sin(t * 0.8);
      ps.head = [lerp(ps.head[0], -0.04, seeC), lerp(ps.head[1], -0.32 + 0.1 * h, seeC), ps.head[2]];
      ps.look = [lerp(ps.look[0], -0.2, seeC), lerp(ps.look[1], 0.05, seeC)];
    }
    const hush = ss(0.205, 0.245, p) * (1 - ss(0.3, 0.334, p));
    if (hush > 0) ps = M.shush(ps, hush, ss(0.245, 0.262, p) * (1 - ss(0.29, 0.302, p)), t);
    if (p > 0.53 && p < 0.72) {
      ps.mouth = [0.4, 0.5, -0.5];
      ps.lid = 0;
      ps.pupil = 0.3;
      ps.brow = [0.8, 0.1];
    }
    me.set(ps);
    r.rotation.y = yaw;
    r.updateMatrixWorld(true);
    const tip = (this._t ??= new T.Vector3());
    me.beam.getWorldPosition(tip);
    const Pv = (this._pv ??= new T.Vector3());
    Pv.set(P[0], P[1], FRONT);
    const L = this.spot,
      R = (tall ? 1.7 : 1.5) * lerp(1, 0.74, toR),
      power = 1 - ss(0.74, 0.84, p) * 0.85,
      flick = 1 - 0.03 * Math.sin(t * 47);
    L.position.set(lerp(tip.x, P[0], 0.55), lerp(tip.y, P[1], 0.5) + 0.4, 10.5);
    L.target.position.copy(Pv);
    L.angle = Math.atan((R * 1.25) / L.position.distanceTo(Pv));
    L.penumbra = 0.45;
    L.intensity = 10.5 * power * flick;
    const b = this.beam,
      dir = (this._d ??= new T.Vector3());
    dir.subVectors(Pv, tip);
    const len = dir.length();
    b.position.copy(tip);
    b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.multiplyScalar(1 / len));
    b.scale.set(R * 0.92, len, R * 0.92);
    b.material.uniforms.uA.value = 0.95 * power * flick * (1 - toR * 0.35);
    this.warm.position.set(at[0] - 0.7, this.pile.topY + 1.9 * S, at[1] + 2.0);
    this.warm.intensity = 5.2 * S * S * power;
    this.redL.position.copy(rb.position).add(new T.Vector3(W * 0.6, 0.1, 1.6));
    this.redL.intensity = leap * 6 + open * 2.5;
    this.redL.color.set(open > 0.3 ? '#ffb27a' : '#ff5a3a');
    const crowd = turn,
      gain = (1 - ss(0.525, 0.545, p)) * (1 - ss(0.12, 0.15, p) * (1 - ss(0.375, 0.39, p))),
      busy = this.talk(t, crowd, turn > 0.5 ? null : P, R, 'soft', gain);
    this.P = P;
    this.R = R;
    this.gain = gain;
    this.crowd = crowd;
    this.talking = busy.size;
    for (const { g, c } of this.all) {
      if (!g.visible) continue;
      const wx = g.position.x + c.x,
        wy = g.position.y + c.y,
        n = c.red ? 1 : ss(R * 0.8, R * 1.7, Math.hypot(wx - P[0], wy - P[1])),
        id = 0.46 + 0.06 * Math.sin(t * 0.7 + c.x * 2 + c.y) + (busy.get(c) || 0) * (0.85 + 0.15 * Math.sin(t * 29 + c.y * 5));
      this.light(g, c, (c.red ? 0.8 + wob * 0.5 * Math.sin(t * 33) + leap * 0.4 : id * lerp(0.25, 1, n)) * (1 - leap * 0.55));
    }
  },
  mode(day) {
    const u = this.u;
    if (this.day === day) return;
    this.day = day;
    const n = !day;
    this.hemi.intensity = n ? 0.95 : 2.7;
    this.hemi.color.set(n ? '#7fb8a8' : '#fdfaf2');
    this.hemi.groundColor.set(n ? '#1a2420' : '#e6d3b4');
    this.moonL.intensity = n ? 0.55 : 0;
    this.sun.intensity = n ? 0 : 3.6;
    this.sun.visible = !n;
    this.spot.visible = this.beam.visible = this.me.root.visible = n;
    this.warm.visible = n;
    this.redL.visible = n;
    for (const q of [this.pile, ...this.piles]) q.visible = n;
    u.uLed.value = n ? 1 : 0;
    u.uW1.value.set(n ? '#0e3d32' : '#ffce2e');
    u.uW2.value.set(n ? '#1d6a55' : '#ffe07a');
    u.uF1.value.set(n ? '#3a2114' : '#b3703c');
    u.uCase.value.set(n ? '#0d3b30' : '#0f5a48');
    u.uLip.value.set(n ? '#f3e8cf' : '#fff6e2');
    this.wood.color.set(n ? '#0a2a22' : '#0c4538');
    for (const q of [...this.crew.map((c) => c.root), ...this.ropes, this.sign, ...this.cast, ...this.flyers]) q.visible = !n;
    for (const q of this.bits) q.visible = false;
    if (!n) {
      this.rb.visible = this.rs.visible = false;
      this.portalOn = false;
    }
    for (const g of this.O) g.visible = !n;
    for (const h of this.hoist) h.visible = false;
    for (const { g, c } of this.all) this.light(g, c, 0);
  },
  home(p, t) {
    const { cam, tall, x } = this;
    this.mode(1);
    this.lens(0);
    const D1 = tall ? this.fit(11.4, 20.2) : this.fit(26.0, 10),
      D0 = tall ? this.fit(7.9, 17.4) : this.fit(15.8, 9.9),
      cx = tall ? 0 : (this.L[0].home[0] + this.O[2].home[0]) / 2,
      roll = ss(0.16, 0.5, p),
      pull = ss(0.1, 0.46, p);
    const lift = tall ? ss(0.1, 0.3, p) * (LH + 0.55) : 0,
      land = tall ? 1 - 0.06 * Math.sin(cl((p - 0.5) / 0.05) * Math.PI) : 1;
    const c = tall
      ? [0, lerp(6.4, 9.6, pull), lerp(D0, D1, pull), 0, lerp(6.3, 9.3, pull)]
      : [lerp(-0.5, cx, pull), lerp(3.4, 4.3, pull), lerp(D0, D1, pull), lerp(0, cx, pull), lerp(3.75, 4.7, pull)];
    const jolt = Math.max(0, 1 - Math.abs(p - 0.5) / 0.03) * 0.1 * Math.sin(t * 60);
    cam.position.set(c[0] + (x.ptr.nx || 0) * 0.7 + 0.1 * Math.sin(t * 0.4), c[1] + (x.ptr.ny || 0) * 0.3 + jolt, c[2]);
    cam.lookAt(c[3], c[4] + jolt, 0);
    cam.updateMatrixWorld();
    this.L.forEach((g, i) => {
      g.position.set(g.home[0], g.home[1] + lift * land, 0);
      g.rotation.z = tall && lift > 0.1 && p < 0.5 ? 0.012 * Math.sin(t * 2 + i) : 0;
    });
    this.hoist.forEach((h, i) => {
      h.visible = tall;
      h.scale.y = 20;
      h.position.set((i ? 1 : -1) * 1.8, this.L[0].position.y + LH + 10, -0.1);
    });
    const v = [],
      from = tall ? 13 : 24;
    this.O.forEach((g, i) => {
      const q = cl((roll - i * 0.1) / 0.8),
        e = q < 1 ? 1 - (1 - q) ** 2.2 : 1,
        X = g.home[0] + (1 - e) * (from + i * 4);
      g.position.set(X, g.home[1] + 0.16, 0);
      g.rotation.z = (1 - e) * 0.02 * Math.sin(t * 13 + i);
      g.wh.forEach((w) => {
        w.rotation.set(Math.PI / 2, 0, 0);
        w.rotation.y = X / 0.17;
      });
      v[i] = e;
    });
    // each letter has its own librarian on a rope
    this.crew.forEach((k, i) => {
      const g = this.O[i],
        e = v[i],
        S = k.root.scale.x,
        done = ss(0.985, 1, e),
        px = g.position.x - LW / 2 - 2.0 * S - (tall ? 0.1 : 0.3),
        z = FRONT + 1.1 + i * 0.25,
        f = -(g.position.x / 1.15) + i * 0.3;
      const stand = tall ? [(i - 1) * 3.3, 0, 3.6] : [g.home[0] - (i ? i * 0.55 : 0.4), 0, 3.0];
      const pulling = done < 1;
      let ps;
      if (pulling) {
        ps = M.tow(f);
        k.root.rotation.y = -Math.PI / 2;
      } else {
        ps = M.cheer(t * 1.25 + i * 0.27);
        k.root.rotation.y = -0.15 + i * 0.12;
      }
      const m = ss(0.5, 0.56, p);
      k.root.position.set(lerp(px, stand[0], m), 0, lerp(z, stand[2], m));
      if (m > 0 && m < 1) {
        ps = M.run(t * 2.1 + i * 0.3);
        k.root.rotation.y = stand[0] > px ? 1.2 : -1.2;
      }
      k.set(ps);
      k.root.visible = g.position.x < g.home[0] + from + 3;
      k.root.updateMatrixWorld(true);
      const r = this.ropes[i];
      r.visible = pulling && k.root.visible;
      if (r.visible) {
        const a = (this._a ??= new T.Vector3()),
          b = (this._b ??= new T.Vector3());
        k.hands[1].getWorldPosition(a);
        b.set(g.position.x - LW / 2 + 0.05, g.position.y + 0.5, FRONT + 0.05);
        r.position.copy(a).add(b).multiplyScalar(0.5);
        r.scale.y = a.distanceTo(b);
        r.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      }
    });
    this.cast.forEach((q, i) => {
      const g = q.l,
        late = this.O.includes(g) ? 0.5 : 0.02,
        k = outBack(cl((p - late - (i % 4) * 0.025) / 0.07));
      q.visible = k > 0.01 && g.visible;
      q.scale.set(1, Math.max(0.01, k), 1);
      if (tall && i > 3) {
        q.visible &&= i === 7 || i === 8;
        q.position.set(i === 7 ? -1.75 : 1.75, 0, 2.6);
        q.scale.set(0.8, 0.8 * Math.max(0.01, k), 1);
        return;
      }
      q.position.set(g.position.x + q.ox, g.position.y + LH + 0.0, -0.05 + (i % 3) * 0.12);
      q.rotation.set((1 - k) * -1.2, 0.1 * Math.sin(t * 1.1 + i), 0.05 * Math.sin(t * 3.1 + i * 1.3) * (p > 0.5 ? 1.6 : 1));
    });
    this.flyers.forEach((q, i) => {
      q.visible = true;
      const X = tall ? [-2.6, 4.7, -4.7][i] : [lerp(-1, cx - 7.6, pull), cx + 9.4, cx + 5.4][i],
        Y = tall ? [40, 15.4, 13.4][i] : [10.6, 10.0, 10.4][i];
      q.position.set(X + 0.5 * Math.sin(t * 0.4 + i * 2), Y + 0.18 * Math.sin(t * 0.9 + i), 1 + i * 0.3);
      q.rotation.z = 0.07 * Math.sin(t * 0.8 + i);
    });
    const sg = this.sign,
      fl = ss(0.62, 0.7, p),
      over = Math.sin(cl((p - 0.62) / 0.16) * Math.PI * 5) * (1 - ss(0.66, 0.8, p)) * 0.28;
    sg.visible = p > 0.3;
    sg.position.set(tall ? 0 : cx, lerp(tall ? 26 : 16, tall ? 3.95 + 1.35 : 3.0, outBack(ss(0.44, 0.6, p))), 4.4);
    sg.scale.setScalar(tall ? 1.0 : 1.15);
    sg.rotation.y = fl * Math.PI + over;
    sg.rotation.z = 0.02 * Math.sin(t * 1.5);
    if (!tall) ((sg.position.y = lerp(19, 11.4, outBack(ss(0.42, 0.58, p)))), (sg.position.z = 1.5));
    const sn = this.sun;
    sn.position.set(c[3] - 12, 17, 15);
    sn.target.position.set(c[3] + 2, 2, 0);
    this.talk(t, ss(0.02, 0.2, p), null, 1, 'loud', ss(0.03, 0.12, p));
    this.day2 = p;
  },
  frame(p, t, mode) {
    mode === 'home' ? this.home(p, t) : this.night(p, t);
    if (this.pw) this.pw.uStep.value = Math.floor(t * 8) % 97;
  },
});

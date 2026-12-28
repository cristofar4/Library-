// Prints a 3D figure as a die-cut Victorian engraving: outlines, form-following hatching, flat spot colour
// slightly out of register, white paper border.
import * as T from '../../vendor/three.module.min.js';

const FS = `precision highp float; uniform sampler2D t0,t1; uniform vec2 px; uniform float uLine,uPer,uBorder,uBoil,uShift,uFlat; uniform vec3 uInk,uPaper; in vec2 v; out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cov(vec2 u){return step(.004,texture(t1,u).a);}
void main(){
 vec2 w=vec2(noise(v*26.+uBoil*7.3),noise(v*26.+19.+uBoil*5.1))-.5; vec2 u=v+w*px*uLine*1.1;
 vec4 g=texture(t1,u); float c=step(.004,g.a);
 // border: is there any figure nearby?
 float near=c,b=uBorder; if(c<.5){ for(int i=0;i<20;i++){float a=float(i)*.31416; vec2 d=vec2(cos(a),sin(a)); near=max(near,max(cov(u+d*px*b),cov(u+d*px*b*.55)));} }
 if(near<.5){o=vec4(0.);return;}
 vec3 col=uPaper; 
 if(c>.5||true){
  vec4 a=texture(t0,u-px*vec2(uShift,-uShift*.7)); float ca=cov(u-px*vec2(uShift,-uShift*.7)); vec4 m=texture(t0,u); 
  float dark=1.-smoothstep(.10,.30,dot(m.rgb,vec3(.3,.6,.1)));
  if(c>.5&&m.a>.94) col=min(uPaper,m.rgb); else if(ca>.5&&dot(a.rgb,vec3(.3,.6,.1))>.16) col=min(uPaper,mix(a.rgb,a.rgb*1.12+.05,.6));
  if(c>.5){
   vec2 n=g.xy*2.-1.; float L=m.a; float per=uPer; vec2 q=v/px; 
   float s1=(q.x*.62+q.y*.78)/per+n.x*2.3-n.y*1.4; float s2=(q.x*.80-q.y*.60)/per+n.x*1.2+n.y*2.4; float jit=(noise(q/per*.35)-.5)*.16;
   float t1_=abs(fract(s1)-.5)*2., t2_=abs(fract(s2)-.5)*2.; float aa=2.2/per;
   float flat_=step(.94,m.a); float dk=clamp((.70-L)*1.55+jit,0.,.94), dk2=clamp((.40-L)*2.1+jit,0.,.8);
   float ink=smoothstep(dk+aa,dk-aa,t1_)*step(.03,dk); ink=max(ink,smoothstep(dk2+aa,dk2-aa,t2_)*step(.03,dk2)); ink*=1.-flat_; 
   if(dark>.5&&flat_<.5){ float li=clamp((L-.22)*1.25+jit,0.,.62); col=mix(uInk,uPaper,smoothstep(li+aa,li-aa,t1_)*step(.05,li)*.92); ink=0.; }
   col=mix(col,uInk,ink*uFlat);
  }
  // outlines
  float e=0.; for(int i=0;i<8;i++){float an=float(i)*.7854; vec4 h=texture(t1,u+vec2(cos(an),sin(an))*px*uLine); float hc=step(.004,h.a); 
   float dz=abs(h.b-g.b)*min(hc,c); float di=step(.004,abs(h.a-g.a)); float dn=length(h.xy-g.xy); e=max(e,abs(hc-c)); e=max(e,di*smoothstep(.02,.05,dz+dn*.06)); e=max(e,smoothstep(.10,.16,dz)); e=max(e,smoothstep(.42,.62,dn)*c); }
  col=mix(col,uInk,e);
 }
 o=vec4(col,1.);
}`;

export class InkPrinter {
  constructor(r) {
    this.r = r;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    this.scene = new T.Scene();
    this.mat = new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: 'in vec3 position; out vec2 v; void main(){v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: FS,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        t0: { value: null },
        t1: { value: null },
        px: { value: new T.Vector2() },
        uLine: { value: 2 },
        uPer: { value: 6 },
        uBorder: { value: 12 },
        uBoil: { value: 0 },
        uShift: { value: 2.5 },
        uFlat: { value: 1 },
        uInk: { value: new T.Color(0.06, 0.055, 0.07) },
        uPaper: { value: new T.Color(0.985, 0.965, 0.92) },
      },
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new T.Mesh(g, this.mat);
    this.quad.frustumCulled = false;
    this.qs = new T.Scene();
    this.qs.add(this.quad);
    this.qc = new T.Camera();
  }
  // a printable surface: size in world units, res in pixels per unit
  sheet(w, h, cy, res) {
    const W = Math.round(w * res),
      H = Math.round(h * res),
      g = new T.WebGLRenderTarget(W, H, {
        count: 2,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        type: T.HalfFloatType,
        samples: 0,
      }),
      o = new T.WebGLRenderTarget(W, H, {
        minFilter: T.LinearMipmapLinearFilter,
        magFilter: T.LinearFilter,
        generateMipmaps: true,
        depthBuffer: false,
        anisotropy: 4,
      });
    return {
      w,
      h,
      cy,
      res,
      g,
      o,
      tex: o.texture,
      dispose() {
        g.dispose();
        o.dispose();
      },
    };
  }
  print(fig, sh, { boil = 0, border = 0.045, line = 0.0075, per = 0.024, yaw = 0, shift = 0.009, ink, paper } = {}) {
    const { r, cam, scene, mat } = this,
      u = mat.uniforms,
      old = r.getRenderTarget(),
      auto = r.autoClear,
      a = r.getClearAlpha(),
      col = r.getClearColor(new T.Color()).clone(),
      shadow = r.shadowMap.autoUpdate;
    cam.left = -sh.w / 2;
    cam.right = sh.w / 2;
    cam.top = sh.h / 2;
    cam.bottom = -sh.h / 2;
    cam.position.set(0, sh.cy, 12);
    cam.updateProjectionMatrix();
    const parent = fig.parent;
    scene.add(fig);
    r.shadowMap.autoUpdate = false;
    r.setClearColor(0, 0);
    r.autoClear = true;
    r.setRenderTarget(sh.g);
    r.clear();
    r.render(scene, cam);
    u.t0.value = sh.g.textures[0];
    u.t1.value = sh.g.textures[1];
    u.px.value.set(1 / sh.g.width, 1 / sh.g.height);
    u.uLine.value = Math.max(1, line * sh.res);
    u.uPer.value = Math.max(3.2, per * sh.res);
    u.uBorder.value = border * sh.res;
    u.uBoil.value = boil;
    u.uShift.value = shift * sh.res;
    if (ink) u.uInk.value.set(ink);
    if (paper) u.uPaper.value.set(paper);
    r.setRenderTarget(sh.o);
    r.render(this.qs, this.qc);
    r.setRenderTarget(old);
    r.setClearColor(col, a);
    r.autoClear = auto;
    r.shadowMap.autoUpdate = shadow;
    scene.remove(fig);
    if (parent) parent.add(fig);
  }
}

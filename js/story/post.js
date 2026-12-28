// The last layer: develops the 3D set like film, and cuts from one page to the next with scissors.
import * as T from '../../vendor/three.module.min.js';
import { DIST } from './paper.js';
const FS = `precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA,tB; uniform vec2 uRes; uniform float uAsp,uK,uT,uGA,uGB,uR0,uExp; uniform int uKind; uniform vec2 uC; uniform vec3 uFold;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 neutral(vec3 c){ float s=.8-.04,d=.15; float x=min(c.r,min(c.g,c.b)); float of=x<.08?x-6.25*x*x:.04; c-=of; float p=max(c.r,max(c.g,c.b)); if(p<s)return c; float dd=1.-s; float np=1.-dd*dd/(p+dd-s); c*=np/p; float g=1.-1./(d*(p-np)+1.); return mix(c,vec3(np),g); }
vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
vec3 dev(sampler2D t,vec2 u,float g){ vec4 s=texture(t,u); if(g<.5)return s.rgb; vec3 b=vec3(0.); float w=0.; for(int i=0;i<3;i++){ float L=3.+float(i)*1.4; vec2 px=exp2(L)/uRes*.75; for(int k=0;k<4;k++){ vec2 q=vec2(k==0||k==3?1.:-1.,k<2?1.:-1.)*px; vec4 m=textureLod(t,u+q,L); b+=min(max(m.rgb*m.a-.75,0.),vec3(3.))*(.40-.10*float(i)); w+=1.; } } b/=4.; vec3 c=s.rgb*uExp+b*.55; float vg=smoothstep(1.35,.35,length((u-.5)*vec2(min(uAsp,1.5),1.)*1.45)); c*=mix(.62,1.,vg); vec3 r=enc(neutral(c)); r+=(hash(u*uRes+uT)-.5)*.022; return mix(s.rgb,r,clamp(s.a,0.,1.)); }
vec3 A(vec2 u){return dev(tA,u,uGA);} vec3 B(vec2 u){return dev(tB,u,uGB);}
vec2 toUv(vec2 q){return q/vec2(uAsp,1.)/10.+.5;}
void main(){ vec2 q=(v-.5)*vec2(uAsp,1.)*10.; vec3 c; float far=length(vec2(uAsp,1.)*5.+abs(uC));
 if(uKind==0){ c=A(v); }
 else if(uKind==1){ // paper iris: four scalloped rings, each cut a little later than the last
  vec2 d=q-uC; float r=length(d),a=atan(d.y,d.x); vec3 col[4]; col[0]=vec3(.976,.757,.110); col[1]=vec3(.985,.965,.92); col[2]=vec3(1.,.42,.29); col[3]=vec3(.14,.29,.80); float n=14.; c=A(v); float sh=1.;
  for(int i=0;i<5;i++){ float fi=float(i); float R=(pow(clamp(uK*1.75-fi*.13,0.,1.),1.7))*(far+1.6); float R2=R+ (.10+.045*R)*abs(cos(a*n*.5+fi*1.57+uK*(mod(fi,2.)<.5?1.4:-1.4))); if(R<=.001)break; float e=r-R2; float ins=smoothstep(.02,-.02,e); vec3 nx=i<4?col[i]:B(v); if(i<4){ float hl=smoothstep(.55,.35,abs(fract((r-R2)/.16)-.5)*2.)*smoothstep(-.9,-.1,e)*.5; nx=mix(nx,nx*.55,hl*.6);} nx*=mix(.50,1.,smoothstep(0.,-.55-.10*fi,e+.12*sin(a+.8))); c=mix(c,nx,ins); float rim=smoothstep(.03,.0,abs(e-.05))*.0; c=mix(c,vec3(.985,.965,.92),smoothstep(.09,.07,abs(e+.0))*step(.02,R)*(1.-ins*.0)*.9); } }
 else if(uKind==2){ // four claws
  float ang=-.95; vec2 dir=vec2(cos(ang),sin(ang)),nn=vec2(-dir.y,dir.x); c=B(v); float cover=0.; float gap=mix(2.6,1.55,step(uAsp,1.)); float drop=pow(clamp((uK-.42)/.58,0.,1.),2.2);
  float under=0.; for(int j=0;j<5;j++){ float fj=float(j)-2.; vec2 off=dir*drop*(j%2==0?18.:-18.)*(1.+.25*float(j))+nn*fj*drop*2.2; float ro=drop*(j%2==0?.35:-.35); vec2 qq=q-off; float cs=cos(ro),sn=sin(ro); qq=mat2(cs,-sn,sn,cs)*qq; 
   float s=dot(qq,dir),n=dot(qq,nn); float len=far*2.4; float grow=clamp(uK*2.9,0.,1.); 
   // edges of this strip = claw j-0.5 and j+0.5
   float jag=.10*noise(vec2(s*3.1,float(j)*9.))+.05*noise(vec2(s*11.,float(j)*5.)); float lo=-1e3,hi=1e3; float wd=.62*smoothstep(0.,1.,clamp(uK*3.2-.1,0.,1.));
   float tl=(fj-.5)*gap,tr=(fj+.5)*gap; float reachL=clamp((grow*len-(s+len*.5)-hash(vec2(fj,1.))*2.5)/2.6,0.,1.),reachR=clamp((grow*len-(s+len*.5)-hash(vec2(fj+1.,1.))*2.5)/2.6,0.,1.); float taperL=pow(reachL,.7),taperR=pow(reachR,.7);
   if(j>0)lo=tl+.5*wd*taperL+(jag-.07)*taperL; if(j<4)hi=tr-.5*wd*taperR-(jag-.07)*taperR; float e=min(n-lo,hi-n); float openL=j>0?taperL:0.,openR=j<4?taperR:0.; float shd=smoothstep(-.42,.05,min(n-lo-.16,hi-n-.02))*(1.-smoothstep(-.0,.02,e)); under=max(under,shd*.55);
   float ins=smoothstep(-.012,.012,e); vec2 u=toUv(qq); if(u.x<-.0||u.x>1.0||u.y<-.0||u.y>1.0)ins=0.; if(ins>0.){ vec3 a=A(u); float torn=smoothstep(.17,.12,e+.05*noise(qq*9.)); float side=(n-lo<hi-n)?openL:openR; a=mix(a,vec3(.985,.965,.92)*(.90+.14*noise(qq*30.)),torn*step(.02,side)); c=mix(c*(1.-under),a,ins); under=0.; cover=1.; } } c*=1.-under; }
 else if(uKind==3){ // the balloon is the moon
  float r=length(q-uC); float m=smoothstep(0.,.34,uK); float g=pow(clamp((uK-.30)/.70,0.,1.),2.2); float R=mix(uR0,far+1.,g); float in0=smoothstep(.02,-.02,r-R); float dots=smoothstep(m*1.5-.25,m*1.5-.5,noise(q*7.)+.18*noise(q*21.)); c=mix(A(v),mix(B(v),A(v),dots*step(uK,.40)),in0); float ring=smoothstep(.10,.07,abs(r-R))*step(.30,uK); c=mix(c,vec3(.985,.965,.92),ring); float sh=smoothstep(.9,0.,r-R)*step(R,r)*step(.30,uK); c*=1.-.45*sh*(1.-ring); }
 else if(uKind==4){ // somebody is pulling the page off
  vec2 n=uFold.xy; float x=dot(q,n)-uFold.z,rad=.62; float pi=3.14159265; vec3 bk=vec3(.965,.935,.87); 
  #define BACK(P,sh) { vec2 u=toUv(P); vec3 g=A(u); c=mix(bk,vec3(dot(g,vec3(.33))),.10)*(sh)*(.96+.06*noise((P)*14.)); }
  #define INP(P) (toUv(P).x>=0.&&toUv(P).x<=1.&&toUv(P).y>=0.&&toUv(P).y<=1.)
  bool done=false; if(x<rad){ float s=x>0.?rad*(pi-asin(clamp(x/rad,0.,1.))):rad*pi-x; vec2 P=q+n*(s-x); if(INP(P)){ float nz=x>0.?sqrt(max(0.,1.-x*x/(rad*rad))):1.; BACK(P,mix(.55,1.,nz)*(x>0.?1.:mix(1.06,.95,clamp(-x/2.,0.,1.)))); done=true; float ed=min(min(toUv(P).x,1.-toUv(P).x)*uAsp,min(toUv(P).y,1.-toUv(P).y))*10.; c*=mix(.80,1.,smoothstep(0.,.05,ed)); }
   else if(x>0.){ float s1=rad*asin(clamp(x/rad,0.,1.)); vec2 P1=q+n*(s1-x); if(INP(P1)){ c=A(toUv(P1))*mix(.35,1.,sqrt(max(0.,1.-x*x/(rad*rad)))); done=true; } }
   else { c=A(v); float s2=rad*pi-x; vec2 P2=q+n*(s2-x); vec2 u2=toUv(P2); float dd=max(max(-u2.x,u2.x-1.)*uAsp,max(-u2.y,u2.y-1.))*10.; c*=1.-.42*smoothstep(1.1,0.,dd)*smoothstep(-9.,-.0,x); done=true; } }
  if(!done){ c=B(v); c*=1.-.55*smoothstep(1.9,0.,x-rad)*step(rad,x+.001); } }
 else c=B(v);
 o=vec4(c,1.); }`;
export class Post {
  constructor(r) {
    this.r = r;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.u = {
      tA: { value: null },
      tB: { value: null },
      uRes: { value: new T.Vector2(1, 1) },
      uAsp: { value: 1 },
      uK: { value: 0 },
      uT: { value: 0 },
      uGA: { value: 0 },
      uGB: { value: 0 },
      uR0: { value: 1 },
      uExp: { value: 1 },
      uKind: { value: 0 },
      uC: { value: new T.Vector2() },
      uFold: { value: new T.Vector3(1, 0, 0) },
    };
    this.m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        depthTest: false,
        depthWrite: false,
        uniforms: this.u,
        vertexShader: 'out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: FS,
      }),
    );
    this.m.frustumCulled = false;
    this.s = new T.Scene();
    this.s.add(this.m);
    this.cam = new T.Camera();
    this.rt = {};
  }
  // kind: 'film' (linear light, developed later) or 'flat' (paper, already the right colour)
  target(k, kind) {
    const id = k + kind,
      t = (this.rt[id] ??= new T.WebGLRenderTarget(
        4,
        4,
        kind === 'film'
          ? { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }
          : { samples: 0, depthBuffer: false },
      ));
    if (t.width !== this.W || t.height !== this.H) t.setSize(this.W, this.H);
    return t;
  }
  size(W, H) {
    this.W = W;
    this.H = H;
    this.u.uRes.value.set(W, H);
    this.u.uAsp.value = W / H;
  }
  draw(o) {
    const u = this.u;
    u.tA.value = o.a.texture;
    u.uGA.value = o.a.film ? 1 : 0;
    u.tB.value = (o.b || o.a).texture;
    u.uGB.value = (o.b || o.a).film ? 1 : 0;
    u.uKind.value = o.kind || 0;
    u.uK.value = o.k || 0;
    u.uT.value = o.t % 61;
    if (o.c) u.uC.value.set(...o.c);
    if (o.r0) u.uR0.value = o.r0;
    if (o.fold) u.uFold.value.set(...o.fold);
    u.uExp.value = o.exp ?? 1;
    this.r.setRenderTarget(o.to || null);
    this.r.render(this.s, this.cam);
  }
}

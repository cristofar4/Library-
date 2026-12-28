"""Clay modelling with signed distance fields -> meshes with smooth normals + baked AO."""
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
import fast_simplification as fs
V=lambda *a:np.array(a,float)
def ell(P,c,r):
    q=(P-V(*c)); r=V(*r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-9)
def sph(P,c,r): return np.linalg.norm(P-V(*c),axis=-1)-r
def cap(P,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a=V(*a);b=V(*b);ab=b-a; t=np.clip(((P-a)@ab)/max(ab@ab,1e-9),0,1); return np.linalg.norm(P-(a+t[...,None]*ab),axis=-1)-(ra+(rb-ra)*t)
def box(P,c,h,r=0.,R=None):
    q=P-V(*c); q=q@R if R is not None else q; q=np.abs(q)-(V(*h)-r); return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def torus(P,c,R,r,n=(0,0,1)):
    q=P-V(*c); n=V(*n)/np.linalg.norm(n); h=q@n; rad=np.linalg.norm(q-h[...,None]*n,axis=-1); return np.hypot(rad-R,h)-r
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def rot(ax,deg):
    a=np.radians(deg);c,s=np.cos(a),np.sin(a)
    return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
class Grid:
    def __init__(s,lo,hi,vox):
        s.lo=np.array(lo,float); s.vox=vox; s.n=np.ceil((np.array(hi)-s.lo)/vox).astype(int)+1
        ax=[s.lo[i]+np.arange(s.n[i])*vox for i in range(3)]; s.P=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
    def samp(s,F,X): return map_coordinates(F,((X-s.lo)/s.vox).T,order=1,mode='nearest')
def mesh(f,lo,hi,vox,tris,color,occ=None,rays=56,reach=.42,ao_pow=1.0,seed=1,uv=None):
    g=Grid(lo,hi,vox); F=f(g.P); v,t,_,_=marching_cubes(F,0,spacing=(vox,)*3); v=v+g.lo
    if len(t)>tris:
        v,t=fs.simplify(v.astype('f4'),t.astype('i4'),target_count=tris,agg=5); v=v.astype(float)
    e=vox*.6; N=np.stack([g.samp(F,v+d)-g.samp(F,v-d) for d in np.eye(3)*e],-1); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    # orient
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (fn*N[t].mean(1)).sum()<0: t=t[:,::-1]
    # AO against own field plus occluder
    rng=np.random.default_rng(seed); d=rng.normal(size=(rays,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); occl=np.zeros(len(v)); W=np.zeros(len(v))
    steps=np.linspace(.04,1,9)*reach
    fld=(lambda X:np.minimum(g.samp(F,X)+0*X[:,0], 9)) 
    inside=lambda X:np.all((X>g.lo)&(X<g.lo+(g.n-1)*g.vox),1)
    for q in d:
        c=(N@q); w=np.clip(c,0,1); hit=np.zeros(len(v),bool); fall=np.zeros(len(v))
        for s_ in steps:
            X=v+N*vox*1.2+q*s_; D=np.where(inside(X),fld(X),9)
            if occ is not None: D=np.minimum(D,occ(X))
            h=(D<0)&~hit; fall[h]=1-(s_/reach)**1.5*.8; hit|=h
        occl+=w*fall; W+=w
    ao=np.clip(1-occl/np.maximum(W,1e-6),0,1)**ao_pow
    C=color(v,N); 
    return dict(v=v,n=N,t=t.astype(int),c=np.clip(C,0,1),ao=ao,uv=None if uv is None else uv(v,N))
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])

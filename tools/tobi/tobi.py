import numpy as np, json, sys, time, concurrent.futures as cf
from sdf import *
SK=hexc('#7a4a33'); SKD=hexc('#5d3524'); BL=hexc('#a4543f'); HAIR=hexc('#1b1412'); YEL=hexc('#ffc21c'); YELD=hexc('#d99a10'); RED=hexc('#e2261f'); WHT=hexc('#fbf6ea'); NAVY=hexc('#1f2a4d'); BLU=hexc('#2f7f9e'); CRM=hexc('#f3e6cc')
def mixc(a,b,t): t=np.clip(t,0,1)[...,None]; return a*(1-t)+b*t
S1=lambda x,a,b: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
# ---------- head (origin = neck joint) ----------
def f_head(P):
    d=ell(P,(0,.52,0),(.50,.46,.455)); d=smin(d,ell(P,(0,.33,.05),(.43,.29,.385)),.12)
    d=smin(d,ell(P,(0,.375,.455),(.082,.07,.085)),.035)            # nose
    for s in(-1,1):
        ear=ell(P,(s*.505,.43,-.03),(.062,.115,.092)); ear=smax(ear,-sph(P,(s*.575,.435,.03),.052),.03); d=smin(d,ear,.035)
    return smin(d,cap(P,(0,-.12,-.02),(0,.15,-.01),.125),.06)
def c_head(v,N):
    c=np.tile(SK,(len(v),1)); 
    for s in(-1,1): c=mixc(c,BL,.55*np.exp(-(((v[:,0]-s*.30)/.10)**2+((v[:,1]-.29)/.075)**2))*(v[:,2]>.1))
    c=mixc(c,BL,.45*np.exp(-(np.linalg.norm(v-V(0,.375,.53),axis=1)/.07)**2)); c=mixc(c,BL,.4*np.exp(-(np.linalg.norm((np.abs(v)-V(.55,.43,.03)),axis=1)/.07)**2)); return c
rng=np.random.default_rng(7)
def curls():
    out=[]; n=520; g=np.pi*(3-5**.5)
    for i in range(n):
        y=1-2*(i+.5)/n; r=(1-y*y)**.5; a=i*g; d=np.array([r*np.cos(a),y,r*np.sin(a)])+rng.normal(size=3)*.035; d/=np.linalg.norm(d)
        x,yy,z=d; line=.34 if z>.25 else (.34-(.25-z)*.95 if z>-.35 else -.23)   # hairline front high, nape low
        if yy<line: continue
        lift=1+.17*max(0,yy)**1.2; c=np.array([0,.53,-.02])+d*np.array([.505,.475,.475])*lift
        out.append((*c, .062+rng.random()*.040+.012*max(0,yy)))
    return out
CURL=curls()
def f_hair(P):
    d=ell(P,(0,.60,-.045),(.485,.47,.45)); d=smax(d,-(P[...,1]-(.70+np.clip((P[...,2]-.05)*.18,0,.1)-np.clip(.16-P[...,2],0,.55)*1.05)),.03)
    lo=P.reshape(-1,3); d=d.reshape(-1)
    for x,y,z,r in CURL:
        m=(np.abs(lo[:,0]-x)<r+.07)&(np.abs(lo[:,1]-y)<r+.07)&(np.abs(lo[:,2]-z)<r+.07); q=lo[m]
        d[m]=smin(d[m],np.sqrt((q[:,0]-x)**2+(q[:,1]-y)**2+(q[:,2]-z)**2)-r,.022)
    return d.reshape(P.shape[:-1])
# ---------- glasses ----------
GX,GY,GZ,GR=.212,.475,.478,.192
def f_glass(P):
    d=np.full(P.shape[:-1],9.)
    for s in(-1,1):
        n=(s*.17,0,1); d=np.minimum(d,torus(P,(s*GX,GY,GZ),GR,.030,n)); d=smin(d,cap(P,(s*(GX+GR-.005),GY+.03,GZ-.035),(s*.505,GY+.01,.27),.019),.02); d=smin(d,cap(P,(s*.505,GY+.01,.27),(s*.525,GY-.03,-.06),.017),.02)
    a=cap(P,(-.035,GY+.045,GZ+.012),(.035,GY+.045,GZ+.012),.021); return smin(d,a,.03)
# ---------- torso (origin = hips) ----------
def zf(y): return np.interp(y,[-.17,.0,.16,.36,.50,.62],[.350,.352,.345,.285,.235,.17])
def f_torso(P):
    d=ell(P,(0,.10,0),(.405,.40,.335)); d=smin(d,ell(P,(0,.42,-.005),(.30,.27,.235)),.13); d=smin(d,ell(P,(0,-.07,0),(.41,.24,.345)),.12)
    for s in(-1,1): d=smin(d,sph(P,(s*.245,.47,-.005),.112),.10)
    d=smax(d,-(P[...,1]+.17),.035)
    # hem + neckline ribs
    d=smin(d,torus(P*V(1,1,1.17),(0,-.135,0),.378,.032,(0,1,0)),.03)
    d=smax(d,-ell(P,(0,.66,.05),(.165,.16,.17)),.04)
    x,y,z=P[...,0],P[...,1],P[...,2]
    pl=box(P,(0,.18,.30),(.052,.36,.09),.02); pl=np.maximum(pl,d-.016); d=smin(d,pl,.012)
    d=np.where((z>0)&(y<.52),d+.010*np.exp(-((np.abs(x)-.052)/.009)**2),d)
    for s in(-1,1): 
        pk=box(P,(s*.215,.02,.25),(.095,.085,.14),.025); pk=np.maximum(pk,d-.018); d=smin(d,pk,.008)
    return d
def f_btn(P):
    d=np.full(P.shape[:-1],9.)
    for y in(-.06,.10,.26,.41):
        z=zf(y)+.020; c=(0,y,z); b=ell(P,c,(.030,.030,.016)); b=smax(b,-sph(P,(0,y,z+.034),.024),.006); d=np.minimum(d,b)
    return d
def f_collar(P):
    d=torus(P*V(1,1,1.05),(0,.575,.005),.152,.040,(0,1,.18))
    for s in(-1,1): d=smin(d,box(P,(s*.075,.535,.170),(.062,.030,.016),.014,rot('z',s*-32)@rot('x',-22)),.02)
    return d
def f_bow(P):
    d=ell(P,(0,.500,.232),(.036,.038,.034))
    for s in(-1,1): 
        w=ell(P,(s*.088,.502,.224),(.075,.062,.034)); w=smax(w,-cap(P,(s*.03,.502,.27),(s*.15,.502,.262),.012),.02); d=smin(d,w,.022)
    return d
# ---------- hands (origin wrist, fingers +y, palm +z, thumb toward +x) ----------
def fing(P,pts,r): 
    d=np.full(P.shape[:-1],9.)
    for a,b in zip(pts,pts[1:]): d=smin(d,cap(P,a,b,r),.006)
    return d
def hand(kind):
    def f(P):
        d=ell(P,(0,.075,0),(.078,.082,.046)); d=smin(d,cap(P,(0,-.03,0),(0,.03,0),.046),.03)
        X=(-.054,-.018,.018,.053)
        for i,x in enumerate(X):
            L=(.075,.095,.100,.085)[i]
            if kind=='open': p=[(x,.13,0),(x*1.5,.13+L*.6,.004),(x*1.9,.13+L*1.15,.0)]
            elif kind=='mitt': p=[(x,.125,.002),(x*1.05,.125+L*.55,.014),(x*1.05,.125+L*.80,.050)]
            elif kind=='point' and i==3: p=[(x,.125,0),(x,.20,0),(x,.265,.002)]
            else: p=[(x,.125,.006),(x,.158,.045),(x,.120,.085),(x,.082,.072)]
            d=smin(d,fing(P,p,.0285),.014)
        if kind=='open': th=[(.055,.04,.0),(.115,.085,.01),(.150,.125,.012)]
        elif kind=='mitt': th=[(.055,.035,.01),(.098,.085,.03),(.098,.128,.044)]
        else: th=[(.058,.04,.02),(.090,.085,.062),(.035,.105,.108)]
        return smin(d,fing(P,th,.031),.022)
    return f
# ---------- slipper (origin ankle, toe +z) ----------
FL=[(np.cos(a)*.088,-.004+rng.normal()*.006,np.sin(a)*.090-.005,.034+rng.random()*.012) for a in np.linspace(0,2*np.pi,22)[:-1]]
PM=[(*(V(0,.030,.225)+ (lambda q:q/np.linalg.norm(q)*.030)(rng.normal(size=3))),.026) for _ in range(26)]
def f_shoe(P):
    d=ell(P,(0,-.075,.135),(.125,.085,.185)); d=smin(d,ell(P,(0,-.070,-.03),(.105,.085,.125)),.09); d=smax(d,-(P[...,1]+.118),.02); return d
def f_sole(P):
    d=ell(P*V(1,.32,1),(0,-.036,.075),(.132,.075,.262)); return smax(smax(d,(P[...,1]+.100),.012),-(P[...,1]+.138),.012)
def f_fluff(P):
    d=np.full(P.shape[:-1],9.)
    for x,y,z,r in FL+PM: d=smin(d,sph(P,(x,y,z),r),.012)
    return d
# ---------- props ----------
def f_torch(P):   # along +y, origin = grip centre
    d=cap(P,(0,-.13,0),(0,.13,0),.040); d=smin(d,cap(P,(0,.15,0),(0,.235,0),.046,.078),.012); d=smax(d,P[...,1]-.262,.008); d=smin(d,torus(P,(0,.245,0),.074,.013,(0,1,0)),.006); d=smin(d,torus(P,(0,-.145,0),.030,.012,(0,1,0)),.006); return smin(d,ell(P,(0,.06,.043),(.014,.026,.010)),.004)
def f_pencil(P): return np.minimum(cap(P,(0,-.24,0),(0,.20,0),.026),cap(P,(0,.20,0),(0,.285,0),.026,.004))
flat=lambda c:(lambda v,N:np.tile(c,(len(v),1)))
def c_pencil(v,N):
    y=v[:,1]; c=np.tile(hexc('#ffb40a'),(len(v),1)); c[y<-.215]=hexc('#e86a6a'); c[(y>=-.215)&(y<-.165)]=hexc('#c9cdd2'); c[y>.200]=hexc('#efd2a0'); c[y>.262]=hexc('#26262a'); return c
def c_torch(v,N):
    y=v[:,1]; c=np.tile(hexc('#33383f'),(len(v),1)); c[y>.145]=hexc('#d5dade'); c[v[:,2]>.045]=RED; return c
def c_torso(v,N):
    c=np.tile(YEL,(len(v),1)); c=mixc(c,YELD,.75*S1(-v[:,1],.095,.120)); return c
headocc=lambda X:np.minimum(f_head(X),9); hairocc=lambda X:f_hair(X); glassocc=lambda X:f_glass(X)
JOBS={
 'head':lambda:mesh(f_head,(-.62,-.27,-.52),(.62,1.03,.62),.0125,5200,c_head,occ=lambda X:np.minimum(f_hair(X),f_glass(X)),reach=.30),
 'hair':lambda:mesh(f_hair,(-.70,.0,-.70),(.70,1.32,.62),.0135,13000,flat(HAIR),reach=.20,rays=40),
 'glasses':lambda:mesh(f_glass,(-.60,.22,-.14),(.60,.74,.56),.0095,3600,flat(RED),occ=headocc,reach=.12,rays=32),
 'torso':lambda:mesh(f_torso,(-.52,-.24,-.44),(.52,.70,.44),.0115,7000,c_torso,reach=.30,occ=lambda X:np.minimum(f_bow(X),f_collar(X))),
 'btn':lambda:mesh(f_btn,(-.05,-.11,.20),(.05,.46,.42),.0055,1200,flat(hexc('#5a3216')),reach=.05,rays=24,occ=f_torso),
 'collar':lambda:mesh(f_collar,(-.24,.44,-.24),(.24,.68,.28),.008,2200,flat(WHT),reach=.15,rays=32,occ=f_torso),
 'bow':lambda:mesh(f_bow,(-.20,.41,.15),(.20,.60,.30),.0065,1800,flat(RED),reach=.08,rays=32,occ=f_torso),
 'shoe':lambda:mesh(f_shoe,(-.17,-.17,-.20),(.17,.06,.38),.0085,1800,flat(BLU),reach=.15,rays=32,occ=f_fluff),
 'sole':lambda:mesh(f_sole,(-.18,-.17,-.24),(.18,-.06,.40),.0085,900,flat(CRM),reach=.1,rays=24),
 'fluff':lambda:mesh(f_fluff,(-.17,-.09,-.18),(.17,.11,.32),.0085,3200,flat(WHT),reach=.10,rays=32,occ=f_shoe),
 'torch':lambda:mesh(f_torch,(-.11,-.21,-.11),(.11,.29,.11),.0065,2600,c_torch,reach=.08,rays=24),
 'pencil':lambda:mesh(f_pencil,(-.05,-.29,-.05),(.05,.31,.05),.0062,1200,c_pencil,reach=.04,rays=8),
}
for k in('open','mitt','point','grip'): JOBS['hand_'+k]=(lambda k:lambda:mesh(hand(k),(-.16,-.10,-.10),(.21,.33,.17),.0058,1900,flat(SK),reach=.10,rays=40))(k)
def run(k): t=time.time(); return k,JOBS[k](),time.time()-t
if __name__=='__main__':
    want=sys.argv[1:] or list(JOBS); out={}
    with cf.ProcessPoolExecutor(3) as ex:
        for k,m,dt in ex.map(run,want): out[k]=m; print(k,len(m['v']),len(m['t']),f'{dt:.1f}s ao {m["ao"].min():.2f}-{m["ao"].mean():.2f}',flush=True)
    np.save('parts.npy',out,allow_pickle=True)

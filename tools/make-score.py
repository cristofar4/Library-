"""Original score and sound effects for the film, synthesised from scratch and locked to its cuts (120 bpm)."""
import numpy as np, wave, sys
SR=44100; DUR=25; N=SR*DUR; L=np.zeros(N+SR*3); R=L.copy(); rs=np.random.default_rng(4)
def put(x,t,g=1,pan=0):
    i=int(t*SR); L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2)*1.4; R[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)*1.4
tt=lambda d:np.arange(int(d*SR))/SR
def lp(x,f):  # one-pole via FFT, smooth roll-off
    X=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(w/f)**2),len(x))
def hp(x,f): return x-lp(x,f)
hz=lambda m:440*2**((m-69)/12)
def kick(): t=tt(.32); return np.sin(2*np.pi*(48*t+ 95/28*(1-np.exp(-28*t))))*np.exp(-9*t)
def clap(): t=tt(.22); return hp(rs.normal(size=len(t)),1200)*np.exp(-22*t)*.5
def hat(d=.05): t=tt(d*2); return hp(rs.normal(size=len(t)),7000)*np.exp(-t/d*3)*.35
def saw(m,d,f=1800,dec=5): t=tt(d); x=sum(np.sin(2*np.pi*hz(m)*k*t+k)/k for k in range(1,14)); return lp(x,f)*np.exp(-dec*t)*np.minimum(1,t*300)*np.minimum(1,(d-t)*80)
def bell(m,d=1.6): t=tt(d); f=hz(m); return (np.sin(2*np.pi*f*t+1.6*np.exp(-6*t)*np.sin(2*np.pi*3.01*f*t)))*np.exp(-3.4*t)*.5
def whoosh(d,a=300,b=5000,pk=.6):
    t=tt(d); n=rs.normal(size=len(t)); env=np.interp(t/d,[0,pk,1],[0,1,0])**2; out=np.zeros(len(t)); k=8
    for i in range(k): out+=(lp(n,a*(b/a)**((i+1)/k))-lp(n,a*(b/a)**(i/k)))*np.exp(-((t/d*k-i-.5)/1.6)**2)
    return out*env*1.0
def boom(): t=tt(1.6); return (np.sin(2*np.pi*(34*t+14*(1-np.exp(-6*t))))+lp(rs.normal(size=len(t)),300)*.6*np.exp(-9*t))*np.exp(-2.8*t)
def page(): x=whoosh(.42,700,8000,.7); t=tt(.42); return x*(1+.5*np.sin(2*np.pi*38*t))
# behind the shelf: muffled room, wood sliding
t=tt(1.9); put(lp(rs.normal(size=len(t)),160)*np.minimum(1,t*3)*1.1,0); put(sum(np.sin(2*np.pi*hz(m)*t) for m in(38,45,50))*.09*np.minimum(1,t),0)
t=tt(.95); put(hp(lp(rs.normal(size=len(t)),900),180)*np.sin(np.pi*t/.95)**2*(1+.4*np.sin(2*np.pi*23*t))*.8,.5,.9)
for a in(0,.5): put(kick(),a,.25)
put(whoosh(1.1,200,7000,.85),.85,.9); put(boom(),1.75,.95); put(whoosh(.9,400,5000,.5),2.5,.5)
for i,m in enumerate((62,66,69,74,78,81)): put(bell(m),2.5+i*.125,.22,(-1)**i*.5)
# groove 4..18  D | Bm | G | A
ch=[(50,(62,66,69,73)),(47,(62,66,69,71)),(43,(62,67,71,74)),(45,(61,64,69,73))]
for b in range(28):
    a=4+b*.5; root,c=ch[(b//4)%4]
    if a<16: put(kick(),a,.85)
    if b%2 and a<16: put(clap(),a,.55)
    for q in range(4):
        if a<16: put(hat(.09 if q==2 else .035),a+q*.125,.5 if q%2==0 else .28,.25)
    for q,o in((0,0),(.25,12),(.375,0)): put(saw(root-12+o,.2,700,7),a+q,.42 if a<16 else .3)
    if b%4==0:
        for m in c: put(saw(m,.45,2600,6),a,.09,-.3)
    if b%4 in(1,3):
        for m in c: put(saw(m,.2,3400,12),a+.25,.085,.35)
for i in range(6):
    a=4+i*2; put(page(),a-.02,.9); put(whoosh(.35,300,3000,.8),a+.18,.4); put(boom()[:SR//2]*np.linspace(1,0,SR//2),a+.42,.55)
    for j,k in enumerate((0,1,2,3,2,1)): put(bell(ch[i%4][1][k]+12,.9),a+.42+j*.125,.17,(-1)**j*.6)
# close, rise, vortex
put(boom()[:SR//3],16.85,.5); put(page(),16.1,.9); put(whoosh(1.7,150,9000,.96),16.3,1.1)
for i in range(16): put(clap(),17+i*.0625,.1+.02*i)
put(boom(),18,1); 
for b in range(12):
    a=18+b*.25; put(kick(),a,.7)
    if b%4==2: put(clap(),a,.6)
    root,c=ch[2+(b//6)]
    for q in range(2): put(saw(c[(b+q)%4]+12,.14,3000+b*300,9),a+q*.125,.13,np.sin(b)); put(hat(),a+q*.125,.35)
    put(saw(root-12,.24,900,5),a,.4)
put(whoosh(3,120,6000,.95),18,.8)
for i in range(8): put(clap(),21+i*.1875,.7); put(kick(),21+i*.1875,.6); put(hat(.02),21+i*.1875+.09,.5); put(bell(74+(0,4,7,9,12,16,19,24)[i],.4),21+i*.1875,.2)
put(boom(),22.5,1)
for m in(38,50,57,62,66,69,74): t=tt(2.5); put(lp(saw(m,2.5,2200,1.2),2400),22.5,.12)
for i,m in enumerate((74,78,81,86)): put(bell(m,2),22.62+i*.125,.24,(-1)**i*.5)
put(bell(93,1.6),23.25,.2)
# short reverb, soft clip, fades
ir=rs.normal(size=int(.9*SR))*np.exp(-6*tt(.9)); ir=hp(lp(ir,5000),250); ir/=np.sqrt((ir**2).sum()); n=len(L)+len(ir)
f=lambda x:x+.16*np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(ir,n),n)[:len(x)]
S=np.stack([f(L)[:N],f(R)[:N]],1); S=np.tanh(S/np.percentile(abs(S),99.7)*1.0)*.86; S[-SR//2:]*=np.linspace(1,0,SR//2)[:,None]
with wave.open(sys.argv[1],'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((S*32767).astype('<i2').tobytes())

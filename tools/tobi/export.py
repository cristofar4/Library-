import numpy as np, json, sys, base64
d=np.load('parts.npy',allow_pickle=True).item(); buf=b''; man={}
for k,m in d.items():
    v=m['v']; c=(v.max(0)+v.min(0))/2; s=float(np.abs(v-c).max()); q=np.round((v-c)/s*32767).astype('<i2'); q=np.c_[q,np.zeros(len(q),'<i2')]
    n=np.round(np.c_[m['n'],np.zeros(len(v))]*127).astype('i1'); col=np.round(np.c_[m['c'],m['ao']]*255).astype('u1'); i=m['t'].reshape(-1).astype('<u2')
    # strip tiny disconnected bits not needed
    o=[]; 
    for a in(q,n,col,i): o.append(len(buf)); buf+=a.tobytes(); buf+=b'\0'*(-len(buf)%4)
    man[k]=dict(c=[round(float(x),5) for x in c],s=round(s,5),n=len(v),i=len(i),o=o)
json.dump({'parts':man,'data':base64.b64encode(buf).decode()},open(sys.argv[1]+'/tobi.json','w')); print(len(buf)//1024,'KB')

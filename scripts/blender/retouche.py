# haalt het randje weg waar de duikende plaat in de mantel oplost
import numpy as np,json
from PIL import Image
from scipy.ndimage import gaussian_filter as G
from scipy.spatial import cKDTree
R=50.;L='/tmp/b/lagen/';m=json.load(open(L+'maten.json'));S=np.array(m['slab']);LITH=m['LITH']
i=np.arange(len(S));j=np.linspace(0,len(S)-1,6000);S=np.c_[np.interp(j,i,S[:,0]),np.interp(j,i,S[:,1])]
X=np.c_[(R+S[:,1])*np.sin(S[:,0]/R),(R+S[:,1])*np.cos(S[:,0]/R)-R];T=np.gradient(X,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];tr=cKDTree(X)
D=np.array([55,-16.95])/np.hypot(55,16.95);F=58/36*1640
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for naam,x0,y0,sc in (('platen',0,0,2.),('kern',-1000,0,1.1)):
    im=np.asarray(Image.open(L+naam+'.png').convert('RGB')).astype(float);bx=[int((v-o)*sc) for v,o in ((400,x0),(560,y0),(800,x0),(840,y0))];c=im[bx[1]:bx[3],bx[0]:bx[2]]
    h,w=c.shape[:2];SX,SY=np.meshgrid((np.arange(w)+bx[0]+.5)/sc+x0,(np.arange(h)+bx[1]+.5)/sc+y0);a=(SX-820)/F;b=(383-SY)/F;t=55/(D[0]-b*D[1]);x=.6+t*a;z=15.2+t*(D[1]+b*D[0])
    d,k=tr.query(np.c_[x.ravel(),z.ravel()]);k=k.reshape(h,w);o=((x-X[k,0])*T[k,1]-(z-X[k,1])*T[k,0]);zi=S[k,1]
    rand=ss(.30,.16,abs(o))*ss(-8.5,-9.3,zi)*ss(-12.2,-11.9,zi)
    eind=ss(.95,.7,abs(zi+11.35))*ss(-.6,-.4,o)*ss(LITH+1.3,LITH+.9,o);onder=ss(.30,.16,abs(o-LITH))*ss(-9.2,-9.9,zi)*ss(-12.2,-11.9,zi)
    # teken van o hangt van de looprichting af: neem de kant waar de plaat ligt
    M=np.maximum.reduce([rand,eind,onder]);W=1-np.clip(M*1.6,0,1);s=26*sc;v=np.dstack([G(c[...,q]*W,s)/np.maximum(G(W,s),1e-3) for q in range(3)])
    v+=np.random.default_rng(1).normal(0,1.2,v.shape[:2])[...,None];im[bx[1]:bx[3],bx[0]:bx[2]]=c*(1-M[...,None])+v*M[...,None]
    q=Image.fromarray(np.clip(im,0,255).astype('u1'));q.save(L+naam+'-r.png');q.crop(bx).save(f'c-{naam}.png');print(naam,o.min(),o.max(),M.max())

import os,numpy as np
from PIL import Image
D='/home/user/schoolbord/public/animaties/doorsnede/'; os.makedirs(D,exist_ok=True); L='/tmp/b/lagen/'
for a,b in (('mantel-k','laag-mantel'),('hotspot-k','laag-pluim'),('subductie-p','laag-smelt'),('rug-p','laag-rug')): open(D+b+'.webp','wb').write(open(L+a+'.webp','rb').read())
for n in ('platen','subductie','rug','hotspot','kern'):
    q=L+n+('-r.png' if os.path.exists(L+n+'-r.png') else '.png'); Image.open(q).convert('RGB').save(D+n+'.webp',quality=84,method=6)
w=Image.open(L+'wolk.png'); k=1.4
for i,(x,y,b,h) in enumerate(((100,71,205,67),(840,0,225,52),(1262,72,250,70))): w.crop([int(v*k) for v in (x,y,x+b,y+h)]).save(D+f'wolk{i+1}.webp',quality=85)
r=Image.open(L+'rook.png')
for i in range(4):
    q=r.crop((i*256,0,i*256+256,256)).resize((160,160))
    q=np.asarray(q).astype(float); q[...,:3]*=.80; Image.fromarray(q.astype('u1')).save(D+f'rook{i+1}.webp',quality=82)

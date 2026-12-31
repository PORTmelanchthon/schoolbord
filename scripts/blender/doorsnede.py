# Doorsnede aarde, platen bovenin. Gebruik: python scene.py uit.png breedte hoogte samples
import bpy, numpy as np, sys, json, math
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
MODE,SPP=sys.argv[1],int(sys.argv[2]); JOBS=json.loads(sys.argv[3]) if len(sys.argv)>3 else []   # job: [naam,x0,y0,b,h,schaal]
KERN=-24.; Z660=-8.
rng=np.random.default_rng(4)
R,RY=50.,130.
def P(u,z,y=0.):           # u langs de boog, z hoogte t.o.v. zeespiegel, y naar achteren
    u,z,y=np.broadcast_arrays(*[np.asarray(a,float) for a in (u,z,y)])
    r=R+z; return np.stack([r*np.sin(u/R),y,r*np.cos(u/R)-R-np.maximum(y,0)**2/(2*RY)],-1)
# ---------- ruis
_t=rng.random((256,256))
def vn(x,y):
    xi,yi=np.floor(x).astype(int),np.floor(y).astype(int); fx,fy=x-xi,y-yi
    fx,fy=fx*fx*(3-2*fx),fy*fy*(3-2*fy); g=lambda a,b:_t[a%256,b%256]
    return (g(xi,yi)*(1-fx)+g(xi+1,yi)*fx)*(1-fy)+(g(xi,yi+1)*(1-fx)+g(xi+1,yi+1)*fx)*fy
def fbm(x,y,o=5,ridge=False):
    s=a=0.;k=1.
    for i in range(o):
        n=vn(x*k+17*i,y*k+31*i); n=1-abs(2*n-1) if ridge else n
        s=s+n/k; a+=1/k; k*=2.03
    return s/a
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t): return np.asarray(a)*(1-t[...,None])+np.asarray(b)*t[...,None]
# ---------- duikende plaat
TROG,RUG,HOT=-11.0,4.6,10.8
VLOER=-.78
s=np.linspace(0,44,2200); ds=s[1]
hoek=np.radians(47)*ss(6.5,14.5,s)+np.radians(27)*ss(16,25,s)
pu=-20+np.cumsum(np.cos(hoek))*ds; pz=VLOER-np.cumsum(np.sin(hoek))*ds
it=np.argmin(abs(pz+1.6)); pu+=TROG-pu[it]
eind=np.argmin(abs(pz+24.2)); pu,pz,hoek=pu[:eind],pz[:eind],hoek[:eind]
def slab(off): return pu-np.sin(hoek)*off, pz-np.cos(hoek)*off
# extra stuk plaat links buiten beeld
pre=np.linspace(-62,pu[0]-.05,220)
SU=np.r_[pre,pu]; SH=np.r_[0*pre,hoek]; SZ=np.r_[0*pre+pz[0],pz]
def slabdak(u): return np.interp(u,SU,SZ)
# ---------- hoogtekaart
VULK=[(-5.9,0.,2.3,1.55),(-6.4,6.4,2.2,1.5),(-5.7,13,2.3,1.6),(-6.3,21,2.2,1.6)]
EIL=[(HOT,0.,2.55,1.75),(HOT+2.7,.9,1.25,1.2),(HOT+4.9,-.2,.85,1.1),(HOT+6.8,1,.6,1.)]
def kegel(d,h,r): return h*np.exp(-(d/r)**1.15*1.7)
def hoogte(u,y):
    u,y=np.broadcast_arrays(np.asarray(u,float),np.asarray(y,float))
    zee=VLOER+.07*(fbm(u*1.3,y*1.3)-.5)
    d=abs(u-RUG); zee=zee+.40*np.exp(-(d/1.9)**1.3)-.16*np.exp(-(d/.16)**2)
    zee=zee+.10*np.exp(-(d/3.)**2)*(fbm(u*4,y*.5,3,True)-.5)
    links=slabdak(u)+.05*(fbm(u*1.3,y*1.3)-.5)
    kust=.35*(fbm(y*.35+3,y*.02+1,3)-.5)
    prof=-1.6+1.4*ss(TROG,TROG+1.6,u)+.36*ss(TROG+1.3,TROG+2.6,u)+.12*ss(-8,-6.3,u)
    land=prof+.12*(fbm(u*1.1,y*1.1)-.45)*ss(TROG+.6,-7.5,u)
    berg=ss(-6.6,-4.9,u)*(1-ss(-3.7,-1.5,u))
    land=land+berg*(.22+1.7*fbm(u*.55+5+.5*fbm(u*.9,y*.9,3),y*.55+.5*fbm(u*.9+7,y*.9,3),5,True)**2.3*(.6+.75*vn(u*.5+2,y*.4)))
    heuv=ss(-4,-2.5,u)*(1-ss(-.8,.7,u)); land=land+heuv*.38*fbm(u*.8,y*.8,5)
    zak=ss(.2+0,2.6,u+kust*2); land=land*(1-zak)+zee*zak
    h=np.where(u<TROG,links,np.where(u<2.6,land,zee))
    for (a,b,hh,r) in VULK:
        q=np.hypot(u-a,y-b); an=np.arctan2(y-b,u-a)
        k=kegel(q,hh,r)*(1+.12*(fbm(an*5+b,q*.8,4,True)-.6)*ss(.15,.7,q))
        k=k-.32*np.exp(-(q/.17)**4); h=np.maximum(h,.12+h*.25+k) if False else h+k*ss(TROG+.3,TROG+2,u)
    for (a,b,hh,r) in EIL:
        q=np.hypot(u-a,y-b); an=np.arctan2(y-b,u-a)
        k=kegel(q,hh,r)*(1+.2*(fbm(an*4+a,q*.9,4,True)-.6)*ss(.15,.7,q))
        if a==HOT: k=k-.35*np.exp(-(q/.2)**4)
        h=h+k
    return h
# ---------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mesh(naam,co,quads,kleur=None,mat=None,glad=True):
    me=bpy.data.meshes.new(naam); co=np.asarray(co,'f').reshape(-1,3); q=np.asarray(quads,'i')
    me.from_pydata(co.tolist() if len(co)<0 else [], [], []) if False else None
    me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel())
    n=q.shape[1]; me.loops.add(q.size); me.loops.foreach_set('vertex_index',q.ravel())
    me.polygons.add(len(q)); me.polygons.foreach_set('loop_start',np.arange(0,q.size,n,dtype='i'))
    me.update(calc_edges=True); me.validate()
    if glad: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    if kleur is not None:
        a=me.color_attributes.new('kleur','FLOAT_COLOR','POINT'); k=np.asarray(kleur,'f').reshape(-1,3)
        a.data.foreach_set('color',np.c_[k,np.ones(len(k),'f')].ravel())
    o=bpy.data.objects.new(naam,me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def grid(n,m,off=0,flip=False):
    i,j=np.meshgrid(np.arange(n-1),np.arange(m-1),indexing='ij'); a=(i*m+j).ravel()+off
    q=np.stack([a,a+m,a+m+1,a+1],1); return q[:,::-1] if flip else q
def lin(h): c=np.array([int(h[i:i+2],16) for i in (1,3,5)])/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def materiaal(naam,ruw=.8,bump=0,schaal=3,spec=.3,vlek=.0,rek=(1,1,1)):
    m=bpy.data.materials.new(naam); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    a=n.new('ShaderNodeVertexColor'); a.layer_name='kleur'; b.inputs['Roughness'].default_value=ruw; b.inputs['Specular IOR Level'].default_value=spec
    g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=rek; l.new(g.outputs['Position'],mp.inputs['Vector'])
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=schaal; t.inputs['Detail'].default_value=9; t.inputs['Roughness'].default_value=.62; l.new(mp.outputs[0],t.inputs['Vector'])
    kl=a.outputs['Color']
    if vlek:
        r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7; r.inputs['To Min'].default_value=1-vlek; r.inputs['To Max'].default_value=1+vlek; l.new(t.outputs[0],r.inputs[0])
        v=n.new('ShaderNodeVectorMath'); v.operation='SCALE'; l.new(kl,v.inputs[0]); l.new(r.outputs[0],v.inputs['Scale']); kl=v.outputs[0]
    l.new(kl,b.inputs['Base Color'])
    if bump:
        bn=n.new('ShaderNodeBump'); bn.inputs['Strength'].default_value=bump; bn.inputs['Distance'].default_value=.12; l.new(t.outputs[0],bn.inputs['Height']); l.new(bn.outputs[0],b.inputs['Normal'])
    return m
def gloed(naam,k1,k2,sterk,schaal=2.5):
    m=bpy.data.materials.new(naam); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=schaal; t.inputs['Detail'].default_value=6
    g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68
    r.color_ramp.elements[0].color=(*lin(k1),1); r.color_ramp.elements[1].color=(*lin(k2),1); l.new(t.outputs[0],r.inputs[0])
    l.new(r.outputs[0],b.inputs['Base Color']); l.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=sterk; b.inputs['Roughness'].default_value=.55
    return m
ROTS=materiaal('rots',.85,.55,2.6,.25,.13); LAND=materiaal('land',.9,.35,7,.15,.10)
MANTEL=materiaal('mantel',.9,.22,.55,.1,.07,(.55,1,1.1))
LAVA=gloed('lava','#ff3d00','#ffb52e',1.35,4); MAGMA=gloed('magma','#d42a06','#ff7a18',.8,3)
PLUIM=gloed('pluim','#cf3f22','#f2814a',.28,1.1)
# ---------- terrein
uu=np.r_[np.linspace(-62,-17,120)[:-1],np.linspace(-17,18.5,1500),np.linspace(18.5,62,120)[1:]]
yy=np.r_[np.linspace(0,8,360),np.linspace(8,46,420)[1:]]
U,Y=np.meshgrid(uu,yy,indexing='ij'); Z=hoogte(U,Y)
gu,gy=np.gradient(Z,uu,yy); hel=np.hypot(gu,gy); n1=fbm(U*1.6,Y*1.6,6); n2=fbm(U*7,Y*7,4)
K=mix(lin('#a39c86'),lin('#5b564d'),ss(-.5,-1.4,Z))                       # zeebodem
bas=ss(2.2,0,abs(U-RUG)); K=mix(K,lin('#3a302c'),bas)
gras=mix(lin('#5d8c36'),lin('#2f6428'),ss(.35,.65,n1)); gras=mix(gras,lin('#a9a556'),ss(.55,.75,fbm(U*.7+9,Y*.7,4))*.7)
K=mix(K,lin('#dcc890'),ss(-.35,-.02,Z)); K=mix(K,gras,ss(.03,.10,Z))
rots=mix(lin('#8a7763'),lin('#4f443c'),ss(.3,.7,.5*n1+.5*n2)); K=mix(K,rots,np.clip(ss(.55,1.0,hel)+ss(.75,1.15,Z),0,1)*ss(.05,.2,Z))
sneeuw=ss(.98,1.22,Z+.45*(n1-.5)+.35*(n2-.5)-.20*np.clip(hel-.6,0,3)); K=mix(K,lin('#f4f7fb'),sneeuw*(U<2))
for (a,b,hh,r) in VULK+EIL:
    q=np.hypot(U-a,Y-b); is_v=(a,b,hh,r) in VULK
    asl=ss(r*(.85 if is_v else .75),r*.35,q); K=mix(K,lin('#4a3932') if is_v else lin('#3b302d'),asl*(Z>-.02))
    if is_v: K=mix(K,lin('#eef2f7'),ss(.62,.48,q)*ss(.2,.3,q)*ss(.42,.6,fbm(np.arctan2(Y-b,U-a)*3,q*2,3))*.9)
mesh('terrein',P(U,Z,Y),grid(len(uu),len(yy)),K,LAND)
# lava op de vulkanen en in de rug
def buis(naam,pts,rad,mat,n=20,plat=1.):
    pts=np.asarray(pts,float); rad=np.asarray(rad,float); T=np.gradient(pts,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    ny=np.array([0,1.,0]); A=np.cross(T,ny); A/=np.linalg.norm(A,axis=1)[:,None]; h=np.linspace(0,2*np.pi,n,endpoint=False)
    c=pts[:,None]+rad[:,None,None]*(np.cos(h)[None,:,None]*A[:,None]+plat*np.sin(h)[None,:,None]*ny)
    i,j=np.meshgrid(np.arange(len(pts)-1),np.arange(n),indexing='ij'); a=(i*n+j).ravel(); b=(i*n+(j+1)%n).ravel()
    return mesh(naam,c,np.stack([a,b,b+n,a+n],1),None,mat)
def lijn(us,zs,n=90):
    t=np.linspace(0,1,len(us)); f=np.linspace(0,1,n)
    from scipy.interpolate import PchipInterpolator as I
    return I(t,us)(f),I(t,zs)(f)
def band(u,y,br,mat,lift=.025):
    dx,dy=np.gradient(u),np.gradient(y); L=np.hypot(dx,dy); k=np.linspace(-1,1,5)
    uu_=u[:,None]-dy[:,None]/L[:,None]*br[:,None]*k; yy_=np.maximum(y[:,None]+dx[:,None]/L[:,None]*br[:,None]*k,0)
    z=hoogte(uu_,yy_)+lift*(1-.6*k**2); return mesh('lava',P(uu_,z,yy_),grid(len(u),5),None,mat)
for (a,b,hh,r_) in VULK[:2]+EIL[:1]:
    t=np.linspace(0,1,24); band(a-.12+.24*t,b+.10+0*t,.07*np.sin(np.pi*t)+.01,LAVA,.03)
# ---------- voorkant: lichamen tussen boven- en onderlijn
def lichaam(naam,bu,bz,ou,oz,kleur,m=26,diep=1.5,mat=ROTS,y0=0.,open_=False):
    t=np.linspace(0,1,m); A=np.stack([bu,bz],-1)[:,None]; B=np.stack([ou,oz],-1)[:,None]; C=A+(B-A)*t[None,:,None]
    n=len(bu); k=kleur(C[...,0],C[...,1],np.broadcast_to(t,(n,m)))
    v=P(C[...,0],C[...,1],y0); achter=P(C[...,0],C[...,1],y0+diep)
    mesh(naam,v,grid(n,m),k,mat)
    for idx,fl in ((0,True),(m-1,False)):
        if idx==0 and open_: continue
        r=np.stack([v[:,idx],achter[:,idx]],1); mesh(naam+'r',r,grid(n,2,flip=fl),np.stack([k[:,idx]]*2,1),mat)
    for idx in (0,n-1):
        r=np.stack([v[idx],achter[idx]],1); mesh(naam+'e',r,grid(m,2),np.stack([k[idx]]*2,1),mat)
KORST=.52
def mantelkleur(MU,MZ):
    warp=3.2*(fbm(MU*.22+.5*fbm(MU*.3,MZ*.3,3),MZ*.55+.8*fbm(MU*.25+5,MZ*.3,3),5)-.5)
    k=mix(lin('#f6d390'),lin('#efb468'),ss(-3.,-7.,MZ+warp)); k=mix(k,lin('#e29a52'),ss(-7,-13,MZ+warp)); k=mix(k,lin('#cf7638'),ss(-12,-22,MZ+warp*1.3)); k=mix(k,lin('#f0a24a'),ss(KERN+2.6,KERN,MZ)*.8)
    return k*(.90+.20*fbm(MU*1.1+1.5*fbm(MU*.5,MZ*.5,3),MZ*3.2+1.5*fbm(MU*.5+4,MZ*.5,3),5))[...,None]
korrel=lambda u,z:.5*fbm(u*3.1,z*3.1,5)+.5*fbm(u*11,z*11,3)
def kbas(u,z,t):
    k=mix(lin('#5d5852'),lin('#3d3a38'),ss(.0,1,t)); return k*(.72+.56*korrel(u,z))[...,None]
def klith(u,z,t):
    k=mix(lin('#b58a56'),lin('#c4945a'),ss(.3,1,t)); return k*(.80+.40*korrel(u*.8,z*.8))[...,None]
def laag(u,z,bas,vs,n):                       # vulkaan als stapel lagen evenwijdig aan de helling
    f=0*u+1e-3
    for (a,hh,r_) in vs: f=np.maximum(f,kegel(abs(u-a),hh,r_)/hh)
    H=(z-bas)/f; st=.5+.5*np.sin(H*n+4.5*fbm(u*.8,z*.8,4)); return ss(.35,.8,st)*(.45+.8*fbm(H*2.2+9,u*.4,3)),H
MAN0=lin('#efb56c')
def kslab(u,z,t):                             # duikende plaat wordt met de diepte warmer
    k=klith(u,z,t); w=ss(-4.5,-10.6,z)*.45+ss(.72,1.,t)*ss(-3,-8,z)*.2; return mix(k,mantelkleur(u,z),np.clip(w+ss(-8.6,-10.6,z),0,1))
def kslabk(u,z,t): return mix(kbas(u,z,t),mantelkleur(u,z),np.clip(ss(-5.,-11.,z)*.6+ss(-8.6,-10.6,z),0,1))
def kcont(u,z,t):
    dp=hoogte(u,0*u)-z; k=mix(lin('#b98a72'),lin('#84695c'),ss(.25,.95,t)); k=mix(k,lin('#c9a58e'),ss(.52,.62,fbm(u*.7+3,z*.9+1,4))*.55)   # graniet boven, gabbro onder
    k=mix(k,lin('#6b564c'),ss(.60,.70,fbm(u*.9+20,z*1.6+4,5))*.5); k=k*(.74+.52*korrel(u,z))[...,None]
    sed=ss(-.9,.3,u)*(1-ss(.12,1.0,dp/(.55+.25*ss(-.5,1.8,u))))**.6; lg=.5+.5*np.sin(dp*34+2*fbm(u*.6,z*.6,3))    # afzettingen op de passieve rand
    k=mix(k,mix(lin('#c9b083'),lin('#a08a63'),ss(.3,.7,lg)),np.clip(sed*1.6,0,1)*ss(.98,.6,dp/.8))
    a_,_,hh,r_=VULK[0]; g=abs(u-a_); bas=.32; st,H=laag(u,z,bas,[(a_,hh,r_)],11); inv=ss(.0,.10,z-bas-.05)*ss(1.8,.85,g+.5*(fbm(u*1.5,z*1.5,3)-.5))
    k=mix(k,mix(lin('#4d423d'),lin('#8d7565'),st)*(.8+.4*korrel(u,z))[...,None],inv)
    gr=ss(.07,.02,dp)*(hoogte(u,0*u)>.05)*(1-inv)*((u>-2.2)|(u<-7)); k=mix(k,lin('#4b7a31'),gr)
    return mix(k,kbas(u,z,t),ss(1.2,2.6,u+.7*(fbm(u*2,z*2,3)-.5)))
def lichaam(naam,bu,bz,ou,oz,kleur,m=26,mat=ROTS):
    t=np.linspace(0,1,m); A=np.stack([bu,bz],-1)[:,None]; B=np.stack([ou,oz],-1)[:,None]; C=A+(B-A)*t[None,:,None]
    n=len(bu); k=kleur(C[...,0],C[...,1],np.broadcast_to(t,(n,m)))
    mesh(naam,P(C[...,0],C[...,1],0.),grid(n,m),k,mat)
    r=np.stack([P(ou,oz,0.),P(ou,oz,.12)],1); mesh(naam+'r',r,grid(n,2,flip=False),np.stack([k[:,-1]]*2,1),mat)
SU2=np.interp(np.arange(0,len(SU),.5),np.arange(len(SU)),SU); SZ2=np.interp(np.arange(0,len(SU),.5),np.arange(len(SU)),SZ); SH2=np.interp(np.arange(0,len(SU),.5),np.arange(len(SU)),SH)
SU2v,SZ2v,SH2v=SU2,SZ2,SH2
def dik(u): return .16+1.75*np.sqrt(np.clip(abs(u-RUG)/11,0,1.25))
LITH=KORST+dik(-9.)
af=lambda o:(SU2-np.sin(SH2)*o,SZ2-np.cos(SH2)*o)
kort=SZ2>-11.2; SU2,SZ2,SH2=SU2[kort],SZ2[kort],SH2[kort]
topz=np.where(SU2<=TROG,hoogte(SU2,0*SU2),SZ2)
lichaam('slabkorst',SU2,topz,*af(KORST),kslabk,16); lichaam('slablith',*af(KORST),*af(LITH),kslab,44)
bas_=lambda u:VLOER+.40*np.exp(-(abs(u-RUG)/1.9)**1.3)
kbO=lambda u:bas_(u)-KORST*(.55+.45*ss(0,.8,abs(u-RUG)))
from scipy.ndimage import gaussian_filter1d as gf
cu=np.linspace(TROG+.02,2.6,1500); ct=hoogte(cu,0*cu); e_=ss(-1.6,2.6,cu)
moho=gf(np.interp(cu,[-11,-8,-6,-4.6,-3.2,-1.6,.2,1.6,2.6],[-2.7,-2.9,-3.35,-3.7,-3.65,-3.1,-2.75,-2.2,kbO(2.6)]),50,mode='nearest'); moho=moho*(1-e_)+kbO(cu)*e_
bodem=gf(np.interp(cu,[-11,-7.5,-6,-4.6,-3.2,-1.2,.6,2.6],[-3.6,-3.75,-3.95,-4.25,-4.55,-4.6,-4.1,-2.9]),90,mode='nearest'); bodem=np.minimum(bodem*(1-e_)+(kbO(cu)-dik(cu))*e_,moho-.05)
sl=slabdak(cu)+.012; ck=np.minimum(np.maximum(moho,sl),ct); lichaam('cont',cu,ct,cu,ck,kcont,170)
lichaam('contlith',cu,ck,cu,np.minimum(np.maximum(bodem,sl),ck),klith,40)
def keil(u,z,t):
    b=bas_(u)+.10; k=kbas(u,z,ss(0,KORST,b-z)); st,H=laag(u,z,VLOER-.05,[(e[0],e[2],e[3]) for e in EIL],10)
    return mix(k,mix(lin('#4a3a34'),lin('#7d6253'),st)*(.8+.4*korrel(u,z))[...,None],ss(-.03,.06,z-b)*(u>HOT-3.6))
for naam,a_,b_ in (('w',2.6,RUG),('o',RUG,62)):
    u=np.linspace(a_,b_,300 if naam=='w' else 2600); z=hoogte(u,0*u); kb=np.minimum(kbO(u),z-.02)
    lichaam('ok'+naam,u,z,u,kb,keil,24 if naam=='w' else 110); lichaam('ol'+naam,u,kb,u,kb-dik(u),klith,34)
# ---------- mantel: vlak met de platen, kleur = temperatuur
mu=np.linspace(-62,62,2600); mz=np.linspace(-.3,KERN,1100); MU,MZ=np.meshgrid(mu,mz,indexing='ij')
def warm(f,c1,c2):
    f=np.clip(f,0,1); return lin(c1)*(1-ss(.35,.95,f))[...,None]+lin(c2)*ss(.35,.95,f)[...,None], np.clip(1.25*ss(0,.62,f),0,.96)
bodO=lambda u:kbO(u)-dik(u)
def lagen(MU,MZ):
    warp=.9*(fbm(MU*.35,MZ*.35,4)-.5); vz=.85+.3*fbm(MU*1.3+.4*MZ,MZ*.8,5); uit={}
    dz=np.clip(-MZ-.75,0,None); hb=.12+dz*.85; f=np.exp(-(abs(MU-RUG)/hb)**2.4)*ss(4.6,.2,dz)*vz*ss(0,.06,bodO(MU)-MZ+.05); uit['rug']=warm(f*.8,'#f7a552','#ee6a2c')
    pz_,pu_=lijn([-24,-21,-17,-12,-7.5,-4.6,-3.3,-2.6],[12.6,11.4,9.6,8.7,9.5,10.4,10.75,10.9],500)
    pc=np.interp(MZ,pz_,pu_); br=np.interp(MZ,[-24,-22,-19,-14,-9,-5.5,-4.4,-3.],[4.2,2.6,1.55,1.1,.82,.68,.70,.8]); f=np.exp(-((MU-pc+.35*warp)/br)**2)*ss(-1.9,-3.1,MZ)
    dd=bodO(MU)-MZ; kop=np.exp(-(np.clip(dd,0,30)/(.55+1.0*np.exp(-((MU-10.9)/1.25)**2)))**2)*np.where(MU<HOT+.2,np.exp(-((MU-HOT-.2)/1.35)**2),np.exp(-((MU-HOT-.2)/2.9)**2))
    st=.5+.5*np.sin((MU-pc)/br*7+3*fbm(MU*.8,MZ*.35,4)); k,al=warm(np.maximum(f,kop)*vz*1.05,'#f0803a','#d9472a'); uit['hotspot']=(k*(.90+.22*st)[...,None],al*ss(-.02,.05,dd))
    sd=np.where(MU<SU.max(),slabdak(MU),-99); hh=(MZ-sd)*np.cos(np.radians(47)); ca=VULK[0][0]
    f=np.exp(-((hh-.75)/.55)**2)*np.exp(-((MU-ca-.35)/1.05)**2)*(MZ>sd)*vz; uit['subductie']=warm(f*.85,'#f5a04e','#ec6428')
    # LLSVP: groot warm gebied onder in de mantel, en brokken plaat tot op de kern
    ho=(4.6*np.exp(-((MU-12.6)/4.2)**2)+2.5*np.exp(-((MU-21)/5.)**2)+1.3*np.exp(-((MU-5.5)/3.2)**2))*(1-ss(27,33,MU))*ss(1.5,5.5,MU)*(1+.35*(fbm(MU*.6,MZ*.5,4)-.5)); q=(MZ-KERN)/np.maximum(ho,.05)
    al=ss(1.06,.90,q)*ss(.2,.7,ho); k=mix(lin('#b8432c'),lin('#d2683c'),ss(.1,1,q))*(.82+.36*fbm(MU*.9,MZ*1.4,5))[...,None]
    from scipy.spatial import cKDTree
    pts=P(SU2v,SZ2v); tr=cKDTree(pts[:,[0,2]]); X=P(MU,MZ); d,i=tr.query(np.stack([X[...,0],X[...,2]],-1).reshape(-1,2),distance_upper_bound=4.); d=d.reshape(MU.shape); i=np.minimum(i.reshape(MU.shape),len(pts)-1)
    zi=SZ2v[i]; hk=SH2v[i]; onderk=((X[...,0]-pts[i,0])*-np.sin(hk+SU2v[i]/R)+(X[...,2]-pts[i,2])*-np.cos(hk+SU2v[i]/R)); o=np.where(np.isfinite(d),onderk,-9.)
    blk=0*o
    for a_,b_ in ((-10.3,-13.0),(-13.7,-16.6),(-17.3,-20.2),(-20.9,-23.75)): blk=np.maximum(blk,ss(0,.12,a_-zi+.25*(fbm(o*1.1,zi*.9+a_,3)-.5))*ss(0,.12,zi-b_+.25*(fbm(o*1.3+4,zi+a_,3)-.5)))
    ab=blk*ss(-.03,.05,o)*ss(LITH+.03,LITH-.05,o)*(d<3.5); kk=mix(kbas(MU,MZ,ss(0,KORST,o)),klith(MU,MZ,ss(KORST,LITH,o)),ss(KORST-.03,KORST+.03,o)); kk=mix(kk,lin('#cf7638'),ss(-9,-24,zi)*.42)
    at=al+ab*(1-al); km=(kk*ab[...,None]+k*(al*(1-ab))[...,None])/np.maximum(ab+al*(1-ab),1e-4)[...,None]; uit['mantel']=(km,np.clip(at,0,1)); return uit
mesh('mantel',P(MU,MZ,.06),grid(len(mu),len(mz)),mantelkleur(MU,MZ),MANTEL)
ku=np.linspace(-62,62,500); kz=np.linspace(KERN+.03,-44,160); KU,KZ=np.meshgrid(ku,kz,indexing='ij'); k=mix(lin('#f8a63a'),lin('#ffcf62'),ss(KERN,KERN-3.5,KZ)); k=mix(k,lin('#fff0b4'),ss(KERN-3,KERN-15,KZ)); k=k*(.93+.14*fbm(KU*.25,KZ*.5,4))[...,None]
k=mix(k,lin('#fff3c4'),ss(KERN-.12,KERN,KZ)); mesh('kern',P(KU,KZ,.05),grid(500,160),k,MANTEL)
if MODE=='lagen':
    from PIL import Image
    C=np.array([.6,-55,15.2]); D=np.array([0,55,-16.95]); D/=np.linalg.norm(D); UP=np.array([0,-D[2],D[1]]); F=58/36*1640
    for naam,x0,y0,b,h,sc_ in JOBS:
        sx=x0+(np.arange(int(b*sc_))+.5)/sc_; sy=y0+(np.arange(int(h*sc_))+.5)/sc_; SX,SY=np.meshgrid(sx,sy); X_=(SX-820)/F; Y_=(383-SY)/F
        dy=D[1]+Y_*UP[1]; dzz=D[2]+Y_*UP[2]; t=55/dy; x=C[0]+t*X_; z=C[2]+t*dzz; mu_=R*np.arctan2(x,z+R); mz_=np.hypot(x,z+R)-R
        k,al=lagen(mu_,mz_)[naam.split('-')[0]]; k=np.clip(k*1.12,0,1); k=np.where(k<=.0031308,k*12.92,1.055*k**(1/2.4)-.055)
        al=al*(mz_>KERN-.02); Image.fromarray((np.dstack([k,al])*255+.5).astype('u1')).save(f'/tmp/b/lagen/{naam}.webp',quality=86,alpha_quality=90,method=5)
    json.dump(dict(slab=[[round(float(a),3),round(float(b),3)] for a,b in zip(SU[::12],SZ[::12]) if a>-14.5],top={k:round(float(hoogte(u,0)),3) for k,u in dict(vulkaan=VULK[0][0],hot=HOT,rug=RUG).items()},LITH=float(LITH),cont=[[round(float(a),2),round(float(b),2)] for a,b in zip(cu[::50],np.maximum(bodem,sl)[::50])],moho=[[round(float(a),2),round(float(b),2)] for a,b in zip(cu[::50],ck[::50])]),open('/tmp/b/lagen/maten.json','w')); sys.exit()
# ---------- water
wu=np.r_[np.linspace(-62,-19,90)[:-1],np.linspace(-19,20,1000),np.linspace(20,62,90)[1:]]; wy=np.r_[np.linspace(0,8,90),np.linspace(8,46,120)[1:]]; WU,WY=np.meshgrid(wu,wy,indexing='ij'); WZ=np.minimum(hoogte(WU,WY),0)-.015
water=bpy.data.materials.new('water'); water.use_nodes=True; n=water.node_tree.nodes; l=water.node_tree.links; n.clear()
uit=n.new('ShaderNodeOutputMaterial'); tr=n.new('ShaderNodeBsdfTransparent'); gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.12; di=n.new('ShaderNodeBsdfDiffuse'); di.inputs['Color'].default_value=(*lin('#3aa6da'),1)
m1=n.new('ShaderNodeMixShader'); m1.inputs[0].default_value=.26; l.new(tr.outputs[0],m1.inputs[1]); l.new(di.outputs[0],m1.inputs[2])
fr=n.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.33; m2=n.new('ShaderNodeMixShader'); ge=n.new('ShaderNodeNewGeometry'); mb=n.new('ShaderNodeMath'); mb.operation='SUBTRACT'; mb.inputs[0].default_value=1; l.new(ge.outputs['Backfacing'],mb.inputs[1]); mc=n.new('ShaderNodeMath'); mc.operation='MULTIPLY'; mc.use_clamp=True; l.new(mb.outputs[0],mc.inputs[0]); l.new(fr.outputs[0],mc.inputs[1]); l.new(mc.outputs[0],m2.inputs[0]); l.new(m1.outputs[0],m2.inputs[1]); l.new(gl.outputs[0],m2.inputs[2]); l.new(m2.outputs[0],uit.inputs[0]); sn=n.new('ShaderNodeSeparateXYZ'); l.new(ge.outputs['True Normal'],sn.inputs[0]); mv=n.new('ShaderNodeMapRange'); mv.inputs['From Min'].default_value=-.6; mv.inputs['From Max'].default_value=-.9; mv.inputs['To Min'].default_value=.26; mv.inputs['To Max'].default_value=.72; l.new(sn.outputs[1],mv.inputs[0]); l.new(mv.outputs[0],m1.inputs[0]); mc2=n.new('ShaderNodeMath'); mc2.operation='MULTIPLY'; mc2.inputs[1].default_value=.55; l.new(mc.outputs[0],mc2.inputs[0]); l.new(mc2.outputs[0],m2.inputs[0])
g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=4.5; t.inputs['Detail'].default_value=5; l.new(g.outputs['Position'],t.inputs['Vector']); bn=n.new('ShaderNodeBump'); bn.inputs['Strength'].default_value=.22; bn.inputs['Distance'].default_value=.05; l.new(t.outputs[0],bn.inputs['Height'])
for x in (gl,di,fr): l.new(bn.outputs[0],x.inputs['Normal'])
va=n.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value=(*lin('#62bfe6'),1); va.inputs['Density'].default_value=.30; l.new(va.outputs[0],uit.inputs[1])
nu,ny=WU.shape; top=P(WU,0,WY); bot=P(WU,WZ,WY); q=[grid(nu,ny),grid(nu,ny,nu*ny,True)]
def rand(ids,fl): 
    a,b=ids[:-1],ids[1:]; o=nu*ny; r=np.stack([a,b,b+o,a+o],1); return r[:,::-1] if fl else r
ids=np.arange(nu*ny).reshape(nu,ny); q+= [rand(ids[:,0],True),rand(ids[:,-1],False),rand(ids[0],False),rand(ids[-1],True)]
q=np.concatenate(q); hh=np.tile(hoogte(WU,WY).ravel(),2); q=q[(hh[q]<.04).any(1)]
mesh('water',np.r_[top.reshape(-1,3),bot.reshape(-1,3)],q,None,water)
# ---------- bomen
def boom(naald,kl):
    v=[];f=[];k=[]
    if naald: del_=((0,.05,.012,.012),(.04,.13,.05,0),(.085,.18,.04,0),(.13,.235,.027,0))
    else: del_=((0,.06,.012,.01),(.045,.10,.03,.06),(.10,.15,.06,.045),(.15,.18,.045,.0))
    for i_,(z0,z1,r0,r1) in enumerate(del_):
        o=len(v); m=9; v+=[(r0*math.cos(i*2*math.pi/m),r0*math.sin(i*2*math.pi/m),z0) for i in range(m)]+[(r1*math.cos(i*2*math.pi/m),r1*math.sin(i*2*math.pi/m),z1) for i in range(m)]
        f+=[(o+i,o+(i+1)%m,o+m+(i+1)%m,o+m+i) for i in range(m)]; k+=[lin('#5a4030') if i_==0 else lin(kl)*.75]*m+[lin('#5a4030') if i_==0 else lin(kl)*1.15]*m
    ob=mesh('boom',v,f,k,LAND,False); d=ob.data; bpy.data.objects.remove(ob); return d
bms=[boom(True,'#476f42'),boom(True,'#3c6140'),boom(False,'#6f9446'),boom(False,'#5b8440')]
nb=0; N=52000
bu,by=rng.uniform(-10,.9,N),30*rng.random(N)**1.6; bh=hoogte(bu,by); dh=np.hypot(hoogte(bu+.05,by)-bh,hoogte(bu,by+.05)-bh)/.05; dichth=fbm(bu*.9+3,by*.9,5)
for x,y,z,d,c in zip(bu,by,bh,dh,dichth):
    if .07<z<.80 and d<.75 and c>.47+.10*rng.random()+.25*max(0,z-.55) and y>.05:
        o=bpy.data.objects.new('b',bms[(0 if z>.4 else 2)+int(rng.random()*2) if rng.random()<.75 else int(rng.random()*4)]); o.location=P(x,z-.01,y); s_=rng.uniform(.55,1.05); o.scale=(s_,s_,s_*rng.uniform(.85,1.2)); o.rotation_euler=(0,0,rng.random()*6); sc.collection.objects.link(o); nb+=1
# ---------- rook en wolken (volume)
def rook(naam,c,maat,dicht,schaal,kleur='#ffffff',drempel=.5,buig=0):
    bpy.ops.mesh.primitive_cube_add(size=2,location=c); o=bpy.context.object; o.scale=maat; o.name=naam
    m=bpy.data.materials.new(naam); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    uit=n.new('ShaderNodeOutputMaterial'); v=n.new('ShaderNodeVolumePrincipled'); l.new(v.outputs[0],uit.inputs['Volume']); v.inputs['Color'].default_value=(*lin(kleur),1); v.inputs['Anisotropy'].default_value=.3; v.inputs['Emission Strength'].default_value=0 if buig else .0
    tc=n.new('ShaderNodeTexCoord'); g=n.new('ShaderNodeNewGeometry'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=schaal; t.inputs['Detail'].default_value=6; t.inputs['Roughness'].default_value=.6; l.new(g.outputs['Position'],t.inputs['Vector'])
    sx=n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Object'],sx.inputs[0])
    def ma(op,a,b=None,c=None):
        q=n.new('ShaderNodeMath'); q.operation=op
        for i,x in enumerate((a,b,c)):
            if x is None: continue
            if isinstance(x,(int,float)): q.inputs[i].default_value=x
            else: l.new(x,q.inputs[i])
        return q.outputs[0]
    z=ma('MULTIPLY_ADD',sx.outputs[2],.5,.5)
    if buig:   # pluim: smal onder, breed boven, waait naar rechts
        x=ma('SUBTRACT',sx.outputs[0],ma('MULTIPLY_ADD',ma('POWER',z,1.6),buig,-.62)); br=ma('MULTIPLY_ADD',z,.33,.12)
        d=ma('DIVIDE',ma('SQRT',ma('ADD',ma('MULTIPLY',x,x),ma('MULTIPLY',sx.outputs[1],ma('MULTIPLY',sx.outputs[1],.55)))),br); d=ma('ADD',d,ma('MULTIPLY',ma('POWER',z,6),1.2))
    else:
        q=n.new('ShaderNodeVectorMath'); q.operation='LENGTH'; l.new(tc.outputs['Object'],q.inputs[0]); d=q.outputs['Value']
    w=ma('SUBTRACT',ma('ADD',ma('SUBTRACT',1.,d),ma('MULTIPLY',ma('SUBTRACT',t.outputs[0],.5),2.6 if not buig else 2.0)),drempel)
    l.new(ma('MULTIPLY',ma('MAXIMUM',ma('MINIMUM',ma('MULTIPLY',w,4.),1.),0.),dicht),v.inputs['Density']); v.inputs['Emission Color'].default_value=(.92,.96,1,1); l.new(ma('MULTIPLY',v.inputs['Density'].links[0].from_socket,.22 if buig else .42),v.inputs['Emission Strength']); o.data.materials.append(m)
def wp(u,z,y): return tuple(P(u,z,y))
if MODE=='wolken':
    for o in list(sc.collection.objects): bpy.data.objects.remove(o)
    for i,(u,h,yy_,sx_,sz_) in enumerate(((-14.5,4.6,14,3.2,.8),(4.2,4.4,24,3.6,.7),(15.5,4.6,18,3.8,.9))): x,y,z=wp(u,h,yy_); rook('wolk',(x,y,z),(sx_,1.8,sz_),3.2,.75,'#ffffff',.38)
if MODE=='rook':
    for o in list(sc.collection.objects): bpy.data.objects.remove(o)
    for i in range(4): rook('puf',(-3+2*i,i*.01,0),(.95,.95,.95),6,2.1,'#eeeae6',.30)
# ---------- licht, camera
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; bg=n['Background']
tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); rp=n.new('ShaderNodeValToRGB'); l.new(tc.outputs['Generated'],sx.inputs[0]); mh=n.new('ShaderNodeMapRange'); mh.inputs['From Min'].default_value=-.27; mh.inputs['From Max'].default_value=-.10; l.new(sx.outputs[2],mh.inputs[0]); l.new(mh.outputs[0],rp.inputs[0]); l.new(rp.outputs[0],bg.inputs[0]); e=rp.color_ramp.elements
e[0].position=0; e[0].color=(*lin('#d8eefb'),1); e[1].position=1.; e[1].color=(*lin('#6db3e8'),1); lp=n.new('ShaderNodeLightPath'); mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.62; mr.inputs['To Max'].default_value=1.; l.new(lp.outputs['Is Camera Ray'],mr.inputs[0]); l.new(mr.outputs[0],bg.inputs[1])
def zon(rot,st,kl,hk):
    d=bpy.data.lights.new('zon','SUN'); d.energy=st; d.color=kl; d.angle=hk; o=bpy.data.objects.new('zon',d); o.rotation_euler=[math.radians(a) for a in rot]; sc.collection.objects.link(o)
zon((55,0,-42),3.7,(1,.95,.86),math.radians(7)); zon((78,0,25),.7,(1,.97,.95),math.radians(20))
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; c.sensor_width=36; c.lens=58; c.clip_end=400
co.location=(0.6,-55,15.2); mik=Vector((0.6,0,-1.75)); co.rotation_euler=(mik-co.location).to_track_quat('-Z','Y').to_euler()
for mt in (LAND,water):
    n=mt.node_tree.nodes; l=mt.node_tree.links; ui=[x for x in n if x.type=='OUTPUT_MATERIAL'][0]; van=ui.inputs[0].links[0].from_socket
    cd=n.new('ShaderNodeCameraData'); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=58; mr.inputs['From Max'].default_value=98; mr.inputs['To Max'].default_value=.62; l.new(cd.outputs['View Distance'],mr.inputs[0])
    em=n.new('ShaderNodeEmission'); em.inputs[0].default_value=(*lin('#bfdcf2'),1); mx=n.new('ShaderNodeMixShader'); l.new(mr.outputs[0],mx.inputs[0]); l.new(van,mx.inputs[1]); l.new(em.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],ui.inputs[0])
r=sc.render; r.engine='CYCLES'; r.image_settings.file_format='PNG'; r.use_persistent_data=True
cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=5; cy.transparent_max_bounces=10; cy.volume_bounces=2; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.04; cy.sample_clamp_indirect=6
sc.view_settings.view_transform='Khronos PBR Neutral'
import time; c.sensor_fit='HORIZONTAL'
if MODE!='basis': r.film_transparent=True; r.image_settings.color_mode='RGBA'
if MODE=='rook': co.location=(0,-30,0); co.rotation_euler=(math.pi/2,0,0)
for naam,x0,y0,b,h,sc_ in JOBS:
    r.resolution_x,r.resolution_y=int(b*sc_),int(h*sc_)
    if MODE=='rook': c.type='ORTHO'; c.ortho_scale=8
    else: c.lens=58*1640/b; c.shift_x=((x0+b/2)-820)/b; c.shift_y=-((y0+h/2)-383)/b
    r.filepath=f'/tmp/b/lagen/{naam}.png'; t0=time.time(); bpy.ops.render.render(write_still=True); print('KLAAR',naam,round(time.time()-t0),flush=True)

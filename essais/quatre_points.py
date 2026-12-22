"""Phase 0, point 3 : precision de la methode des 4 points, par simulation (aucune photo).
Repere : x le long du mur, y vers le jardin, z en haut. Photo 4032x3024 (paysage)."""
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
W,H=4032,3024;px=lambda mm:mm/36*W   # focale equivalente 24x36, mesuree sur la largeur
rng=np.random.default_rng(1)
def regarde(c,t):
    z=t-c;z/=np.linalg.norm(z);x=np.cross(z,[0,0,1]);x/=np.linalg.norm(x);return np.array([x,np.cross(z,x),z])
def proj(P,rv,t,f):
    q=Ro.from_rotvec(rv).apply(P)+t;return q[:,:2]/q[:,2:]*f+[W/2,H/2]
def pose(P,p,f):
    """homographie du plan puis affinage ; P coplanaires"""
    o=P[0];u=P[1]-P[0];u=u/np.linalg.norm(u);v=P[3]-P[0];v=v-u*(v@u);v/=np.linalg.norm(v)
    a=np.c_[(P-o)@u,(P-o)@v];n=(p-[W/2,H/2])/f;A=[]
    for(X,Y),(x,y) in zip(a,n):A+=[[X,Y,1,0,0,0,-x*X,-x*Y,-x],[0,0,0,X,Y,1,-y*X,-y*Y,-y]]
    h=np.linalg.svd(np.array(A))[2][-1].reshape(3,3);h/=np.linalg.norm(h[:,0]);h*=np.sign(h[2,2])
    r=np.c_[h[:,0],h[:,1],np.cross(h[:,0],h[:,1])];U,_,Vt=np.linalg.svd(r);R=U@np.diag([1,1,np.linalg.det(U@Vt)])@Vt@np.array([u,v,np.cross(u,v)])
    s=least_squares(lambda q:(proj(P,q[:3],q[3:],f)-p).ravel(),np.r_[Ro.from_matrix(R).as_rotvec(),h[:,2]-R@o]);return s.x[:3],s.x[3:]
def boite(x0,x1,y0,y1,z):return np.array([[x,y,k] for k in(0,z) for y in(y0,y1) for x in(x0,x1)],float)
baie=np.array([[-1.2,0,0],[1.2,0,0],[1.2,0,2.15],[-1.2,0,2.15]]);fen=np.array([[-.6,0,.95],[.6,0,.95],[.6,0,2.1],[-.6,0,2.1]])
sol=np.array([[-1.5,4,0],[1.5,4,0],[1.5,6.5,0],[-1.5,6.5,0]],float)
CAS={'pergola 4x3, baie 2,40x2,15':(baie,boite(-2,2,0,3,2.6)),'pergola 4x3, fenetre 1,20x1,15':(fen,boite(-2,2,0,3,2.6)),
'clim 0,95x0,70, fenetre 1,20x1,15':(fen,boite(1.5,2.45,0,.35,.7)+[0,0,1.7]),'abri 3x2,5, 4 reperes au sol':(sol,boite(-1.5,1.5,4,6.5,2.3))}
def essai(P,O,doigt,fvrai,flu,n=250):
    r=[]
    while len(r)<n:
        c=np.array([rng.uniform(-6,6),rng.uniform(9,14),1.6]);R=regarde(c,O.mean(0)+[0,0,.4]);f=px(fvrai);rv=Ro.from_matrix(R).as_rotvec();t=-R@c
        v=proj(O,rv,t,f);p=proj(P,rv,t,f)
        if not((v>0).all() and (v<[W,H]).all() and (p>0).all() and (p<[W,H]).all()):continue
        try:a,b=pose(P,p+rng.normal(0,doigt,p.shape),px(flu))
        except Exception:r.append(np.nan);continue
        g=proj(O,a,b,px(flu));r.append(np.abs(np.ptp(g,0)/np.ptp(v,0)-1).max()*100)   # erreur de taille apparente, %
    r=np.array(r);return f'{np.nanmedian(r):.1f} / {np.nanpercentile(r,90):.1f}'
print('Erreur de taille a l image, en % (mediane / 9 fois sur 10)')
print('cas | doigt 3px focale lue | doigt 12px focale lue | doigt 3px, 26 suppose pour 24 reel | doigt 3px, 26 suppose pour 28 reel')
for k,(P,O) in CAS.items():print(k,'|',' | '.join(essai(P,O,*a) for a in((3,26,26),(12,26,26),(3,24,26),(3,28,26))))

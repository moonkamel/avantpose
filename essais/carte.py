"""Phase 0, point 2 : la carte IGN est-elle a l'echelle ? On compare ses batiments a ceux de la BD TOPO."""
import requests,io,numpy as np,json
from PIL import Image,ImageDraw
from geo import wfs,mairie,polys,L93
x,y=L93(*mairie('35051','Cesson-Sévigné'));x=round(x);y=round(y)
W,H=180,130;out={'centre':[x,y]}
for e in(5000,10000,25000):
    w,h=W*e/1000,H*e/1000;px,py=round(W/25.4*300),round(H/25.4*300);b=(x-w/2,y-h/2,x+w/2,y+h/2)
    r=requests.get('https://data.geopf.fr/wms-r/wms',params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',STYLES='',FORMAT='image/png',CRS='EPSG:2154',BBOX=','.join(map(str,b)),WIDTH=px,HEIGHT=py),timeout=40);r.raise_for_status()
    im=Image.open(io.BytesIO(r.content)).convert('RGB');im.save(f'fichiers/carte-{e}.png');m=w/px
    print(e,im.size,f'{m:.3f} m/px',len(r.content)//1024,'Ko',round(r.elapsed.total_seconds(),1),'s')
    if e!=5000:continue
    G=[g for _,g in polys(wfs('BDTOPO_V3:batiment',b))]
    M=Image.new('L',(px,py));d=ImageDraw.Draw(M)
    for g in G:
        for p in getattr(g,'geoms',[g]):d.polygon([((X-b[0])/m,(b[3]-Y)/m) for X,Y,*_ in p.exterior.coords],fill=1)
    M=np.array(M,float);A=np.array(im).astype(float);c=np.median(A[M>0],axis=0);T=(np.abs(A-c).sum(2)<24).astype(float)
    print('couleur batiments',c,'recouvrement',(T*M).sum()/M.sum())
    def dec(s):
        a=T[s]-T[s].mean();q=M[s]-M[s].mean();k=np.fft.ifft2(np.fft.fft2(a)*np.conj(np.fft.fft2(q))).real
        i=np.unravel_index(k.argmax(),k.shape);return [int(v if v<n/2 else v-n) for v,n in zip(i,k.shape)]
    hx,hy=px//2,py//2
    D={n:dec(s) for n,s in dict(gauche=np.s_[:,:hx],droite=np.s_[:,hx:],haut=np.s_[:hy],bas=np.s_[hy:]).items()}
    print('decalages (lignes, colonnes) en px de',round(m,2),'m :',D)

"""Superpose cadastre (jaune), batiments du cadastre (bleu) et batiments IGN (rouge) a la photo aerienne."""
import requests,io,sys
from PIL import Image,ImageDraw,ImageFont
from geo import wfs,mairie,polys,L93
def vue(i,n,R=40,N=800):
    x,y=L93(*mairie(i,n));G=[g.centroid for _,g in polys(wfs('BDTOPO_V3:batiment',(x-250,y-250,x+250,y+250))) if 70<g.area<220]
    c=max(G,key=lambda p:sum(p.distance(q)<30 for q in G));x,y=c.x,c.y;b=(x-R,y-R,x+R,y+R)
    r=requests.get('https://data.geopf.fr/wms-r/wms',params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='HR.ORTHOIMAGERY.ORTHOPHOTOS',STYLES='',FORMAT='image/jpeg',CRS='EPSG:2154',BBOX=','.join(map(str,b)),WIDTH=N,HEIGHT=N),timeout=40)
    im=Image.open(io.BytesIO(r.content)).convert('RGB');d=ImageDraw.Draw(im);k=N/2/R
    for t,c,w in(('CADASTRALPARCELS.PARCELLAIRE_EXPRESS:parcelle','#ffd208',2),('CADASTRALPARCELS.PARCELLAIRE_EXPRESS:batiment','#00aaff',3),('BDTOPO_V3:batiment','#ff1020',3)):
        for _,g in polys(wfs(t,b)):
            for p in getattr(g,'geoms',[g]):d.line([((X-b[0])*k,(b[3]-Y)*k) for X,Y,*_ in p.exterior.coords],fill=c,width=w)
    d.rectangle((0,0,N,26),fill='white');d.text((6,4),f'{n.replace(chr(233),"e")} - {2*R} m de cote. Jaune: parcelles, bleu: batiments cadastre, rouge: batiments IGN',fill='black',font=ImageFont.load_default(15));return im
A=vue('27285','Giverny');B=vue('35051','Cesson-Sévigné');o=Image.new('RGB',(1610,800),'white');o.paste(A,(0,0));o.paste(B,(810,0));o.save('../docs/captures/batiments-cadastre.jpg',quality=80)

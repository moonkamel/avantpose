"""Phase 0, points 4 et 5 : batiments IGN contre cadastre, secteurs proteges. Jetable.
Adresses = mairies (batiments publics). Les mesures portent sur tous les batiments a 150 m, en statistiques."""
import json,sys,time,hashlib,os,concurrent.futures as cf,requests,numpy as np
from shapely.geometry import shape,Point,box
from shapely.strtree import STRtree
from shapely.ops import unary_union
from pyproj import Transformer
L93=Transformer.from_crs(4326,2154,always_xy=True).transform
CACHE='fichiers/cache';os.makedirs(CACHE,exist_ok=True)
def get(u,p):
    k=f"{CACHE}/{hashlib.md5((u+json.dumps(p,sort_keys=True)).encode()).hexdigest()}.json"
    if os.path.exists(k):return json.load(open(k))
    e=None
    for i in range(3):
        try:
            r=requests.get(u,params=p,timeout=25);r.raise_for_status();j=r.json();json.dump(j,open(k,'w'));return j
        except Exception as x:e=x;time.sleep(1)
    return {'erreur':type(e).__name__+' '+str(getattr(getattr(e,'response',None),'status_code',''))}
def wfs(t,b):
    return get('https://data.geopf.fr/wfs/ows',dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES=t,OUTPUTFORMAT='application/json',SRSNAME='EPSG:2154',COUNT=5000,BBOX=','.join(f'{v:.1f}' for v in b)+',EPSG:2154'))
def mairie(insee,nom):
    if insee=='24520':return [1.2166,44.8898] # la mairie n'est pas dans l'index : place de la Liberte
    j=get('https://data.geopf.fr/geocodage/search',dict(q='mairie '+nom,index='poi',citycode=insee,limit=5))
    for f in j.get('features',[]):
        if 'mairie' in f['properties']['category']:return f['geometry']['coordinates']
    f=j.get('features') or get('https://data.geopf.fr/geocodage/search',dict(q=nom,citycode=insee,limit=1))['features']
    return f[0]['geometry']['coordinates']
def controles(lon,lat):
    g=json.dumps({'type':'Point','coordinates':[lon,lat]});A='https://apicarto.ign.fr/api/'
    o={}
    z=get(A+'gpu/zone-urba',{'geom':g});o['plu']=z.get('erreur') or [f['properties']['typezone']+' '+str(f['properties']['libelle']) for f in z['features']]
    for c in('AC1','AC2','AC3','AC4'):
        r=get(A+'gpu/assiette-sup-s',{'geom':g,'categorie':c})
        o[c]=r.get('erreur') or sorted({(f['properties'].get('nomsuplitt') or f['properties'].get('typeass') or '?')[:60] for f in r['features']})
    return o
def commune(i):
    r=get('https://apicarto.ign.fr/api/gpu/municipality',{'insee':i});return r.get('erreur') or [f['properties'].get('is_rnu') for f in r['features']]
def polys(j):return [(f['properties'],shape(f['geometry']).buffer(0)) for f in j['features'] if f['geometry']]
def mesures(lon,lat,R=300):
    x,y=L93(lon,lat);b=(x-R,y-R,x+R,y+R)
    with cf.ThreadPoolExecutor(3) as ex:
        a,c,p=ex.map(lambda t:wfs(t,b),('BDTOPO_V3:batiment','CADASTRALPARCELS.PARCELLAIRE_EXPRESS:batiment','CADASTRALPARCELS.PARCELLAIRE_EXPRESS:parcelle'))
    for j in(a,c,p):
        if 'erreur' in j:return {'erreur':j['erreur']}
    Z=box(*b);B=[(q,g) for q,g in polys(a) if Z.contains(g) and g.area>=20];C=[g for _,g in polys(c)];P=[g for _,g in polys(p)]
    U=unary_union(C);tp=STRtree(P);D=[];iou=[];dep=[];absent=0;ecart=[]
    for q,g in B:
        k=U.intersection(g.buffer(3))
        if k.area<.3*g.area:absent+=1;continue
        iou.append(g.intersection(U).area/g.area)
        # depassement hors de la parcelle principale
        i=max(tp.query(g),key=lambda i:P[i].intersection(g).area,default=None)
        if i is None:continue
        pp=P[i];part=pp.intersection(g).area/g.area
        if part<.8:continue  # batiment a cheval : hors cas maison individuelle
        dep.append(max((Point(v).distance(pp) for v in g.convex_hull.exterior.coords),default=0))
        cc=[h for h in C if h.intersection(g).area>.6*min(h.area,g.area) and pp.intersection(h).area>.8*h.area]
        if len(cc)==1 and .7<cc[0].area/g.area<1.43:
            h=cc[0];D.append(g.centroid.distance(h.centroid));dh=h.distance(pp.boundary)
            if dh>=1:ecart.append(abs(g.distance(pp.boundary)-dh)) # maisons en retrait seulement
            # ecart de contour
            ecart_c=np.mean([Point(v).distance(h.exterior if h.geom_type=='Polygon' else h.boundary) for v in np.array(g.exterior.coords if g.geom_type=='Polygon' else g.convex_hull.exterior.coords)]);D[-1]=(D[-1],ecart_c)
    s=lambda v:[round(float(np.median(v)),2),round(float(np.percentile(v,90)),2)] if len(v) else None
    BB=unary_union([g for _,g in polys(a)]);CC=[h for h in C if Z.contains(h) and h.area>=20]
    manq=sum(1 for h in CC if BB.intersection(h).area<.3*h.area)
    sup=[(abs(g.area-float(q['contenance']))/float(q['contenance'])) for q,g in polys(p) if q.get('contenance') and float(q['contenance'])>=100]
    return dict(retrait=len(ecart),cadastre=len(CC),manque_ign=manq,parcelles=len(sup),surf_plus5=sum(x>.05 for x in sup),bat=len(B),absents=absent,compares=len(D),centre=s([d[0] for d in D]),contour=s([d[1] for d in D]),dist_limite=s(ecart),depasse=s(dep),_e=[float(v) for v in ecart],_c=[float(d[1]) for d in D])
L=[('62041','Arras'),('35051','Cesson-Sévigné'),('37208','Saint-Avertin'),('77350','Ozoir-la-Ferrière'),('33199','Gujan-Mestras'),('23096','Guéret'),('48095','Mende'),('85194',"Les Sables-d'Olonne"),('23002','Ajain'),('23005','Arfeuille-Châtain')]
M=[('89446','Vézelay'),('56034','Carnac'),('24520','Sarlat-la-Canéda'),('13004','Arles'),('27285','Giverny')]
if __name__=='__main__':
    def un(t):
        i,n=t;lon,lat=mairie(i,n);r=dict(insee=i,nom=n,lon=lon,lat=lat,rnu=commune(i),**controles(lon,lat));r['mes']=mesures(lon,lat);return r
    with cf.ThreadPoolExecutor(5) as ex:R=list(ex.map(un,L+M))
    json.dump(R,open('fichiers/geo.json','w'),ensure_ascii=False,indent=1)
    for r in R:
        m={k:v for k,v in r['mes'].items() if k[0]!='_'}
        print(r['nom'],r['rnu'],r['plu'],{k:(v if isinstance(v,str) else len(v)) for k,v in r.items() if k[:2]=='AC'},m)

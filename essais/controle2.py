"""Deuxieme controle : monuments de la liste nationale a moins de 500 m des adresses sans alerte ; annuaire ; AC3."""
import json,concurrent.futures as cf,requests
from monuments import g,U,coord
from geo import L93,get
R=json.load(open('fichiers/geo.json'))
def mh(r):
    j=g(U,{'COG_Insee_lors_de_la_protection__exact':r['insee'],'page_size':50})
    if not j:return r['nom'],'PANNE'
    x,y=L93(r['lon'],r['lat']);d=[]
    for m in j['data']:
        c=coord(m)
        if c:a,b=L93(c[1],c[0]);d.append((round(((a-x)**2+(b-y)**2)**.5),m['Denomination_de_l_edifice']))
    return r['nom'],'notices',len(j['data']),'plus proche',min(d,default=None)
def ann(r):
    j=get('https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records',dict(where=f'code_insee_commune="{r["insee"]}" and pivot like "mairie"',limit=5))
    return r['nom'],[(x['nom'],bool(x['adresse_courriel']),bool(x['telephone']),bool(x['adresse'])) for x in j.get('results',[])] or j
def ac3(n,lon,lat):
    j=get('https://apicarto.ign.fr/api/gpu/assiette-sup-s',{'geom':json.dumps({'type':'Point','coordinates':[lon,lat]}),'categorie':'AC3'});return n,len(j['features']) if 'features' in j else j
V=[r for r in R if not r['AC1'] and not r['AC4']]
with cf.ThreadPoolExecutor(4) as ex:
    a=ex.map(mh,V);b=ex.map(ann,R);c=[ex.submit(ac3,*t) for t in[('Camargue',4.58,43.47),('Aiguilles Rouges',6.90,45.98),('Baie de Somme',1.60,50.25),('Scandola',8.57,42.37),('Hauts plateaux du Vercors',5.50,44.85)]]
    for x in a:print(x)
    for x in b:print(x)
    for x in c:print('AC3',x.result())

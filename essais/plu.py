import requests,json
from geo import mairie
for i,n in [('23002','Ajain'),('89446','Vézelay'),('56260','Vannes'),('33063','Bordeaux'),('23005','Arfeuille-Châtain')]:
    g=json.dumps({'type':'Point','coordinates':mairie(i,n)});o={}
    for e in('document','zone-urba','secteur-cc'):
        j=requests.get('https://apicarto.ign.fr/api/gpu/'+e,params={'geom':g},timeout=25).json();o[e]=[(p.get('du_type') or p.get('typezone') or p.get('typesect'),p.get('gpu_status'),p.get('libelle')) for p in(f['properties'] for f in j.get('features',[]))]
    print(n,o)

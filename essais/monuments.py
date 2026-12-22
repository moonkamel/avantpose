"""Phase 0, point 5 : un monument tire au hasard est-il signale par l'API de l'urbanisme, a son propre emplacement ?"""
import hashlib,os,requests,json,random,re,sys,time,concurrent.futures as cf
U='https://tabular-api.data.gouv.fr/api/resources/3a52af4a-f9da-4dcc-8110-b07774dfb3bc/data/'
def g(u,p):
    k=f"fichiers/cache/mh-{hashlib.md5((u+json.dumps(p,sort_keys=True)).encode()).hexdigest()}.json"
    if os.path.exists(k):return json.load(open(k))
    for i in range(2):
        try:
            r=requests.get(u,params=p,timeout=12)
            if r.ok:
                j=r.json()
                if 'features' in j:j={'features':[0]*len(j['features'])}
                json.dump(j,open(k,'w'));return j
        except Exception:pass
        time.sleep(.7)
def coord(m):
    k=next((v for k,v in m.items() if 'oordonnees' in k and v and re.search(r'\d+\.\d+\s*,\s*-?\d',str(v))),None)
    return tuple(map(float,str(k).split(',')[:2])) if k else None
def sup(lat,lon):
    G=json.dumps({'type':'Point','coordinates':[lon,lat]});o={}
    for c in('AC1','AC4'):
        j=g('https://apicarto.ign.fr/api/gpu/assiette-sup-s',{'geom':G,'categorie':c});o[c]=None if j is None or 'features' not in j else len(j['features'])
    return o
DEP=['13','29','33','35','44','59','63','71']
def lot(d):
    t=time.time();j=g(U,{'Departement_format_numerique__exact':d,'page_size':50});print(d,'lot' if j else 'PANNE',round(time.time()-t,1),'s',flush=True)
    return [] if not j else [m for m in j['data'] if re.search('class|inscrit',str(m.get('Typologie_de_la_protection')))]
def un(m):
    c=coord(m);return (m['Reference'],m['Departement_format_numerique'],m['Commune_forme_index'],str(m['Denomination_de_l_edifice'])[:25],sup(*c))
if __name__=='__main__':
    random.seed(3)
    with cf.ThreadPoolExecutor(2) as ex:L=list(ex.map(lot,DEP))
    if len(sys.argv)>1:sys.exit()
    A=sum(L,[]);P=[[m for m in l if coord(m)] for l in L];print('proteges lus',len(A),'sans position',len(A)-sum(map(len,P)))
    T=sum([random.sample(l,min(15,len(l))) for l in P],[])
    with cf.ThreadPoolExecutor(6) as ex:R=list(ex.map(un,T))
    O=[r for r in R if None not in r[4].values()];v=[r for r in O if not r[4]['AC1'] and not r[4]['AC4']]
    print('testes',len(O),'| AC1',sum(r[4]['AC1']>0 for r in O),'| AC4 seul',sum(r[4]['AC1']==0 and r[4]['AC4']>0 for r in O),'| RIEN',len(v),'| pannes',len(R)-len(O))
    for d in DEP:print(d,sum(r[1]==d for r in v),'/',sum(r[1]==d for r in O),end='  ')
    print();[print('  ',r) for r in v]
    json.dump(R,open('fichiers/monuments.json','w'),ensure_ascii=False)

"""Lisibilite du plan de situation selon la resolution demandee (memes 60 x 45 mm de papier, 1/5000 et 1/25000)"""
import requests,io
from PIL import Image,ImageDraw,ImageFont
from geo import mairie,L93
x,y=L93(*mairie('35051','Cesson-Sévigné'));o=Image.new('RGB',(4*720,2*570),'white');d=ImageDraw.Draw(o)
for l,e in enumerate((5000,25000)):
    for c,dpi in enumerate((300,200,150,110)):
        w,h=60*e/1000,45*e/1000;r=requests.get('https://data.geopf.fr/wms-r/wms',params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',STYLES='',FORMAT='image/png',CRS='EPSG:2154',BBOX=f'{x-w/2-200},{y-h/2},{x+w/2-200},{y+h/2}',WIDTH=round(60/25.4*dpi),HEIGHT=round(45/25.4*dpi)),timeout=30)
        im=Image.open(io.BytesIO(r.content)).convert('RGB').resize((708,531),Image.LANCZOS);o.paste(im,(c*720,l*570+28));d.text((c*720+5,l*570+4),f'1/{e} a {dpi} ppp',fill='black',font=ImageFont.load_default(18))
o.save('../docs/captures/carte-lisibilite.jpg',quality=85)

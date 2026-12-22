"""Convertit les pages d'exemple (public/exemple-*) en images légères pour landing/. À lancer après `npm run exemple`."""
import glob, os, shutil
from PIL import Image
for f in glob.glob('public/exemple-*/page-*.png'):
    nom, page = f.split('/')[1].removeprefix('exemple-'), os.path.basename(f)[5:-4]
    Image.open(f).convert('RGB').save(f'landing/images/{nom}-{page}.webp', quality=80, method=6)
for f in glob.glob('public/exemple-*/*.pdf'): shutil.copy(f, 'landing/')

// Appelle les vrais services publics, sur des mairies. À lancer à la main : npm run reel
import { expect, it } from 'vitest';
import fs from 'node:fs';
import { chercherAdresses, chercherMairies, chercherVoisinage, controler, requete } from '@/services/publics';
import { evaluer } from '@/moteur/regles';
import { dedans } from '@/moteur/geometrie';

const liste = JSON.parse(fs.readFileSync('ressources/monuments.json', 'utf8'));
it.concurrent.each(['place de la mairie 28700 Auneau-Bleury-Saint-Symphorien', 'mairie 23380 Ajain', 'place Pey Berland 33000 Bordeaux', 'place de la mairie 35510 Cesson-Sévigné', 'rue de la mairie 89450 Vézelay', 'rue Claude Monet 27620 Giverny'])('%s', async (q) => {
  const [a] = await chercherAdresses(q), v = await chercherVoisinage(a.x, a.y), p = v.parcelles.find((p) => dedans(p.contour, [0, 0]));
  const c = await controler({ insee: a.insee, geom: { type: 'Point', coordinates: [a.lon, a.lat] }, lon: a.lon, lat: a.lat }, requete, liste), m = await chercherMairies(a.insee);
  console.log(`${a.libelle} | ${v.parcelles.length} parcelles, ${v.batiments.length} bâtiments, ${v.hauteurs?.length} hauteurs | ici : ${p ? `${p.prefixe} ${p.section} ${p.numero} ${p.contenance} m²` : 'voie publique'} | ${JSON.stringify(c.secteurs).slice(0, 260)} | ${JSON.stringify(c.zone)} ${JSON.stringify(c.monuments)} | ${evaluer({ type: 'pergola', pose: 'accole', largeur: 400, profondeur: 300 }, c).issue} | ${m[0]?.nom}`);
  expect(v.parcelles.length).toBeGreaterThan(0); expect(m.length).toBeGreaterThan(0);
}, 60000);

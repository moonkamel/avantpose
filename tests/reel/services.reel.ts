// Appelle les vrais services publics, sur des bâtiments ou places publics, jamais chez un particulier.
// Le géocodeur remplace parfois une rue inconnue par une autre : vérifier l'adresse affichée. À lancer à la main : npm run reel
import { expect, it } from 'vitest';
import fs from 'node:fs';
import { chercherAdresses, chercherMairies, chercherVoisinage, controler, requete } from '@/services/publics';
import { evaluer } from '@/moteur/regles';
import { dedans } from '@/moteur/geometrie';

const liste = JSON.parse(fs.readFileSync('ressources/monuments.json', 'utf8'));
it.concurrent.each(['1 esplanade de l’hôtel de ville 35510 Cesson-Sévigné', 'place Pey Berland 33000 Bordeaux', 'place de la mairie 28700 Auneau-Bleury-Saint-Symphorien', '1 place du Bouffay 44000 Nantes', '199 avenue d’Alsace 40280 Benquet'])('%s', async (q) => {
  const [a] = await chercherAdresses(q), v = await chercherVoisinage(a.x, a.y), p = v.parcelles.find((p) => dedans(p.contour, [0, 0]));
  const c = await controler({ insee: a.insee, geom: { type: 'Point', coordinates: [a.lon, a.lat] }, lon: a.lon, lat: a.lat }, requete, liste), m = await chercherMairies(a.insee);
  console.log(`${a.libelle} | ${v.parcelles.length} parcelles, ${v.batiments.length} bâtiments, ${v.hauteurs?.length} hauteurs | ici : ${p ? `${p.prefixe} ${p.section} ${p.numero} ${p.contenance} m²` : 'voie publique'} | ${JSON.stringify(c.secteurs).slice(0, 260)} | ${JSON.stringify(c.zone)} ${JSON.stringify(c.monuments)} | ${evaluer({ type: 'pergola', pose: 'accole', largeur: 400, profondeur: 300 }, c).issue} | ${m[0]?.nom}`);
  expect(v.parcelles.length).toBeGreaterThan(0); expect(m.length).toBeGreaterThan(0);
}, 60000);

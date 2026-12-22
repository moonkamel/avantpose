import { describe, expect, it } from 'vitest';
import { chercherVoisinage, controler, lireAdresses, lireVoisinage, trouverMairies, type Requete } from '@/services/publics';
import { evaluer } from '@/moteur/regles';

const lieu = { insee: '28999', geom: { type: 'Point', coordinates: [1.5, 48.4] }, lon: 1.5, lat: 48.4 };
const liste = { source: 's', date: '2026-12-22', total: 1, positions: [[45, 3]] as [number, number][], sansPosition: {} as Record<string, number> };
const vide = { features: [] };
/** Faux réseau : répond selon un morceau de l'adresse. */
const reseau = (r: Record<string, unknown> = {}): Requete => async (url) => {
  for (const [k, v] of Object.entries(r)) if (decodeURIComponent(url).includes(k)) { if (v instanceof Error) throw v; return v; }
  if (url.includes('municipality')) return { features: [{ properties: { insee: '28999', is_rnu: false } }] };
  if (url.includes('zone-urba')) return { features: [{ properties: { libelle: 'UB', typezone: 'U' } }] };
  return vide;
};
const pergola = { type: 'pergola', pose: 'isole', largeur: 200, profondeur: 200 } as const;

describe('contrôles', () => {
  it('tout répond, rien trouvé', async () => {
    const c = await controler(lieu, reseau(), liste);
    expect(c.zone).toEqual({ etat: 'ok', libelles: ['UB'], sansPlu: false });
    expect(evaluer(pergola, c).issue).toBe('aucune');
  });
  it.each(['categorie=AC1', 'categorie=AC2', 'categorie=AC3', 'categorie=AC4', 'zone-urba', 'municipality'])('%s en panne : contrôle manuel, jamais « rien à signaler »', async (k) => {
    const c = await controler(lieu, reseau({ [k]: new Error('503'), ...(k === 'municipality' ? { 'zone-urba': vide } : {}) }), liste);
    expect(evaluer(pergola, c).issue).toBe('controle_manuel');
  });
  it('une réponse qui n’a pas la forme attendue compte comme une panne', async () => {
    const c = await controler(lieu, reseau({ 'categorie=AC1': { erreur: 'maintenance' } }), liste);
    expect(c.secteurs.AC1.etat).toBe('panne');
  });
  it('monument trouvé : hors offre, avec son nom', async () => {
    const c = await controler(lieu, reseau({ 'categorie=AC1': { features: [{ properties: { nomsuplitt: 'Église fictive' } }] } }), liste);
    expect(c.secteurs.AC1).toEqual({ etat: 'ok', noms: ['Église fictive'] });
    expect(evaluer(pergola, c).issue).toBe('hors_offre');
  });
  it('un secteur sans nom reste un secteur', async () => {
    const c = await controler(lieu, reseau({ 'categorie=AC2': { features: [{ properties: {} }] } }), liste);
    expect(evaluer(pergola, c).issue).toBe('hors_offre');
  });
  it('zone vide et commune sans PLU', async () => {
    const c = await controler(lieu, reseau({ 'zone-urba': vide, municipality: { features: [{ properties: { insee: '28999', is_rnu: true } }] } }), liste);
    expect(c.zone).toEqual({ etat: 'ok', libelles: [], sansPlu: true });
  });
  it('liste nationale : distance du plus proche, et monuments sans position', async () => {
    // 0,003° de latitude, soit environ 334 m
    const c = await controler(lieu, reseau(), { ...liste, positions: [[48.403, 1.5]], sansPosition: { '28999': 2 } });
    expect(c.monuments.etat === 'ok' && Math.round(c.monuments.plusProcheM! / 10)).toBe(33);
    expect(c.monuments.etat === 'ok' && c.monuments.sansPosition).toBe(2);
  });
});

it('adresses : champs utiles seulement', () => {
  const [a] = lireAdresses({ features: [{ geometry: { coordinates: [1.5, 48.4] }, properties: { label: '1 rue Fictive 28000 Exempleville', housenumber: '1', street: 'rue Fictive', postcode: '28000', city: 'Exempleville', citycode: '28999', x: 588000.4, y: 6817000.2, type: 'housenumber' } }] });
  expect(a).toMatchObject({ numero: '1', voie: 'rue Fictive', codePostal: '28000', commune: 'Exempleville', insee: '28999' });
});
it('voisinage : contours ramenés en centimètres autour de l’adresse', () => {
  const carre = { type: 'MultiPolygon', coordinates: [[[[100, 200], [110, 200], [110, 220], [100, 220], [100, 200]]]] };
  const v = lireVoisinage([105, 210], { features: [{ properties: { idu: '28999000AB0123', section: 'AB', numero: '0123', contenance: 200 }, geometry: carre }] }, { features: [{ properties: {}, geometry: carre }] }, null);
  expect(v.parcelles[0]).toMatchObject({ id: '28999000AB0123', prefixe: '000', section: 'AB', numero: '0123', contenance: 200 });
  expect(v.parcelles[0].contour).toEqual([[-500, -1000], [500, -1000], [500, 1000], [-500, 1000]]);
  expect(v.batiments).toHaveLength(1); expect(v.hauteurs).toBeNull();
});
it('mairies : la commune d’abord, les mairies déléguées ensuite', () => {
  const m = trouverMairies({ results: [{ nom: 'Mairie déléguée - Fictif', telephone: '[]', adresse_courriel: '' }, { nom: 'Mairie - Exempleville', telephone: '[{"valeur":"01 00 00 00 00"}]', adresse_courriel: 'mairie@example.com', adresse: '[{"numero_voie":"1 place Fictive","code_postal":"28000","nom_commune":"Exempleville"}]' }] });
  expect(m[0]).toEqual({ nom: 'Mairie - Exempleville', telephone: '01 00 00 00 00', email: 'mairie@example.com', adresse: '1 place Fictive, 28000 Exempleville' });
});

it('grand terrain : on recharge assez large pour voir tous ses bâtiments', async () => {
  const grand = { type: 'Polygon', coordinates: [[[1000, 1000], [1180, 1000], [1180, 1160], [1000, 1160], [1000, 1000]]] }, cadres: number[][] = [];
  const v = await chercherVoisinage(1005, 1005, async (url) => {
    cadres.push(url.match(/BBOX=([^E]+),EPSG/)![1].split(',').map(Number));
    return url.includes('parcelle') ? { features: [{ properties: { idu: 'x', section: 'A', numero: '1', contenance: 28800 }, geometry: grand }] } : vide;
  });
  expect(cadres.at(-1)![2]).toBeGreaterThanOrEqual(1180); expect(cadres.at(-1)![3]).toBeGreaterThanOrEqual(1160);
  expect(v.cadre[2]).toBeGreaterThanOrEqual(17500);
});

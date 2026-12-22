import type { CodeSecteur, Contexte } from '@/moteur/regles';
import type { Pt } from '@/moteur/geometrie';

/** Va chercher une réponse JSON, ou lève une erreur. Injectable pour les tests. */
export type Requete = (url: string) => Promise<unknown>;
export type Adresse = { libelle: string; numero: string; voie: string; codePostal: string; commune: string; insee: string; lon: number; lat: number; x: number; y: number; precise: boolean };
export type ParcelleCarte = { id: string; prefixe: string; section: string; numero: string; contenance: number; contour: Pt[] };
export type Voisinage = { origine: [number, number]; parcelles: ParcelleCarte[]; batiments: Pt[][]; hauteurs: { centre: Pt; hauteur: number }[] | null };
export type Mairie = { nom: string; telephone: string; email: string; adresse: string };
export type ListeMonuments = { positions: [number, number][]; sansPosition: Record<string, number> };

const TRENTE_JOURS = 30 * 24 * 3600;
/** 8 secondes au plus, deux nouvelles tentatives, réponses gardées 30 jours. */
export const requete: Requete = async (url) => {
  let derniere: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: TRENTE_JOURS } } as RequestInit);
      if (r.ok) return await r.json();
      derniere = new Error(`Réponse ${r.status}`);
      if (r.status < 500 && r.status !== 429) break;
    } catch (e) { derniere = e; }
    await new Promise((f) => setTimeout(f, 300 * (i + 1)));
  }
  throw derniere;
};
type Objet = { properties: Record<string, unknown>; geometry?: { type: string; coordinates: unknown } };
function objets(r: unknown): Objet[] {
  const f = (r as { features?: unknown })?.features;
  if (!Array.isArray(f)) throw new Error('Réponse illisible');
  return f as Objet[];
}
const texte = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');

const GEOPF = 'https://data.geopf.fr', CARTO = 'https://apicarto.ign.fr/api';
export function lireAdresses(r: unknown): Adresse[] {
  return objets(r).map(({ properties: p, geometry }) => {
    const [lon, lat] = geometry!.coordinates as [number, number];
    return { libelle: texte(p.label), numero: texte(p.housenumber), voie: texte(p.street) || texte(p.name), codePostal: texte(p.postcode), commune: texte(p.city), insee: texte(p.citycode), lon, lat, x: Number(p.x), y: Number(p.y), precise: p.type === 'housenumber' };
  }).filter((a) => a.insee && Number.isFinite(a.x));
}
export const chercherAdresses = async (q: string, req = requete) => lireAdresses(await req(`${GEOPF}/geocodage/search?q=${encodeURIComponent(q)}&limit=5&index=address`));

export function lireVoisinage([x0, y0]: [number, number], parcelles: unknown, batiments: unknown, bdtopo: unknown | null): Voisinage {
  const local = (c: unknown): Pt[] => { const r = (c as number[][]).map(([x, y]): Pt => [Math.round((x - x0) * 100) || 0, Math.round((y - y0) * 100) || 0]); return r.slice(0, -1); };
  // Un objet en plusieurs morceaux donne plusieurs contours extérieurs.
  const contours = (o: Objet): Pt[][] => (o.geometry!.type === 'Polygon' ? [o.geometry!.coordinates as unknown[]] : (o.geometry!.coordinates as unknown[][])).map((p) => local(p[0])).filter((c) => c.length >= 3);
  const centre = (c: Pt[]): Pt => [Math.round(c.reduce((s, p) => s + p[0], 0) / c.length), Math.round(c.reduce((s, p) => s + p[1], 0) / c.length)];
  return {
    origine: [x0, y0],
    parcelles: objets(parcelles).flatMap((o) => contours(o).slice(0, 1).map((contour) => { const p = o.properties, id = texte(p.idu); return { id, prefixe: id.slice(5, 8) || '000', section: texte(p.section).padStart(2, '0'), numero: texte(p.numero), contenance: Number(p.contenance) || 0, contour }; })),
    batiments: objets(batiments).flatMap(contours),
    hauteurs: bdtopo === null ? null : objets(bdtopo).flatMap((o) => { const h = Number(o.properties.hauteur); return h > 0 ? contours(o).slice(0, 1).map((c) => ({ centre: centre(c), hauteur: Math.round(h * 100) })) : []; }),
  };
}
export async function chercherVoisinage(x: number, y: number, req = requete): Promise<Voisinage> {
  const o: [number, number] = [Math.round(x), Math.round(y)], b = [o[0] - 70, o[1] - 70, o[0] + 70, o[1] + 70].join();
  const wfs = (couche: string) => req(`${GEOPF}/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=${couche}&OUTPUTFORMAT=application/json&SRSNAME=EPSG:2154&COUNT=400&BBOX=${b},EPSG:2154`);
  const [p, bat, topo] = await Promise.all([wfs('CADASTRALPARCELS.PARCELLAIRE_EXPRESS:parcelle'), wfs('CADASTRALPARCELS.PARCELLAIRE_EXPRESS:batiment'), wfs('BDTOPO_V3:batiment').catch(() => null)]);
  return lireVoisinage(o, p, bat, topo);
}

export async function controler(lieu: { insee: string; geom: unknown; lon: number; lat: number }, req: Requete, liste: ListeMonuments): Promise<Contexte> {
  const geom = encodeURIComponent(JSON.stringify(lieu.geom)), panne = { etat: 'panne' } as const;
  const secteur = async (c: CodeSecteur): Promise<Contexte['secteurs'][CodeSecteur]> => {
    try {
      const o = objets(await req(`${CARTO}/gpu/assiette-sup-s?geom=${geom}&categorie=${c}`));
      return { etat: 'ok', noms: [...new Set(o.map(({ properties: p }) => texte(p.nomsuplitt) || texte(p.typeass) || 'sans nom'))] };
    } catch { return panne; }
  };
  const zone = async (): Promise<Contexte['zone']> => {
    try {
      const libelles = [...new Set(objets(await req(`${CARTO}/gpu/zone-urba?geom=${geom}`)).map(({ properties: p }) => texte(p.libelle) || texte(p.typezone)).filter(Boolean))];
      if (libelles.length) return { etat: 'ok', libelles, sansPlu: false };
      const [m] = objets(await req(`${CARTO}/gpu/municipality?insee=${encodeURIComponent(lieu.insee)}`));
      return typeof m?.properties.is_rnu === 'boolean' ? { etat: 'ok', libelles: [], sansPlu: m.properties.is_rnu } : panne;
    } catch { return panne; }
  };
  const [AC1, AC2, AC3, AC4, z] = await Promise.all([secteur('AC1'), secteur('AC2'), secteur('AC3'), secteur('AC4'), zone()]);
  const kx = Math.cos((lieu.lat * Math.PI) / 180) * 111320;
  let d2 = Infinity;
  for (const [lat, lon] of liste.positions) d2 = Math.min(d2, ((lon - lieu.lon) * kx) ** 2 + ((lat - lieu.lat) * 111195) ** 2);
  const plusProche = Math.sqrt(d2);
  return { insee: lieu.insee, secteurs: { AC1, AC2, AC3, AC4 }, zone: z, monuments: { etat: 'ok', plusProcheM: plusProche < 5000 ? plusProche : null, sansPosition: liste.sansPosition[lieu.insee] ?? 0 } };
}

export function trouverMairies(r: unknown): Mairie[] {
  const l = (r as { results?: Record<string, unknown>[] })?.results;
  if (!Array.isArray(l)) throw new Error('Réponse illisible');
  const premier = (s: unknown): Record<string, string> => { try { return JSON.parse(texte(s) || '[]')[0] ?? {}; } catch { return {}; } };
  return l.map((m) => { const a = premier(m.adresse); return { nom: texte(m.nom), telephone: premier(m.telephone).valeur ?? '', email: texte(m.adresse_courriel), adresse: a.numero_voie ? `${a.numero_voie}, ${a.code_postal} ${a.nom_commune}` : '' }; })
    .sort((a, b) => Number(/délégu/i.test(a.nom)) - Number(/délégu/i.test(b.nom)));
}
export const chercherMairies = async (insee: string, req = requete) => trouverMairies(await req(`https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records?where=${encodeURIComponent(`code_insee_commune="${insee}" and pivot like "mairie"`)}&limit=10`));
export const adresseCarte = (bbox: number[], [l, h]: [number, number]) => `${GEOPF}/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLES=&CRS=EPSG:2154&BBOX=${bbox.join()}&WIDTH=${l}&HEIGHT=${h}&FORMAT=image/png`;

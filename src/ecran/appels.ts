import proj4 from 'proj4';
import type { Terrain } from '@/moteur/dossier';
import { simplifier } from '@/moteur/geometrie';

const L93 = '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs';
export async function appeler<T>(service: string, corps: unknown): Promise<T> {
  const r = await fetch(`/api/${service}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur ?? 'Service indisponible');
  return (r.headers.get('content-type')?.startsWith('image/') ? r.blob() : r.json()) as Promise<T>;
}
/** Une position GPS, en centimètres sur le plan. */
export const versPlan = (t: Terrain, lon: number, lat: number): [number, number] => { const [x, y] = proj4('WGS84', L93, [lon, lat]); return [Math.round((x - t.origine[0]) * 100), Math.round((y - t.origine[1]) * 100)]; };
/** Contour du terrain en longitude et latitude, pour interroger l'API Carto. */
export function lieuDuTerrain(t: Terrain) {
  const versGps = ([x, y]: [number, number]) => proj4(L93, 'WGS84', [t.origine[0] + x / 100, t.origine[1] + y / 100]).map((v) => +v.toFixed(7)) as [number, number];
  const c = simplifier(t.contour, 30), anneau = [...c, c[0]].map(versGps);
  const m: [number, number] = [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length], [lon, lat] = versGps(m);
  return { insee: t.insee, lon, lat, geom: { type: 'Polygon', coordinates: [anneau] } };
}

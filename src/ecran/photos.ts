import type { Photo, Terrain } from '@/moteur/dossier';
import { distance } from '@/moteur/geometrie';
import { capSurPlan, lireExif, sansMetadonnees } from '@/moteur/photo';
import { versPlan } from './appels';

/** Assez pour une page A4 à 200 points par pouce, sans alourdir le dossier. */
const COTE_MAX = 2000, LOIN = 50000;
/** Réécrit l'image, puis retire toute métadonnée restante. `toDataURL` répond tout de suite ; `toBlob` peut attendre plusieurs secondes sous Chrome. */
export function exporter(c: HTMLCanvasElement): string {
  const net = sansMetadonnees(Uint8Array.from(atob(c.toDataURL('image/jpeg', 0.85).split(',')[1]), (x) => x.charCodeAt(0))); let s = '';
  for (let i = 0; i < net.length; i += 8192) s += String.fromCharCode(...net.subarray(i, i + 8192));
  return `data:image/jpeg;base64,${btoa(s)}`;
}
/** Tout se passe sur l'appareil. `loin` : la photo dit avoir été prise ailleurs, on ne la croit pas. */
export async function importer(f: File, t: Terrain): Promise<{ photo: Photo; loin: boolean }> {
  const e = lireExif(new Uint8Array(await f.arrayBuffer())), i = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Cette photo n’est pas lisible. Essayez une photo JPEG.'); });
  const k = Math.min(1, COTE_MAX / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); i.close();
  const p = e.lon !== null && e.lat !== null ? versPlan(t, e.lon, e.lat) : null, loin = !!p && distance([p, p, p], t.contour).d > LOIN, sur = p && !loin;
  return { loin, photo: { image: exporter(c), l: c.width, h: c.height, focale: e.focale, position: sur ? p : null, direction: sur && e.direction !== null ? Math.round(capSurPlan(e.direction, e.lon!)) : null } };
}

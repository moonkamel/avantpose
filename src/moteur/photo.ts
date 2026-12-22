import type { Photo } from './dossier';

export type Exif = { lat: number | null; lon: number | null; direction: number | null; focale: number | null };
const RIEN: Exif = { lat: null, lon: null, direction: null, focale: null };
/** Focale supposée quand la photo ne la donne pas, en mm équivalent 24 × 36. */
export const FOCALE = 26;

/** Position, direction et focale écrites par le téléphone. Tout ce qui manque ou se lit mal vaut « inconnu ». */
export function lireExif(o: Uint8Array): Exif {
  try {
    const v = new DataView(o.buffer, o.byteOffset, o.byteLength); if (v.getUint16(0) !== 0xffd8) return RIEN;
    for (let i = 2; v.getUint8(i) === 0xff && v.getUint8(i + 1) !== 0xda; i += 2 + v.getUint16(i + 2)) if (v.getUint8(i + 1) === 0xe1 && v.getUint32(i + 4) === 0x45786966) return lireTiff(v, i + 10);
  } catch { /* fichier abîmé : inconnu */ }
  return RIEN;
}
function lireTiff(v: DataView, t: number): Exif {
  const le = v.getUint16(t) === 0x4949, u16 = (p: number) => v.getUint16(p, le), u32 = (p: number) => v.getUint32(p, le);
  const table = (p: number) => new Map(Array.from({ length: u16(p) }, (_, i) => [u16(p + 2 + i * 12), p + 2 + i * 12] as const));
  const racine = table(t + u32(t + 4)), sous = (cle: number) => { const p = racine.get(cle); return p === undefined ? new Map<number, number>() : table(t + u32(p + 8)); };
  const exif = sous(0x8769), gps = sous(0x8825), lettre = (cle: number) => { const p = gps.get(cle); return p === undefined ? '' : String.fromCharCode(v.getUint8(p + 8)); };
  const fractions = (cle: number, n: number) => { const p = gps.get(cle); if (p === undefined || u32(p + 4) < n) return null; const d = t + u32(p + 8), r = Array.from({ length: n }, (_, i) => u32(d + i * 8) / u32(d + i * 8 + 4)); return r.every(Number.isFinite) ? r : null; };
  const degres = (cle: number, moins: string) => { const x = fractions(cle, 3); return x && (x[0] + x[1] / 60 + x[2] / 3600) * (lettre(cle - 1) === moins ? -1 : 1); };
  const lat = degres(2, 'S'), lon = degres(4, 'W'), ok = lat !== null && lon !== null && (lat !== 0 || lon !== 0), p = exif.get(0xa405);
  return { lat: ok ? lat : null, lon: ok ? lon : null, direction: fractions(17, 1)?.[0] ?? null, focale: (p !== undefined && u16(p + 8)) || null };
}
/** Garde l'image seule : ni position, ni appareil, ni commentaire. */
export function sansMetadonnees(o: Uint8Array): Uint8Array {
  if (o[0] !== 0xff || o[1] !== 0xd8) throw new Error('Cette photo n’est pas lisible.');
  const r: Uint8Array[] = [o.slice(0, 2)];
  for (let i = 2; i < o.length;) {
    const m = o[i + 1], n = 2 + (o[i + 2] << 8) + o[i + 3]; if (o[i] !== 0xff) throw new Error('Cette photo n’est pas lisible.');
    if (m === 0xda) { r.push(o.slice(i)); const t = new Uint8Array(r.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of r) { t.set(x, p); p += x.length; } return t; }
    // APP0 et APP14 disent seulement comment lire les couleurs.
    if (!((m >= 0xe1 && m <= 0xef && m !== 0xee) || m === 0xfe)) r.push(o.slice(i, i + n));
    i += n;
  }
  throw new Error('Cette photo n’est pas lisible.');
}
/** Focale en points de l'image. L'équivalent 24 × 36 se compte sur la diagonale. */
export const focalePx = (p: Pick<Photo, 'l' | 'h' | 'focale'>) => ((p.focale ?? FOCALE) * Math.hypot(p.l, p.h)) / Math.hypot(36, 24);
/** Largeur de champ, en degrés. */
export const angleVue = (p: Pick<Photo, 'l' | 'h' | 'focale'>) => (2 * Math.atan(p.l / 2 / focalePx(p)) * 180) / Math.PI;
/** Le nord du plan (Lambert-93) s'écarte du vrai nord loin du méridien 3° est. */
export const capSurPlan = (cap: number, lon: number) => (((cap - (lon - 3) * 0.7256) % 360) + 360) % 360;
/** Remplace un disque par quatre carrés de large au plus. L'original n'est pas gardé : le flou ne se défait pas. */
export function pixeliser(d: Uint8ClampedArray, l: number, h: number, cx: number, cy: number, r: number) {
  const c = Math.max(1, (2 * r + 1) / 4), cases = new Map<number, number[]>(), pts: [number, number][] = [];
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(l - 1, cx + r); x++) {
    if (Math.hypot(x - cx, y - cy) > r) continue;
    const i = (y * l + x) * 4, k = Math.min(3, Math.floor((y - cy + r) / c)) * 4 + Math.min(3, Math.floor((x - cx + r) / c)), s = cases.get(k) ?? [0, 0, 0, 0];
    s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; s[3]++; cases.set(k, s); pts.push([i, k]);
  }
  for (const [i, k] of pts) { const s = cases.get(k)!; for (let j = 0; j < 3; j++) d[i + j] = s[j] / s[3]; }
}

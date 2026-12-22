import { union } from '@turf/union';
import { featureCollection, polygon } from '@turf/helpers';
import { pointSegment, simplifier, type Pt } from './geometrie';

/** Réunit des parcelles voisines en un seul terrain. `null` si elles ne se touchent pas. */
export function reunir(contours: Pt[][]): Pt[] | null {
  if (!contours.length) return null;
  if (contours.length === 1) return contours[0];
  // Les parcelles n'ont pas toujours les mêmes points sur leur limite commune : on les accroche, à 5 cm près.
  const points = contours.flat();
  const accroches = contours.map((c) => c.flatMap((a, i) => {
    const b = c[(i + 1) % c.length], d = (p: Pt) => Math.hypot(p[0] - a[0], p[1] - a[1]);
    return [a, ...points.filter((p) => pointSegment(p, a, b).d <= 5 && d(p) > 5 && Math.hypot(p[0] - b[0], p[1] - b[1]) > 5).sort((p, q) => d(p) - d(q))];
  }));
  const r = union(featureCollection(accroches.map((c) => polygon([[...c, c[0]]]))));
  if (!r || r.geometry.type !== 'Polygon') return null;
  return simplifier((r.geometry.coordinates[0] as Pt[]).slice(0, -1), 1);
}

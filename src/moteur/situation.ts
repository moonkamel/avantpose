import type { Dossier } from './dossier';
import type { Pt } from './geometrie';
import { cartouche, CODES } from './cartouche';
import { couper, Feuille, ROUGE, ruban } from './feuille';
import { dessinerVues, legendeVues, vuesDe } from './vues';

export const ECHELLE_SITUATION = 5000;
/** Rectangle à demander à l'IGN, en Lambert-93, et taille de l'image à 200 points par pouce. */
export function cadreSituation(d: Dossier) {
  const z = new Feuille().zone, x = d.terrain.contour.map((p) => p[0]), y = d.terrain.contour.map((p) => p[1]);
  const cx = d.terrain.origine[0] + (Math.min(...x) + Math.max(...x)) / 200, cy = d.terrain.origine[1] + (Math.min(...y) + Math.max(...y)) / 200;
  const l = (z.l * ECHELLE_SITUATION) / 2000, h = (z.h * ECHELLE_SITUATION) / 2000;
  return { bbox: [cx - l, cy - h, cx + l, cy + h] as [number, number, number, number], pixels: [Math.round((z.l / 25.4) * 200), Math.round((z.h / 25.4) * 200)] as [number, number], cx, cy };
}
/** `carte` : adresse de l'image de l'IGN. Sans elle, un dossier fictif reçoit une carte inventée. */
export function planSituation(d: Dossier, carte: string | null) {
  const f = new Feuille(), z = f.zone, { bbox, pixels, cx, cy } = cadreSituation(d);
  f.echelle = ECHELLE_SITUATION; f.code = CODES.situation; f.titre = 'Plan de situation';
  const P = (p: Pt): Pt => [z.x + z.l / 2 + ((d.terrain.origine[0] + p[0] / 100 - cx) * 1000) / f.echelle, z.y + z.h / 2 - ((d.terrain.origine[1] + p[1] / 100 - cy) * 1000) / f.echelle];
  if (carte) f.image(carte, z.x, z.y, z.l, z.h);
  else if (d.fictif) carteInventee(f);
  const c: Pt = [z.x + z.l / 2, z.y + z.h / 2], q = d.terrain.contour.map(P), vues = vuesDe(d), r = Math.max(vues.length ? 11 : 7, ...q.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) + 3));
  f.trait(q, { ferme: true, couleur: ROUGE, ep: 0.5, couche: 3 }); f.cercle(c, r, { couleur: ROUGE, ep: 0.8, couche: 3 });
  const renvoi: [Pt, Pt] = [[c[0] + r * 0.71, c[1] - r * 0.71], [c[0] + r * 0.71 + 7, c[1] - r * 0.71 - 7]]; f.trait(renvoi, { couleur: ROUGE, ep: 0.5, couche: 3 }); f.cotes.push(ruban(...renvoi, 0.3));
  const nommer = dessinerVues(f, vues, P, 9);
  const p: Pt = [c[0] + r * 0.71 + 8.5, c[1] - r * 0.71 - 7], s = { taille: 4, gras: true, couleur: ROUGE };
  // Fond blanc sous le nom, au-dessus de la carte.
  const [a, , b] = f.coins(p, 'Terrain du projet', s), cadre: Pt[] = [[a[0] - 1.5, a[1] - 1], [b[0] + 1.5, a[1] - 1], [b[0] + 1.5, b[1] + 1], [a[0] - 1.5, b[1] + 1]]; cadre.forEach((x, i) => f.cotes.push(ruban(x, cadre[(i + 1) % 4], 0.2))); f.trait(cadre, { ferme: true, couleur: ROUGE, ep: 0.3, fond: '#ffffff', couche: 3 });
  f.texte(p, 'Terrain du projet', s);
  nommer([ruban([c[0] - r, c[1]], [c[0] + r, c[1]], r)]);
  cartouche(f, d, [{ s: 'Cercle rouge : terrain du projet.' }, ...legendeVues(d), { s: carte ? 'Fond de carte : Plan IGN, © IGN, Géoplateforme.' : d.fictif ? 'Carte inventée, à la place de la carte IGN.' : 'Carte IGN non disponible.' }], true);
  return { feuille: f, bbox, pixels };
}
function carteInventee(f: Feuille) {
  const z = f.zone, X = (x: number) => z.x + x * z.l, Y = (y: number) => z.y + y * z.h;
  const voie = (pts: [number, number][], ep: number) => { for (const [e, c] of [[ep + 0.5, '#8f8f8f'], [ep, '#ffffff']] as const) for (let i = 1; i < pts.length; i++) { const s = couper([X(pts[i - 1][0]), Y(pts[i - 1][1])], [X(pts[i][0]), Y(pts[i][1])], { x: z.x + 2, y: z.y + 2, l: z.l - 4, h: z.h - 4 }); if (s) f.trait(s, { ep: e, couleur: c, couche: c === '#ffffff' ? 1 : 0 }); } };
  f.trait([[X(0), Y(0)], [X(1), Y(0)], [X(1), Y(1)], [X(0), Y(1)]], { ferme: true, ep: 0, fond: '#f6f4ee', couche: 0 });
  f.trait([[X(0.03), Y(0.62)], [X(0.2), Y(0.58)], [X(0.27), Y(0.8)], [X(0.12), Y(0.95)], [X(0.03), Y(0.9)]], { ferme: true, ep: 0, fond: '#dfe9d5', couche: 0 });
  f.trait([[X(0.78), Y(0.05)], [X(0.97), Y(0.05)], [X(0.97), Y(0.3)], [X(0.82), Y(0.34)]], { ferme: true, ep: 0, fond: '#dfe9d5', couche: 0 });
  voie([[0, 0.3], [0.3, 0.42], [0.7, 0.44], [1, 0.36]], 2.2); voie([[0.3, 0], [0.32, 0.42], [0.29, 1]], 1.6); voie([[0.72, 0], [0.7, 0.44], [0.76, 1]], 1.6); voie([[0.3, 0.78], [0.74, 0.8], [1, 0.72]], 1.2); voie([[0, 0.14], [0.31, 0.16], [0.715, 0.18]], 1.2);
  for (let i = 0; i < 90; i++) { const x = 0.05 + ((i * 0.618) % 1) * 0.9, y = 0.06 + ((i * 0.377) % 1) * 0.88; if (Math.hypot((x - 0.5) * 1.7, y - 0.5) < 0.12 || [0.3, 0.72].some((k) => Math.abs(x - k) < 0.035) || [0.14, 0.17, 0.4, 0.43, 0.78, 0.76, 0.33].some((k) => Math.abs(y - k) < 0.045) || (x < 0.28 && y > 0.55)) continue; const a = X(x), b = Y(y); f.trait([[a, b], [a + 2.4, b + 0.2], [a + 2.2, b + 1.9], [a - 0.2, b + 1.7]], { ferme: true, ep: 0.1, fond: '#cfcac0', couche: 1 }); }
  f.texte([X(0.44), Y(0.415)], 'rue des Tilleuls', { taille: 3, couleur: '#555555', ancre: 'middle' });
  f.texte([X(0.88), Y(0.2)], 'Bois fictif', { taille: 3, couleur: '#5c7a45', ancre: 'middle' }); f.texte([X(0.14), Y(0.76)], 'Parc inventé', { taille: 3, couleur: '#5c7a45', ancre: 'middle' });
  f.texte([X(0.5), Y(0.95)], 'EXEMPLEVILLE', { taille: 5, couleur: '#777777', gras: true, ancre: 'middle' });
}

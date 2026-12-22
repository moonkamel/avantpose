import type { Pt } from './geometrie';
import { appliquer, homographie } from './pose';

export type Estimation = { x: number; allege: number; largeur: number; hauteur: number };
/** Place approximative d'une ouverture, d'après deux coins opposés touchés sur la photo. Une aide à la mesure, jamais une cote.
 *  `coins` du mur : haut gauche, haut droite, bas droite, bas gauche, en fraction de la photo. */
export function estimerOuverture(coins: Pt[], L: number, H: number, a: Pt, b: Pt): Estimation | null {
  const h = coins.length === 4 ? homographie(coins, [[0, H], [L, H], [L, 0], [0, 0]]) : null; if (!h) return null;
  const [p, q] = [appliquer(h, a), appliquer(h, b)], cinq = (v: number) => Math.round(v / 5) * 5, dans = (v: number, max: number) => Math.min(max, Math.max(0, cinq(v)));
  const x = dans(Math.min(p[0], q[0]), L), allege = dans(Math.min(p[1], q[1]), H), r = { x, allege, largeur: dans(Math.max(p[0], q[0]), L) - x, hauteur: dans(Math.max(p[1], q[1]), H) - allege };
  return r.largeur >= 20 && r.hauteur >= 20 ? r : null;
}

import type { Feuille } from '@/moteur/feuille';
import type { Pt } from '@/moteur/geometrie';

/** Deux quadrilatères convexes se touchent-ils ? (axes séparateurs, écrit à part du moteur) */
function touche(a: Pt[], b: Pt[]) {
  for (const p of [a, b]) for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i], [u, v] = p[(i + 1) % p.length], n: Pt = [y - v, u - x];
    const pr = (q: Pt[]) => q.map((k) => k[0] * n[0] + k[1] * n[1]);
    if (Math.max(...pr(a)) <= Math.min(...pr(b)) + 1e-6 || Math.max(...pr(b)) <= Math.min(...pr(a)) + 1e-6) return false;
  }
  return true;
}
export function verifierTextes(f: Feuille) {
  const pb: string[] = [];
  f.textes.forEach((a, i) => {
    for (const [x, y] of a.coins) if (x < 5 || y < 5 || x > f.largeur - 5 || y > f.hauteur - 5) { pb.push(`hors page : ${a.texte}`); break; }
    for (const b of f.textes.slice(i + 1)) if (touche(a.coins, b.coins)) pb.push(`« ${a.texte} » sur « ${b.texte} »`);
    for (const c of f.cotes) if (touche(a.coins, c)) pb.push(`« ${a.texte} » sur un trait de cote`);
  });
  return pb;
}

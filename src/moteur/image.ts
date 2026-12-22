import { cartouche, CODES } from './cartouche';
import type { Dossier } from './dossier';
import { Feuille } from './feuille';
import type { Pt } from './geometrie';
import { estGroupe } from './ouvrage';
import { focalePx } from './photo';
import { chercherPose, moins, scal, unite, type P3, type Pose } from './pose';
import { nuance, volume, type Solide } from './volume';

export { couleurDe, volume } from './volume';
/** Écart entre les points touchés et la géométrie, rapporté à la taille du repère. */
export const DOUTE = 0.04, REFUS = 0.12;
export const MENTIONS = { dessin: 'Simulation, ouvrage dessiné sur la photo' };

/** Les quatre points à toucher, dans l'ordre : haut gauche, haut droite, bas droite, bas gauche. Au sol : devant à gauche, devant à droite, derrière à droite, derrière à gauche. */
export function pointsDeReference(d: Dossier): P3[] | null {
  const m = d.image, o = d.ouvrage, L = o.largeur, P = o.profondeur; if (!m) return null;
  if (m.reference === 'sol') {
    const a: P3 = [0, P, 0], b: P3 = [L, P, 0], c: P3 = [L, 0, 0], e: P3 = [0, 0, 0];
    return o.pose === 'isole' ? { avant: [a, b, c, e], droite: [b, c, e, a], arriere: [c, e, a, b], gauche: [e, a, b, c] }[m.cote] : null;
  }
  if (o.pose !== 'accole') return null;
  const mur = (x: number, z: number, l: number, h: number): P3[] => [[x, 0, z + h], [x + l, 0, z + h], [x + l, 0, z], [x, 0, z]];
  if (m.reference === 'mur') { const l = d.longueursMurs[d.implantation.mur], h = d.facade.hauteurEgout; return l && h ? mur(0, 0, l, h) : null; }
  const v = d.facade.ouvertures[m.reference]; return v ? mur(v.x, v.allege, v.largeur, v.hauteur) : null;
}
// Le calcul travaille dans un repère direct : y s'éloigne du jardin.
const direct = ([x, d, z]: P3): P3 => [x, -d, z];
export function poseDe(d: Dossier): { pose: Pose; ecart: number } | null {
  const p = d.photos.emplacement, m = d.image, ref = pointsDeReference(d); if (!p || !m || !ref || m.points.length !== 4) return null;
  const r = chercherPose(ref.map(direct), m.points.map(([x, y]) => [x * p.l, y * p.h]), focalePx(p), p.l, p.h); if (!r) return null;
  const ou = direct(r.pose.ou);
  // Un appareil sous terre ou derrière le mur : les points ont été touchés dans le désordre.
  if (ou[2] < 10 || (m.reference !== 'sol' && ou[1] < 30)) return null;
  return { ecart: r.ecart, pose: { ...r.pose, ou, voir: (q) => r.pose.voir(direct(q)), camera: (q) => r.pose.camera(direct(q)) } };
}

export type Trace = { nom: string; p: Pt[]; fond?: string; trait?: string; opacite?: number };
/** Garde la partie d'un polygone qui tombe dans la photo, puis la projette. */
function cadrer(p: P3[], { camera, f }: Pose, l: number, h: number): Pt[] {
  let q = p.map(camera);
  for (const dans of [(c: P3) => c[2] - 5, (c: P3) => c[0] * f + (c[2] * l) / 2, (c: P3) => (c[2] * l) / 2 - c[0] * f, (c: P3) => c[1] * f + (c[2] * h) / 2, (c: P3) => (c[2] * h) / 2 - c[1] * f]) {
    q = q.flatMap((a, i) => { const b = q[(i + 1) % q.length], u = dans(a), v = dans(b), r: P3[] = u >= 0 ? [a] : []; if (u >= 0 !== v >= 0) { const t = u / (u - v); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } return r; });
  }
  return q.map((c) => [l / 2 + (f * c[0]) / c[2], h / 2 + (f * c[1]) / c[2]]);
}
/** Du plus loin au plus proche. Entre deux solides convexes, un plan qui les sépare dit lequel cache l'autre. */
function ranger(s: Solide[], ou: P3): Solide[] {
  const sommets = s.map((x) => x.faces.flatMap((f) => f.p));
  const devant = (a: number, b: number): boolean | null => { for (const f of s[a].faces) { const k = (p: P3) => scal(moins(p, f.p[0]), f.n); if (sommets[b].every((p) => k(p) >= -0.1)) return k(ou) < 0; } return null; };
  const cache = (a: number, b: number) => { const x = devant(a, b); if (x !== null) return x; const y = devant(b, a); return y === null ? false : !y; };
  const reste = s.map((_, i) => i), r: Solide[] = [];
  while (reste.length) { const i = reste.findIndex((a) => reste.every((b) => a === b || !cache(a, b))); r.push(s[reste.splice(Math.max(0, i), 1)[0]]); }
  return r;
}
const SOLEIL = unite([-0.45, 0.55, 0.7]);
/** L'ouvrage tracé dans la photo, en points de la photo. Rien en dehors de ces formes n'est modifié. */
export function dessinerImage(d: Dossier): Trace[] | null {
  const x = poseDe(d), p = d.photos.emplacement; if (!x || !p) return null;
  const r: Trace[] = [], solides = volume(d), ajouter = (nom: string, q: P3[], s: Omit<Trace, 'nom' | 'p'>) => { const t = cadrer(q, x.pose, p.l, p.h); if (t.length > 1) r.push({ nom, p: t, ...s }); };
  if (!estGroupe(d.ouvrage)) {
    // Une ombre douce au sol, sous l'ouvrage : sans elle, il semble flotter.
    const t = solides.flatMap((s) => s.faces.flatMap((f) => f.p)), a = Math.min(...t.map((q) => q[0])), b = Math.max(...t.map((q) => q[0])), P = d.ouvrage.profondeur;
    for (const e of [12, 0]) ajouter('ombre', [[a - e, 0, 0], [b + e, 0, 0], [b + e, P + e, 0], [a - e, P + e, 0]], { fond: '#000000', opacite: 0.13 });
  }
  for (const s of ranger(solides, x.pose.ou)) for (const f of s.faces) {
    if (scal(moins(x.pose.ou, f.p[0]), f.n) <= 0) continue;
    const k = 0.78 + 0.3 * scal(f.n, SOLEIL), fond = nuance(f.couleur, k); ajouter(s.nom, f.p, { fond, trait: nuance(f.couleur, k * 0.82), opacite: f.opacite });
    for (const c of f.decor) ajouter(s.nom, c.p, { fond: c.fond && nuance(c.fond, k), trait: c.trait && nuance(c.trait, k) });
  }
  return r;
}
export const imagePrete = (d: Dossier) => { const x = d.image?.validee ? poseDe(d) : null; return !!x && x.ecart <= REFUS; };
/** DPC6. Pas de page sans validation, ni avec des points qui ne collent pas à la géométrie. */
export function pageImage(d: Dossier): Feuille | null {
  const p = d.photos.emplacement; if (!p || !imagePrete(d)) return null;
  const f = new Feuille(), z = f.zone, bas = z.y + z.h - 11, r = p.l / p.h, l = Math.min((z.h - 23) * r, (z.l - 8) * 0.7), h = l / r, l2 = Math.min(l, z.l - 14 - l), h2 = l2 / r, libre = z.l - 8 - l - l2 - 6, X = z.x + 4 + libre / 2 + l2 + 6, X2 = z.x + 4 + libre / 2, Y = bas - h;
  f.code = CODES.image; f.titre = 'Image du projet';
  f.image(p.image, X2, bas - h2, l2, h2); f.image(p.image, X, Y, l, h);
  for (const t of dessinerImage(d)!) f.trait(t.p.map(([a, b]) => [X + (a / p.l) * l, Y + (b / p.h) * h]), { ferme: true, fond: t.fond, couleur: t.trait, ep: t.trait ? 0.1 : 0, opacite: t.opacite, couche: 1 });
  f.texte([X2, bas - h2 - 2.5], 'Avant', { taille: 4, gras: true }); f.texte([X, Y - 2.5], 'Après', { taille: 4, gras: true });
  f.texte([X, bas + 6], MENTIONS.dessin, { taille: 4, gras: true });
  cartouche(f, d, [{ s: 'Taille et position calculées d’après les cotes du dossier.' }, { s: 'Teintes et ombres indicatives.' }], false);
  return f;
}

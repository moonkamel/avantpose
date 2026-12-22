import type { Dossier } from './dossier';
import { estGroupe } from './ouvrage';
import { aire, ajusterMur, appliquerDistances, contient, dedans, distance, limitesProches, milieu, murs, plus, placerAccole, placerIsole, type Mesure, type Mur, type Pt } from './geometrie';

export type DistanceLimite = Mesure & { limite: number; confirmee: boolean };
export type Implante = {
  maison: Pt[] | null; mur: Mur | null; autres: Pt[][]; voisins: Pt[][]; emprise: Pt[]; contour: Pt[];
  distances: DistanceLimite[]; versMaison: (Mesure & { confirmee: boolean }) | null;
  problemes: string[]; avertissements: string[]; empriseCm2: number;
};
export const NB_LIMITES = (d: Dossier) => (estGroupe(d.ouvrage) ? 1 : 2);
export const centre = (p: Pt[]): Pt => [p.reduce((s, x) => s + x[0], 0) / p.length, p.reduce((s, x) => s + x[1], 0) / p.length];

/** Place l'ouvrage et rassemble tout ce qui empêche encore de produire le dossier final. */
export function implanter(d: Dossier): Implante {
  const { terrain, ouvrage, implantation: pose } = d, problemes: string[] = [], avertissements: string[] = [];
  let maison = d.maison === null ? null : terrain.batiments[d.maison] ?? null;
  if (maison) for (const [i, l] of Object.entries(d.longueursMurs)) if (murs(maison)[+i]) maison = ajusterMur(maison, +i, l);
  const mur = maison && ouvrage.pose === 'accole' ? murs(maison)[pose.mur] ?? null : null;
  if (ouvrage.pose === 'accole' && !mur) problemes.push('Choisissez la maison et le mur concerné.');
  const emprise = mur ? placerAccole(mur, pose.decalage, ouvrage.largeur, ouvrage.profondeur).map((p) => plus(p, mur.normale, ouvrage.ecart)) : placerIsole(pose.centre, pose.angle, ouvrage.largeur, ouvrage.profondeur);
  if (mur && (pose.decalage < 0 || pose.decalage + ouvrage.largeur > mur.longueur)) problemes.push('L’ouvrage dépasse du mur.');

  const proches = limitesProches(emprise, terrain.contour, maison, NB_LIMITES(d));
  const mesures = Object.fromEntries(proches.filter((x) => d.mesures[x.limite] !== undefined).map((x) => [x.limite, d.mesures[x.limite]]));
  const r = appliquerDistances(emprise, terrain.contour, mesures);
  if (!r.ajuste) problemes.push('Les distances mesurées ne sont pas compatibles avec la forme du terrain. Vérifiez-les.');
  if (r.ajuste && r.deplacementMax > 100) avertissements.push(`Vos mesures s’écartent de la carte de ${(r.deplacementMax / 100).toFixed(2).replace('.', ',')} m. Vérifiez-les avant de continuer.`);
  const apres = new Map(limitesProches(emprise, r.contour, maison, 99).map((x) => [x.limite, x]));
  const distances = proches.map((x) => { const y = apres.get(x.limite) ?? x, m = r.ajuste ? mesures[x.limite] : undefined; return { ...y, d: m ?? Math.round(y.d), confirmee: m !== undefined }; });
  for (const x of distances) if (!x.confirmee) problemes.push(`Distance à la limite ${distances.indexOf(x) + 1} : à mesurer sur place.`);
  if (proches.length < NB_LIMITES(d)) problemes.push('Pas assez de limites de terrain mesurables. Vérifiez la parcelle.');
  if (!contient(r.contour, emprise)) problemes.push('L’ouvrage dépasse du terrain.');

  let versMaison: Implante['versMaison'] = null;
  if (ouvrage.pose === 'isole' && maison) {
    const m = distance(emprise, maison), ok = d.mesureMaison !== null;
    if (m.d === 0) problemes.push('L’ouvrage touche la maison : choisissez « contre la maison ».');
    // La maison ne bouge pas : une mesure éloignée du dessin se corrige en déplaçant l'ouvrage.
    if (ok && Math.abs(m.d - d.mesureMaison!) > 10) problemes.push('La distance à la maison ne correspond pas au plan. Déplacez l’ouvrage.');
    if (!ok) problemes.push('Distance à la maison : à mesurer sur place.');
    versMaison = { ...m, d: ok ? d.mesureMaison! : Math.round(m.d), confirmee: ok };
  }
  if (mur && d.longueursMurs[mur.index] === undefined) problemes.push('Longueur du mur : à confirmer.');
  const autres = terrain.batiments.filter((_, i) => i !== d.maison);
  if (autres.some((b) => distance(b, emprise).d === 0)) problemes.push('L’ouvrage touche un autre bâtiment.');
  const surface = terrain.parcelles.reduce((s, p) => s + p.contenance, 0), mesuree = aire(terrain.contour) / 1e4;
  if (Math.abs(mesuree - surface) > surface * 0.05) avertissements.push('La surface dessinée s’écarte de plus de 5 % de celle du cadastre.');
  return { maison, mur, autres, voisins: terrain.voisins, emprise, contour: r.contour, distances, versMaison, problemes, avertissements, empriseCm2: ouvrage.largeur * ouvrage.profondeur };
}
/** Le côté du terrain qui ne touche aucune parcelle voisine, le plus proche de l'adresse : c'est la rue. */
export function coteRue(d: Dossier, contour: Pt[]): Mur | null {
  const c = murs(contour).filter((m) => m.longueur > 300).filter((m) => { const x = milieu(m.a, m.b), y: Pt = [x[0] + m.normale[0] * 150, x[1] + m.normale[1] * 150]; return !d.terrain.voisins.some((v) => dedans(v, y)); });
  const p = d.terrain.point, e = (m: Mur) => { const x = milieu(m.a, m.b); return Math.hypot(x[0] - p[0], x[1] - p[1]); };
  return c.sort((a, b) => e(a) - e(b))[0] ?? null;
}

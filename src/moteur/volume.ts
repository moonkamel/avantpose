import type { Dossier, Face } from './dossier';
import { estGroupe } from './ouvrage';
import type { P3 } from './pose';

/** Repère de l'ouvrage, en cm : x vers la droite vu du jardin, d vers le jardin, z en haut. */
export type Decor = { p: P3[]; fond?: string; trait?: string };
export type FaceVolume = { p: P3[]; n: P3; couleur: string; opacite?: number; decor: Decor[] };
/** Toujours convexe : une face vue de l'extérieur n'est jamais cachée par son propre solide. */
export type Solide = { nom: string; faces: FaceVolume[] };

const NOMS: [RegExp, string][] = [[/anthracite|7016/, '#383e42'], [/9005|noir/, '#1f2021'], [/9010|9016|blanc/, '#f1f0ea'], [/sable|ton pierre|beige|ivoire|cr[eè]me|1015/, '#ddd0b4'], [/ch[eê]ne|miel|naturel|pin\b|bois clair/, '#b88a56'], [/marron|brun|noyer|8014|weng/, '#5a4030'], [/bronze/, '#5d5446'], [/vert/, '#4c6147'], [/bleu/, '#4a6a80'], [/rouge|brique|tuile/, '#9c4f38'], [/gris clair|7035|argent|alu/, '#c3c7c8'], [/gris/, '#80868a']];
/** Une couleur d'écran pour un nom de teinte connu, sinon rien : on ne devine pas. */
export const couleurDe = (teinte: string) => NOMS.find(([r]) => r.test(teinte.toLowerCase()))?.[1] ?? null;
const COUVERTURES: Record<string, string> = { toile: '#e6dfcf', polycarbonate: '#dce5e8', tuiles: '#a35c40', 'bac acier': '#6a6f73', shingle: '#47484b', 'feutre bitumé': '#3a3b3d' };
const HEX = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const nuance = (c: string, k: number) => `#${HEX(c).map((x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, '0')).join('')}`;

/** Un profil étiré le long de x (profil en d et z) ou de d (profil en x et z). */
function prisme(nom: string, axe: 'x' | 'd', profil: [number, number][], de: number, a: number, couleur: string, opacite?: number): Solide {
  const P = (t: number, [u, z]: [number, number]): P3 => (axe === 'x' ? [t, u, z] : [u, t, z]);
  const tours: P3[][] = [profil.map((q) => P(de, q)), profil.map((q) => P(a, q)), ...profil.map((q, i) => { const s = profil[(i + 1) % profil.length]; return [P(de, q), P(a, q), P(a, s), P(de, s)]; })];
  const tout = tours[0].concat(tours[1]), m = [0, 1, 2].map((i) => tout.reduce((s, q) => s + q[i], 0) / tout.length);
  return { nom, faces: tours.map((p) => {
    const [u, v] = [1, 2].map((i) => p[i].map((x, j) => x - p[0][j])), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...c) || 1, s = c.reduce((t, x, i) => t + x * (p[0][i] - m[i]), 0) < 0 ? -1 : 1;
    return { p, n: c.map((x) => (x * s) / L) as P3, couleur, opacite, decor: [] };
  }) };
}
const boite = (nom: string, x: number, d: number, z: number, l: number, p: number, h: number, c: string) => prisme(nom, 'x', [[d, z], [d + p, z], [d + p, z + h], [d, z + h]], x, x + l, c);

const POTEAU = 12, DALLE = 18;
export function volume(d: Dossier): Solide[] {
  const o = d.ouvrage, x0 = o.pose === 'accole' ? d.implantation.decalage : 0, L = o.largeur, P = o.profondeur, C = d.image?.couleur ?? couleurDe(o.teinte) ?? '#80868a';
  if (estGroupe(o)) {
    const s = boite('groupe', x0, o.ecart, o.pied, L, P, o.hauteurMur, C), f = s.faces.find((q) => q.n[1] > 0.9)!, y = o.ecart + P, h = o.hauteurMur, c = [x0 + L * 0.4, o.pied + h / 2], r = Math.min(L * 0.33, h * 0.4), trait = nuance(C, 0.55);
    if (/cache/.test(o.habillage)) for (let z = 6; z < h - 2; z += 6) f.decor.push({ p: [[x0 + 2, y, o.pied + z], [x0 + L - 2, y, o.pied + z]], trait });
    else { const rond = (k: number): P3[] => Array.from({ length: 28 }, (_, i) => [c[0] + r * k * Math.cos((i * Math.PI) / 14), y, c[1] + r * k * Math.sin((i * Math.PI) / 14)]); f.decor.push({ p: rond(1), fond: nuance(C, 0.45), trait }, { p: rond(0.75), trait: nuance(C, 0.8) }, { p: rond(0.45), trait: nuance(C, 0.8) }, { p: rond(0.15), fond: nuance(C, 0.8) }); }
    return [s];
  }
  if (o.type === 'abri') {
    const H = o.hauteurMur, B = o.toit === 'plat' ? H : o.hauteurJardin, toit = couleurDe(o.couverture) ?? COUVERTURES[o.couverture] ?? C;
    const s = o.toit === 'pignon' ? prisme('abri', 'd', [[x0, 0], [x0 + L, 0], [x0 + L, B], [x0 + L / 2, H], [x0, B]], 0, P, C)
      : prisme('abri', 'x', o.toit === 'deux_pans' ? [[0, 0], [P, 0], [P, B], [P / 2, H], [0, B]] : [[0, 0], [P, 0], [P, o.toit === 'plat' ? H : B], [0, H]], x0, x0 + L, C);
    const murs: [Face, (n: P3) => boolean, (u: number, z: number) => P3][] = [['avant', (n) => n[1] > 0.99, (u, z) => [x0 + u, P, z]], ['arriere', (n) => n[1] < -0.99, (u, z) => [x0 + L - u, 0, z]], ['gauche', (n) => n[0] < -0.99, (u, z) => [x0, u, z]], ['droite', (n) => n[0] > 0.99, (u, z) => [x0 + L, P - u, z]]];
    for (const f of s.faces) if (f.n[2] > 0.05) f.couleur = toit;
    for (const [nom, est, Q] of murs) {
      const f = s.faces.find((q) => est(q.n))!, w = nom === 'avant' || nom === 'arriere' ? L : P;
      if (o.structure === 'Bois') for (let z = 14; z < B; z += 14) f.decor.push({ p: [Q(0, z), Q(w, z)], trait: nuance(C, 0.8) });
      for (const v of o.ouvertures) if (v.face === nom) {
        const r = (e: number): P3[] => [Q(v.x + e, v.allege + e), Q(v.x + v.largeur - e, v.allege + e), Q(v.x + v.largeur - e, v.allege + v.hauteur - e), Q(v.x + e, v.allege + v.hauteur - e)];
        f.decor.push({ p: r(0), fond: nuance(C, 0.72), trait: nuance(C, 0.45) }); if (v.nature === 'fenetre') f.decor.push({ p: r(5), fond: '#aebdc6', trait: nuance(C, 0.45) });
      }
    }
    return [s];
  }
  const M = o.hauteurMur, J = o.hauteurJardin, dessous = (y: number) => M + ((J - M) * y) / P - DALLE, r: Solide[] = [], n = o.poteaux;
  const rang = (nom: string, y: number) => { const h = Math.min(dessous(y), dessous(y + POTEAU)); for (let i = 0; i < n; i++) r.push(boite(nom, x0 + ((L - POTEAU) * i) / Math.max(1, n - 1), y, 0, POTEAU, POTEAU, h, C)); };
  if (o.pose === 'isole') rang('poteau arrière', 0);
  rang('poteau avant', P - POTEAU);
  const bande = (nom: string, a: number, b: number, x: number, y: number, c: string, opacite?: number) => prisme(nom, 'x', [[a, dessous(a)], [b, dessous(b)], [b, dessous(b) + DALLE], [a, dessous(a) + DALLE]], x, y, c, opacite);
  // Un cadre de poutres, puis ce qui couvre : ainsi le polycarbonate laisse voir le jour, et « aucune » reste ouvert.
  const E = 10; r.push(bande('poutre arrière', 0, E, x0, x0 + L, C), bande('poutre avant', P - E, P, x0, x0 + L, C), bande('poutre gauche', E, P - E, x0, x0 + E, C), bande('poutre droite', E, P - E, x0 + L - E, x0 + L, C));
  if (o.couverture === 'sans couverture') { const k = Math.max(1, Math.round(L / 60)); for (let i = 1; i < k; i++) { const x = x0 + (L * i) / k; r.push(bande('chevron', E, P - E, x - 3, x + 3, C)); } return r; }
  const c = couleurDe(o.couverture) ?? COUVERTURES[o.couverture] ?? C, creux = 3;
  const toit = prisme('couverture', 'x', [[E, dessous(E) + creux], [P - E, dessous(P - E) + creux], [P - E, dessous(P - E) + DALLE - creux], [E, dessous(E) + DALLE - creux]], x0 + E, x0 + L - E, c, o.couverture === 'polycarbonate' ? 0.6 : undefined);
  const pas = o.couverture === 'lames orientables' ? 18 : o.couverture === 'tuiles' ? 30 : 0;
  if (pas) for (const f of toit.faces) if (Math.abs(f.n[2]) > 0.5) { const z = f.n[2] > 0 ? DALLE - creux : creux; for (let y = E + pas; y < P - E; y += pas) f.decor.push({ p: [[x0 + E, y, dessous(y) + z], [x0 + L - E, y, dessous(y) + z]], trait: nuance(c, 0.6) }); }
  r.push(toit); return r;
}

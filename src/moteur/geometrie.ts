/** Points en centimètres, repère local : x vers l'est, y vers le nord (Lambert-93 décalé). Contours sans point répété. */
export type Pt = [number, number];
export type Mur = { index: number; a: Pt; b: Pt; longueur: number; orientation: string; dir: Pt; normale: Pt };
export type Limite = { index: number; points: Pt[] };
/** `regard` : mesurée entre deux côtés parallèles, au milieu de leur partie commune. */
export type Mesure = { d: number; a: Pt; b: Pt; regard?: boolean };

const moins = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const plus = (a: Pt, v: Pt, k = 1): Pt => [a[0] + v[0] * k, a[1] + v[1] * k];
const scal = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const vect = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
export const norme = (v: Pt) => Math.hypot(v[0], v[1]);
const unite = (v: Pt): Pt => { const n = norme(v) || 1; return [v[0] / n, v[1] / n]; };
export const milieu = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

const aireSignee = (p: Pt[]) => p.reduce((s, a, i) => s + vect(a, p[(i + 1) % p.length]), 0) / 2;
export const aire = (p: Pt[]) => Math.abs(aireSignee(p));
/** Sens inverse des aiguilles d'une montre : l'extérieur est à droite de chaque côté. */
export const orienter = (p: Pt[]): Pt[] => (aireSignee(p) < 0 ? [...p].reverse() : p);
const cotes = (p: Pt[]): [Pt, Pt][] => p.map((a, i) => [a, p[(i + 1) % p.length]]);

/** Retire les points qui n'écartent le contour que de `tolerance` cm. */
export function simplifier(p: Pt[], tolerance: number): Pt[] {
  const r = [...p];
  for (let encore = true; encore && r.length > 4;) {
    encore = false;
    let pire = -1, min = tolerance;
    r.forEach((pt, i) => {
      const e = pointSegment(pt, r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]).d;
      if (e < min) { min = e; pire = i; }
    });
    if (pire >= 0) { r.splice(pire, 1); encore = true; }
  }
  return r;
}

const VENTS = ['est', 'nord-est', 'nord', 'nord-ouest', 'ouest', 'sud-ouest', 'sud', 'sud-est'];
export const vent = (v: Pt) => VENTS[(Math.round(Math.atan2(v[1], v[0]) / (Math.PI / 4)) + 8) % 8];
export function murs(contour: Pt[]): Mur[] {
  return cotes(orienter(contour)).map(([a, b], index) => {
    const dir = unite(moins(b, a)), normale: Pt = [dir[1], -dir[0]];
    return { index, a, b, dir, normale, longueur: Math.round(norme(moins(b, a))), orientation: vent(normale) };
  });
}

export function placerAccole(mur: Mur, decalage: number, largeur: number, profondeur: number): Pt[] {
  const p = plus(mur.a, mur.dir, decalage), q = plus(p, mur.dir, largeur);
  return [p, q, plus(q, mur.normale, profondeur), plus(p, mur.normale, profondeur)];
}
/** Angle en degrés, sens inverse des aiguilles d'une montre. 0 : largeur d'ouest en est, avancée vers le sud. */
export function placerIsole(centre: Pt, angle: number, largeur: number, profondeur: number): Pt[] {
  const t = (angle * Math.PI) / 180, u: Pt = [Math.cos(t), Math.sin(t)], v: Pt = [Math.sin(t), -Math.cos(t)];
  const p = plus(plus(centre, u, -largeur / 2), v, -profondeur / 2), q = plus(p, u, largeur);
  return [p, q, plus(q, v, profondeur), plus(p, v, profondeur)];
}

export function pointSegment(p: Pt, a: Pt, b: Pt): Mesure {
  const v = moins(b, a), t = Math.max(0, Math.min(1, scal(moins(p, a), v) / (scal(v, v) || 1))), q = plus(a, v, t);
  return { d: norme(moins(p, q)), a: p, b: q };
}
function croise(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = moins(b, a), s = moins(d, c), k = vect(r, s);
  if (Math.abs(k) < 1e-9) return null;
  const t = vect(moins(c, a), s) / k, u = vect(moins(c, a), r) / k;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? plus(a, r, t) : null;
}
function entreSegments(a: Pt, b: Pt, c: Pt, d: Pt): Mesure {
  const x = croise(a, b, c, d);
  if (x) return { d: 0, a: x, b: x };
  const inv = (m: Mesure): Mesure => ({ d: m.d, a: m.b, b: m.a });
  const m = [pointSegment(a, c, d), pointSegment(b, c, d), inv(pointSegment(c, a, b)), inv(pointSegment(d, a, b))].sort((x, y) => x.d - y.d);
  // Côtés parallèles : la cote se place au milieu de la partie en regard.
  if (m[1].d - m[0].d < 0.5 && norme(moins(m[0].a, m[1].a)) > 1) {
    const p = milieu(m[0].a, m[1].a), q = pointSegment(p, c, d);
    if (Math.abs(q.d - m[0].d) < 0.5) return { d: m[0].d, a: p, b: q.b, regard: true };
  }
  return m[0];
}
const plusPres = (l: Mesure[]) => l.reduce((m, x) => (x.d < m.d - 0.5 || (x.d < m.d + 0.5 && x.regard && !m.regard) ? x : m));
export function distance(p: Pt[], q: Pt[]): Mesure {
  if (dedans(q, p[0]) || dedans(p, q[0])) return { d: 0, a: p[0], b: p[0] };
  return plusPres(cotes(p).flatMap(([a, b]) => cotes(q).map(([c, d]) => entreSegments(a, b, c, d))));
}
export function dedans(p: Pt[], x: Pt): boolean {
  let r = false;
  for (const [a, b] of cotes(p)) if (a[1] > x[1] !== b[1] > x[1] && x[0] < ((b[0] - a[0]) * (x[1] - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  return r;
}
const auBord = (p: Pt[], x: Pt, tol = 1) => cotes(p).some(([a, b]) => pointSegment(x, a, b).d <= tol);
/** `q` tient dans `p`, à 1 cm près. */
export function contient(p: Pt[], q: Pt[]): boolean {
  if (!q.every((x) => dedans(p, x) || auBord(p, x))) return false;
  return cotes(q).every(([a, b]) => cotes(p).every(([c, d]) => { const x = croise(a, b, c, d); return !x || auBord(p, a) || auBord(p, b) || auBord(q, c) || auBord(q, d); }));
}

const VIRAGE = (15 * Math.PI) / 180;
/** Côtés du terrain, en réunissant les morceaux presque alignés du cadastre. Le numéro reste stable d'un ajustement à l'autre. */
export function limites(terrain: Pt[]): Limite[] {
  const p = orienter(terrain), n = p.length;
  const cap = (i: number) => { const v = moins(p[(i + 1) % n], p[i % n]); return Math.atan2(v[1], v[0]); };
  const ecart = (x: number, y: number) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y)));
  let debut = 0;
  while (debut < n && ecart(cap(debut), cap(debut + n - 1)) <= VIRAGE) debut++;
  if (debut === n) debut = 0;
  const r: Limite[] = [];
  let depart = 0;
  for (let k = 0; k < n; k++) {
    const i = debut + k, c = cap(i);
    if (!r.length || ecart(c, depart) > VIRAGE) { r.push({ index: r.length, points: [p[i % n]] }); depart = c; }
    r[r.length - 1].points.push(p[(i + 1) % n]);
  }
  return r;
}
const versLimite = (emprise: Pt[], l: Limite) =>
  plusPres(cotes(emprise).flatMap(([a, b]) => l.points.slice(1).map((d, i) => entreSegments(a, b, l.points[i], d))));

/** Les limites les plus proches de l'ouvrage. Celles que la maison cache ne se mesurent pas : on les écarte. */
export function limitesProches(emprise: Pt[], terrain: Pt[], maison: Pt[] | null, combien = 2): (Mesure & { limite: number })[] {
  const cachee = (m: Mesure) => !!maison && Array.from({ length: 19 }, (_, i) => plus(m.a, moins(m.b, m.a), (i + 1) / 20)).some((x) => dedans(maison, x) && !auBord(maison, x));
  return limites(terrain).map((l) => ({ ...versLimite(emprise, l), limite: l.index })).filter((m) => !cachee(m)).sort((a, b) => a.d - b.d).slice(0, combien);
}

function intersection(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = moins(b, a), s = moins(d, c), k = vect(r, s);
  return Math.abs(k) < norme(r) * norme(s) * 0.05 ? null : plus(a, r, vect(moins(c, a), s) / k);
}
/** Déplace les limites pour que les distances mesurées sur place soient celles du plan. */
export function appliquerDistances(emprise: Pt[], terrain: Pt[], mesures: Record<number, number>): { contour: Pt[]; ajuste: boolean; deplacementMax: number } {
  let l = limites(terrain), deplacementMax = 0;
  const depart = l;
  for (let tour = 0; tour < 6; tour++) {
    const deplacees = l.map((x) => {
      const voulu = mesures[x.index];
      if (voulu === undefined) return x;
      const v = unite(moins(x.points[x.points.length - 1], x.points[0])), k = voulu - versLimite(emprise, x).d;
      return { ...x, points: x.points.map((p) => plus(p, [v[1], -v[0]], k)) };
    });
    l = deplacees.map((x, i) => {
      const s = deplacees[(i + 1) % deplacees.length], n = x.points.length;
      const coin = intersection(x.points[n - 2], x.points[n - 1], s.points[0], s.points[1]) ?? milieu(x.points[n - 1], s.points[0]);
      return { ...x, points: [...x.points.slice(0, -1), coin] };
    });
    l = l.map((x, i) => { const avant = l[(i + l.length - 1) % l.length].points; return { ...x, points: [avant[avant.length - 1], ...x.points.slice(1)] }; });
  }
  l.forEach((x, i) => { if (mesures[x.index] !== undefined) deplacementMax = Math.max(deplacementMax, Math.abs(versLimite(emprise, x).d - versLimite(emprise, depart[i]).d)); });
  const contour = l.flatMap((x) => x.points.slice(0, -1));
  const ajuste = aireSignee(contour) > 0 && l.every((x) => mesures[x.index] === undefined || Math.abs(versLimite(emprise, x).d - mesures[x.index]) < 0.5);
  return { contour: ajuste ? contour : terrain, ajuste, deplacementMax };
}

/** Donne à un mur sa vraie longueur. Le début du mur ne bouge pas, ce qui est au-delà suit. */
export function ajusterMur(maison: Pt[], index: number, longueur: number): Pt[] {
  const p = orienter(maison), a = p[index], b = p[(index + 1) % p.length], u = unite(moins(b, a)), L = norme(moins(b, a));
  return p.map((x) => plus(x, u, (longueur - L) * Math.max(0, Math.min(1, scal(moins(x, a), u) / L))));
}

export function enveloppe(p: Pt[]): Pt[] {
  const t = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const moitie = (l: Pt[]) => { const r: Pt[] = []; for (const x of l) { while (r.length > 1 && vect(moins(r[r.length - 1], r[r.length - 2]), moins(x, r[r.length - 2])) <= 0) r.pop(); r.push(x); } return r.slice(0, -1); };
  return [...moitie(t), ...moitie(t.reverse())];
}

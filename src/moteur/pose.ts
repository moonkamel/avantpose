/** Retrouve d'où la photo a été prise, à partir de quatre points dont on connaît la vraie place. */
export type P3 = [number, number, number];
/** `voir` : du terrain à la photo. `camera` : dans le repère de l'appareil (droite, bas, profondeur). `ou` : place de l'appareil. */
export type Pose = { voir: (p: P3) => [number, number]; camera: (p: P3) => P3; ou: P3; f: number };
export const moins = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scal = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vect = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const fois = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
export const unite = (a: P3): P3 => fois(a, 1 / (Math.hypot(...a) || 1));
type M3 = [P3, P3, P3];
const applique = (m: M3, p: P3): P3 => [scal(m[0], p), scal(m[1], p), scal(m[2], p)];
const transpose = (m: M3): M3 => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]) as M3;
const produit = (a: M3, b: M3): M3 => { const t = transpose(b); return a.map((l) => applique(t, l)) as M3; };
/** Rotation d'axe et d'angle donnés par la direction et la longueur de `w`. */
function rotation(w: P3): M3 {
  const t = Math.hypot(...w), [x, y, z] = unite(w), c = Math.cos(t), s = Math.sin(t), k = 1 - c;
  return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]];
}
/** Résout un petit système par élimination. */
function resoudre(a: number[][], b: number[]): number[] | null {
  const n = b.length, m = a.map((l, i) => [...l, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let j = i; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j;
    if (Math.abs(m[p][i]) < 1e-11) return null; [m[i], m[p]] = [m[p], m[i]];
    for (let j = 0; j < n; j++) if (j !== i) { const k = m[j][i] / m[i][i]; for (let c = i; c <= n; c++) m[j][c] -= k * m[i][c]; }
  }
  return m.map((l, i) => l[n] / l[i]);
}
type P2 = [number, number];
/** La transformation qui envoie quatre points d'un plan sur quatre points de la photo. */
export function homographie(de: P2[], vers: P2[]): number[] | null {
  // Ramenées à la même taille, les deux séries se résolvent sans perte de précision.
  const taille = (p: P2[]) => Math.max(1e-9, ...p.flatMap((q) => q.map(Math.abs))), s = taille(de), t = taille(vers), a: number[][] = [], b: number[] = [];
  de.forEach(([X, Y], i) => { const x = X / s, y = Y / s, u = vers[i][0] / t, v = vers[i][1] / t; a.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(u, v); });
  const h = resoudre(a, b); return h && [(h[0] * t) / s, (h[1] * t) / s, h[2] * t, (h[3] * t) / s, (h[4] * t) / s, h[5] * t, h[6] / s, h[7] / s, 1];
}
export const appliquer = (h: number[], [x, y]: P2): P2 => { const w = h[6] * x + h[7] * y + h[8]; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };

type Essai = { r: M3; c: P3 };
/** Un téléphone tenu devant soi : environ 1,60 m du sol, à peu près droit. Cela aide sans imposer. */
const TENUE = { hauteur: 160, tolerance: 35, roulis: 0.035 };
/** `points` : mêmes quatre points sur le terrain (x à droite, y vers le mur, z en haut, en cm) et dans la photo. */
export function chercherPose(points: P3[], photo: P2[], f: number, l: number, h: number): { pose: Pose; ecart: number } | null {
  const px = 0.0012 * Math.max(l, h), voir = (e: Essai, p: P3): P2 => { const q = applique(e.r, moins(p, e.c)); return q[2] > 1 ? [l / 2 + (f * q[0]) / q[2], h / 2 + (f * q[1]) / q[2]] : [1e6, 1e6]; };
  const visee = (e: Essai) => points.flatMap((p, i) => { const q = voir(e, p); return [q[0] - photo[i][0], q[1] - photo[i][1]]; });
  const erreurs = (e: Essai) => [...visee(e).map((x) => x / px), (e.c[2] - TENUE.hauteur) / TENUE.tolerance, e.r[0][2] / TENUE.roulis], total = (v: number[]) => v.reduce((s, x) => s + x * x, 0);
  const bouge = (e: Essai, p: number[]): Essai => ({ r: produit(rotation([p[0], p[1], p[2]]), e.r), c: [e.c[0] + p[3] * 100, e.c[1] + p[4] * 100, e.c[2] + p[5] * 100] });
  const affiner = (e: Essai) => {
    let v = erreurs(e), k = 1e-3;
    for (let tour = 0; tour < 60; tour++) {
      const J = Array.from({ length: 6 }, (_, i) => { const p = [0, 0, 0, 0, 0, 0]; p[i] = 1e-5; return erreurs(bouge(e, p)).map((x, j) => (x - v[j]) / 1e-5); });
      const A = J.map((a, i) => J.map((b, j) => a.reduce((s, x, n) => s + x * b[n], 0) * (i === j ? 1 + k : 1))), pas = resoudre(A, J.map((a) => -a.reduce((s, x, n) => s + x * v[n], 0)));
      if (!pas) break;
      const n = bouge(e, pas), w = erreurs(n);
      if (total(w) < total(v)) { const fini = total(v) - total(w) < 1e-10; e = n; v = w; k = Math.max(1e-9, k / 5); if (fini) break; } else if ((k *= 6) > 1e8) break;
    }
    return { e, cout: total(v) };
  };
  const o = points[0], e1 = unite(moins(points[1], o)), b = moins(points[3], o), e2 = unite(moins(b, fois(e1, scal(b, e1)))), base: M3 = [e1, e2, vect(e1, e2)];
  const H = homographie(points.map((p) => [scal(moins(p, o), e1), scal(moins(p, o), e2)]), photo.map(([x, y]) => [(x - l / 2) / f, (y - h / 2) / f])); if (!H) return null;
  const col = (i: number): P3 => [H[i], H[i + 3], H[i + 6]], n1 = Math.hypot(...col(0)), n2 = Math.hypot(...col(1)), k = 2 / (n1 + n2); if (!Number.isFinite(k)) return null;
  const r1 = unite(col(0)), r3 = unite(vect(r1, col(1))), r = produit(transpose([r1, vect(r3, r1), r3]), base), t = fois(col(2), k), depuis = (r: M3): Essai => ({ r, c: moins(o, applique(transpose(r), t)) });
  // Un petit rectangle vu presque de face a deux lectures possibles : on essaie les deux.
  const s = unite(t), jumelle = fois(moins(fois(s, 2 * scal(r3, s)), r3), 1), axe = vect(r3, jumelle), angle = Math.atan2(Math.hypot(...axe), scal(r3, jumelle));
  const [x] = [depuis(r), depuis(produit(rotation(fois(unite(axe), angle)), r))].map(affiner).sort((a, b) => a.cout - b.cout), e = x.e;
  const xs = photo.map((p) => p[0]), ys = photo.map((p) => p[1]), taille = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), v = visee(e);
  return { ecart: Math.sqrt(total(v) / 4) / (taille || 1), pose: { f, ou: e.c, camera: (p) => applique(e.r, moins(p, e.c)), voir: (p) => voir(e, p) } };
}

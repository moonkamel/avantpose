/** Un appareil photo simulé, écrit à part du moteur. Repère : x le long du mur, d vers le jardin, z en haut, en cm. */
export type P3 = [number, number, number];
export type Appareil = { ou: P3; vise: P3; focale: number; l: number; h: number; roulis?: number };
const moins = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], scal = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unite = (a: P3): P3 => { const n = Math.sqrt(scal(a, a)); return [a[0] / n, a[1] / n, a[2] / n]; };
export function viser(c: Appareil) {
  const f = (c.focale * Math.hypot(c.l, c.h)) / 43.2666, w = unite(moins(c.vise, c.ou));
  // Vu du jardin, x va vers la droite et d vient vers soi.
  const droite = unite([-w[1], w[0], 0]), haut = unite([-w[0] * w[2], -w[1] * w[2], 1 - w[2] * w[2]]), t = ((c.roulis ?? 0) * Math.PI) / 180;
  return (p: P3): [number, number] => { const q = moins(p, c.ou), z = scal(q, w), x = (scal(q, droite) / z) * f, y = (-scal(q, haut) / z) * f; return [c.l / 2 + x * Math.cos(t) - y * Math.sin(t), c.h / 2 + x * Math.sin(t) + y * Math.cos(t)]; };
}
/** Hasard reproductible. */
export function hasard(graine = 1) { let s = graine; const u = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return { u, entre: (a: number, b: number) => a + (b - a) * u(), normal: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) }; }

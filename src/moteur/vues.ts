import { CODES } from './cartouche';
import type { Dossier } from './dossier';
import { BLANC, couper, etiquette, NOIR, ruban, type Feuille } from './feuille';
import type { Pt } from './geometrie';
import { angleVue } from './photo';

/** `direction` : en degrés depuis le nord du plan, dans le sens des aiguilles d'une montre. `angle` : largeur de champ. */
export type Vue = { code: string; position: Pt; direction: number; angle: number };
export const vuesDe = (d: Dossier): Vue[] => ([['maison', CODES.proche], ['rue', CODES.loin]] as const).flatMap(([role, code]) => {
  const p = d.photos[role]; return p?.position && p.direction !== null ? [{ code, position: p.position, direction: p.direction, angle: angleVue(p) }] : [];
});
export const versLeCap = (cap: number): Pt => [Math.sin((cap * Math.PI) / 180), -Math.cos((cap * Math.PI) / 180)];
/** Dessine les symboles, et rend de quoi écrire leurs noms une fois les cotes posées. */
export function dessinerVues(f: Feuille, vues: Vue[], P: (p: Pt) => Pt, longueur: number): (souples?: Pt[][]) => void {
  const z = f.zone, m = 4, dans = { x: z.x + m, y: z.y + m, l: z.l - 2 * m, h: z.h - 2 * m }, c: Pt = [z.x + z.l / 2, z.y + z.h / 2];
  const noms = vues.map((v) => {
    const p = P(v.position), loin = p[0] < dans.x || p[0] > dans.x + dans.l || p[1] < dans.y || p[1] > dans.y + dans.h, q = loin ? couper(p, c, dans)![0] : p;
    for (const s of [-1, 1]) {
      const u = versLeCap(v.direction + (s * v.angle) / 2), t = couper(q, [q[0] + u[0] * longueur, q[1] + u[1] * longueur], z); if (!t) continue;
      f.trait(t, { ep: 1, couleur: BLANC, couche: 2 }); f.trait(t, { ep: 0.35, couche: 3 }); f.cotes.push(ruban(...t, 0.2));
    }
    f.cercle(q, 1.3, { ep: 0.4, couleur: BLANC, fond: NOIR, couche: 3 }); f.cotes.push([[q[0] - 1.3, q[1] - 1.3], [q[0] + 1.3, q[1] - 1.3], [q[0] + 1.3, q[1] + 1.3], [q[0] - 1.3, q[1] + 1.3]]);
    return { q, s: loin ? `${v.code}, prise plus loin` : v.code };
  });
  return (souples = []) => { for (const { q, s } of noms) etiquette(f, q, [s], NOIR, souples, 4); };
}
export const legendeVues = (d: Dossier) => (vuesDe(d).length ? [{ s: `${vuesDe(d).map((v) => v.code).join(' et ')} : point de vue et angle de la photo.` }] : []);

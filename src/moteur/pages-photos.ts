import { cartouche, CODES } from './cartouche';
import type { Dossier } from './dossier';
import { Feuille } from './feuille';
import { vent } from './geometrie';
import { versLeCap, vuesDe } from './vues';

const PAGES = { maison: [CODES.proche, 'Photo de près'], rue: [CODES.loin, 'Photo de loin'] } as const;
/** Une photo par page, sans la déformer. */
export function pagePhoto(d: Dossier, role: keyof typeof PAGES): Feuille | null {
  const p = d.photos[role]; if (!p) return null;
  const f = new Feuille(), z = f.zone, k = Math.min((z.l - 8) / p.l, (z.h - 8) / p.h), [code, titre] = PAGES[role], l = p.l * k, h = p.h * k;
  f.code = code; f.titre = titre; f.image(p.image, z.x + (z.l - l) / 2, z.y + (z.h - h) / 2, l, h);
  const v = vuesDe(d).find((x) => x.code === code), u = v && versLeCap(v.direction);
  cartouche(f, d, u ? [{ s: `Photo prise vers le ${vent([u[0], -u[1]])}.`.replace('le est', 'l’est').replace('le ouest', 'l’ouest') }, { s: `Point de vue et angle : voir ${CODES.situation} et ${CODES.masse}.` }] : [{ s: 'Point de vue non reporté sur les plans.' }], false);
  return f;
}

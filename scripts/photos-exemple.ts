import { chromium } from '@playwright/test';
import type { Dossier, Photo } from '@/moteur/dossier';
import type { Pt } from '@/moteur/geometrie';
import { couleurDe, pointsDeReference } from '@/moteur/image';
import { implanter } from '@/moteur/implantation';
import { sansMetadonnees } from '@/moteur/photo';
import { viser, type Appareil, type P3 } from '../tests/appareil';
import { decor } from './scene';

const T = { focale: 26, l: 2000, h: 1500 };
/** Où se tient l'appareil, en cm depuis le coin sud-ouest de la maison : x vers l'est, d vers le sud. */
const PRISES: Record<string, { projet: Appareil; maison: Appareil }> = {
  pergola: { projet: { ou: [300, 1300, 160], vise: [470, 0, 180], ...T }, maison: { ou: [650, 1350, 160], vise: [500, 0, 190], ...T } },
  abri: { projet: { ou: [380, 1420, 160], vise: [900, 950, 110], ...T }, maison: { ou: [150, 1400, 160], vise: [650, 0, 170], ...T } },
  carport: { projet: { ou: [420, 1500, 160], vise: [980, 450, 130], ...T }, maison: { ou: [150, 1400, 160], vise: [650, 0, 170], ...T } },
  clim: { projet: { ou: [450, 1000, 160], vise: [560, 0, 185], ...T }, maison: { ou: [450, 1350, 160], vise: [500, 0, 190], ...T } },
};
const RUE: Appareil = { ou: [560, -2000, 160], vise: [500, 0, 200], ...T };
/** Trois décors dessinés, jamais de vraies photos, avec l'image du projet déjà réglée. */
export async function photosExemple(nom: string, d: Dossier): Promise<void> {
  const b = await chromium.launch(), { projet, maison } = PRISES[nom], W = ([x, z]: P3): Pt => [500 + x, 1500 - z], vues: [Appareil, 'jardin' | 'rue'][] = [[projet, 'jardin'], [maison, 'jardin'], [RUE, 'rue']];
  const [emplacement, pres, loin] = await Promise.all(vues.map(async ([a, vu]): Promise<Photo> => {
    const p = await b.newPage({ viewport: { width: a.l, height: a.h } }); await p.setContent(`<body style="margin:0">${decor(d, a, vu)}`);
    const o = sansMetadonnees(new Uint8Array(await p.screenshot({ type: 'jpeg', quality: 85 })));
    return { image: `data:image/jpeg;base64,${Buffer.from(o).toString('base64')}`, l: a.l, h: a.h, focale: a.focale, position: W(a.ou), direction: Math.round(((Math.atan2(a.vise[0] - a.ou[0], a.ou[1] - a.vise[1]) * 180) / Math.PI + 360) % 360) };
  }));
  await b.close(); d.photos = { emplacement, maison: pres, rue: loin };
  d.image = { reference: d.ouvrage.pose === 'isole' ? 'sol' : 'mur', cote: 'avant', points: [], couleur: couleurDe(d.ouvrage.teinte)!, validee: true };
  // Les repères de l'ouvrage, replacés dans le décor.
  const e = implanter(d).emprise, v = viser(projet), ref = d.image.reference === 'sol' ? [e[3], e[2], e[1], e[0]].map(([x, y]): P3 => [x - 500, 1500 - y, 0]).sort((p, q) => q[1] - p[1] || 0) : pointsDeReference(d)!;
  if (d.image.reference === 'sol') { const [f, g] = [ref.slice(0, 2).sort((p, q) => p[0] - q[0]), ref.slice(2).sort((p, q) => q[0] - p[0])]; ref.splice(0, 4, ...f, ...g); }
  d.image.points = ref.map((p): Pt => { const [x, y] = v(p); return [x / projet.l, y / projet.h]; });
}

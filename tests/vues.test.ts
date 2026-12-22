import { describe, expect, it } from 'vitest';
import { CODES } from '@/moteur/cartouche';
import type { Dossier } from '@/moteur/dossier';
import { pagePhoto } from '@/moteur/pages-photos';
import { assembler } from '@/moteur/pdf';
import { planMasse } from '@/moteur/plan-masse';
import { planSituation } from '@/moteur/situation';
import { vuesDe } from '@/moteur/vues';
import { abriFictif } from '@/exemple/abri';
import { climFictive } from '@/exemple/clim';
import { ruban, seTouchent, type Feuille } from '@/moteur/feuille';
import type { Pt } from '@/moteur/geometrie';
import fs from 'node:fs';
import { dossierFictif, photosFictives, rect, tourner } from './fixtures';
import { lireTraits } from './pdf-lecture';
import { verifierTextes } from './verifier';

const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
const avec = (m: (d: Dossier) => void = () => {}, base = dossierFictif) => base((d) => { d.photos = photosFictives(); m(d); });
const lus = (f: Feuille) => f.textes.map((t) => t.texte);

describe('points de vue', () => {
  it('la maison donne DPC7, la rue DPC8 ; sans position, pas de symbole', () => {
    expect(vuesDe(avec()).map((v) => v.code)).toEqual(['DPC7', 'DPC8']);
    expect(vuesDe(avec((d) => { d.photos.maison!.position = null; d.photos.rue!.direction = null; }))).toEqual([]);
  });
  it.each([[0, 0, -1], [90, 1, 0], [180, 0, 1], [225, -0.7071, 0.7071]])('cap %i° : le cône s’ouvre du bon côté, avec le bon angle', async (cap, x, y) => {
    const d = avec((d) => { d.photos.rue = null; Object.assign(d.photos.maison!, { position: [1000, 700], direction: cap, l: 4000, h: 3000, focale: 26 }); });
    const [f] = planMasse(d), z = f.zone, k = 10 / f.echelle, p: Pt = [z.x + z.l / 2, z.y + z.h / 2 + 800 * k]; // terrain centré : (1000, 1500) au milieu
    const cone = (await lireTraits(await assembler([f], { polices, brouillon: false }))).filter((t) => t.couleur === '0,0,0' && t.points.length === 2 && Math.abs(t.epaisseur - 0.35) < 0.01 && Math.hypot(t.points[0][0] - p[0], t.points[0][1] - p[1]) < 0.05).map((t) => t.points);
    expect(cone).toHaveLength(2);
    const u = cone.map(([a, b]) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; }), m = [u[0][0] + u[1][0], u[0][1] + u[1][1]], n = Math.hypot(...m);
    expect(m[0] / n).toBeCloseTo(x, 1); expect(m[1] / n).toBeCloseTo(y, 1);
    expect((Math.acos(u[0][0] * u[1][0] + u[0][1] * u[1][1]) * 180) / Math.PI).toBeCloseTo(67.3, 0);
  });
  it('une photo prise hors de la feuille est signalée au bord', () => {
    const f = planMasse(avec((d) => { d.photos.rue!.position = [1000, 12000]; }))[0];
    expect(lus(f)).toContain('DPC8, prise plus loin'); expect(lus(f)).toContain('DPC7'); expect(verifierTextes(f)).toEqual([]);
  });
  it('les deux vues figurent sur le plan de situation et sur le plan de masse, avec leur légende', () => {
    for (const f of [planSituation(avec(), null).feuille, planMasse(avec())[0]]) { expect(lus(f)).toContain('DPC7'); expect(lus(f)).toContain('DPC8'); expect(lus(f).join(' ')).toContain('point de vue'); }
  });
});
describe('plan de situation', () => {
  it('les noms des vues ne touchent ni l’étiquette du terrain ni son trait', () => {
    const f = planSituation(avec(), null).feuille, t = f.textes.find((x) => x.texte === 'Terrain du projet')!.coins, x0 = t[0][0] - 1.5, x1 = t[1][0] + 1.5, y0 = t[0][1] - 1, y1 = t[2][1] + 1;
    const cadre: [Pt, Pt][] = [[[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]], [[x0, y0], [x0, y1]], [[x1, y0], [x1, y1]]];
    for (const v of f.textes.filter((x) => /^DPC[78]$/.test(x.texte))) for (const s of cadre) expect(seTouchent(v.coins, ruban(...s))).toBe(false);
    expect(f.cotes.length).toBeGreaterThanOrEqual(cadre.length + 6 + 1);
  });
});
describe('arbres', () => {
  it('gardé en noir, supprimé en rouge, expliqués dans le cartouche', async () => {
    const f = planMasse(dossierFictif((d) => { d.arbres = [{ position: [300, 300], garde: true }, { position: [1700, 300], garde: false }]; }))[0], t = lus(f).join(' ');
    expect(t).toContain('arbre gardé'); expect(t).toContain('arbre supprimé'); expect(verifierTextes(f)).toEqual([]);
    const ronds = (await lireTraits(await assembler([f], { polices, brouillon: false }))).filter((x) => x.points.length > 40).map((x) => x.couleur);
    expect(ronds).toContain('0,0,0'); expect(ronds).toContain('211,16,29');
  });
  it('sans arbre, rien n’est affirmé', () => { expect(lus(planMasse(dossierFictif())[0]).join(' ')).not.toContain('arbre'); });
});
describe('aucun chevauchement', () => {
  const cas: [string, Dossier][] = [];
  for (const [n, base] of [['pergola', dossierFictif], ['abri', abriFictif], ['clim', climFictive]] as const) for (const [m, p, r] of [['loin', [1000, 200], [1000, 3600]], ['collées', [1000, 600], [1010, 620]], ['sur l’ouvrage', [800, 1350], [700, 1350]], ['dans la maison', [1000, 1900], [900, 1800]], ['au coin', [20, 20], [1980, 2980]]] as [string, Pt, Pt][])
    cas.push([`${n}, vues ${m}`, avec((d) => { d.photos.maison!.position = p; d.photos.rue!.position = r; d.arbres = [{ position: [300, 700], garde: true }, { position: [1600, 1000], garde: false }]; }, base)]);
  cas.push(['terrain minuscule', avec((d) => { d.terrain.contour = rect(300, 900, 1400, 1500); d.mesures = { 3: 300, 1: 700 }; d.photos.maison!.position = [1000, 950]; d.photos.rue!.position = [1000, 2350]; })]);
  cas.push(['grand terrain penché', avec((d) => { d.terrain.contour = tourner(rect(-3000, -3000, 9000, 8000), 12); d.mesures = {}; d.photos.maison!.position = [900, 300]; })]);
  it.each(cas)('%s', (_, d) => { for (const f of [...planMasse(d), planSituation(d, null).feuille]) expect(verifierTextes(f)).toEqual([]); });
});
describe('pages des photos', () => {
  it('DPC7 et DPC8 portent leur code, leur direction, et la photo garde ses proportions', () => {
    const f = pagePhoto(avec(), 'maison')!; expect(f.code).toBe(CODES.proche); expect(lus(f).join(' ')).toContain('vers le nord'); expect(f.images).toHaveLength(1);
    const [, l, h] = f.svg().match(/<image [^>]*width="([\d.]+)" height="([\d.]+)"/)!; expect(+l / +h).toBeCloseTo(4 / 3, 2); expect(verifierTextes(f)).toEqual([]);
    expect(pagePhoto(avec(), 'rue')!.code).toBe('DPC8'); expect(pagePhoto(dossierFictif(), 'rue')).toBeNull();
  });
  it('aucune position ne reste dans le PDF', async () => {
    const pdf = await assembler([pagePhoto(avec(), 'maison')!], { polices, brouillon: false }), s = new TextDecoder('latin1').decode(pdf);
    expect(s).toContain('DCTDecode'); expect(s).not.toContain('Exif'); expect(s).not.toContain('48.41');
  });
});

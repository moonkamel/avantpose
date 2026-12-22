import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import type { Dossier } from '@/moteur/dossier';
import { dessinerImage, pageImage, poseDe, pointsDeReference, volume } from '@/moteur/image';
import { homographie, appliquer } from '@/moteur/pose';
import { assembler } from '@/moteur/pdf';
import { abriFictif } from '@/exemple/abri';
import { climFictive } from '@/exemple/clim';
import { hasard, viser, type Appareil, type P3 } from './appareil';
import { dossierFictif, photosFictives } from './fixtures';
import { verifierTextes } from './verifier';

const L = 4032, H = 3024;
const face: Appareil = { ou: [450, 1000, 160], vise: [350, 0, 150], focale: 26, l: L, h: H };
/** Le dossier, une photo prise par l'appareil simulé, et les quatre points touchés sans erreur. */
function cas(base: typeof dossierFictif, a: Appareil, reference: number | 'mur' | 'sol' = 0, modif: (d: Dossier) => void = () => {}, bruit = () => 0) {
  return base((d) => {
    modif(d); d.photos = photosFictives(); Object.assign(d.photos.emplacement!, { l: a.l, h: a.h, focale: a.focale });
    d.image = { reference, cote: 'avant', points: [], couleur: '#383e42', validee: true };
    const v = viser(a); d.image.points = pointsDeReference(d)!.map((p) => { const [x, y] = v(p as P3); return [(x + bruit()) / a.l, (y + bruit()) / a.h]; });
  });
}
const boite = (p: [number, number][]) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y), Math.min(...x), Math.min(...y)]; };
/** L'ouvrage tel qu'il devrait sortir : son volume, vu par l'appareil simulé. */
const vrai = (d: Dossier, a: Appareil) => boite(volume(d).flatMap((s) => s.faces.flatMap((f) => f.p.map((p) => viser(a)(p as P3)))));
const obtenu = (d: Dossier) => { const m = poseDe(d)!; return boite(volume(d).flatMap((s) => s.faces.flatMap((f) => f.p.map((q) => m.pose.voir(q))))); };
const ecart = (d: Dossier, a: Appareil) => { const v = vrai(d, a), o = obtenu(d); return Math.max(Math.abs(o[0] / v[0] - 1), Math.abs(o[1] / v[1] - 1)) * 100; };

describe('homographie', () => {
  it('quatre points suffisent à redresser un mur', () => {
    const h = homographie([[0, 0], [1000, 0], [1000, 300], [0, 300]], [[100, 900], [1900, 800], [1850, 300], [150, 200]])!;
    expect(appliquer(h, [0, 0])[0]).toBeCloseTo(100, 4); expect(appliquer(h, [1000, 300])[1]).toBeCloseTo(300, 4);
    expect(homographie([[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [2, 0], [3, 0]])).toBeNull();
  });
});
describe('taille de l’ouvrage, points exacts', () => {
  it.each<[string, () => Dossier, Appareil]>([
    ['pergola, de face', () => cas(dossierFictif, face), face],
    ['pergola, de biais, téléphone debout', () => cas(dossierFictif, { ...face, ou: [-250, 800, 150], l: H, h: L }), { ...face, ou: [-250, 800, 150], l: H, h: L }],
    ['pergola, photo un peu penchée', () => cas(dossierFictif, { ...face, roulis: 3 }), { ...face, roulis: 3 }],
    ['clim, avec la fenêtre', () => cas(climFictive, face, 1), face],
    ['abri, quatre repères au sol', () => cas(abriFictif, { ...face, ou: [420, 900, 160], vise: [150, 100, 60] }, 'sol'), { ...face, ou: [420, 900, 160], vise: [150, 100, 60] }],
    ['pergola, coins du mur', () => cas(dossierFictif, { ...face, ou: [500, 1500, 160], vise: [500, 0, 150] }, 'mur'), { ...face, ou: [500, 1500, 160], vise: [500, 0, 150] }],
  ])('%s : moins de 1 % d’écart', (_, d, a) => { const x = d(); expect(poseDe(x)).not.toBeNull(); expect(ecart(x, a)).toBeLessThan(1); expect(poseDe(x)!.ecart).toBeLessThan(0.01); });
  it.each(['avant', 'arriere', 'gauche', 'droite'] as const)('abri photographié côté %s', (cote) => {
    const ou: Record<string, P3> = { avant: [200, 900, 160], arriere: [100, -700, 160], gauche: [-700, 100, 160], droite: [1000, 150, 160] }, a: Appareil = { ...face, ou: ou[cote], vise: [150, 125, 60] };
    const d = abriFictif((d) => { d.photos = photosFictives(); Object.assign(d.photos.emplacement!, { l: L, h: H }); d.image = { reference: 'sol', cote, points: [], couleur: '#fff', validee: true }; d.image.points = pointsDeReference(d)!.map((p) => { const [x, y] = viser(a)(p as P3); return [x / L, y / H]; }); });
    // Dans l'ordre demandé : devant à gauche, devant à droite, derrière à droite, derrière à gauche.
    const p = d.image!.points; expect(p[0][0]).toBeLessThan(p[1][0]); expect(p[3][0]).toBeLessThan(p[2][0]); expect(p[0][1]).toBeGreaterThan(p[3][1]);
    expect(ecart(d, a)).toBeLessThan(1);
  });
});
describe('taille de l’ouvrage, points au doigt', () => {
  // Mesuré : une petite fenêtre au doigt imprécis dépasse 30 %. Le mur entier est donc proposé d'abord.
  it.each<[string, typeof dossierFictif, number | 'sol' | 'mur', number, number]>([['pergola, mur entier, doigt imprécis', dossierFictif, 'mur', 12, 5], ['pergola, baie', dossierFictif, 0, 3, 3], ['pergola, fenêtre', dossierFictif, 1, 3, 9], ['clim, fenêtre', climFictive, 1, 3, 6], ['abri, repères au sol', abriFictif, 'sol', 3, 3], ['pergola, baie, doigt imprécis', dossierFictif, 0, 12, 10]])('%s : neuf fois sur dix sous la limite', (_, base, ref, px, limite) => {
    const r = hasard(7), e: number[] = [];
    while (e.length < 150) {
      const abri = ref === 'sol', a: Appareil = { ...face, ou: [r.entre(-300, 900), r.entre(850, 1300), r.entre(145, 175)], vise: abri ? [150, 100, 60] : [450, 0, 150], roulis: r.entre(-1.5, 1.5) };
      const d = cas(base, a, ref, () => {}, () => r.normal() * px); if (ref !== 'mur' && d.image!.points.some(([x, y]) => x < 0 || y < 0 || x > 1 || y > 1)) continue;
      e.push(poseDe(d) ? ecart(d, a) : 99);
    }
    expect(e.sort((a, b) => a - b)[134]).toBeLessThan(limite);
  });
});
describe('points faux', () => {
  it('des points dans le désordre ou incohérents sont refusés ou signalés', () => {
    const d = cas(dossierFictif, face); const [a, b, c, e] = d.image!.points;
    d.image!.points = [b, a, e, c]; expect(poseDe(d)?.ecart ?? 1).toBeGreaterThan(0.12);
    d.image!.points = [a, b, [c[0], c[1] + 0.12], e]; expect(poseDe(d)?.ecart ?? 1).toBeGreaterThan(0.04);
    d.image!.points = [a, b, c]; expect(poseDe(d)).toBeNull();
  });
});
describe('le dessin', () => {
  it('reste dans la photo, même quand l’ouvrage en sort', () => {
    const d = cas(dossierFictif, { ...face, ou: [560, 480, 160], vise: [560, 0, 130] }), r = dessinerImage(d)!;
    expect(r.length).toBeGreaterThan(5);
    for (const q of r) for (const [x, y] of q.p) { expect(x).toBeGreaterThanOrEqual(-0.01); expect(x).toBeLessThanOrEqual(L + 0.01); expect(y).toBeGreaterThanOrEqual(-0.01); expect(y).toBeLessThanOrEqual(H + 0.01); }
  });
  it('ce qui est devant cache ce qui est derrière : le poteau de devant passe après le toit et le poteau du fond', () => {
    const d = cas(abriFictif, { ...face, ou: [420, 900, 160], vise: [150, 100, 60] }, 'sol', (d) => { Object.assign(d.ouvrage, { type: 'pergola', poteaux: 2, couverture: 'toile', hauteurMur: 250, hauteurJardin: 240, ouvertures: [] }); });
    const ordre = dessinerImage(d)!.map((x) => x.nom), i = (n: string) => ordre.lastIndexOf(n), j = (n: string) => ordre.indexOf(n);
    expect(i('poteau arrière')).toBeLessThan(j('poteau avant')); expect(j('ombre')).toBe(0);
  });
  it('le volume a les dimensions saisies', () => {
    for (const d of [dossierFictif(), abriFictif(), climFictive()]) {
      const p = volume(d).flatMap((s) => s.faces.flatMap((f) => f.p)), t = [0, 1, 2].map((i) => [Math.min(...p.map((q) => q[i])), Math.max(...p.map((q) => q[i]))]), o = d.ouvrage;
      expect(t[0][1] - t[0][0]).toBeCloseTo(o.largeur); expect(t[1][1] - t[1][0]).toBeCloseTo(o.profondeur); expect(t[2]).toEqual([o.pied, o.pied + o.hauteurMur]);
      expect(t[0][0]).toBe(o.pose === 'accole' ? d.implantation.decalage : 0);
    }
  });
});
describe('page DPC6', () => {
  const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
  it('mention exacte, avant et après, aucun texte superposé', async () => {
    const f = pageImage(cas(dossierFictif, face))!, t = f.textes.map((x) => x.texte);
    expect(f.code).toBe('DPC6'); expect(t).toContain('Simulation, ouvrage dessiné sur la photo'); expect(t.join(' ')).not.toContain('IA'); expect(t).toContain('Avant'); expect(t).toContain('Après'); expect(verifierTextes(f)).toEqual([]);
    expect(f.svg()).not.toContain('<pattern'); expect((await assembler([f], { polices, brouillon: false })).length).toBeGreaterThan(1000);
    expect(verifierTextes(pageImage(cas(dossierFictif, { ...face, l: H, h: L }))!)).toEqual([]);
  });
  it('sans validation, sans photo ou avec des points faux : pas de page', () => {
    const d = cas(dossierFictif, face); d.image!.validee = false; expect(pageImage(d)).toBeNull();
    const e = cas(dossierFictif, face); e.photos.emplacement = null; expect(pageImage(e)).toBeNull();
    const g = cas(dossierFictif, face), p = g.image!.points; g.image!.points = [p[1], p[0], p[3], p[2]]; expect(pageImage(g)).toBeNull(); expect(pageImage(dossierFictif())).toBeNull();
  });
});

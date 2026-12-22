import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { planMasse } from '@/moteur/plan-masse';
import { assembler } from '@/moteur/pdf';
import type { Pt } from '@/moteur/geometrie';
import { dossierFictif, rect, tourner } from './fixtures';
import { verifierTextes } from './verifier';
import { lireTraits, type Trace } from './pdf-lecture';

const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
const ROUGE = '211,16,29';
const boite = (t: Trace) => { const x = t.points.map((p) => p[0]), y = t.points.map((p) => p[1]); return { x: Math.min(...x), y: Math.min(...y), l: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; };
const proche = (a: number, b: number) => Math.abs(a - b) <= 0.2;

describe('test de référence : les traits relus dans le PDF', () => {
  it('terrain 20 × 30 m et pergola 4 × 3 m, à 0,2 mm près', async () => {
    const [f] = planMasse(dossierFictif());
    expect(f.echelle).toBe(250);
    const traits = await lireTraits(await assembler([f], { polices, brouillon: false }));
    // 1/250 : 1 m = 4 mm (au 1/200, 30 m et les marges ne tiennent pas en A4)
    const terrain = traits.filter((t) => t.couleur === '0,0,0').map(boite).find((b) => proche(b.l, 80) && proche(b.h, 120))!;
    const maison = traits.filter((t) => t.couleur === '0,0,0').map(boite).find((b) => proche(b.l, 40) && proche(b.h, 32))!;
    const pergola = traits.filter((t) => t.couleur === ROUGE).map(boite).find((b) => proche(b.l, 16) && proche(b.h, 12))!;
    expect(terrain).toBeDefined(); expect(maison).toBeDefined(); expect(pergola).toBeDefined();
    expect(proche(pergola.x - terrain.x, 24)).toBe(true); // 6,00 m de la limite ouest
    expect(proche(terrain.x + terrain.l - pergola.x - pergola.l, 40)).toBe(true); // 10,00 m à l'est
    expect(proche(terrain.y + terrain.h - pergola.y - pergola.h, 48)).toBe(true); // 12,00 m au sud
    expect(proche(pergola.y, maison.y + maison.h)).toBe(true); // contre le mur sud
  });
  it('une mesure faite sur place déplace la limite dessinée', async () => {
    const [f] = planMasse(dossierFictif((d) => { d.mesures[3] = 560; }));
    const traits = await lireTraits(await assembler([f], { polices, brouillon: false }));
    const terrain = traits.filter((t) => t.couleur === '0,0,0').map(boite).find((b) => proche(b.l, 78.4) && proche(b.h, 120))!;
    const pergola = traits.filter((t) => t.couleur === ROUGE).map(boite).find((b) => proche(b.l, 16) && proche(b.h, 12))!;
    expect(proche(pergola.x - terrain.x, 22.4)).toBe(true);
    expect(f.textes.some((t) => t.texte === '5,60 m')).toBe(true);
  });
});

describe('cotes', () => {
  const lus = (d: Parameters<typeof planMasse>[0]) => planMasse(d).flatMap((f) => f.textes.map((t) => t.texte));
  it('largeur, avancée, hauteur et deux distances figurent sur le plan', () => {
    const t = lus(dossierFictif());
    for (const x of ['4,00 m', '3,00 m', '6,00 m', '10,00 m']) expect(t).toContain(x);
    expect(t.join('|')).toContain('2,80 m');
    expect(t.join('|')).not.toContain('≈');
  });
  it('la valeur est écrite au milieu de sa ligne quand il y a la place', () => {
    const [f] = planMasse(dossierFictif()), milieu = (t: string) => { const c = f.textes.find((x) => x.texte === t)!.coins; return (c[0][0] + c[1][0]) / 2; };
    // Terrain centré sur la page : limite ouest à 108,5 mm, pergola de 132,5 à 148,5 mm
    expect(milieu('4,00 m')).toBeCloseTo(140.5, 0); expect(milieu('6,00 m')).toBeCloseTo(120.5, 0);
  });
  it('une distance non mesurée porte « ≈ »', () => {
    const t = lus(dossierFictif((d) => { d.mesures = { 3: 600 }; }));
    expect(t).toContain('6,00 m'); expect(t).toContain('≈ 10,00 m');
  });
  it('ouvrage isolé : la distance à la maison figure aussi', () => {
    const t = lus(dossierFictif((d) => { d.ouvrage.pose = 'isole'; d.mesures = {}; d.mesureMaison = 650; }));
    expect(t).toContain('6,50 m');
  });
});

describe('échelle et format', () => {
  const sur = (l: number, h: number) => planMasse(dossierFictif((d) => { d.terrain.contour = rect(0, 0, l, h); d.mesures = {}; })).map((f) => [f.echelle, f.largeur]);
  it('A4, puis A3, puis 1/1000 avec un détail au 1/200', () => {
    expect(sur(2000, 3000)[0]).toEqual([250, 297]);
    expect(sur(4500, 6000)).toEqual([[500, 297], [200, 297]]);
    expect(sur(9000, 11000)[0]).toEqual([500, 420]);
    expect(sur(9000, 15000)).toEqual([[1000, 420], [200, 297]]);
  });
});

describe('aucun texte ne se chevauche', () => {
  it('le contrôle sait repérer un chevauchement', () => {
    const [f] = planMasse(dossierFictif()); const t = f.textes[3];
    f.textes.push({ texte: 'intrus', coins: t.coins.map(([x, y]): Pt => [x + 0.5, y]) });
    expect(verifierTextes(f).join()).toContain('intrus');
  });
  const tailles = [[120, 100], [251, 200], [400, 300], [500, 400], [800, 250]];
  const terrains: [string, number, number, number][] = [['petit', 1300, 1700, 0], ['moyen', 2000, 3000, 0], ['tourné', 2000, 3000, 33], ['tourné à l’envers', 2200, 2800, -71], ['grand', 4500, 6000, 12]];
  for (const [nom, L, H, angle] of terrains) for (const [l, p] of tailles) for (const pose of ['accole', 'isole'] as const) for (const confirme of [true, false]) {
    it(`${nom}, ${l} × ${p}, ${pose}, ${confirme ? 'mesuré' : 'à mesurer'}`, () => {
      const d = dossierFictif((d) => {
        d.terrain.contour = tourner(rect(0, 0, L, H), angle);
        d.terrain.voisins = [rect(-2000, 0, 2000, H), rect(L, 0, 2000, H), rect(0, -2500, L, 2500)].map((x) => tourner(x, angle));
        d.terrain.batiments = [tourner(rect(150, H - 1000, 1000, 800), angle)];
        d.terrain.point = tourner([[L / 2, H]], angle)[0];
        Object.assign(d.ouvrage, { largeur: l, profondeur: p, pose });
        d.implantation = { mur: 0, decalage: 50, centre: tourner([[L / 2, 330]], angle)[0], angle };
        d.mesures = {}; d.longueursMurs = {};
        d.poseur = 'Menuiseries et Fermetures du Val Fictif';
      });
      if (confirme) for (const x of planMasse(d)[0].distances ?? []) d.mesures[x.limite] = Math.round(x.d);
      for (const f of planMasse(d)) expect(verifierTextes(f)).toEqual([]);
    });
  }
});

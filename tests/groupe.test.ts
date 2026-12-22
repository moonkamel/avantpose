import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { planFacades } from '@/moteur/facades';
import { planMasse } from '@/moteur/plan-masse';
import { assembler } from '@/moteur/pdf';
import { aCompleter, valeursCerfa } from '@/moteur/cerfa';
import { climFictive } from '@/exemple/clim';
import { lireTraits, type Trace } from './pdf-lecture';
import { verifierTextes } from './verifier';

const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
const boite = (t: Trace) => { const x = t.points.map((p) => p[0]), y = t.points.map((p) => p[1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]; };
const rouges = async (f: Parameters<typeof assembler>[0][0]) => (await lireTraits(await assembler([f], { polices, brouillon: false }))).filter((t) => t.couleur === '211,16,29').map(boite);
const a = (l: number, h: number) => (b: number[]) => Math.abs(b[0] - l) < 0.2 && Math.abs(b[1] - h) < 0.2;
const lus = (fs: { textes: { texte: string }[] }[]) => fs.flatMap((f) => f.textes.map((t) => t.texte)).join(' | ');

describe('clim et pompe à chaleur', () => {
  it('plan de masse : l’ensemble avec une distance, puis un détail au 1/50 à 0,2 mm près', async () => {
    const f = planMasse(climFictive());
    expect(f.map((x) => x.echelle)).toEqual([250, 50]);
    expect(f[0].distances).toHaveLength(1);
    expect((await rouges(f[1])).some(a(16, 7))).toBe(true); // 0,80 × 0,35 m
    expect(lus(f)).toContain('0,80 m'); expect(lus(f)).toContain('0,35 m'); expect(lus(f)).not.toContain('Emprise au sol');
  });
  it('façade : avant, après, puis détail coté avec la hauteur de pose', async () => {
    const f = planFacades(climFictive()), t = lus(f);
    expect(f).toHaveLength(2);
    for (const x of ['Avant', 'Après', '0,60 m', '2,30 m', 'cache en aluminium']) expect(t).toContain(x);
    const k = 1000 / f[1].echelle;
    expect((await rouges(f[1])).some(a(0.8 * k, 0.6 * k))).toBe(true);
  });
  it('au sol : l’écart avec le mur est dessiné et coté', async () => {
    const d = climFictive((d) => { Object.assign(d.ouvrage, { type: 'pac', fixation: 'sol', pied: 0, ecart: 30 }); });
    expect(lus(planFacades(d))).toContain('0,30 m'); expect(lus(planMasse(d))).toContain('Pompe à chaleur projetée');
  });
  it('Cerfa : travaux sur l’existant, emprise laissée vide et signalée', () => {
    const v = valeursCerfa(climFictive());
    expect(v.cases).toContain('C2ZB1_existante'); expect(v.textes.C2ZA7_autres).toContain('Climatisation');
    expect(v.textes.W3ES2_creee).toBeUndefined(); expect(aCompleter(climFictive()).join()).toContain('Emprise au sol créée');
  });
  it('le nom du terrain ne se pose pas sur un bâtiment', () => {
    const f = planMasse(climFictive((d) => { Object.assign(d.ouvrage, { type: 'pac', fixation: 'sol', pied: 0, ecart: 30, largeur: 110, hauteurMur: 90 }); }))[1], c = (t: string) => f.textes.find((x) => x.texte.startsWith(t))!.coins[0][1];
    const terrain = f.textes.find((x) => x.texte.startsWith('Terrain :')); if (terrain) expect(terrain.coins[0][1]).toBeGreaterThan(c('hauteur'));
  });
  it.each([[550, 'clim'], [100, 'clim'], [860, 'pac']])('plan de masse : à %i (%s), le trait de l’étiquette ne traverse pas la maison', (decalage, type) => {
    const f = planMasse(climFictive((d) => { d.implantation.decalage = decalage; d.ouvrage.type = type as 'clim'; }))[0];
    const maison = f.textes.find((t) => t.texte === 'Maison')!.coins, bas = Math.max(...maison.map((p) => p[1])), nom = f.textes.find((t) => t.texte.endsWith('projeté') || t.texte.endsWith('projetée'))!;
    expect(Math.min(...nom.coins.map((p) => p[1]))).toBeGreaterThan(bas + 8); // sous le mur sud, dans le jardin
  });
  it('hauteur pas encore saisie : « à préciser », jamais une valeur supposée', () => {
    const t = lus(planMasse(climFictive((d) => { d.ouvrage.hauteurMur = 0; }))); expect(t).toContain('hauteur à préciser'); expect(t).not.toContain('hauteur 0');
  });
  for (const type of ['clim', 'pac'] as const) for (const [fixation, pied, ecart] of [['mur', 230, 0], ['mur', 20, 0], ['sol', 0, 30], ['sol', 0, 0]] as const) for (const [l, h, p] of [[70, 50, 25], [80, 60, 35], [140, 160, 60]]) for (const decalage of [0, 100, 860]) {
    it(`aucun chevauchement : ${type}, ${fixation}, posé à ${pied}, écart ${ecart}, ${l} × ${h}, à ${decalage}`, () => {
      const d = climFictive((d) => { Object.assign(d.ouvrage, { type, fixation, pied, ecart, largeur: l, hauteurMur: h, hauteurJardin: h, profondeur: p }); d.implantation.decalage = decalage; });
      for (const f of [...planMasse(d), ...planFacades(d)]) expect(verifierTextes(f)).toEqual([]);
    });
  }
});

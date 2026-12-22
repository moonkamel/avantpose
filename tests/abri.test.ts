import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { planFacades } from '@/moteur/facades';
import { planMasse } from '@/moteur/plan-masse';
import { assembler } from '@/moteur/pdf';
import { aCompleter, valeursCerfa } from '@/moteur/cerfa';
import { abriFictif } from '@/exemple/abri';
import { lireTraits, type Trace } from './pdf-lecture';
import { verifierTextes } from './verifier';

const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
const boite = (t: Trace) => { const x = t.points.map((p) => p[0]), y = t.points.map((p) => p[1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)]; };
const rouges = async (f: Parameters<typeof assembler>[0][0]) => (await lireTraits(await assembler([f], { polices, brouillon: false }))).filter((t) => t.couleur === '211,16,29').map(boite);
const a = (l: number, h: number) => (b: number[]) => Math.abs(b[0] - l) < 0.2 && Math.abs(b[1] - h) < 0.2;
const lus = (fs: { textes: { texte: string }[] }[]) => fs.flatMap((f) => f.textes.map((t) => t.texte)).join(' | ');

describe('abri de jardin', () => {
  it('plan de masse : 3,00 × 2,50 m relu à 0,2 mm près', async () => {
    const [f] = planMasse(abriFictif()), k = 1000 / f.echelle;
    expect((await rouges(f)).some(a(3 * k, 2.5 * k))).toBe(true);
    expect(lus([f])).toContain('Abri de jardin projeté'); expect(lus([f])).toContain('hauteur 2,40 m');
  });
  it('quatre façades orientées, avec la porte, le bas et le haut du toit', async () => {
    const f = planFacades(abriFictif()), t = lus(f);
    for (const x of ['Façade sud', 'Façade nord', 'Façade est', 'Façade ouest', '2,40 m', '2,00 m', '3,00 m', '2,50 m', 'pas de construction']) expect(t).toContain(x);
    const k = 1000 / f[0].echelle;
    expect((await rouges(f[0])).filter(a(0.9 * k, 1.9 * k))).toHaveLength(1);
  });
  it('contre la maison : le mur avant et après, puis trois façades de l’abri', () => {
    const f = planFacades(abriFictif((d) => { d.ouvrage.pose = 'accole'; d.ouvrage.toit = 'un_pan'; })), t = lus(f);
    for (const x of ['Avant', 'Après', 'Façade sud', 'Façade est', 'Façade ouest']) expect(t).toContain(x);
    expect(t).not.toContain('Façade nord');
  });
  it('Cerfa : case abri, surfaces de plancher saisies, jamais calculées à partir de l’emprise', () => {
    const v = valeursCerfa(abriFictif());
    expect(v.cases).toContain('C5ZE4_abri'); expect(v.cases).not.toContain('C5ZE5_annexes'); expect(v.cases).toContain('C2ZA1_nouvelle');
    expect(Object.values(v.textes)).toContain('6,80'); expect(v.textes.W3ES2_creee).toBe('7,50');
    const d = abriFictif((d) => { d.declarant.plancherCree = ''; });
    expect(Object.values(valeursCerfa(d).textes)).not.toContain('6,80'); expect(aCompleter(d).join()).toContain('Surface de plancher');
  });
  for (const pose of ['accole', 'isole'] as const) for (const toit of ['un_pan', 'pignon', 'deux_pans', 'plat'] as const) for (const [l, p, haut, bas] of [[120, 100, 200, 180], [300, 250, 240, 200], [500, 400, 350, 230], [900, 220, 280, 220]]) {
    it(`aucun chevauchement : ${pose}, ${toit}, ${l} × ${p}`, () => {
      const d = abriFictif((d) => { Object.assign(d.ouvrage, { pose, toit, largeur: l, profondeur: p, hauteurMur: haut, hauteurJardin: toit === 'plat' ? haut : bas }); d.ouvrage.ouvertures = [{ face: 'avant', nature: 'porte', x: 10, allege: 0, largeur: 80, hauteur: 170 }]; d.poseur = 'Menuiseries et Fermetures du Val Fictif'; });
      for (const f of [...planMasse(d), ...planFacades(d)]) expect(verifierTextes(f)).toEqual([]);
    });
  }
});

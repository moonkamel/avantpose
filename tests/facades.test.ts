import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { planFacades } from '@/moteur/facades';
import { planSituation } from '@/moteur/situation';
import { assembler } from '@/moteur/pdf';
import { dossierFictif } from './fixtures';
import { lireTraits } from './pdf-lecture';
import { verifierTextes } from './verifier';

const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
describe('façades', () => {
  it('avant et après sur la même page, avec hauteurs, matériaux et teinte', () => {
    const [f] = planFacades(dossierFictif()), t = f.textes.map((x) => x.texte).join(' | ');
    for (const x of ['Avant', 'Après', '3,00 m', '6,20 m', '2,80 m', '2,60 m', '4,00 m', '10,00 m']) expect(t).toContain(x);
    expect(t).toContain('gris anthracite (RAL 7016)');
  });
  it('à l’échelle : façade 10 × 3 m, à 0,2 mm près', async () => {
    const [f] = planFacades(dossierFictif()), k = 1000 / f.echelle;
    const b = (await lireTraits(await assembler([f], { polices, brouillon: false }))).map((t) => { const x = t.points.map((p) => p[0]), y = t.points.map((p) => p[1]); return [Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y), t.couleur] as const; });
    const compte = (l: number, h: number, c: string) => b.filter((x) => Math.abs(x[0] - l * k) < 0.2 && Math.abs(x[1] - h * k) < 0.2 && x[2] === c).length;
    expect(compte(10, 3, '0,0,0')).toBe(2);
    expect(compte(2.4, 2.15, '0,0,0')).toBe(2);
  });
  it('la page « avant » ne montre rien en rouge', () => {
    const svg = planFacades(dossierFictif())[0].svg();
    expect(svg).toContain('#d3101d');
  });
  for (const pose of ['accole', 'isole'] as const) for (const toit of ['egout', 'pignon', 'quatre_pans', 'plat'] as const) for (const [l, p, mur, h] of [[120, 100, 300, 230], [400, 300, 1000, 280], [800, 250, 2200, 300]]) {
    it(`aucun chevauchement : ${pose}, ${toit}, ${l} × ${p}, mur ${mur}`, () => {
      const d = dossierFictif((d) => { Object.assign(d.ouvrage, { pose, largeur: l, profondeur: p, hauteurMur: h, hauteurJardin: h - 20 }); d.facade.toit = toit; if (toit === 'plat') d.facade.hauteurFaitage = 300; d.longueursMurs = { 0: mur }; d.implantation.decalage = 50; if (mur < 500) d.facade.ouvertures = []; });
      for (const f of planFacades(d)) expect(verifierTextes(f)).toEqual([]);
    });
  }
});
describe('plan de situation', () => {
  it('carte au 1/5 000 centrée sur le terrain, source citée', () => {
    const s = planSituation(dossierFictif(), 'data:image/png;base64,AA');
    expect(s.feuille.echelle).toBe(5000);
    const [x0, y0, x1, y1] = s.bbox;
    expect(((x1 - x0) * 1000) / 5000).toBeCloseTo(s.feuille.zone.l, 3);
    expect((x0 + x1) / 2).toBeCloseTo(588010, 0); expect((y0 + y1) / 2).toBeCloseTo(6817015, 0);
    expect(s.feuille.textes.map((t) => t.texte).join(' ')).toContain('IGN');
    expect(verifierTextes(s.feuille)).toEqual([]);
  });
});

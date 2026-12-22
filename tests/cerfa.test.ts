import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { PDFDocument } from '@cantoo/pdf-lib';
import { aCompleter, remplirCerfa, valeursCerfa } from '@/moteur/cerfa';
import { dossierFictif, photosFictives } from './fixtures';
import { lireTextes } from './pdf-lecture';

const modele = fs.readFileSync('public/cerfa/cerfa_16702-03.pdf');
const relire = async (d = dossierFictif()) => (await PDFDocument.load(await remplirCerfa(modele, d, { aplatir: false }))).getForm();

describe('Cerfa', () => {
  it('chaque champ de la table existe dans le formulaire officiel et contient la donnée', async () => {
    const f = await relire(), v = valeursCerfa(dossierFictif());
    expect(Object.keys(v.textes).length).toBeGreaterThan(20);
    for (const [k, x] of Object.entries(v.textes)) expect(f.getTextField(k).getText()).toBe(x);
    for (const k of v.cases) expect(f.getCheckBox(k).isChecked()).toBe(true);
  });
  it('les données tombent dans les bonnes cases', async () => {
    const f = await relire(), t = (k: string) => f.getTextField(k).getText();
    expect(t('D1N_nom')).toBe('EXEMPLE-LEFÈVRE'); expect(t('D1A_naissance')).toBe('01021980');
    expect(t('T2S_section')).toBe('AB'); expect(t('T2N_numero')).toBe('0123'); expect(t('D5T_total')).toBe('600');
    expect(t('D5GE1_email')).toBe('zoe'); expect(t('D5GE2_email')).toBe('example.com');
    expect(t('C2ZD1_description')).toContain('4,00 m');
    expect(f.getCheckBox('P5PA2').isChecked()).toBe(true); // DPC1
    expect(f.getCheckBox('P5PB1').isChecked()).toBe(true); // DPC2
    expect(f.getCheckBox('P3GD1').isChecked()).toBe(true); // DPC4
  });
  it('dans les cases à un chiffre, les caractères ont la taille du reste', async () => {
    const pdf = await remplirCerfa(modele, dossierFictif((d) => { d.lieuSignature = 'Exempleville'; }), { aplatir: true }), vierge = new Uint8Array(modele);
    for (const page of [4, 5, 11]) {
      const avant = new Set((await lireTextes(vierge, page)).map((t) => `${t.s}|${t.x}|${t.y}`)), saisis = (await lireTextes(pdf, page)).filter((t) => t.s.trim() && !avant.has(`${t.s}|${t.x}|${t.y}`));
      expect(saisis.length).toBeGreaterThan(5); for (const t of saisis) { expect(t.h, `page ${page} : ${t.s}`).toBeGreaterThanOrEqual(9); expect(t.h, `page ${page} : ${t.s}`).toBeLessThanOrEqual(12); }
    }
  });
  it('une donnée inconnue reste vide et figure dans « à compléter »', async () => {
    const d = dossierFictif((d) => { d.declarant.naissance = ''; d.declarant.empriseExistante = ''; d.declarant.residence = ''; });
    const f = await relire(d);
    expect(f.getTextField('D1A_naissance').getText() ?? '').toBe('');
    expect(f.getTextField('W3ES1_avanttravaux').getText() ?? '').toBe('');
    expect(f.getCheckBox('C2ZF1_principale').isChecked()).toBe(false); expect(f.getCheckBox('C2ZF2_secondaire').isChecked()).toBe(false);
    const l = aCompleter(d).join(' | ');
    expect(l).toContain('Date de naissance'); expect(l).toContain('Emprise au sol'); expect(l).toContain('Résidence');
  });
  it('DPC6, DPC7 et DPC8 sont cochées seulement quand elles sont dans le dossier', async () => {
    const lire = async (d = dossierFictif()) => { const f = await relire(d); return ['P3GF1', 'P3GG1', 'P3GH1'].map((k) => f.getCheckBox(k).isChecked()); };
    expect(await lire()).toEqual([false, false, false]);
    const d = dossierFictif((d) => { d.photos = photosFictives(); d.photos.rue = null; }); expect(await lire(d)).toEqual([false, true, false]);
    const l = aCompleter(d).join(' | '); expect(l).toContain('DPC6'); expect(l).not.toContain('DPC7'); expect(l).toContain('DPC8');
  });
  it('une photo sans point de vue est signalée', () => { const l = aCompleter(dossierFictif((d) => { d.photos = photosFictives(); d.photos.maison!.position = null; })).join(' | '); expect(l).toContain('DPC7 : point de vue'); expect(l).not.toContain('DPC8'); });
  it('la signature et les pièces de la phase 2 sont toujours annoncées à compléter', () => {
    const l = aCompleter(dossierFictif()).join(' | ');
    expect(l).toContain('Signature'); expect(l).toContain('DPC6'); expect(l).toContain('DPC7');
  });
  it('pas d’accord par e-mail sans accord donné', async () => {
    expect((await relire(dossierFictif((d) => { d.declarant.accordEmail = false; }))).getCheckBox('D5A_acceptation').isChecked()).toBe(false);
  });
  it('plus de trois parcelles : annexe demandée, rien d’inventé', () => {
    const d = dossierFictif((d) => { const p = d.terrain.parcelles[0]; d.terrain.parcelles = [p, p, p, p]; });
    expect(aCompleter(d).join()).toContain('annexe');
  });
  it('un texte trop long pour sa case est signalé, jamais coupé en silence', async () => {
    const d = dossierFictif((d) => { d.declarant.voie = 'x'.repeat(60); });
    expect(aCompleter(d).join()).toContain('trop long');
    await expect(remplirCerfa(modele, d, { aplatir: true })).resolves.toBeDefined();
  });
});

import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { PDFDocument } from '@cantoo/pdf-lib';
import { aCompleter, remplirCerfa, valeursCerfa } from '@/moteur/cerfa';
import { mandat, notice } from '@/moteur/pages';
import { assembler } from '@/moteur/pdf';
import { empreinte, signer } from '@/moteur/signature';
import { abriFictif } from '@/exemple/abri';
import { climFictive } from '@/exemple/clim';
import { dossierFictif } from './fixtures';
import { lireTextes, lireTraits } from './pdf-lecture';
import { verifierTextes } from './verifier';

const polices = { normal: fs.readFileSync('public/polices/sofia-400.ttf'), gras: fs.readFileSync('public/polices/sofia-700.ttf') };
const M = { nom: 'Pergolas Fictives', representant: 'Sam Exemple', adresse: '1 rue Inventée, 28000 Exempleville' };
const lu = (f: { textes: { texte: string }[] }) => f.textes.map((t) => t.texte).join(' ');
const trace: [number, number][][] = [[[0.1, 0.1], [0.5, 0.2], [0.9, 0.1]]];

describe('notice', () => {
  it('reprend ce qui a été saisi', () => {
    const t = lu(notice(dossierFictif()));
    for (const x of ['4,00 m', '3,00 m', '2,80 m', 'gris anthracite (RAL 7016)', 'lames orientables', '6,00 m', '10,00 m', 'AB 0123', 'enduit ton pierre', 'Exemple fictif']) expect(t).toContain(x);
    expect(t).not.toMatch(/DPC11|garanti|conforme|undefined|NaN/);
  });
  it('une donnée absente est dite « à préciser », et listée', () => {
    const d = dossierFictif((d) => { d.ouvrage.teinte = ''; d.ouvrage.structure = ''; });
    expect(lu(notice(d))).toContain('à préciser'); expect(aCompleter(d).join()).toContain('Notice');
    expect(aCompleter(dossierFictif()).join()).not.toContain('Notice');
  });
  it.each([['pergola', dossierFictif()], ['abri', abriFictif()], ['clim', climFictive()]])('%s : rien ne se chevauche', (_, d) => expect(verifierTextes(notice(d))).toEqual([]));
});
describe('mandat', () => {
  it('nomme les deux parties, le terrain, et se limite au dépôt et aux échanges', () => {
    const f = mandat(dossierFictif((d) => { d.mandat = M; })), t = lu(f);
    for (const x of ['Zoé Anaïs EXEMPLE-LEFÈVRE', 'Pergolas Fictives', 'Sam Exemple', '12 bis rue des Tilleuls', 'déposer', 'à tout moment']) expect(t).toContain(x);
    expect(verifierTextes(f)).toEqual([]);
  });
  it('la référence de la parcelle n’est pas coupée en fin de ligne', () => expect(mandat(dossierFictif((d) => { d.mandat = M; })).textes.some((t) => /AB\s0123/.test(t.texte))).toBe(true));
  it('identité trop longue : le texte tient quand même', () => {
    expect(verifierTextes(mandat(dossierFictif((d) => { d.mandat = { nom: 'Menuiseries et Fermetures du Val Fictif et de la Plaine', representant: 'Marie-Antoinette de La Fontaine-Exemple', adresse: '125 bis boulevard du Général Inventé, bâtiment C, 28000 Saint-Étienne-d’Exemple' }; })))).toEqual([]);
  });
});
describe('signature', () => {
  const complet = async () => {
    const d = dossierFictif((d) => { d.mandat = M; d.lieuSignature = 'Exempleville'; });
    return assembler([notice(d), mandat(d)], { polices, brouillon: false, cerfa: await remplirCerfa(fs.readFileSync('public/cerfa/cerfa_16702-03.pdf'), d, { aplatir: true }) });
  };
  it('empreinte SHA-256 connue', async () => expect(await empreinte(new TextEncoder().encode('abc'))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
  it('trace le geste sur la page du Cerfa et sur le mandat, dans leur cadre', async () => {
    const pdf = await complet(), e = await empreinte(pdf), signe = await signer(pdf, { empreinte: e, le: '2026-12-22T10:00:00Z', trace }, true);
    expect((await PDFDocument.load(signe)).getPageCount()).toBe(22);
    // Cerfa : cadre de 323 à 568 points de large, à 257 points du haut.
    const mm = 25.4 / 72, traits = async (p: number) => { const n = (await lireTraits(pdf, p)).length; return (await lireTraits(signe, p)).slice(n); };
    const [a] = await traits(10); expect(a).toBeDefined();
    for (const [x, y] of a.points) { expect(x).toBeGreaterThan(323 * mm); expect(x).toBeLessThan(568 * mm); expect(y).toBeGreaterThan(256 * mm); expect(y).toBeLessThan(311 * mm); }
    expect((await traits(21)).length).toBeGreaterThan(0); expect((await traits(20)).length).toBe(0);
  });
  it('la date et l’empreinte ne recouvrent rien sur le Cerfa', async () => {
    const pdf = await complet(), e = await empreinte(pdf), t = await lireTextes(await signer(pdf, { empreinte: e, le: '2026-12-22T10:00:00Z', trace }, true), 11);
    const ajout = t.filter((x) => /^Signé à|^Empreinte|^[0-9a-f]{64}$/.test(x.s)); expect(ajout).toHaveLength(3);
    for (const a of ajout) for (const b of t) if (a !== b && b.s.trim()) expect(a.x < b.x + b.l && b.x < a.x + a.l && Math.abs(a.y - b.y) < Math.max(a.h, b.h) * 0.8, `${a.s} / ${b.s}`).toBe(false);
  });
  it('refuse un document différent de celui qui a été relu', async () => {
    const pdf = await complet(); const autre = new Uint8Array(pdf); autre[autre.length - 20] ^= 1;
    await expect(signer(autre, { empreinte: await empreinte(pdf), le: '2026-12-22T10:00:00Z', trace }, true)).rejects.toThrow('changé');
  });
  it('lieu et date sur le Cerfa seulement pour une signature à l’écran', () => {
    const v = valeursCerfa(dossierFictif((d) => { d.lieuSignature = 'Exempleville'; })).textes; expect(v.E1L_lieu).toBe('Exempleville'); expect(v.E1D_date).toBe('22122026');
    expect(valeursCerfa(dossierFictif()).textes.E1D_date).toBeUndefined();
    expect(aCompleter(dossierFictif()).join()).toContain('Signature'); expect(aCompleter(dossierFictif((d) => { d.lieuSignature = 'Exempleville'; })).join()).not.toContain('Signature');
  });
});

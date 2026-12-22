// Fabrique les trois dossiers d'exemple et leurs images : npm run exemple (demande pdftoppm).
import { it } from 'vitest';
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { abriFictif } from '@/exemple/abri';
import { carportFictif } from '@/exemple/carport';
import { climFictive } from '@/exemple/clim';
import { dossierFictif } from '@/exemple/pergola';
import { EXEMPLES } from '@/exemple/pages';
import type { Dossier } from '@/moteur/dossier';
import { mandat, notice } from '@/moteur/pages';
import { assembler } from '@/moteur/pdf';
import { remplirCerfa } from '@/moteur/cerfa';
import { planFacades } from '@/moteur/facades';
import { pageImage } from '@/moteur/image';
import { pagePhoto } from '@/moteur/pages-photos';
import { planMasse } from '@/moteur/plan-masse';
import { empreinte, signer } from '@/moteur/signature';
import { planSituation } from '@/moteur/situation';
import { photosExemple } from './photos-exemple';

const lire = (f: string) => fs.readFileSync(f), pdftoppm = promisify(execFile);
// Un gribouillis inventé, pas la signature d'une personne.
const trace = [Array.from({ length: 60 }, (_, i): [number, number] => [0.1 + i * 0.012 + 0.03 * Math.sin(i / 2), 0.2 + 0.09 * Math.sin(i / 3.1) * Math.cos(i / 9)])];
const LISTE: [keyof typeof EXEMPLES, Dossier][] = [
  ['pergola', dossierFictif((d) => { d.poseur = 'Pergolas Fictives'; d.lieuSignature = 'Exempleville'; d.mandat = { nom: 'Pergolas Fictives', representant: 'Sam Exemple', adresse: '1 rue Inventée, 28000 Exempleville' }; })],
  ['abri', abriFictif((d) => { d.poseur = 'Abris Fictifs'; })],
  ['carport', carportFictif((d) => { d.poseur = 'Carports Fictifs'; })],
  ['clim', climFictive((d) => { d.poseur = 'Climatisations Fictives'; })],
];
it.concurrent.each(LISTE)('dossier d’exemple : %s', async (nom, d) => {
  const dossier = `public/exemple-${nom}`, fichier = `${dossier}/exemple-${nom}.pdf`;
  await photosExemple(nom, d);
  let pdf = await assembler([planSituation(d, null).feuille, ...planMasse(d), ...planFacades(d), pageImage(d)!, pagePhoto(d, 'maison')!, pagePhoto(d, 'rue')!, notice(d), ...(d.mandat ? [mandat(d)] : [])], {
    polices: { normal: lire('public/polices/sofia-400.ttf'), gras: lire('public/polices/sofia-700.ttf') }, brouillon: false, exemple: true, titre: `Exemple fictif de déclaration préalable, ${nom}`,
    cerfa: await remplirCerfa(lire('public/cerfa/cerfa_16702-03.pdf'), d, { aplatir: true }),
  });
  if (d.lieuSignature) pdf = await signer(pdf, { empreinte: await empreinte(pdf), le: `${d.date}T10:00:00+01:00`, trace }, !!d.mandat);
  fs.writeFileSync(fichier, pdf);
  const pages = [...EXEMPLES[nom].plans, ...EXEMPLES[nom].cerfa].map(([p]) => String(p));
  for (const p of pages) await pdftoppm('pdftoppm', ['-r', '110', '-png', '-singlefile', '-f', p, '-l', p, fichier, `${dossier}/page-${p}`]);
}, 60000);

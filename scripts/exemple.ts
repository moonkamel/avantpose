// Fabrique le dossier d'exemple et ses images : npm run exemple (demande pdftoppm).
import { it } from 'vitest';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dossierFictif } from '@/exemple/pergola';
import { assembler } from '@/moteur/pdf';
import { remplirCerfa } from '@/moteur/cerfa';
import { planFacades } from '@/moteur/facades';
import { planMasse } from '@/moteur/plan-masse';
import { planSituation } from '@/moteur/situation';

it('dossier d’exemple', async () => {
  const d = dossierFictif((d) => { d.poseur = 'Pergolas Fictives'; }), dossier = 'public/exemple-pergola', lire = (f: string) => fs.readFileSync(f);
  const pdf = await assembler([planSituation(d, null).feuille, ...planMasse(d), ...planFacades(d)], {
    polices: { normal: lire('public/polices/sofia-400.ttf'), gras: lire('public/polices/sofia-700.ttf') }, brouillon: false, exemple: true, titre: 'Exemple fictif de déclaration préalable pour une pergola',
    cerfa: await remplirCerfa(lire('public/cerfa/cerfa_16702-03.pdf'), d, { aplatir: true }),
  });
  fs.writeFileSync(`${dossier}/exemple-pergola.pdf`, pdf);
  for (const p of [4, 5, 6, 7, 13, 14, 21, 22, 23]) execFileSync('pdftoppm', ['-r', '110', '-png', '-singlefile', '-f', String(p), '-l', String(p), `${dossier}/exemple-pergola.pdf`, `${dossier}/page-${p}`]);
}, 60000);

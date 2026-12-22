import { PDFDocument } from '@cantoo/pdf-lib';
import table from './cerfa-16702-03.json';
import { m2, metres, NOMS, type Dossier } from './dossier';
import { implanter } from './implantation';

export function description(d: Dossier): string {
  const o = d.ouvrage, im = implanter(d), nom = NOMS[o.type].toLowerCase(), une = o.type === 'pergola' ? 'une' : 'un', e = o.type === 'pergola' ? 'e' : '';
  const ou = im.mur ? `accolé${e} à la façade ${im.mur.orientation} de la maison` : `isolé${e} dans le jardin`;
  return `Pose d'${une} ${nom} ${ou}.\nLargeur ${metres(o.largeur)}, avancée ${metres(o.profondeur)}, hauteur ${metres(Math.max(o.hauteurMur, o.hauteurJardin))}. `
    + `Structure : ${o.structure.toLowerCase()} ${o.teinte}, ${o.poteaux} poteaux. Couverture : ${o.couverture}. Emprise au sol créée : ${m2(im.empriseCm2)} m².`;
}
function donnees(d: Dossier): Record<string, string | boolean> {
  const { declarant: q, terrain: t, ouvrage: o } = d, email = q.email.split('@'), r: Record<string, string | boolean> = {
    nom: q.nom, prenom: q.prenom, naissance: q.naissance.split('-').reverse().join(''), communeNaissance: q.communeNaissance, departementNaissance: q.departementNaissance, paysNaissance: q.paysNaissance,
    numero: q.numero, voie: q.voie, commune: q.commune, codePostal: q.codePostal, telephone: q.telephone.replace(/\D/g, ''),
    emailGauche: email.length === 2 ? email[0] : '', emailDroite: email.length === 2 ? email[1] : '',
    terrainNumero: t.adresse.numero, terrainVoie: t.adresse.voie, terrainCommune: t.adresse.commune, terrainCodePostal: t.adresse.codePostal,
    surfaceTotale: String(t.parcelles.reduce((s, p) => s + p.contenance, 0)), description: description(d), typeTravaux: `${NOMS[o.type]} ${o.pose === 'accole' ? 'accolé' : 'isolé'}${o.type === 'pergola' ? 'e' : ''}`,
    empriseExistante: q.empriseExistante, empriseCreee: m2(o.largeur * o.profondeur), empriseSupprimee: '0',
    accordEmail: q.accordEmail, isole: o.pose === 'isole', accole: o.pose === 'accole', residencePrincipale: q.residence === 'principale', residenceSecondaire: q.residence === 'secondaire',
    dpc1: true, dpc2: true, dpc4: true,
  };
  t.parcelles.slice(0, 3).forEach((p, i) => Object.assign(r, { [`prefixe${i + 1}`]: p.prefixe, [`section${i + 1}`]: p.section, [`numero${i + 1}`]: p.numero, [`surface${i + 1}`]: String(p.contenance) }));
  return r;
}
export function valeursCerfa(d: Dossier): { textes: Record<string, string>; cases: string[] } {
  const v = donnees(d);
  return {
    textes: Object.fromEntries(table.textes.map((x) => [x.champ, String(v[x.cle] ?? '').trim(), x.max] as const).filter(([, s, max]) => s && s.length <= max).map(([c, s]) => [c, s])),
    cases: table.cases.filter((x) => v[x.cle] === true).map((x) => x.champ),
  };
}
/** Tout ce que le PDF laisse vide. On ne devine jamais une case. */
export function aCompleter(d: Dossier): string[] {
  const v = donnees(d), r = new Set<string>();
  for (const x of table.textes) {
    const s = String(v[x.cle] ?? '').trim();
    if (s.length > x.max) r.add(`${x.libelle} : trop long pour la case (${x.max} caractères)`);
    else if (!s && !x.facultatif) r.add(x.libelle);
  }
  if (!d.declarant.residence) r.add('Résidence principale ou secondaire');
  if (d.terrain.parcelles.length > 3) r.add('Plus de trois parcelles : joindre l’annexe « Références cadastrales complémentaires »');
  r.add('Certificat d’urbanisme, lotissement, autres situations du terrain (rubrique 3.2) : à cocher si cela vous concerne');
  r.add('Tableau des surfaces de plancher (rubrique 4.4) : à remplir si la mairie le demande');
  r.add('Lieu, date et Signature du déclarant (rubrique 7)');
  r.add('DPC6, image du projet dans son environnement');
  r.add('DPC7 et DPC8, photos de près et de loin');
  return [...r];
}
export async function remplirCerfa(modele: Uint8Array | ArrayBuffer, d: Dossier, { aplatir }: { aplatir: boolean }): Promise<Uint8Array> {
  const doc = await PDFDocument.load(modele), f = doc.getForm(), { textes, cases } = valeursCerfa(d);
  // Sans taille imposée, la description sort en énorme.
  f.getTextField('C2ZD1_description').acroField.setDefaultAppearance('0 g /Helvetica 10 Tf');
  for (const [k, s] of Object.entries(textes)) f.getTextField(k).setText(s);
  for (const k of cases) f.getCheckBox(k).check();
  f.getCheckBox('P5PA2').defaultUpdateAppearances(); // Coche défectueuse dans le PDF officiel.
  const rempli = await doc.save();
  if (!aplatir) return rempli;
  // Aplatir un fichier relu : sinon des champs disparaissent.
  const relu = await PDFDocument.load(rempli); relu.getForm().flatten();
  return relu.save();
}

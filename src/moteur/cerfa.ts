import { PDFDocument } from '@cantoo/pdf-lib';
import table from './cerfa-16702-03.json';
import { m2, type Dossier } from './dossier';
import { surface } from './cerfa-valeurs';
import { manquesNotice } from './pages';
import { description, estGroupe, typeTravaux } from './ouvrage';
import { imagePrete } from './image';
import { implanter } from './implantation';
import { vuesDe } from './vues';

function donnees(d: Dossier): Record<string, string | boolean> {
  const { declarant: q, terrain: t, ouvrage: o } = d, email = q.email.split('@'), groupe = estGroupe(o), A = surface(q.plancherExistant), B = surface(q.plancherCree), abri = o.type === 'abri' && A !== null && B !== null, r: Record<string, string | boolean> = {
    nom: q.nom, prenom: q.prenom, naissance: q.naissance.split('-').reverse().join(''), communeNaissance: q.communeNaissance, departementNaissance: q.departementNaissance, paysNaissance: q.paysNaissance,
    numero: q.numero, voie: q.voie, commune: q.commune, codePostal: q.codePostal, telephone: q.telephone.replace(/\D/g, ''),
    emailGauche: email.length === 2 ? email[0] : '', emailDroite: email.length === 2 ? email[1] : '',
    terrainNumero: t.adresse.numero, terrainVoie: t.adresse.voie, terrainCommune: t.adresse.commune, terrainCodePostal: t.adresse.codePostal,
    surfaceTotale: String(t.parcelles.reduce((s, p) => s + p.contenance, 0)), description: description(d, implanter(d)), typeTravaux: typeTravaux(o),
    empriseExistante: q.empriseExistante, empriseCreee: groupe ? '' : m2(o.largeur * o.profondeur), empriseSupprimee: groupe ? '' : '0',
    accordEmail: q.accordEmail, isole: o.pose === 'isole', accole: o.pose === 'accole', abri: o.type === 'abri', annexe: o.pose === 'isole' && o.type !== 'abri', residencePrincipale: q.residence === 'principale', residenceSecondaire: q.residence === 'secondaire',
    ...(abri ? { plancherA: q.plancherExistant, plancherB: q.plancherCree, plancherF: m2((A + B) * 100) } : {}),
    ...(d.lieuSignature ? { lieu: d.lieuSignature, dateSignature: d.date.split('-').reverse().join('') } : {}),
    dpc1: true, dpc2: true, dpc4: true, dpc6: imagePrete(d), dpc7: !!d.photos.maison, dpc8: !!d.photos.rue,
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
    else if (!s && !x.facultatif && x.cle !== 'empriseSupprimee') r.add(x.cle === 'empriseCreee' ? 'Emprise au sol créée et supprimée : demandez à la mairie s’il faut compter le groupe' : x.libelle);
  }
  if (!d.declarant.residence) r.add('Résidence principale ou secondaire');
  if (d.terrain.parcelles.length > 3) r.add('Plus de trois parcelles : joindre l’annexe « Références cadastrales complémentaires »');
  r.add('Certificat d’urbanisme, lotissement, autres situations du terrain (rubrique 3.2) : à cocher si cela vous concerne');
  if (d.ouvrage.type !== 'abri') r.add('Tableau des surfaces de plancher (rubrique 4.4) : à remplir si la mairie le demande');
  else if (!v.plancherB) r.add('Surface de plancher existante et créée (rubrique 4.4)');
  if (!d.lieuSignature) r.add('Lieu, date et Signature du déclarant (rubrique 7)');
  for (const m of manquesNotice(d)) r.add(m);
  if (!imagePrete(d)) r.add('DPC6, image du projet dans son environnement');
  for (const [role, s] of [['maison', 'DPC7'], ['rue', 'DPC8']] as const) {
    if (!d.photos[role]) r.add(`${s}, photo ${role === 'maison' ? 'de près' : 'de loin'}`);
    else if (!vuesDe(d).some((v) => v.code === s)) r.add(`${s} : point de vue à reporter sur les plans`);
  }
  return [...r];
}
export async function remplirCerfa(modele: Uint8Array | ArrayBuffer, d: Dossier, { aplatir }: { aplatir: boolean }): Promise<Uint8Array> {
  const doc = await PDFDocument.load(modele), f = doc.getForm(), { textes, cases } = valeursCerfa(d);
  // Sans taille imposée, la description sort en énorme.
  f.getTextField('C2ZD1_description').acroField.setDefaultAppearance('0 g /Helvetica 10 Tf');
  for (const [k, s] of Object.entries(textes)) {
    const c = f.getTextField(k);
    // Une case par caractère : la taille automatique remplit toute la case.
    if (c.isCombed()) c.acroField.setDefaultAppearance('0 g /Helvetica 11 Tf');
    c.setText(s);
  }
  for (const k of cases) f.getCheckBox(k).check();
  f.getCheckBox('P5PA2').defaultUpdateAppearances(); // Coche défectueuse dans le PDF officiel.
  const rempli = await doc.save();
  if (!aplatir) return rempli;
  // Aplatir un fichier relu : sinon des champs disparaissent.
  const relu = await PDFDocument.load(rempli); relu.getForm().flatten();
  return relu.save();
}

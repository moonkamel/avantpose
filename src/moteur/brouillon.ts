import type { Adresse, Voisinage } from '@/services/publics';
import { SANS_OBJET, SANS_PHOTO, type Arbre, type Declarant, type Dossier, type Face, type ImageProjet, type Mandataire, type Ouverture, type Ouvrage, type Photo, type Role, type Terrain, type Toit, type ToitAbri, type TypeOuvrage } from './dossier';
import { surface } from './cerfa-valeurs';
import { estGroupe } from './ouvrage';
import { dedans, distance, type Pt } from './geometrie';
import { centre, implanter, type Implante } from './implantation';
import { reunir } from './parcelles';
import { evaluer, type Contexte, type Projet, type Resultat } from './regles';
import type { Estimation } from './releve';
import type { Signature } from './signature';
import { couleurDe } from './volume';

type Cote = number | null;
export type OuvertureSaisie = { nature: Ouverture['nature']; x: Cote; allege: Cote; largeur: Cote; hauteur: Cote; estime?: Estimation };
export type OuvertureAbri = OuvertureSaisie & { face: Face };
/** Ce que la personne a saisi, gardé sur son appareil. */
export type Brouillon = {
  version: 1; date: string;
  type: TypeOuvrage | null; pose: 'accole' | 'isole' | null; maisonIndividuelle: boolean | null;
  adresse: Adresse | null; voisinage: Voisinage | null; parcelles: string[]; contexte: Contexte | null; verifieALaMain: boolean;
  largeur: Cote; profondeur: Cote; hauteurMur: Cote; hauteurJardin: Cote; poteaux: Cote; structure: string; teinte: string; couverture: string;
  maison: number | null; mur: number | null; decalage: Cote; centre: Pt | null; angle: number;
  mesures: Record<number, number>; mesureMaison: Cote; longueursMurs: Record<number, number>;
  hauteurEgout: Cote; hauteurFaitage: Cote; toit: Toit | null; materiaux: string; ouvertures: OuvertureSaisie[]; sansOuverture: boolean;
  toitAbri: ToitAbri | null; ouverturesAbri: OuvertureAbri[]; sansOuvertureAbri: boolean;
  fixation: 'mur' | 'sol' | null; pied: Cote; ecart: Cote; habillage: string; aspectModifie: boolean | null; visible: boolean | null;
  declarant: Declarant; poseur: string; veutMandat: boolean; mandataire: Mandataire; lieuSignature: string; signature: Signature | null;
  photos: Record<Role, Photo | null>; arbres: Arbre[]; image: ImageProjet | null;
  /** Coins du mur touchés sur la photo de la maison, en fraction de la photo. */
  coinsFacade: Pt[];
};
export function nouveauBrouillon(date: string): Brouillon {
  return {
    version: 1, date, type: null, pose: null, maisonIndividuelle: null, adresse: null, voisinage: null, parcelles: [], contexte: null, verifieALaMain: false,
    largeur: null, profondeur: null, hauteurMur: null, hauteurJardin: null, poteaux: 2, structure: '', teinte: '', couverture: '',
    maison: null, mur: null, decalage: null, centre: null, angle: 0, mesures: {}, mesureMaison: null, longueursMurs: {},
    hauteurEgout: null, hauteurFaitage: null, toit: null, materiaux: '', ouvertures: [], sansOuverture: false,
    declarant: { nom: '', prenom: '', naissance: '', communeNaissance: '', departementNaissance: '', paysNaissance: '', numero: '', voie: '', codePostal: '', commune: '', telephone: '', email: '', accordEmail: false, residence: '', empriseExistante: '', plancherExistant: '', plancherCree: '' },
    toitAbri: null, ouverturesAbri: [], sansOuvertureAbri: false, fixation: null, pied: null, ecart: null, habillage: '', aspectModifie: null, visible: null,
    poseur: '', veutMandat: false, mandataire: { nom: '', representant: '', adresse: '' }, lieuSignature: '', signature: null,
    photos: { ...SANS_PHOTO }, arbres: [], image: null, coinsFacade: [],
  };
}
/** « 4,5 » → 450. Rien d'autre qu'un nombre de mètres, au centimètre. */
export function lireCote(s: string): number | null {
  const m = s.trim().replace(/\s*m$/, '').match(/^(\d{1,3})(?:[.,](\d{0,2}))?$/);
  return m ? +m[1] * 100 + +(m[2] ?? '').padEnd(2, '0') : null;
}

const DEPLACE: (keyof Brouillon)[] = ['type', 'pose', 'largeur', 'profondeur', 'maison', 'mur', 'decalage', 'centre', 'angle', 'parcelles', 'voisinage', 'adresse', 'longueursMurs', 'fixation', 'ecart'];
/** Ce qui ne change rien à l'image du projet. */
const SANS_EFFET: (keyof Brouillon)[] = ['date', 'image', 'photos', 'arbres', 'coinsFacade', 'mesures', 'contexte', 'verifieALaMain', 'materiaux', 'declarant', 'poseur', 'veutMandat', 'mandataire', 'lieuSignature', 'signature'];
/** Une distance mesurée ne vaut que pour l'emplacement où on l'a mesurée. */
export function modifier(b: Brouillon, m: Partial<Brouillon>): Brouillon {
  const change = (k: keyof Brouillon) => k in m && JSON.stringify(m[k]) !== JSON.stringify(b[k]);
  const neuf = nouveauBrouillon(b.date), projet = Object.fromEntries((['largeur', 'profondeur', 'hauteurMur', 'hauteurJardin', 'structure', 'couverture', 'toitAbri', 'ouverturesAbri', 'sansOuvertureAbri', 'fixation', 'pied', 'ecart', 'habillage', 'aspectModifie', 'visible', 'decalage'] as const).map((k) => [k, neuf[k]]));
  const r: Brouillon = { ...b, ...(change('type') ? projet : {}), ...m };
  if (change('type')) { if (estGroupe({ type: r.type! })) r.pose = 'accole'; else if (b.type && estGroupe({ type: b.type })) r.pose = null; }
  // Une signature ne vaut que pour le document relu.
  if (!('signature' in m) && (Object.keys(m) as (keyof Brouillon)[]).some(change)) r.signature = null;
  if (DEPLACE.some(change)) { if (!('mesures' in m)) r.mesures = {}; if (!('mesureMaison' in m)) r.mesureMaison = null; }
  if (['parcelles', 'voisinage', 'adresse'].some((k) => change(k as keyof Brouillon))) { if (!('contexte' in m)) r.contexte = null; r.verifieALaMain = false; }
  if (change('maison') || change('voisinage')) r.longueursMurs = {};
  if (change('maison') || change('voisinage') || change('mur')) r.coinsFacade = [];
  // Les positions se comptent depuis l'adresse : un autre terrain les rend fausses.
  if (change('voisinage')) { r.arbres = []; r.photos = Object.fromEntries(Object.entries(r.photos).map(([k, p]) => [k, p && { ...p, position: null, direction: null }])) as Brouillon['photos']; }
  if (r.image && !('image' in m)) {
    if (['type', 'pose', 'maison', 'mur', 'voisinage'].some((k) => change(k as keyof Brouillon)) || (typeof r.image.reference === 'number' && r.ouvertures.length < b.ouvertures.length)) r.image = null;
    else if ((Object.keys(m) as (keyof Brouillon)[]).some((k) => !SANS_EFFET.includes(k) && change(k))) r.image = { ...r.image, validee: false, couleur: (change('teinte') && couleurDe(r.teinte)) || r.image.couleur };
  }
  return r;
}

export function terrainDe(b: Brouillon): Terrain | null {
  const v = b.voisinage, a = b.adresse;
  if (!v || !a) return null;
  const choisies = v.parcelles.filter((p) => b.parcelles.includes(p.id)), contour = reunir(choisies.map((p) => p.contour));
  if (!contour) return null;
  return {
    adresse: { numero: a.numero, voie: a.voie, codePostal: a.codePostal, commune: a.commune }, insee: a.insee, origine: v.origine, point: [Math.round((a.x - v.origine[0]) * 100), Math.round((a.y - v.origine[1]) * 100)],
    parcelles: choisies.map(({ prefixe, section, numero, contenance }) => ({ prefixe, section, numero, contenance })), contour,
    voisins: v.parcelles.filter((p) => !b.parcelles.includes(p.id)).map((p) => p.contour), batiments: v.batiments,
  };
}
export const batimentsDuTerrain = (t: Terrain) => t.batiments.map((_, i) => i).filter((i) => dedans(t.contour, centre(t.batiments[i])));
/** Hauteur relevée par l'IGN pour la maison choisie : une suggestion, jamais une cote. */
export function hauteurIgn(b: Brouillon): number | null {
  const m = b.maison === null ? null : b.voisinage?.batiments[b.maison];
  return (m && b.voisinage?.hauteurs?.find((h) => dedans(m, h.centre) || distance(m, [h.centre, h.centre, h.centre]).d < 100)?.hauteur) || null;
}

/** Une clim fixée en façade change toujours l'aspect de la maison (F36778). */
export function projetDe(b: Brouillon): Projet | null {
  if (!b.type) return null;
  if (b.type === 'clim') return b.fixation === 'mur' ? { type: 'clim', aspectModifie: true } : b.fixation && b.aspectModifie !== null ? { type: 'clim', aspectModifie: b.aspectModifie } : null;
  if (b.type === 'pac') return b.visible === null ? null : { type: 'pac', visible: b.visible };
  return b.pose && b.largeur && b.profondeur ? { type: b.type, pose: b.pose, largeur: b.largeur, profondeur: b.profondeur } : null;
}
export type Bilan = { resultat: Resultat | null; dossier: Dossier | null; implante: Implante | null; facadePrete: boolean; blocages: string[]; final: boolean };
export function bilan(b: Brouillon): Bilan {
  const blocages: string[] = [], terrain = terrainDe(b), groupe = !!b.type && estGroupe({ type: b.type }), abri = b.type === 'abri', plat = groupe || (abri && b.toitAbri === 'plat'), hJardin = plat ? b.hauteurMur : b.hauteurJardin;
  const cotes = b.type && b.pose && b.largeur && b.profondeur;
  const projet = projetDe(b);
  const resultat = cotes && b.contexte && projet ? evaluer(projet, { ...b.contexte, verifieALaMain: b.verifieALaMain }) : null;
  if (!b.type || !b.pose) blocages.push('Choisissez le projet.');
  if (b.maisonIndividuelle !== true) blocages.push('Nous couvrons seulement les maisons individuelles, hors copropriété.');
  if (!terrain) blocages.push(b.parcelles.length > 1 ? 'Les parcelles choisies ne se touchent pas.' : 'Choisissez l’adresse et la parcelle.');
  if (terrain && terrain.contour.some(([x, y]) => { const c = b.voisinage!.cadre; return x < c[0] || y < c[1] || x > c[2] || y > c[3]; })) blocages.push('Terrain trop étendu : des bâtiments peuvent manquer sur le plan. Nous ne faisons pas ce cas.');
  if (b.type && b.pose && !projet) blocages.push(b.fixation || b.type === 'pac' ? 'Dites si le groupe se voit ou change l’aspect de la maison.' : 'Dites où le groupe est posé.');
  if (!b.contexte) blocages.push('Lancez les contrôles.');
  if (!b.largeur || !b.profondeur) blocages.push(`Saisissez ${abri ? 'la longueur et la profondeur' : groupe ? 'la largeur et la profondeur' : 'la largeur et l’avancée'}.`);
  if (!b.hauteurMur || !hJardin) blocages.push(plat ? 'Saisissez la hauteur.' : 'Saisissez les deux hauteurs de l’ouvrage.');
  if (groupe) {
    if (!b.fixation) blocages.push('Dites où le groupe est posé.');
    if (b.fixation === 'mur' && !b.pied) blocages.push('Saisissez la hauteur de pose du groupe.');
    if (b.fixation === 'sol' && b.ecart === null) blocages.push('Saisissez l’écart entre le mur et le groupe.');
    if (b.fixation === 'mur' && b.pied && b.hauteurMur && b.hauteurEgout && b.toit !== 'pignon' && b.pied + b.hauteurMur > b.hauteurEgout) blocages.push('Le groupe dépasse du haut du mur.');
    if (!b.habillage || !b.teinte.trim()) blocages.push('Précisez l’habillage et la teinte.');
  } else if (!b.structure || !b.teinte.trim() || !b.couverture) blocages.push('Précisez la structure, la teinte et la couverture.');
  if (resultat && resultat.issue !== 'declaration') blocages.push(resultat.issue === 'controle_manuel' ? 'Un contrôle est à faire à la main.' : resultat.motifs[0]);

  const accole = b.pose === 'accole', L = accole && b.mur !== null ? b.longueursMurs[b.mur] : undefined, ouvertures: Ouverture[] = [];
  const ouverturesAbri: Ouvrage['ouvertures'] = [];
  let facadePrete = true;
  if (abri) {
    if (!b.toitAbri) { facadePrete = false; blocages.push('Choisissez la forme du toit de l’abri.'); }
    if (!plat && b.hauteurMur && b.hauteurJardin && b.hauteurMur <= b.hauteurJardin) { facadePrete = false; blocages.push('Abri : le haut du toit doit dépasser le bas du toit.'); }
    if (b.toitAbri === 'deux_pans' && b.pose === 'accole') blocages.push('Abri : ce toit verse l’eau vers la maison. Choisissez une autre forme.');
    if (!b.ouverturesAbri.length && !b.sansOuvertureAbri) blocages.push('Abri : ajoutez les portes et fenêtres, ou indiquez qu’il n’y en a pas.');
    b.ouverturesAbri.forEach((o, i) => {
      const n = `Abri, ${o.nature === 'porte' ? 'porte' : 'fenêtre'} ${i + 1}`, l = o.face === 'avant' || o.face === 'arriere' ? b.largeur : b.profondeur, h = b.toitAbri === 'un_pan' && o.face === 'arriere' ? b.hauteurMur : hJardin;
      if (o.x === null || o.allege === null || !o.largeur || !o.hauteur) return blocages.push(`${n} : dimensions à compléter.`);
      if ((l && o.x + o.largeur > l) || (h && o.allege + o.hauteur > h)) return blocages.push(`${n} : elle dépasse du mur.`);
      ouverturesAbri.push({ face: o.face, nature: o.nature, x: o.x, allege: o.allege, largeur: o.largeur, hauteur: o.hauteur });
    });
    const s = surface(b.declarant.plancherCree);
    if (s !== null && b.largeur && b.profondeur && s * 100 > b.largeur * b.profondeur) blocages.push('La surface de plancher créée dépasse l’emprise au sol de l’abri.');
  }
  if (b.veutMandat && (Object.values(b.mandataire).some((x) => !x.trim()) || !b.declarant.nom.trim() || !b.declarant.prenom.trim())) blocages.push('Mandat : complétez le nom du client, l’entreprise, son représentant et son adresse.');
  if (accole) {
    const manque = (s: string) => { facadePrete = false; blocages.push(s); };
    if (!b.toit || !b.hauteurEgout || (b.toit !== 'plat' && !b.hauteurFaitage)) manque('Façade : saisissez les hauteurs et la forme du toit.');
    else if (b.toit !== 'plat' && b.hauteurFaitage! <= b.hauteurEgout) manque('Façade : le haut du toit doit dépasser le bas du toit.');
    if (!b.materiaux.trim()) blocages.push('Façade : précisez les matériaux de la maison.');
    if (!b.ouvertures.length && !b.sansOuverture) blocages.push('Façade : ajoutez les portes et fenêtres, ou indiquez qu’il n’y en a pas.');
    b.ouvertures.forEach((o, i) => {
      const n = `${o.nature === 'porte' ? 'Porte' : 'Fenêtre'} ${i + 1}`;
      if (o.x === null || o.allege === null || !o.largeur || !o.hauteur) return blocages.push(`${n} : dimensions à compléter.`);
      if ((L !== undefined && o.x + o.largeur > L) || (b.hauteurEgout && b.toit !== 'pignon' && o.allege + o.hauteur > b.hauteurEgout)) return blocages.push(`${n} : elle dépasse du mur.`);
      ouvertures.push({ nature: o.nature, x: o.x, allege: o.allege, largeur: o.largeur, hauteur: o.hauteur });
    });
    if (b.decalage === null) blocages.push('Saisissez la distance entre le coin du mur et l’ouvrage.');
  }

  let dossier: Dossier | null = null, implante: Implante | null = null;
  if (terrain && cotes && (accole ? b.maison !== null && b.mur !== null : b.centre)) {
    dossier = {
      terrain, maison: b.maison, mesures: b.mesures, mesureMaison: b.mesureMaison, longueursMurs: b.longueursMurs,
      ouvrage: { ...SANS_OBJET, type: b.type!, pose: b.pose!, largeur: b.largeur!, profondeur: b.profondeur!, hauteurMur: b.hauteurMur ?? 0, hauteurJardin: hJardin ?? 0, poteaux: groupe || abri ? 0 : b.poteaux ?? 0, structure: b.structure, teinte: b.teinte.trim(), couverture: b.couverture,
        ...(abri ? { toit: b.toitAbri ?? 'plat', ouvertures: ouverturesAbri } : {}), ...(groupe ? { fixation: b.fixation ?? 'mur', pied: b.fixation === 'mur' ? b.pied ?? 0 : 0, ecart: b.fixation === 'sol' ? b.ecart ?? 0 : 0, habillage: b.habillage } : {}) },
      implantation: { mur: b.mur ?? 0, decalage: b.decalage ?? 0, centre: b.centre ?? [0, 0], angle: b.angle },
      facade: { hauteurEgout: b.hauteurEgout ?? 0, hauteurFaitage: b.hauteurFaitage ?? 0, toit: b.toit ?? 'egout', ouvertures, materiaux: b.materiaux.trim(), confirmee: facadePrete },
      declarant: b.declarant, poseur: b.poseur.trim(), date: b.date, fictif: false, mandat: b.veutMandat ? b.mandataire : null, lieuSignature: '', photos: b.photos, arbres: b.arbres, image: b.image,
    };
    implante = implanter(dossier);
    blocages.push(...implante.problemes);
  } else if (terrain && cotes) blocages.push('Placez l’ouvrage sur le terrain.');
  facadePrete = facadePrete && !!b.hauteurMur && !!hJardin && (b.fixation !== 'mur' || !groupe || !!b.pied) && !!implante && (!accole || !!implante.mur);
  return { resultat, dossier, implante, facadePrete, blocages, final: !blocages.length && resultat?.issue === 'declaration' };
}

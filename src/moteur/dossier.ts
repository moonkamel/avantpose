import type { Pt } from './geometrie';

/** Toutes les longueurs sont en centimètres entiers. Les contours sont en Lambert-93, décalés de `origine` (en mètres). */
export type Parcelle = { prefixe: string; section: string; numero: string; contenance: number };
export type Terrain = {
  adresse: { numero: string; voie: string; codePostal: string; commune: string };
  insee: string; origine: [number, number]; point: Pt;
  parcelles: Parcelle[]; contour: Pt[]; voisins: Pt[][]; batiments: Pt[][];
};
export type TypeOuvrage = 'pergola' | 'carport' | 'abri' | 'clim' | 'pac';
export type Face = 'avant' | 'arriere' | 'gauche' | 'droite';
/** `pignon` : pointe en façade avant. `deux_pans` : pointes sur les côtés. `un_pan` : le haut est à l'arrière. */
export type ToitAbri = 'un_pan' | 'deux_pans' | 'pignon' | 'plat';
export type Ouvrage = {
  type: TypeOuvrage; pose: 'accole' | 'isole'; largeur: number; profondeur: number;
  /** Pergola : au mur et côté jardin. Abri : haut et bas du toit. Groupe : hauteur du groupe. 0 : pas encore saisie. */
  hauteurMur: number; hauteurJardin: number; poteaux: number;
  structure: string; teinte: string; couverture: string;
  toit: ToitAbri; ouvertures: (Ouverture & { face: Face })[];
  /** Clim et pompe à chaleur. `pied` : du sol au bas du groupe. `ecart` : du mur au groupe. */
  fixation: 'mur' | 'sol'; pied: number; ecart: number; habillage: string;
};
export const SANS_OBJET: Pick<Ouvrage, 'toit' | 'ouvertures' | 'fixation' | 'pied' | 'ecart' | 'habillage'> = { toit: 'plat', ouvertures: [], fixation: 'mur', pied: 0, ecart: 0, habillage: '' };
export type Implantation = { mur: number; decalage: number; centre: Pt; angle: number };
export type Ouverture = { nature: 'porte' | 'fenetre'; x: number; allege: number; largeur: number; hauteur: number };
export type Toit = 'egout' | 'pignon' | 'quatre_pans' | 'plat';
export type Facade = { hauteurEgout: number; hauteurFaitage: number; toit: Toit; ouvertures: Ouverture[]; materiaux: string; confirmee: boolean };
export type Declarant = {
  nom: string; prenom: string; naissance: string; communeNaissance: string; departementNaissance: string; paysNaissance: string;
  numero: string; voie: string; codePostal: string; commune: string; telephone: string; email: string; accordEmail: boolean;
  residence: '' | 'principale' | 'secondaire'; empriseExistante: string; plancherExistant: string; plancherCree: string;
};
/** L'emplacement du futur ouvrage, la maison de près, la rue de loin. */
export type Role = 'emplacement' | 'maison' | 'rue';
/** `image` : JPEG sans métadonnées. `focale` : en mm équivalent 24 × 36. `position` et `direction` : sur le plan, à la main ou lues dans la photo. */
export type Photo = { image: string; l: number; h: number; focale: number | null; position: Pt | null; direction: number | null };
export const SANS_PHOTO: Record<Role, Photo | null> = { emplacement: null, maison: null, rue: null };
export type Arbre = { position: Pt; garde: boolean };
/** `reference` : une ouverture du mur (son numéro), le mur entier, ou quatre repères au sol vus du côté `cote`. `points` : en fraction de la photo. */
export type ImageProjet = { reference: number | 'mur' | 'sol'; cote: Face; points: Pt[]; couleur: string; validee: boolean };
export type Mandataire = { nom: string; representant: string; adresse: string };
export type Dossier = {
  terrain: Terrain; maison: number | null; ouvrage: Ouvrage; implantation: Implantation;
  /** Mesures faites sur place, en cm. Clé : numéro de la limite. */
  mesures: Record<number, number>; mesureMaison: number | null;
  /** Vraies longueurs des murs, en cm. Clé : numéro du mur. */
  longueursMurs: Record<number, number>;
  facade: Facade; declarant: Declarant; poseur: string; date: string; fictif: boolean;
  mandat: Mandataire | null;
  photos: Record<Role, Photo | null>; arbres: Arbre[]; image: ImageProjet | null;
  /** Rempli seulement quand le client signe à l'écran. Vide : à signer sur papier. */
  lieuSignature: string;
};

/** 575 → « 5,75 m » */
export const metres = (cm: number) => `${(Math.round(cm) / 100).toFixed(2).replace('.', ',')} m`;
/** 120000 cm² → « 12,00 » */
export const m2 = (cm2: number) => (Math.round(cm2 / 100) / 100).toFixed(2).replace('.', ',');

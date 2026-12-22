import type { Pt } from './geometrie';

/** Toutes les longueurs sont en centimètres entiers. Les contours sont en Lambert-93, décalés de `origine` (en mètres). */
export type Parcelle = { prefixe: string; section: string; numero: string; contenance: number };
export type Terrain = {
  adresse: { numero: string; voie: string; codePostal: string; commune: string };
  insee: string; origine: [number, number]; point: Pt;
  parcelles: Parcelle[]; contour: Pt[]; voisins: Pt[][]; batiments: Pt[][];
};
export type TypeOuvrage = 'pergola' | 'carport';
export type Ouvrage = {
  type: TypeOuvrage; pose: 'accole' | 'isole'; largeur: number; profondeur: number;
  hauteurMur: number; hauteurJardin: number; poteaux: number;
  structure: string; teinte: string; couverture: string;
};
export type Implantation = { mur: number; decalage: number; centre: Pt; angle: number };
export type Ouverture = { nature: 'porte' | 'fenetre'; x: number; allege: number; largeur: number; hauteur: number };
export type Toit = 'egout' | 'pignon' | 'quatre_pans' | 'plat';
export type Facade = { hauteurEgout: number; hauteurFaitage: number; toit: Toit; ouvertures: Ouverture[]; materiaux: string; confirmee: boolean };
export type Declarant = {
  nom: string; prenom: string; naissance: string; communeNaissance: string; departementNaissance: string; paysNaissance: string;
  numero: string; voie: string; codePostal: string; commune: string; telephone: string; email: string; accordEmail: boolean;
  residence: '' | 'principale' | 'secondaire'; empriseExistante: string;
};
export type Dossier = {
  terrain: Terrain; maison: number | null; ouvrage: Ouvrage; implantation: Implantation;
  /** Mesures faites sur place, en cm. Clé : numéro de la limite. */
  mesures: Record<number, number>; mesureMaison: number | null;
  /** Vraies longueurs des murs, en cm. Clé : numéro du mur. */
  longueursMurs: Record<number, number>;
  facade: Facade; declarant: Declarant; poseur: string; date: string; fictif: boolean;
};

export const NOMS: Record<TypeOuvrage, string> = { pergola: 'Pergola', carport: 'Carport' };
/** 575 → « 5,75 m » */
export const metres = (cm: number) => `${(Math.round(cm) / 100).toFixed(2).replace('.', ',')} m`;
/** 120000 cm² → « 12,00 » */
export const m2 = (cm2: number) => (Math.round(cm2 / 100) / 100).toFixed(2).replace('.', ',');

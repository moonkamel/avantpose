import type { Dossier } from '@/moteur/dossier';
import { dossierFictif } from './pergola';

/** Même terrain fictif. Carport de 3,00 × 5,00 m, à 2 m de la maison et à 3 m du voisin. */
export const carportFictif = (modif: (d: Dossier) => void = () => {}) => dossierFictif((d) => {
  Object.assign(d.ouvrage, { type: 'carport', pose: 'isole', largeur: 300, profondeur: 500, hauteurMur: 260, hauteurJardin: 240, poteaux: 2, structure: 'Aluminium', couverture: 'bac acier gris' });
  d.implantation = { mur: 0, decalage: 100, centre: [1550, 1050], angle: 0 };
  d.mesures = { 1: 300, 0: 800 }; d.mesureMaison = 200;
  modif(d);
});

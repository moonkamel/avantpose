import type { Dossier } from '@/moteur/dossier';
import { dossierFictif } from './pergola';

/** Même terrain fictif. Abri de 3,00 × 2,50 m au fond du jardin, porte au sud. */
export const abriFictif = (modif: (d: Dossier) => void = () => {}) => dossierFictif((d) => {
  Object.assign(d.ouvrage, { type: 'abri', pose: 'isole', largeur: 300, profondeur: 250, hauteurMur: 240, hauteurJardin: 200, toit: 'pignon', structure: 'Bois', teinte: 'lasuré chêne clair', couverture: 'bac acier brun', poteaux: 0,
    ouvertures: [{ face: 'avant', nature: 'porte', x: 105, allege: 0, largeur: 90, hauteur: 190 }] });
  d.implantation = { mur: 0, decalage: 100, centre: [1500, 475], angle: 0 };
  d.mesures = { 1: 350, 0: 350 }; d.mesureMaison = 900; d.declarant.plancherCree = '6,80';
  modif(d);
});

import type { Dossier } from '@/moteur/dossier';
import { dossierFictif } from './pergola';

/** Même terrain fictif. Groupe de climatisation fixé sur la façade sud. */
export const climFictive = (modif: (d: Dossier) => void = () => {}) => dossierFictif((d) => {
  Object.assign(d.ouvrage, { type: 'clim', pose: 'accole', largeur: 80, profondeur: 35, hauteurMur: 60, hauteurJardin: 60, fixation: 'mur', pied: 230, ecart: 0, habillage: 'cache en aluminium', teinte: 'ton pierre', structure: '', couverture: '', poteaux: 0 });
  d.implantation.decalage = 550; d.mesures = { 1: 870 };
  modif(d);
});

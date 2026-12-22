import { m2, metres, type Dossier, type Ouvrage, type ToitAbri, type TypeOuvrage } from './dossier';
import type { Implante } from './implantation';

/** Les mots et les hauteurs propres à chaque ouvrage, pour les plans, le Cerfa et la notice. */
export const NOMS: Record<TypeOuvrage, string> = { pergola: 'Pergola', carport: 'Carport', abri: 'Abri de jardin', clim: 'Groupe de climatisation', pac: 'Pompe à chaleur' };
export const TOITS: Record<ToitAbri, string> = { un_pan: 'toit à un pan', deux_pans: 'toit à deux pans', pignon: 'toit à deux pans', plat: 'toit plat' };
type Mots = Pick<Ouvrage, 'type'>;
export const estGroupe = (o: Mots) => o.type === 'clim' || o.type === 'pac';
const e = (o: Mots) => (o.type === 'pergola' || o.type === 'pac' ? 'e' : '');
const bas = (o: Mots) => NOMS[o.type].toLowerCase();
export const projete = (o: Mots) => `${NOMS[o.type]} projeté${e(o)}`;
/** Du sol au point le plus haut. */
export const sommet = (o: Ouvrage) => (estGroupe(o) ? o.pied + o.hauteurMur : Math.max(o.hauteurMur, o.hauteurJardin));
export function texteHauteur(o: Ouvrage): string[] {
  if (!o.hauteurMur) return ['hauteur à préciser'];
  if (!estGroupe(o)) return [`hauteur ${metres(sommet(o))}`];
  return [`hauteur ${metres(o.hauteurMur)}`, o.fixation === 'sol' ? 'au sol' : o.pied ? `à ${metres(o.pied)} du sol` : 'hauteur de pose à préciser'];
}
// Le nombre saisi est celui de la façade : un ouvrage isolé a aussi une rangée arrière.
const mots = (...m: string[]) => m.map((x) => x.trim()).filter(Boolean).join(' ') || 'à préciser';
export function materiaux(o: Ouvrage): string[] {
  if (estGroupe(o)) return [`Habillage : ${o.habillage || 'à préciser'}`, `Teinte : ${o.teinte || 'à préciser'}`];
  const s = mots(o.structure.toLowerCase(), o.teinte), c = `Couverture : ${o.couverture || 'à préciser'}`;
  return o.type === 'abri' ? [`Murs : ${s}`, `${c}, ${TOITS[o.toit]}`] : [`Structure : ${s}, ${o.poteaux * (o.pose === 'isole' ? 2 : 1)} poteaux`, c];
}
export const typeTravaux = (o: Ouvrage) => (o.type === 'clim' || o.type === 'pac'
  ? `${o.type === 'clim' ? 'Climatisation' : 'Pompe à chaleur'}, groupe extérieur ${o.fixation === 'mur' ? 'en façade' : 'au sol'}`
  : `${NOMS[o.type]} ${o.pose === 'accole' ? 'accolé' : 'isolé'}${e(o)}`);
export function emplacement(o: Ouvrage, im: Implante): string {
  if (!im.mur) return `isolé${e(o)} dans le jardin`;
  if (!estGroupe(o)) return `accolé${e(o)} à la façade ${im.mur.orientation} de la maison`;
  return o.fixation === 'mur' ? `fixé${e(o)} sur la façade ${im.mur.orientation} de la maison` : `posé${e(o)} au sol, devant la façade ${im.mur.orientation} de la maison`;
}
export const dimensions = (o: Ouvrage) => `${o.type === 'abri' ? 'Longueur' : 'Largeur'} ${metres(o.largeur)}, ${o.type === 'abri' || estGroupe(o) ? 'profondeur' : 'avancée'} ${metres(o.profondeur)}, ${texteHauteur(o).join(', ')}`
  + (o.type === 'abri' && o.hauteurJardin && o.hauteurJardin !== o.hauteurMur ? `, bas du toit à ${metres(o.hauteurJardin)}` : '');
export const description = ({ ouvrage: o }: Dossier, im: Implante) =>
  `Pose d'${e(o) ? 'une' : 'un'} ${bas(o)} ${emplacement(o, im)}.\n${dimensions(o)}. ${materiaux(o).join('. ')}.${estGroupe(o) ? '' : ` Emprise au sol créée : ${m2(im.empriseCm2)} m².`}`;

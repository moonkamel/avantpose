import donnees from './regles.json';

export type Projet =
  | { type: 'pergola' | 'carport' | 'abri'; pose: 'accole' | 'isole'; largeur: number; profondeur: number }
  | { type: 'clim'; aspectModifie: boolean }
  | { type: 'pac'; visible: boolean };

type Panne = { etat: 'panne' };
export type CodeSecteur = 'AC1' | 'AC2' | 'AC3' | 'AC4';
export type Contexte = {
  insee: string;
  secteurs: Record<CodeSecteur, { etat: 'ok'; noms: string[] } | Panne>;
  zone: { etat: 'ok'; libelles: string[]; sansPlu: boolean } | Panne;
  monuments: { etat: 'ok'; plusProcheM: number | null; sansPosition: number } | Panne;
  verifieALaMain?: boolean;
};
export type Issue = 'aucune' | 'declaration' | 'hors_offre' | 'controle_manuel';
export type Resultat = { issue: Issue; motifs: string[]; avertissements: string[]; source: string; verifieLe: string };
type Regle = { id: string; types: string[]; pose?: string; jusqua?: keyof typeof donnees.seuils; si?: string; issue: Issue; texte: string; source: string; verifieLe: string };

export const regles = donnees as { seuils: typeof donnees.seuils; regles: Regle[] };
export const NOMS_SECTEURS: Record<CodeSecteur, string> = {
  AC1: 'abords de monument historique', AC2: 'site classé ou inscrit', AC3: 'réserve naturelle', AC4: 'site patrimonial remarquable',
};
const CODES = Object.keys(NOMS_SECTEURS) as CodeSecteur[];

function regleDeBase(projet: Projet): Regle {
  const r = regles.regles.find((r) =>
    r.types.includes(projet.type)
    && (!r.pose || ('pose' in projet && projet.pose === r.pose))
    && (!r.jusqua || ('largeur' in projet && projet.largeur * projet.profondeur <= regles.seuils[r.jusqua]))
    && (!r.si || (projet as Record<string, unknown>)[r.si] === true));
  if (!r) throw new Error('Aucune règle ne couvre ce projet');
  return r;
}

export function evaluer(projet: Projet, contexte: Contexte): Resultat {
  const base = regleDeBase(projet);
  const { zone, monuments, secteurs } = contexte;
  const avertissements: string[] = [];
  if (zone.etat === 'ok' && !zone.sansPlu && !zone.libelles.length) avertissements.push('PLU : zone non publiée, à vérifier en mairie.');
  const rendre = (issue: Issue, motifs: string[]): Resultat => ({ issue, motifs, avertissements, source: base.source, verifieLe: base.verifieLe });

  const refus: string[] = [];
  if (/^9[78]/.test(contexte.insee)) refus.push('Nous couvrons seulement la métropole.');
  for (const c of CODES) { const s = secteurs[c]; if (s.etat === 'ok' && s.noms.length) refus.push(`Secteur protégé : ${NOMS_SECTEURS[c]} (${s.noms.join(', ')}).`); }
  if (base.issue === 'hors_offre') refus.push(base.texte);
  if (refus.length) return rendre('hors_offre', refus);

  const doutes: string[] = [];
  for (const c of CODES) if (secteurs[c].etat === 'panne') doutes.push(`Contrôle impossible pour le moment : ${NOMS_SECTEURS[c]}.`);
  if (zone.etat === 'panne') doutes.push('Contrôle impossible pour le moment : zone du PLU.');
  if (monuments.etat === 'panne') doutes.push('Contrôle impossible pour le moment : liste des monuments historiques.');
  else {
    if (monuments.plusProcheM !== null && monuments.plusProcheM <= regles.seuils.rayonMonumentM) doutes.push(`Un monument historique est à environ ${Math.round(monuments.plusProcheM)} m.`);
    if (monuments.sansPosition) doutes.push('Un monument historique de la commune n’a pas de position connue.');
  }
  if (doutes.length && !contexte.verifieALaMain) return rendre('controle_manuel', doutes);
  return rendre(base.issue, [base.texte]);
}

/** Ni en limite, ni à 3 m : on avertit, sans bloquer (F36773). */
export const reculADouter = (distanceCm: number) => distanceCm > 0 && distanceCm < regles.seuils.reculCm;

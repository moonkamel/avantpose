import donnees from './regles.json';

export const delais = donnees.delais;
export type Quoi = 'depot' | 'piece' | 'complement' | 'accord' | 'refus' | 'abandon';
/** Une étape saisie par l'utilisateur. `le` : AAAA-MM-JJ. */
export type Evenement = { quoi: Quoi; le: string };
export type Avant = 'brouillon' | 'a_signer' | 'pret';
export type Statut = Avant | 'depose' | 'piece_demandee' | 'accorde' | 'refuse' | 'abandonne';
export const NOMS_STATUTS: Record<Statut, string> = { brouillon: 'Brouillon', a_signer: 'À signer', pret: 'Prêt', depose: 'Déposé', piece_demandee: 'Pièce demandée', accorde: 'Accordé', refuse: 'Refusé', abandonne: 'Abandonné' };
export const NOMS_ETAPES: Record<Quoi, string> = { depot: 'Dossier déposé', piece: 'Pièce demandée par la mairie', complement: 'Compléments envoyés', accord: 'Accord reçu', refus: 'Refus reçu', abandon: 'Projet abandonné' };

const APRES: Record<Quoi, Statut> = { depot: 'depose', piece: 'piece_demandee', complement: 'depose', accord: 'accorde', refus: 'refuse', abandon: 'abandonne' };
/** Seule une étape saisie change le statut. Le temps qui passe, jamais. */
export const statut = (e: Evenement[], avant: Avant): Statut => (e.length ? APRES[e.at(-1)!.quoi] : avant);
const SUITE: Record<Statut, Quoi[]> = { brouillon: ['abandon'], a_signer: ['depot', 'abandon'], pret: ['depot', 'abandon'], depose: ['piece', 'accord', 'refus', 'abandon'], piece_demandee: ['complement', 'refus', 'abandon'], accorde: [], refuse: [], abandonne: [] };
/** Des compléments ne partent pas tant que la correction est incomplète. */
export const possibles = (e: Evenement[], avant: Avant): Quoi[] => SUITE[statut(e, avant)].filter((q) => q !== 'complement' || avant !== 'brouillon');

const jour = (s: string) => { const [a, m, j] = s.split('-').map(Number); return new Date(Date.UTC(a, m - 1, j)); }, texte = (d: Date) => d.toISOString().slice(0, 10);
const reelle = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(+jour(s)) && texte(jour(s)) === s;
export function avancer(e: Evenement[], avant: Avant, x: Evenement, aujourdhui: string): Evenement[] {
  if (!possibles(e, avant).includes(x.quoi)) throw new Error('Cette étape n’est pas possible maintenant.');
  if (!reelle(x.le)) throw new Error('Cette date n’existe pas.');
  if (x.le > aujourdhui) throw new Error('Cette date est dans le futur.');
  if (e.length && x.le < e.at(-1)!.le) throw new Error('Cette date est avant l’étape précédente.');
  return [...e, x];
}
/** De date à date. Si le mois est trop court, son dernier jour. */
export function ajouterMois(s: string, n: number): string {
  const d = jour(s), fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)); return texte(new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth(), Math.min(d.getUTCDate(), fin.getUTCDate()))));
}
export type Echeance = { cle: keyof typeof delais; date: string; titre: string; texte: string; source: string };
/** La prochaine date à surveiller, d'après la dernière étape. */
export function echeance(e: Evenement[], aujourdhui?: string): Echeance | null {
  const d = e.at(-1), cle = d && ({ depot: 'reponse', complement: 'reponse', piece: 'complement', accord: 'validite', refus: null, abandon: null } as const)[d.quoi]; if (!d || !cle) return null;
  const date = ajouterMois(d.le, delais[cle].mois), passe = !!aujourdhui && aujourdhui > date;
  const [titre, dit] = {
    reponse: ['Réponse de la mairie', passe ? 'Délai passé, vérifiez auprès de la mairie. Vous pouvez lui demander un certificat de non-opposition.' : 'La mairie a en principe un mois, à partir d’un dossier complet, pour répondre ou demander une pièce. Elle peut annoncer un délai plus long.'],
    complement: ['Dernier jour pour compléter', passe ? 'Délai passé : la demande est en principe rejetée. Vérifiez auprès de la mairie.' : 'Vous avez trois mois pour envoyer les pièces demandées. Sans elles, la demande est rejetée.'],
    validite: ['Fin de validité', passe ? 'La durée de validité est passée. Si les travaux n’ont pas commencé, vérifiez auprès de la mairie.' : 'Commencez les travaux avant cette date, et ne les arrêtez pas plus d’un an.'],
  }[cle] as [string, string];
  return { cle, date, titre, texte: dit, source: delais[cle].source };
}
/** Trois jours avant et le jour même. */
export const rappels = (date: string): string[] => { const d = jour(date); d.setUTCDate(d.getUTCDate() - 3); return [texte(d), date]; };
/** 8 h à Paris ce jour-là, quel que soit le fuseau du serveur. */
export function instantRappel(date: string, heure = 8): string {
  const d = jour(date); d.setUTCHours(heure); const paris = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(d); d.setUTCHours(heure - (paris - heure)); return d.toISOString();
}
/** Un dossier compte une fois, au jour de son premier PDF final. */
export const compterMois = (f: { compteLe: string | null }[], aujourdhui: string): number => f.filter((x) => x.compteLe?.slice(0, 7) === aujourdhui.slice(0, 7)).length;

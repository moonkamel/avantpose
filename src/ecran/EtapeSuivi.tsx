'use client';
import { useEffect, useState } from 'react';
import { avancer, echeance, NOMS_ETAPES, NOMS_STATUTS, possibles, rappels, statut, type Quoi } from '@/moteur/suivi';
import { Texte } from './champs';
import { Etape } from './Etape';
import { dateFr } from './Liste';
import type { Fiche } from './memoire';

const DATES: Record<Quoi, string> = { depot: 'Date du dépôt', piece: 'Date de réception de la demande', complement: 'Date d’envoi', accord: 'Date de réception', refus: 'Date de réception', abandon: 'Date de l’abandon' };
/** Seul l'utilisateur fait avancer le dossier. */
export function EtapeSuivi({ f, majFiche, jour, n }: { f: Fiche; majFiche: (m: Partial<Fiche>) => void; jour: string; n?: number }) {
  const [quoi, setQuoi] = useState<Quoi | null>(null), [le, setLe] = useState(jour), [erreur, setErreur] = useState(''), s = statut(f.evenements, f.avancement), x = echeance(f.evenements, jour), choix = possibles(f.evenements, f.avancement);
  useEffect(() => { setQuoi(null); setErreur(''); }, [f.evenements.length]);
  const enregistrer = () => { try { majFiche({ evenements: avancer(f.evenements, f.avancement, { quoi: quoi!, le }, jour), ...(quoi === 'complement' ? { correction: false } : {}) }); } catch (e) { setErreur((e as Error).message); } };
  return <Etape n={n} titre="Le suivi">
    <p className="mb-3">Statut : <b className="rounded-full bg-metre px-3 text-noir" data-statut>{NOMS_STATUTS[s]}</b></p>
    {!!f.evenements.length && <><Texte libelle="Numéro du dossier en mairie" valeur={f.numero} change={(numero) => majFiche({ numero })} maxLength={40} aide="Il figure sur le récépissé" />
      <ol className="my-4 border-l-4 border-noir pl-4 grid gap-2" data-etapes>{f.evenements.map((e, i) => <li key={i}><b>{dateFr(e.le)}</b> {NOMS_ETAPES[e.quoi]}</li>)}</ol></>}
    {x && <div className={`note ${jour > x.date ? 'attention' : ''}`} data-echeance><p className="font-bold text-[20px] text-noir">{x.titre} : {dateFr(x.date)}</p><p>{x.texte}</p>
      {jour <= x.date && <p className="mt-2">À surveiller le {rappels(x.date).filter((r) => r >= jour).map(dateFr).join(' et le ')}. L’application n’envoie pas encore de rappel.</p>}
      <p className="text-[15px] mt-2"><a className="underline" href={x.source}>Source : service-public.gouv.fr</a></p></div>}
    {s === 'piece_demandee' && <p className="note">Pour changer une cote ou une pièce, touchez « Corriger ce dossier » en haut de la page.{f.correction && f.avancement === 'brouillon' ? ' La correction en cours est incomplète.' : ''}</p>}
    {s === 'accorde' && <p className="note">Affichez l’autorisation sur le terrain, sur un panneau de plus de 80 cm, visible de la rue, pendant tout le chantier. À la fin des travaux, envoyez à la mairie la <a className="underline" href="https://www.service-public.gouv.fr/particuliers/vosdroits/F1997">déclaration d’achèvement</a>.</p>}
    {s === 'refuse' && <p className="note">Lisez les motifs du refus et parlez-en avec la mairie. Vos recours sont expliqués sur <a className="underline" href="https://www.service-public.gouv.fr/particuliers/vosdroits/F17578">service-public.gouv.fr</a>.</p>}
    {!!choix.length && <><p className="font-bold mb-2">{f.evenements.length ? 'Que s’est-il passé depuis ?' : 'Le dossier est parti en mairie ?'}</p>
      <div className="flex flex-wrap gap-2">{choix.map((q) => <button key={q} type="button" className={`bouton ${quoi === q ? '' : 'clair'}`} aria-pressed={quoi === q} onClick={() => { setQuoi(q); setLe(jour); setErreur(''); }}>{NOMS_ETAPES[q]}</button>)}</div></>}
    {quoi && <div className="note"><label className="block font-bold">{DATES[quoi]}<input type="date" value={le} max={jour} onChange={(e) => setLe(e.target.value)} /></label>
      {quoi === 'accord' && <p className="mt-2">Seulement si vous avez reçu un document de la mairie : arrêté ou certificat de non-opposition.</p>}
      <p role="alert">{erreur}</p><button type="button" className="bouton mt-3" onClick={enregistrer}>Enregistrer</button></div>}
    {!!f.evenements.length && <button type="button" className="bouton clair mt-5" onClick={() => { if (confirm('Annuler la dernière étape ?')) majFiche({ evenements: f.evenements.slice(0, -1) }); }}>Annuler la dernière étape</button>}
  </Etape>;
}

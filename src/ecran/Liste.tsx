import { compterMois, echeance, NOMS_STATUTS, statut } from '@/moteur/suivi';
import { finDeVie, type Fiche } from './memoire';

export const PROJETS = { pergola: 'Pergola', carport: 'Carport', abri: 'Abri de jardin', clim: 'Climatisation', pac: 'Pompe à chaleur' } as const;
export const dateFr = (s: string) => s.split('-').reverse().join('/');
export function Liste({ fiches, jour, nouveau }: { fiches: Fiche[]; jour: string; nouveau: () => void }) {
  const n = compterMois(fiches, jour);
  return <>
    <h1 className="text-[clamp(40px,11vw,64px)] mb-4">Mes dossiers</h1>
    <button type="button" className="bouton w-full sm:w-auto" onClick={nouveau}>Nouveau dossier</button>
    {n > 0 && <p className="mt-3">Dossiers terminés ce mois-ci : <b>{n}</b></p>}
    <ul className="my-6 grid gap-4">{fiches.map((f) => {
      const s = statut(f.evenements, f.avancement), x = echeance(f.evenements, jour), retard = !!x && jour > x.date, fin = finDeVie(f);
      return <li key={f.id}><a href={`#dossier=${f.id}`} className={`note !my-0 block no-underline text-texte hover:border-noir ${retard ? 'attention' : ''}`} data-fiche>
        <span className="flex flex-wrap items-start justify-between gap-2"><b className="text-[20px] text-noir break-words min-w-0">{f.client || 'Client à renseigner'}</b><span className="rounded-full bg-metre px-3 font-bold text-[15px] text-noir">{NOMS_STATUTS[s]}</span></span>
        <span className="block">{[f.projet && PROJETS[f.projet], f.commune].filter(Boolean).join(', ') || 'Projet à renseigner'}{f.numero && `, n° ${f.numero}`}</span>
        {x && <span className="block mt-2"><b>{x.titre} : {dateFr(x.date)}</b>{retard && <span className="block">{x.texte}</span>}</span>}
        {fin && <span className="block text-[15px] mt-2">S’efface le {new Date(fin).toLocaleDateString('fr-FR')} sans modification.</span>}
      </a></li>; })}</ul>
    <p className="note">Vos dossiers sont sur cet appareil seulement. Si vous le perdez, ou si le navigateur efface ses données, ils sont perdus. Gardez une copie de vos PDF.</p>
  </>;
}

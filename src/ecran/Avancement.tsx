'use client';
import { useEffect, useState } from 'react';

type Repere = { id: string; titre: string; n: string };
const lire = (): Repere[] => [...document.querySelectorAll<HTMLElement>('section.etape[data-n]')].map((s) => ({ id: s.querySelector('h2')!.id, titre: s.dataset.titre!, n: s.dataset.n! }));
/** Barre fixe en haut de l'écran : où j'en suis, et un accès direct à chaque étape. */
export function Avancement({ total }: { total: number }) {
  const [etapes, setEtapes] = useState<Repere[]>([]), [ici, setIci] = useState(0), [ouvert, setOuvert] = useState(false);
  useEffect(() => {
    let attente = 0;
    const voir = () => { attente = 0; const l = lire(); setEtapes((a) => (JSON.stringify(a) === JSON.stringify(l) ? a : l)); const bas = innerHeight * 0.4; let k = 0; l.forEach((e, i) => { if (document.getElementById(e.id)!.getBoundingClientRect().top < bas) k = i; }); setIci(k); };
    const plusTard = () => { attente ||= requestAnimationFrame(voir); };
    voir(); const o = new MutationObserver(plusTard); o.observe(document.querySelector('main')!, { childList: true, subtree: true });
    addEventListener('scroll', plusTard, { passive: true }); addEventListener('resize', plusTard);
    return () => { o.disconnect(); cancelAnimationFrame(attente); removeEventListener('scroll', plusTard); removeEventListener('resize', plusTard); };
  }, []);
  const e = etapes[Math.min(ici, etapes.length - 1)]; if (!e) return null;
  const aller = (id: string) => { setOuvert(false); const h = document.getElementById(id)!; h.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); };
  return <nav className="avancement" aria-label="Étapes du dossier" onKeyDown={(x) => { if (x.key === 'Escape') setOuvert(false); }}>
    <button type="button" aria-expanded={ouvert} aria-controls="etapes-liste" onClick={() => setOuvert(!ouvert)}>
      <span className="min-w-0 truncate"><b>Étape {e.n}</b> sur {total} : {e.titre}</span>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className={ouvert ? 'rotate-180' : ''}><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    <div className="jauge" aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, Number(e.n) / total)})` }} /></div>
    {ouvert && <ol id="etapes-liste">{etapes.map((x) => <li key={x.id}><button type="button" aria-current={x.id === e.id ? 'step' : undefined} onClick={() => aller(x.id)}><span>{x.n}</span>{x.titre}</button></li>)}</ol>}
  </nav>;
}

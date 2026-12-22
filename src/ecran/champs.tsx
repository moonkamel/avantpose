'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { lireCote } from '@/moteur/brouillon';
import { Icone } from './icones';

const enTexte = (v: number | null) => (v === null ? '' : (v / 100).toFixed(2).replace('.', ','));
/** Une longueur en mètres. La valeur n'est transmise que si elle est lisible. */
export function Cote({ libelle, valeur, change, aide }: { libelle: string; valeur: number | null; change: (v: number | null) => void; aide?: string }) {
  const id = useId(), [s, setS] = useState(enTexte(valeur)), dernier = useRef(valeur);
  useEffect(() => { if (valeur !== dernier.current) { dernier.current = valeur; setS(enTexte(valeur)); } }, [valeur]);
  const faux = s.trim() !== '' && lireCote(s) === null;
  return <div>
    <label htmlFor={id} className="block font-bold">{libelle}</label>
    <div className="cote-unite"><input id={id} inputMode="decimal" autoComplete="off" value={s} aria-invalid={faux} aria-describedby={`${id}-a`} onChange={(e) => { setS(e.target.value); const v = lireCote(e.target.value); dernier.current = v; change(v); }} onBlur={() => { if (!faux) setS(enTexte(lireCote(s))); }} /><i>m</i></div>
    <p id={`${id}-a`} className="text-[15px]">{faux ? 'Écrivez un nombre de mètres, par exemple 4,50.' : aide}</p>
  </div>;
}
export function Texte({ libelle, valeur, change, aide, ...reste }: { libelle: string; valeur: string; change: (v: string) => void; aide?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const id = useId();
  return <div><label htmlFor={id} className="block font-bold">{libelle}</label><input {...reste} id={id} value={valeur} onChange={(e) => change(e.target.value)} />{aide && <p className="text-[15px]">{aide}</p>}</div>;
}
export function Choix<T extends string | boolean>({ libelle, valeur, options, change, dessins }: { libelle: string; valeur: T | null; options: [T, string][]; change: (v: T) => void; dessins?: boolean }) {
  const nom = useId();
  return <fieldset className="mb-5"><legend className="font-bold mb-2">{libelle}</legend><div className={dessins ? 'choix dessins' : 'choix'}>{options.map(([v, t]) => <label key={String(v)}><input type="radio" name={nom} checked={valeur === v} onChange={() => change(v)} /><span>{dessins && <Icone nom={String(v)} />}{t}</span></label>)}</div></fieldset>;
}
export function Case({ libelle, valeur, change }: { libelle: string; valeur: boolean; change: (v: boolean) => void }) {
  return <label className="flex gap-3 items-center min-h-12 cursor-pointer"><input type="checkbox" className="shrink-0 accent-black" style={{ width: 28, minHeight: 28, margin: 0 }} checked={valeur} onChange={(e) => change(e.target.checked)} /><span>{libelle}</span></label>;
}

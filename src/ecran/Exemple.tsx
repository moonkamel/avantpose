import type { Metadata } from 'next';
import Image from 'next/image';
import { EXEMPLES } from '@/exemple/pages';

export const metaExemple = (nom: keyof typeof EXEMPLES): Metadata => ({ title: EXEMPLES[nom].titre, description: EXEMPLES[nom].description, robots: { index: false, follow: false } });
const PORTRAIT = ['Notice', 'Mandat'];
export function Exemple({ nom }: { nom: keyof typeof EXEMPLES }) {
  const x = EXEMPLES[nom], src = (n: number) => `/exemple-${nom}/page-${n}.png`;
  return <main className="mx-auto max-w-[1000px] px-4 pb-24">
    <p className="font-titre text-[32px] leading-none text-noir py-4">Préalable</p>
    <h1 className="text-[clamp(38px,8vw,64px)] mb-4">{x.titre}</h1>
    <p className="note attention font-bold">Exemple fictif : la personne, le terrain et l’adresse sont inventés.</p>
    <p className="max-w-[62ch] mb-5">{x.intro}</p>
    <a className="bouton" href={`/exemple-${nom}/exemple-${nom}.pdf`}>Ouvrir l’exemple en PDF</a>
    <section className="etape mt-10"><h2>Les pièces</h2>{x.plans.map(([n, t, s]) => { const p = PORTRAIT.includes(t); return <figure key={n} className={`mb-10 ${p ? 'max-w-[620px]' : ''}`}><Image className="w-full h-auto rounded-[14px] border border-bord" src={src(n)} width={p ? 910 : 1287} height={p ? 1287 : 910} alt={`${t}, exemple fictif`} /><figcaption className="mt-2"><b>{t}.</b> {s}</figcaption></figure>; })}</section>
    <section className="etape"><h2>Le Cerfa 16702*03</h2><div className="grid sm:grid-cols-2 gap-6">{x.cerfa.map(([n, t]) => <figure key={n}><Image className="w-full h-auto rounded-[14px] border border-bord" src={src(n)} width={910} height={1287} alt={`Cerfa rempli, ${t.toLowerCase()}, exemple fictif`} /><figcaption className="mt-2 font-bold">{t}</figcaption></figure>)}</div></section>
  </main>;
}

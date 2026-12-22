import type { Metadata } from 'next';
import Image from 'next/image';
export const metadata: Metadata = { title: 'Exemple de dossier de déclaration préalable pour une pergola', description: 'Toutes les pièces d’une déclaration préalable pour une pergola de 12 m² accolée à une maison, en images et en PDF. Exemple fictif.', robots: { index: false, follow: false } };
const PLANS = [
  [21, 'DPC1, plan de situation', 'Il montre où se trouve le terrain dans la commune. Dans un vrai dossier, le fond est la carte de l’IGN.'],
  [22, 'DPC2, plan de masse', 'Le terrain vu du dessus. L’existant est en noir, le projet en rouge, avec ses dimensions et ses distances aux deux limites les plus proches.'],
  [23, 'DPC4, façades avant et après', 'Le mur concerné avant et après les travaux, avec les hauteurs, les matériaux et la teinte.'],
] as const;
const CERFA = [[4, 'Le déclarant'], [5, 'Le terrain'], [6, 'Les travaux'], [7, 'L’emprise au sol'], [13, 'Le bordereau des pièces'], [14, 'Le bordereau, suite']] as const;
export default function Page() {
  return <main className="mx-auto max-w-[1000px] px-4 pb-24">
    <p className="font-titre text-[32px] leading-none text-noir py-4">Avant-Pose</p>
    <h1 className="text-[clamp(38px,8vw,64px)] mb-4">Exemple de déclaration préalable pour une pergola</h1>
    <p className="note attention font-bold">Exemple fictif : la personne, le terrain et l’adresse sont inventés.</p>
    <p className="max-w-[62ch] mb-5">Une pergola en aluminium de 4 m sur 3 m, contre une maison. Elle fait 12 m² : il faut une déclaration préalable, car l’aspect de la maison change. Voici les pièces produites par Avant-Pose. Un vrai dossier contient aussi l’image du projet et deux photos. La mairie décide.</p>
    <a className="bouton" href="/exemple-pergola/exemple-pergola.pdf">Ouvrir l’exemple en PDF</a>
    <section className="etape mt-10"><h2>Les plans</h2>{PLANS.map(([n, t, x]) => <figure key={n} className="mb-10"><Image className="w-full h-auto border-2 border-noir" src={`/exemple-pergola/page-${n}.png`} width={1287} height={910} alt={`${t}, exemple fictif`} /><figcaption className="mt-2"><b>{t}.</b> {x}</figcaption></figure>)}</section>
    <section className="etape"><h2>Le Cerfa 16702*03</h2><div className="grid sm:grid-cols-2 gap-6">{CERFA.map(([n, t]) => <figure key={n}><Image className="w-full h-auto border-2 border-noir" src={`/exemple-pergola/page-${n}.png`} width={910} height={1287} alt={`Cerfa rempli, ${t.toLowerCase()}, exemple fictif`} /><figcaption className="mt-2 font-bold">{t}</figcaption></figure>)}</div></section>
  </main>;
}

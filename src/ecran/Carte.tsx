'use client';
import { useRef, useState } from 'react';
import { milieu, type Mur, type Pt } from '@/moteur/geometrie';

type Props = {
  libelle: string; cadre: Pt[]; parcelles: { id: string; contour: Pt[]; choisie: boolean }[]; choisirParcelle?: (id: string) => void;
  batiments: { index: number; contour: Pt[]; maison: boolean }[]; choisirBatiment?: (i: number) => void;
  terrain?: Pt[]; murs?: Mur[]; mur?: number | null; choisirMur?: (i: number) => void;
  emprise?: Pt[]; glisser?: (depuis: Pt, vers: Pt, debut: boolean) => void; reperes?: { n: number; a: Pt; b: Pt }[]; point?: Pt;
};
const chemin = (c: Pt[]) => `M${c.map(([x, y]) => `${x} ${-y}`).join('L')}Z`;
/** Terrain vu du dessus, nord en haut. Tout ce qui se touche ici se saisit aussi avec les boutons et les champs. */
export default function Carte(p: Props) {
  const svg = useRef<SVGSVGElement>(null), depart = useRef<Pt | null>(null), [zoom, setZoom] = useState(1);
  const xs = p.cadre.map((c) => c[0]), ys = p.cadre.map((c) => -c[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const t = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 500) / zoom;
  const ici = (e: React.PointerEvent): Pt => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()); return [q.x, -q.y]; };
  const fin = { vectorEffect: 'non-scaling-stroke' as const };
  return <div className="relative border-2 border-noir my-4">
    <svg ref={svg} role="group" aria-label={p.libelle} viewBox={`${cx - t / 2} ${cy - t / 2} ${t} ${t}`} className="block w-full aspect-square max-h-[70vh] bg-white" data-carte>
      {p.parcelles.map((x) => <path key={x.id} data-parcelle={x.id} d={chemin(x.contour)} fill={x.choisie ? '#fff6cc' : '#fff'} stroke="#8a8a8a" strokeWidth={1} {...fin} className={p.choisirParcelle ? 'cursor-pointer' : ''} onClick={() => p.choisirParcelle?.(x.id)} />)}
      {p.terrain && <path d={chemin(p.terrain)} fill="none" stroke="#000" strokeWidth={3} {...fin} pointerEvents="none" />}
      {p.batiments.map((b) => <path key={b.index} data-batiment={b.index} d={chemin(b.contour)} fill={b.maison ? '#9a9a9a' : '#dedede'} stroke="#000" strokeWidth={b.maison ? 2 : 1} {...fin} pointerEvents={p.choisirBatiment ? 'auto' : 'none'} className={p.choisirBatiment ? 'cursor-pointer' : ''} onClick={() => p.choisirBatiment?.(b.index)} />)}
      {p.murs?.map((m) => <g key={m.index} onClick={() => p.choisirMur?.(m.index)} className="cursor-pointer" data-mur={m.index}>
        <line x1={m.a[0]} y1={-m.a[1]} x2={m.b[0]} y2={-m.b[1]} stroke={m.index === p.mur ? '#ffd208' : '#000'} strokeWidth={m.index === p.mur ? 8 : 4} {...fin} />
        <line x1={m.a[0]} y1={-m.a[1]} x2={m.b[0]} y2={-m.b[1]} stroke="transparent" strokeWidth={34} pointerEvents="stroke" {...fin} />
      </g>)}
      {p.reperes?.map((r) => { const [x, y] = milieu(r.a, r.b), k = t / 100; return <g key={r.n} pointerEvents="none"><line x1={r.a[0]} y1={-r.a[1]} x2={r.b[0]} y2={-r.b[1]} stroke="#d3101d" strokeWidth={2} {...fin} /><circle cx={x} cy={-y} r={3.2 * k} fill="#fff" stroke="#d3101d" strokeWidth={2} {...fin} /><text x={x} y={-y + 1.5 * k} textAnchor="middle" fontSize={4.4 * k} fontWeight={700} fill="#d3101d">{r.n}</text></g>; })}
      {p.emprise && <path data-ouvrage d={chemin(p.emprise)} fill="#d3101d55" stroke="#d3101d" strokeWidth={3} {...fin} style={{ touchAction: 'none' }} className={p.glisser ? 'cursor-grab' : ''}
        onPointerDown={(e) => { if (!p.glisser) return; e.currentTarget.setPointerCapture(e.pointerId); depart.current = ici(e); p.glisser(depart.current, depart.current, true); }}
        onPointerMove={(e) => { if (depart.current) p.glisser?.(depart.current, ici(e), false); }} onPointerUp={() => { depart.current = null; }} onPointerCancel={() => { depart.current = null; }} />}
      {p.point && <circle cx={p.point[0]} cy={-p.point[1]} r={t / 90} fill="#000" pointerEvents="none" />}
    </svg>
    <div className="absolute right-2 bottom-2 flex gap-2">
      <button type="button" className="bouton clair !px-0 w-12" aria-label="Agrandir" onClick={() => setZoom((z) => Math.min(6, z * 1.5))}>+</button>
      <button type="button" className="bouton clair !px-0 w-12" aria-label="Réduire" onClick={() => setZoom((z) => Math.max(0.7, z / 1.5))}>−</button>
    </div>
    <span className="absolute left-2 top-2 font-bold bg-white px-1" aria-hidden>N ↑</span>
  </div>;
}

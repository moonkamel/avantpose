'use client';
import { useRef, useState } from 'react';
import { milieu, type Mur, type Pt } from '@/moteur/geometrie';

type Props = {
  libelle: string; cadre: Pt[]; parcelles: { id: string; contour: Pt[]; choisie: boolean }[]; choisirParcelle?: (id: string) => void;
  batiments: { index: number; contour: Pt[]; maison: boolean }[]; choisirBatiment?: (i: number) => void;
  terrain?: Pt[]; murs?: Mur[]; mur?: number | null; choisirMur?: (i: number) => void;
  emprise?: Pt[]; glisser?: (depuis: Pt, vers: Pt, debut: boolean) => void; reperes?: { n: number; a: Pt; b: Pt }[]; point?: Pt;
  /** `direction` : degrés depuis le nord. `choisie` : celle qui se glisse. */
  vues?: { nom: string; p: Pt; direction: number | null; angle: number; choisie: boolean }[]; deplacerVue?: (p: Pt) => void;
  arbres?: { position: Pt; garde: boolean }[]; toucher?: (p: Pt) => void;
};
const chemin = (c: Pt[]) => `M${c.map(([x, y]) => `${x} ${-y}`).join('L')}Z`;
/** Terrain vu du dessus, nord en haut. Tout ce qui se touche ici se saisit aussi avec les boutons et les champs. */
export default function Carte(p: Props) {
  const svg = useRef<SVGSVGElement>(null), depart = useRef<Pt | null>(null), prise = useRef(false), glisse = useRef(false), [zoom, setZoom] = useState(1);
  const xs = p.cadre.map((c) => c[0]), ys = p.cadre.map((c) => -c[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const t = (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 500) / zoom;
  const ici = (e: { clientX: number; clientY: number }): Pt => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()); return [q.x, -q.y]; };
  const fin = { vectorEffect: 'non-scaling-stroke' as const };
  return <div className="relative overflow-hidden rounded-[14px] border border-bord my-4">
    <svg ref={svg} role="group" aria-label={p.libelle} viewBox={`${cx - t / 2} ${cy - t / 2} ${t} ${t}`} className="block w-full aspect-square max-h-[70vh] bg-white" data-carte onClick={(e) => { if (glisse.current) { glisse.current = false; return; } const q = ici(e); p.toucher?.([Math.round(q[0]), Math.round(q[1])]); }}>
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
      {p.arbres?.map((a, i) => { const [x, y] = a.position, c = a.garde ? '#000' : '#d3101d'; return <g key={i} pointerEvents="none" data-arbre><circle cx={x} cy={-y} r={150} fill={a.garde ? '#00000014' : 'none'} stroke={c} strokeWidth={2} {...fin} />{!a.garde && <path d={`M${x - 106} ${-y - 106}l212 212m0 -212l-212 212`} stroke={c} strokeWidth={2} {...fin} />}<text x={x} y={-y + t / 70} textAnchor="middle" fontSize={t / 24} fontWeight={700} fill={c}>{i + 1}</text></g>; })}
      {[...(p.vues ?? [])].sort((a, b) => +a.choisie - +b.choisie).map((v) => { const [x, y] = v.p, r = t / 6, q = (s: number) => { const k = ((v.direction! + (s * v.angle) / 2) * Math.PI) / 180; return `${x + r * Math.sin(k)} ${-y - r * Math.cos(k)}`; }; return <g key={v.nom} data-vue={v.nom}>
        {v.direction !== null && <path d={`M${x} ${-y}L${q(-1)}L${q(1)}Z`} fill={v.choisie ? '#ffd20899' : '#00000022'} stroke="#000" strokeWidth={2} {...fin} pointerEvents="none" />}
        <circle cx={x} cy={-y} r={t / 45} fill="#000" stroke="#fff" strokeWidth={2} {...fin} pointerEvents="none" /><text x={x + t / 35} y={-y - t / 45} fontSize={t / 24} fontWeight={700} stroke="#fff" strokeWidth={t / 120} paintOrder="stroke" pointerEvents="none">{v.nom}</text>
        {v.choisie && <circle cx={x} cy={-y} r={t / 15} fill="transparent" className="cursor-grab" style={{ touchAction: 'none' }} data-prise onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); prise.current = true; }} onPointerMove={(e) => { if (prise.current) { glisse.current = true; p.deplacerVue?.(ici(e)); } }} onPointerUp={() => { prise.current = false; }} onPointerCancel={() => { prise.current = false; }} />}
      </g>; })}
      {p.point && <circle cx={p.point[0]} cy={-p.point[1]} r={t / 90} fill="#000" pointerEvents="none" />}
    </svg>
    <div className="absolute right-2 bottom-2 flex gap-2">
      <button type="button" className="bouton clair !px-0 w-12" aria-label="Agrandir" onClick={() => setZoom((z) => Math.min(6, z * 1.5))}>+</button>
      <button type="button" className="bouton clair !px-0 w-12" aria-label="Réduire" onClick={() => setZoom((z) => Math.max(0.7, z / 1.5))}>−</button>
    </div>
    <span className="absolute left-2 top-2 font-bold bg-white px-1" aria-hidden>N ↑</span>
  </div>;
}

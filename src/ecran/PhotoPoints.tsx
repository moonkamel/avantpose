'use client';
import { useEffect, useRef, useState } from 'react';
import type { Photo } from '@/moteur/dossier';
import type { Pt } from '@/moteur/geometrie';

const PRISE = 26, LOUPE = 132, GROSSI = 5, FREIN = 0.25;
const borner = (v: number) => Math.min(1, Math.max(0, v));
/** Des points à placer sur une photo, sous une loupe. Le doigt déplace le point quatre fois moins vite que lui : la précision en dépend. */
export function PhotoPoints({ photo, points, noms, change, libelle, children }: { photo: Photo; points: Pt[]; noms: string[]; change: (p: Pt[]) => void; libelle: string; children?: React.ReactNode }) {
  const cadre = useRef<HTMLDivElement>(null), prise = useRef<{ x: number; y: number; de: Pt } | null>(null), [choisi, setChoisi] = useState(0), [ouvert, setOuvert] = useState(false), [loupe, setLoupe] = useState(false), [w, setW] = useState(330);
  const n = noms.length, fini = points.length >= n, courant = Math.min(choisi, points.length - 1), h = (w * photo.h) / photo.l;
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(cadre.current!); return () => o.disconnect(); }, []);
  const poser = (i: number, p: Pt, base = points) => { const r = [...base]; r[i] = [borner(p[0]), borner(p[1])]; change(r); };
  const debut = (e: React.PointerEvent) => {
    if (!ouvert) return; const r = cadre.current!.getBoundingClientRect(), q: Pt = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    e.currentTarget.setPointerCapture(e.pointerId);
    const pres = points.map((p, i) => ({ i, d: Math.hypot((p[0] - q[0]) * r.width, (p[1] - q[1]) * r.height) })).sort((a, b) => a.d - b.d)[0];
    let i: number, de = q; if (pres && pres.d < PRISE) { i = pres.i; de = points[i]; } else { i = fini ? courant : points.length; poser(i, q); }
    setChoisi(i); prise.current = { x: e.clientX, y: e.clientY, de }; setLoupe(true);
  };
  const bouge = (e: React.PointerEvent) => { const p = prise.current; if (p) poser(courant, [p.de[0] + ((e.clientX - p.x) * FREIN) / w, p.de[1] + ((e.clientY - p.y) * FREIN) / h]); };
  const fin = () => { prise.current = null; setLoupe(false); };
  const pas = 1 / photo.l, c = points[courant];
  return <div className="my-4" data-points={points.length}>
    <p className="font-bold mb-2" role="status">{!ouvert ? (fini ? 'Points placés.' : `${n} points à placer.`) : fini ? 'Touchez un point pour l’ajuster.' : `Touchez : ${noms[points.length]} (${points.length + 1} sur ${n}).`}</p>
    <div ref={cadre} className="relative select-none border-2 border-noir" style={{ aspectRatio: `${photo.l} / ${photo.h}`, touchAction: ouvert ? 'none' : undefined }} role="group" aria-label={libelle} data-photo onPointerDown={debut} onPointerMove={bouge} onPointerUp={fin} onPointerCancel={fin}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.image} alt="" draggable={false} className="block w-full h-full pointer-events-none" />
      <svg viewBox={`0 0 ${photo.l} ${photo.h}`} className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">{children}</svg>
      {ouvert && points.map((p, i) => <span key={i} className={`absolute rounded-full border-2 border-noir pointer-events-none ${i === courant ? 'bg-metre' : 'bg-white'}`} style={{ width: 14, height: 14, left: p[0] * w - 7, top: p[1] * h - 7, opacity: 0.85 }}><b className="absolute left-3.5 -top-3 bg-white text-noir px-1 leading-none text-[14px]">{i + 1}</b></span>)}
      {loupe && c && <div className="absolute rounded-full overflow-hidden border-4 border-noir pointer-events-none bg-white" style={{ width: LOUPE, height: LOUPE, top: 4, ...(c[0] < 0.5 ? { right: 4 } : { left: 4 }) }} data-loupe>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.image} alt="" className="absolute max-w-none" style={{ width: w * GROSSI, height: h * GROSSI, left: LOUPE / 2 - 4 - c[0] * w * GROSSI, top: LOUPE / 2 - 4 - c[1] * h * GROSSI }} />
        <i className="absolute bg-metre" style={{ left: LOUPE / 2 - 5, top: 0, width: 2, height: LOUPE }} /><i className="absolute bg-metre" style={{ top: LOUPE / 2 - 5, left: 0, height: 2, width: LOUPE }} />
      </div>}
    </div>
    <div className="flex flex-wrap gap-2 mt-3">
      <button type="button" className={`bouton ${ouvert ? '' : 'clair'}`} onClick={() => setOuvert(!ouvert)}>{ouvert ? 'Terminé' : points.length ? 'Ajuster les points' : 'Placer les points'}</button>
      {ouvert && !!points.length && <button type="button" className="bouton clair" onClick={() => { change([]); setChoisi(0); }}>Recommencer</button>}
    </div>
    {ouvert && c && <div className="flex flex-wrap items-center gap-2 mt-2"><span className="font-bold">Point {courant + 1}</span>{([['←', 'à gauche', -1, 0], ['→', 'à droite', 1, 0], ['↑', 'en haut', 0, -1], ['↓', 'en bas', 0, 1]] as const).map(([s, t, x, y]) => <button key={t} type="button" className="bouton clair !px-0 w-12" aria-label={`Point ${courant + 1}, un peu ${t}`} onClick={() => poser(courant, [c[0] + x * 2 * pas, c[1] + (y * 2) / photo.h])}>{s}</button>)}</div>}
  </div>;
}
export const chemin = (p: Pt[]) => `M${p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;

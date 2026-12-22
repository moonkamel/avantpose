'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Brouillon } from '@/moteur/brouillon';
import type { Photo, Role, Terrain } from '@/moteur/dossier';
import type { Pt } from '@/moteur/geometrie';
import { angleVue, pixeliser } from '@/moteur/photo';
import Carte from './Carte';
import { Choix } from './champs';
import { Etape, type Maj } from './Etape';
import { exporter, importer } from './photos';

type P = { b: Brouillon; maj: Maj };
const ROLES: { role: Role; titre: string; consigne: (accole: boolean) => string }[] = [
  { role: 'emplacement', titre: 'L’emplacement', consigne: (a) => (a ? 'Reculez de 8 à 12 m. Cadrez le mur entier, avec ses quatre coins, et l’endroit du futur ouvrage.' : 'Avant la photo, posez quatre repères au sol, aux quatre coins de l’ouvrage : un pot, une pierre, un trait de craie. Cadrez-les tous les quatre.') },
  { role: 'maison', titre: 'La maison', consigne: (a) => (a ? 'La façade concernée, en entier, bien de face. Elle devient la pièce DPC7.' : 'Le terrain et la maison, vus de près. Elle devient la pièce DPC7.') },
  { role: 'rue', titre: 'La rue', consigne: () => 'Depuis la rue ou le chemin, avec le terrain et ses voisins. Elle devient la pièce DPC8.' },
];
/** Le doigt efface les visages et les plaques. Rien de l'original n'est gardé après l'enregistrement. */
function Flou({ photo, fini }: { photo: Photo; fini: (image: string | null) => void }) {
  const toile = useRef<HTMLCanvasElement>(null), actif = useRef<[number, number] | null>(null), [taille, setTaille] = useState('0.04'), [fait, setFait] = useState(false);
  useEffect(() => { const i = new Image(); i.onload = () => toile.current?.getContext('2d')!.drawImage(i, 0, 0); i.src = photo.image; }, [photo.image]);
  // Un doigt rapide saute des points : on suit toute la ligne depuis le dernier.
  const passer = (e: React.PointerEvent) => {
    const r = toile.current!.getBoundingClientRect(), k = toile.current!.width / r.width, R = Math.round(+taille * toile.current!.width), x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, [a, b] = actif.current ?? [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / (R / 2)));
    for (let i = 1; i <= n; i++) disque(Math.round(a + ((x - a) * i) / n), Math.round(b + ((y - b) * i) / n), R); actif.current = [x, y];
  };
  const disque = (x: number, y: number, R: number) => {
    const c = toile.current!, x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), l = Math.min(c.width, x + R + 1) - x0, h = Math.min(c.height, y + R + 1) - y0;
    if (l < 1 || h < 1) return; const g = c.getContext('2d', { willReadFrequently: true })!, d = g.getImageData(x0, y0, l, h); pixeliser(d.data, l, h, x - x0, y - y0, R); g.putImageData(d, x0, y0); setFait(true);
  };
  return <div className="note"><p className="mb-3">Passez le doigt sur les visages et les plaques d’immatriculation.</p>
    <Choix libelle="Taille du doigt" valeur={taille} options={[['0.02', 'Petite'], ['0.04', 'Moyenne'], ['0.08', 'Grande']]} change={setTaille} />
    <canvas ref={toile} width={photo.l} height={photo.h} data-flou aria-label="Photo à flouter au doigt" className="block w-full rounded-[14px] border border-bord" style={{ touchAction: 'none' }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); actif.current = null; passer(e); }} onPointerMove={(e) => { if (actif.current) passer(e); }} onPointerUp={() => { actif.current = null; }} onPointerCancel={() => { actif.current = null; }} />
    <div className="flex flex-wrap gap-2 mt-3"><button type="button" className="bouton" disabled={!fait} onClick={() => fini(exporter(toile.current!))}>Enregistrer le flou</button><button type="button" className="bouton clair" onClick={() => fini(null)}>Annuler</button></div></div>;
}
export function EtapePhotos({ b, maj, terrain, n }: P & { terrain: Terrain; n: number }) {
  const [etat, setEtat] = useState<Partial<Record<Role, string>>>({}), [floute, setFloute] = useState<Role | null>(null), accole = b.pose === 'accole';
  const mettre = (role: Role, p: Photo | null, image = false) => maj((x) => ({ photos: { ...x.photos, [role]: p }, ...(role === 'emplacement' && !image ? { image: null } : {}), ...(role === 'maison' && !image ? { coinsFacade: [] } : {}) }));
  const prendre = async (role: Role, f?: File) => {
    if (!f) return; setFloute(null); setEtat((e) => ({ ...e, [role]: 'Préparation de la photo…' }));
    try { const { photo, loin } = await importer(f, terrain); mettre(role, photo); setEtat((e) => ({ ...e, [role]: loin ? 'Cette photo semble prise ailleurs. Vérifiez que c’est la bonne.' : '' })); } catch (x) { setEtat((e) => ({ ...e, [role]: (x as Error).message })); }
  };
  return <Etape n={n} titre="Les photos">
    <p className="mb-2">Téléphone droit, à hauteur des yeux, sans zoom. Évitez les visages et les plaques d’immatriculation.</p>
    <p className="mb-4">Les photos restent sur cet appareil. La position enregistrée par le téléphone sert au plan, puis elle est effacée du fichier.</p>
    {ROLES.map(({ role, titre, consigne }) => { const p = b.photos[role]; return <div key={role} className="border-t border-filet py-4" data-role={role}>
      <h3 className="font-bold text-[20px] text-noir">{titre}</h3><p className="mb-3">{consigne(accole)}</p>
      {p && (floute === role ? <Flou photo={p} fini={(image) => { if (image) mettre(role, { ...p, image }, true); setFloute(null); }} />
        /* eslint-disable-next-line @next/next/no-img-element */
        : <img src={p.image} alt={`Photo : ${titre.toLowerCase()}`} className="block max-h-[60vh] max-w-full rounded-[14px] mb-3" />)}
      <p role="status">{etat[role]}</p>
      {floute !== role && <div className="flex flex-wrap gap-2">
        <label className={`bouton ${p ? 'clair' : ''} relative`}>{p ? 'Changer la photo' : 'Prendre ou choisir la photo'}<input type="file" accept="image/jpeg,image/png" aria-label={`Photo, ${titre.toLowerCase()}`} className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => { prendre(role, e.target.files?.[0]); e.target.value = ''; }} /></label>
        {!p && role === 'maison' && b.photos.emplacement && <button type="button" className="bouton clair" onClick={() => mettre(role, b.photos.emplacement)}>Reprendre la photo de l’emplacement</button>}
        {p && <><button type="button" className="bouton clair" onClick={() => setFloute(role)}>Flouter</button><button type="button" className="bouton clair" onClick={() => mettre(role, null)}>Retirer</button></>}
      </div>}
    </div>; })}
    {(b.photos.maison || b.photos.rue) && <PointsDeVue b={b} maj={maj} terrain={terrain} />}
  </Etape>;
}
const NOMS = { maison: 'La maison, DPC7', rue: 'La rue, DPC8' } as const;
/** D'où chaque photo a été prise, et vers où. Lu dans la photo quand c'est possible, sinon deux touches sur le plan. */
function PointsDeVue({ b, maj, terrain }: P & { terrain: Terrain }) {
  const roles = (['maison', 'rue'] as const).filter((r) => b.photos[r]), [voulu, setVoulu] = useState<'maison' | 'rue'>(roles[0]), role = roles.includes(voulu) ? voulu : roles[0], p = b.photos[role]!;
  const placer = (m: Partial<Photo>) => maj({ photos: { ...b.photos, [role]: { ...p, ...m } } }), [x, y] = p.position ?? [0, 0], bouger = (dx: number, dy: number) => placer({ position: [x + dx, y + dy] }), tourner = (d: number) => placer({ direction: (p.direction! + d + 360) % 360 });
  const vues = roles.flatMap((r) => { const q = b.photos[r]!; return q.position ? [{ nom: r === 'maison' ? 'DPC7' : 'DPC8', p: q.position, direction: q.direction, angle: angleVue(q), choisie: r === role }] : []; });
  // Le cadre laisse voir la rue. Il ne suit pas le doigt pendant le déplacement.
  const cadre = useMemo(() => { const xs = terrain.contour.map((q) => q[0]), ys = terrain.contour.map((q) => q[1]), m = 1200; return [[Math.min(...xs) - m, Math.min(...ys) - m], [Math.max(...xs) + m, Math.max(...ys) + m]] as Pt[]; }, [terrain]);
  const toucher = (q: Pt) => (p.position ? placer({ direction: Math.round(((Math.atan2(q[0] - x, q[1] - y) * 180) / Math.PI + 360) % 360) }) : placer({ position: q }));
  return <div className="border-t border-filet pt-4">
    <h3 className="font-bold text-[20px] text-noir mb-2">D’où avez-vous pris les photos ?</h3>
    {roles.length > 1 && <Choix libelle="Photo à placer" valeur={role} options={roles.map((r) => [r, NOMS[r]])} change={setVoulu} />}
    <p className="font-bold" role="status">{!p.position ? 'Touchez l’endroit où vous étiez.' : p.direction === null ? 'Touchez maintenant ce que vous avez photographié.' : 'Vérifiez le point et le cône. Glissez le point, ou touchez ce qui a été photographié.'}</p>
    <Carte libelle="Points de vue des photos" cadre={cadre} terrain={terrain.contour} parcelles={(b.voisinage?.parcelles ?? []).map((q) => ({ ...q, choisie: b.parcelles.includes(q.id) }))} batiments={terrain.batiments.map((contour, index) => ({ index, contour, maison: index === b.maison }))} toucher={toucher} vues={vues} deplacerVue={(q) => placer({ position: [Math.round(q[0]), Math.round(q[1])] })} />
    {p.position && <div className="flex flex-wrap gap-2">{([['Nord', 0, 100], ['Sud', 0, -100], ['Ouest', -100, 0], ['Est', 100, 0]] as const).map(([t, dx, dy]) => <button key={t} type="button" className="bouton clair" aria-label={`Point de vue, 1 m vers : ${t}`} onClick={() => bouger(dx, dy)}>{t}</button>)}
      {p.direction !== null && <><button type="button" className="bouton clair" onClick={() => tourner(-5)}>Viser à gauche</button><button type="button" className="bouton clair" onClick={() => tourner(5)}>Viser à droite</button></>}
      <button type="button" className="bouton clair" onClick={() => placer({ position: null, direction: null })}>Replacer</button></div>}
  </div>;
}

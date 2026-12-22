'use client';
import { useMemo, useState } from 'react';
import type { Brouillon } from '@/moteur/brouillon';
import { metres, type Dossier, type Face, type ImageProjet } from '@/moteur/dossier';
import type { Pt } from '@/moteur/geometrie';
import { couleurDe, dessinerImage, DOUTE, MENTIONS, poseDe, REFUS } from '@/moteur/image';
import { implanter } from '@/moteur/implantation';
import { Case, Choix } from './champs';
import { Etape, type Maj } from './Etape';
import { chemin, PhotoPoints } from './PhotoPoints';

const MUR = ['en haut à gauche', 'en haut à droite', 'en bas à droite', 'en bas à gauche'], SOL = ['le repère de devant, à gauche', 'le repère de devant, à droite', 'le repère de derrière, à droite', 'le repère de derrière, à gauche'];
/** Le côté de l'ouvrage tourné vers le photographe, si la photo dit d'où elle a été prise. */
function coteVu(d: Dossier): Face | null {
  const q = d.photos.emplacement?.position; if (!q) return null;
  const e = implanter(d).emprise, c: Pt = [(e[0][0] + e[2][0]) / 2, (e[0][1] + e[2][1]) / 2], u: Pt = [e[1][0] - e[0][0], e[1][1] - e[0][1]], v: Pt = [e[3][0] - e[0][0], e[3][1] - e[0][1]], s = (w: Pt) => ((q[0] - c[0]) * w[0] + (q[1] - c[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2);
  return Math.abs(s(u)) > Math.abs(s(v)) ? (s(u) > 0 ? 'droite' : 'gauche') : s(v) > 0 ? 'avant' : 'arriere';
}
export function EtapeImage({ b, maj, dossier, pret, n }: { b: Brouillon; maj: Maj; dossier: Dossier | null; pret: boolean; n: number }) {
  const photo = b.photos.emplacement, m = b.image, accole = b.pose === 'accole', [trace, setTrace] = useState(true);
  const vu = useMemo(() => {
    if (!dossier || !m || m.points.length !== 4) return null; const x = poseDe(dossier); if (!x || x.ecart > REFUS) return { faux: true as const };
    const L = dossier.longueursMurs[dossier.implantation.mur] ?? 0, H = dossier.facade.hauteurEgout, r = (x0: number, z: number, l: number, h: number) => [[x0, 0, z], [x0 + l, 0, z], [x0 + l, 0, z + h], [x0, 0, z + h]].map((q) => x.pose.voir(q as [number, number, number]));
    return { faux: false as const, ecart: x.ecart, dessin: dessinerImage(dossier)!, controle: accole ? [r(0, 0, L, H), ...dossier.facade.ouvertures.map((o) => r(o.x, o.allege, o.largeur, o.hauteur))] : [] };
  }, [dossier, m, accole]);
  if (!photo || !dossier || !pret) return <Etape n={n} titre="L’image du projet"><p>{photo ? 'Complétez d’abord les dimensions de l’ouvrage et de la façade.' : 'Ajoutez d’abord la photo de l’emplacement.'}</p></Etape>;
  const choisir = (reference: ImageProjet['reference'], cote: Face = 'avant') => maj({ image: { reference, cote, points: [], couleur: m?.couleur ?? couleurDe(b.teinte) ?? '#80868a', validee: false } });
  const noms = m?.reference === 'sol' ? SOL : MUR.map((s) => `le coin ${s} ${typeof m?.reference === 'number' && b.ouvertures[m.reference]?.nature === 'fenetre' ? 'de la fenêtre' : typeof m?.reference === 'number' ? 'de la porte' : 'du mur'}`), propose = accole ? null : coteVu(dossier);
  return <Etape n={n} titre="L’image du projet">
    <p className="mb-4">Touchez quatre points dont nous connaissons les dimensions. L’ouvrage se place alors sur la photo, à sa vraie taille.</p>
    {accole ? <Choix libelle="Quels points voyez-vous bien sur la photo ?" valeur={m ? String(m.reference) : null} options={[['mur', 'Les coins du mur (le plus précis)'], ...dossier.facade.ouvertures.map((o, i): [string, string] => [String(i), `${o.nature === 'porte' ? 'Porte' : 'Fenêtre'} ${i + 1}, ${metres(o.largeur)} × ${metres(o.hauteur)}`])]} change={(v) => choisir(v === 'mur' ? 'mur' : +v)} />
      : <Choix libelle={`Quel côté de l’ouvrage est devant vous ?${propose ? ' Nous le proposons d’après la position de la photo.' : ''}`} valeur={m?.cote ?? null} options={[['avant', `L’avant${propose === 'avant' ? ' (proposé)' : ''}`], ['droite', `Le côté droit${propose === 'droite' ? ' (proposé)' : ''}`], ['arriere', `L’arrière${propose === 'arriere' ? ' (proposé)' : ''}`], ['gauche', `Le côté gauche${propose === 'gauche' ? ' (proposé)' : ''}`]]} change={(c) => choisir('sol', c)} />}
    {typeof m?.reference === 'number' && (dossier.facade.ouvertures[m.reference]?.largeur ?? 999) < 200 && <p className="note attention">Cette ouverture est petite : un point mal placé change beaucoup la taille. Préférez les coins du mur s’ils sont visibles.</p>}
    {m && <>
      <PhotoPoints key={`${m.reference}${m.cote}`} photo={photo} points={m.points} noms={noms} libelle="Photo de l’emplacement, points à toucher" change={(points) => maj({ image: { ...m, points, validee: false } })}>
        {vu && !vu.faux && <g data-dessin>{vu.dessin.map((t, i) => <path key={i} d={chemin(t.p)} fill={t.fond ?? 'none'} fillOpacity={t.opacite} stroke={t.trait ?? 'none'} strokeWidth={photo.l / 1800} />)}</g>}
        {vu && !vu.faux && trace && vu.controle.map((q, i) => <path key={i} d={chemin(q)} fill="none" stroke="#ffd208" strokeWidth={photo.l / 350} strokeDasharray={`${photo.l / 80} ${photo.l / 120}`} />)}
      </PhotoPoints>
      {vu?.faux && <p className="note attention" role="alert">Ces points ne correspondent pas aux dimensions saisies. Vérifiez leur ordre, puis les cotes.</p>}
      {vu && !vu.faux && <>
        {vu.ecart > DOUTE && <p className="note attention">Un point semble décalé. Ajustez-les avec la loupe.</p>}
        {accole && <Case libelle="Montrer le tracé de contrôle (en jaune, sur l’écran seulement)" valeur={trace} change={setTrace} />}
        {accole && trace && <p className="mb-3">Le tracé jaune doit suivre le mur, les portes et les fenêtres de la photo. Sinon, ajustez les points.</p>}
        <label className="flex items-center gap-3 font-bold my-3"><input type="color" value={m.couleur} onChange={(e) => maj({ image: { ...m, couleur: e.target.value, validee: false } })} style={{ width: 72, padding: 4 }} />Couleur de l’ouvrage sur l’image</label>
        <p className="mb-3">L’ouvrage est dessiné par-dessus tout ce qui se trouve sur la photo, même une plante placée devant.</p>
        <Case libelle="J’ai comparé avec la photo : la place et la taille sont justes. Ajouter cette image au dossier." valeur={m.validee} change={(validee) => maj({ image: { ...m, validee } })} />
        <p className="text-[15px]">Elle portera la mention « {MENTIONS.dessin} ».</p>
      </>}
    </>}
  </Etape>;
}

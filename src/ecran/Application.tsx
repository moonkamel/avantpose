'use client';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { Adresse, Mairie, Voisinage } from '@/services/publics';
import { bilan, batimentsDuTerrain, hauteurIgn, modifier, nouveauBrouillon, projetDe, terrainDe, type Brouillon, type OuvertureAbri, type OuvertureSaisie } from '@/moteur/brouillon';
import { aCompleter } from '@/moteur/cerfa';
import { m2, metres, type Dossier, type Face } from '@/moteur/dossier';
import { estGroupe } from '@/moteur/ouvrage';
import { notice } from '@/moteur/pages';
import { planFacades } from '@/moteur/facades';
import { dedans, murs, vent, type Pt } from '@/moteur/geometrie';
import { planMasse } from '@/moteur/plan-masse';
import { appliquer, homographie } from '@/moteur/pose';
import { estimerOuverture } from '@/moteur/releve';
import { NOMS_SECTEURS, reculADouter, type CodeSecteur, type Contexte } from '@/moteur/regles';
import { statut, type Avant } from '@/moteur/suivi';
import type { Maj } from './Etape';
import { appeler, lieuDuTerrain } from './appels';
import Carte from './Carte';
import { Case, Choix, Cote, Texte } from './champs';
import { fabriquer } from './fabriquer';
import { dossierSigne, effacer, fiches, garder, garderDocument, nouvelleFiche, oublierDocument, relire, relireDocument, type Fiche } from './memoire';
import { EtapeSuivi } from './EtapeSuivi';
import { Liste } from './Liste';
import { Avancement } from './Avancement';
import { Etape } from './Etape';
import { EtapeImage } from './EtapeImage';
import { EtapePhotos } from './EtapePhotos';
import { chemin, PhotoPoints } from './PhotoPoints';
import { Cadre, Pages } from './Signer';

const aujourdhui = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); };
const ISSUES = { aucune: 'Rien à déposer', declaration: 'Déclaration préalable', hors_offre: 'Nous ne faisons pas ce cas', controle_manuel: 'Un contrôle est à faire à la main' };
const cap = (a: Pt, b: Pt) => vent([b[0] - a[0], b[1] - a[1]]);

type Ouvert = { fiche: Fiche; brouillon: Brouillon };
const demande = () => location.hash.match(/^#dossier=([\w-]+)$/)?.[1] ?? null;
const neuf = (): Ouvert => ({ fiche: nouvelleFiche(aujourdhui()), brouillon: nouveauBrouillon(aujourdhui()) });
export default function Application() {
  const [vue, setVue] = useState<Ouvert | Fiche[] | null>(null), [garde, setGarde] = useState(true), enregistrer = useRef<() => Promise<void>>(async () => {});
  const ouvrir = (o: Ouvert) => { history.pushState(null, '', `#dossier=${o.fiche.id}`); setVue(o); scrollTo(0, 0); };
  useEffect(() => {
    // L'adresse de la page dit quel dossier est ouvert. Elle ne contient qu'un numéro tiré au hasard, et il ne part pas au serveur.
    const charger = async () => {
      await enregistrer.current(); const id = demande(), x = id ? await relire(id) : null; if (x) { setVue(x); return; }
      const f = await fiches(); if (f.length) { history.replaceState(null, '', location.pathname); setVue(f); } else { const o = neuf(); history.replaceState(null, '', `#dossier=${o.fiche.id}`); setVue(o); }
    };
    const sur = () => { charger().catch(() => { setGarde(false); setVue((v) => v ?? neuf()); }); };
    sur(); addEventListener('popstate', sur); return () => removeEventListener('popstate', sur);
  }, []);
  const liste = async () => { await enregistrer.current(); const f = await fiches().catch(() => []); history.pushState(null, '', location.pathname); setVue(f); scrollTo(0, 0); };
  const logo = <p className="font-titre text-[32px] leading-none text-noir">Préalable</p>;
  if (!vue) return <main className="p-4">Chargement…</main>;
  if (Array.isArray(vue)) return <main className="mx-auto max-w-[760px] px-4 pb-24"><header className="py-4">{logo}</header><Liste fiches={vue} jour={aujourdhui()} nouveau={() => ouvrir(neuf())} /></main>;
  return <main className="mx-auto max-w-[760px] px-4 pb-24">
    <header className="flex flex-wrap items-center justify-between gap-2 py-4">{logo}<button type="button" className="bouton clair" onClick={liste}>Mes dossiers</button></header>
    <h1 className="text-[clamp(38px,10vw,60px)] mt-4 mb-3">Votre dossier de mairie</h1>
    <p className="mb-8">Préalable est un service privé. La mairie décide. {garde ? 'Votre saisie reste sur cet appareil. Un brouillon s’efface après 30 jours sans modification.' : 'Cet appareil ne garde pas votre saisie : ne fermez pas la page.'}</p>
    <UnDossier key={vue.fiche.id} depart={vue} enregistrer={enregistrer} setGarde={setGarde} liste={liste} />
  </main>;
}
/** Un dossier ouvert : sa saisie, sa fiche, et ce qui les garde sur l'appareil. */
function UnDossier({ depart, enregistrer, setGarde, liste }: { depart: Ouvert; enregistrer: React.RefObject<() => Promise<void>>; setGarde: (x: boolean) => void; liste: () => void }) {
  const [e, setE] = useState<Ouvert>(() => ({ ...depart, brouillon: { ...depart.brouillon, date: aujourdhui() } })), courant = useRef(e), garde = useRef(e), b = e.brouillon; courant.current = e;
  const r = useMemo(() => bilan(b), [b]), avancement: Avant = b.signature ? 'pret' : r.final ? 'a_signer' : 'brouillon', f = useMemo(() => ({ ...e.fiche, avancement }), [e.fiche, avancement]), aGarder = useRef(f); aGarder.current = f;
  const verrou = !!b.signature || (!!f.evenements.length && !f.correction);
  useEffect(() => {
    const sauver = async () => { const x = courant.current; if (x === garde.current || (!x.brouillon.type && !x.brouillon.adresse)) return; await garder(aGarder.current, x.brouillon).then(() => { if (!garde.current.fiche.le) navigator.storage?.persist?.().catch(() => {}); garde.current = x; setGarde(true); }, () => setGarde(false)); };
    const cache = () => { if (document.visibilityState === 'hidden') sauver(); };
    enregistrer.current = sauver; document.addEventListener('visibilitychange', cache); return () => { document.removeEventListener('visibilitychange', cache); enregistrer.current = async () => {}; };
  }, [enregistrer, setGarde]);
  useEffect(() => { const t = setTimeout(() => enregistrer.current(), 400); return () => clearTimeout(t); }, [e, enregistrer]);
  const change = useCallback<Maj>((m) => setE((x) => ({ ...x, brouillon: modifier(x.brouillon, typeof m === 'function' ? m(x.brouillon) : m) })), []), rien = useCallback<Maj>(() => {}, []), maj = verrou ? rien : change;
  const majFiche = useCallback((m: Partial<Fiche>) => setE((x) => ({ ...x, fiche: { ...x.fiche, ...m } })), []);
  /** Garde la version remplacée, puis rouvre la saisie. */
  const corriger = async () => {
    if (!confirm(b.signature ? 'Corriger ce dossier ? Le client devra le relire et le signer à nouveau. La version signée reste disponible.' : 'Corriger ce dossier ? La version déposée reste disponible.')) return;
    const { id, version: n, versions } = f; let garde = false;
    try { const octets = b.signature ? await dossierSigne(id, b.signature, b.veutMandat) : await relireDocument(id, 'final'); if (octets) { await garderDocument(id, `v${n}`, octets); garde = true; } await oublierDocument(id, 'relu'); await oublierDocument(id, 'signe'); await oublierDocument(id, 'final'); } catch { if (!confirm('La version actuelle n’a pas pu être gardée. Continuer quand même ?')) return; }
    change({ signature: null }); majFiche({ correction: !!f.evenements.length, version: n + 1, versions: garde ? [...versions, { n, signe: !!b.signature }] : versions });
  };
  const supprimer = async () => { if (!confirm('Effacer ce dossier de cet appareil ? Ses photos et ses PDF seront perdus.')) return; enregistrer.current = async () => {}; garde.current = courant.current; await effacer(f.id).catch(() => {}); liste(); };
  return <>
    {verrou && <div className="note" data-verrou><p className="font-bold text-noir text-[20px]">{!f.evenements.length ? 'Ce dossier est signé.' : f.evenements.at(-1)!.quoi === 'abandon' ? 'Ce projet est abandonné.' : 'Ce dossier est déposé.'}</p><p className="mb-3">{f.evenements.at(-1)?.quoi === 'abandon' ? 'Pour le reprendre, annulez la dernière étape.' : `Il ne change plus, pour rester identique au document ${f.evenements.length ? 'déposé' : 'signé'}.`}</p>
      {!['accorde', 'refuse', 'abandonne'].includes(statut(f.evenements, f.avancement)) && <button type="button" className="bouton clair" onClick={corriger}>Corriger ce dossier</button>}</div>}
    {/* Une fois déposé, le suivi passe avant la saisie. */}
    {!!f.evenements.length && <EtapeSuivi f={f} majFiche={majFiche} jour={aujourdhui()} />}
    <Parcours b={b} maj={maj} r={r} f={f} majFiche={majFiche} verrou={verrou} />
    <button type="button" className="bouton clair mt-6" onClick={supprimer}>Effacer ce dossier</button>
  </>;
}

type Bilan = ReturnType<typeof bilan>;
type Suivi = { f: Fiche; majFiche: (m: Partial<Fiche>) => void; verrou: boolean };
function Parcours({ b, maj, r, f, majFiche, verrou }: P & Suivi & { r: Bilan }) {
  const terrain = useMemo(() => terrainDe(b), [b]), groupe = !!b.type && estGroupe({ type: b.type }), abri = b.type === 'abri';
  const pret = b.type && b.pose && b.maisonIndividuelle && !!b.largeur && !!b.profondeur && projetDe(b), continuer = r.resultat?.issue === 'declaration', facade = b.pose === 'accole' && !!r.implante?.mur;
  return <><Avancement total={facade || !b.pose || b.pose === 'accole' ? 10 : 9} /><div inert={verrou} className={verrou ? 'opacity-60' : undefined}>
    <Etape n={1} titre="Le projet">
      <Choix dessins libelle="Que voulez-vous poser ?" valeur={b.type} options={[['pergola', 'Pergola'], ['carport', 'Carport'], ['abri', 'Abri de jardin'], ['clim', 'Climatisation'], ['pac', 'Pompe à chaleur']]} change={(type) => maj({ type })} />
      {b.type && !groupe && <Choix libelle="Où ?" valeur={b.pose} options={[['accole', 'Contre la maison'], ['isole', 'Isolé dans le jardin']]} change={(pose) => maj({ pose })} />}
      {groupe && <Choix libelle="Où est le groupe extérieur ?" valeur={b.fixation} options={[['mur', 'Fixé au mur'], ['sol', 'Posé au sol']]} change={(fixation) => maj({ fixation })} />}
      {b.type === 'clim' && b.fixation === 'sol' && <Choix libelle="Change-t-il l’aspect de la maison ? Par exemple une goulotte ou un cache sur la façade." valeur={b.aspectModifie} options={[[true, 'Oui'], [false, 'Non']]} change={(aspectModifie) => maj({ aspectModifie })} />}
      {b.type === 'pac' && <Choix libelle="Le groupe se voit-il depuis la rue ou chez un voisin ?" valeur={b.visible} options={[[true, 'Oui'], [false, 'Non']]} change={(visible) => maj({ visible })} />}
      <Choix libelle="Est-ce une maison individuelle, hors copropriété ?" valeur={b.maisonIndividuelle} options={[[true, 'Oui'], [false, 'Non']]} change={(maisonIndividuelle) => maj({ maisonIndividuelle })} />
      {b.maisonIndividuelle === false && <p className="note attention" role="status">Nous ne faisons pas ce cas. La marche à suivre est sur <a className="underline" href="https://www.service-public.gouv.fr/particuliers/vosdroits/F17578">service-public.gouv.fr</a>.</p>}
      {b.type && b.pose && b.maisonIndividuelle && <><div className="grid sm:grid-cols-2 gap-4">
        <Cote libelle={abri ? 'Longueur' : 'Largeur'} valeur={b.largeur} change={(largeur) => maj({ largeur })} aide={abri ? 'Façade avant, débords du toit compris' : b.pose === 'accole' ? 'Le long du mur' : undefined} />
        <Cote libelle={abri || groupe ? 'Profondeur' : 'Avancée'} valeur={b.profondeur} change={(profondeur) => maj({ profondeur })} aide={abri ? 'De l’avant vers l’arrière, débords du toit compris' : groupe ? 'Épaisseur du groupe' : b.pose === 'accole' ? 'Du mur vers le jardin' : 'L’autre côté'} />
      </div>{!groupe && !!b.largeur && !!b.profondeur && <p className="mt-3 font-bold">Emprise au sol : {m2(b.largeur * b.profondeur)} m²</p>}</>}
    </Etape>
    {pret && <EtapeAdresse b={b} maj={maj} />}
    {pret && terrain && <EtapeControles b={b} maj={maj} resultat={r.resultat} />}
    {continuer && terrain && <>
      <EtapeOuvrage b={b} maj={maj} groupe={groupe} />
      <EtapeImplantation b={b} maj={maj} terrain={terrain} r={r} />
      <EtapePhotos b={b} maj={maj} terrain={terrain} n={6} />
      {facade && <EtapeFacade b={b} maj={maj} longueur={b.longueursMurs[b.mur!]} n={7} />}
      <EtapeImage b={b} maj={maj} dossier={r.dossier} pret={r.facadePrete} n={facade ? 8 : 7} />
      <EtapeClient b={b} maj={maj} n={facade ? 9 : 8} />
    </>}</div>
    {((continuer && terrain) || verrou) && <EtapeDossier b={b} maj={maj} r={r} n={facade ? 10 : 9} f={f} majFiche={majFiche} verrou={verrou} />}
    {f.avancement !== 'brouillon' && !f.evenements.length && <EtapeSuivi f={f} majFiche={majFiche} jour={aujourdhui()} n={facade ? 11 : 10} />}
  </>;
}
const FACES: [Face, string][] = [['avant', 'Avant'], ['arriere', 'Arrière'], ['gauche', 'Côté gauche'], ['droite', 'Côté droit']];
function Ouvertures<T extends OuvertureSaisie>({ liste, change, nouvelle, faces }: { liste: T[]; change: (l: T[]) => void; nouvelle: (n: OuvertureSaisie['nature']) => T; faces?: [Face, string][] }) {
  const un = (i: number, m: Partial<OuvertureAbri>) => change(liste.map((o, j) => (j === i ? { ...o, ...m } : o)));
  return <>
    {liste.map((o, i) => <div key={i} className="note"><div className="flex justify-between items-center mb-3"><b>{o.nature === 'porte' ? 'Porte' : 'Fenêtre'} {i + 1}</b><button type="button" className="bouton clair" onClick={() => change(liste.filter((_, j) => j !== i))}>Retirer</button></div>
      {faces && <Choix libelle="Sur quelle façade ?" valeur={(o as unknown as OuvertureAbri).face} options={faces} change={(face) => un(i, { face })} />}
      {o.estime && <p className="mb-2">Les valeurs « ≈ » viennent de la photo. Mesurez, puis saisissez.</p>}
      <div className="grid grid-cols-2 gap-3">{([['x', 'Depuis la gauche'], ['allege', 'Bas, depuis le sol'], ['largeur', 'Largeur'], ['hauteur', 'Hauteur']] as const).map(([k, t]) => <Cote key={k} libelle={t} valeur={o[k]} change={(v) => un(i, { [k]: v })} aide={o.estime ? `≈ ${metres(o.estime[k])}` : undefined} />)}</div></div>)}
    <div className="flex flex-wrap gap-2 my-3"><button type="button" className="bouton clair" onClick={() => change([...liste, nouvelle('porte')])}>Ajouter une porte</button><button type="button" className="bouton clair" onClick={() => change([...liste, nouvelle('fenetre')])}>Ajouter une fenêtre</button></div>
  </>;
}
const vide = (nature: OuvertureSaisie['nature']): OuvertureSaisie => ({ nature, x: null, allege: nature === 'porte' ? 0 : null, largeur: null, hauteur: null });
function EtapeOuvrage({ b, maj, groupe }: P & { groupe: boolean }) {
  const teinte = <Texte libelle="Teinte" valeur={b.teinte} change={(teinte) => maj({ teinte })} maxLength={40} placeholder={b.type === 'abri' ? 'chêne clair' : groupe ? 'blanc' : 'gris anthracite (RAL 7016)'} />;
  if (groupe) return <Etape n={4} titre="Le groupe extérieur">
    <div className="grid sm:grid-cols-2 gap-4 mb-5">
      <Cote libelle="Hauteur du groupe" valeur={b.hauteurMur} change={(hauteurMur) => maj({ hauteurMur })} />
      {b.fixation === 'mur' ? <Cote libelle="Hauteur de pose" valeur={b.pied} change={(pied) => maj({ pied })} aide="Du sol au bas du groupe" /> : <Cote libelle="Écart avec le mur" valeur={b.ecart} change={(ecart) => maj({ ecart })} aide="0 s’il touche le mur" />}
    </div>
    <Choix libelle="Habillage" valeur={b.habillage} options={[['sans habillage', 'Aucun'], ['cache en aluminium', 'Cache en aluminium'], ['cache en bois', 'Cache en bois']]} change={(habillage) => maj({ habillage })} />
    {teinte}
  </Etape>;
  if (b.type === 'abri') return <Etape n={4} titre="L’abri">
    <Choix libelle="Forme du toit" valeur={b.toitAbri} options={[['pignon', 'Deux pans, pointe devant'], ...(b.pose === 'isole' ? [['deux_pans', 'Deux pans, pointe sur les côtés'] as ['deux_pans', string]] : []), ['un_pan', 'Un pan, haut à l’arrière'], ['plat', 'Plat']]} change={(toitAbri) => maj({ toitAbri })} />
    <div className="grid sm:grid-cols-2 gap-4 mb-5">
      <Cote libelle={b.toitAbri === 'plat' ? 'Hauteur de l’abri' : 'Haut du toit'} valeur={b.hauteurMur} change={(hauteurMur) => maj({ hauteurMur })} aide="Du sol au point le plus haut" />
      {b.toitAbri !== 'plat' && <Cote libelle="Bas du toit" valeur={b.hauteurJardin} change={(hauteurJardin) => maj({ hauteurJardin })} aide="Du sol au bas du pan" />}
    </div>
    <Choix libelle="Murs" valeur={b.structure} options={[['Bois', 'Bois'], ['Métal', 'Métal'], ['Résine', 'Résine'], ['Maçonnerie enduite', 'Maçonnerie']]} change={(structure) => maj({ structure })} />
    {teinte}<div className="h-5" />
    <Choix libelle="Couverture" valeur={b.couverture} options={[['bac acier', 'Bac acier'], ['tuiles', 'Tuiles'], ['shingle', 'Shingle'], ['feutre bitumé', 'Feutre bitumé'], ['résine', 'Résine']]} change={(couverture) => maj({ couverture })} />
    <h3 className="font-bold text-[20px] text-noir mt-6 mb-2">Portes et fenêtres de l’abri</h3>
    <p className="mb-3">Chaque façade est vue de l’extérieur.</p>
    <Ouvertures liste={b.ouverturesAbri} change={(ouverturesAbri) => maj({ ouverturesAbri, sansOuvertureAbri: false })} nouvelle={(n): OuvertureAbri => ({ ...vide(n), face: 'avant' })} faces={b.pose === 'accole' ? FACES.filter(([f]) => f !== 'arriere') : FACES} />
    {!b.ouverturesAbri.length && <Case libelle="L’abri n’a ni porte ni fenêtre." valeur={b.sansOuvertureAbri} change={(sansOuvertureAbri) => maj({ sansOuvertureAbri })} />}
  </Etape>;
  return <Etape n={4} titre="L’ouvrage">
    <div className="grid sm:grid-cols-2 gap-4 mb-5">
      <Cote libelle={b.pose === 'accole' ? 'Hauteur contre le mur' : 'Hauteur la plus haute'} valeur={b.hauteurMur} change={(hauteurMur) => maj({ hauteurMur })} aide="Du sol au point le plus haut" />
      <Cote libelle={b.pose === 'accole' ? 'Hauteur côté jardin' : 'Hauteur de l’autre côté'} valeur={b.hauteurJardin} change={(hauteurJardin) => maj({ hauteurJardin })} aide="Identique si le toit est plat" />
    </div>
    <Choix libelle="Poteaux visibles en façade" valeur={String(b.poteaux)} options={[['0', '0'], ['2', '2'], ['3', '3'], ['4', '4']]} change={(v) => maj({ poteaux: +v })} />
    <Choix libelle="Structure" valeur={b.structure} options={[['Aluminium', 'Aluminium'], ['Bois', 'Bois'], ['Acier', 'Acier']]} change={(structure) => maj({ structure })} />
    {teinte}<div className="h-5" />
    <Choix libelle="Couverture" valeur={b.couverture} options={[['lames orientables', 'Lames orientables'], ['toile', 'Toile'], ['panneaux pleins', 'Panneaux pleins'], ['polycarbonate', 'Polycarbonate'], ['tuiles', 'Tuiles'], ['sans couverture', 'Aucune']]} change={(couverture) => maj({ couverture })} />
  </Etape>;
}
type P = { b: Brouillon; maj: Maj };

function EtapeAdresse({ b, maj }: P) {
  const [q, setQ] = useState(b.adresse?.libelle ?? ''), [liste, setListe] = useState<Adresse[] | null>(null), [etat, setEtat] = useState(''), tour = useRef(0);
  const cherche = (s: string) => {
    setQ(s); const n = ++tour.current; setListe(null);
    if (s.trim().length < 5) return;
    setTimeout(async () => { if (n !== tour.current) return; try { const l = await appeler<Adresse[]>('adresses', { q: s }); if (n === tour.current) { setListe(l); setEtat(l.length ? '' : 'Aucune adresse trouvée.'); } } catch { if (n === tour.current) setEtat('La recherche d’adresse ne répond pas. Réessayez dans un instant.'); } }, 350);
  };
  const choisir = async (a: Adresse) => {
    const n = ++tour.current; setQ(a.libelle); setListe(null); setEtat('Recherche de la parcelle…');
    try { const voisinage = await appeler<Voisinage>('voisinage', { x: a.x, y: a.y }); if (n !== tour.current) return; const ici = voisinage.parcelles.find((p) => dedans(p.contour, [0, 0])); maj({ adresse: a, voisinage, parcelles: ici ? [ici.id] : [], maison: null, mur: null, centre: null }); setEtat(''); } catch { if (n === tour.current) setEtat('Le cadastre ne répond pas. Réessayez dans un instant.'); }
  };
  const surPlace = () => { if (!navigator.geolocation) return setEtat('Cet appareil ne donne pas sa position.'); setEtat('Recherche de votre position…'); navigator.geolocation.getCurrentPosition(async (p) => { try { setListe(await appeler<Adresse[]>('autour', { lon: p.coords.longitude, lat: p.coords.latitude })); setEtat(''); } catch { setEtat('La recherche d’adresse ne répond pas.'); } }, () => setEtat('Position refusée ou introuvable. Tapez l’adresse.'), { enableHighAccuracy: true, timeout: 10000 }); };
  const v = b.voisinage, t = useMemo(() => terrainDe(b), [b]), choisies = v?.parcelles.filter((p) => b.parcelles.includes(p.id)) ?? [];
  return <Etape n={2} titre="Le terrain">
    <Texte libelle="Adresse du terrain" valeur={q} change={cherche} autoComplete="off" type="search" />
    <button type="button" className="bouton clair mt-3" onClick={surPlace}>Je suis sur place</button>
    <p role="status" className="mt-2">{etat}</p>
    {!!liste?.length && <ul className="overflow-hidden rounded-[14px] border border-bord my-3">{liste.map((a) => <li key={a.libelle + a.x}><button type="button" className="w-full text-left min-h-12 px-3 py-2 border-b border-filet cursor-pointer hover:bg-metre" onClick={() => choisir(a)}>{a.libelle}</button></li>)}</ul>}
    {v && <>
      {b.adresse && !b.adresse.precise && <p className="note attention">Cette adresse n’a pas de numéro : le point peut être loin de votre terrain. Vérifiez bien la parcelle.</p>}
      <p className="mt-4">Touchez votre parcelle. Ajoutez les parcelles voisines qui font partie du même terrain.</p>
      <Carte libelle="Parcelles du cadastre" cadre={choisies.length ? choisies.flatMap((p) => p.contour) : [[-3000, -3000], [3000, 3000]]} point={[0, 0]} parcelles={v.parcelles.map((p) => ({ ...p, choisie: b.parcelles.includes(p.id) }))} batiments={v.batiments.map((contour, index) => ({ contour, index, maison: false }))} choisirParcelle={(id) => maj({ parcelles: b.parcelles.includes(id) ? b.parcelles.filter((x) => x !== id) : [...b.parcelles, id], maison: null, mur: null, centre: null })} />
      <p role="status" className="font-bold">{choisies.length ? `Terrain : ${choisies.map((p) => `${p.section} ${p.numero}`).join(', ')}, ${choisies.reduce((s, p) => s + p.contenance, 0)} m²` : 'Aucune parcelle choisie.'}</p>
      {choisies.length > 1 && !t && <p className="note attention">Ces parcelles ne se touchent pas. Gardez seulement celles d’un même terrain.</p>}
      <p className="text-[15px]">Le cadastre ne fait pas foi pour les limites de propriété. Vous mesurerez les distances sur place.</p>
    </>}
  </Etape>;
}

function EtapeControles({ b, maj, resultat }: P & { resultat: ReturnType<typeof bilan>['resultat'] }) {
  const [etat, setEtat] = useState(''), c = b.contexte;
  const cle = b.parcelles.join(), courant = useRef(cle); courant.current = cle;
  const lancer = async () => { const t = terrainDe(b); if (!t) return; setEtat('Contrôles en cours…'); try { const contexte = await appeler<Contexte>('controles', lieuDuTerrain(t)); if (courant.current === cle) maj({ contexte, verifieALaMain: false }); setEtat(''); } catch { setEtat('Les contrôles n’ont pas abouti. Réessayez dans un instant.'); } };
  return <Etape n={3} titre="Les contrôles">
    {!c && <><p className="mb-3">Nous cherchons la zone du PLU, les monuments historiques et les secteurs protégés.</p><button type="button" className="bouton" onClick={lancer}>C’est mon terrain, contrôler</button></>}
    <p role="status" className="mt-2">{etat}</p>
    {c && resultat && <>
      <div className={`note ${resultat.issue === 'declaration' ? '' : 'attention'}`} data-issue={resultat.issue}><p className="font-titre text-[28px] leading-none text-noir mb-2">{ISSUES[resultat.issue]}</p>{resultat.motifs.map((m) => <p key={m}>{m}</p>)}{resultat.avertissements.map((m) => <p key={m} className="font-bold">{m}</p>)}<p className="mt-2 text-[15px]"><a className="underline" href={resultat.source}>La règle sur service-public.gouv.fr</a>, relue le {resultat.verifieLe.split('-').reverse().join('/')}.</p></div>
      <ul className="my-4">
        <li><b>Zone du PLU :</b> {c.zone.etat === 'panne' ? 'contrôle impossible pour le moment' : c.zone.libelles.join(', ') || (c.zone.sansPlu ? 'commune sans PLU' : 'zone non publiée, à vérifier en mairie')}</li>
        {(Object.keys(NOMS_SECTEURS) as CodeSecteur[]).map((k) => { const s = c.secteurs[k], n = NOMS_SECTEURS[k]; return <li key={k}><b>{n[0].toUpperCase() + n.slice(1)} :</b> {s.etat === 'panne' ? 'contrôle impossible pour le moment' : s.noms.join(', ') || 'rien trouvé dans les données publiées'}</li>; })}
        <li><b>Monument historique le plus proche :</b> {c.monuments.etat === 'panne' ? 'contrôle impossible' : c.monuments.plusProcheM === null ? 'à plus de 5 km' : `à environ ${Math.round(c.monuments.plusProcheM)} m`}</li>
      </ul>
      {(resultat.issue === 'controle_manuel' || b.verifieALaMain) && <div className="note attention"><p>Ouvrez le <a className="underline" href="https://www.geoportail-urbanisme.gouv.fr/map/">Géoportail de l’urbanisme</a>, cherchez l’adresse et regardez les servitudes. En cas de doute, appelez la mairie.</p><Case libelle="J’ai vérifié : le terrain n’est pas en secteur protégé." valeur={b.verifieALaMain} change={(verifieALaMain) => maj({ verifieALaMain })} /></div>}
      {resultat.issue === 'declaration' && <><p className="font-bold">À vérifier dans le règlement de votre zone :</p><p>recul par rapport aux voisins, emprise maximale, hauteur, teintes et matériaux, espaces verts. Nous n’avons pas lu ce règlement. <a className="underline" href="https://www.geoportail-urbanisme.gouv.fr/map/">Le consulter</a></p></>}
      <button type="button" className="bouton clair mt-4" onClick={lancer}>Relancer les contrôles</button>
    </>}
  </Etape>;
}

function EtapeImplantation({ b, maj, terrain, r }: P & { terrain: NonNullable<ReturnType<typeof terrainDe>>; r: ReturnType<typeof bilan> }) {
  const candidats = useMemo(() => batimentsDuTerrain(terrain), [terrain]), accole = b.pose === 'accole', im = r.implante;
  const maison = b.maison === null ? null : im?.maison ?? terrain.batiments[b.maison], M = maison ? murs(maison).filter((m) => m.longueur >= 100) : [], mur = M.find((m) => m.index === b.mur) ?? null;
  const prise = useRef<{ decalage: number; centre: Pt }>({ decalage: 0, centre: [0, 0] });
  useEffect(() => { if (b.maison === null && candidats.length === 1) maj({ maison: candidats[0] }); }, [b.maison, candidats, maj]);
  useEffect(() => { if (!accole && !b.centre) { const c = terrain.contour; maj({ centre: [Math.round(c.reduce((s, p) => s + p[0], 0) / c.length), Math.round(c.reduce((s, p) => s + p[1], 0) / c.length)] }); } }, [accole, b.centre, terrain, maj]);
  const cinq = (x: number) => Math.round(x / 5) * 5;
  const glisser = (de: Pt, vers: Pt, debut: boolean) => {
    if (debut) { prise.current = { decalage: b.decalage ?? 0, centre: b.centre ?? [0, 0] }; return; }
    const d: Pt = [vers[0] - de[0], vers[1] - de[1]], p = prise.current;
    if (mur) maj({ decalage: Math.max(0, Math.min(mur.longueur - b.largeur!, cinq(p.decalage + d[0] * mur.dir[0] + d[1] * mur.dir[1]))) });
    else if (!accole) maj({ centre: [cinq(p.centre[0] + d[0]), cinq(p.centre[1] + d[1])] });
  };
  const bouger = (x: number, y: number) => maj({ centre: [b.centre![0] + x, b.centre![1] + y] });
  const [arbre, setArbre] = useState(false), poseArbre = arbre ? (q: Pt) => { maj({ arbres: [...b.arbres, { position: q, garde: true }] }); setArbre(false); } : undefined;
  return <Etape n={5} titre="L’emplacement">
    {!candidats.length && accole && <p className="note attention">Le cadastre ne montre aucun bâtiment sur ce terrain. Vérifiez la parcelle choisie.</p>}
    {candidats.length > 1 && <Choix libelle="Quel bâtiment est la maison ?" valeur={b.maison === null ? null : String(b.maison)} options={candidats.map((i, n) => [String(i), `Bâtiment ${n + 1}`])} change={(i) => maj({ maison: +i, mur: null })} />}
    {accole && maison && <Choix libelle="Contre quel mur ?" valeur={b.mur === null ? null : String(b.mur)} options={M.map((m) => [String(m.index), `${m.orientation}, ${b.longueursMurs[m.index] !== undefined ? '' : '≈ '}${metres(m.longueur)}`])} change={(i) => maj({ mur: +i, decalage: null })} />}
    <Carte libelle="Emplacement de l’ouvrage sur le terrain" cadre={terrain.contour} terrain={im?.contour ?? terrain.contour} parcelles={[]} batiments={terrain.batiments.map((c, index) => ({ index, contour: index === b.maison && maison ? maison : c, maison: index === b.maison }))}
      arbres={b.arbres} toucher={poseArbre}
      choisirBatiment={arbre ? undefined : (i) => { if (candidats.includes(i)) maj({ maison: i, mur: null }); }} murs={accole && !arbre ? M : undefined} mur={b.mur} choisirMur={(i) => maj({ mur: i, decalage: null })} emprise={im && (!accole || mur) ? im.emprise : undefined} glisser={arbre ? undefined : glisser} reperes={im?.distances.map((d, i) => ({ n: i + 1, a: d.a, b: d.b }))} />
    <div className="mb-5"><button type="button" className="bouton clair" aria-pressed={arbre} onClick={() => setArbre(!arbre)}>{arbre ? 'Ne pas ajouter d’arbre' : 'Ajouter un arbre'}</button>
      <p className="mt-2" role="status">{arbre ? 'Touchez la place de l’arbre sur le plan.' : 'Indiquez les arbres proches des travaux, gardés ou supprimés.'}</p>
      {b.arbres.map((a, i) => <div key={i} className="note"><Choix libelle={`Arbre ${i + 1}`} valeur={a.garde} options={[[true, 'Gardé'], [false, 'Supprimé']]} change={(garde) => maj({ arbres: b.arbres.map((x, j) => (j === i ? { ...x, garde } : x)) })} /><button type="button" className="bouton clair" onClick={() => maj({ arbres: b.arbres.filter((_, j) => j !== i) })}>Retirer l’arbre {i + 1}</button></div>)}</div>
    {accole && mur && <div className="grid sm:grid-cols-2 gap-4">
      <Cote libelle="Vraie longueur du mur" valeur={b.longueursMurs[mur.index] ?? null} change={(v) => { const l = { ...b.longueursMurs }; if (v) l[mur.index] = v; else delete l[mur.index]; maj({ longueursMurs: l }); }} aide={`≈ ${metres(murs(terrain.batiments[b.maison!])[mur.index].longueur)} sur la carte`} />
      <Cote libelle="Du coin gauche du mur à l’ouvrage" valeur={b.decalage} change={(decalage) => maj({ decalage })} aide="Vu depuis le jardin. Vous pouvez aussi glisser l’ouvrage." />
    </div>}
    {b.type === 'abri' && !accole && im && <p className="my-2">L’avant de l’abri regarde vers : <b>{vent([im.emprise[3][0] - im.emprise[0][0], im.emprise[3][1] - im.emprise[0][1]])}</b>.</p>}
    {!accole && b.centre && <div><p className="mb-2">Glissez l’ouvrage, ou déplacez-le de 10 cm :</p><div className="flex flex-wrap gap-2">{([['Nord', 0, 10], ['Sud', 0, -10], ['Ouest', -10, 0], ['Est', 10, 0]] as const).map(([n, x, y]) => <button key={n} type="button" className="bouton clair" onClick={() => bouger(x, y)}>{n}</button>)}<button type="button" className="bouton clair" onClick={() => maj({ angle: (b.angle + 5) % 360 })}>Tourner à gauche</button><button type="button" className="bouton clair" onClick={() => maj({ angle: (b.angle + 355) % 360 })}>Tourner à droite</button></div></div>}
    {im && (!accole || (mur && b.decalage !== null)) && <div className="mt-6">
      <h3 className="font-bold text-[20px] text-noir">Mesurez sur place</h3>
      <p className="mb-3">Ces mesures remplacent celles de la carte. Si vous déplacez l’ouvrage, elles sont à refaire.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        {im.distances.map((d, i) => <div key={d.limite}><Cote libelle={`${i + 1}. De l’ouvrage à la limite ${cap(d.a, d.b)}`} valeur={b.mesures[d.limite] ?? null} change={(v) => { const m = { ...b.mesures }; if (v === null) delete m[d.limite]; else m[d.limite] = v; maj({ mesures: m }); }} aide={d.confirmee ? 'Mesurée sur place' : `≈ ${metres(d.d)} sur la carte`} />{reculADouter(d.d) && <p className="note attention">Moins de 3 m sans être en limite : souvent interdit. Vérifiez le règlement du PLU.</p>}</div>)}
        {im.versMaison && <Cote libelle="De l’ouvrage à la maison" valeur={b.mesureMaison} change={(mesureMaison) => maj({ mesureMaison })} aide={`≈ ${metres(im.versMaison.d)} sur le plan`} />}
      </div>
      {im.avertissements.map((a) => <p key={a} className="note attention">{a}</p>)}
    </div>}
  </Etape>;
}

function EtapeFacade({ b, maj, longueur, n }: P & { longueur?: number; n: number }) {
  const ign = hauteurIgn(b);
  return <Etape n={n} titre="La façade de la maison">
    <p className="mb-4">Le mur choisi, vu depuis le jardin{longueur ? `, sur ${metres(longueur)}` : ''}.</p>
    <Choix libelle="Forme du toit, vue de ce côté" valeur={b.toit} options={[['egout', 'Pan de toit'], ['pignon', 'Pignon pointu'], ['quatre_pans', 'Quatre pans'], ['plat', 'Toit plat']]} change={(toit) => maj({ toit })} />
    <div className="grid sm:grid-cols-2 gap-4">
      <Cote libelle={b.toit === 'plat' ? 'Hauteur du mur' : 'Hauteur du bas du toit'} valeur={b.hauteurEgout} change={(hauteurEgout) => maj({ hauteurEgout })} aide={ign ? `≈ ${metres(ign)} d’après l’IGN, à vérifier` : 'Du sol à la gouttière'} />
      {b.toit !== 'plat' && <Cote libelle="Hauteur du haut du toit" valeur={b.hauteurFaitage} change={(hauteurFaitage) => maj({ hauteurFaitage })} aide="Du sol au faîtage" />}
    </div>
    <div className="h-4" /><Texte libelle="Matériaux de la maison" valeur={b.materiaux} change={(materiaux) => maj({ materiaux })} maxLength={80} placeholder="enduit ton pierre, tuiles brunes" />
    <h3 className="font-bold text-[20px] text-noir mt-6 mb-2">Portes et fenêtres de ce mur</h3>
    {b.photos.maison ? <PhotoFacade b={b} maj={maj} longueur={longueur} /> : <p className="mb-3">Avec la photo de la maison, vous pourriez les repérer du doigt.</p>}
    <Ouvertures liste={b.ouvertures} change={(ouvertures) => maj({ ouvertures, sansOuverture: false })} nouvelle={vide} />
    {!b.ouvertures.length && <Case libelle="Ce mur n’a ni porte ni fenêtre." valeur={b.sansOuverture} change={(sansOuverture) => maj({ sansOuverture })} />}
  </Etape>;
}

/** La photo aide à repérer les ouvertures. Les cotes, elles, se mesurent et se saisissent. */
function PhotoFacade({ b, maj, longueur: L }: P & { longueur?: number }) {
  const photo = b.photos.maison!, H = b.hauteurEgout, [nature, setNature] = useState<'porte' | 'fenetre' | null>(null), [deux, setDeux] = useState<Pt[]>([]), pret = b.coinsFacade.length === 4;
  if (!L || !H) return <p className="note">Saisissez la vraie longueur du mur et la hauteur du bas du toit : vous pourrez ensuite repérer les ouvertures sur la photo.</p>;
  const h = pret ? homographie([[0, H], [L, H], [L, 0], [0, 0]], b.coinsFacade.map(([x, y]) => [x * photo.l, y * photo.h])) : null, cadre = (x: number, z: number, l: number, k: number) => chemin(([[x, z], [x + l, z], [x + l, z + k], [x, z + k]] as Pt[]).map((q) => appliquer(h!, q)));
  const estime = nature && deux.length === 2 ? estimerOuverture(b.coinsFacade, L, H, deux[0], deux[1]) : null, trait = { fill: 'none', stroke: '#ffd208', strokeWidth: photo.l / 250 };
  const calque = h && <>{<path d={cadre(0, 0, L, H)} {...trait} />}{b.ouvertures.map((o, i) => (o.x !== null && o.allege !== null && o.largeur && o.hauteur ? <path key={i} d={cadre(o.x, o.allege, o.largeur, o.hauteur)} {...trait} /> : null))}{estime && <path d={cadre(estime.x, estime.allege, estime.largeur, estime.hauteur)} {...trait} strokeDasharray={photo.l / 90} />}</>;
  return <div className="note" data-facade>
    <p className="font-bold">Repérer sur la photo (facultatif)</p>
    {!nature && <><p>{pret ? 'Le tracé jaune montre vos cotes. S’il ne tombe pas sur les ouvertures, revoyez la mesure ou les coins.' : 'Placez les quatre coins du mur : le sol en bas, le bas du toit en haut.'}</p>
      <PhotoPoints key="mur" photo={photo} points={b.coinsFacade} noms={['le coin du mur en haut à gauche', 'le coin du mur en haut à droite', 'le coin du mur en bas à droite', 'le coin du mur en bas à gauche']} libelle="Photo de la maison, coins du mur" change={(coinsFacade) => maj({ coinsFacade })}>{calque}</PhotoPoints></>}
    {pret && !nature && <div className="flex flex-wrap gap-2"><button type="button" className="bouton clair" onClick={() => setNature('porte')}>Repérer une porte</button><button type="button" className="bouton clair" onClick={() => setNature('fenetre')}>Repérer une fenêtre</button></div>}
    {nature && <><PhotoPoints key={nature} photo={photo} points={deux} noms={[`un coin de la ${nature === 'porte' ? 'porte' : 'fenêtre'}`, 'le coin opposé']} libelle="Photo de la maison, ouverture à repérer" change={setDeux}>{calque}</PhotoPoints>
      {deux.length === 2 && !estime && <p>Ces deux points ne forment pas une ouverture sur ce mur.</p>}
      <div className="flex flex-wrap gap-2"><button type="button" className="bouton" disabled={!estime} onClick={() => { maj({ ouvertures: [...b.ouvertures, { ...vide(nature), estime: estime! }], sansOuverture: false }); setNature(null); setDeux([]); }}>Ajouter cette {nature === 'porte' ? 'porte' : 'fenêtre'}</button><button type="button" className="bouton clair" onClick={() => { setNature(null); setDeux([]); }}>Annuler</button></div></>}
  </div>;
}

function EtapeClient({ b, maj, n }: P & { n: number }) {
  const d = b.declarant, m = (x: Partial<Brouillon['declarant']>) => maj({ declarant: { ...d, ...x } }), a = b.adresse!;
  return <Etape n={n} titre="Le déclarant">
    <p className="mb-4">La personne qui signera. Ce que vous laissez vide restera vide sur le Cerfa.</p>
    <div className="grid sm:grid-cols-2 gap-4">
      <Texte libelle="Nom" valeur={d.nom} change={(nom) => m({ nom })} maxLength={40} autoComplete="off" /><Texte libelle="Prénom" valeur={d.prenom} change={(prenom) => m({ prenom })} maxLength={40} autoComplete="off" />
      <Texte libelle="Date de naissance" type="date" valeur={d.naissance} change={(naissance) => m({ naissance })} /><Texte libelle="Commune de naissance" valeur={d.communeNaissance} change={(communeNaissance) => m({ communeNaissance })} maxLength={60} />
      <Texte libelle="Département de naissance" valeur={d.departementNaissance} change={(departementNaissance) => m({ departementNaissance })} maxLength={3} aide="Son numéro : 28, 2A, 974…" /><Texte libelle="Pays de naissance" valeur={d.paysNaissance} change={(paysNaissance) => m({ paysNaissance })} maxLength={40} />
    </div>
    <button type="button" className="bouton clair my-5" onClick={() => m({ numero: a.numero, voie: a.voie, codePostal: a.codePostal, commune: a.commune })}>Habite à l’adresse du terrain</button>
    <div className="grid sm:grid-cols-2 gap-4">
      <Texte libelle="Numéro" valeur={d.numero} change={(numero) => m({ numero })} maxLength={10} /><Texte libelle="Voie" valeur={d.voie} change={(voie) => m({ voie })} maxLength={40} />
      <Texte libelle="Code postal" valeur={d.codePostal} change={(codePostal) => m({ codePostal })} maxLength={5} inputMode="numeric" /><Texte libelle="Commune" valeur={d.commune} change={(commune) => m({ commune })} maxLength={60} />
      <Texte libelle="Téléphone" type="tel" valeur={d.telephone} change={(telephone) => m({ telephone })} maxLength={14} /><Texte libelle="E-mail" type="email" valeur={d.email} change={(email) => m({ email })} />
    </div>
    <div className="my-4"><Case libelle="Le déclarant accepte de recevoir les réponses de la mairie par e-mail." valeur={d.accordEmail} change={(accordEmail) => m({ accordEmail })} /></div>
    <Choix libelle="Cette maison est sa résidence" valeur={d.residence || null} options={[['principale', 'Principale'], ['secondaire', 'Secondaire']]} change={(residence) => m({ residence })} />
    <Texte libelle="Emprise au sol actuelle, en m²" valeur={d.empriseExistante} change={(empriseExistante) => m({ empriseExistante })} inputMode="decimal" maxLength={10} aide="Surface occupée au sol par tous les bâtiments du terrain, avant travaux." />
    {b.type === 'abri' && <div className="grid sm:grid-cols-2 gap-4 mt-4">
      <Texte libelle="Surface de plancher actuelle, en m²" valeur={d.plancherExistant} change={(plancherExistant) => m({ plancherExistant })} inputMode="decimal" maxLength={10} aide="Surfaces closes et couvertes de tous les niveaux, avant travaux." />
      <Texte libelle="Surface de plancher de l’abri, en m²" valeur={d.plancherCree} change={(plancherCree) => m({ plancherCree })} inputMode="decimal" maxLength={10} aide="Mesurée à l’intérieur des murs, là où le plafond dépasse 1,80 m." />
    </div>}
    <div className="h-4" /><Texte libelle="Nom du poseur (facultatif)" valeur={b.poseur} change={(poseur) => maj({ poseur })} maxLength={60} aide="Il figurera sur les plans." />
    <div className="mt-4"><Case libelle="Le poseur dépose le dossier et échange avec la mairie : ajouter un mandat." valeur={b.veutMandat} change={(veutMandat) => maj({ veutMandat, mandataire: { ...b.mandataire, nom: b.mandataire.nom || b.poseur } })} /></div>
    {b.veutMandat && <div className="grid sm:grid-cols-2 gap-4 mt-3">
      <Texte libelle="Entreprise" valeur={b.mandataire.nom} change={(nom) => maj({ mandataire: { ...b.mandataire, nom } })} maxLength={80} />
      <Texte libelle="Représentée par" valeur={b.mandataire.representant} change={(representant) => maj({ mandataire: { ...b.mandataire, representant } })} maxLength={80} />
      <Texte libelle="Adresse de l’entreprise" valeur={b.mandataire.adresse} change={(adresse) => maj({ mandataire: { ...b.mandataire, adresse } })} maxLength={140} />
    </div>}
  </Etape>;
}

function Planches({ dossier, facade }: { dossier: Dossier; facade: boolean }) {
  const d = useDeferredValue(dossier), pages = useMemo(() => { try { return [...planMasse(d), ...(facade ? planFacades(d) : []), notice(d)].map((f) => ({ titre: f.code ? `${f.code}, ${f.titre.toLowerCase()}` : f.titre, svg: f.svg() })); } catch (e) { return String((e as Error).message); } }, [d, facade]);
  const [grande, setGrande] = useState(false);
  if (typeof pages === 'string') return <p className="note attention">{pages}</p>;
  return <><button type="button" className="bouton clair" aria-pressed={grande} onClick={() => setGrande(!grande)}>{grande ? 'Réduire les plans' : 'Agrandir les plans'}</button>{pages.map((p, i) => <figure key={i} className="my-5"><figcaption className="font-bold mb-1">{p.titre}</figcaption><div className={`planche ${grande ? 'grande' : ''}`} tabIndex={0} role="img" aria-label={p.titre} dangerouslySetInnerHTML={{ __html: p.svg }} /></figure>)}</>;
}
/** Un lien vers le PDF, et le partage du téléphone quand il existe. */
function Sortie({ octets, nom, libelle, clair }: { octets: Uint8Array; nom: string; libelle: string; clair?: boolean }) {
  const [url, setUrl] = useState(''), fichier = useMemo(() => new File([octets as BlobPart], nom, { type: 'application/pdf' }), [octets, nom]);
  useEffect(() => { const u = URL.createObjectURL(fichier); setUrl(u); return () => URL.revokeObjectURL(u); }, [fichier]);
  const partage = typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [fichier] });
  return <div className="flex flex-wrap gap-3 my-3"><a className={`bouton ${clair ? 'clair' : ''}`} href={url || undefined} download={nom}>{libelle}</a>{partage && <button type="button" className="bouton clair" onClick={() => { navigator.share({ files: [fichier] }).catch(() => {}); }}>Partager</button>}</div>;
}
function SignerEcran({ b, maj, r, f, majFiche }: P & Omit<Suivi, 'verrou'> & { r: Bilan }) {
  const [etat, setEtat] = useState(''), [occupe, setOccupe] = useState(false), [relu, setRelu] = useState<{ octets: Uint8Array; empreinte: string; cle: string; jour: string } | null>(null), [pages, setPages] = useState(0), [vu, setVu] = useState(false), [trace, setTrace] = useState<[number, number][][]>([]), [signe, setSigne] = useState<Uint8Array | null>(null);
  const cle = useMemo(() => JSON.stringify({ ...b, signature: null }), [b]), courante = useRef(cle); courante.current = cle;
  useEffect(() => { if (relu && relu.cle !== cle) { setRelu(null); setVu(false); setTrace([]); setPages(0); setEtat('Le dossier a changé : relisez-le avant de signer.'); } }, [cle, relu]);
  // Le PDF signé vient du document relu, gardé sur l'appareil. Il n'est fabriqué qu'une fois.
  useEffect(() => {
    let actif = true; setSigne(null); const s = b.signature; if (!s) return;
    (async () => { const x = await dossierSigne(f.id, s, b.veutMandat); if (!x) throw new Error('Le document signé n’est plus sur cet appareil. Il faut le signer à nouveau.'); if (actif) setSigne(x); })().catch((e) => { if (actif) setEtat((e as Error).message); });
    return () => { actif = false; };
  }, [b.signature, b.veutMandat, f.id]);
  const preparer = async () => {
    setOccupe(true); setEtat('Préparation du dossier…'); const depart = cle, jour = aujourdhui();
    try { const { octets } = await fabriquer({ ...r.dossier!, date: aujourdhui(), lieuSignature: b.lieuSignature.trim() }, true, r.facadePrete), { empreinte } = await import('@/moteur/signature'), e = await empreinte(octets); if (courante.current === depart) { setPages(0); setVu(false); setTrace([]); setRelu({ octets, empreinte: e, cle: depart, jour }); setEtat(''); } else setEtat('Le dossier a changé pendant la préparation. Recommencez.'); } catch (e) { setEtat((e as Error).message || 'Le dossier n’a pas pu être préparé.'); }
    setOccupe(false);
  };
  const valider = async () => {
    if (!relu) return;
    if (relu.jour !== aujourdhui()) { setRelu(null); setEtat('La date a changé depuis la relecture. Relisez le dossier avant de signer.'); return; }
    setOccupe(true);
    try { await oublierDocument(f.id, 'signe'); await garderDocument(f.id, 'relu', relu.octets); majFiche({ compteLe: f.compteLe ?? aujourdhui() }); maj({ signature: { empreinte: relu.empreinte, le: new Date().toISOString(), trace } }); setRelu(null); setEtat(''); } catch { setEtat('Cet appareil ne peut pas garder le document signé. Fabriquez le PDF et signez sur papier.'); }
    setOccupe(false);
  };
  return <div className="mt-8" data-signer>
    <h3 className="font-bold text-[20px] text-noir mb-2">Signer à l’écran</h3>
    {b.signature && signe ? <><p className="note">Signé le {new Date(b.signature.le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}. Une correction demandera une nouvelle signature.</p><Sortie octets={signe} nom="dossier-signe.pdf" libelle="Télécharger le dossier signé" />
      <p className="text-[15px]">Certaines mairies peuvent demander une signature sur papier.</p></> : <>
      <p className="mb-3">Le client relit toutes les pages, puis signe au doigt. {b.veutMandat ? 'Sa signature est posée sur le Cerfa et sur le mandat.' : 'Sa signature est posée sur le Cerfa.'} Une mairie peut demander une signature sur papier.</p>
      <Texte libelle="Fait à" valeur={b.lieuSignature} change={(lieuSignature) => maj({ lieuSignature })} maxLength={40} aide="Commune où vous signez" />
      {!relu && <button type="button" className="bouton mt-3" disabled={!r.final || !b.lieuSignature.trim() || occupe} onClick={preparer}>Relire le dossier</button>}
      {relu && <><Pages octets={relu.octets} pret={setPages} />
        {pages > 0 && <Case libelle={`J’ai relu les ${pages} pages. Les informations sont exactes.`} valeur={vu} change={setVu} />}
        {vu && <><Cadre change={setTrace} /><button type="button" className="bouton mt-3" disabled={!trace.length || occupe} onClick={valider}>Signer le dossier</button></>}</>}
    </>}
    <p role="status" className="my-3">{etat}</p>
  </div>;
}
function Ancienne({ id, n, signe }: { id: string; n: number; signe: boolean }) {
  const [octets, setOctets] = useState<Uint8Array | null>(null);
  useEffect(() => { let actif = true; relireDocument(id, `v${n}`).then((x) => { if (actif) setOctets(x); }, () => {}); return () => { actif = false; }; }, [id, n]);
  return octets && <Sortie octets={octets} nom={`dossier-version-${n}.pdf`} libelle={`Version ${n}${signe ? ', signée' : ''}`} clair />;
}
function EtapeDossier({ b, maj, r, n, f, majFiche, verrou }: P & Suivi & { r: Bilan; n: number }) {
  const [etat, setEtat] = useState(''), [lien, setLien] = useState<{ octets: Uint8Array; nom: string } | null>(null), [mairies, setMairies] = useState<Mairie[] | null>(null), insee = b.adresse!.insee;
  // Le dernier PDF fait pour ce dossier déposé sur papier reste disponible.
  useEffect(() => { let actif = true; setLien(null); if (verrou && !b.signature) relireDocument(f.id, 'final').then((octets) => { if (actif && octets) setLien({ octets, nom: 'dossier-declaration-prealable.pdf' }); }, () => {}); return () => { actif = false; }; }, [b, verrou, f.id]);
  useEffect(() => { let actif = true; setMairies(null); appeler<Mairie[]>('mairies', { insee }).then((m) => { if (actif) setMairies(m); }, () => { if (actif) setMairies([]); }); return () => { actif = false; }; }, [insee]);
  const faire = async (final: boolean) => {
    setEtat('Fabrication du PDF…');
    try { const x = await fabriquer({ ...r.dossier!, date: aujourdhui() }, final, r.facadePrete), nom = final ? 'dossier-declaration-prealable.pdf' : 'brouillon-declaration-prealable.pdf'; setLien({ octets: x.octets, nom }); if (final) { await garderDocument(f.id, 'final', x.octets).catch(() => {}); majFiche({ compteLe: f.compteLe ?? aujourdhui() }); } setEtat(x.carte ? 'Le PDF est prêt.' : 'Le PDF est prêt, sans la carte de l’IGN qui ne répond pas.'); } catch (e) { setEtat((e as Error).message || 'Le PDF n’a pas pu être fabriqué.'); }
  };
  return <Etape n={n} titre="Le dossier">
    {r.dossier && <Planches dossier={r.dossier} facade={r.facadePrete} />}
    {!verrou && !!r.blocages.length && <div className="note attention" data-blocages><p className="font-bold">Avant le PDF final :</p><ul className="list-disc pl-5">{[...new Set(r.blocages)].map((x) => <li key={x}>{x}</li>)}</ul></div>}
    {!verrou && <><h3 className="font-bold text-[20px] text-noir mb-2">Signer sur papier</h3><p className="mb-3">Le PDF sort sans signature : imprimez, signez, datez.</p>
    <div className="flex flex-wrap gap-3"><button type="button" className="bouton" disabled={!r.final || etat === 'Fabrication du PDF…'} onClick={() => faire(true)}>Fabriquer le PDF</button><button type="button" className="bouton clair" disabled={!r.dossier || etat === 'Fabrication du PDF…'} onClick={() => faire(false)}>Voir un brouillon</button></div></>}
    <p role="status" className="my-3">{etat}</p>
    {lien && <Sortie octets={lien.octets} nom={lien.nom} libelle="Télécharger le PDF" />}
    {r.dossier && (!verrou || b.signature) && <SignerEcran b={b} maj={maj} r={r} f={f} majFiche={majFiche} />}
    {!!f.versions.length && <><h3 className="font-bold text-[20px] text-noir mt-8 mb-2">Versions précédentes</h3>{f.versions.map((v) => <Ancienne key={v.n} id={f.id} {...v} />)}</>}
    {r.dossier && !f.evenements.length && <><h3 className="font-bold text-[20px] text-noir mt-8 mb-2">À compléter avant le dépôt</h3><ul className="list-disc pl-5">{aCompleter(r.dossier).map((x) => <li key={x}>{x}</li>)}</ul></>}
    <h3 className="font-bold text-[20px] text-noir mt-8 mb-2">Où déposer</h3>
    {mairies === null ? <p>Recherche de la mairie…</p> : mairies.length ? <ul>{mairies.slice(0, 3).map((m) => <li key={m.nom} className="mb-3"><b>{m.nom}</b><br />{m.adresse}{m.telephone && <><br /><a className="underline" href={`tel:${m.telephone.replace(/\s/g, '')}`}>{m.telephone}</a></>}{m.email && <><br /><a className="underline break-all" href={`mailto:${m.email}`}>{m.email}</a></>}</li>)}</ul> : <p>L’annuaire ne répond pas. Cherchez votre mairie sur <a className="underline" href="https://www.service-public.gouv.fr/">service-public.gouv.fr</a>.</p>}
    {/^75/.test(insee) ? <p>À Paris, le dépôt se fait seulement en ligne.</p> : <p>En ligne sur le service de la commune, ou sur papier : 2 dossiers complets, plus 2 exemplaires de DPC1 et de DPC2. Imprimez à 100 %, sans ajuster à la page.</p>}
  </Etape>;
}

'use client';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { Adresse, Mairie, Voisinage } from '@/services/publics';
import { bilan, batimentsDuTerrain, hauteurIgn, modifier, nouveauBrouillon, terrainDe, type Brouillon, type OuvertureSaisie } from '@/moteur/brouillon';
import { aCompleter } from '@/moteur/cerfa';
import { m2, metres, type Dossier } from '@/moteur/dossier';
import { planFacades } from '@/moteur/facades';
import { dedans, murs, type Pt } from '@/moteur/geometrie';
import { planMasse } from '@/moteur/plan-masse';
import { NOMS_SECTEURS, reculADouter, type CodeSecteur, type Contexte } from '@/moteur/regles';
import { appeler, lieuDuTerrain } from './appels';
import Carte from './Carte';
import { Case, Choix, Cote, Texte } from './champs';
import { fabriquer } from './fabriquer';
import { effacer, garder, relire } from './memoire';

const aujourdhui = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'); };
const ISSUES = { aucune: 'Rien à déposer', declaration: 'Déclaration préalable', hors_offre: 'Nous ne faisons pas ce cas', controle_manuel: 'Un contrôle est à faire à la main' };
const VENTS = ['est', 'nord-est', 'nord', 'nord-ouest', 'ouest', 'sud-ouest', 'sud', 'sud-est'];
const cap = (a: Pt, b: Pt) => VENTS[(Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)) + 8) % 8];
const Etape = ({ n, titre, children }: { n: number; titre: string; children: React.ReactNode }) => <section className="etape" aria-labelledby={`e${n}`}><h2 id={`e${n}`}><span className="bg-metre px-2 mr-2">{n}</span>{titre}</h2>{children}</section>;

export default function Application() {
  const [b, setB] = useState<Brouillon | null>(null), [garde, setGarde] = useState(true);
  useEffect(() => { relire().catch(() => { setGarde(false); return null; }).then((x) => setB(x ? { ...x, date: aujourdhui() } : nouveauBrouillon(aujourdhui()))); }, []);
  useEffect(() => { if (!b) return; const t = setTimeout(() => garder(b).then(() => setGarde(true), () => setGarde(false)), 400); return () => clearTimeout(t); }, [b]);
  const maj = useCallback((m: Partial<Brouillon>) => setB((x) => x && modifier(x, m)), []);
  if (!b) return <main className="p-4">Chargement…</main>;
  return <main className="mx-auto max-w-[760px] px-4 pb-24">
    <header className="flex items-center justify-between py-4"><p className="font-titre text-[32px] leading-none text-noir">Avant-Pose</p>
      <button type="button" className="bouton clair" onClick={async () => { if (confirm('Effacer ce dossier de cet appareil ?')) { await effacer().catch(() => {}); setB(nouveauBrouillon(aujourdhui())); } }}>Effacer</button></header>
    <h1 className="text-[clamp(40px,11vw,64px)] mb-3">Votre dossier de mairie</h1>
    <p className="mb-8">Avant-Pose est un service privé. La mairie décide. {garde ? 'Votre saisie reste sur cet appareil, 30 jours au plus.' : 'Cet appareil ne garde pas votre saisie : ne fermez pas la page.'}</p>
    <Parcours b={b} maj={maj} />
  </main>;
}

function Parcours({ b, maj }: { b: Brouillon; maj: (m: Partial<Brouillon>) => void }) {
  const terrain = useMemo(() => terrainDe(b), [b]), r = useMemo(() => bilan(b), [b]), projet = b.type && b.pose && b.maisonIndividuelle;
  const continuer = r.resultat?.issue === 'declaration';
  return <>
    <Etape n={1} titre="Le projet">
      <Choix libelle="Que voulez-vous poser ?" valeur={b.type} options={[['pergola', 'Pergola'], ['carport', 'Carport']]} change={(type) => maj({ type })} />
      <Choix libelle="Où ?" valeur={b.pose} options={[['accole', 'Contre la maison'], ['isole', 'Isolé dans le jardin']]} change={(pose) => maj({ pose })} />
      <Choix libelle="Est-ce une maison individuelle, hors copropriété ?" valeur={b.maisonIndividuelle} options={[[true, 'Oui'], [false, 'Non']]} change={(maisonIndividuelle) => maj({ maisonIndividuelle })} />
      {b.maisonIndividuelle === false && <p className="note attention" role="status">Nous ne faisons pas ce cas. La marche à suivre est sur <a className="underline" href="https://www.service-public.gouv.fr/particuliers/vosdroits/F36773">service-public.gouv.fr</a>.</p>}
      {projet && <><div className="grid sm:grid-cols-2 gap-4">
        <Cote libelle="Largeur" valeur={b.largeur} change={(largeur) => maj({ largeur })} aide={b.pose === 'accole' ? 'Le long du mur' : undefined} />
        <Cote libelle="Avancée" valeur={b.profondeur} change={(profondeur) => maj({ profondeur })} aide={b.pose === 'accole' ? 'Du mur vers le jardin' : 'L’autre côté'} />
      </div>{!!b.largeur && !!b.profondeur && <p className="mt-3 font-bold">Emprise au sol : {m2(b.largeur * b.profondeur)} m²</p>}</>}
    </Etape>
    {projet && !!b.largeur && !!b.profondeur && <EtapeAdresse b={b} maj={maj} />}
    {projet && terrain && <EtapeControles b={b} maj={maj} resultat={r.resultat} />}
    {continuer && terrain && <>
      <Etape n={4} titre="L’ouvrage">
        <div className="grid sm:grid-cols-2 gap-4 mb-5">
          <Cote libelle={b.pose === 'accole' ? 'Hauteur contre le mur' : 'Hauteur la plus haute'} valeur={b.hauteurMur} change={(hauteurMur) => maj({ hauteurMur })} aide="Du sol au point le plus haut" />
          <Cote libelle={b.pose === 'accole' ? 'Hauteur côté jardin' : 'Hauteur de l’autre côté'} valeur={b.hauteurJardin} change={(hauteurJardin) => maj({ hauteurJardin })} aide="Identique si le toit est plat" />
        </div>
        <Choix libelle="Poteaux visibles en façade" valeur={String(b.poteaux)} options={[['0', '0'], ['2', '2'], ['3', '3'], ['4', '4']]} change={(v) => maj({ poteaux: +v })} />
        <Choix libelle="Structure" valeur={b.structure} options={[['Aluminium', 'Aluminium'], ['Bois', 'Bois'], ['Acier', 'Acier']]} change={(structure) => maj({ structure })} />
        <Texte libelle="Teinte" valeur={b.teinte} change={(teinte) => maj({ teinte })} maxLength={40} placeholder="gris anthracite (RAL 7016)" />
        <div className="h-5" />
        <Choix libelle="Couverture" valeur={b.couverture} options={[['lames orientables', 'Lames orientables'], ['toile', 'Toile'], ['panneaux pleins', 'Panneaux pleins'], ['polycarbonate', 'Polycarbonate'], ['tuiles', 'Tuiles'], ['sans couverture', 'Aucune']]} change={(couverture) => maj({ couverture })} />
      </Etape>
      <EtapeImplantation b={b} maj={maj} terrain={terrain} r={r} />
      {b.pose === 'accole' && r.implante?.mur && <EtapeFacade b={b} maj={maj} longueur={b.longueursMurs[b.mur!]} />}
      <EtapeClient b={b} maj={maj} />
      <EtapeDossier b={b} r={r} />
    </>}
  </>;
}
type P = { b: Brouillon; maj: (m: Partial<Brouillon>) => void };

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
    {!!liste?.length && <ul className="border-2 border-noir my-3">{liste.map((a) => <li key={a.libelle + a.x}><button type="button" className="w-full text-left min-h-12 px-3 py-2 border-b border-filet cursor-pointer hover:bg-metre" onClick={() => choisir(a)}>{a.libelle}</button></li>)}</ul>}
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
      <div className={`note ${resultat.issue === 'declaration' ? '' : 'attention'}`} data-issue={resultat.issue}><p className="font-titre text-[28px] leading-none text-noir mb-2">{ISSUES[resultat.issue]}</p>{resultat.motifs.map((m) => <p key={m}>{m}</p>)}{resultat.avertissements.map((m) => <p key={m} className="font-bold">{m}</p>)}<p className="mt-2 text-[15px]"><a className="underline" href={resultat.source}>Règle officielle</a>, relue le {resultat.verifieLe.split('-').reverse().join('/')}.</p></div>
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
  return <Etape n={5} titre="L’emplacement">
    {!candidats.length && accole && <p className="note attention">Le cadastre ne montre aucun bâtiment sur ce terrain. Vérifiez la parcelle choisie.</p>}
    {candidats.length > 1 && <Choix libelle="Quel bâtiment est la maison ?" valeur={b.maison === null ? null : String(b.maison)} options={candidats.map((i, n) => [String(i), `Bâtiment ${n + 1}`])} change={(i) => maj({ maison: +i, mur: null })} />}
    {accole && maison && <Choix libelle="Contre quel mur ?" valeur={b.mur === null ? null : String(b.mur)} options={M.map((m) => [String(m.index), `${m.orientation}, ${b.longueursMurs[m.index] !== undefined ? '' : '≈ '}${metres(m.longueur)}`])} change={(i) => maj({ mur: +i, decalage: null })} />}
    <Carte libelle="Emplacement de l’ouvrage sur le terrain" cadre={terrain.contour} terrain={im?.contour ?? terrain.contour} parcelles={[]} batiments={terrain.batiments.map((c, index) => ({ index, contour: index === b.maison && maison ? maison : c, maison: index === b.maison }))}
      choisirBatiment={(i) => { if (candidats.includes(i)) maj({ maison: i, mur: null }); }} murs={accole ? M : undefined} mur={b.mur} choisirMur={(i) => maj({ mur: i, decalage: null })} emprise={im && (!accole || mur) ? im.emprise : undefined} glisser={glisser} reperes={im?.distances.map((d, i) => ({ n: i + 1, a: d.a, b: d.b }))} />
    {accole && mur && <div className="grid sm:grid-cols-2 gap-4">
      <Cote libelle="Vraie longueur du mur" valeur={b.longueursMurs[mur.index] ?? null} change={(v) => { const l = { ...b.longueursMurs }; if (v) l[mur.index] = v; else delete l[mur.index]; maj({ longueursMurs: l }); }} aide={`≈ ${metres(murs(terrain.batiments[b.maison!])[mur.index].longueur)} sur la carte`} />
      <Cote libelle="Du coin gauche du mur à l’ouvrage" valeur={b.decalage} change={(decalage) => maj({ decalage })} aide="Vu depuis le jardin. Vous pouvez aussi glisser l’ouvrage." />
    </div>}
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

function EtapeFacade({ b, maj, longueur }: P & { longueur?: number }) {
  const ign = hauteurIgn(b), change = (i: number, m: Partial<OuvertureSaisie>) => maj({ ouvertures: b.ouvertures.map((o, j) => (j === i ? { ...o, ...m } : o)) });
  const ajouter = (nature: OuvertureSaisie['nature']) => maj({ sansOuverture: false, ouvertures: [...b.ouvertures, { nature, x: null, allege: nature === 'porte' ? 0 : null, largeur: null, hauteur: null }] });
  return <Etape n={6} titre="La façade">
    <p className="mb-4">Le mur choisi, vu depuis le jardin{longueur ? `, sur ${metres(longueur)}` : ''}.</p>
    <Choix libelle="Forme du toit, vue de ce côté" valeur={b.toit} options={[['egout', 'Pan de toit'], ['pignon', 'Pignon pointu'], ['quatre_pans', 'Quatre pans'], ['plat', 'Toit plat']]} change={(toit) => maj({ toit })} />
    <div className="grid sm:grid-cols-2 gap-4">
      <Cote libelle={b.toit === 'plat' ? 'Hauteur du mur' : 'Hauteur du bas du toit'} valeur={b.hauteurEgout} change={(hauteurEgout) => maj({ hauteurEgout })} aide={ign ? `≈ ${metres(ign)} d’après l’IGN, à vérifier` : 'Du sol à la gouttière'} />
      {b.toit !== 'plat' && <Cote libelle="Hauteur du haut du toit" valeur={b.hauteurFaitage} change={(hauteurFaitage) => maj({ hauteurFaitage })} aide="Du sol au faîtage" />}
    </div>
    <div className="h-4" /><Texte libelle="Matériaux de la maison" valeur={b.materiaux} change={(materiaux) => maj({ materiaux })} maxLength={80} placeholder="enduit ton pierre, tuiles brunes" />
    <h3 className="font-bold text-[20px] text-noir mt-6 mb-2">Portes et fenêtres de ce mur</h3>
    {b.ouvertures.map((o, i) => <div key={i} className="note"><div className="flex justify-between items-center mb-3"><b>{o.nature === 'porte' ? 'Porte' : 'Fenêtre'} {i + 1}</b><button type="button" className="bouton clair" onClick={() => maj({ ouvertures: b.ouvertures.filter((_, j) => j !== i) })}>Retirer</button></div>
      <div className="grid grid-cols-2 gap-3"><Cote libelle="Depuis la gauche" valeur={o.x} change={(x) => change(i, { x })} /><Cote libelle="Bas, depuis le sol" valeur={o.allege} change={(allege) => change(i, { allege })} /><Cote libelle="Largeur" valeur={o.largeur} change={(largeur) => change(i, { largeur })} /><Cote libelle="Hauteur" valeur={o.hauteur} change={(hauteur) => change(i, { hauteur })} /></div></div>)}
    <div className="flex flex-wrap gap-2 my-3"><button type="button" className="bouton clair" onClick={() => ajouter('porte')}>Ajouter une porte</button><button type="button" className="bouton clair" onClick={() => ajouter('fenetre')}>Ajouter une fenêtre</button></div>
    {!b.ouvertures.length && <Case libelle="Ce mur n’a ni porte ni fenêtre." valeur={b.sansOuverture} change={(sansOuverture) => maj({ sansOuverture })} />}
  </Etape>;
}

function EtapeClient({ b, maj }: P) {
  const d = b.declarant, m = (x: Partial<Brouillon['declarant']>) => maj({ declarant: { ...d, ...x } }), a = b.adresse!;
  return <Etape n={7} titre="Le déclarant">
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
    <div className="h-4" /><Texte libelle="Nom du poseur (facultatif)" valeur={b.poseur} change={(poseur) => maj({ poseur })} maxLength={60} aide="Il figurera sur les plans." />
  </Etape>;
}

function Planches({ dossier, facade }: { dossier: Dossier; facade: boolean }) {
  const d = useDeferredValue(dossier), pages = useMemo(() => { try { return [...planMasse(d), ...(facade ? planFacades(d) : [])].map((f) => ({ titre: `${f.code}, ${f.titre.toLowerCase()}`, svg: f.svg() })); } catch (e) { return String((e as Error).message); } }, [d, facade]);
  const [grande, setGrande] = useState(false);
  if (typeof pages === 'string') return <p className="note attention">{pages}</p>;
  return <><button type="button" className="bouton clair" aria-pressed={grande} onClick={() => setGrande(!grande)}>{grande ? 'Réduire les plans' : 'Agrandir les plans'}</button>{pages.map((p, i) => <figure key={i} className="my-5"><figcaption className="font-bold mb-1">{p.titre}</figcaption><div className={`planche ${grande ? 'grande' : ''}`} tabIndex={0} role="img" aria-label={p.titre} dangerouslySetInnerHTML={{ __html: p.svg }} /></figure>)}</>;
}
function EtapeDossier({ b, r }: { b: Brouillon; r: ReturnType<typeof bilan> }) {
  const [etat, setEtat] = useState(''), [lien, setLien] = useState<{ url: string; nom: string } | null>(null), [mairies, setMairies] = useState<Mairie[] | null>(null), insee = b.adresse!.insee;
  useEffect(() => { setLien((l) => { if (l) URL.revokeObjectURL(l.url); return null; }); }, [b]);
  useEffect(() => { let actif = true; setMairies(null); appeler<Mairie[]>('mairies', { insee }).then((m) => { if (actif) setMairies(m); }, () => { if (actif) setMairies([]); }); return () => { actif = false; }; }, [insee]);
  const faire = async (final: boolean) => {
    setEtat('Fabrication du PDF…');
    try { const x = await fabriquer(r.dossier!, final, r.facadePrete), nom = final ? 'dossier-declaration-prealable.pdf' : 'brouillon-declaration-prealable.pdf'; setLien({ url: URL.createObjectURL(x.pdf), nom }); setEtat(x.carte ? 'Le PDF est prêt.' : 'Le PDF est prêt, sans la carte de l’IGN qui ne répond pas.'); } catch (e) { setEtat((e as Error).message || 'Le PDF n’a pas pu être fabriqué.'); }
  };
  return <Etape n={8} titre="Le dossier">
    {r.dossier && <Planches dossier={r.dossier} facade={r.facadePrete} />}
    {!!r.blocages.length && <div className="note attention" data-blocages><p className="font-bold">Avant le PDF final :</p><ul className="list-disc pl-5">{[...new Set(r.blocages)].map((x) => <li key={x}>{x}</li>)}</ul></div>}
    <div className="flex flex-wrap gap-3"><button type="button" className="bouton" disabled={!r.final || etat === 'Fabrication du PDF…'} onClick={() => faire(true)}>Fabriquer le PDF</button><button type="button" className="bouton clair" disabled={!r.dossier || etat === 'Fabrication du PDF…'} onClick={() => faire(false)}>Voir un brouillon</button></div>
    <p role="status" className="my-3">{etat}</p>
    {lien && <a className="bouton" href={lien.url} download={lien.nom}>Télécharger le PDF</a>}
    {r.dossier && <><h3 className="font-bold text-[20px] text-noir mt-8 mb-2">À compléter avant le dépôt</h3><ul className="list-disc pl-5">{aCompleter(r.dossier).map((x) => <li key={x}>{x}</li>)}</ul></>}
    <h3 className="font-bold text-[20px] text-noir mt-8 mb-2">Où déposer</h3>
    {mairies === null ? <p>Recherche de la mairie…</p> : mairies.length ? <ul>{mairies.slice(0, 3).map((m) => <li key={m.nom} className="mb-3"><b>{m.nom}</b><br />{m.adresse}{m.telephone && <><br /><a className="underline" href={`tel:${m.telephone.replace(/\s/g, '')}`}>{m.telephone}</a></>}{m.email && <><br /><a className="underline break-all" href={`mailto:${m.email}`}>{m.email}</a></>}</li>)}</ul> : <p>L’annuaire ne répond pas. Cherchez votre mairie sur <a className="underline" href="https://www.service-public.gouv.fr/">service-public.gouv.fr</a>.</p>}
    {/^75/.test(insee) ? <p>À Paris, le dépôt se fait seulement en ligne.</p> : <p>En ligne sur le service de la commune, ou sur papier : 2 dossiers complets, plus 2 exemplaires de DPC1 et de DPC2. Imprimez à 100 %, sans ajuster à la page.</p>}
  </Etape>;
}

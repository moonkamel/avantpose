import type { Adresse, Voisinage } from '@/services/publics';
import type { Declarant, Dossier, Ouverture, Terrain, Toit, TypeOuvrage } from './dossier';
import { dedans, distance, type Pt } from './geometrie';
import { centre, implanter, type Implante } from './implantation';
import { reunir } from './parcelles';
import { evaluer, type Contexte, type Resultat } from './regles';

type Cote = number | null;
export type OuvertureSaisie = { nature: Ouverture['nature']; x: Cote; allege: Cote; largeur: Cote; hauteur: Cote };
/** Ce que la personne a saisi, gardé sur son appareil. */
export type Brouillon = {
  version: 1; date: string;
  type: TypeOuvrage | null; pose: 'accole' | 'isole' | null; maisonIndividuelle: boolean | null;
  adresse: Adresse | null; voisinage: Voisinage | null; parcelles: string[]; contexte: Contexte | null; verifieALaMain: boolean;
  largeur: Cote; profondeur: Cote; hauteurMur: Cote; hauteurJardin: Cote; poteaux: Cote; structure: string; teinte: string; couverture: string;
  maison: number | null; mur: number | null; decalage: Cote; centre: Pt | null; angle: number;
  mesures: Record<number, number>; mesureMaison: Cote; longueursMurs: Record<number, number>;
  hauteurEgout: Cote; hauteurFaitage: Cote; toit: Toit | null; materiaux: string; ouvertures: OuvertureSaisie[]; sansOuverture: boolean;
  declarant: Declarant; poseur: string;
};
export function nouveauBrouillon(date: string): Brouillon {
  return {
    version: 1, date, type: null, pose: null, maisonIndividuelle: null, adresse: null, voisinage: null, parcelles: [], contexte: null, verifieALaMain: false,
    largeur: null, profondeur: null, hauteurMur: null, hauteurJardin: null, poteaux: 2, structure: '', teinte: '', couverture: '',
    maison: null, mur: null, decalage: null, centre: null, angle: 0, mesures: {}, mesureMaison: null, longueursMurs: {},
    hauteurEgout: null, hauteurFaitage: null, toit: null, materiaux: '', ouvertures: [], sansOuverture: false,
    declarant: { nom: '', prenom: '', naissance: '', communeNaissance: '', departementNaissance: '', paysNaissance: '', numero: '', voie: '', codePostal: '', commune: '', telephone: '', email: '', accordEmail: false, residence: '', empriseExistante: '' },
    poseur: '',
  };
}
/** « 4,5 » → 450. Rien d'autre qu'un nombre de mètres, au centimètre. */
export function lireCote(s: string): number | null {
  const m = s.trim().replace(/\s*m$/, '').match(/^(\d{1,3})(?:[.,](\d{0,2}))?$/);
  return m ? +m[1] * 100 + +(m[2] ?? '').padEnd(2, '0') : null;
}

const DEPLACE: (keyof Brouillon)[] = ['type', 'pose', 'largeur', 'profondeur', 'maison', 'mur', 'decalage', 'centre', 'angle', 'parcelles', 'voisinage', 'adresse', 'longueursMurs'];
/** Une distance mesurée ne vaut que pour l'emplacement où on l'a mesurée. */
export function modifier(b: Brouillon, m: Partial<Brouillon>): Brouillon {
  const r = { ...b, ...m }, change = (k: keyof Brouillon) => k in m && JSON.stringify(m[k]) !== JSON.stringify(b[k]);
  if (DEPLACE.some(change)) { if (!('mesures' in m)) r.mesures = {}; if (!('mesureMaison' in m)) r.mesureMaison = null; }
  if (['parcelles', 'voisinage', 'adresse'].some((k) => change(k as keyof Brouillon))) { if (!('contexte' in m)) r.contexte = null; r.verifieALaMain = false; }
  if (change('maison') || change('voisinage')) r.longueursMurs = {};
  return r;
}

export function terrainDe(b: Brouillon): Terrain | null {
  const v = b.voisinage, a = b.adresse;
  if (!v || !a) return null;
  const choisies = v.parcelles.filter((p) => b.parcelles.includes(p.id)), contour = reunir(choisies.map((p) => p.contour));
  if (!contour) return null;
  return {
    adresse: { numero: a.numero, voie: a.voie, codePostal: a.codePostal, commune: a.commune }, insee: a.insee, origine: v.origine, point: [Math.round((a.x - v.origine[0]) * 100), Math.round((a.y - v.origine[1]) * 100)],
    parcelles: choisies.map(({ prefixe, section, numero, contenance }) => ({ prefixe, section, numero, contenance })), contour,
    voisins: v.parcelles.filter((p) => !b.parcelles.includes(p.id)).map((p) => p.contour), batiments: v.batiments,
  };
}
export const batimentsDuTerrain = (t: Terrain) => t.batiments.map((_, i) => i).filter((i) => dedans(t.contour, centre(t.batiments[i])));
/** Hauteur relevée par l'IGN pour la maison choisie : une suggestion, jamais une cote. */
export function hauteurIgn(b: Brouillon): number | null {
  const m = b.maison === null ? null : b.voisinage?.batiments[b.maison];
  return (m && b.voisinage?.hauteurs?.find((h) => dedans(m, h.centre) || distance(m, [h.centre, h.centre, h.centre]).d < 100)?.hauteur) || null;
}

export type Bilan = { resultat: Resultat | null; dossier: Dossier | null; implante: Implante | null; facadePrete: boolean; blocages: string[]; final: boolean };
export function bilan(b: Brouillon): Bilan {
  const blocages: string[] = [], terrain = terrainDe(b);
  const cotes = b.type && b.pose && b.largeur && b.profondeur;
  const resultat = cotes && b.contexte ? evaluer({ type: b.type!, pose: b.pose!, largeur: b.largeur!, profondeur: b.profondeur! }, { ...b.contexte, verifieALaMain: b.verifieALaMain }) : null;
  if (!b.type || !b.pose) blocages.push('Choisissez le projet.');
  if (b.maisonIndividuelle !== true) blocages.push('Nous couvrons seulement les maisons individuelles, hors copropriété.');
  if (!terrain) blocages.push(b.parcelles.length > 1 ? 'Les parcelles choisies ne se touchent pas.' : 'Choisissez l’adresse et la parcelle.');
  if (terrain && terrain.contour.some(([x, y]) => { const c = b.voisinage!.cadre; return x < c[0] || y < c[1] || x > c[2] || y > c[3]; })) blocages.push('Terrain trop étendu : des bâtiments peuvent manquer sur le plan. Nous ne faisons pas ce cas.');
  if (!b.contexte) blocages.push('Lancez les contrôles.');
  if (!b.largeur || !b.profondeur) blocages.push('Saisissez la largeur et l’avancée.');
  if (!b.hauteurMur || !b.hauteurJardin) blocages.push('Saisissez les deux hauteurs de l’ouvrage.');
  if (!b.poteaux && b.poteaux !== 0) blocages.push('Saisissez le nombre de poteaux.');
  if (!b.structure || !b.teinte.trim() || !b.couverture) blocages.push('Précisez la structure, la teinte et la couverture.');
  if (resultat && resultat.issue !== 'declaration') blocages.push(resultat.issue === 'controle_manuel' ? 'Un contrôle est à faire à la main.' : resultat.motifs[0]);

  const accole = b.pose === 'accole', L = accole && b.mur !== null ? b.longueursMurs[b.mur] : undefined, ouvertures: Ouverture[] = [];
  let facadePrete = true;
  if (accole) {
    const manque = (s: string) => { facadePrete = false; blocages.push(s); };
    if (!b.toit || !b.hauteurEgout || (b.toit !== 'plat' && !b.hauteurFaitage)) manque('Façade : saisissez les hauteurs et la forme du toit.');
    else if (b.toit !== 'plat' && b.hauteurFaitage! <= b.hauteurEgout) manque('Façade : le haut du toit doit dépasser le bas du toit.');
    if (!b.materiaux.trim()) blocages.push('Façade : précisez les matériaux de la maison.');
    if (!b.ouvertures.length && !b.sansOuverture) blocages.push('Façade : ajoutez les portes et fenêtres, ou indiquez qu’il n’y en a pas.');
    b.ouvertures.forEach((o, i) => {
      const n = `${o.nature === 'porte' ? 'Porte' : 'Fenêtre'} ${i + 1}`;
      if (o.x === null || o.allege === null || !o.largeur || !o.hauteur) return blocages.push(`${n} : dimensions à compléter.`);
      if ((L !== undefined && o.x + o.largeur > L) || (b.hauteurEgout && b.toit !== 'pignon' && o.allege + o.hauteur > b.hauteurEgout)) return blocages.push(`${n} : elle dépasse du mur.`);
      ouvertures.push(o as Ouverture);
    });
    if (b.decalage === null) blocages.push('Saisissez la distance entre le coin du mur et l’ouvrage.');
  }

  let dossier: Dossier | null = null, implante: Implante | null = null;
  if (terrain && cotes && (accole ? b.maison !== null && b.mur !== null : b.centre)) {
    const h = b.hauteurMur ?? 250;
    dossier = {
      terrain, maison: b.maison, mesures: b.mesures, mesureMaison: b.mesureMaison, longueursMurs: b.longueursMurs,
      ouvrage: { type: b.type!, pose: b.pose!, largeur: b.largeur!, profondeur: b.profondeur!, hauteurMur: h, hauteurJardin: b.hauteurJardin ?? h, poteaux: b.poteaux ?? 0, structure: b.structure, teinte: b.teinte.trim(), couverture: b.couverture },
      implantation: { mur: b.mur ?? 0, decalage: b.decalage ?? 0, centre: b.centre ?? [0, 0], angle: b.angle },
      facade: { hauteurEgout: b.hauteurEgout ?? 0, hauteurFaitage: b.hauteurFaitage ?? 0, toit: b.toit ?? 'egout', ouvertures, materiaux: b.materiaux.trim(), confirmee: facadePrete },
      declarant: b.declarant, poseur: b.poseur.trim(), date: b.date, fictif: false,
    };
    implante = implanter(dossier);
    blocages.push(...implante.problemes);
  } else if (terrain && cotes) blocages.push('Placez l’ouvrage sur le terrain.');
  facadePrete = facadePrete && !!b.hauteurMur && !!b.hauteurJardin && !!implante && (!accole || !!implante.mur);
  return { resultat, dossier, implante, facadePrete, blocages, final: !blocages.length && resultat?.issue === 'declaration' };
}

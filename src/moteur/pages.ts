import { m2, metres, type Dossier } from './dossier';
import { adresseTerrain, dateFr, references } from './cartouche';
import { surface } from './cerfa-valeurs';
import { Feuille } from './feuille';
import { vent } from './geometrie';
import { implanter } from './implantation';
import { dimensions, emplacement, estGroupe, materiaux, NOMS } from './ouvrage';

type Ligne = { s: string; taille?: number; gras?: boolean };
const MARGE = 22, L = 210, H = 297;
/** Cadre de signature du mandat, en millimètres depuis le coin haut gauche. */
export const CADRE_MANDAT = { x: 108, y: 212, l: 80, h: 36 };
const titre = (s: string): Ligne[] => [{ s: ' ', taille: 3 }, { s, taille: 5, gras: true }];
const page = (d: Dossier, t: string, sous: string) => {
  const f = new Feuille(L, H); f.titre = t;
  f.texte([MARGE, 30], t, { taille: 8.5, gras: true }); f.texte([MARGE, 37], sous, { taille: 3.6 });
  if (d.fictif) f.texte([MARGE, 43], 'Exemple fictif : personne, terrain et adresse inventés', { taille: 3.6, gras: true });
  f.trait([[MARGE, 47], [L - MARGE, 47]], { ep: 0.4 });
  return f;
};

/** Le contenu de la notice : seulement ce qui a été saisi. */
function sections(d: Dossier): Ligne[] {
  const o = d.ouvrage, im = implanter(d), t = (s: string): Ligne => ({ s, taille: 4.1 }), v = (x: { d: number; confirmee: boolean }) => (x.confirmee ? `${metres(x.d)}, mesurés sur place` : `≈ ${metres(x.d)}, relevés sur la carte, à mesurer`);
  const ou = emplacement(o, im), portes = (n: 'porte' | 'fenetre', s: string) => { const k = o.ouvertures.filter((x) => x.nature === n).length; return k ? `${k} ${s}${k > 1 ? 's' : ''}` : ''; }, ouvertures = [portes('porte', 'porte'), portes('fenetre', 'fenêtre')].filter(Boolean).join(' et ');
  return [
    ...titre('Le projet'), t(`${NOMS[o.type]}, ${ou}.`), t(`${dimensions(o)}.`), ...(estGroupe(o) ? (o.ecart ? [t(`Écart avec le mur : ${metres(o.ecart)}.`)] : []) : [t(`Emprise au sol créée : ${m2(im.empriseCm2)} m².`)]),
    ...(o.type === 'abri' && surface(d.declarant.plancherCree) !== null ? [t(`Surface de plancher créée : ${d.declarant.plancherCree} m².`)] : []),
    ...titre('Le terrain'), t(`${adresseTerrain(d)}.`), t(`Parcelle${d.terrain.parcelles.length > 1 ? 's' : ''} ${references(d)}, ${d.terrain.parcelles.reduce((s, p) => s + p.contenance, 0)} m² au cadastre.`),
    ...titre('L’implantation'), ...im.distances.map((x) => t(`Limite côté ${vent([x.b[0] - x.a[0], x.b[1] - x.a[1]])} : ${v(x)}.`)), ...(im.versMaison ? [t(`Maison : ${v(im.versMaison)}.`)] : []),
    ...titre('Les matériaux et les teintes'), ...materiaux(o).map((s) => t(`${s}.`)), ...(ouvertures ? [t(`Ouvertures : ${ouvertures}.`)] : []), ...(im.mur ? [t(`Maison existante : ${d.facade.materiaux || 'à préciser'}.`)] : []),
  ];
}
export const manquesNotice = (d: Dossier) => sections(d).filter((x) => x.s.includes('à préciser')).map((x) => `Notice, ${x.s.replace(/\.$/, '')}`);
export function notice(d: Dossier): Feuille {
  const f = page(d, 'Notice descriptive', 'Pièce facultative, jointe pour aider la mairie à comprendre le projet.');
  f.bloc(MARGE, 50, L - 2 * MARGE, 205, sections(d));
  f.bloc(MARGE, 266, L - 2 * MARGE, 14, [{ s: `Établie le ${dateFr(d.date)}, d’après les informations fournies par le déclarant.${d.poseur ? ` Poseur : ${d.poseur}.` : ''}`, taille: 3.2 }]);
  return f;
}
export function mandat(d: Dossier): Feuille {
  const m = d.mandat!, q = d.declarant, t = (s: string): Ligne => ({ s, taille: 4.3 }), vide: Ligne = { s: ' ', taille: 3 }, c = CADRE_MANDAT, domicile = [[q.numero, q.voie].filter(Boolean).join(' '), [q.codePostal, q.commune].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const f = page(d, 'Mandat', 'Pour déposer une déclaration préalable et échanger avec la mairie.');
  f.bloc(MARGE, 52, L - 2 * MARGE, c.y - 60, [
    { s: 'Je soussigné(e)', taille: 4.3 }, { s: [q.prenom, q.nom].filter(Boolean).join(' '), taille: 5, gras: true }, ...(domicile ? [t(`demeurant ${domicile},`)] : []), vide,
    t('donne mandat à'), { s: m.nom, taille: 5, gras: true }, t(`${m.adresse}, représenté(e) par ${m.representant},`), vide,
    t(`pour le projet suivant : ${NOMS[d.ouvrage.type].toLowerCase()}, ${adresseTerrain(d)}, parcelle${d.terrain.parcelles.length > 1 ? 's' : ''} ${references(d).replace(/([A-Z0-9]) (\d)/g, '$1\u00a0$2')}.`),
    ...titre('Ce que le mandat permet'),
    t('1. Déposer en mon nom la déclaration préalable de travaux que j’ai relue et signée.'), t('2. Échanger avec la mairie, recevoir ses courriers et ses demandes de pièces, et lui transmettre les compléments.'),
    ...titre('Ses limites'),
    t('Il ne permet pas de signer à ma place, ni de modifier le projet sans mon accord. Il prend fin avec la décision de la mairie. Je peux y mettre fin à tout moment, par écrit.'),
  ]);
  f.texte([MARGE, c.y + 5], d.lieuSignature ? `Fait à ${d.lieuSignature}` : 'Fait à', { taille: 4.3 }); f.texte([MARGE, c.y + 12], d.lieuSignature ? `le ${dateFr(d.date)}` : 'le', { taille: 4.3 });
  f.texte([c.x, c.y - 2], 'Signature du mandant', { taille: 4, gras: true });
  f.trait([[c.x, c.y], [c.x + c.l, c.y], [c.x + c.l, c.y + c.h], [c.x, c.y + c.h]], { ferme: true, ep: 0.25 });
  return f;
}

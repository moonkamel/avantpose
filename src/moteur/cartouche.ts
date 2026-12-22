import type { Dossier } from './dossier';
import { BLANC, CADRE, CARTOUCHE, Feuille, NOIR } from './feuille';

/** Codes imprimés sur le Cerfa 16702*03. Réglables ici si le formulaire change. */
export const CODES = { situation: 'DPC1', masse: 'DPC2', facades: 'DPC4', image: 'DPC6', proche: 'DPC7', loin: 'DPC8' };
export const adresseTerrain = (d: Dossier) => { const a = d.terrain.adresse; return `${[a.numero, a.voie].filter(Boolean).join(' ')}, ${a.codePostal} ${a.commune}`; };
export const references = (d: Dossier) => d.terrain.parcelles.map((p) => `${p.section} ${p.numero}`).join(', ');
export const dateFr = (iso: string) => iso.split('-').reverse().join('/');

export function cartouche(f: Feuille, d: Dossier, notes: { s: string; couleur?: string }[], nord = true, mentions: string[] = []) {
  const y = f.hauteur - CADRE - CARTOUCHE, L = f.largeur - 2 * CADRE, z = f.zone;
  f.trait([[CADRE, CADRE], [CADRE + L, CADRE], [CADRE + L, f.hauteur - CADRE], [CADRE, f.hauteur - CADRE]], { ferme: true, ep: 0.35, couche: 4 });
  f.trait([[z.x, y], [z.x + L, y]], { ep: 0.35, couche: 4 });
  const parts = [0.25, 0.26, 0.24, 0.25], x = [0]; for (const p of parts) x.push(x[x.length - 1] + p * L);
  for (const i of [1, 2, 3]) f.trait([[CADRE + x[i], y], [CADRE + x[i], y + CARTOUCHE]], { ep: 0.18, couche: 4 });
  const col = (i: number) => [CADRE + x[i] + 2.5, y + 1.5, parts[i] * L - 5] as const;
  { const [a, b, l] = col(0); f.bloc(a, b, l, CARTOUCHE - 3, [{ s: f.code, taille: 6, gras: true }, { s: f.titre, taille: 4, gras: true }, ...(d.fictif ? [{ s: 'Exemple fictif : personne, terrain et adresse inventés', taille: 2.8, gras: true }] : [])]); }
  { const [a, b, l] = col(1); f.bloc(a, b, l, CARTOUCHE - 3, [{ s: adresseTerrain(d), taille: 3.2, gras: true }, { s: `Parcelle${d.terrain.parcelles.length > 1 ? 's' : ''} ${references(d)}` }, { s: `Surface cadastrale : ${d.terrain.parcelles.reduce((s, p) => s + p.contenance, 0)} m²` }, { s: `Date : ${dateFr(d.date)}` }, ...(d.poseur ? [{ s: `Poseur : ${d.poseur}` }] : [])]); }
  { const [a, b, l] = col(2); f.bloc(a, b, l, CARTOUCHE - 3, notes.map((x) => ({ taille: 2.6, ...x }))); }
  const [a, b, l] = col(3);
  if (f.echelle) {
    f.texte([a, b + 4.4], `Échelle 1/${f.echelle.toLocaleString('fr-FR').replace(/\s/g, ' ')}`, { taille: 3.8, gras: true });
    // Règle graphique : la plus grande longueur ronde qui tient.
    const m = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5].find((k) => (k * 1000) / f.echelle <= l - 16)!, w = (m * 1000) / f.echelle;
    f.trait([[a, b + 8], [a + w, b + 8], [a + w, b + 9.4], [a, b + 9.4]], { ferme: true, ep: 0.18, couche: 4 });
    f.trait([[a, b + 8], [a + w / 2, b + 8], [a + w / 2, b + 9.4], [a, b + 9.4]], { ferme: true, ep: 0.18, fond: NOIR, couche: 4 });
    f.texte([a, b + 12.4], '0', { taille: 2.4 }); f.texte([a + w, b + 12.4], `${String(m).replace(".", ",")} m`, { taille: 2.4, ancre: 'middle' });
  }
  if (nord) {
    const cx = a + l - 4, cy = b + 6;
    f.trait([[cx, cy - 3], [cx + 2.2, cy + 4], [cx, cy + 2.4], [cx - 2.2, cy + 4]], { ferme: true, ep: 0.2, fond: BLANC, couche: 4 });
    f.trait([[cx, cy - 3], [cx, cy + 2.4], [cx - 2.2, cy + 4]], { ferme: true, ep: 0.2, fond: NOIR, couche: 4 });
    f.texte([cx, cy - 3.6], 'N', { taille: 3, gras: true, ancre: 'middle' });
  }
  f.bloc(a, b + 13.6, l, CARTOUCHE - 16.5, [...mentions, 'Établi d’après les cotes fournies par le déclarant. À imprimer à 100 %, sans ajuster à la page.'].map((s) => ({ s, taille: 2.4 })));
}

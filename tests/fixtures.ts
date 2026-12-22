import type { Dossier } from '@/moteur/dossier';
import type { Pt } from '@/moteur/geometrie';

export const rect = (x: number, y: number, l: number, h: number): Pt[] => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
export const tourner = (p: Pt[], deg: number): Pt[] => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };

/** Terrain fictif : 20 × 30 m, maison 10 × 8 m, rue au nord. */
export function dossierFictif(modif: (d: Dossier) => void = () => {}): Dossier {
  const d: Dossier = {
    terrain: {
      adresse: { numero: '12 bis', voie: 'rue des Tilleuls', codePostal: '28000', commune: 'Exempleville' },
      insee: '28085', origine: [588000, 6817000], point: [1000, 3000],
      parcelles: [{ prefixe: '000', section: 'AB', numero: '0123', contenance: 600 }],
      contour: rect(0, 0, 2000, 3000),
      voisins: [rect(-2000, 0, 2000, 3000), rect(2000, 0, 2000, 3000), rect(-500, -2500, 3000, 2500)],
      batiments: [rect(500, 1500, 1000, 800), rect(-1500, 1500, 900, 900), rect(2600, 1400, 900, 1000)],
    },
    maison: 0,
    ouvrage: { type: 'pergola', pose: 'accole', largeur: 400, profondeur: 300, hauteurMur: 280, hauteurJardin: 260, poteaux: 2, structure: 'Aluminium', teinte: 'gris anthracite (RAL 7016)', couverture: 'lames orientables' },
    implantation: { mur: 0, decalage: 100, centre: [1000, 700], angle: 0 },
    mesures: { 3: 600, 1: 1000 }, mesureMaison: null, longueursMurs: { 0: 1000 },
    facade: { hauteurEgout: 300, hauteurFaitage: 620, toit: 'egout', materiaux: 'enduit ton pierre, tuiles brunes', confirmee: true,
      ouvertures: [{ nature: 'porte', x: 190, allege: 0, largeur: 240, hauteur: 215 }, { nature: 'fenetre', x: 700, allege: 95, largeur: 120, hauteur: 120 }] },
    declarant: { nom: 'EXEMPLE-LEFÈVRE', prenom: 'Zoé Anaïs', naissance: '1980-02-01', communeNaissance: "Saint-Étienne-d'Exemple", departementNaissance: '28', paysNaissance: 'France', numero: '12 bis', voie: 'rue des Tilleuls', codePostal: '28000', commune: 'Exempleville', telephone: '0100000000', email: 'zoe@example.com', accordEmail: true, residence: 'principale', empriseExistante: '86,40' },
    poseur: '', date: '2026-12-22', fictif: true,
  };
  modif(d);
  return d;
}

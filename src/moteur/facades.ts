import { metres, NOMS, type Dossier } from './dossier';
import type { Pt } from './geometrie';
import { implanter } from './implantation';
import { cartouche, CODES } from './cartouche';
import { dessinerCote, ecrireCote, Feuille, hachures, NOIR, ROUGE, traitsCote } from './feuille';

type Vue = { titre: string; l: number; h: number; dessine: (f: Feuille, P: (x: number, y: number) => Pt) => void };
const BORD = 17, HAUT = 9, BAS = 17, POTEAU = 12, ROSE = '#fbe3e5';

const boite = (P: (x: number, y: number) => Pt, x: number, y: number, l: number, h: number): Pt[] => [P(x, y), P(x + l, y), P(x + l, y + h), P(x, y + h)];
const cote = (f: Feuille, a: Pt, b: Pt, e: Pt, s: string, couleur: string) => { const t = traitsCote(a, b, e); dessinerCote(f, t, couleur); return () => ecrireCote(f, ...t[0], s, couleur); };

function maison(f: Feuille, P: (x: number, y: number) => Pt, d: Dossier, L: number) {
  const { hauteurEgout: e, hauteurFaitage: h, toit, ouvertures } = d.facade;
  const forme: [number, number][] | null = toit === 'plat' ? null : toit === 'pignon' ? [[0, e], [L, e], [L / 2, h]] : toit === 'quatre_pans' ? [[0, e], [L, e], [L * 0.75, h], [L * 0.25, h]] : [[0, e], [L, e], [L, h], [0, h]];
  if (forme) { const p = forme.map((x) => P(...x)); hachures(f, p, 3, { couleur: '#9a9a9a' }); f.trait(p, { ferme: true, ep: 0.35 }); }
  f.trait(boite(P, 0, 0, L, e), { ferme: true, ep: 0.35 });
  for (const o of ouvertures) {
    f.trait(boite(P, o.x, o.allege, o.largeur, o.hauteur), { ferme: true, ep: 0.25, fond: '#f1f1f1' });
    f.trait([P(o.x + o.largeur / 2, o.allege), P(o.x + o.largeur / 2, o.allege + o.hauteur)], { ep: 0.15 });
  }
}
function ouvrageDeFace(f: Feuille, P: (x: number, y: number) => Pt, d: Dossier, x: number) {
  const { largeur: l, hauteurMur: m, hauteurJardin: j, poteaux: n } = d.ouvrage, haut = Math.max(m, j), bas = Math.min(m, j);
  if (haut > bas) f.trait(boite(P, x, bas, l, haut - bas), { ferme: true, couleur: ROUGE, ep: 0.35, fond: ROSE });
  f.trait(boite(P, x, j - 18, l, 18), { ferme: true, couleur: ROUGE, ep: 0.35, fond: ROSE });
  for (let i = 0; i < n; i++) f.trait(boite(P, x + ((l - POTEAU) * i) / Math.max(1, n - 1), 0, POTEAU, j - 18), { ferme: true, couleur: ROUGE, ep: 0.35, fond: ROSE });
}

export function planFacades(d: Dossier): Feuille[] {
  const im = implanter(d), o = d.ouvrage, L = im.mur?.longueur ?? 0, fa = d.facade, accole = !!im.mur;
  const sommet = fa.toit === 'plat' ? fa.hauteurEgout : fa.hauteurFaitage, haut = Math.max(o.hauteurMur, o.hauteurJardin), cotesMaison = (f: Feuille, P: (x: number, y: number) => Pt) => {
    const r = [cote(f, P(0, 0), P(0, fa.hauteurEgout), [-5, 0], metres(fa.hauteurEgout), NOIR)];
    if (sommet > fa.hauteurEgout) r.push(cote(f, P(0, 0), P(0, sommet), [-11, 0], metres(sommet), NOIR));
    r.push(cote(f, P(0, 0), P(L, 0), [0, 11], metres(L), NOIR));
    return r;
  };
  const cote2 = (f: Feuille, P: (x: number, y: number) => Pt, x: number) => cote(f, P(x, 0), P(x, haut), [5, 0], metres(haut), ROUGE);
  const profil: Vue = {
    titre: 'Après, vue de côté', l: o.profondeur, h: haut,
    dessine(f, P) {
      if (accole) { const m = [P(-35, 0), P(0, 0), P(0, haut + 25), P(-35, haut + 25)]; hachures(f, m, 1.4); f.trait(m, { ferme: true, ep: 0.35 }); }
      const p = o.profondeur, pos = accole ? [p - POTEAU] : [0, p - POTEAU];
      for (const x of pos) f.trait(boite(P, x, 0, POTEAU, (x ? o.hauteurJardin : o.hauteurMur) - 16), { ferme: true, couleur: ROUGE, ep: 0.35, fond: ROSE });
      f.trait([P(0, o.hauteurMur - 18), P(p, o.hauteurJardin - 18), P(p, o.hauteurJardin), P(0, o.hauteurMur)], { ferme: true, couleur: ROUGE, ep: 0.35, fond: ROSE });
      const c = [cote(f, P(p, 0), P(p, o.hauteurJardin), [5, 0], metres(o.hauteurJardin), ROUGE), cote(f, P(0, 0), P(p, 0), [0, 5], metres(p), ROUGE), cote(f, P(accole ? -35 : 0, 0), P(accole ? -35 : 0, o.hauteurMur), [-5, 0], metres(o.hauteurMur), ROUGE)];
      c.forEach((e) => e());
    },
  };
  const cotesFace = (f: Feuille, P: (x: number, y: number) => Pt, x: number, droite: number) => [cote2(f, P, droite), cote(f, P(x, 0), P(x + o.largeur, 0), [0, 5], metres(o.largeur), ROUGE)];
  const vues: Vue[] = accole ? [
    { titre: 'Avant', l: L, h: sommet, dessine(f, P) { maison(f, P, d, L); cotesMaison(f, P).forEach((e) => e()); } },
    { titre: 'Après', l: L, h: Math.max(sommet, haut), dessine(f, P) { maison(f, P, d, L); ouvrageDeFace(f, P, d, d.implantation.decalage); [...cotesFace(f, P, d.implantation.decalage, L), ...cotesMaison(f, P)].forEach((e) => e()); } },
    profil,
  ] : [
    { titre: 'Avant : pas de construction à cet endroit', l: o.largeur, h: haut, dessine() {} },
    { titre: 'Après, vue de face', l: o.largeur, h: haut, dessine(f, P) { ouvrageDeFace(f, P, d, 0); cotesFace(f, P, 0, o.largeur).forEach((e) => e()); } },
    profil,
  ];

  const rangs: number[][][] = [[[0, 1, 2]], [[0, 1], [2]], [[0], [1, 2]], [[0], [1], [2]]];
  for (const [LP, HP] of [[297, 210], [420, 297]]) for (const e of [50, 100, 200]) for (const r of rangs) {
    const f = new Feuille(LP, HP), z = f.zone, k = 10 / e, largeurVue = (i: number) => Math.max(vues[i].l * k + 2 * BORD, i ? 0 : 62), hauteurRang = (x: number[]) => Math.max(...x.map((i) => vues[i].h * k)) + HAUT + BAS;
    if (r.some((x) => x.reduce((s, i) => s + largeurVue(i), 0) > z.l) || r.reduce((s, x) => s + hauteurRang(x), 0) > z.h) continue;
    f.echelle = e; f.code = CODES.facades; f.titre = 'Façades, avant et après';
    let y = z.y; const libreV = (z.h - r.reduce((s, x) => s + hauteurRang(x), 0)) / r.length;
    for (const x of r) {
      const libreH = (z.l - x.reduce((s, i) => s + largeurVue(i), 0)) / x.length, sol = y + libreV / 2 + hauteurRang(x) - BAS; let gauche = z.x;
      for (const i of x) {
        const v = vues[i], w = largeurVue(i), ox = gauche + libreH / 2 + (w - v.l * k) / 2, P = (a: number, b: number): Pt => [ox + a * k, sol - b * k];
        f.texte([gauche + libreH / 2 + w / 2, sol - v.h * k - 4], v.titre, { taille: 3.6, gras: true, ancre: 'middle' });
        const terre: [Pt, Pt] = [[ox - (v === profil && accole ? 5 + 35 * k : 4), sol], [ox + v.l * k + 4, sol]];
        f.trait(terre, { ep: 0.5 });
        v.dessine(f, P);
        gauche += libreH + w;
      }
      y += libreV + hauteurRang(x);
    }
    cartouche(f, d, [
      { s: 'Noir : existant. Rouge : projet.' },
      ...(accole ? [{ s: `Façade ${im.mur!.orientation}. Existant : ${fa.materiaux || 'matériaux à préciser'}` }] : []),
      { s: `${NOMS[o.type]} : ${o.structure.toLowerCase()} ${o.teinte}`, couleur: ROUGE },
      { s: `Couverture : ${o.couverture}. ${o.poteaux} poteaux`, couleur: ROUGE },
    ], false);
    return [f];
  }
  throw new Error('Façade trop grande pour être dessinée au 1/200.');
}

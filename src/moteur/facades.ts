import { metres, type Dossier, type Face } from './dossier';
import { milieu, vent, type Pt } from './geometrie';
import { estGroupe, materiaux, NOMS, sommet } from './ouvrage';
import { implanter } from './implantation';
import { cartouche, CODES } from './cartouche';
import { dessinerCote, ecrireCote, BLANC, Feuille, hachures, NOIR, ROUGE, traitsCote } from './feuille';

type Vue = { titre: string; l: number; h: number; mur?: boolean; dessine: (f: Feuille, P: (x: number, y: number) => Pt) => void };
const BORD = 17, HAUT = 9, BAS = 17, POTEAU = 12, ROSE = '#fbe3e5';

const boite = (P: (x: number, y: number) => Pt, x: number, y: number, l: number, h: number): Pt[] => [P(x, y), P(x + l, y), P(x + l, y + h), P(x, y + h)];
const cote = (f: Feuille, a: Pt, b: Pt, e: Pt, s: string, couleur: string) => { const t = traitsCote(a, b, e); dessinerCote(f, t, couleur); return () => ecrireCote(f, ...t[0], s, couleur); };

type Rep = (x: number, y: number) => Pt;
const rouge = { ferme: true, couleur: ROUGE, ep: 0.35, fond: ROSE };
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

/** Une façade de l'abri, vue de l'extérieur. */
function faceAbri(f: Feuille, P: Rep, d: Dossier, face: Face, x0 = 0) {
  const { largeur, profondeur, hauteurMur: H, hauteurJardin, toit, ouvertures } = d.ouvrage, w = face === 'avant' || face === 'arriere' ? largeur : profondeur, B = toit === 'plat' ? H : hauteurJardin, front = face === 'avant' || face === 'arriere';
  const Q: Rep = (x, y) => P(x0 + x, y), mur = (y: number) => f.trait(boite(Q, 0, 0, w, y), rouge);
  const pan = (pts: [number, number][]) => { const p = pts.map(([x, y]) => Q(x, y)); f.trait(p, rouge); return p; };
  if (toit === 'plat') { mur(H); f.trait([Q(0, H - 12), Q(w, H - 12)], { couleur: ROUGE, ep: 0.2 }); }
  else if (toit === 'un_pan' && !front) { const g = face === 'gauche'; pan([[0, 0], [w, 0], [w, g ? B : H], [0, g ? H : B]]); }
  else if (toit === 'un_pan' && face === 'arriere') mur(H);
  else if (front === (toit === 'pignon')) { mur(B); pan([[0, B], [w, B], [w / 2, H]]); }
  else { mur(B); hachures(f, pan([[0, B], [w, B], [w, H], [0, H]]), 3, { couleur: '#e58a90', couche: 2 }); }
  for (const o of ouvertures) if (o.face === face) {
    f.trait(boite(Q, o.x, o.allege, o.largeur, o.hauteur), { ...rouge, ep: 0.25, fond: BLANC });
    if (o.nature === 'fenetre') f.trait([Q(o.x + o.largeur / 2, o.allege), Q(o.x + o.largeur / 2, o.allege + o.hauteur)], { couleur: ROUGE, ep: 0.15 });
  }
}
/** Grille et ventilateur : un rectangle et un cercle suffisent à reconnaître un groupe extérieur. */
function groupeDeFace(f: Feuille, P: Rep, d: Dossier, x: number) {
  const { largeur: l, hauteurMur: h, pied } = d.ouvrage, c = P(x + l * 0.4, pied + h / 2), k = P(1, 0)[0] - P(0, 0)[0];
  f.trait(boite(P, x, pied, l, h), rouge); f.cercle(c, Math.min(l * 0.33, h * 0.4) * k, { couleur: ROUGE, ep: 0.2 });
}

type Notes = { s: string; couleur?: string }[];
/** Range les vues sur une page, à la plus grande échelle qui les montre toutes. */
function disposer(d: Dossier, vues: Vue[], echelles: number[], titre: string, notes: Notes): Feuille {
  const n = vues.length, rangs: number[][][] = [];
  for (let m = 0; m < 2 ** (n - 1); m++) { const r: number[][] = [[0]]; for (let i = 1; i < n; i++) if (m & (2 ** (i - 1))) r.push([i]); else r.at(-1)!.push(i); rangs.push(r); }
  const ecart = (r: number[][]) => Math.max(...r.map((x) => x.length)) - Math.min(...r.map((x) => x.length));
  rangs.sort((a, b) => a.length - b.length || ecart(a) - ecart(b) || b[0].length - a[0].length);
  for (const [LP, HP] of [[297, 210], [420, 297]]) for (const e of echelles) for (const r of rangs) {
    const f = new Feuille(LP, HP), z = f.zone, k = 10 / e, largeurVue = (i: number) => Math.max(vues[i].l * k + 2 * BORD, 62), hauteurRang = (x: number[]) => Math.max(...x.map((i) => vues[i].h * k)) + HAUT + BAS;
    if (r.some((x) => x.reduce((s, i) => s + largeurVue(i), 0) > z.l) || r.reduce((s, x) => s + hauteurRang(x), 0) > z.h) continue;
    f.echelle = e; f.code = CODES.facades; f.titre = titre;
    let y = z.y; const libreV = (z.h - r.reduce((s, x) => s + hauteurRang(x), 0)) / r.length;
    for (const x of r) {
      const libreH = (z.l - x.reduce((s, i) => s + largeurVue(i), 0)) / x.length, sol = y + libreV / 2 + hauteurRang(x) - BAS; let gauche = z.x;
      for (const i of x) {
        const v = vues[i], w = largeurVue(i), ox = gauche + libreH / 2 + (w - v.l * k) / 2, P = (a: number, b: number): Pt => [ox + a * k, sol - b * k];
        f.texte([gauche + libreH / 2 + w / 2, sol - v.h * k - 4], v.titre, { taille: 3.6, gras: true, ancre: 'middle' });
        f.trait([[ox - (v.mur ? 5 + 35 * k : 4), sol], [ox + v.l * k + 4, sol]], { ep: 0.5 });
        v.dessine(f, P);
        gauche += libreH + w;
      }
      y += libreV + hauteurRang(x);
    }
    cartouche(f, d, notes, false);
    return f;
  }
  throw new Error(`Façade trop grande pour être dessinée au 1/${echelles.at(-1)}.`);
}

export function planFacades(d: Dossier): Feuille[] {
  const im = implanter(d), o = d.ouvrage, L = im.mur?.longueur ?? 0, fa = d.facade, accole = !!im.mur, groupe = estGroupe(o), x0 = d.implantation.decalage;
  const toitMaison = fa.toit === 'plat' ? fa.hauteurEgout : fa.hauteurFaitage, haut = sommet(o);
  const cotesMaison = (f: Feuille, P: Rep) => {
    const r = [cote(f, P(0, 0), P(0, fa.hauteurEgout), [-5, 0], metres(fa.hauteurEgout), NOIR)];
    if (toitMaison > fa.hauteurEgout) r.push(cote(f, P(0, 0), P(0, toitMaison), [-11, 0], metres(toitMaison), NOIR));
    r.push(cote(f, P(0, 0), P(L, 0), [0, 11], metres(L), NOIR));
    return r;
  };
  const cotesFace = (f: Feuille, P: Rep, x: number, droite: number) => [
    cote(f, P(droite, 0), P(droite, haut), [5, 0], metres(haut), ROUGE),
    cote(f, P(x, 0), P(x + o.largeur, 0), [0, 5], metres(o.largeur), ROUGE),
    ...(groupe && x > 0 ? [cote(f, P(0, 0), P(x, 0), [0, 5], metres(x), ROUGE)] : []),
  ];
  const deFace = (f: Feuille, P: Rep, x: number) => (o.type === 'abri' ? faceAbri(f, P, d, 'avant', x) : groupe ? groupeDeFace(f, P, d, x) : ouvrageDeFace(f, P, d, x));
  const murVuDeCote = (f: Feuille, P: Rep, h: number) => { const m = [P(-35, 0), P(0, 0), P(0, h), P(-35, h)]; hachures(f, m, 1.4); f.trait(m, { ferme: true, ep: 0.35 }); };
  const profil: Vue = {
    titre: 'Après, vue de côté', l: o.profondeur, h: haut, mur: accole,
    dessine(f, P) {
      if (accole) murVuDeCote(f, P, haut + 25);
      const p = o.profondeur, pos = accole ? [p - POTEAU] : [0, p - POTEAU];
      for (const x of pos) f.trait(boite(P, x, 0, POTEAU, (x ? o.hauteurJardin : o.hauteurMur) - 16), rouge);
      f.trait([P(0, o.hauteurMur - 18), P(p, o.hauteurJardin - 18), P(p, o.hauteurJardin), P(0, o.hauteurMur)], rouge);
      const c = [cote(f, P(p, 0), P(p, o.hauteurJardin), [5, 0], metres(o.hauteurJardin), ROUGE), cote(f, P(0, 0), P(p, 0), [0, 5], metres(p), ROUGE), cote(f, P(accole ? -35 : 0, 0), P(accole ? -35 : 0, o.hauteurMur), [-5, 0], metres(o.hauteurMur), ROUGE)];
      c.forEach((e) => e());
    },
  };
  const avantApres: Vue[] = [
    { titre: 'Avant', l: L, h: toitMaison, dessine(f, P) { maison(f, P, d, L); cotesMaison(f, P).forEach((e) => e()); } },
    { titre: 'Après', l: L, h: Math.max(toitMaison, haut), dessine(f, P) { maison(f, P, d, L); deFace(f, P, x0); [...cotesFace(f, P, x0, L), ...cotesMaison(f, P)].forEach((e) => e()); } },
  ];
  const notes: Notes = [
    { s: 'Noir : existant. Rouge : projet.' },
    ...(accole ? [{ s: `Façade ${im.mur!.orientation}. Existant : ${fa.materiaux || 'matériaux à préciser'}` }] : []),
    ...(!accole ? [{ s: 'Avant : pas de construction ici.' }] : []),
    { s: NOMS[o.type], couleur: ROUGE }, ...materiaux(o).map((s) => ({ s, couleur: ROUGE })),
  ];
  const titre = 'Façades, avant et après', E = [50, 100, 200];

  if (groupe) {
    const p = o.profondeur, h = o.hauteurMur, vertical = (f: Feuille, P: Rep, x: number, s: number) => [cote(f, P(x, o.pied), P(x, haut), [5 * s, 0], metres(h), ROUGE), ...(o.pied ? [cote(f, P(x, 0), P(x, o.pied), [5 * s, 0], metres(o.pied), ROUGE)] : [])];
    const details: Vue[] = [
      { titre: 'Le groupe, vu de face', l: o.largeur, h: haut, dessine(f, P) { groupeDeFace(f, P, d, 0); [...vertical(f, P, o.largeur, 1), cote(f, P(0, 0), P(o.largeur, 0), [0, 5], metres(o.largeur), ROUGE)].forEach((e) => e()); } },
      { titre: 'Le groupe, vu de côté', l: o.ecart + p, h: haut + 25, mur: true, dessine(f, P) {
        murVuDeCote(f, P, haut + 25); f.trait(boite(P, o.ecart, o.pied, p, h), rouge);
        [...vertical(f, P, o.ecart + p, 1), cote(f, P(o.ecart, 0), P(o.ecart + p, 0), [0, 5], metres(p), ROUGE), ...(o.ecart ? [cote(f, P(0, 0), P(o.ecart, 0), [0, 5], metres(o.ecart), ROUGE)] : [])].forEach((e) => e());
      } },
    ];
    return [disposer(d, avantApres, E, titre, notes), disposer(d, details, [20, 25, 50], 'Détail du groupe extérieur', notes)];
  }
  if (o.type === 'abri') {
    const [q0, q1, q2, q3] = im.emprise, a = milieu(q0, q1), b = milieu(q2, q3), n: Pt = [b[0] - a[0], b[1] - a[1]];
    const vers: Record<Face, Pt> = { avant: n, arriere: [-n[0], -n[1]], gauche: [n[1], -n[0]], droite: [-n[1], n[0]] };
    const vue = (face: Face): Vue => {
      const front = face === 'avant' || face === 'arriere', w = front ? o.largeur : o.profondeur, B = o.toit === 'plat' ? o.hauteurMur : o.hauteurJardin;
      return { titre: `Façade ${vent(vers[face])}`, l: w, h: haut, dessine(f, P) {
        faceAbri(f, P, d, face);
        [cote(f, P(w, 0), P(w, haut), [5, 0], metres(haut), ROUGE), ...(B !== haut ? [cote(f, P(0, 0), P(0, B), [-5, 0], metres(B), ROUGE)] : []), cote(f, P(0, 0), P(w, 0), [0, 5], metres(w), ROUGE)].forEach((e) => e());
      } };
    };
    if (accole) return [disposer(d, avantApres, E, titre, notes), disposer(d, [vue('avant'), vue('gauche'), vue('droite')], E, 'Façades de l’abri', notes)];
    return [disposer(d, (['avant', 'arriere', 'gauche', 'droite'] as Face[]).map(vue), E, titre, notes)];
  }
  if (accole) return [disposer(d, [...avantApres, profil], E, titre, notes)];
  return [disposer(d, [
    { titre: 'Après, vue de face', l: o.largeur, h: haut, dessine(f, P) { ouvrageDeFace(f, P, d, 0); cotesFace(f, P, 0, o.largeur).forEach((e) => e()); } }, profil,
  ], E, titre, notes)];
}

import { m2, metres, type Dossier } from './dossier';
import { estGroupe, projete, texteHauteur } from './ouvrage';
import { dedans, enveloppe, type Pt } from './geometrie';
import { dessinerVues, legendeVues, vuesDe } from './vues';
import { centre, coteRue, implanter, type DistanceLimite, type Implante } from './implantation';
import { cartouche, CODES, references } from './cartouche';
import { couper, dessinerCote, ecrireCote, etiquette, Feuille, GRIS, hachures, NOIR, ROUGE, ruban, seTouchent, traitsCote } from './feuille';

export type FeuilleMasse = Feuille & { distances?: DistanceLimite[] };
const ECHELLES = [100, 200, 250, 500], MARGE = 9;
const FORMATS: [number, number][] = [[297, 210], [420, 297]];

function emprisePapier(pts: Pt[]) { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return { x0: Math.min(...x), y0: Math.min(...y), l: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; }

/** Le plan de masse, plus une feuille de détail quand l'échelle est petite. */
export function planMasse(d: Dossier): FeuilleMasse[] {
  const im = implanter(d), b = emprisePapier([...im.contour, ...im.emprise]);
  const tient = (e: number, [L, H]: [number, number]) => { const z = new Feuille(L, H).zone; return (b.l * 10) / e <= z.l - 2 * MARGE && (b.h * 10) / e <= z.h - 2 * MARGE; };
  let choix: [number, [number, number]] | undefined;
  for (const f of FORMATS) choix ??= ECHELLES.filter((e) => tient(e, f)).map((e): [number, [number, number]] => [e, f])[0];
  for (const f of FORMATS) choix ??= tient(1000, f) ? [1000, f] : undefined;
  if (!choix) throw new Error('Terrain trop grand pour un plan au 1/1000.');
  const [echelle, format] = choix, groupe = estGroupe(d.ouvrage), detail = echelle >= 500 || groupe;
  const pages = [dessiner(d, im, echelle, format, [b.x0 + b.l / 2, b.y0 + b.h / 2], detail ? 'ensemble' : 'complet')];
  if (detail) pages.push(dessiner(d, im, groupe ? 50 : 200, FORMATS[0], centre(im.emprise), 'detail'));
  return pages;
}

function dessiner(d: Dossier, im: Implante, echelle: number, [L, H]: [number, number], milieuTerrain: Pt, genre: 'complet' | 'ensemble' | 'detail'): FeuilleMasse {
  const f: FeuilleMasse = new Feuille(L, H), z = f.zone, k = 10 / echelle;
  f.echelle = echelle; f.code = CODES.masse; f.titre = genre === 'detail' ? 'Plan de masse, détail de l’ouvrage' : 'Plan de masse'; f.distances = im.distances;
  const P = (p: Pt): Pt => [z.x + z.l / 2 + (p[0] - milieuTerrain[0]) * k, z.y + z.h / 2 - (p[1] - milieuTerrain[1]) * k];
  const segments = (c: Pt[]) => c.map((a, i): [Pt, Pt] => [a, c[(i + 1) % c.length]]);
  const coupes = (c: Pt[]) => segments(c.map(P)).map(([a, b]) => couper(a, b, z)).filter((s): s is [Pt, Pt] => !!s);
  const dansZone = (c: Pt[]) => c.every(([x, y]) => x >= z.x && x <= z.x + z.l && y >= z.y && y <= z.y + z.h);
  const contour = (c: Pt[], s: Parameters<Feuille['trait']>[1]) => { const p = c.map(P); if (dansZone(p)) f.trait(p, { ...s, ferme: true }); else for (const t of coupes(c)) f.trait(t, s); };

  for (const v of im.voisins) for (const s of coupes(v)) f.trait(s, { couleur: '#b5b5b5', ep: 0.18, couche: 0 });
  const surTerrain = (b: Pt[]) => dedans(im.contour, centre(b));
  for (const b of im.autres.filter((b) => !surTerrain(b))) contour(b, { couleur: GRIS, ep: 0.18, couche: 0 });
  contour(im.contour, { ep: 0.55 });
  const existants = [...(im.maison ? [im.maison] : []), ...im.autres.filter(surTerrain)];
  for (const b of existants) { hachures(f, b.map(P)); contour(b, { ep: 0.35 }); }

  const e = im.emprise.map(P), c = centre(e);
  f.trait(e, { ferme: true, couleur: ROUGE, ep: 0.55, fond: '#fbe3e5' });

  const arbres = d.arbres.filter((a) => dansZone([P(a.position)]));
  for (const a of arbres) {
    const p = P(a.position), r = Math.max(1.8, 150 * k), s = { couleur: a.garde ? NOIR : ROUGE, ep: 0.25 }, x = a.garde ? 0.8 : r * 0.71;
    f.cercle(p, r, s); f.trait([[p[0] - x, p[1] - x], [p[0] + x, p[1] + x]], s); f.trait([[p[0] - x, p[1] + x], [p[0] + x, p[1] - x]], s);
  }
  const nommer = dessinerVues(f, genre === 'detail' ? [] : vuesDe(d), P, 11);

  const souples = [...arbres.map((a) => { const p = P(a.position), r = Math.max(1.8, 150 * k); return ruban([p[0] - r, p[1]], [p[0] + r, p[1]], r); }), ...segments(e).map((s) => ruban(...s)), ...coupes(im.contour).map((s) => ruban(...s)), ...existants.flatMap(coupes).map((s) => ruban(...s))];
  // Une valeur se lit mal sur des hachures : on écrit ailleurs si possible.
  const evite = [...souples, ...existants.map((b) => enveloppe(b.map(P)))];
  const valeur = (x: { d: number; confirmee: boolean }) => `${x.confirmee ? '' : '≈ '}${metres(x.d)}`;
  // 1. Les distances, dont la place est imposée.
  const fixes = [...im.distances, ...(im.versMaison ? [im.versMaison] : [])].map((m) => ({ m, a: P(m.a), b: P(m.b) })).filter((x) => x.m.d > 0 && dansZone([x.a, x.b]));
  for (const x of fixes) dessinerCote(f, traitsCote(x.a, x.b), ROUGE);
  // 2. Largeur et avancée, du côté où il y a la place.
  if (genre !== 'ensemble') {
    const cote = (cotes: [number, number][], cm: number) => {
      const t = metres(cm);
      for (const secours of [false, true]) for (const ecart of [4.5, 8, 11.5, 15]) for (const [i, j] of cotes) {
        const [a, b] = [e[i], e[j]], n = Math.hypot(b[0] - a[0], b[1] - a[1]); let v: Pt = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n];
        if ((a[0] + b[0] - 2 * c[0]) * v[0] + (a[1] + b[1] - 2 * c[1]) * v[1] < 0) v = [-v[0], -v[1]];
        const traits = traitsCote(a, b, [v[0] * ecart, v[1] * ecart]);
        const q = traits.map((s) => ruban(...s));
        if (!q.every((r) => r.every(([x, y]) => x > z.x + 1 && x < z.x + z.l - 1 && y > z.y + 1 && y < z.y + z.h - 1)) || f.textes.some((t) => q.some((r) => seTouchent(r, t.coins, 0.5)))) continue;
        const avant = f.cotes.length; f.cotes.push(...q);
        const ok = ecrireCote(f, ...traits[0], t, ROUGE, secours ? [] : evite, true);
        f.cotes.length = avant;
        if (!ok) continue;
        dessinerCote(f, traits, ROUGE); ecrireCote(f, ...traits[0], t, ROUGE, evite);
        return;
      }
      etiquette(f, c, [t], ROUGE, evite);
    };
    cote(im.mur ? [[3, 2]] : [[3, 2], [0, 1]], d.ouvrage.largeur);
    cote([[1, 2], [0, 3]], d.ouvrage.profondeur);
  }
  for (const x of fixes) ecrireCote(f, x.a, x.b, valeur(x.m), ROUGE, evite);

  // 3. Les noms.
  const nom = projete(d.ouvrage), lignes = [nom, ...texteHauteur(d.ouvrage)];
  const st = { taille: 3, gras: true, couleur: ROUGE, ancre: 'middle' as const }, dedansOuvrage = lignes.map((s, i) => f.coins([c[0], c[1] - 0.6 + i * 3.9], s, st));
  if (dedansOuvrage.every((q) => f.libre(q, souples)) && dedansOuvrage.flat().every((x) => dedans(e, x))) lignes.forEach((s, i) => f.texte([c[0], c[1] - 0.6 + i * 3.9], s, st));
  else etiquette(f, c, lignes, ROUGE, evite, 8, existants.map((b) => enveloppe(b.map(P))), [...im.voisins, ...im.autres.filter((b) => !surTerrain(b))].flatMap(coupes).map((s) => ruban(...s)));
  nommer(evite);
  const poser = (s: string, points: Pt[], style: { taille?: number; couleur?: string; angle?: number; gras?: boolean }, dansQuoi?: Pt[]) => {
    for (const taille of [style.taille ?? 3, 2.4]) for (const p of points) {
      const x = { ...style, taille, ancre: 'middle' as const, fond: true }, q = f.coins(p, s, x);
      if (f.libre(q, souples) && (!dansQuoi || q.every((c) => dedans(dansQuoi, c)))) { f.texte(p, s, x); return; }
    }
  };
  const grille = (c: Pt[], pas = 5): Pt[] => { const m = centre(c), b = emprisePapier(c), r: Pt[] = [m]; for (let x = b.x0 + pas; x < b.x0 + b.l; x += pas) for (let y = b.y0 + pas; y < b.y0 + b.h; y += pas) if (dedans(c, [x, y])) r.push([x, y]); return r.sort((p, q) => Math.hypot(p[0] - m[0], p[1] - m[1]) - Math.hypot(q[0] - m[0], q[1] - m[1])).slice(0, 400); };
  existants.forEach((b, i) => { const p = b.map(P); poser(im.maison && i === 0 ? 'Maison' : 'Bâtiment', grille(p, 4), { gras: true }, p); });
  { const p = im.contour.map(P); poser(`Terrain : ${references(d)}`, grille(p).reverse().filter((x) => !existants.some((b) => dedans(b.map(P), x))), { taille: 3 }, p); }
  const rue = coteRue(d, im.contour);
  if (rue) {
    const a = P(rue.a), b = P(rue.b), voie = d.terrain.adresse.voie; let u: Pt = [b[0] - a[0], b[1] - a[1]]; if (u[0] < 0) u = [-u[0], -u[1]];
    const angle = (Math.atan2(u[1], u[0]) * 180) / Math.PI, v: Pt = [rue.normale[0], -rue.normale[1]];
    if (voie) poser(voie, [5, 6.5, 3.6].flatMap((r) => [0.5, 0.35, 0.65, 0.2, 0.8].map((t): Pt => [a[0] + (b[0] - a[0]) * t + v[0] * r, a[1] + (b[1] - a[1]) * t + v[1] * r])), { couleur: '#444444', angle });
  }

  const approx = f.textes.some((t) => t.texte.startsWith('≈'));
  cartouche(f, d, [
    { s: 'Noir : existant. Rouge : projet. Gris : voisinage.' },
    { s: `${nom} : ${metres(d.ouvrage.largeur)} × ${metres(d.ouvrage.profondeur)}, ${texteHauteur(d.ouvrage).join(', ')}`, couleur: ROUGE },
    ...(estGroupe(d.ouvrage) ? [] : [{ s: `Emprise au sol créée : ${m2(im.empriseCm2)} m²`, couleur: ROUGE }]),
    ...(genre === 'ensemble' ? [{ s: 'Cotes de l’ouvrage : voir la feuille de détail.' }] : []),
    ...(genre === 'detail' ? [] : legendeVues(d)),
    ...(arbres.length ? [{ s: `Rond ${[arbres.some((a) => a.garde) && 'noir : arbre gardé', arbres.some((a) => !a.garde) && 'rouge barré : arbre supprimé'].filter(Boolean).join('. Rond ')}.` }] : []),
    ...(approx ? [{ s: '≈ : relevé sur la carte, à mesurer sur place' }] : []),
  ], true, [d.fictif ? 'Terrain inventé.' : 'Fond : cadastre (DGFiP, IGN).']);
  return f;
}

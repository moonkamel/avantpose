import L from './largeurs.json';
import type { Pt } from './geometrie';

/** Une page de plan : un SVG dont l'unité est le millimètre de papier. Pas de <pattern> : la bibliothèque PDF ne le supporte pas. */
export const NOIR = '#000000', ROUGE = '#d3101d', GRIS = '#8a8a8a', BLANC = '#ffffff';
export const CADRE = 10, CARTOUCHE = 31;
type Texte = { texte: string; coins: Pt[] };
type StyleTrait = { couleur?: string; ep?: number; ferme?: boolean; fond?: string; tirets?: [number, number]; opacite?: number; couche?: number };
type StyleTexte = { taille?: number; gras?: boolean; couleur?: string; ancre?: 'start' | 'middle' | 'end'; angle?: number; fond?: boolean };

const LARGEURS = L as Record<'400' | '700', Record<string, number>>;
export const largeurTexte = (s: string, taille: number, gras = false) => [...s].reduce((t, c) => t + (LARGEURS[gras ? '700' : '400'][c] ?? 0.6), 0) * taille;
const n = (x: number) => String(Math.round(x * 1000) / 1000);
const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function seTouchent(a: Pt[], b: Pt[], marge = 0): boolean {
  for (const p of [a, b]) for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i], [u, v] = p[(i + 1) % p.length], k = Math.hypot(x - u, y - v);
    if (k < 1e-9) continue;
    const pr = (q: Pt[]) => q.map((c) => (c[0] * (y - v) + c[1] * (u - x)) / k), A = pr(a), B = pr(b);
    if (Math.max(...A) + marge <= Math.min(...B) || Math.max(...B) + marge <= Math.min(...A)) return false;
  }
  return true;
}
export const ruban = (a: Pt, b: Pt, e = 0.1): Pt[] => {
  const k = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / k) * e, y = ((b[0] - a[0]) / k) * e;
  return [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]];
};

export class Feuille {
  textes: Texte[] = [];
  cotes: Pt[][] = [];
  images: string[] = [];
  echelle = 0;
  titre = '';
  code = '';
  private couches: string[][] = [[], [], [], [], []];
  constructor(public largeur = 297, public hauteur = 210) {}
  /** Zone de dessin, au-dessus du cartouche. */
  get zone() { return { x: CADRE, y: CADRE, l: this.largeur - 2 * CADRE, h: this.hauteur - 2 * CADRE - CARTOUCHE }; }

  trait(points: Pt[], { couleur = NOIR, ep = 0.25, ferme = false, fond, tirets, opacite, couche = 2 }: StyleTrait = {}) {
    if (tirets) {
      const tour = ferme ? [...points, points[0]] : points;
      for (let i = 1; i < tour.length; i++) {
        const [a, b] = [tour[i - 1], tour[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), p = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / d, a[1] + ((b[1] - a[1]) * t) / d];
        for (let t = 0; t < d; t += tirets[0] + tirets[1]) this.trait([p(t), p(Math.min(d, t + tirets[0]))], { couleur, ep, couche });
      }
      return;
    }
    const d = points.map((p, i) => `${i ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`).join(' ') + (ferme ? ' Z' : '');
    this.couches[couche].push(`<path d="${d}" fill="${fond ?? 'none'}" stroke="${ep ? couleur : 'none'}" stroke-width="${n(ep)}"${opacite === undefined ? '' : ` fill-opacity="${opacite}"`}/>`);
  }
  cercle(c: Pt, r: number, s: StyleTrait = {}) {
    this.trait(Array.from({ length: 48 }, (_, i): Pt => [c[0] + r * Math.cos((i * Math.PI) / 24), c[1] + r * Math.sin((i * Math.PI) / 24)]), { ...s, ferme: true });
  }
  coins(p: Pt, s: string, { taille = 3, gras = false, ancre = 'start', angle = 0 }: StyleTexte = {}): Pt[] {
    const l = largeurTexte(s, taille, gras), x = ancre === 'middle' ? -l / 2 : ancre === 'end' ? -l : 0, t = (angle * Math.PI) / 180;
    return ([[x, -0.76 * taille], [x + l, -0.76 * taille], [x + l, 0.22 * taille], [x, 0.22 * taille]] as Pt[]).map(([u, v]) => [p[0] + u * Math.cos(t) - v * Math.sin(t), p[1] + u * Math.sin(t) + v * Math.cos(t)]);
  }
  texte(p: Pt, s: string, style: StyleTexte = {}) {
    if (!s) return;
    const { taille = 3, gras = false, couleur = NOIR, ancre = 'start', angle = 0, fond = false } = style, coins = this.coins(p, s, style);
    if (fond) this.trait(coins, { ferme: true, fond: BLANC, ep: 0, couche: 1 });
    // L'ancrage est calculé ici : écran et PDF placent ainsi le texte au même endroit.
    const l = largeurTexte(s, taille, gras), dx = ancre === 'middle' ? -l / 2 : ancre === 'end' ? -l : 0;
    this.couches[4].push(`<g transform="translate(${n(p[0])} ${n(p[1])}) rotate(${n(angle)})"><text x="${n(dx)}" y="0" font-family="Sofia Sans" font-size="${n(taille)}" font-weight="${gras ? 700 : 400}" fill="${couleur}">${echapper(s)}</text></g>`);
    this.textes.push({ texte: s, coins });
  }
  image(href: string, x: number, y: number, l: number, h: number) {
    this.images.push(href);
    this.couches[0].push(`<image href="${echapper(href)}" x="${n(x)}" y="${n(y)}" width="${n(l)}" height="${n(h)}" preserveAspectRatio="none"/>`);
  }
  /** Le quadrilatère est-il dans la zone de dessin, sans toucher un texte, une cote ni un des obstacles ? */
  libre(q: Pt[], obstacles: Pt[][] = []) {
    const z = this.zone;
    return q.every(([x, y]) => x > z.x + 1 && x < z.x + z.l - 1 && y > z.y + 1 && y < z.y + z.h - 1)
      && ![...this.textes.map((t) => t.coins), ...this.cotes, ...obstacles].some((o) => seTouchent(q, o, 0.5));
  }
  /** Coupe un texte en lignes, réduit la taille s'il ne tient pas. */
  bloc(x: number, y: number, l: number, h: number, lignes: { s: string; taille?: number; gras?: boolean; couleur?: string }[]) {
    for (let k = 1; k > 0.4; k -= 0.05) {
      const r: { s: string; t: number; gras?: boolean; couleur?: string }[] = [];
      for (const { s, taille = 2.8, gras, couleur } of lignes) {
        let ligne = '';
        for (const mot of s.split(' ')) {
          const essai = ligne ? `${ligne} ${mot}` : mot;
          if (ligne && largeurTexte(essai, taille * k, gras) > l) { r.push({ s: ligne, t: taille * k, gras, couleur }); ligne = mot; } else ligne = essai;
        }
        r.push({ s: ligne, t: taille * k, gras, couleur });
      }
      if (k > 0.45 && (r.reduce((t, a) => t + a.t * 1.28, 0) > h || r.some((a) => largeurTexte(a.s, a.t, a.gras) > l))) continue;
      let yy = y;
      for (const a of r) { yy += a.t * 1.28; this.texte([x, yy - a.t * 0.4], a.s, { taille: a.t, gras: a.gras, couleur: a.couleur }); }
      return;
    }
  }
  svg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.largeur}mm" height="${this.hauteur}mm" viewBox="0 0 ${this.largeur} ${this.hauteur}">${this.couches.flat().join('')}</svg>`;
  }
}

/** Garde ce qui est dans le rectangle. */
export function couper(a: Pt, b: Pt, z: { x: number; y: number; l: number; h: number }): [Pt, Pt] | null {
  let s = 0, e = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - z.x], [dx, z.x + z.l - a[0]], [-dy, a[1] - z.y], [dy, z.y + z.h - a[1]]]) {
    if (p === 0) { if (q < 0) return null; } else if (p < 0) s = Math.max(s, q / p); else e = Math.min(e, q / p);
  }
  return s < e ? [[a[0] + dx * s, a[1] + dy * s], [a[0] + dx * e, a[1] + dy * e]] : null;
}
/** Hachures à 45°, tracées ligne par ligne. */
export function hachures(f: Feuille, contour: Pt[], pas = 1.6, style: StyleTrait = {}) {
  const v = contour.map(([x, y]) => x + y);
  for (let c = Math.ceil(Math.min(...v) / pas) * pas; c < Math.max(...v); c += pas) {
    const xs: number[] = [];
    contour.forEach((a, i) => { const b = contour[(i + 1) % contour.length], p = a[0] + a[1] - c, q = b[0] + b[1] - c; if (p > 0 !== q > 0) xs.push(a[0] + ((b[0] - a[0]) * p) / (p - q)); });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const s = couper([xs[i], c - xs[i]], [xs[i + 1], c - xs[i + 1]], f.zone);
      if (s) f.trait(s, { ep: 0.12, couche: 0, ...style });
    }
  }
}
/** Trait de cote : ligne, attaches et petites barres. `e` : écart avec l'objet mesuré. */
export function traitsCote(a: Pt, b: Pt, e: Pt = [0, 0]): [Pt, Pt][] {
  const p: Pt = [a[0] + e[0], a[1] + e[1]], q: Pt = [b[0] + e[0], b[1] + e[1]], r: [Pt, Pt][] = [[p, q]], k = Math.hypot(e[0], e[1]);
  if (k > 0.1) for (const [x, y] of [[a, p], [b, q]]) r.push([[x[0] + e[0] / k * 0.8, x[1] + e[1] / k * 0.8], [y[0] + e[0] / k, y[1] + e[1] / k]]);
  return r;
}
export function dessinerCote(f: Feuille, traits: [Pt, Pt][], couleur: string) {
  const [[p, q]] = traits, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u: Pt = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], t: Pt = [(u[0] - u[1]) * 0.9, (u[1] + u[0]) * 0.9];
  for (const s of traits) { f.trait(s, { couleur, ep: 0.18, couche: 3 }); f.cotes.push(ruban(...s)); }
  for (const c of [p, q]) f.trait([[c[0] - t[0], c[1] - t[1]], [c[0] + t[0], c[1] + t[1]]], { couleur, ep: 0.3, couche: 3 });
}
/** Écrit la valeur près de sa ligne, là où il y a la place. `souples` : traits à éviter si possible. */
export function ecrireCote(f: Feuille, p: Pt, q: Pt, s: string, couleur: string, souples: Pt[][] = [], essai = false): boolean {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let u: Pt = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
  if (u[0] < -0.001 || (Math.abs(u[0]) <= 0.001 && u[1] > 0)) u = [-u[0], -u[1]];
  const angle = (Math.atan2(u[1], u[0]) * 180) / Math.PI, v: Pt = [-u[1], u[0]], m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  for (const obstacles of essai ? [souples] : [souples, []]) for (const taille of [3, 2.6]) {
    const w = largeurTexte(s, taille, true), au: number[] = [0];
    for (let k = 1; k <= 6; k++) { const x = (L / 2 - w / 2 - 0.6) * (k / 6); if (x > 0) au.push(x, -x); }
    const bouts = [L / 2 + w / 2 + 1.2, -(L / 2 + w / 2 + 1.2)], ecarts = [-1.4, 0.8 + 0.76 * taille, -3.8, 3.4 + 0.76 * taille];
    for (const [ecart, t] of [...ecarts.flatMap((e) => au.map((t) => [e, t])), ...[0.27 * taille, ...ecarts].flatMap((e) => bouts.map((t) => [e, t]))]) {
      const c: Pt = [m[0] + u[0] * t + v[0] * ecart, m[1] + u[1] * t + v[1] * ecart], st: StyleTexte = { taille, gras: true, couleur, ancre: 'middle', angle, fond: true };
      if (f.libre(f.coins(c, s, st), obstacles)) { if (!essai) f.texte(c, s, st); return true; }
    }
  }
  return essai ? false : etiquette(f, m, [s], couleur, souples);
}
/** Texte horizontal relié à un point par un trait fin. */
export function etiquette(f: Feuille, c: Pt, lignes: string[], couleur: string, souples: Pt[][] = [], rayon = 6, barrieres: Pt[][] = [], voisinage: Pt[][] = []): boolean {
  // D'abord sans que le trait traverse un bâtiment ni que le texte morde sur le voisinage.
  for (const [obstacles, murs] of [[[...souples, ...voisinage], barrieres], [souples, barrieres], [souples, []], [[], []]]) for (const taille of [3, 2.6, 2.2]) for (let r = rayon; r < 90; r += 3) for (let k = 0; k < 24; k++) {
    const t = -Math.PI / 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12), a: Pt = [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], droite = Math.cos(t) >= 0;
    const st: StyleTexte = { taille, gras: true, couleur, ancre: droite ? 'start' : 'end', fond: true }, h = taille * 1.3;
    const pos = lignes.map((_, i): Pt => [a[0] + (droite ? 1 : -1), a[1] + i * h + 0.27 * taille]);
    if (!lignes.every((s, i) => f.libre(f.coins(pos[i], s, st), obstacles))) continue;
    const trait = ruban(c, a);
    if ([...f.textes.map((x) => x.coins), ...murs].some((o) => seTouchent(trait, o, 0.2))) continue;
    f.trait([c, a], { couleur, ep: 0.15, couche: 3 }); f.cotes.push(ruban([c[0] + (a[0] - c[0]) * 0.02, c[1] + (a[1] - c[1]) * 0.02], a));
    lignes.forEach((s, i) => f.texte(pos[i], s, st));
    return true;
  }
  return false;
}

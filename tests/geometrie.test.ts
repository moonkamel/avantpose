import { describe, expect, it } from 'vitest';
import { aire, ajusterMur, appliquerDistances, contient, distance, limites, limitesProches, murs, placerAccole, placerIsole, type Pt } from '@/moteur/geometrie';

// Terrain fictif : 20 m (est-ouest) sur 30 m, coin sud-ouest à l'origine. Maison 10 × 8 m.
const terrain: Pt[] = [[0, 0], [2000, 0], [2000, 3000], [0, 3000]];
const maison: Pt[] = [[500, 1500], [1500, 1500], [1500, 2300], [500, 2300]];
const sud = () => murs(maison).find((m) => m.orientation === 'sud')!;

describe('terrain fictif, distances calculées à la main', () => {
  it('surface en cm²', () => expect(aire(terrain)).toBe(6_000_000));
  it('quatre murs orientés, début à gauche vu du jardin', () => {
    expect(murs(maison).map((m) => m.orientation).sort()).toEqual(['est', 'nord', 'ouest', 'sud']);
    expect(sud().a).toEqual([500, 1500]);
    expect(sud().longueur).toBe(1000);
  });
  it('le sens du contour ne change rien', () => expect(murs([...maison].reverse()).find((m) => m.orientation === 'sud')!.a).toEqual([500, 1500]));
  it('pergola accolée 4 × 3 m, à 1 m du coin', () => {
    const e = placerAccole(sud(), 100, 400, 300);
    const l = limitesProches(e, terrain, maison);
    // ouest : 500 + 100 = 600 ; sud : 1500 - 300 = 1200 ; est : 2000 - 1000 = 1000
    expect(l.map((x) => Math.round(x.d))).toEqual([600, 1000]);
  });
  it('la distance se mesure au milieu du côté en regard, pas le long du mur', () => {
    const [ouest] = limitesProches(placerAccole(sud(), 100, 400, 300), terrain, maison);
    expect(ouest.a[1]).toBeCloseTo(1350); expect(ouest.b[1]).toBeCloseTo(1350);
  });
  it('une limite cachée derrière la maison n’est pas retenue', () => {
    const e = placerAccole(murs(maison).find((m) => m.orientation === 'nord')!, 300, 400, 300);
    expect(l0(e)).toEqual([400, 800]);
  });
  const l0 = (e: Pt[]) => limitesProches(e, terrain, maison).map((x) => Math.round(x.d));
  it('pergola isolée, distance à la maison', () => {
    const e = placerIsole([1000, 700], 0, 400, 300);
    expect(Math.round(distance(e, maison).d)).toBe(650);
    expect(contient(terrain, e)).toBe(true);
    expect(contient(terrain, placerIsole([100, 700], 0, 400, 300))).toBe(false);
  });
});

describe('la mesure sur place prime sur la carte', () => {
  it('les limites se déplacent pour respecter les distances saisies', () => {
    const e = placerAccole(sud(), 100, 400, 300);
    const [a, b] = limitesProches(e, terrain, maison);
    const r = appliquerDistances(e, terrain, { [a.limite]: 575, [b.limite]: 1020 });
    expect(r.ajuste).toBe(true);
    expect(limitesProches(e, r.contour, maison).map((x) => Math.round(x.d))).toEqual([575, 1020]);
  });
  it('y compris sur un terrain de travers, au centimètre', () => {
    const t: Pt[] = [[-130, 40], [900, -60], [2050, -10], [2210, 2950], [70, 3080]];
    const e = placerAccole(sud(), 100, 400, 300);
    const [a, b] = limitesProches(e, t, maison);
    const r = appliquerDistances(e, t, { [a.limite]: Math.round(a.d) + 37, [b.limite]: Math.round(b.d) - 22 });
    const d = limites(r.contour).length === limites(t).length;
    expect(d).toBe(true);
    const n = limitesProches(e, r.contour, maison).map((x) => x.d).sort((x, y) => x - y);
    const v = [Math.round(a.d) + 37, Math.round(b.d) - 22].sort((x, y) => x - y);
    n.forEach((x, i) => expect(Math.abs(x - v[i])).toBeLessThan(0.5));
  });
  it('corriger un mur étire la maison sans la déformer', () => {
    const i = sud().index;
    const m = ajusterMur(maison, i, 1040);
    expect(murs(m).find((x) => x.orientation === 'sud')!.longueur).toBe(1040);
    expect(murs(m).find((x) => x.orientation === 'nord')!.longueur).toBe(1040);
    expect(murs(m).find((x) => x.orientation === 'est')!.longueur).toBe(800);
  });
  it('une limite presque droite, coupée en plusieurs points, reste une seule limite', () => {
    expect(limites([[0, 0], [700, 10], [1400, -5], [2000, 0], [2000, 3000], [0, 3000]])).toHaveLength(4);
  });
});

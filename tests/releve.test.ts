import { describe, expect, it } from 'vitest';
import { estimerOuverture } from '@/moteur/releve';
import { viser, type P3 } from './appareil';

const a = { ou: [300, 1200, 160] as P3, vise: [480, 0, 150] as P3, focale: 26, l: 2000, h: 1500 }, v = (x: number, z: number): [number, number] => { const [p, q] = viser(a)([x, 0, z]); return [p / a.l, q / a.h]; };
const coins = [v(0, 300), v(1000, 300), v(1000, 0), v(0, 0)];
describe('relever une ouverture sur la photo', () => {
  it('deux coins opposés donnent une estimation, dans n’importe quel ordre', () => {
    for (const [p, q] of [[v(190, 215), v(430, 0)], [v(430, 0), v(190, 215)], [v(430, 215), v(190, 0)]]) expect(estimerOuverture(coins, 1000, 300, p, q)).toEqual({ x: 190, allege: 0, largeur: 240, hauteur: 215 });
  });
  it('hors du mur, trop petit ou sans repère : rien', () => {
    expect(estimerOuverture(coins, 1000, 300, v(190, 100), v(192, 102))).toBeNull(); expect(estimerOuverture(coins.slice(1), 1000, 300, v(190, 215), v(430, 0))).toBeNull(); expect(estimerOuverture(coins, 1000, 300, v(-300, 215), v(-100, 0))).toBeNull();
  });
});

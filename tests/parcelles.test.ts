import { expect, it } from 'vitest';
import { reunir } from '@/moteur/parcelles';
import { aire } from '@/moteur/geometrie';
import { rect } from './fixtures';
it('deux parcelles voisines font un seul terrain', () => expect(aire(reunir([rect(0, 0, 1000, 2000), rect(1000, 0, 500, 2000)])!)).toBe(3_000_000));
it('même si leurs points communs diffèrent', () => {
  const t = reunir([rect(0, 0, 1000, 2000), [[1002, 500], [1600, 500], [1600, 1500], [998, 1500]]]);
  expect(t).not.toBeNull(); expect(Math.abs(aire(t!) - 2_600_000)).toBeLessThan(5000);
});
it('deux parcelles séparées ne font pas un terrain', () => expect(reunir([rect(0, 0, 1000, 1000), rect(2000, 0, 1000, 1000)])).toBeNull());

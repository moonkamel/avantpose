import { expect, it } from 'vitest';
import { carportFictif } from '@/exemple/carport';
import { dossierFictif } from '@/exemple/pergola';
import { materiaux } from '@/moteur/ouvrage';
import { volume } from '@/moteur/volume';

it('le nombre de poteaux écrit est celui qui est dessiné, rangée arrière comprise', () => {
  for (const [d, n] of [[carportFictif(), 4], [dossierFictif(), 2]] as const) {
    expect(materiaux(d.ouvrage)[0]).toContain(`${n} poteaux`);
    expect(volume(d).filter((s) => s.nom.startsWith('poteau'))).toHaveLength(n);
  }
});

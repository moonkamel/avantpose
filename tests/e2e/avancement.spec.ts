import { expect, test } from '@playwright/test';
import { jusquAuxControles, ouvrir } from './gestes';

test('la barre du haut dit où l’on en est et mène à chaque étape', async ({ page }) => {
  await ouvrir(page); const barre = page.getByRole('navigation', { name: 'Étapes du dossier' });
  await expect(barre).toContainText('Étape 1 sur 10 : Le projet');
  await jusquAuxControles(page); await barre.getByRole('button').first().click();
  await barre.getByRole('button', { name: 'Le déclarant' }).click();
  await expect(barre).toContainText('Le déclarant'); await expect(barre.getByRole('list')).toHaveCount(0);
  const titre = page.getByRole('heading', { name: 'Le déclarant' }), b = (await barre.boundingBox())!;
  await expect.poll(async () => (await titre.boundingBox())!.y).toBeLessThan(400); expect((await titre.boundingBox())!.y).toBeGreaterThanOrEqual(b.y + b.height);
  expect(page.url()).toContain('#dossier=');
});

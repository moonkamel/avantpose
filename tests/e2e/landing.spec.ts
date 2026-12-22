import { expect, test } from '@playwright/test';
import { pathToFileURL } from 'node:url';

const PAGE = pathToFileURL('landing/index.html').href;
for (const largeur of [360, 1280]) test(`page de test à ${largeur} px : tout se touche au doigt, rien ne dépasse`, async ({ page }) => {
  await page.setViewportSize({ width: largeur, height: 800 }); await page.goto(PAGE); await page.evaluate(() => document.fonts.ready);
  const petits = await page.locator('.bouton:visible, .choix span:visible, .tete a:visible, summary:visible, form input:not([type=radio]):visible, form select:visible').evaluateAll((l) => l.filter((e) => !e.closest('.piege')).map((e) => [e.textContent!.trim().slice(0, 30), Math.round(e.getBoundingClientRect().height * 10) / 10] as const).filter(([, h]) => h < 48));
  expect(petits).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largeur);
});
test('page de test : aucune réponse sur le prix n’est cochée d’avance', async ({ page }) => {
  const erreurs: string[] = []; page.on('pageerror', (e) => erreurs.push(e.message)); await page.goto(PAGE);
  for (const [offre, prix] of [['poseur', '79 €'], ['particulier', '59 €']]) {
    await page.locator(`[data-offre=${offre}]`).click();
    await expect(page.locator(`#f-${offre}`)).toBeChecked(); await expect(page.locator('#l-prix')).toContainText(prix);
    await expect(page.locator('[name=prix]:checked')).toHaveCount(0);
  }
  await expect(page.locator('#pieces')).toContainText('facultative'); expect(erreurs).toEqual([]);
});

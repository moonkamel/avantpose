import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import { PDFDocument } from '@cantoo/pdf-lib';

const rect = (x: number, y: number, l: number, h: number) => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
const ok = { etat: 'ok', noms: [] };
const adresse = { libelle: '12 bis rue des Tilleuls 28000 Exempleville', numero: '12 bis', voie: 'rue des Tilleuls', codePostal: '28000', commune: 'Exempleville', insee: '28999', lon: 1.5, lat: 48.4, x: 588000, y: 6817000, precise: true };
// Terrain fictif 20 × 30 m, maison 10 × 8 m. L'adresse est dans la parcelle.
const voisinage = { origine: [588000, 6817000], parcelles: [{ id: 'a', prefixe: '000', section: 'AB', numero: '0123', contenance: 600, contour: rect(-1000, -2500, 2000, 3000) }, { id: 'b', prefixe: '000', section: 'AB', numero: '0124', contenance: 600, contour: rect(1000, -2500, 2000, 3000) }], batiments: [rect(-500, -1000, 1000, 800)], hauteurs: [{ centre: [0, -600], hauteur: 310 }], cadre: [-7000, -7000, 7000, 7000] };
const controles = { insee: '28999', secteurs: { AC1: ok, AC2: ok, AC3: ok, AC4: ok }, zone: { etat: 'ok', libelles: ['UB'], sansPlu: false }, monuments: { etat: 'ok', plusProcheM: 2100, sansPosition: 0 } };
const POINT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVQYV2NgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII=', 'base64');

async function ouvrir(page: Page, remplace: Record<string, unknown> = {}) {
  const envois: string[] = [], erreurs: string[] = [];
  page.on('request', (r) => envois.push(r.url() + (r.postData() ?? ''))); page.on('pageerror', (e) => erreurs.push(e.message));
  const r: Record<string, unknown> = { adresses: [adresse], voisinage, controles, mairies: [{ nom: 'Mairie - Exempleville', telephone: '01 00 00 00 00', email: 'mairie@example.com', adresse: '1 place Fictive, 28000 Exempleville' }], ...remplace };
  await page.route('**/api/*', (route) => { const s = route.request().url().split('/').pop()!; return r[s] === 'panne' ? route.fulfill({ status: 502, json: { erreur: 'x' } }) : s === 'carte' ? route.fulfill({ contentType: 'image/png', body: POINT }) : route.fulfill({ json: r[s] }); });
  await page.goto('/');
  return { envois, erreurs };
}
const choix = (page: Page, t: string) => page.locator('.choix label', { hasText: new RegExp(`^${t}$`) }).click();
async function jusquAuxControles(page: Page, pose = 'Contre la maison') {
  await choix(page, 'Pergola'); await choix(page, pose); await choix(page, 'Oui');
  await page.getByLabel('Largeur').fill('4'); await page.getByLabel('Avancée').fill('3');
  await page.getByLabel('Adresse du terrain').fill('12 bis rue des Tilleuls'); await page.getByRole('button', { name: adresse.libelle }).click();
  await expect(page.getByText('Terrain : AB 0123, 600 m²')).toBeVisible();
  await page.getByRole('button', { name: 'C’est mon terrain, contrôler' }).click();
}
async function ouvrage(page: Page) {
  await page.getByLabel(/^Hauteur (contre le mur|la plus haute)/).fill('2,80'); await page.getByLabel(/^Hauteur (côté jardin|de l’autre côté)/).fill('2,60');
  await choix(page, 'Aluminium'); await page.getByLabel('Teinte').fill('gris anthracite (RAL 7016)'); await choix(page, 'Lames orientables');
}
const final = (page: Page) => page.getByRole('button', { name: 'Fabriquer le PDF' });

test('de l’adresse au PDF, au téléphone', async ({ page }) => {
  const { envois, erreurs } = await ouvrir(page);
  await jusquAuxControles(page); await ouvrage(page);
  await page.locator('.choix label', { hasText: 'sud' }).click();
  await expect(final(page)).toBeDisabled();
  await page.getByLabel('Vraie longueur du mur').fill('10'); await page.getByLabel('Du coin gauche du mur à l’ouvrage').fill('1');
  await expect(page.locator('.planche').first()).toContainText('≈');
  const mesures = page.getByLabel(/De l’ouvrage à la limite/); await expect(mesures).toHaveCount(2);
  await mesures.nth(0).fill('6'); await mesures.nth(1).fill('10');
  await expect(page.locator('.planche').first()).not.toContainText('≈');
  await choix(page, 'Pan de toit'); await page.getByLabel('Hauteur du bas du toit').fill('3'); await page.getByLabel('Hauteur du haut du toit').fill('6,2'); await page.getByLabel('Matériaux de la maison').fill('enduit ton pierre, tuiles brunes');
  await page.getByRole('button', { name: 'Ajouter une porte' }).click();
  await page.getByLabel('Depuis la gauche').fill('1,9'); const porte = page.locator('.note', { hasText: 'Porte 1' }); await porte.getByLabel('Largeur').fill('2,4'); await porte.getByLabel('Hauteur').fill('2,15');
  await page.getByLabel('Nom', { exact: true }).fill('EXEMPLE-LEFÈVRE'); await page.getByLabel('Prénom').fill('Zoé'); await page.getByLabel('Date de naissance').fill('1980-02-01');
  await page.getByRole('button', { name: 'Habite à l’adresse du terrain' }).click(); await choix(page, 'Principale');
  await expect(page.locator('[data-blocages]')).toHaveCount(0); await expect(final(page)).toBeEnabled();

  // Rien ne dépasse à 360 px, et tout se touche au doigt.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const petits = await page.locator('button:visible, .choix span:visible, input:not([type=radio]):not([type=checkbox]):visible').evaluateAll((l) => l.map((e) => [e.textContent, e.getBoundingClientRect().height] as const).filter(([, h]) => h < 48));
  expect(petits).toEqual([]);

  await final(page).click(); await expect(page.getByText('Le PDF est prêt.')).toBeVisible({ timeout: 20000 });
  const [t] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Télécharger le PDF' }).click()]);
  const pdf = await PDFDocument.load(fs.readFileSync(await t.path()));
  expect(pdf.getPageCount()).toBe(23); // 20 pages de Cerfa, situation, masse, façades
  if (process.env.SORTIE) { fs.copyFileSync(await t.path(), `${process.env.SORTIE}/parcours.pdf`); await page.screenshot({ path: `${process.env.SORTIE}/ecran.png`, fullPage: true }); }
  // L'identité du déclarant ne quitte pas l'appareil.
  expect(envois.filter((e) => /LEF|Zo%C3|Zoé|1980/.test(e))).toEqual([]);
  expect(erreurs).toEqual([]);

  // Le brouillon survit à un rechargement ; déplacer l'ouvrage oblige à remesurer.
  await page.waitForTimeout(600); await page.reload(); await expect(final(page)).toBeEnabled();
  await page.getByLabel('Du coin gauche du mur à l’ouvrage').fill('2');
  await expect(final(page)).toBeDisabled(); await expect(mesures.nth(0)).toHaveValue('');
});

test('glisser l’ouvrage le long du mur', async ({ page }) => {
  await ouvrir(page); await jusquAuxControles(page); await ouvrage(page);
  await page.locator('.choix label', { hasText: 'sud' }).click(); await page.getByLabel('Du coin gauche du mur à l’ouvrage').fill('1');
  const o = page.locator('[data-ouvrage]'); await o.scrollIntoViewIfNeeded(); const r = (await o.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width / 2 + 20, r.y + r.height / 2, { steps: 5 }); await page.mouse.up();
  await expect(page.getByLabel('Du coin gauche du mur à l’ouvrage')).not.toHaveValue('1,00');
  expect((await o.boundingBox())!.x).toBeGreaterThan(r.x + 10);
});

test('service en panne : contrôle manuel, jamais « rien à signaler »', async ({ page }) => {
  await ouvrir(page, { controles: { ...controles, secteurs: { ...controles.secteurs, AC1: { etat: 'panne' } } } });
  await jusquAuxControles(page);
  await expect(page.locator('[data-issue=controle_manuel]')).toBeVisible(); await expect(page.getByRole('heading', { name: 'L’ouvrage' })).toHaveCount(0);
  await page.getByLabel('J’ai vérifié').check(); await expect(page.getByRole('heading', { name: 'L’ouvrage' })).toBeVisible();
});
test('tous les contrôles injoignables : on ne passe pas', async ({ page }) => {
  await ouvrir(page, { controles: 'panne' }); await jusquAuxControles(page);
  await expect(page.getByText('Les contrôles n’ont pas abouti')).toBeVisible(); await expect(page.getByRole('heading', { name: 'L’ouvrage' })).toHaveCount(0);
});
test('secteur protégé : hors offre', async ({ page }) => {
  await ouvrir(page, { controles: { ...controles, secteurs: { ...controles.secteurs, AC1: { etat: 'ok', noms: ['Église fictive'] } } } }); await jusquAuxControles(page);
  await expect(page.locator('[data-issue=hors_offre]')).toContainText('Église fictive'); await expect(page.getByRole('heading', { name: 'L’ouvrage' })).toHaveCount(0);
});
test('pergola isolée : distance à la maison, et brouillon sans la carte', async ({ page }) => {
  await ouvrir(page, { carte: 'panne' }); await jusquAuxControles(page, 'Isolé dans le jardin'); await ouvrage(page);
  await expect(page.getByLabel('De l’ouvrage à la maison')).toBeVisible();
  await page.getByRole('button', { name: 'Voir un brouillon' }).click(); await expect(page.getByText('sans la carte de l’IGN')).toBeVisible({ timeout: 20000 });
  await expect(final(page)).toBeDisabled();
});

import { expect, type Page } from '@playwright/test';

const rect = (x: number, y: number, l: number, h: number) => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
export const ok = { etat: 'ok', noms: [] };
export const adresse = { libelle: '12 bis rue des Tilleuls 28000 Exempleville', numero: '12 bis', voie: 'rue des Tilleuls', codePostal: '28000', commune: 'Exempleville', insee: '28999', lon: 1.5, lat: 48.4, x: 588000, y: 6817000, precise: true };
// Terrain fictif 20 × 30 m, maison 10 × 8 m. L'adresse est dans la parcelle.
export const voisinage = { origine: [588000, 6817000], parcelles: [{ id: 'a', prefixe: '000', section: 'AB', numero: '0123', contenance: 600, contour: rect(-1000, -2500, 2000, 3000) }, { id: 'b', prefixe: '000', section: 'AB', numero: '0124', contenance: 600, contour: rect(1000, -2500, 2000, 3000) }], batiments: [rect(-500, -1000, 1000, 800)], hauteurs: [{ centre: [0, -600], hauteur: 310 }], cadre: [-7000, -7000, 7000, 7000] };
export const controles = { insee: '28999', secteurs: { AC1: ok, AC2: ok, AC3: ok, AC4: ok }, zone: { etat: 'ok', libelles: ['UB'], sansPlu: false }, monuments: { etat: 'ok', plusProcheM: 2100, sansPosition: 0 } };
const POINT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVQYV2NgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII=', 'base64');

export async function ouvrir(page: Page, remplace: Record<string, unknown> = {}) {
  const envois: string[] = [], erreurs: string[] = [];
  page.on('request', (r) => envois.push(r.url() + (r.postData() ?? ''))); page.on('pageerror', (e) => erreurs.push(e.message));
  const r: Record<string, unknown> = { adresses: [adresse], voisinage, controles, mairies: [{ nom: 'Mairie - Exempleville', telephone: '01 00 00 00 00', email: 'mairie@example.com', adresse: '1 place Fictive, 28000 Exempleville' }], ...remplace };
  await page.route('**/api/*', (route) => { const s = route.request().url().split('/').pop()!; return r[s] === 'panne' ? route.fulfill({ status: 502, json: { erreur: 'x' } }) : s === 'carte' ? route.fulfill({ contentType: 'image/png', body: POINT }) : route.fulfill({ json: r[s] }); });
  await page.goto('/');
  return { envois, erreurs };
}
export const choix = (page: Page, t: string) => page.locator('.choix label', { hasText: new RegExp(`^${t}$`) }).click();
export async function jusquAuxControles(page: Page, pose = 'Contre la maison') {
  await choix(page, 'Pergola'); await choix(page, pose); await choix(page, 'Oui');
  await page.getByLabel('Largeur').fill('4'); await page.getByLabel('Avancée').fill('3');
  await page.getByLabel('Adresse du terrain').fill('12 bis rue des Tilleuls'); await page.getByRole('button', { name: adresse.libelle }).click();
  await expect(page.getByText('Terrain : AB 0123, 600 m²')).toBeVisible();
  await page.getByRole('button', { name: 'C’est mon terrain, contrôler' }).click();
}
export async function ouvrage(page: Page) {
  await page.getByLabel(/^Hauteur (contre le mur|la plus haute)/).fill('2,80'); await page.getByLabel(/^Hauteur (côté jardin|de l’autre côté)/).fill('2,60');
  await choix(page, 'Aluminium'); await page.getByLabel('Teinte').fill('gris anthracite (RAL 7016)'); await choix(page, 'Lames orientables');
}
export const final = (page: Page) => page.getByRole('button', { name: 'Fabriquer le PDF' });

export async function client(page: Page) {
  await page.getByLabel('Nom', { exact: true }).fill('EXEMPLE'); await page.getByLabel('Prénom').fill('Zoé'); await page.getByLabel('Date de naissance').fill('1980-02-01');
  await page.getByRole('button', { name: 'Habite à l’adresse du terrain' }).click(); await choix(page, 'Principale');
}
export const accessible = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect(await page.locator('button:visible, .choix span:visible, input:not([type=radio]):not([type=checkbox]):visible').evaluateAll((l) => l.map((e) => [e.textContent, e.getBoundingClientRect().height] as const).filter(([, h]) => h < 48))).toEqual([]);
};
export async function terrainEtControles(page: Page) {
  await page.getByLabel('Adresse du terrain').fill('12 bis rue des Tilleuls'); await page.getByRole('button', { name: adresse.libelle }).click();
  await page.getByRole('button', { name: 'C’est mon terrain, contrôler' }).click();
}

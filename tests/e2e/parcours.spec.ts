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
  expect(pdf.getPageCount()).toBe(24); // 20 pages de Cerfa, situation, masse, façades, notice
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

async function terrainEtControles(page: Page) {
  await page.getByLabel('Adresse du terrain').fill('12 bis rue des Tilleuls'); await page.getByRole('button', { name: adresse.libelle }).click();
  await page.getByRole('button', { name: 'C’est mon terrain, contrôler' }).click();
}
async function client(page: Page) {
  await page.getByLabel('Nom', { exact: true }).fill('EXEMPLE'); await page.getByLabel('Prénom').fill('Zoé'); await page.getByLabel('Date de naissance').fill('1980-02-01');
  await page.getByRole('button', { name: 'Habite à l’adresse du terrain' }).click(); await choix(page, 'Principale');
}
const accessible = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect(await page.locator('button:visible, .choix span:visible, input:not([type=radio]):not([type=checkbox]):visible').evaluateAll((l) => l.map((e) => [e.textContent, e.getBoundingClientRect().height] as const).filter(([, h]) => h < 48))).toEqual([]);
};
async function relireEtSigner(page: Page, pages: number) {
  await page.getByLabel('Fait à').fill('Exempleville'); await page.getByRole('button', { name: 'Relire le dossier' }).click();
  await expect(page.locator(`[data-relecture="${pages}"]`)).toBeVisible({ timeout: 45000 });
  await expect(page.locator('[data-signature]')).toHaveCount(0); // pas de signature avant la relecture
  await page.getByLabel(`J’ai relu les ${pages} pages`).check(); await expect(page.getByRole('button', { name: 'Signer le dossier' })).toBeDisabled();
  const c = page.locator('[data-signature]'); await c.scrollIntoViewIfNeeded(); const r = (await c.boundingBox())!;
  await page.mouse.move(r.x + 40, r.y + 110); await page.mouse.down(); for (const [x, y] of [[80, 40], [110, 130], [150, 60], [190, 120], [270, 70]]) await page.mouse.move(r.x + x, r.y + y, { steps: 4 }); await page.mouse.up();
  await accessible(page);
  if (process.env.SORTIE) await page.screenshot({ path: `${process.env.SORTIE}/signature.png` });
  await page.getByRole('button', { name: 'Signer le dossier' }).click();
  const lien = page.getByRole('link', { name: 'Télécharger le dossier signé' }); await expect(lien).toBeVisible();
  const [t] = await Promise.all([page.waitForEvent('download'), lien.click()]); return fs.readFileSync(await t.path());
}

test('abri isolé, avec mandat, relu et signé au doigt', async ({ page }) => {
  test.setTimeout(100000);
  const { envois, erreurs } = await ouvrir(page);
  await choix(page, 'Abri de jardin'); await choix(page, 'Isolé dans le jardin'); await choix(page, 'Oui');
  await page.getByLabel('Longueur').fill('3'); await page.getByLabel('Profondeur').fill('2,5'); await terrainEtControles(page);
  await choix(page, 'Deux pans, pointe devant'); await page.getByLabel('Haut du toit').fill('2,4'); await page.getByLabel('Bas du toit').fill('2');
  await choix(page, 'Bois'); await page.getByLabel('Teinte').fill('chêne clair'); await choix(page, 'Bac acier');
  await page.getByRole('button', { name: 'Ajouter une porte' }).click(); const porte = page.locator('.note', { hasText: 'Porte 1' }); await choix(page, 'Avant');
  await porte.getByLabel('Depuis la gauche').fill('1,05'); await porte.getByLabel('Largeur').fill('0,9'); await porte.getByLabel('Hauteur').fill('1,9');
  // Au départ l'abri touche la maison : on le glisse au fond du jardin, puis on saisit les distances relevées.
  await expect(page.locator('[data-blocages]')).toContainText('touche la maison');
  const o = page.locator('[data-ouvrage]'); await o.scrollIntoViewIfNeeded(); const r = (await o.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width / 2 + 10, r.y + r.height / 2 + 75, { steps: 6 }); await page.mouse.up();
  for (const m of await page.getByLabel(/De l’ouvrage à (la limite|la maison)/).all()) await m.fill((await page.locator(`[id="${await m.getAttribute('aria-describedby')}"]`).textContent())!.match(/(\d+,\d+)/)![1]);
  await client(page); await page.getByLabel('Nom du poseur').fill('Abris Fictifs');
  await page.getByLabel('Le poseur dépose le dossier').check(); await expect(page.locator('[data-blocages]')).toContainText('Mandat');
  await expect(page.getByLabel('Entreprise', { exact: true })).toHaveValue('Abris Fictifs'); await page.getByLabel('Représentée par').fill('Sam Exemple'); await page.getByLabel('Adresse de l’entreprise').fill('1 rue Inventée, 28000 Exempleville');
  await expect(page.locator('[data-blocages]')).toHaveCount(0); await accessible(page);
  const signe = await relireEtSigner(page, 25);
  expect((await PDFDocument.load(signe)).getPageCount()).toBe(25); if (process.env.SORTIE) fs.writeFileSync(`${process.env.SORTIE}/abri-signe.pdf`, signe);
  expect(envois.filter((e) => /EXEMPLE|Zo%C3|Zoé|1980|Sam/.test(e))).toEqual([]); expect(erreurs).toEqual([]);
  // La signature survit à un rechargement ; une modification l'annule et efface le document relu.
  await page.waitForTimeout(600); await page.reload(); await expect(page.getByRole('link', { name: 'Télécharger le dossier signé' })).toBeVisible();
  await page.getByLabel('Teinte').fill('gris'); await expect(page.getByRole('link', { name: 'Télécharger le dossier signé' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Relire le dossier' })).toBeVisible(); await page.waitForTimeout(600);
  expect(await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('avant-pose'); r.onsuccess = () => { const q = r.result.transaction('brouillons').objectStore('brouillons').getAllKeys(); q.onsuccess = () => ok(q.result); }; }))).toEqual(['courant']);
});

test('clim au mur : du projet au PDF', async ({ page }) => {
  const { erreurs } = await ouvrir(page);
  await choix(page, 'Climatisation'); await expect(page.getByText('Contre la maison')).toHaveCount(0); await choix(page, 'Fixé au mur'); await choix(page, 'Oui');
  await page.getByLabel('Largeur').fill('0,8'); await page.getByLabel('Profondeur').fill('0,35'); await terrainEtControles(page);
  await page.getByLabel('Hauteur du groupe').fill('0,6'); await page.getByLabel('Hauteur de pose').fill('2,3'); await choix(page, 'Aucun'); await page.getByLabel('Teinte').fill('blanc');
  await page.locator('.choix label', { hasText: 'sud' }).click(); await page.getByLabel('Vraie longueur du mur').fill('10'); await page.getByLabel('Du coin gauche du mur à l’ouvrage').fill('5,5');
  const mesures = page.getByLabel(/De l’ouvrage à la limite/); await expect(mesures).toHaveCount(1); await mesures.fill('8,7');
  await choix(page, 'Pan de toit'); await page.getByLabel('Hauteur du bas du toit').fill('3'); await page.getByLabel('Hauteur du haut du toit').fill('6,2'); await page.getByLabel('Matériaux de la maison').fill('enduit ton pierre'); await page.getByLabel(/Aucune porte|ni porte ni fenêtre/).check();
  await client(page); await expect(page.locator('[data-blocages]')).toHaveCount(0); await accessible(page);
  await final(page).click(); await expect(page.getByText('Le PDF est prêt.')).toBeVisible({ timeout: 20000 });
  const [t] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Télécharger le PDF' }).click()]);
  expect((await PDFDocument.load(fs.readFileSync(await t.path()))).getPageCount()).toBe(26); if (process.env.SORTIE) fs.copyFileSync(await t.path(), `${process.env.SORTIE}/clim.pdf`);
  expect(erreurs).toEqual([]);
});

test('pompe à chaleur non visible : rien à déposer, pas de dossier', async ({ page }) => {
  await ouvrir(page);
  await choix(page, 'Pompe à chaleur'); await choix(page, 'Posé au sol'); await page.locator('.choix label', { hasText: /^Non$/ }).first().click(); await page.locator('.choix label', { hasText: /^Oui$/ }).last().click();
  await page.getByLabel('Largeur').fill('1,1'); await page.getByLabel('Profondeur').fill('0,4'); await terrainEtControles(page);
  await expect(page.locator('[data-issue=aucune]')).toBeVisible(); await expect(page.getByRole('heading', { name: 'Le groupe extérieur' })).toHaveCount(0);
});

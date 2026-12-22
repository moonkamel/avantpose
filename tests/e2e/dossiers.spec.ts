import { expect, test, type Page } from '@playwright/test';
import { accessible, choix, client, final, jusquAuxControles, ouvrage, ouvrir } from './gestes';

const S = process.env.SORTIE, photo = async (page: Page, nom: string) => { if (S) await page.screenshot({ path: `${S}/${nom}.png`, fullPage: true }); };
async function pergolaPrete(page: Page) {
  await jusquAuxControles(page); await ouvrage(page); await page.locator('.choix label', { hasText: 'sud' }).click(); await page.getByLabel('Vraie longueur du mur').fill('10'); await page.getByLabel('Du coin gauche du mur à l’ouvrage').fill('1');
  const m = page.getByLabel(/De l’ouvrage à la limite/); await m.nth(0).fill('6'); await m.nth(1).fill('10');
  await choix(page, 'Pan de toit'); await page.getByLabel('Hauteur du bas du toit').fill('3'); await page.getByLabel('Hauteur du haut du toit').fill('6,2'); await page.getByLabel('Matériaux de la maison').fill('enduit ton pierre, tuiles brunes'); await page.getByLabel(/ni porte ni fenêtre/).check(); await client(page); await expect(final(page)).toBeEnabled();
}
const etape = async (page: Page, nom: string, le: string) => { await page.getByRole('button', { name: nom, exact: true }).click(); await page.locator('input[type=date][max]').last().fill(le); await page.getByRole('button', { name: 'Enregistrer', exact: true }).click(); };

test('plusieurs dossiers : passer de l’un à l’autre sans rien perdre', async ({ page }) => {
  const { erreurs } = await ouvrir(page); page.on('dialog', (d) => d.accept());
  await choix(page, 'Pergola'); await choix(page, 'Contre la maison'); await choix(page, 'Oui'); await page.getByLabel('Largeur').fill('4,25');
  // Partir tout de suite, avant l'enregistrement automatique.
  await page.getByRole('button', { name: 'Mes dossiers' }).click(); await expect(page.locator('[data-fiche]')).toHaveCount(1); await expect(page.locator('[data-fiche]')).toContainText('Brouillon');
  await page.getByRole('button', { name: 'Nouveau dossier' }).click(); await expect(page.getByLabel('Largeur')).toHaveCount(0); await choix(page, 'Climatisation'); await choix(page, 'Fixé au mur');
  // Le bouton retour du téléphone ramène à la liste.
  await page.goBack(); await expect(page.locator('[data-fiche]')).toHaveCount(2); await accessible(page); await photo(page, 'liste-brouillons');
  await page.locator('[data-fiche]', { hasText: 'Pergola' }).click(); await expect(page.getByLabel('Largeur')).toHaveValue('4,25'); await page.reload(); await expect(page.getByLabel('Largeur')).toHaveValue('4,25');
  // Effacer l'un laisse l'autre.
  await page.getByRole('button', { name: 'Effacer ce dossier' }).click(); await expect(page.locator('[data-fiche]')).toHaveCount(1); await page.waitForTimeout(600); await page.reload(); await expect(page.locator('[data-fiche]')).toHaveCount(1); await expect(page.locator('[data-fiche]')).toContainText('Climatisation'); expect(erreurs).toEqual([]);
});
test('le brouillon de l’ancienne version est repris', async ({ page }) => {
  await page.route('**/vide', (r) => r.fulfill({ contentType: 'text/html', body: '<p>vide' })); await page.goto('/vide');
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('avant-pose', 1); r.onupgradeneeded = () => r.result.createObjectStore('brouillons'); r.onsuccess = () => { const t = r.result.transaction('brouillons', 'readwrite'); t.objectStore('brouillons').put({ le: Date.now(), brouillon: { version: 1, date: '2026-12-20', type: 'pergola', pose: 'accole', maisonIndividuelle: true, largeur: 333, profondeur: null, declarant: {}, parcelles: [], ouvertures: [], ouverturesAbri: [], mesures: {}, longueursMurs: {}, structure: '', teinte: '', couverture: '', poseur: '' } }, 'courant'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await ouvrir(page); await page.locator('[data-fiche]').click(); await expect(page.getByLabel('Largeur')).toHaveValue('3,33');
});
test('du dépôt à l’accord, avec une pièce demandée', async ({ page }) => {
  test.setTimeout(90000); await page.clock.setFixedTime(new Date('2027-03-20T10:00:00Z')); const { envois, erreurs } = await ouvrir(page); page.on('dialog', (d) => d.accept()); await pergolaPrete(page);
  await expect(page.locator('[data-statut]')).toHaveText('À signer'); await final(page).click(); await expect(page.getByText('Le PDF est prêt.')).toBeVisible({ timeout: 30000 });
  await etape(page, 'Dossier déposé', '2027-03-21'); await expect(page.getByText('Cette date est dans le futur.')).toBeVisible();
  await page.locator('input[type=date][max]').last().fill('2027-01-31'); await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await expect(page.locator('[data-statut]')).toHaveText('Déposé'); await page.getByLabel('Numéro du dossier en mairie').fill('DP 028 999 27 00001');
  // Le délai est passé : on le dit, sans annoncer un accord.
  await expect(page.locator('[data-echeance]')).toContainText('28/02/2027'); await expect(page.locator('[data-echeance]')).toContainText('Délai passé, vérifiez auprès de la mairie'); await expect(page.locator('[data-verrou]')).toContainText('Ce dossier est déposé.');
  await expect(page.getByRole('link', { name: 'Télécharger le PDF' })).toBeVisible();
  await page.getByRole('button', { name: 'Mes dossiers' }).click(); await expect(page.locator('[data-fiche]')).toContainText('Délai passé'); await expect(page.getByText('Dossiers terminés ce mois-ci : 1')).toBeVisible(); await photo(page, 'liste-retard'); await page.locator('[data-fiche]').click();
  await etape(page, 'Pièce demandée par la mairie', '2027-02-20'); await expect(page.locator('[data-echeance]')).toContainText('20/05/2027'); await photo(page, 'suivi-piece');
  await page.getByRole('button', { name: 'Corriger ce dossier' }).click(); await expect(page.locator('[data-verrou]')).toHaveCount(0); await expect(page.getByRole('link', { name: 'Version 1' })).toBeVisible();
  // Une correction incomplète ne part pas.
  await page.getByLabel('Teinte').fill(''); await expect(page.getByRole('button', { name: 'Compléments envoyés' })).toHaveCount(0); await page.getByLabel('Teinte').fill('noir'); await expect(page.locator('[data-statut]')).toHaveText('Pièce demandée');
  await etape(page, 'Compléments envoyés', '2027-03-05'); await expect(page.locator('[data-echeance]')).toContainText('05/04/2027'); await expect(page.locator('[data-echeance]')).toContainText('02/04/2027'); await expect(page.locator('[data-verrou]')).toHaveCount(1);
  await etape(page, 'Accord reçu', '2027-03-19'); await expect(page.locator('[data-statut]')).toHaveText('Accordé'); await expect(page.locator('[data-echeance]')).toContainText('19/03/2030'); await expect(page.getByText('panneau de plus de 80 cm')).toBeVisible(); await accessible(page); await photo(page, 'suivi-accord');
  await page.waitForTimeout(600); await page.reload(); await expect(page.locator('[data-etapes] li')).toHaveCount(4); await expect(page.getByLabel('Numéro du dossier en mairie')).toHaveValue('DP 028 999 27 00001');
  await page.getByRole('button', { name: 'Annuler la dernière étape' }).click(); await expect(page.locator('[data-statut]')).toHaveText('Déposé'); expect(envois.filter((e) => /EXEMPLE|DP 028|00001/.test(e))).toEqual([]); expect(erreurs).toEqual([]);
});

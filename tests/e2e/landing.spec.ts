import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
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
test('page de test : sans choix, le chantier et le volume partent vides, et l’inscription passe', async ({ page }) => {
  let envoi: Record<string, unknown> = {};
  await page.route('**/rest/v1/inscriptions', (r) => { envoi = r.request().postDataJSON(); return r.fulfill({ status: 201, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await page.goto(PAGE); await page.evaluate("window.AVANT_POSE.supabaseUrl = 'https://exemple.invalid'");
  for (const id of ['#f-chantier', '#f-volume']) await expect(page.locator(`${id} option:checked`)).toHaveText('Choisissez');
  await page.locator('#f-email').fill('zoe@example.com'); await page.locator('#envoyer').click(); await expect(page.locator('#retour')).toContainText('C’est noté');
  expect(envoi).toMatchObject({ chantier: null, volume: null, prix: null });
  await expect(page.locator('#f-chantier')).toHaveValue('');
  await page.locator('#f-chantier').selectOption('abri'); await page.locator('#f-volume').selectOption('0'); await page.locator('#f-email').fill('zoe@example.com'); await page.locator('#envoyer').click();
  await expect.poll(() => envoi).toMatchObject({ chantier: 'abri', volume: '0' });
});
test('page de test : les pièces portent les codes imprimés sur le Cerfa', async ({ page }) => {
  await page.goto(PAGE); await page.waitForTimeout(1500);
  const codes = async () => (await page.locator('body').evaluate((e) => [...e.querySelectorAll('svg text, b, dd, p, span')].map((x) => x.textContent).join(' '))).match(/\bDPC?\d+/g) ?? [];
  for (const cote of ['Largeur', 'Hauteur']) { await page.locator('#cotes label', { hasText: cote }).click(); const c = await codes(); expect(c.filter((x) => !x.startsWith('DPC'))).toEqual([]); expect(c).toEqual(expect.arrayContaining(['DPC1', 'DPC2', 'DPC4', 'DPC6', 'DPC7', 'DPC8'])); }
});
test('page de test : textes légaux remplis depuis les réglages, et sécurité sans blocage', async ({ page }) => {
  const bloques: string[] = []; page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) bloques.push(m.text()); });
  const csp = readFileSync('landing/.htaccess', 'utf8').match(/Content-Security-Policy "([^"]+)"/)![1], type = (f: string) => ({ html: 'text/html', js: 'text/javascript', woff2: 'font/woff2' })[f.split('.').pop()!] ?? 'text/plain';
  let envoye = false; await page.route('https://abcd.supabase.co/**', (r) => { envoye = true; return r.fulfill({ status: 201, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } }); });
  await page.route('https://page.example/**', (r) => { const f = new URL(r.request().url()).pathname.slice(1) || 'index.html'; const body = f === 'config.js' ? "window.AVANT_POSE = { supabaseUrl: 'https://abcd.supabase.co', supabaseKey: 'x', editeur: 'Société Fictive', contact: 'contact@example.com', hebergeur: 'Hébergeur Fictif' };" : readFileSync(`landing/${f}`); return r.fulfill({ contentType: type(f), headers: { 'Content-Security-Policy': csp }, body }); });
  await page.goto('https://page.example/'); await page.getByText('Mentions légales').click(); await expect(page.locator('#mentions')).toContainText('Société Fictive'); await expect(page.locator('#mentions')).toContainText('Hébergeur Fictif');
  await page.locator('footer').getByText('Confidentialité').click(); for (const t of ['Société Fictive', 'Supabase', 'Paris', '30 juin 2027', 'CNIL', 'sans cookie']) await expect(page.locator('#confidentialite')).toContainText(t);
  await expect(page.locator('#confidentialite a[href="mailto:contact@example.com"]')).toBeVisible();
  await page.locator('#f-email').fill('zoe@example.com'); await page.locator('#envoyer').click(); await expect(page.locator('#retour')).toContainText('C’est noté'); expect(envoye).toBe(true); expect(bloques).toEqual([]);
});

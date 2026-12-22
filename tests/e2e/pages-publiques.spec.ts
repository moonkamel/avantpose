import { expect, test } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

const PAGES = readdirSync('landing').filter((f) => f.endsWith('.html') && f !== 'index.html');
const CSP = readFileSync('landing/.htaccess', 'utf8').match(/Content-Security-Policy "([^"]+)"/)![1], TYPES: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', webp: 'image/webp' };
for (const nom of PAGES) test(`${nom} : lisible au téléphone et à l’ordinateur, rien de bloqué`, async ({ page }) => {
  const soucis: string[] = []; page.on('console', (m) => { if (m.type() === 'error') soucis.push(m.text()); }); page.on('pageerror', (e) => soucis.push(e.message));
  await page.route('https://page.example/**', (r) => { const f = new URL(r.request().url()).pathname.slice(1); return r.fulfill({ contentType: TYPES[f.split('.').pop()!] ?? 'text/plain', headers: { 'Content-Security-Policy': CSP }, body: readFileSync(`landing/${f}`) }); });
  await page.goto(`https://page.example/${nom}`); await page.evaluate(() => document.fonts.ready);
  for (const l of [360, 820, 1280]) { await page.setViewportSize({ width: l, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth), `${l} px`).toBeLessThanOrEqual(l); }
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.locator('.bouton:visible, .voir a:visible, .fil a:visible').evaluateAll((l) => l.filter((e) => e.getBoundingClientRect().height < 48).map((e) => e.textContent))).toEqual([]);
  for (const i of await page.locator('main img').all()) { await i.scrollIntoViewIfNeeded(); await expect.poll(() => i.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(800); }
  expect(soucis).toEqual([]);
});
test('depuis un guide, le bouton mène au formulaire réglé sur Particulier, et la page d’origine est notée', async ({ page }) => {
  let envoi: Record<string, unknown> = {}; await page.route('**/rest/v1/inscriptions', (r) => { envoi = r.request().postDataJSON(); return r.fulfill({ status: 201 }); });
  await page.goto('/accueil/plan-de-masse.html'); await page.locator('.appel .bouton').click();
  await expect(page.locator('#f-particulier')).toBeChecked(); await expect(page.locator('#f-email')).toBeInViewport();
  await page.evaluate("window.AVANT_POSE.supabaseUrl = 'https://exemple.invalid'"); await page.locator('#f-email').fill('zoe@example.com'); await page.locator('#envoyer').click();
  await expect.poll(() => envoi).toMatchObject({ profil: 'particulier', source: { utm_source: 'page', utm_campaign: 'plan-de-masse' } });
});
test('depuis un guide, les mentions légales s’ouvrent', async ({ page }) => {
  await page.goto('/accueil/plan-de-masse.html'); await page.getByRole('link', { name: 'Mentions légales' }).click(); await expect(page.locator('#mentions')).toBeVisible();
  expect((await page.request.get('/accueil/plan-de-masse.html')).headers()['x-robots-tag']).toContain('noindex');
});

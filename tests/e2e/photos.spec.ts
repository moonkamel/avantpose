import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import proj4 from 'proj4';
import { PDFDocument } from '@cantoo/pdf-lib';
import { dossierFictif } from '../../src/exemple/pergola';
import { decor } from '../../scripts/scene';
import { viser, type Appareil, type P3 } from '../appareil';
import { avecExif } from '../exif';
import { accessible, choix, client, final, jusquAuxControles, ouvrage, ouvrir, terrainEtControles } from './gestes';

const L93 = '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs';
const JARDIN: Appareil = { ou: [450, 1300, 160], vise: [500, 0, 170], focale: 26, l: 2400, h: 1800 }, RUE: Appareil = { ou: [500, -2000, 160], vise: [500, 0, 200], focale: 26, l: 2400, h: 1800 };
async function photographier(page: Page, a: Appareil, vu: 'jardin' | 'rue') {
  const p = await page.context().browser()!.newPage({ viewport: { width: a.l, height: a.h } }); await p.setContent(`<body style="margin:0">${decor(dossierFictif(), a, vu)}`); const b = await p.screenshot({ type: 'jpeg', quality: 90 }); await p.close(); return b;
}
/** Touche la photo à l'endroit où l'appareil simulé voit ce point. */
async function toucher(page: Page, zone: string, a: Appareil, p: P3) {
  const c = page.locator(zone), [x, y] = viser(a)(p), r = (await c.boundingBox())!; await page.mouse.move(r.x + (x / a.l) * r.width, r.y + (y / a.h) * r.height); await page.mouse.down(); await page.mouse.up();
}
const S = process.env.SORTIE;

test('photos, points de vue, façade repérée et image du projet', async ({ page }) => {
  test.setTimeout(120000);
  const { envois, erreurs } = await ouvrir(page); await jusquAuxControles(page); await ouvrage(page);
  await page.locator('.choix label', { hasText: 'sud' }).click(); await page.getByLabel('Vraie longueur du mur').fill('10'); await page.getByLabel('Du coin gauche du mur à l’ouvrage').fill('1');
  const m = page.getByLabel(/De l’ouvrage à la limite/); await m.nth(0).fill('6'); await m.nth(1).fill('10');

  // Un arbre, d'une touche sur le plan.
  await page.getByRole('button', { name: 'Ajouter un arbre' }).click();
  const plan = page.getByRole('group', { name: 'Emplacement de l’ouvrage sur le terrain' }); await plan.scrollIntoViewIfNeeded(); const r = (await plan.boundingBox())!; await page.mouse.click(r.x + r.width * 0.4, r.y + r.height * 0.8);
  await expect(page.locator('[data-arbre]')).toHaveCount(1); await choix(page, 'Supprimé');

  // Photos. Celle de la maison porte sa position : 13 m au sud du mur, cap au nord.
  const jardin = await photographier(page, JARDIN, 'jardin'), rue = await photographier(page, RUE, 'rue');
  const [lon, lat] = proj4(L93, 'WGS84', [588000 + (450 - 500) / 100, 6817000 + (-1000 - 1300) / 100]), exif = avecExif(jardin, { lon, lat, direction: 0, focale: 26 });
  const fichier = (buffer: Buffer) => ({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer });
  await page.getByLabel('Photo, l’emplacement').setInputFiles(fichier(jardin)); await page.getByLabel('Photo, la maison').setInputFiles(fichier(exif)); await page.getByLabel('Photo, la rue').setInputFiles(fichier(rue));
  await expect(page.locator('[data-role] img')).toHaveCount(3);
  await expect(page.locator('[data-vue=DPC7]')).toHaveCount(1); await expect(page.getByText('Vérifiez le point et le cône.')).toBeVisible();
  // La rue n'a pas de position : deux touches sur le plan.
  await choix(page, 'La rue, DPC8'); const carte = page.getByRole('group', { name: 'Points de vue des photos' });
  await expect(page.getByText('Touchez l’endroit où vous étiez.')).toBeVisible(); await carte.scrollIntoViewIfNeeded(); const q = (await carte.boundingBox())!;
  await page.mouse.click(q.x + q.width / 2, q.y + q.height * 0.13); await expect(page.getByText('Touchez maintenant ce que vous avez photographié.')).toBeVisible();
  await page.mouse.click(q.x + q.width / 2, q.y + q.height * 0.5); await expect(page.locator('[data-vue]')).toHaveCount(2);
  if (S) await carte.screenshot({ path: `${S}/plan-vues.png` });
  await page.getByRole('button', { name: 'Viser à droite' }).click();
  // Flouter la rue.
  const carteRue = page.locator('[data-role=rue]'), avant = await carteRue.locator('img').getAttribute('src'); await carteRue.getByRole('button', { name: 'Flouter' }).click();
  const f = page.locator('[data-flou]'); await f.scrollIntoViewIfNeeded(); const fr = (await f.boundingBox())!; await page.waitForTimeout(300); await page.mouse.move(fr.x + 150, fr.y + 155); await page.mouse.down(); await page.mouse.move(fr.x + 230, fr.y + 155); await page.mouse.up();
  // Un geste rapide ne laisse pas de trou : tout le trajet a changé.
  expect(await f.evaluate(async (c: HTMLCanvasElement, src) => { const i = new Image(); i.src = src!; await i.decode(); const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d')!; g.drawImage(i, 0, 0); const k = c.width / c.getBoundingClientRect().width, h = c.getContext('2d')!; let egaux = 0; for (let x = 150; x <= 230; x += 4) { const z = [Math.round((x - 6) * k), Math.round(149 * k), Math.round(12 * k), Math.round(12 * k)] as const; if (g.getImageData(...z).data.join() === h.getImageData(...z).data.join()) egaux++; } return egaux; }, avant)).toBe(0);
  if (S) await carteRue.screenshot({ path: `${S}/flou.png` });
  await page.getByRole('button', { name: 'Enregistrer le flou' }).click(); await expect(carteRue.locator('img')).toBeVisible(); expect(await carteRue.locator('img').getAttribute('src')).not.toBe(avant);

  // Façade : la porte est repérée sur la photo, mais sa cote reste vide tant qu'elle n'est pas saisie.
  await choix(page, 'Pan de toit'); await page.getByLabel('Hauteur du bas du toit').fill('3'); await page.getByLabel('Hauteur du haut du toit').fill('6,2'); await page.getByLabel('Matériaux de la maison').fill('enduit ton pierre, tuiles brunes');
  const fa = page.locator('[data-facade]'); await fa.getByRole('button', { name: 'Placer les points' }).click(); await fa.locator('[data-photo]').scrollIntoViewIfNeeded();
  for (const p of [[0, 0, 300], [1000, 0, 300], [1000, 0, 0], [0, 0, 0]] as P3[]) await toucher(page, '[data-facade] [data-photo]', JARDIN, p);
  await fa.getByRole('button', { name: 'Repérer une porte' }).click(); await fa.getByRole('button', { name: 'Placer les points' }).click(); await fa.locator('[data-photo]').scrollIntoViewIfNeeded();
  for (const p of [[190, 0, 215], [430, 0, 0]] as P3[]) await toucher(page, '[data-facade] [data-photo]', JARDIN, p);
  if (S) await fa.screenshot({ path: `${S}/facade-photo.png` });
  await fa.getByRole('button', { name: 'Ajouter cette porte' }).click();
  const porte = page.locator('.note:not([data-blocages])', { hasText: 'Porte 1' }); await expect(porte).toContainText(/≈ 2,[34]\d m/); await expect(porte.getByLabel('Largeur')).toHaveValue(''); await expect(page.locator('[data-blocages]')).toContainText('Porte 1 : dimensions à compléter');
  await porte.getByLabel('Depuis la gauche').fill('1,9'); await porte.getByLabel('Largeur').fill('2,4'); await porte.getByLabel('Hauteur').fill('2,15');

  // Image : les quatre coins du mur.
  const im = page.locator('section', { has: page.getByRole('heading', { name: 'L’image du projet' }) }); await choix(page, 'Les coins du mur \\(le plus précis\\)');
  await im.getByRole('button', { name: 'Placer les points' }).click(); await im.locator('[data-photo]').scrollIntoViewIfNeeded(); await im.locator('[data-photo]').evaluate((e) => e.setAttribute('data-ici', '1'));
  for (const p of [[0, 0, 300], [1000, 0, 300], [1000, 0, 0]] as P3[]) await toucher(page, '[data-ici]', JARDIN, p);
  { const [x, y] = viser(JARDIN)([0, 0, 0]), z = (await im.locator('[data-photo]').boundingBox())!; await page.mouse.move(z.x + (x / 2400) * z.width, z.y + (y / 1800) * z.height); await page.mouse.down(); await expect(page.locator('[data-loupe]')).toBeVisible(); if (S) await im.screenshot({ path: `${S}/loupe.png` }); await page.mouse.up(); }
  const dessin = im.locator('[data-dessin]'); await expect(dessin).toHaveCount(1);
  // La pergola dessinée tombe où l'appareil la verrait, à 2 % près.
  const boite = await dessin.evaluate((g) => { const b = [...g.querySelectorAll('path')].slice(2).map((p) => (p as SVGGraphicsElement).getBBox()); return [Math.min(...b.map((x) => x.x)), Math.max(...b.map((x) => x.x + x.width))]; });
  const vrais = [[100, 300, 0], [500, 300, 0], [100, 300, 260], [500, 300, 260], [100, 0, 280], [500, 0, 280]].map((p) => (viser(JARDIN)(p as P3)[0] / 2400) * 2000); const large = Math.max(...vrais) - Math.min(...vrais);
  expect(Math.abs((boite[1] - boite[0]) / large - 1)).toBeLessThan(0.02); expect(Math.abs(boite[0] - Math.min(...vrais))).toBeLessThan(0.03 * large);
  await page.getByRole('button', { name: 'Point 4, un peu en bas' }).click(); await im.getByRole('button', { name: 'Terminé' }).click();
  const valider = page.getByLabel('J’ai comparé avec la photo'); await valider.check(); await page.getByLabel('Teinte').fill('gris anthracite'); await expect(valider).not.toBeChecked(); await valider.check();
  if (S) await im.screenshot({ path: `${S}/image.png` });

  await client(page); await accessible(page); await expect(page.locator('[data-blocages]')).toHaveCount(0); await expect(page.getByText('DPC6, image du projet')).toHaveCount(0);
  await final(page).click(); await expect(page.getByText('Le PDF est prêt.')).toBeVisible({ timeout: 30000 });
  const [t] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Télécharger le PDF' }).click()]), octets = fs.readFileSync(await t.path());
  if (S) fs.writeFileSync(`${S}/photos.pdf`, octets);
  expect((await PDFDocument.load(octets)).getPageCount()).toBe(27); // 24, plus DPC6, DPC7 et DPC8
  const brut = octets.toString('latin1'); expect(brut).toContain('DCTDecode'); for (const x of ['Exif', 'GPS']) expect(brut).not.toContain(x);
  expect(octets.length).toBeLessThan(6e6);
  // Aucune photo ne quitte l'appareil.
  expect(envois.filter((e) => !/^(blob|data):/.test(e) && e.length > 5000)).toEqual([]); expect(erreurs).toEqual([]);

  // Tout survit à un rechargement.
  await page.waitForTimeout(700); await page.reload(); await expect(page.getByLabel('J’ai comparé avec la photo')).toBeChecked(); await expect(page.locator('[data-role] img')).toHaveCount(3);
});
test('un fichier qui n’est pas une photo est refusé clairement', async ({ page }) => {
  await ouvrir(page); await jusquAuxControles(page); await ouvrage(page);
  await page.getByLabel('Photo, la rue').setInputFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('rien') });
  await expect(page.getByText('Cette photo n’est pas lisible.')).toBeVisible(); await expect(page.locator('[data-role] img')).toHaveCount(0);
});
test('abri isolé : quatre repères au sol, puis photo changée', async ({ page }) => {
  const { erreurs } = await ouvrir(page); await choix(page, 'Abri de jardin'); await choix(page, 'Isolé dans le jardin'); await choix(page, 'Oui');
  await page.getByLabel('Longueur').fill('3'); await page.getByLabel('Profondeur').fill('2,5'); await terrainEtControles(page);
  await choix(page, 'Plat'); await page.getByLabel('Hauteur de l’abri').fill('2,4'); await choix(page, 'Bois'); await page.getByLabel('Teinte').fill('chêne clair'); await choix(page, 'Bac acier');
  const a: Appareil = { ou: [-250, 900, 160], vise: [150, 100, 80], focale: 26, l: 2400, h: 1800 }, b = await photographier(page, a, 'jardin'), photo = page.getByLabel('Photo, l’emplacement'), f = { name: 'p.jpg', mimeType: 'image/jpeg', buffer: b };
  await photo.setInputFiles(f); await choix(page, 'L’avant');
  const z = '[aria-label="Photo de l’emplacement, points à toucher"]'; await page.getByRole('button', { name: 'Placer les points' }).click(); await page.locator(z).scrollIntoViewIfNeeded();
  // Dans le désordre : refusé. Dans l'ordre : dessiné.
  for (const p of [[0, 0, 0], [300, 250, 0], [0, 250, 0], [300, 0, 0]] as P3[]) await toucher(page, z, a, p);
  await expect(page.getByText('Ces points ne correspondent pas')).toBeVisible(); await expect(page.getByLabel('J’ai comparé avec la photo')).toHaveCount(0); await page.getByRole('button', { name: 'Recommencer' }).click();
  for (const p of [[0, 250, 0], [300, 250, 0], [300, 0, 0], [0, 0, 0]] as P3[]) await toucher(page, z, a, p);
  await expect(page.locator('[data-dessin]')).toHaveCount(1); await page.getByLabel('J’ai comparé avec la photo').check();
  // Une autre photo annule l'image.
  await photo.setInputFiles(f); await expect(page.locator('[data-dessin]')).toHaveCount(0); expect(erreurs).toEqual([]);
});

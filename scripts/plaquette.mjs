// Fabrique la plaquette A4 recto verso pour les poseurs (PDF).
// Usage : node scripts/plaquette.mjs sortie.pdf contact@exemple.fr
// L'adresse de contact n'est pas écrite ici : le dépôt est public. Prix et promesses : ceux de landing/index.html.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('@playwright/test');
const [sortie, contact] = process.argv.slice(2);
if (!sortie || !contact) throw new Error('Usage : node scripts/plaquette.mjs sortie.pdf adresse@exemple.fr');
const b64 = (f) => readFileSync(f).toString('base64'), police = (n, p, f) => `@font-face{font-family:${n};font-weight:${p};src:url(data:font/woff2;base64,${b64(`landing/fonts/${f}.woff2`)})}`;
const img = (n, alt, c = '') => `<img class="${c}" alt="${alt}" src="data:image/webp;base64,${b64(`landing/images/${n}.webp`)}">`, logo = readFileSync('marque/prealable-complet-noir.svg', 'utf8').replace('<svg', '<svg class="logo" role="img" aria-label="Préalable"');
const lien = 'https://prealable.fr/?utm_source=pdf&utm_campaign=poseurs#poseur';
const etapes = [['adresse', 'L’adresse', 'La parcelle, la zone du PLU et les secteurs protégés s’affichent.'], ['cotes', 'Les cotes', 'Les plans se dessinent au fur et à mesure.'], ['photos', 'Trois photos', 'Votre ouvrage est placé à l’échelle sur l’image.'], ['signature', 'La signature', 'Le client signe sur votre téléphone.']];
const pieces = [['cerfa', 'Cerfa 16702*03', 'Rempli pour vous'], ['dpc1', 'Plan de situation', 'Généré depuis l’adresse'], ['dpc2', 'Plan de masse', 'Dessiné avec vos cotes'], ['dpc4', 'Façades', 'Dessinées avec vos cotes'], ['dpc6', 'Insertion', 'Montée sur votre photo'], ['notice', 'Notice', 'Rédigée pour vous']];
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Préalable, le dossier de mairie pour les poseurs</title><style>
${police('X', 800, 'sofia-xc-800')}${police('S', 400, 'sofia-400')}${police('S', 700, 'sofia-700')}
@page{size:210mm 297mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font:400 11.5pt/1.45 S;color:#2a2a2a;-webkit-print-color-adjust:exact}
.p{width:210mm;height:297mm;padding:14mm;position:relative;overflow:hidden;break-after:page}.p:last-child{break-after:auto}h1,h2,h3,.prix{font-family:X;font-weight:800;color:#000;line-height:1.02}
.logo{display:block;height:12mm}h1{font-size:62pt;margin:14mm 0 6mm;max-width:182mm}h2{font-size:25pt;margin-bottom:5mm}h3{font-size:16pt}.chapo{font-size:15pt;color:#000;max-width:150mm}
.haut{background:#ffd208}.dossier{position:absolute;left:14mm;right:14mm;bottom:33mm;height:124mm}.dossier img{position:absolute;border-radius:2mm;box-shadow:0 2mm 7mm #0004;background:#fff}
.fictif{position:absolute;background:#000;color:#fff;font-weight:700;font-size:9.5pt;padding:1.3mm 3.4mm;border-radius:9mm}.pied1{position:absolute;left:14mm;right:14mm;bottom:12mm;color:#000;font-weight:700;font-size:12.5pt}
.g{display:grid;gap:5mm}.e{grid-template-columns:repeat(4,1fr)}.e div.t{height:44mm;overflow:hidden;border:.3mm solid #dadada;border-radius:3mm;margin-bottom:2.5mm}.e img{width:100%;display:block}.e div:last-child .t img{margin-top:-43mm}.e p,.d p{font-size:10pt;line-height:1.35;margin-top:1mm}
.d{grid-template-columns:repeat(6,1fr);gap:3.5mm}.d div.t{height:32mm;display:flex;align-items:center;justify-content:center;background:#f4f4f2;border-radius:2.5mm;padding:2mm;margin-bottom:2mm}.d img{max-width:100%;max-height:100%}.d b{display:block;font-size:9.5pt;line-height:1.2;color:#000}.d p{font-size:8.5pt}
section{margin-top:9mm}.b{grid-template-columns:1.15fr 1fr}.b>div{border-radius:5mm;padding:6mm}.j{background:#ffd208;color:#000}.prix{font-size:40pt;margin:1mm 0 2mm}.prix small{font:700 11pt S}ul{list-style:none}li{padding-left:5mm;position:relative;margin-top:1.3mm}li:before{content:"";position:absolute;left:0;top:.62em;width:2.6mm;height:.6mm;background:#000}.gris{background:#f4f4f2}
.fin{position:absolute;left:14mm;right:14mm;bottom:12mm}.cta{background:#000;color:#fff;border-radius:5mm;padding:5mm 6mm;display:flex;justify-content:space-between;align-items:center;gap:6mm}.cta b{font:800 19pt/1.05 X}.cta a{color:#ffd208;font-weight:700;text-decoration:none;display:block;font-size:12.5pt}.cta span{text-align:right}.fin p{font-size:8.5pt;margin-top:3mm;color:#444}</style></head><body>
<div class="p haut">${logo}<h1>Le dossier de mairie, prêt avant de quitter le client</h1><p class="chapo">Une adresse, les cotes, trois photos. Préalable remplit le Cerfa, dessine les plans et place votre ouvrage sur la photo du terrain.</p>
<div class="dossier">${img('dpc6', 'Exemple fictif : insertion d’une pergola sur la photo', 'i1')}${img('dpc2', 'Exemple fictif : plan de masse', 'i2')}${img('cerfa', 'Exemple fictif : Cerfa rempli', 'i3')}<span class="fictif" style="right:0;bottom:-3mm">Exemple fictif</span></div>
<style>.i1{width:112mm;right:0;top:0}.i2{width:104mm;right:3mm;bottom:0}.i3{height:116mm;left:0;bottom:0}</style>
<p class="pied1">Pour les pergolas, les carports, les abris de jardin et les clims. Ouverture en mars 2027.</p></div>
<div class="p"><h2>Tout se fait pendant le rendez-vous</h2><div class="g e">${etapes.map(([n, t, x], i) => `<div><div class="t">${img(`app-${n}`, '')}</div><h3>${i + 1}. ${t}</h3><p>${x}</p></div>`).join('')}</div>
<section><h2>Ce que la mairie reçoit</h2><div class="g d">${pieces.map(([n, t, x]) => `<div><div class="t">${img(n, '')}</div><b>${t}</b><p>${x}</p></div>`).join('')}</div></section>
<section class="g b"><div class="j"><h3>Un seul tarif pour les poseurs</h3><p class="prix">79 € <small>HT par mois</small></p><ul><li>10 dossiers par mois compris</li><li>9 € HT le dossier en plus</li><li>Votre logo sur les pièces</li><li>Le suivi des délais de chaque mairie</li><li>Sans engagement</li></ul></div>
<div class="gris"><h3>Ce que Préalable ne fait pas</h3><ul style="margin-top:3mm"><li>Les permis de construire, demandés en général au-delà de 20 m².</li><li>Les secteurs protégés : l’application les repère et vous prévient.</li><li>La décision : c’est la mairie qui accepte ou refuse.</li></ul></div></section>
<div class="fin"><div class="cta"><b>Dites-nous si cela<br>vous serait utile</b><span><a href="${lien.replace(/&/g, '&amp;')}">prealable.fr</a><a href="mailto:${contact}">${contact}</a></span></div><p>Préalable est un service privé, sans lien avec l’administration. La démarche est gratuite sur service-public.gouv.fr. Images : exemple fictif. L’insertion est une simulation.</p></div></div></body></html>`;
const b = await chromium.launch(), p = await b.newPage(); await p.setContent(html); await p.evaluate(async () => {
  await document.fonts.ready;
  // En JPEG, le PDF reste assez léger pour un e-mail.
  for (const i of document.images) { await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0); i.src = c.toDataURL('image/jpeg', 0.82); await i.decode(); }
}); await p.pdf({ path: sortie, preferCSSPageSize: true, printBackground: true, tagged: true }); await b.close();

// Réduit la liste nationale des monuments historiques (100 Mo) à ce dont on a besoin.
// Usage : node scripts/monuments.mjs [fichier.csv]
import fs from 'node:fs';
const SOURCE = 'https://ministere-culture.s3.sbg.io.cloud.ovh.net/POP/merimee.csv';
const texte = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : await (await fetch(SOURCE)).text();
let ligne = [], champ = '', guillemets = false, entete = null, lus = 0, ignores = 0;
const positions = [], sansPosition = {};
function finir() {
  ligne.push(champ); champ = '';
  if (!entete) { entete = Object.fromEntries(ligne.map((n, i) => [n.replace(/^\uFEFF/, ''), i])); ligne = []; return; }
  const v = (n) => ligne[entete[n]] ?? '';
  if (ligne.length === Object.keys(entete).length) {
    const insee = v('COG_Insee_lors_de_la_protection').trim();
    if (/class|inscrit/i.test(v('Typologie_de_la_protection'))) {
      lus++;
      const m = v('coordonnees_au_format_WGS84').match(/(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)/);
      if (m && Math.abs(+m[1]) > 1) positions.push([+(+m[1]).toFixed(5), +(+m[2]).toFixed(5)]);
      else for (const c of insee.split(/[;,]/).map((x) => x.trim()).filter(Boolean)) sansPosition[c] = (sansPosition[c] ?? 0) + 1;
    }
  } else if (ligne.length > 1) ignores++;
  ligne = [];
}
for (let i = 0; i < texte.length; i++) {
  const c = texte[i];
  if (guillemets) { if (c === '"') { if (texte[i + 1] === '"') { champ += c; i++; } else guillemets = false; } else champ += c; }
  else if (c === '"' && champ === '') guillemets = true;
  else if (c === '|') { ligne.push(champ); champ = ''; }
  else if (c === '\n') { if (champ.endsWith('\r')) champ = champ.slice(0, -1); finir(); }
  else champ += c;
}
if (champ || ligne.length) finir();
if (lus < 40000 || ignores > 50) throw new Error(`Fichier inattendu : ${lus} monuments lus, ${ignores} lignes ignorées. Rien n'est remplacé.`);
fs.writeFileSync('ressources/monuments.json', JSON.stringify({ source: SOURCE, date: new Date().toISOString().slice(0, 10), total: lus, positions, sansPosition }));
console.log({ lus, ignores, avecPosition: positions.length, communesSansPosition: Object.keys(sansPosition).length });

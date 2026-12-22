import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fabriquer, SITE } from '../scripts/pages-publiques';

const lire = (f: string) => readFileSync(`landing/${f}`, 'utf8'), html = readdirSync('landing').filter((f) => f.endsWith('.html'));
const un = (s: string, r: RegExp) => { const m = [...s.matchAll(r)]; expect(m).toHaveLength(1); return m[0][1]; };
const texte = (s: string) => s.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');

it('les fichiers en place sont ceux que le script fabrique', () => {
  const f = fabriquer(); expect(Object.keys(f).length).toBe(12);
  for (const [nom, contenu] of Object.entries(f)) expect(existsSync(`landing/${nom}`) && lire(nom) === contenu, `${nom} : relancer npm run pages`).toBe(true);
});
describe.each(html)('%s', (nom) => {
  const s = lire(nom);
  it('a un titre, une description et une adresse à elle', () => {
    expect(un(s, /<title>([^<]+)<\/title>/g).length).toBeLessThanOrEqual(62);
    const d = un(s, /<meta name="description" content="([^"]+)"/g).length; expect(d).toBeGreaterThan(70); expect(d).toBeLessThanOrEqual(165);
    un(s, /<h1[^>]*>([\s\S]+?)<\/h1>/g);
    const u = un(s, /<link rel="canonical" href="([^"]+)"/g); expect(u).toBe(`${SITE}/${nom === 'index.html' ? '' : nom}`); expect(lire('sitemap.xml')).toContain(`<loc>${u}</loc>`);
    for (const h of html.filter((x) => x !== nom)) for (const r of [/<title>([^<]+)/, /name="description" content="([^"]+)/]) expect(lire(h).match(r)![1]).not.toBe(s.match(r)![1]);
  });
  it('ses liens internes et ses images existent', () => {
    for (const [, l] of s.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https:|data:|mailto:)/.test(l)) continue;
      const [f, ancre] = l.split('#'), cible = f.split('?')[0] || nom; expect(existsSync(`landing/${cible}`), l).toBe(true);
      if (ancre) expect(lire(cible), l).toContain(`id="${ancre}"`);
    }
    for (const [i] of s.matchAll(/<img src[^>]*>/g)) expect(i).toMatch(/(?=.*width=)(?=.*height=)(?=.*alt=)/);
  });
  it('respecte les mots interdits et se dit privée', () => {
    expect(texte(s)).not.toMatch(/garantie?s?\b|officiel|agréé|à coup sûr/i); expect(texte(s)).toContain('service privé, sans lien avec l’administration');
    if (/<img src="images\/(pergola|abri|carport|clim)-/.test(s)) expect(texte(s)).toMatch(/exemple fictif/i);
  });
});
it('les règles affichées sont celles du fichier de règles', () => { const s = texte(lire('declaration-prealable-travaux.html')); expect(s).toMatch(/Ouvrage isolé de 5\sm² au plus\s+Aucune formalité/); expect(s).toMatch(/Abri de plus de 20\sm²\s+Permis de construire/); });
it('chaque page est accessible depuis l’accueil', () => { for (const h of html.filter((x) => x !== 'index.html')) expect(lire('index.html'), h).toContain(`href="${h}"`); });

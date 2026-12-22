import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

type Reglages = Record<string, string>;
const role = (cle: string) => { try { return JSON.parse(Buffer.from(cle.split('.')[1] ?? '', 'base64url').toString()).role; } catch { return null; } };
/** Ce qui manque à `landing/config.js` pour publier la page. Vide : elle est prête. */
export function manques(c: Reglages): string[] {
  const x: string[] = [], vide = (k: string) => !c[k]?.trim();
  if (vide('supabaseUrl')) x.push('supabaseUrl : adresse du projet Supabase absente, les inscriptions seraient perdues.');
  else if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.supabaseUrl)) x.push('supabaseUrl : attendu https://….supabase.co, sans barre à la fin.');
  if (vide('supabaseKey')) x.push('supabaseKey : clé publique absente.');
  else if (c.supabaseKey.startsWith('sb_secret_') || role(c.supabaseKey) === 'service_role') x.push('supabaseKey : c’est une clé secrète. Ne la publiez pas, et changez-la dans Supabase.');
  if (vide('editeur')) x.push('editeur : nom, statut, adresse, SIRET et téléphone.');
  if (vide('contact')) x.push('contact : adresse e-mail.'); else if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(c.contact)) x.push('contact : cette adresse e-mail n’est pas valable.');
  if (vide('hebergeur')) x.push('hebergeur : nom, adresse et téléphone.');
  return x;
}
if (process.argv[1]?.endsWith('verifier-page.ts')) {
  const w: { AVANT_POSE?: Reglages } = {}; runInNewContext(readFileSync('landing/config.js', 'utf8'), { window: w });
  const x = manques(w.AVANT_POSE ?? {}); console.log(x.length ? `La page n’est pas prête :\n- ${x.join('\n- ')}` : 'La page est prête à être mise en ligne.'); process.exitCode = x.length ? 1 : 0;
}

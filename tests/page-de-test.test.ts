import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { manques } from '../scripts/verifier-page';

const plein = { supabaseUrl: 'https://abcdefghijklmnopqrst.supabase.co', supabaseKey: 'sb_publishable_exemple', posthogKey: '', posthogHost: 'https://eu.i.posthog.com', editeur: 'Société Fictive, 1 rue Inventée, 28000 Exempleville', contact: 'contact@example.com', hebergeur: 'Hébergeur Fictif, 2 rue Inventée' };
const jeton = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.x`;
describe('contrôle avant publication', () => {
  it('une page complète passe', () => { expect(manques(plein)).toEqual([]); expect(manques({ ...plein, supabaseKey: jeton('anon') })).toEqual([]); });
  it.each(['supabaseUrl', 'supabaseKey', 'editeur', 'contact', 'hebergeur'])('%s vide bloque', (k) => { expect(manques({ ...plein, [k]: ' ' })).toHaveLength(1); });
  it.each(['sb_secret_exemple', jeton('service_role')])('une clé secrète bloque', (supabaseKey) => { expect(manques({ ...plein, supabaseKey }).join()).toContain('secrète'); });
  it('une adresse sans https ou un contact invalide bloquent', () => { expect(manques({ ...plein, supabaseUrl: 'http://x.supabase.co' })).toHaveLength(1); expect(manques({ ...plein, contact: 'moi' })).toHaveLength(1); });
});
describe('table des inscriptions', () => {
  const db = new PGlite(), sql = readFileSync('landing/supabase.sql', 'utf8'), en = async (role: string, q: string) => { await db.exec(`set role ${role}`); try { return await db.query(q); } finally { await db.exec('reset role'); } };
  const ajout = "insert into inscriptions (profil, email, prix) values ('poseur', 'zoe@example.com', 'oui')";
  // Comme chez Supabase : les droits sont ouverts par défaut, c'est au script de les fermer.
  beforeAll(async () => { await db.exec('create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon, authenticated, service_role; alter default privileges in schema public grant all on tables to anon, authenticated, service_role;'); await db.exec(sql); await db.exec(sql); });
  it('un visiteur s’inscrit', async () => { await en('anon', ajout); });
  it.each(['select * from inscriptions', 'select * from inscriptions_uniques', "update inscriptions set prix = 'non'", 'delete from inscriptions', "insert into inscriptions (profil, email, cree_le) values ('poseur', 'zoe@example.com', now())"])('un visiteur ne peut pas : %s', async (q) => { await expect(en('anon', q)).rejects.toThrow(/permission denied/); });
  it('un compte connecté ne peut rien lire ni ajouter', async () => { await expect(en('authenticated', 'select * from inscriptions')).rejects.toThrow(/permission denied/); await expect(en('authenticated', ajout)).rejects.toThrow(/permission denied/); });
  it('le propriétaire lit une seule ligne par e-mail', async () => { await en('anon', ajout.replace('zoe@', 'ZOE@')); expect((await en('service_role', 'select * from inscriptions_uniques')).rows).toHaveLength(1); });
});

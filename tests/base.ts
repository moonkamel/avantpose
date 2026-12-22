import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/** Le minimum de Supabase : ses rôles, `auth.users` et `auth.uid()`. */
export const SUPABASE = `
do $$ begin create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;
create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
-- Comme Supabase : tout est ouvert par défaut aux trois rôles. Une table sans protection serait lisible.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`;
export const MIGRATIONS = fs.readdirSync('supabase/migrations').sort().map((f) => fs.readFileSync(`supabase/migrations/${f}`, 'utf8'));
export async function base(): Promise<PGlite> { const d = new PGlite(); await d.exec(SUPABASE); for (const m of MIGRATIONS) await d.exec(m); return d; }
export const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
type Client = { query: PGlite['query']; exec: PGlite['exec'] };
/** Agit comme ce visiteur, puis annule tout. */
export async function comme<T>(d: PGlite, qui: string | null, f: (t: Client) => Promise<T>): Promise<T> {
  await d.exec('begin'); try { await d.query(`select set_config('request.jwt.claim.sub', $1, true)`, [qui ?? '']); await d.exec(`set local role ${qui ? 'authenticated' : 'anon'}`); return await f(d); } finally { await d.exec('rollback'); }
}

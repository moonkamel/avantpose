import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { A, B, base, comme } from './base';

let d: PGlite; const org: Record<string, string> = {}, dos: Record<string, string> = {};
/** Une ligne par table et par organisation. Une table absente d'ici fait échouer le test. */
const GRAINES: Record<string, (o: string, x: string, u: string) => string> = {
  organisations: () => 'select 1', membres: () => 'select 1', dossiers: () => 'select 1',
  declarants: (o, x) => `insert into declarants (organisation_id, dossier_id, identite) values ('${o}','${x}','{"nom":"EXEMPLE"}')`,
  photos: (o, x) => `insert into photos (organisation_id, dossier_id, role, fichier) values ('${o}','${x}','rue','${o}/${x}/rue.jpg')`,
  rendus: (o, x) => `insert into rendus (organisation_id, dossier_id, fichier, modele, cout_microdollars) values ('${o}','${x}','${o}/${x}/r.jpg','essai',1)`,
  documents: (o, x) => `insert into documents (organisation_id, dossier_id, version, fichier, empreinte, filigrane) values ('${o}','${x}',1,'${o}/${x}/1.pdf','${'a'.repeat(64)}',true)`,
  signatures: (o, x) => `insert into signatures (organisation_id, dossier_id, trace, signe_le, empreinte) values ('${o}','${x}','[]',now(),'${'a'.repeat(64)}')`,
  evenements: (o, x) => `insert into evenements (organisation_id, dossier_id, quoi, le) values ('${o}','${x}','depot','2027-01-01')`,
  decomptes: (o, x) => `insert into decomptes (organisation_id, dossier_id, mois) values ('${o}','${x}','2027-01-01')`,
  achats: (o) => `insert into achats (organisation_id, reference) values ('${o}','essai-${o}')`,
  cache_geo: () => `insert into cache_geo (cle, reponse, expire_le) values (gen_random_uuid()::text,'{}',now())`,
};
/** Tables que seul le serveur lit. */
const SERVEUR = ['cache_geo'];
const tables = async () => (await d.query<{ t: string; rls: boolean }>(`select relname t, relrowsecurity rls from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p') order by 1`)).rows;
beforeAll(async () => {
  d = await base();
  for (const [u, n] of [[A, 'A'], [B, 'B']]) {
    await d.query('insert into auth.users values ($1,$2)', [u, `${n}@example.com`.toLowerCase()]);
    org[n] = (await d.query<{ id: string }>(`insert into organisations (profil, nom) values ('poseur', $1) returning id`, [`Fictif ${n}`])).rows[0].id;
    await d.query('insert into membres (organisation_id, utilisateur_id) values ($1,$2)', [org[n], u]);
    dos[n] = (await d.query<{ id: string }>(`insert into dossiers (organisation_id, type) values ($1,'pergola') returning id`, [org[n]])).rows[0].id;
    for (const g of Object.values(GRAINES)) await d.exec(g(org[n], dos[n], u));
  }
  // Un dossier de B sans aucune ligne liée : aucun doublon ne masque un refus.
  dos.vide = (await d.query<{ id: string }>(`insert into dossiers (organisation_id, type) values ($1,'abri') returning id`, [org.B])).rows[0].id;
});
afterAll(() => d.close());
const cle = (t: string) => (t === 'organisations' ? 'id' : 'organisation_id');
const essai = (q: Promise<{ affectedRows?: number }>) => q.then((r) => r.affectedRows ?? 0, (e) => { if (!/permission denied|row-level security/.test(e.message)) throw e; return 0; });

it('chaque table est protégée et couverte par ce test', async () => {
  const t = await tables(); expect(t.map((x) => x.t).sort()).toEqual(Object.keys(GRAINES).sort()); expect(t.filter((x) => !x.rls)).toEqual([]);
});
it('une table ajoutée sans protection serait repérée', async () => { await d.exec('begin; create table oubli (id int)'); const t = await tables(); await d.exec('rollback'); expect(t.filter((x) => !x.rls).map((x) => x.t)).toEqual(['oubli']); });
it('aucune vue ne contourne la protection, aucune fonction privilégiée n’est ouverte par erreur', async () => {
  expect((await d.query(`select relname from pg_class where relnamespace='public'::regnamespace and relkind in ('v','m') and not coalesce(reloptions::text like '%security_invoker=true%', false)`)).rows).toEqual([]);
  const f = (await d.query<{ f: string; anon: boolean; util: boolean; chemin: boolean }>(`select proname f, has_function_privilege('anon',oid,'execute') anon, has_function_privilege('authenticated',oid,'execute') util, coalesce(proconfig::text like '%search_path%',false) chemin from pg_proc where pronamespace='public'::regnamespace and prosecdef order by 1`)).rows;
  expect(f).toEqual([{ f: 'compter_dossier', anon: false, util: false, chemin: true }, { f: 'creer_organisation', anon: false, util: true, chemin: true }]);
});
describe.each(Object.keys(GRAINES))('%s', (t) => {
  it('A voit ses lignes, et aucune de B', async () => {
    if (SERVEUR.includes(t)) { await expect(comme(d, A, (c) => c.query(`select * from ${t}`))).rejects.toThrow(/permission denied/); return; }
    const r = await comme(d, A, (c) => c.query<{ o: string }>(`select ${cle(t)} o from ${t}`)); expect(r.rows.map((x) => x.o)).toEqual([org.A]);
  });
  it('A ne modifie ni ne supprime rien chez B', async () => {
    const colonnes = (await d.query<{ c: string }>(`select attname c from pg_attribute where attrelid='${t}'::regclass and attnum>0 and not attisdropped`)).rows, ou = SERVEUR.includes(t) ? '' : `where ${cle(t)}='${org.B}'`;
    for (const { c } of colonnes) expect(await comme(d, A, (x) => essai(x.query(`update ${t} set ${c}=${c} ${ou}`)))).toBe(0);
    expect(await comme(d, A, (x) => essai(x.query(`delete from ${t} ${ou}`)))).toBe(0);
  });
  it('A n’ajoute rien chez B', async () => {
    if (['organisations', 'membres', 'dossiers'].includes(t)) { const q = { organisations: `insert into organisations (profil, nom) values ('poseur','x')`, membres: `insert into membres (organisation_id, utilisateur_id) values ('${org.B}','${A}')`, dossiers: `insert into dossiers (organisation_id, type) values ('${org.B}','abri')` }[t]!; expect(await comme(d, A, (x) => essai(x.query(q)))).toBe(0); return; }
    expect(await comme(d, A, (x) => essai(x.query(GRAINES[t](org.B, dos.vide, A))))).toBe(0);
    // Ni une ligne à soi accrochée au dossier de l'autre.
    if (t !== 'achats' && t !== 'cache_geo') await expect(comme(d, A, (x) => x.query(GRAINES[t](org.A, dos.vide, A)))).rejects.toThrow(/permission denied|row-level security|foreign key/);
  });
  it('un visiteur sans compte ne voit rien', async () => { await expect(comme(d, null, (c) => c.query(`select * from ${t}`))).rejects.toThrow(/permission denied/); });
});
describe('chez soi', () => {
  it('A crée, modifie et supprime son dossier, et tout part avec', async () => {
    await comme(d, A, async (c) => {
      const x = (await c.query<{ id: string }>(`insert into dossiers (organisation_id, type) values ('${org.A}','abri') returning id`)).rows[0].id;
      for (const t of ['declarants', 'photos', 'signatures', 'evenements']) await c.query(GRAINES[t](org.A, x, A));
      expect((await c.query(`update dossiers set numero='DP 1' where id='${x}'`)).affectedRows).toBe(1); expect((await c.query(`delete from dossiers where id='${x}'`)).affectedRows).toBe(1);
      expect((await c.query(`select 1 from declarants where dossier_id='${x}'`)).rows).toEqual([]);
    });
  });
  it('A ne déplace pas son dossier chez B', async () => { expect(await comme(d, A, (c) => essai(c.query(`update dossiers set organisation_id='${org.B}' where id='${dos.A}'`)))).toBe(0); });
  it.each([['une signature posée ne se retouche pas', `update signatures set trace='[1]'`], ['un décompte ne s’efface pas', 'delete from decomptes'], ['un achat ne s’invente pas', `insert into achats (organisation_id, reference) select id,'triche' from organisations`], ['un PDF sans filigrane ne s’invente pas', 'update documents set filigrane=false'], ['le client de paiement ne se change pas', `update organisations set client_stripe='x'`], ['l’abonnement ne se donne pas', 'update organisations set abonne=true']])('%s', async (_, q) => { await expect(comme(d, A, (c) => c.query(q))).rejects.toThrow(/permission denied/); });
  it('effacer le dossier ne remet pas le compteur à zéro', async () => { await d.exec('begin'); await d.exec(`delete from dossiers where id='${dos.A}'`); const r = await d.query(`select dossier_id from decomptes where organisation_id='${org.A}'`); await d.exec('rollback'); expect(r.rows).toEqual([{ dossier_id: null }]); });
  it('créer son organisation en fait partie, une seule fois', async () => {
    const C = '00000000-0000-4000-8000-00000000000c'; await d.query('insert into auth.users values ($1,$2) on conflict do nothing', [C, 'c@example.com']);
    await comme(d, C, async (c) => { await c.query(`select creer_organisation('poseur','Fictif C')`); expect((await c.query('select nom, abonne from organisations')).rows).toEqual([{ nom: 'Fictif C', abonne: false }]); await expect(c.query(`select creer_organisation('poseur','Encore')`)).rejects.toThrow(/déjà/); });
  });
});

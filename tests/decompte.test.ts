import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import pg from 'pg';
import { base, MIGRATIONS, SUPABASE } from './base';

type Q = { query: (s: string) => Promise<{ rows: any[] }> };
const creer = async (d: Q, n: number, abonne: boolean) => { const o = (await d.query(`insert into organisations (profil, nom, abonne) values ('poseur','Fictif',${abonne}) returning id`)).rows[0].id as string; const x = (await d.query(`insert into dossiers (organisation_id, type) select '${o}','abri' from generate_series(1,${n}) returning id`)).rows.map((r) => r.id as string); return { o, x }; };
const compter = async (d: Q, x: string) => (await d.query(`select compter_dossier('${x}') r`)).rows[0].r as string;

it('dix compris, le onzième s’achète, une correction est gratuite', async () => {
  const d = await base(), { o, x } = await creer(d, 12, true);
  for (const y of x.slice(0, 10)) expect(await compter(d, y)).toBe('compte');
  expect(await compter(d, x[0])).toBe('deja_compte'); expect(await compter(d, x[10])).toBe('a_acheter');
  await d.query(`insert into achats (organisation_id, reference) values ('${o}','r1')`); expect(await compter(d, x[10])).toBe('achete'); expect(await compter(d, x[10])).toBe('deja_compte'); expect(await compter(d, x[11])).toBe('a_acheter');
  await expect(d.query(`insert into achats (organisation_id, reference) values ('${o}','r1')`)).rejects.toThrow(/unique/);
  // Le mois suivant, dix de nouveau.
  await d.query(`update decomptes set mois = mois - interval '1 month'`); expect(await compter(d, x[11])).toBe('compte');
  const seul = await creer(d, 1, false); expect(await compter(d, seul.x[0])).toBe('a_acheter'); await d.close();
});

const BIN = '/usr/lib/postgresql/16/bin';
// Demande un vrai serveur Postgres : la base de test ci-dessus n'a qu'une connexion.
describe.skipIf(!fs.existsSync(`${BIN}/postgres`))('demandes au même instant', () => {
  let p: ChildProcess, dir: string, pool: pg.Pool;
  beforeAll(async () => {
    dir = fs.mkdtempSync(`${os.tmpdir()}/avantpose-pg-`); const id = (o: string) => +execFileSync('id', [o, 'postgres']).toString(), qui = process.getuid!() === 0 ? { uid: id('-u'), gid: id('-g') } : {}; if ('uid' in qui) fs.chownSync(dir, qui.uid!, qui.gid!);
    execFileSync(`${BIN}/initdb`, ['-D', `${dir}/d`, '-U', 'postgres', '-A', 'trust', '--no-sync'], { ...qui, cwd: dir, stdio: 'ignore' });
    p = spawn(`${BIN}/postgres`, ['-D', `${dir}/d`, '-k', dir, '-c', 'listen_addresses=', '-c', 'fsync=off'], { ...qui, cwd: dir, stdio: 'ignore' });
    pool = new pg.Pool({ host: dir, user: 'postgres', database: 'postgres', max: 20 }); pool.on('error', () => {});
    for (let i = 0; ; i++) { try { await pool.query('select 1'); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 100)); } }
    await pool.query(SUPABASE); for (const m of MIGRATIONS) await pool.query(m);
  }, 30000);
  afterAll(async () => { await pool?.end(); if (p) { const fin = new Promise((r) => p.once('exit', r)); p.kill('SIGINT'); await fin; } if (dir) fs.rmSync(dir, { recursive: true, force: true }); });
  it('le même dossier ne compte qu’une fois', async () => { const { x } = await creer(pool, 1, true), r = await Promise.all(Array.from({ length: 20 }, () => compter(pool, x[0]))); expect(r.filter((y) => y === 'compte')).toHaveLength(1); expect(r.filter((y) => y === 'deja_compte')).toHaveLength(19); });
  it('vingt dossiers à la fois : dix passent, pas onze', async () => { const { x } = await creer(pool, 20, true), r = await Promise.all(x.map((y) => compter(pool, y))); expect(r.filter((y) => y === 'compte')).toHaveLength(10); expect(r.filter((y) => y === 'a_acheter')).toHaveLength(10); });
  it('un seul achat ne débloque qu’un dossier', async () => { const { o, x } = await creer(pool, 8, false); await pool.query(`insert into achats (organisation_id, reference) values ('${o}','r2')`); const r = await Promise.all(x.map((y) => compter(pool, y))); expect(r.filter((y) => y === 'achete')).toHaveLength(1); });
});

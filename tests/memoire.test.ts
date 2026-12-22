import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { beforeEach, expect, it, vi } from 'vitest';
import { nouveauBrouillon, type Brouillon } from '@/moteur/brouillon';

const b = (m: Partial<Brouillon> = {}): Brouillon => ({ ...nouveauBrouillon('2027-01-10'), type: 'abri', ...m });
const JOUR = 86400000; let M: typeof import('@/ecran/memoire');
beforeEach(async () => { vi.useRealTimers(); globalThis.indexedDB = new IDBFactory(); vi.resetModules(); M = await import('@/ecran/memoire'); });

it('deux dossiers ne se mélangent pas', async () => {
  const x = M.nouvelleFiche('2027-01-10'), y = M.nouvelleFiche('2027-01-10'); expect(x.id).not.toBe(y.id);
  await M.garder(x, b({ teinte: 'rouge' })); await M.garder(y, b({ teinte: 'bleu' })); await M.garderDocument(x.id, 'relu', new Uint8Array([1])); await M.garderDocument(y.id, 'relu', new Uint8Array([2]));
  expect((await M.relire(x.id))!.brouillon.teinte).toBe('rouge'); expect((await M.relire(y.id))!.brouillon.teinte).toBe('bleu'); expect(await M.relireDocument(x.id, 'relu')).toEqual(new Uint8Array([1]));
  await M.effacer(x.id); expect(await M.relire(x.id)).toBeNull(); expect(await M.relireDocument(x.id, 'relu')).toBeNull(); expect((await M.fiches()).map((f) => f.id)).toEqual([y.id]); expect(await M.relireDocument(y.id, 'relu')).toEqual(new Uint8Array([2]));
});
it('reprend le dossier et le document signé de l’ancienne version', async () => {
  const d = await openDB('avant-pose', 1, { upgrade: (x) => { x.createObjectStore('brouillons'); } }), signature = { empreinte: 'a', le: '2027-01-10T10:00:00Z', trace: [] };
  await d.put('brouillons', { le: Date.now(), brouillon: b({ teinte: 'vert', signature }) }, 'courant'); await d.put('brouillons', new Uint8Array([7]), 'document'); d.close();
  const [f] = await M.fiches(), r = (await M.relire(f.id))!; expect(r.brouillon.teinte).toBe('vert'); expect(r.brouillon.signature).toEqual(signature); expect(f.avancement).toBe('pret'); expect(await M.relireDocument(f.id, 'relu')).toEqual(new Uint8Array([7])); expect(await M.fiches()).toHaveLength(1);
});
it('un ancien brouillon reçoit les questions ajoutées depuis', async () => { const f = M.nouvelleFiche('2027-01-10'), x = b() as Partial<Brouillon>; delete x.photos; await M.garder(f, x as Brouillon); expect((await M.relire(f.id))!.brouillon.photos).toEqual({ emplacement: null, maison: null, rue: null }); });
it('seul un brouillon oublié 30 jours s’efface', async () => {
  const f = (m: object) => ({ ...M.nouvelleFiche('2027-01-10'), ...m }), vieux = f({}), recent = f({}), pret = f({ avancement: 'pret' }), depose = f({ avancement: 'a_signer', evenements: [{ quoi: 'depot', le: '2027-01-10' }] }), compte = f({ compteLe: '2027-01-10' });
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() - 31 * JOUR }); for (const x of [vieux, pret, depose, compte]) await M.garder(x, b()); vi.useRealTimers(); await M.garder(recent, b()); await M.garderDocument(vieux.id, 'final', new Uint8Array([1]));
  expect((await M.fiches()).map((x) => x.id).sort()).toEqual([recent, pret, depose, compte].map((x) => x.id).sort()); expect(await M.relireDocument(vieux.id, 'final')).toBeNull();
});
it('la liste donne le client, le projet et la commune, sans charger les photos', async () => { const f = M.nouvelleFiche('2027-01-10'); await M.garder(f, b({ declarant: { ...b().declarant, nom: 'EXEMPLE', prenom: 'Zoé' }, adresse: { commune: 'Exempleville' } as Brouillon['adresse'] })); expect((await M.fiches())[0]).toMatchObject({ client: 'Zoé EXEMPLE', projet: 'abri', commune: 'Exempleville' }); });
it('le plus récent en premier', async () => { const x = M.nouvelleFiche('2027-01-10'), y = M.nouvelleFiche('2027-01-10'); await M.garder(x, b()); await new Promise((r) => setTimeout(r, 5)); await M.garder(y, b()); await new Promise((r) => setTimeout(r, 5)); await M.garder(x, b()); expect((await M.fiches()).map((f) => f.id)).toEqual([x.id, y.id]); });

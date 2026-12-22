import { openDB } from 'idb';
import { nouveauBrouillon, type Brouillon } from '@/moteur/brouillon';
import type { Signature } from '@/moteur/signature';
import type { Avant, Evenement } from '@/moteur/suivi';

/** Ce que la liste montre d'un dossier, sans charger ses photos. */
export type Fiche = {
  id: string; cree: string; le: number; client: string; projet: Brouillon['type']; commune: string;
  avancement: Avant; numero: string; evenements: Evenement[]; compteLe: string | null;
  /** Un dossier signé ou déposé ne change plus : on corrige dans une nouvelle version. */
  version: number; correction: boolean; versions: { n: number; signe: boolean }[];
};
/** `relu` : le document exact relu avant la signature. `signe` : le fichier signé, fabriqué une seule fois pour que toutes ses copies soient identiques. `final` : le dernier PDF à signer sur papier. `v1`, `v2`… : les versions remplacées. */
type Piece = 'relu' | 'signe' | 'final' | `v${number}`;
export const nouvelleFiche = (jour: string): Fiche => ({ id: crypto.randomUUID(), cree: jour, le: 0, client: '', projet: null, commune: '', avancement: 'brouillon', numero: '', evenements: [], compteLe: null, version: 1, correction: false, versions: [] });

/** Tout reste sur l'appareil. */
const JOURS = 30, DUREE = JOURS * 24 * 3600 * 1000;
const resume = (f: Fiche, b: Brouillon): Fiche => ({ ...f, client: `${b.declarant.prenom} ${b.declarant.nom}`.trim(), projet: b.type, commune: b.adresse?.commune ?? '' });
let ouverte: ReturnType<typeof ouvrir> | null = null;
const ouvrir = () => openDB('avant-pose', 2, {
  async upgrade(d, avant, _, t) {
    d.createObjectStore('fiches', { keyPath: 'id' }); const s = d.createObjectStore('dossiers'), p = d.createObjectStore('documents'); if (avant < 1) return;
    // La première version ne gardait qu'un dossier : il devient le premier de la liste.
    const o = t.objectStore('brouillons'), x = (await o.get('courant')) as { le: number; brouillon: Brouillon } | undefined, doc = await o.get('document');
    if (x) { const f = { ...resume(nouvelleFiche(x.brouillon.date), x.brouillon), le: x.le, avancement: (x.brouillon.signature ? 'pret' : 'brouillon') as Avant }; await t.objectStore('fiches').put(f); await s.put(x.brouillon, f.id); if (doc) await p.put(doc, `${f.id}/relu`); }
    d.deleteObjectStore('brouillons');
  },
  blocking() { ouverte?.then((d) => d.close()); ouverte = null; },
});
const base = () => (ouverte ??= ouvrir().catch((e) => { ouverte = null; throw e; }));

/** Le jour où ce brouillon s'effacera. Un dossier prêt, compté ou déposé ne s'efface jamais seul. */
export const finDeVie = (f: Fiche): number | null => (f.avancement === 'brouillon' && !f.compteLe && !f.evenements.length && !f.versions.length ? f.le + DUREE : null);
export async function fiches(): Promise<Fiche[]> {
  const toutes = (await (await base()).getAll('fiches')) as Fiche[], perime = (f: Fiche) => { const fin = finDeVie(f); return fin !== null && Date.now() > fin; };
  await Promise.all(toutes.filter(perime).map((f) => effacer(f.id))); return toutes.filter((f) => !perime(f)).sort((a, b) => b.le - a.le);
}
export async function relire(id: string): Promise<{ fiche: Fiche; brouillon: Brouillon } | null> {
  const fiche = (await fiches()).find((f) => f.id === id), x = fiche && ((await (await base()).get('dossiers', id)) as Brouillon | undefined); if (!fiche || !x) return null;
  // Un brouillon plus ancien reçoit les questions ajoutées depuis.
  const neuf = nouveauBrouillon(x.date); return { fiche, brouillon: { ...neuf, ...x, declarant: { ...neuf.declarant, ...x.declarant } } };
}
export async function garder(f: Fiche, b: Brouillon) {
  const t = (await base()).transaction(['fiches', 'dossiers'], 'readwrite');
  await Promise.all([t.objectStore('fiches').put({ ...resume(f, b), le: Date.now() }), t.objectStore('dossiers').put(b, f.id), t.done]);
}
/** Le dossier signé, tel qu'il a été fabriqué la première fois. */
export async function dossierSigne(id: string, s: Signature, mandat: boolean): Promise<Uint8Array | null> {
  const fait = await relireDocument(id, 'signe'); if (fait) return fait; const relu = await relireDocument(id, 'relu'); if (!relu) return null;
  const { signer } = await import('@/moteur/signature'), x = await signer(relu, s, mandat); await garderDocument(id, 'signe', x); return x;
}
export async function garderDocument(id: string, p: Piece, octets: Uint8Array) { await (await base()).put('documents', octets, `${id}/${p}`); }
export async function relireDocument(id: string, p: Piece): Promise<Uint8Array | null> { return (await (await base()).get('documents', `${id}/${p}`)) ?? null; }
export async function oublierDocument(id: string, p: Piece) { await (await base()).delete('documents', `${id}/${p}`); }
export async function effacer(id: string) {
  const t = (await base()).transaction(['fiches', 'dossiers', 'documents'], 'readwrite');
  await Promise.all([t.objectStore('fiches').delete(id), t.objectStore('dossiers').delete(id), t.objectStore('documents').delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`)), t.done]);
}

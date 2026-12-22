import { openDB } from 'idb';
import { nouveauBrouillon, type Brouillon } from '@/moteur/brouillon';

/** Le brouillon et le document signé restent sur l'appareil. Ils s'effacent après 30 jours sans modification. */
const base = () => openDB('avant-pose', 1, { upgrade: (d) => { d.createObjectStore('brouillons'); } });
const DUREE = 30 * 24 * 3600 * 1000;
export async function relire(): Promise<Brouillon | null> {
  const d = await base(), x = (await d.get('brouillons', 'courant')) as { le: number; brouillon: Brouillon } | undefined;
  if (!x) return null;
  if (Date.now() - x.le > DUREE || x.brouillon.version !== 1) { await effacer(); return null; }
  // Un brouillon plus ancien reçoit les questions ajoutées depuis.
  const neuf = nouveauBrouillon(x.brouillon.date);
  return { ...neuf, ...x.brouillon, declarant: { ...neuf.declarant, ...x.brouillon.declarant } };
}
export async function garder(brouillon: Brouillon) {
  const d = await base(); await d.put('brouillons', { le: Date.now(), brouillon }, 'courant');
  if (!brouillon.signature) await d.delete('brouillons', 'document');
}
/** Le document exact que le client a relu, avant la pose de sa signature. */
export async function garderDocument(octets: Uint8Array) { await (await base()).put('brouillons', octets, 'document'); }
export async function relireDocument(): Promise<Uint8Array | null> { return (await (await base()).get('brouillons', 'document')) ?? null; }
export async function effacer() { await (await base()).clear('brouillons'); }

import { openDB } from 'idb';
import type { Brouillon } from '@/moteur/brouillon';

/** Le brouillon reste sur l'appareil. Il s'efface après 30 jours sans modification. */
const base = () => openDB('avant-pose', 1, { upgrade: (d) => { d.createObjectStore('brouillons'); } });
const DUREE = 30 * 24 * 3600 * 1000;
export async function relire(): Promise<Brouillon | null> {
  const d = await base(), x = (await d.get('brouillons', 'courant')) as { le: number; brouillon: Brouillon } | undefined;
  if (!x) return null;
  if (Date.now() - x.le > DUREE || x.brouillon.version !== 1) { await d.delete('brouillons', 'courant'); return null; }
  return x.brouillon;
}
export async function garder(brouillon: Brouillon) { await (await base()).put('brouillons', { le: Date.now(), brouillon }, 'courant'); }
export async function effacer() { await (await base()).delete('brouillons', 'courant'); }

import type { Dossier } from '@/moteur/dossier';
import { planFacades } from '@/moteur/facades';
import { pageImage } from '@/moteur/image';
import { pagePhoto } from '@/moteur/pages-photos';
import { mandat, notice } from '@/moteur/pages';
import { planMasse } from '@/moteur/plan-masse';
import { cadreSituation, planSituation } from '@/moteur/situation';
import { appeler } from './appels';

const lire = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error('Fichier indisponible'); return r.arrayBuffer(); };
const enDonnees = (b: Blob) => new Promise<string>((ok, ko) => { const l = new FileReader(); l.onload = () => ok(l.result as string); l.onerror = () => ko(l.error); l.readAsDataURL(b); });

/** Fabrique le PDF sur l'appareil. Les données du déclarant n'en sortent pas. */
export async function fabriquer(d: Dossier, final: boolean, facadePrete: boolean): Promise<{ octets: Uint8Array; carte: boolean }> {
  const { bbox, pixels } = cadreSituation(d);
  const carte = await appeler<Blob>('carte', { bbox, pixels }).then(enDonnees).catch(() => null);
  if (final && !carte) throw new Error('La carte de l’IGN ne répond pas. Le dossier final attend cette carte : réessayez dans quelques minutes.');
  const [{ assembler }, { remplirCerfa }, normal, gras, modele] = await Promise.all([import('@/moteur/pdf'), import('@/moteur/cerfa'), lire('/polices/sofia-400.ttf'), lire('/polices/sofia-700.ttf'), lire('/cerfa/cerfa_16702-03.pdf')]);
  // Le mandat reste la dernière page : la signature s'y pose.
  const feuilles = [planSituation(d, carte).feuille, ...planMasse(d), ...(facadePrete ? planFacades(d) : []), ...[facadePrete ? pageImage(d) : null, pagePhoto(d, 'maison'), pagePhoto(d, 'rue')].filter((f) => f !== null), notice(d), ...(d.mandat ? [mandat(d)] : [])];
  const octets = await assembler(feuilles, { polices: { normal, gras }, brouillon: !final, cerfa: await remplirCerfa(modele, d, { aplatir: true }), titre: 'Déclaration préalable de travaux' });
  return { octets, carte: !!carte };
}

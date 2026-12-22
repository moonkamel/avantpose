import { PDFDocument, rgb, StandardFonts, type PDFPage } from '@cantoo/pdf-lib';
import { CADRE_MANDAT } from './pages';

/** `trace` : les traits du doigt, rapportés à la largeur du cadre (0 à 1). `le` : date et heure ISO. */
export type Signature = { empreinte: string; le: string; trace: [number, number][][] };
const MM = 72 / 25.4;
/** Cadre « Signature du déclarant » du Cerfa 16702*03, page 11 du PDF, en points depuis le bas. */
const CADRE_CERFA = { page: 10, x: 323, y: 531, l: 245, h: 54 };

export async function empreinte(octets: Uint8Array): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', octets as BufferSource))].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/** Pose la signature sur le document relu, et sur aucun autre. Le mandat, s'il existe, est la dernière page. */
export async function signer(octets: Uint8Array, s: Signature, avecMandat: boolean): Promise<Uint8Array> {
  if ((await empreinte(octets)) !== s.empreinte) throw new Error('Le document a changé depuis la relecture. Il faut le relire et le signer à nouveau.');
  const doc = await PDFDocument.load(octets), police = await doc.embedFont(StandardFonts.Helvetica), m = CADRE_MANDAT;
  const xs = s.trace.flat().map((p) => p[0]), ys = s.trace.flat().map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 0.01, h = Math.max(...ys) - y0 || 0.01;
  const quand = new Date(s.le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' });
  const poser = (page: PDFPage, c: { x: number; y: number; l: number; h: number }) => {
    const marge = 6, k = Math.min((c.l - 2 * marge) / w, (c.h - 2 * marge) / h), ox = c.x + (c.l - w * k) / 2, oy = c.y + (c.h + h * k) / 2;
    for (const t of s.trace) if (t.length > 1) page.drawSvgPath(t.map(([x, y], i) => `${i ? 'L' : 'M'}${((x - x0) * k).toFixed(2)} ${((y - y0) * k).toFixed(2)}`).join(' '), { x: ox, y: oy, borderColor: rgb(0.05, 0.1, 0.4), borderWidth: 1.3 });
    // Sous la légende « Signature du déclarant » déjà imprimée sur le Cerfa.
    page.drawText(`Signé à l'écran le ${quand}.`, { x: c.x, y: c.y - 21.5, size: 5, font: police });
    page.drawText(`Empreinte du document relu (SHA-256) :`, { x: c.x, y: c.y - 27, size: 5, font: police });
    page.drawText(s.empreinte, { x: c.x, y: c.y - 32.5, size: 5, font: police });
  };
  const pages = doc.getPages();
  poser(pages[CADRE_CERFA.page], CADRE_CERFA);
  if (avecMandat) { const p = pages.at(-1)!; poser(p, { x: m.x * MM, y: p.getHeight() - (m.y + m.h) * MM, l: m.l * MM, h: m.h * MM }); }
  return doc.save();
}

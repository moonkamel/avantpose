import { degrees, PDFDocument, rgb } from '@cantoo/pdf-lib';
import fontkit from '@cantoo/fontkit';
import type { Feuille } from './feuille';

export type Polices = { normal: Uint8Array | ArrayBuffer; gras: Uint8Array | ArrayBuffer };
const MM = 72 / 25.4;
type Options = { polices: Polices; brouillon: boolean; cerfa?: Uint8Array; titre?: string };

/** Le Cerfa puis les plans, dans un seul PDF. Un brouillon est barré sur chaque page. */
export async function assembler(feuilles: Feuille[], { polices, brouillon, cerfa, titre }: Options): Promise<Uint8Array> {
  const doc = cerfa ? await PDFDocument.load(cerfa) : await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const normal = await doc.embedFont(polices.normal), gras = await doc.embedFont(polices.gras);
  for (const f of feuilles) {
    const page = doc.addPage([f.largeur * MM, f.hauteur * MM]);
    const svg = f.images.length ? await doc.embedSvg(f.svg()) : f.svg();
    page.drawSvg(svg, { x: 0, y: page.getHeight(), width: f.largeur * MM, height: f.hauteur * MM, fonts: { 'Sofia Sans': normal, 'Sofia Sans_bold': gras } });
  }
  if (brouillon) for (const page of doc.getPages()) {
    const { width: l, height: h } = page.getSize(), t = Math.min(l, h) * 0.17, a = Math.atan2(h, l), w = gras.widthOfTextAtSize('BROUILLON', t);
    page.drawText('BROUILLON', { x: l / 2 - (w / 2) * Math.cos(a) + t * 0.35 * Math.sin(a), y: h / 2 - (w / 2) * Math.sin(a) - t * 0.35 * Math.cos(a), size: t, font: gras, rotate: degrees((a * 180) / Math.PI), color: rgb(0.45, 0.45, 0.45), opacity: 0.28 });
  }
  if (titre) doc.setTitle(titre);
  return doc.save();
}

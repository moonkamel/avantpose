import { PDFDocument, PDFRawStream, decodePDFRawStream, PDFArray, type PDFPage } from '@cantoo/pdf-lib';

export type Trace = { points: [number, number][]; couleur: string; epaisseur: number };
const MM = 72 / 25.4;
/** Relit les traits d'une page, en millimètres depuis le coin haut gauche. Ne se sert pas du code qui les a dessinés. */
export async function lireTraits(pdf: Uint8Array, numero = 0): Promise<Trace[]> {
  const page: PDFPage = (await PDFDocument.load(pdf)).getPage(numero);
  const c = page.node.Contents();
  const flux = c instanceof PDFArray ? c.asArray().map((r) => page.doc.context.lookup(r)) : [c];
  const texte = flux.map((s) => new TextDecoder('latin1').decode(decodePDFRawStream(s as PDFRawStream).decode())).join('\n');
  let m = [1, 0, 0, 1, 0, 0], couleur = '', epaisseur = 1; const pile: [number[], string, number][] = [], r: Trace[] = [];
  let pile2: number[] = [], courant: [number, number][][] = [];
  const pt = (x: number, y: number): [number, number] => [(m[0] * x + m[2] * y + m[4]) / MM, (page.getHeight() - (m[1] * x + m[3] * y + m[5])) / MM];
  for (const t of texte.replace(/\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f]*>/g, ' ').split(/\s+/)) {
    if (/^[-+]?[\d.]+(e-?\d+)?$/.test(t)) { pile2.push(+t); continue; }
    const a = pile2; pile2 = [];
    if (t === 'q') pile.push([m, couleur, epaisseur]);
    else if (t === 'Q') [m, couleur, epaisseur] = pile.pop()!;
    else if (t === 'cm') m = [a[0] * m[0] + a[1] * m[2], a[0] * m[1] + a[1] * m[3], a[2] * m[0] + a[3] * m[2], a[2] * m[1] + a[3] * m[3], a[4] * m[0] + a[5] * m[2] + m[4], a[4] * m[1] + a[5] * m[3] + m[5]];
    else if (t === 'RG') couleur = a.map((x) => Math.round(x * 255)).join();
    else if (t === 'w') epaisseur = (a[0] * Math.hypot(m[0], m[1])) / MM;
    else if (t === 'm') courant.push([pt(a[0], a[1])]);
    else if (t === 'l') courant.at(-1)!.push(pt(a[0], a[1]));
    else if (t === 'h') courant.at(-1)?.push(courant.at(-1)![0]);
    else if (/^(S|s|B|b)\*?$/.test(t)) { for (const points of courant) r.push({ points, couleur, epaisseur }); courant = []; }
    else if (/^(f|F|n)\*?$/.test(t)) courant = [];
  }
  return r;
}
/** Relit les textes d'une page (numérotée à partir de 1), en points depuis le bas. */
export async function lireTextes(pdf: Uint8Array, page: number) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'), t = getDocument({ data: pdf.slice(), verbosity: 0 }), c = await (await (await t.promise).getPage(page)).getTextContent();
  const r = c.items.flatMap((i) => ('str' in i ? [{ s: i.str, x: i.transform[4] as number, y: i.transform[5] as number, l: i.width, h: i.height }] : [])); await t.destroy(); return r;
}

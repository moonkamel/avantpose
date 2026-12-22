'use client';
import { useEffect, useRef, useState } from 'react';
import type { Signature } from '@/moteur/signature';

/** Montre chaque page du document exact qui sera signé. */
export function Pages({ octets, pret }: { octets: Uint8Array; pret: (n: number) => void }) {
  const [images, setImages] = useState<string[]>([]), [total, setTotal] = useState(0), [grande, setGrande] = useState(false), [erreur, setErreur] = useState(''), fini = useRef(pret); fini.current = pret;
  useEffect(() => {
    let actif = true; const urls: string[] = [];
    (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerPort = new Worker(new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url), { type: 'module' });
      const tache = pdfjs.getDocument({ data: octets.slice() }), doc = await tache.promise; if (!actif) return void tache.destroy(); setTotal(doc.numPages);
      const toile = document.createElement('canvas');
      for (let i = 1; i <= doc.numPages && actif; i++) {
        const page = await doc.getPage(i), vue = page.getViewport({ scale: 1100 / page.getViewport({ scale: 1 }).width });
        toile.width = vue.width; toile.height = vue.height; await page.render({ canvas: toile, viewport: vue }).promise;
        const b = await new Promise<Blob | null>((ok) => toile.toBlob(ok, 'image/jpeg', 0.8)); if (!b || !actif) break;
        urls.push(URL.createObjectURL(b)); setImages([...urls]);
      }
      if (actif && urls.length === doc.numPages) fini.current(urls.length);
      await tache.destroy();
    })().catch(() => { if (actif) setErreur('Les pages ne s’affichent pas sur cet appareil. Fabriquez le PDF et signez sur papier.'); });
    return () => { actif = false; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [octets]);
  return <div data-relecture={images.length}>
    <p role="status">{erreur || (images.length < total || !total ? `Préparation des pages… ${images.length}${total ? ` sur ${total}` : ''}` : `${total} pages à relire.`)}</p>
    <button type="button" className="bouton clair my-3" aria-pressed={grande} onClick={() => setGrande(!grande)}>{grande ? 'Réduire les pages' : 'Agrandir les pages'}</button>
    {images.map((u, i) => <figure key={u} className="my-4"><figcaption className="font-bold mb-1">Page {i + 1}</figcaption><div className={`planche ${grande ? 'grande' : ''}`} tabIndex={0}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt={`Page ${i + 1} du dossier`} /></div></figure>)}
  </div>;
}

/** Un cadre où signer au doigt. La trace est rapportée à la largeur du cadre. */
export function Cadre({ change }: { change: (t: Signature['trace']) => void }) {
  const toile = useRef<HTMLCanvasElement>(null), trace = useRef<Signature['trace']>([]), actif = useRef(false);
  const dessiner = () => {
    const c = toile.current; if (!c) return; const r = c.getBoundingClientRect(), k = window.devicePixelRatio || 1, x = c.getContext('2d')!;
    c.width = r.width * k; c.height = r.height * k; x.scale(k, k); x.lineWidth = 2.5; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#0d1a66';
    for (const t of trace.current) { x.beginPath(); t.forEach(([a, b], i) => (i ? x.lineTo(a * r.width, b * r.width) : x.moveTo(a * r.width, b * r.width))); x.stroke(); }
  };
  useEffect(() => { dessiner(); addEventListener('resize', dessiner); return () => removeEventListener('resize', dessiner); }, []);
  const point = (e: React.PointerEvent): [number, number] => { const r = toile.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
  const finir = () => { if (!actif.current) return; actif.current = false; change(trace.current.filter((t) => t.length > 1)); };
  return <div>
    <p className="font-bold mb-1">Signature du client</p>
    <canvas ref={toile} data-signature aria-label="Cadre où signer au doigt" className="block w-full rounded-[14px] border border-bord bg-white" style={{ height: 180, touchAction: 'none' }}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); actif.current = true; trace.current = [...trace.current, [point(e)]]; }}
      onPointerMove={(e) => { if (!actif.current) return; trace.current.at(-1)!.push(point(e)); dessiner(); }} onPointerUp={finir} onPointerCancel={finir} />
    <button type="button" className="bouton clair mt-3" onClick={() => { trace.current = []; dessiner(); change([]); }}>Recommencer la signature</button>
  </div>;
}

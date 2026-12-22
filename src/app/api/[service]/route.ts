import { z } from 'zod';
import liste from '../../../../ressources/monuments.json';
import { adresseAutour, adresseCarte, chercherAdresses, chercherMairies, chercherVoisinage, controler, requete, type ListeMonuments } from '@/services/publics';

const lon = z.number().min(-180).max(180), lat = z.number().min(-90).max(90), insee = z.string().regex(/^\d[\dAB]\d{3}$/);
const geom = z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(z.tuple([lon, lat])).min(4).max(200)).length(1) });
const json = async (p: Promise<unknown>) => Response.json(await p, { headers: { 'Cache-Control': 'no-store' } });

const SERVICES: Record<string, (corps: unknown) => Promise<Response>> = {
  adresses: (c) => json(chercherAdresses(z.object({ q: z.string().trim().min(3).max(200) }).parse(c).q)),
  autour: (c) => { const v = z.object({ lon, lat }).parse(c); return json(adresseAutour(v.lon, v.lat)); },
  voisinage: (c) => { const v = z.object({ x: z.number().min(-400000).max(1400000), y: z.number().min(6000000).max(7300000) }).parse(c); return json(chercherVoisinage(v.x, v.y)); },
  controles: (c) => json(controler(z.object({ insee, lon, lat, geom }).parse(c), requete, liste as unknown as ListeMonuments)),
  mairies: (c) => json(chercherMairies(z.object({ insee }).parse(c).insee)),
  carte: async (c) => {
    const v = z.object({ bbox: z.array(z.number()).length(4), pixels: z.tuple([z.number().int().min(100).max(3000), z.number().int().min(100).max(3000)]) }).parse(c);
    const r = await fetch(adresseCarte(v.bbox, v.pixels), { signal: AbortSignal.timeout(20000) });
    if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) throw new Error('Carte indisponible');
    return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } });
  },
};
/** Tout passe en POST : une adresse n'apparaît ainsi jamais dans un journal d'accès. */
export async function POST(req: Request, { params }: { params: Promise<{ service: string }> }) {
  const service = SERVICES[(await params).service];
  if (!service) return Response.json({ erreur: 'Service inconnu' }, { status: 404 });
  try { return await service(await req.json()); } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError) return Response.json({ erreur: 'Demande illisible' }, { status: 400 });
    return Response.json({ erreur: 'Service public indisponible' }, { status: 502 });
  }
}

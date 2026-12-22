import type { Brouillon } from '@/moteur/brouillon';

/** Une fonction quand la réponse arrive plus tard : elle part alors de la saisie du moment. */
export type Maj = (m: Partial<Brouillon> | ((b: Brouillon) => Partial<Brouillon>)) => void;
export const Etape = ({ n, titre, children }: { n?: number; titre: string; children: React.ReactNode }) => <section className="etape" aria-labelledby={`e${n ?? 's'}`}><h2 id={`e${n ?? 's'}`}>{n && <span className="bg-metre px-2 mr-2">{n}</span>}{titre}</h2>{children}</section>;

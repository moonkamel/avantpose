/** Dessins des ouvrages, au trait, pour choisir d'un coup d'œil. */
const T: Record<string, string> = {
  pergola: 'M5 14h38M9 14v26M39 14v26M12 14V9M20 14V9M28 14V9M36 14V9M3 40h42',
  carport: 'M4 15l40-5M8 15v25M40 11v29M3 40h42M14 36v-5l3-6h13l4 6v5zM14 31h20',
  abri: 'M6 20L24 7l18 13M10 18v22M38 18v22M19 40V25h10v15M3 40h42',
  clim: 'M6 11h36v24H6zM10 35v4M38 35v4M34 17v12M38 17v12M20 14a9 9 0 1 0 .1 0M20 18v10M15 23h10',
  pac: 'M9 5h30v35H9zM24 8a7 7 0 1 0 .1 0M24 24a6 6 0 1 0 .1 0M4 40h40',
};
export const Icone = ({ nom }: { nom: string }) => <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={T[nom]} /></svg>;

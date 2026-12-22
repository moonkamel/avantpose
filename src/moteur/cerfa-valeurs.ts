/** « 6,80 » → 680 (centièmes de m²). Une surface illisible n'est pas devinée. */
export const surface = (s: string): number | null => { const m = s.trim().match(/^(\d{1,6})(?:[.,](\d{1,2}))?$/); return m ? +m[1] * 100 + +(m[2] ?? '').padEnd(2, '0') : null; };

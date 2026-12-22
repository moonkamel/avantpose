import type { Pt } from '@/moteur/geometrie';

export const rect = (x: number, y: number, l: number, h: number): Pt[] => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
export const tourner = (p: Pt[], deg: number): Pt[] => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };

export { dossierFictif } from '@/exemple/pergola';

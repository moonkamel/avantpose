import fs from 'node:fs';
import type { Photo, Role } from '@/moteur/dossier';
import type { Pt } from '@/moteur/geometrie';
import { sansMetadonnees } from '@/moteur/photo';

export const rect = (x: number, y: number, l: number, h: number): Pt[] => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]];
export const tourner = (p: Pt[], deg: number): Pt[] => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };

export { dossierFictif } from '@/exemple/pergola';

/** Un aplat vert, nettoyé comme le fait l'application. Maison vue du jardin, rue vue du nord. */
export const photosFictives = (): Record<Role, Photo | null> => {
  const image = `data:image/jpeg;base64,${Buffer.from(sansMetadonnees(new Uint8Array(fs.readFileSync('tests/fichiers/photo-gps.jpg')))).toString('base64')}`, p = (position: Pt, direction: number): Photo => ({ image, l: 64, h: 48, focale: 26, position, direction });
  return { emplacement: p([800, 300], 0), maison: p([1000, 200], 0), rue: p([1000, 3300], 180) };
};

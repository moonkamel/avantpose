import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { angleVue, capSurPlan, lireExif, pixeliser, sansMetadonnees } from '@/moteur/photo';
import { photosFictives } from './fixtures';

const gps = new Uint8Array(fs.readFileSync('tests/fichiers/photo-gps.jpg')), vide = new Uint8Array(fs.readFileSync('tests/fichiers/photo-vide.jpg'));
const brut = (o: Uint8Array) => new TextDecoder('latin1').decode(o);

describe('ce que la photo raconte', () => {
  it('position, direction et focale sont lues (fichier fabriqué par un autre logiciel)', () => {
    const e = lireExif(gps);
    expect(e.lat).toBeCloseTo(48.41, 5); expect(e.lon).toBeCloseTo(-1.5, 5); expect(e.direction).toBeCloseTo(185.5, 2); expect(e.focale).toBe(26);
  });
  it('une position à zéro, une focale nulle ou un fichier illisible valent « inconnu »', () => {
    const rien = { lat: null, lon: null, direction: null, focale: null };
    expect(lireExif(vide)).toEqual(rien); expect(lireExif(new Uint8Array([1, 2, 3]))).toEqual(rien); expect(lireExif(gps.slice(0, 80))).toEqual(rien);
  });
  it('les métadonnées sont effacées, l’image reste', () => {
    expect(brut(gps)).toContain('Exif'); expect(brut(gps)).toContain('position 48.41');
    const p = sansMetadonnees(gps), s = brut(p);
    for (const x of ['Exif', 'TelephoneFictif', 'secrete', 'position']) expect(s).not.toContain(x);
    expect(lireExif(p).lat).toBeNull();
    const fin = (o: Uint8Array) => { for (let i = 2; ; i += 2 + (o[i + 2] << 8) + o[i + 3]) if (o[i + 1] === 0xda) return brut(o.slice(i)); };
    expect(fin(p)).toBe(fin(gps));
  });
  it('un fichier qui n’est pas un JPEG est refusé plutôt que gardé avec sa position', () => { expect(() => sansMetadonnees(new Uint8Array([137, 80, 78, 71]))).toThrow(); });
});
describe('angle et cap', () => {
  it('26 mm : environ 67° de large en paysage, 53° en portrait', () => {
    expect(angleVue({ ...photosFictives().maison!, l: 4000, h: 3000, focale: 26 })).toBeCloseTo(67.3, 0); expect(angleVue({ ...photosFictives().maison!, l: 3000, h: 4000, focale: null })).toBeCloseTo(53, 0);
  });
  it('le nord de la boussole est ramené au nord du plan', () => { expect(capSurPlan(90, 3)).toBeCloseTo(90); expect(capSurPlan(90, -4.5)).toBeCloseTo(95.4, 0); expect(capSurPlan(1, 7.2)).toBeCloseTo(358, 0); });
});
describe('flou', () => {
  it('rend la zone illisible et ne touche pas le reste', () => {
    const l = 60, h = 40, d = new Uint8ClampedArray(l * h * 4).map((_, i) => (i * 7919) % 256), avant = d.slice();
    pixeliser(d, l, h, 30, 20, 10);
    let couleurs = new Set<string>();
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { const i = (y * l + x) * 4; if (Math.hypot(x - 30, y - 20) > 10) for (let k = 0; k < 4; k++) expect(d[i + k]).toBe(avant[i + k]); else couleurs.add(d.slice(i, i + 3).join()); }
    expect(couleurs.size).toBeLessThanOrEqual(16); // un visage tient en quelques carrés
  });
});

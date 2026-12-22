import { describe, expect, it } from 'vitest';
import { bilan, lireCote, modifier, nouveauBrouillon, type Brouillon } from '@/moteur/brouillon';
import { rect } from './fixtures';
import type { Contexte } from '@/moteur/regles';

const ok = { etat: 'ok' as const, noms: [] };
const contexte: Contexte = { insee: '28999', secteurs: { AC1: ok, AC2: ok, AC3: ok, AC4: ok }, zone: { etat: 'ok', libelles: ['U'], sansPlu: false }, monuments: { etat: 'ok', plusProcheM: null, sansPosition: 0 } };
const plein = (): Brouillon => ({
  ...nouveauBrouillon('2026-12-22'), type: 'pergola', pose: 'accole', maisonIndividuelle: true,
  adresse: { libelle: '1 rue Fictive', numero: '1', voie: 'rue Fictive', codePostal: '28000', commune: 'Exempleville', insee: '28999', lon: 1.5, lat: 48.4, x: 588000, y: 6817000, precise: true },
  voisinage: { origine: [588000, 6817000], parcelles: [{ id: 'a', prefixe: '000', section: 'AB', numero: '0123', contenance: 600, contour: rect(0, 0, 2000, 3000) }], batiments: [rect(500, 1500, 1000, 800)], hauteurs: [], cadre: [-7000, -7000, 7000, 7000] },
  parcelles: ['a'], contexte, maison: 0, mur: 0, decalage: 100, largeur: 400, profondeur: 300, hauteurMur: 280, hauteurJardin: 260, poteaux: 2, structure: 'Aluminium', teinte: 'gris', couverture: 'lames orientables',
  longueursMurs: { 0: 1000 }, mesures: { 3: 600, 1: 1000 }, hauteurEgout: 300, hauteurFaitage: 620, toit: 'egout', materiaux: 'enduit', sansOuverture: true,
});

describe('lire une cote', () => {
  it.each([['4', 400], ['4,5', 450], ['4.05', 405], [' 12,34 m ', 1234], ['0', 0], ['', null], ['abc', null], ['-2', null], ['4,555', null], ['1234', null]])('« %s »', (s, v) => expect(lireCote(s)).toBe(v));
});
describe('bilan', () => {
  it('complet : le PDF final est permis', () => { const b = bilan(plein()); expect(b.blocages).toEqual([]); expect(b.final).toBe(true); });
  it.each([
    ['mesure manquante', { mesures: { 3: 600 } }], ['longueur du mur à confirmer', { longueursMurs: {} }], ['hauteur manquante', { hauteurEgout: null }],
    ['portes et fenêtres ni saisies ni écartées', { sansOuverture: false }], ['teinte manquante', { teinte: '' }],
    ['ouverture incomplète', { sansOuverture: false, ouvertures: [{ nature: 'porte' as const, x: 100, allege: 0, largeur: null, hauteur: 215 }] }],
    ['ouverture qui sort du mur', { sansOuverture: false, ouvertures: [{ nature: 'porte' as const, x: 900, allege: 0, largeur: 240, hauteur: 215 }] }],
  ])('%s : final bloqué, brouillon possible', (_, m) => { const b = bilan({ ...plein(), ...m }); expect(b.final).toBe(false); expect(b.blocages.length).toBeGreaterThan(0); expect(b.dossier).not.toBeNull(); });
  it('contrôle en panne : final bloqué tant que la personne n’a pas vérifié', () => {
    const c = { ...contexte, secteurs: { ...contexte.secteurs, AC1: { etat: 'panne' as const } } };
    expect(bilan({ ...plein(), contexte: c }).final).toBe(false);
    expect(bilan({ ...plein(), contexte: c, verifieALaMain: true }).final).toBe(true);
  });
  it('contrôles pas encore faits, copropriété, ou rien à déposer : pas de dossier final', () => {
    expect(bilan({ ...plein(), contexte: null }).final).toBe(false);
    expect(bilan({ ...plein(), maisonIndividuelle: false }).final).toBe(false);
    expect(bilan({ ...plein(), pose: 'isole', largeur: 200, profondeur: 200, mesureMaison: 500 }).resultat?.issue).toBe('aucune');
  });
  it('terrain plus grand que la zone chargée : final bloqué', () => { const b = plein(); expect(bilan({ ...b, voisinage: { ...b.voisinage!, cadre: [-7000, -7000, 7000, 2000] } }).final).toBe(false); });
  it('faîtage plus bas que le bas du toit : refusé', () => expect(bilan({ ...plein(), hauteurFaitage: 200 }).final).toBe(false));
});
describe('modifier', () => {
  it.each([['decalage', 150], ['largeur', 450], ['mur', 1], ['centre', [0, 0]], ['angle', 10], ['parcelles', []], ['maison', null], ['longueursMurs', { 0: 1040 }]])('changer %s efface les mesures faites avant', (k, v) => {
    const b = modifier({ ...plein(), mesureMaison: 500 }, { [k]: v });
    expect(b.mesures).toEqual({}); expect(b.mesureMaison).toBeNull();
  });
  it('changer la teinte ne les efface pas', () => expect(modifier(plein(), { teinte: 'blanc' }).mesures).toEqual({ 3: 600, 1: 1000 }));
  it('changer de terrain efface les contrôles', () => {
    const b = modifier({ ...plein(), verifieALaMain: true }, { parcelles: [] }); expect(b.contexte).toBeNull(); expect(b.verifieALaMain).toBe(false);
  });
  it('changer de maison efface les longueurs de murs', () => expect(modifier(plein(), { maison: null }).longueursMurs).toEqual({}));
});

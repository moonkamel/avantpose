import { describe, expect, it } from 'vitest';
import { bilan, lireCote, modifier, nouveauBrouillon, type Brouillon } from '@/moteur/brouillon';
import { photosFictives, rect } from './fixtures';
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

const abri = (): Brouillon => ({ ...modifier(plein(), { type: 'abri' }), pose: 'isole', largeur: 300, profondeur: 250, hauteurMur: 240, hauteurJardin: 200, toitAbri: 'pignon', structure: 'Bois', teinte: 'chêne clair', couverture: 'bac acier', maison: 0, centre: [1500, 475], mesures: { 0: 350, 1: 350 }, mesureMaison: 900,
  ouverturesAbri: [{ face: 'avant', nature: 'porte', x: 105, allege: 0, largeur: 90, hauteur: 190 }] });
const clim = (): Brouillon => ({ ...modifier(plein(), { type: 'clim' }), largeur: 80, profondeur: 35, hauteurMur: 60, fixation: 'mur', pied: 230, habillage: 'sans habillage', teinte: 'blanc', mur: 0, decalage: 550, mesures: { 1: 870 }, longueursMurs: { 0: 1000 } });
describe('abri', () => {
  it('complet : final permis', () => { const b = bilan(abri()); expect(b.blocages).toEqual([]); expect(b.final).toBe(true); });
  it.each([
    ['toit non choisi', { toitAbri: null }], ['bas du toit plus haut que le haut', { hauteurJardin: 300 }], ['ni porte ni « aucune »', { ouverturesAbri: [] }],
    ['porte plus haute que le mur', { ouverturesAbri: [{ face: 'avant' as const, nature: 'porte' as const, x: 105, allege: 0, largeur: 90, hauteur: 210 }] }],
    ['fenêtre qui sort du côté', { ouverturesAbri: [{ face: 'gauche' as const, nature: 'fenetre' as const, x: 200, allege: 90, largeur: 90, hauteur: 60 }] }],
    ['surface de plancher plus grande que l’emprise', { declarant: { ...abri().declarant, plancherExistant: '80', plancherCree: '9' } }],
  ])('%s : final bloqué', (_, m) => expect(bilan({ ...abri(), ...m }).final).toBe(false));
  it('toit plat : une seule hauteur suffit', () => expect(bilan({ ...abri(), toitAbri: 'plat', hauteurJardin: null }).final).toBe(true));
  it('toit qui verse l’eau vers la maison : bloqué contre un mur, permis isolé', () => {
    const m = /verse l’eau/; expect(bilan({ ...abri(), toitAbri: 'deux_pans' }).blocages.join()).not.toMatch(m); expect(bilan({ ...abri(), toitAbri: 'deux_pans', pose: 'accole', mur: 0, decalage: 100 }).blocages.join()).toMatch(m);
  });
  it('5 m² isolé : rien à déposer', () => expect(bilan({ ...abri(), profondeur: 166 }).resultat?.issue).toBe('aucune'));
});
describe('clim et pompe à chaleur', () => {
  it('clim en façade : déclaration, final permis, sans autre question', () => { const b = bilan(clim()); expect(b.blocages).toEqual([]); expect(b.final).toBe(true); });
  it('clim au sol : la réponse sur l’aspect décide', () => {
    const sol = { ...clim(), fixation: 'sol' as const, pied: null, ecart: 30 };
    expect(bilan(sol).resultat).toBeNull(); expect(bilan({ ...sol, aspectModifie: false }).resultat?.issue).toBe('aucune'); expect(bilan({ ...sol, aspectModifie: true }).resultat?.issue).toBe('declaration');
  });
  it('pompe à chaleur : la visibilité décide', () => {
    const pac = { ...clim(), type: 'pac' as const };
    expect(bilan(pac).resultat).toBeNull(); expect(bilan({ ...pac, visible: false }).resultat?.issue).toBe('aucune'); expect(bilan({ ...pac, visible: true }).final).toBe(true);
  });
  it.each([['hauteur de pose manquante', { pied: null }], ['groupe plus haut que le mur', { pied: 280 }], ['habillage manquant', { habillage: '' }], ['écart au mur manquant', { fixation: 'sol' as const, aspectModifie: true, pied: null, ecart: null }]])('%s : final bloqué', (_, m) => expect(bilan({ ...clim(), ...m }).final).toBe(false));
});
describe('changer de projet, signer', () => {
  it('changer de type efface les dimensions et les matériaux du précédent', () => { const b = modifier(plein(), { type: 'abri' }); expect([b.largeur, b.hauteurMur, b.structure, b.couverture]).toEqual([null, null, '', '']); });
  it('une hauteur non saisie n’est jamais supposée', () => expect(bilan({ ...plein(), hauteurMur: null, hauteurJardin: null }).dossier!.ouvrage.hauteurMur).toBe(0));
  it('toute modification annule la signature', () => {
    const signe = { ...plein(), signature: { empreinte: 'x', le: '2026-12-22T10:00:00Z', trace: [[[0, 0], [1, 0.1]]] as [number, number][][] } };
    expect(modifier(signe, { teinte: 'blanc' }).signature).toBeNull(); expect(modifier(signe, { poseur: 'X' }).signature).toBeNull(); expect(modifier(signe, { teinte: 'gris' }).signature).not.toBeNull();
  });
  it('mandat demandé mais incomplet : final bloqué', () => {
    expect(bilan({ ...plein(), veutMandat: true }).final).toBe(false);
    expect(bilan({ ...plein(), veutMandat: true, mandataire: { nom: 'Pergolas Fictives', representant: 'Sam Exemple', adresse: '1 rue Inventée, 28000 Exempleville' }, declarant: { ...plein().declarant, nom: 'EXEMPLE', prenom: 'Zoé' } }).final).toBe(true);
  });
});

const avecImage = (): Brouillon => ({ ...plein(), photos: photosFictives(), arbres: [{ position: [300, 300], garde: true }], image: { reference: 'mur', cote: 'avant', points: [[0.1, 0.2], [0.9, 0.2], [0.9, 0.7], [0.1, 0.7]], couleur: '#383e42', validee: true } });
describe('photos et image', () => {
  it('passent dans le dossier', () => { const d = bilan(avecImage()).dossier!; expect(d.photos.rue!.direction).toBe(180); expect(d.arbres).toHaveLength(1); expect(d.image!.validee).toBe(true); });
  it.each<[string, Partial<Brouillon>]>([['largeur', { largeur: 450 }], ['hauteur', { hauteurMur: 290 }], ['place', { decalage: 120 }], ['teinte', { teinte: 'blanc' }], ['longueur du mur', { longueursMurs: { 0: 1040 } }], ['hauteur de façade', { hauteurEgout: 310 }]])('changer la %s oblige à revalider l’image, sans refaire les points', (_, m) => {
    const i = modifier(avecImage(), m).image!; expect(i.validee).toBe(false); expect(i.points).toHaveLength(4);
  });
  it('la teinte change la couleur du dessin quand elle est connue', () => { expect(modifier(avecImage(), { teinte: 'blanc' }).image!.couleur).toBe('#f1f0ea'); expect(modifier(avecImage(), { teinte: 'écaille de licorne' }).image!.couleur).toBe('#383e42'); });
  it('remplir le déclarant ne touche pas à l’image', () => expect(modifier(avecImage(), { poseur: 'X', lieuSignature: 'Y' }).image!.validee).toBe(true));
  it.each<[string, Partial<Brouillon>]>([['le type', { type: 'abri' }], ['le mur', { mur: 1 }], ['le bâtiment', { maison: null }]])('changer %s efface les points', (_, m) => expect(modifier(avecImage(), m).image).toBeNull());
  it('retirer l’ouverture qui servait de repère efface les points', () => {
    const o = { nature: 'porte' as const, x: 100, allege: 0, largeur: 240, hauteur: 215 }, b: Brouillon = { ...avecImage(), ouvertures: [o, o], image: { ...avecImage().image!, reference: 1 } };
    expect(modifier(b, { ouvertures: [o] }).image).toBeNull(); expect(modifier(b, { ouvertures: [o, { ...o, x: 500 }] }).image!.validee).toBe(false);
  });
  it('un autre terrain : les photos restent, mais tout est à replacer', () => { const b = modifier(avecImage(), { voisinage: { ...plein().voisinage!, origine: [1, 1] } }); expect(b.photos.rue!.position).toBeNull(); expect(b.photos.rue!.image).toContain('data:image/jpeg'); expect(b.arbres).toEqual([]); });
  it('sans photo, le dossier final reste possible', () => expect(bilan(plein()).final).toBe(true));
  it('une cote estimée sur la photo ne devient jamais une cote', () => {
    const b: Brouillon = { ...plein(), sansOuverture: false, ouvertures: [{ nature: 'porte', x: null, allege: 0, largeur: null, hauteur: null, estime: { x: 190, allege: 0, largeur: 240, hauteur: 215 } }] };
    expect(bilan(b).final).toBe(false); expect(bilan(b).dossier!.facade.ouvertures).toEqual([]);
    const c = bilan({ ...b, ouvertures: [{ ...b.ouvertures[0], x: 200, largeur: 230, hauteur: 210 }] }); expect(c.final).toBe(true); expect(c.dossier!.facade.ouvertures).toEqual([{ nature: 'porte', x: 200, allege: 0, largeur: 230, hauteur: 210 }]);
  });
});

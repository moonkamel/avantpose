import { describe, expect, it } from 'vitest';
import { evaluer, regles, type Contexte, type Projet } from '@/moteur/regles';

const libre: Contexte = {
  insee: '28085',
  secteurs: { AC1: { etat: 'ok', noms: [] }, AC2: { etat: 'ok', noms: [] }, AC3: { etat: 'ok', noms: [] }, AC4: { etat: 'ok', noms: [] } },
  zone: { etat: 'ok', libelles: ['U'], sansPlu: false },
  monuments: { etat: 'ok', plusProcheM: null, sansPosition: 0 },
};
const p = (type: 'pergola' | 'carport' | 'abri', pose: 'accole' | 'isole', largeur: number, profondeur: number): Projet => ({ type, pose, largeur, profondeur });
const issue = (projet: Projet, contexte: Contexte = libre) => evaluer(projet, contexte).issue;

describe('les 16 cas de la partie 7', () => {
  it.each([
    ['pergola accolée 4,00 × 3,00', p('pergola', 'accole', 400, 300), 'declaration'],
    ['pergola accolée 2,00 × 2,00', p('pergola', 'accole', 200, 200), 'declaration'],
    ['pergola isolée 2,50 × 2,00', p('pergola', 'isole', 250, 200), 'aucune'],
    ['pergola isolée 2,51 × 2,00', p('pergola', 'isole', 251, 200), 'declaration'],
    ['pergola accolée 5,00 × 4,00', p('pergola', 'accole', 500, 400), 'declaration'],
    ['pergola accolée 5,01 × 4,00', p('pergola', 'accole', 501, 400), 'hors_offre'],
    ['abri isolé 2,50 × 2,00', p('abri', 'isole', 250, 200), 'aucune'],
    ['abri isolé 3,00 × 2,50', p('abri', 'isole', 300, 250), 'declaration'],
    ['abri isolé 5,01 × 4,00', p('abri', 'isole', 501, 400), 'hors_offre'],
    ['clim fixée en façade', { type: 'clim', aspectModifie: true }, 'declaration'],
    ['clim au sol, façade intacte', { type: 'clim', aspectModifie: false }, 'aucune'],
    ['pompe à chaleur visible depuis la rue', { type: 'pac', visible: true }, 'declaration'],
    ['pompe à chaleur non visible', { type: 'pac', visible: false }, 'aucune'],
  ] as [string, Projet, string][])('%s', (_, projet, attendu) => expect(issue(projet)).toBe(attendu));

  it('abri de 4,50 m² aux abords d’un monument : jamais « aucune formalité »', () => {
    const c = { ...libre, secteurs: { ...libre.secteurs, AC1: { etat: 'ok' as const, noms: ['Église'] } } };
    expect(issue(p('abri', 'isole', 225, 200), c)).toBe('hors_offre');
    expect(issue(p('abri', 'isole', 225, 200), { ...c, verifieALaMain: true })).toBe('hors_offre');
  });
  it('service des secteurs protégés en panne : contrôle manuel', () => {
    expect(issue(p('pergola', 'accole', 400, 300), { ...libre, secteurs: { ...libre.secteurs, AC4: { etat: 'panne' } } })).toBe('controle_manuel');
  });
  it('commune sans PLU, abri de 8 m² : déclaration', () => {
    expect(issue(p('abri', 'isole', 400, 200), { ...libre, zone: { etat: 'ok', libelles: [], sansPlu: true } })).toBe('declaration');
  });
});

describe('une absence de réponse n’est jamais « rien à signaler »', () => {
  const petite = p('pergola', 'isole', 200, 200);
  it('tous les contrôles comptent, même pour un ouvrage dispensé', () => {
    for (const k of ['AC1', 'AC2', 'AC3', 'AC4'] as const) expect(issue(petite, { ...libre, secteurs: { ...libre.secteurs, [k]: { etat: 'panne' } } })).toBe('controle_manuel');
    expect(issue(petite, { ...libre, zone: { etat: 'panne' } })).toBe('controle_manuel');
    expect(issue(petite, { ...libre, monuments: { etat: 'panne' } })).toBe('controle_manuel');
  });
  it('monument à moins de 500 m, ou sans position : contrôle manuel', () => {
    expect(issue(petite, { ...libre, monuments: { etat: 'ok', plusProcheM: 499, sansPosition: 0 } })).toBe('controle_manuel');
    expect(issue(petite, { ...libre, monuments: { etat: 'ok', plusProcheM: 501, sansPosition: 0 } })).toBe('aucune');
    expect(issue(petite, { ...libre, monuments: { etat: 'ok', plusProcheM: null, sansPosition: 1 } })).toBe('controle_manuel');
  });
  it('la vérification faite par la personne débloque', () => {
    expect(issue(petite, { ...libre, secteurs: { ...libre.secteurs, AC1: { etat: 'panne' } }, verifieALaMain: true })).toBe('aucune');
  });
  it('zone vide sans être « sans PLU » : avertissement', () => {
    const r = evaluer(p('pergola', 'accole', 400, 300), { ...libre, zone: { etat: 'ok', libelles: [], sansPlu: false } });
    expect(r.issue).toBe('declaration');
    expect(r.avertissements.join()).toContain('zone non publiée');
  });
  it('outre-mer : hors offre', () => expect(issue(petite, { ...libre, insee: '97411' })).toBe('hors_offre'));
});

it('chaque règle a une source et une date de vérification', () => {
  for (const r of regles.regles) {
    expect(r.source).toMatch(/^https:\/\/www\.service-public\.gouv\.fr\//);
    expect(r.verifieLe).toMatch(/^\d{4}-\d\d-\d\d$/);
  }
});

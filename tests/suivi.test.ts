import { describe, expect, it } from 'vitest';
import { ajouterMois, avancer, compterMois, delais, echeance, instantRappel, possibles, rappels, statut, type Evenement } from '@/moteur/suivi';

const e = (quoi: Evenement['quoi'], le: string): Evenement => ({ quoi, le });
describe('ajouter des mois, de date à date', () => {
  it.each([['2027-01-15', 1, '2027-02-15'], ['2027-01-31', 1, '2027-02-28'], ['2028-01-31', 1, '2028-02-29'], ['2027-08-31', 1, '2027-09-30'], ['2027-12-10', 1, '2028-01-10'], ['2027-11-30', 3, '2028-02-29'], ['2028-02-29', 36, '2031-02-28'], ['2027-03-28', 1, '2027-04-28']])('%s + %i mois = %s', (d, n, r) => expect(ajouterMois(d, n)).toBe(r));
});
describe('délais', () => {
  it('chaque délai a une source officielle et une date de vérification', () => { for (const d of Object.values(delais)) { expect(d.source).toMatch(/^https:\/\/www\.service-public\.gouv\.fr\//); expect(d.verifieLe).toMatch(/^\d{4}-\d\d-\d\d$/); expect(d.mois).toBeGreaterThan(0); } });
  it('rien avant le dépôt', () => expect(echeance([])).toBeNull());
  it('un mois après le dépôt', () => expect(echeance([e('depot', '2027-01-31')])).toMatchObject({ cle: 'reponse', date: '2027-02-28' }));
  it('trois mois pour compléter, puis un nouveau mois après l’envoi', () => {
    const p = [e('depot', '2027-02-01'), e('piece', '2027-02-20')]; expect(echeance(p)).toMatchObject({ cle: 'complement', date: '2027-05-20' });
    expect(echeance([...p, e('complement', '2027-03-02')])).toMatchObject({ cle: 'reponse', date: '2027-04-02' });
  });
  it('trois ans après l’accord, rien après un refus ou un abandon', () => {
    expect(echeance([e('depot', '2027-02-01'), e('accord', '2027-02-25')])).toMatchObject({ cle: 'validite', date: '2030-02-25' });
    for (const x of ['refus', 'abandon'] as const) expect(echeance([e('depot', '2027-02-01'), e(x, '2027-02-25')])).toBeNull();
  });
});
describe('statuts', () => {
  it('avant le dépôt, le statut vient du dossier', () => { for (const s of ['brouillon', 'a_signer', 'pret'] as const) expect(statut([], s)).toBe(s); });
  it('après, il vient de la dernière étape saisie', () => { const p = [e('depot', '2027-02-01')]; expect(statut(p, 'pret')).toBe('depose'); expect(statut([...p, e('piece', '2027-02-02')], 'brouillon')).toBe('piece_demandee'); expect(statut([...p, e('piece', '2027-02-02'), e('complement', '2027-02-03')], 'pret')).toBe('depose'); });
  it('le temps qui passe n’annonce jamais un accord', () => { expect(statut([e('depot', '2020-01-01')], 'pret')).toBe('depose'); expect(JSON.stringify(echeance([e('depot', '2020-01-01')], '2027-01-01'))).not.toMatch(/accord/i); expect(echeance([e('depot', '2020-01-01')], '2027-01-01')!.texte).toContain('Délai passé, vérifiez auprès de la mairie'); });
});
describe('avancer', () => {
  it('un brouillon incomplet ne se dépose pas', () => { expect(possibles([], 'brouillon')).toEqual(['abandon']); expect(possibles([], 'a_signer')).toContain('depot'); });
  it('une correction incomplète ne s’envoie pas', () => { const p = [e('depot', '2027-02-01'), e('piece', '2027-02-02')]; expect(possibles(p, 'brouillon')).not.toContain('complement'); expect(possibles(p, 'a_signer')).toContain('complement'); });
  it('un dossier refusé, accordé ou abandonné est clos', () => { for (const x of ['refus', 'accord', 'abandon'] as const) expect(possibles([e('depot', '2027-02-01'), e(x, '2027-02-02')], 'pret')).toEqual([]); });
  it('refuse une étape hors d’ordre, une date future, une date avant la précédente, une date impossible', () => {
    const p = [e('depot', '2027-02-10')];
    expect(() => avancer([], 'pret', e('accord', '2027-02-01'), '2027-03-01')).toThrow();
    expect(() => avancer(p, 'pret', e('piece', '2027-03-02'), '2027-03-01')).toThrow(/futur/);
    expect(() => avancer(p, 'pret', e('piece', '2027-02-09'), '2027-03-01')).toThrow(/avant/);
    expect(() => avancer(p, 'pret', e('piece', '2027-02-30'), '2027-03-01')).toThrow(/date/i);
    expect(avancer(p, 'pret', e('piece', '2027-02-10'), '2027-03-01')).toHaveLength(2);
  });
});
describe('rappels', () => {
  it('trois jours avant et le jour même', () => expect(rappels('2028-03-01')).toEqual(['2028-02-27', '2028-03-01']));
  it('à 8 h à Paris, été comme hiver', () => { expect(instantRappel('2027-01-15')).toBe('2027-01-15T07:00:00.000Z'); expect(instantRappel('2027-07-15')).toBe('2027-07-15T06:00:00.000Z'); expect(instantRappel('2027-03-28')).toBe('2027-03-28T06:00:00.000Z'); expect(instantRappel('2027-10-31')).toBe('2027-10-31T07:00:00.000Z'); });
});
it('compte les dossiers du mois, une fois chacun', () => expect(compterMois([{ compteLe: '2027-02-01' }, { compteLe: '2027-02-28' }, { compteLe: '2027-03-01' }, { compteLe: null }], '2027-02-15')).toBe(2));

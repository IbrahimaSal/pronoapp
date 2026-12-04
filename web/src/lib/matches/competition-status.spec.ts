// TU, TDD (US-101) : badge de statut d'une compétition, mêmes règles que la liste du mobile.

import { describe, expect, it } from 'vitest';
import { competitionStatus } from './competition-status';

describe('competitionStatus', () => {
  it('à venir quand aucun match n\'a été joué', () => {
    expect(competitionStatus({ finishedCount: 0, scheduledCount: 10 })).toBe('aVenir');
  });

  it('terminée quand plus aucun match n\'est à venir', () => {
    expect(competitionStatus({ finishedCount: 38, scheduledCount: 0 })).toBe('terminee');
  });

  it('en cours quand il reste des matchs à venir après des matchs joués', () => {
    expect(competitionStatus({ finishedCount: 12, scheduledCount: 26 })).toBe('enCours');
  });

  it('en cours quand des matchs ne sont ni joués ni à venir (en direct ou en attente du résultat)', () => {
    expect(competitionStatus({ finishedCount: 0, scheduledCount: 0 })).toBe('enCours');
  });
});

// TU, TDD (US-106) : statut d'une ligue sur l'accueil, mêmes règles que getLeagueStatus (HomeScreen mobile).

import { describe, expect, it } from 'vitest';
import { leagueStatus, type StatusMatch } from './league-status';

const NOW = new Date('2027-01-15T12:00:00Z');
const HOUR = 3_600_000;
const at = (hours: number) => new Date(NOW.getTime() + hours * HOUR).toISOString();
let seq = 0;
const match = (overrides: Partial<StatusMatch> = {}): StatusMatch => ({
  id: `m${++seq}`,
  competitionId: 'c1',
  startsAt: at(48),
  status: 'SCHEDULED',
  matchday: 20,
  round: null,
  homeScore: null,
  awayScore: null,
  ...overrides,
});
const league = { competitionIds: ['c1'] };

describe('leagueStatus', () => {
  it('à jour sans match à venir dans les compétitions de la ligue', () => {
    expect(leagueStatus(league, [match({ competitionId: 'autre' })], new Set(), NOW)).toEqual({
      type: 'aJour',
      detail: { kind: 'aucunMatch' },
    });
  });

  it('ignore un match programmé dont le coup d\'envoi date de plus de 3 h', () => {
    expect(leagueStatus(league, [match({ startsAt: at(-4) })], new Set(), NOW).detail).toEqual({ kind: 'aucunMatch' });
  });

  it('à faire quand des pronos manquent et que le premier match est dans plus de 24 h', () => {
    const matches = [match({ startsAt: at(30) }), match({ startsAt: at(31) }), match({ startsAt: at(200), matchday: 21 })];
    expect(leagueStatus(league, matches, new Set([matches[0].id]), NOW)).toEqual({
      type: 'aFaire',
      detail: { kind: 'manquants', journee: 'J20', manquants: 1 },
    });
  });

  it('urgent quand un match non pronostiqué commence dans moins de 24 h', () => {
    const matches = [match({ startsAt: at(5) }), match({ startsAt: at(30) })];
    expect(leagueStatus(league, matches, new Set(), NOW)).toEqual({
      type: 'urgent',
      detail: { kind: 'manquants', journee: 'J20', manquants: 2 },
    });
  });

  it('urgent quand la journée a commencé et qu\'un prono manque', () => {
    const matches = [match({ startsAt: at(-1) }), match({ startsAt: at(50) })];
    expect(leagueStatus(league, matches, new Set([matches[0].id]), NOW).type).toBe('urgent');
  });

  it('à jour quand la journée suivante est entièrement pronostiquée', () => {
    const matches = [match({ startsAt: at(30) }), match({ startsAt: at(31) })];
    expect(leagueStatus(league, matches, new Set(matches.map((m) => m.id)), NOW)).toEqual({
      type: 'aJour',
      detail: { kind: 'faits', journee: 'J20' },
    });
  });

  it('en direct avec les scores quand la journée en cours est pronostiquée', () => {
    const live = match({ status: 'LIVE', startsAt: at(-1), homeScore: 1, awayScore: 0 });
    const next = match({ startsAt: at(2) });
    expect(leagueStatus(league, [live, next], new Set([next.id]), NOW)).toEqual({
      type: 'live',
      detail: { kind: 'direct', scores: ['1-0'], matchs: 1 },
    });
  });

  it('nomme la journée par le tour traduit sans numéro de journée', () => {
    const matches = [match({ matchday: null, round: 'QUARTER_FINALS', startsAt: at(30) })];
    const status = leagueStatus(league, matches, new Set(), NOW);
    expect(status.detail).toEqual({ kind: 'manquants', journee: expect.any(String), manquants: 1 });
    expect((status.detail as { journee: string }).journee).not.toBe('');
  });

  it('regroupe par semaine en heure de Paris sans journée ni tour', () => {
    // Les semaines du mobile vont du dimanche au samedi. Samedi 23:30 et dimanche 00:30 à Paris sont deux semaines,
    // alors que les deux instants tombent un samedi en UTC.
    const saturday = match({ matchday: null, startsAt: '2027-01-16T22:30:00Z' });
    const sunday = match({ matchday: null, startsAt: '2027-01-16T23:30:00Z' });
    expect(leagueStatus(league, [saturday, sunday], new Set([saturday.id]), NOW).type).toBe('aJour');
  });
});

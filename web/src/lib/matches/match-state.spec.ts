// TU (US-101) : état d'une carte de match, mêmes règles que FixtureMatchCard du mobile.

import { describe, expect, it } from 'vitest';
import { liveIndicator, matchCardState, oddsPercentages } from './match-state';

const NOW = new Date('2027-01-15T12:00:00Z');
const event = (overrides: Record<string, unknown> = {}) => ({
  startsAt: '2027-01-15T20:00:00Z',
  status: 'SCHEDULED',
  period: null,
  ...overrides,
});

describe('matchCardState', () => {
  it('à venir sans prono : disponible, pronostic possible', () => {
    expect(matchCardState(event(), false, NOW)).toMatchObject({ statut: 'disponible', tone: 'aFaire', canPredict: true });
  });

  it('à venir avec prono : pronostiqué', () => {
    expect(matchCardState(event(), true, NOW)).toMatchObject({ statut: 'pronostique', tone: 'fait', canPredict: true });
  });

  it('horaire non confirmé : ni heure ni compte à rebours, pronostic possible (US-113)', () => {
    expect(matchCardState(event({ kickoffConfirmed: false }), false, NOW)).toMatchObject({
      kickoffPending: true,
      showCountdown: false,
      canPredict: true,
    });
    expect(matchCardState(event({ kickoffConfirmed: true }), false, NOW).kickoffPending).toBe(false);
    expect(matchCardState(event(), false, NOW).kickoffPending).toBe(false);
  });

  it('compte à rebours sous 24 h seulement', () => {
    expect(matchCardState(event(), false, NOW).showCountdown).toBe(true);
    expect(matchCardState(event({ startsAt: '2027-01-17T20:00:00Z' }), false, NOW).showCountdown).toBe(false);
  });

  it('coup d\'envoi passé mais pas encore en direct : en direct, plus de pronostic', () => {
    expect(matchCardState(event({ startsAt: '2027-01-15T11:00:00Z' }), false, NOW)).toMatchObject({
      statut: 'enDirect',
      tone: 'live',
      canPredict: false,
      showCountdown: false,
    });
  });

  it('en direct selon la période', () => {
    expect(matchCardState(event({ status: 'LIVE' }), false, NOW).statut).toBe('live');
    expect(matchCardState(event({ status: 'LIVE', period: 'PAUSED' }), false, NOW).statut).toBe('miTemps');
    expect(matchCardState(event({ status: 'LIVE', period: 'EXTRA_TIME' }), false, NOW).statut).toBe('prolongation');
    expect(matchCardState(event({ status: 'LIVE', period: 'PENALTY_SHOOTOUT' }), false, NOW).statut).toBe('tirsAuBut');
  });

  it('terminé', () => {
    expect(matchCardState(event({ status: 'FINISHED' }), true, NOW)).toMatchObject({
      statut: 'termine',
      tone: 'neutre',
      canPredict: false,
    });
  });
});

describe('liveIndicator', () => {
  it('score exact, bonne voie, compromis', () => {
    expect(liveIndicator({ homeScore: 1, awayScore: 0 }, 1, 0)).toBe('exact');
    expect(liveIndicator({ homeScore: 2, awayScore: 0 }, 1, 0)).toBe('bonneVoie');
    expect(liveIndicator({ homeScore: 0, awayScore: 1 }, 1, 0)).toBe('compromis');
  });

  it('en attente sans score connu', () => {
    expect(liveIndicator({ homeScore: 1, awayScore: 0 }, null, null)).toBe('attente');
  });
});

describe('oddsPercentages', () => {
  it('convertit les cotes en probabilités qui totalisent 100', () => {
    expect(oddsPercentages(2, 4, 4)).toEqual({ home: 50, draw: 25, away: 25 });
  });

  it('null sans cote domicile ou extérieur', () => {
    expect(oddsPercentages(null, 3, 2)).toBeNull();
    expect(oddsPercentages(2, 3, undefined)).toBeNull();
  });
});

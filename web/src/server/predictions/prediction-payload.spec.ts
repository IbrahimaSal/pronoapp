// TU, TDD (US-101) : saisie du score et pronostic envoyé à l'API, sans perdre les prédictions bonus du mobile.

import { describe, expect, it } from 'vitest';
import { buildPredictionPayload, parseScore } from './prediction-payload';

describe('parseScore', () => {
  it('accepte un entier de 0 à 99 saisi en chiffres', () => {
    expect(parseScore('0')).toBe(0);
    expect(parseScore('7')).toBe(7);
    expect(parseScore('99')).toBe(99);
    expect(parseScore(' 3 ')).toBe(3);
  });

  it('refuse le vide, les signes, les décimales, les lettres et plus de deux chiffres', () => {
    for (const raw of ['', '-1', '1.5', '1e1', 'a', '100', null, undefined, 3]) {
      expect(parseScore(raw)).toBeNull();
    }
  });
});

describe('buildPredictionPayload', () => {
  const bonus = {
    firstScorer: { team: 'home', name: 'Mbappé' },
    anytimeScorers: [{ team: 'away', name: 'Kane' }],
    redCard: { enabled: false, team: null },
    firstGoalWindow: '16–30',
    penalty: true,
    ownGoal: false,
    btts: true,
    halftimeScore: { home: 1, away: 0 },
  };

  it('envoie le score seul sans pronostic existant', () => {
    expect(buildPredictionPayload(2, 1, null)).toEqual({ homeScore: 2, awayScore: 1 });
  });

  it('garde les prédictions bonus existantes à l\'identique', () => {
    expect(buildPredictionPayload(3, 1, { homeScore: 2, awayScore: 1, bonus_predictions: bonus })).toEqual({
      homeScore: 3,
      awayScore: 1,
      bonus_predictions: bonus,
    });
  });

  it('ignore les autres champs de l\'ancien pronostic', () => {
    expect(buildPredictionPayload(1, 1, { homeScore: 0, awayScore: 0, inconnu: true })).toEqual({
      homeScore: 1,
      awayScore: 1,
    });
  });

  it('vide les champs buteurs pour un 0-0, garde le reste', () => {
    const payload = buildPredictionPayload(0, 0, { homeScore: 2, awayScore: 1, bonus_predictions: bonus });
    expect(payload.bonus_predictions).toEqual({
      ...bonus,
      firstScorer: { team: null, name: '' },
      anytimeScorers: [{ team: null, name: '' }],
      firstGoalWindow: null,
    });
  });

  it('vide le premier buteur d\'une équipe qui ne marque plus', () => {
    const payload = buildPredictionPayload(0, 2, { homeScore: 2, awayScore: 1, bonus_predictions: bonus });
    expect(payload.bonus_predictions).toEqual({ ...bonus, firstScorer: { team: null, name: '' } });
  });

  it('ne modifie pas l\'objet existant', () => {
    const existing = { homeScore: 2, awayScore: 1, bonus_predictions: structuredClone(bonus) };
    buildPredictionPayload(0, 0, existing);
    expect(existing.bonus_predictions).toEqual(bonus);
  });
});

// TU, TDD (US-108) : détail des points d'un prono, mêmes règles que ScoringBreakdownScreen et PredictionCard.

import { describe, expect, it } from 'vitest';
import { formulaParts, predictionBadge, statusFilter } from './breakdown';

describe('formulaParts', () => {
  it('omet les termes nuls comme le mobile', () => {
    expect(formulaParts({ pointsBase: 30, pointsBonusMatch: 0, pointsMultiplier: 1, pointsPenalty: 0, pointsEarned: 30 })).toBe('(30 base) = 30 pts');
    expect(formulaParts({ pointsBase: 30, pointsBonusMatch: 10, pointsMultiplier: 1.5, pointsPenalty: 5, pointsEarned: 55 })).toBe(
      '(30 base + 10 bonus) × 1.5 − 5 = 55 pts',
    );
  });
});

describe('predictionBadge', () => {
  it('en attente tant que non calculé, sinon points gagnés ou zéro', () => {
    expect(predictionBadge({ scoringStatus: 'PENDING', pointsEarned: null })).toEqual({ tone: 'pending' });
    expect(predictionBadge({ scoringStatus: 'SCORED', pointsEarned: 40 })).toEqual({ tone: 'won', points: 40 });
    expect(predictionBadge({ scoringStatus: 'SCORED', pointsEarned: 0 })).toEqual({ tone: 'lost', points: 0 });
  });
});

describe('statusFilter', () => {
  it('traduit le filtre en statut API et en tri local', () => {
    expect(statusFilter('tous')).toEqual({ api: undefined, keep: undefined });
    expect(statusFilter('attente')).toEqual({ api: 'pending', keep: undefined });
    expect(statusFilter('gagnes').api).toBe('scored');
    expect(statusFilter('gagnes').keep?.({ pointsEarned: 5 })).toBe(true);
    expect(statusFilter('rates').keep?.({ pointsEarned: 5 })).toBe(false);
    expect(statusFilter('inconnu')).toEqual({ api: undefined, keep: undefined });
  });
});

// TU, TDD (US-108) : détail des points d'un prono, mêmes règles que ScoringBreakdownScreen et PredictionCard.

import { describe, expect, it } from 'vitest';
import { formulaParts, groupBreakdown, predictionBadge, statusFilter } from './breakdown';

const entry = (ruleKey: string, points = 10) => ({ ruleKey, label: ruleKey, points, satisfied: points > 0 });

describe('groupBreakdown', () => {
  it('range les règles par préfixe de clé, le reste en base', () => {
    const groups = groupBreakdown([entry('football_exact_score'), entry('BONUS_btts'), entry('MULTI_odds'), entry('PENALTY_late', -5)]);
    expect(groups.base.map((e) => e.ruleKey)).toEqual(['football_exact_score']);
    expect(groups.bonus.map((e) => e.ruleKey)).toEqual(['BONUS_btts']);
    expect(groups.multiplier.map((e) => e.ruleKey)).toEqual(['MULTI_odds']);
    expect(groups.penalty.map((e) => e.ruleKey)).toEqual(['PENALTY_late']);
  });

  it('reconnaît les clés en minuscules de l\'API', () => {
    const groups = groupBreakdown([entry('football_correct_winner'), entry('penalty_exact_opposite', 0)]);
    expect(groups.base.map((e) => e.ruleKey)).toEqual(['football_correct_winner']);
    expect(groups.penalty.map((e) => e.ruleKey)).toEqual(['penalty_exact_opposite']);
  });
});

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

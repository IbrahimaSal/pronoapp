// TU (US-108, partagé par BUG-033) : sections du détail des points, web et mobile.

import { groupBreakdown } from './breakdown';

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

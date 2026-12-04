// TU (US-110) : surcharges d'un préréglage de barème, mêmes pour la création mobile et web.

import { PRESET_OVERRIDES, presetRuleOverrides } from './scoring-presets';

const rules = [
  { key: 'football_exact_score', ruleId: 'r-exact' },
  { key: 'meta_streak_3', ruleId: 'r-streak3' },
  { key: 'penalty_no_prediction', ruleId: 'r-noprono' },
];

describe('presetRuleOverrides', () => {
  it('ne surcharge rien en STANDARD', () => {
    expect(presetRuleOverrides('STANDARD', rules).size).toBe(0);
  });

  it('indexe les surcharges par identifiant de règle, valeurs absentes à null', () => {
    const overrides = presetRuleOverrides('COMPETITIF', rules);
    expect(overrides.get('r-exact')).toEqual({ points: 80, isActive: null });
    expect(overrides.get('r-streak3')).toEqual({ points: null, isActive: false });
    expect(overrides.get('r-noprono')).toEqual({ points: -10, isActive: true });
  });

  it('ignore les clés absentes des règles globales', () => {
    expect(presetRuleOverrides('COMPETITIF', rules).size).toBe(3);
    expect(PRESET_OVERRIDES.COMPETITIF.length).toBe(11);
    expect(PRESET_OVERRIDES.FUN.length).toBe(12);
  });
});

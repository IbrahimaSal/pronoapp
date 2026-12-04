import type { ScoringPreset } from '@matchflair/shared-types/league.types';

// Préréglages de barème proposés à la création d'une ligue (mobile et web) : surcharges par clé de règle, appliquées
// aux règles globales. STANDARD garde les valeurs globales ; CUSTOM part de zéro (éditeur de règles).
export type PresetOverride = { key: string; points?: number; isActive?: boolean };

export const PRESET_OVERRIDES: Record<ScoringPreset, PresetOverride[]> = {
  STANDARD: [],
  COMPETITIF: [
    { key: 'football_correct_winner', points: 40 },
    { key: 'football_exact_score', points: 80 },
    { key: 'football_correct_goal_diff', points: 30 },
    { key: 'meta_early_bird_72h', points: 10 },
    { key: 'meta_early_bird_24h', points: 5 },
    { key: 'meta_early_bird_1h', points: 2 },
    { key: 'meta_full_matchday', points: 15 },
    { key: 'meta_streak_3', isActive: false },
    { key: 'penalty_no_prediction', points: -10, isActive: true },
    { key: 'penalty_exact_opposite', points: -20 },
    { key: 'penalty_wrong_5_goals', points: -15 },
  ],
  FUN: [
    { key: 'football_btts', points: 25 },
    { key: 'football_comeback', points: 70 },
    { key: 'football_own_goal', points: 50 },
    { key: 'meta_early_bird_72h', points: 30 },
    { key: 'meta_streak_3', points: 25 },
    { key: 'meta_streak_5', points: 50 },
    { key: 'meta_full_matchday', points: 40 },
    { key: 'meta_upset_predicted', points: 60 },
    { key: 'meta_jackpot', points: 150 },
    { key: 'penalty_exact_opposite', points: -5 },
    { key: 'penalty_wrong_5_goals', points: -5 },
    { key: 'penalty_no_prediction', isActive: false },
  ],
  CUSTOM: [],
};

export type RuleOverrideValue = { points: number | null; isActive: boolean | null };

// Surcharges du préréglage indexées par identifiant de règle ; une clé absente des règles globales est ignorée.
export function presetRuleOverrides(
  preset: ScoringPreset,
  rules: { key: string; ruleId: string }[],
): Map<string, RuleOverrideValue> {
  const keyToId = new Map(rules.map((r) => [r.key, r.ruleId]));
  const overrides = new Map<string, RuleOverrideValue>();
  for (const o of PRESET_OVERRIDES[preset]) {
    const ruleId = keyToId.get(o.key);
    if (!ruleId) continue;
    overrides.set(ruleId, { points: o.points ?? null, isActive: o.isActive ?? null });
  }
  return overrides;
}

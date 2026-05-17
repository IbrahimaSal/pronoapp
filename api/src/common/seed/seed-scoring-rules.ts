import { RuleCategory } from '@prisma/client';

export interface SeedScoringRule {
  key: string;
  label: string;
  description: string;
  category: RuleCategory;
  defaultPoints: number;
  evaluator: string;
  sportSlug: string | null; // null = global rule
}

export const SEED_SCORING_RULES: SeedScoringRule[] = [
  // ── Global rules ──
  {
    key: 'correct_winner',
    label: 'Correct winner',
    description: 'Predict the correct winner of the event',
    category: 'BASE',
    defaultPoints: 3,
    evaluator: 'correct_winner',
    sportSlug: null,
  },
  {
    key: 'odds_multiplier',
    label: 'Odds multiplier',
    description: 'Points multiplied by decimal odds of predicted outcome',
    category: 'BONUS',
    defaultPoints: 1,
    evaluator: 'odds_multiplier',
    sportSlug: null,
  },
  {
    key: 'streak_bonus',
    label: 'Streak bonus',
    description: 'Bonus for 3+ consecutive correct predictions',
    category: 'STREAK',
    defaultPoints: 2,
    evaluator: 'streak_bonus',
    sportSlug: null,
  },

  // ── Football ──
  {
    key: 'football_exact_score',
    label: 'Exact score',
    description: 'Predict the exact final score',
    category: 'BONUS',
    defaultPoints: 5,
    evaluator: 'exact_score',
    sportSlug: 'football',
  },
  {
    key: 'football_goal_difference',
    label: 'Correct goal difference',
    description: 'Predict the correct goal difference',
    category: 'BONUS',
    defaultPoints: 2,
    evaluator: 'correct_goal_difference',
    sportSlug: 'football',
  },

  // ── Basketball ──
  {
    key: 'basketball_exact_score',
    label: 'Exact score',
    description: 'Predict the exact final score',
    category: 'BONUS',
    defaultPoints: 7,
    evaluator: 'exact_score',
    sportSlug: 'basketball',
  },

  // ── Tennis ──
  {
    key: 'tennis_set_count',
    label: 'Correct set count',
    description: 'Predict the correct number of sets played',
    category: 'BONUS',
    defaultPoints: 2,
    evaluator: 'correct_set_count',
    sportSlug: 'tennis',
  },
  {
    key: 'tennis_sets_score',
    label: 'Correct sets score',
    description: 'Predict the correct score of each set',
    category: 'BONUS',
    defaultPoints: 5,
    evaluator: 'correct_sets_score',
    sportSlug: 'tennis',
  },

];

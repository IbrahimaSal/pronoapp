import { ScoringEvaluator } from './evaluator.interface';
import { CorrectWinnerEvaluator } from './correct-winner.evaluator';
import { ExactScoreEvaluator } from './exact-score.evaluator';
import { CorrectGoalDifferenceEvaluator } from './correct-goal-difference.evaluator';
import { CorrectSetCountEvaluator } from './correct-set-count.evaluator';
import { CorrectSetsScoreEvaluator } from './correct-sets-score.evaluator';
import { OddsMultiplierEvaluator } from './odds-multiplier.evaluator';
import { StreakBonusEvaluator } from './streak-bonus.evaluator';
import { BttsEvaluator } from './btts.evaluator';
import { OverXGoalsEvaluator } from './over-x-goals.evaluator';
import { UnderXGoalsEvaluator } from './under-x-goals.evaluator';
import { CorrectHtWinnerEvaluator } from './correct-ht-winner.evaluator';
import { ExactHtScoreEvaluator } from './exact-ht-score.evaluator';
import { NearScoreEvaluator } from './near-score.evaluator';
import { MarginRangeEvaluator } from './margin-range.evaluator';
import { CorrectOtEvaluator } from './correct-ot.evaluator';
import { CorrectSetsRatioEvaluator } from './correct-sets-ratio.evaluator';
import { CorrectTiebreakEvaluator } from './correct-tiebreak.evaluator';
import { ExactOppositeEvaluator } from './exact-opposite.evaluator';
import { Wrong5GoalsEvaluator } from './wrong-5-goals.evaluator';

export class EvaluatorRegistry {
  private readonly evaluators = new Map<string, ScoringEvaluator>();

  constructor() {
    // BASE — cross-sport
    this.register('correct_winner', new CorrectWinnerEvaluator());
    this.register('exact_score', new ExactScoreEvaluator());

    // BASE — football
    this.register('exact_goal_diff', new CorrectGoalDifferenceEvaluator());
    this.register('btts', new BttsEvaluator());
    this.register('over_x_goals', new OverXGoalsEvaluator());
    this.register('under_x_goals', new UnderXGoalsEvaluator());
    this.register('correct_ht_winner', new CorrectHtWinnerEvaluator());
    this.register('exact_ht_score', new ExactHtScoreEvaluator());

    // BASE — basketball
    this.register('near_score', new NearScoreEvaluator());
    this.register('margin_range', new MarginRangeEvaluator());
    this.register('correct_ot', new CorrectOtEvaluator());

    // BASE — tennis
    this.register('correct_sets_ratio', new CorrectSetsRatioEvaluator());
    this.register('exact_set_count', new CorrectSetCountEvaluator());
    this.register('exact_set_score', new CorrectSetsScoreEvaluator());
    this.register('correct_tiebreak', new CorrectTiebreakEvaluator());

    // PENALTY
    this.register('exact_opposite', new ExactOppositeEvaluator());
    this.register('wrong_5_goals', new Wrong5GoalsEvaluator());

    // MULTIPLIER (used at submission via computeOddsMultiplier — kept for compatibility)
    this.register('odds_multiplier', new OddsMultiplierEvaluator());

    // BONUS_META (US-011) — registered as stubs here
    this.register('streak_bonus', new StreakBonusEvaluator());

    // Legacy aliases (key mismatch between old registry and DB seed)
    this.register('correct_goal_difference', new CorrectGoalDifferenceEvaluator());
    this.register('correct_set_count', new CorrectSetCountEvaluator());
    this.register('correct_sets_score', new CorrectSetsScoreEvaluator());
  }

  register(key: string, evaluator: ScoringEvaluator): void {
    this.evaluators.set(key, evaluator);
  }

  get(key: string): ScoringEvaluator | undefined {
    return this.evaluators.get(key);
  }

  has(key: string): boolean {
    return this.evaluators.has(key);
  }
}

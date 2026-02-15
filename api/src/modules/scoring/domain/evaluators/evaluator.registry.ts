import { ScoringEvaluator } from './evaluator.interface';
import { CorrectWinnerEvaluator } from './correct-winner.evaluator';
import { ExactScoreEvaluator } from './exact-score.evaluator';
import { CorrectGoalDifferenceEvaluator } from './correct-goal-difference.evaluator';
import { CorrectMethodEvaluator } from './correct-method.evaluator';
import { CorrectRoundEvaluator } from './correct-round.evaluator';
import { CorrectSetCountEvaluator } from './correct-set-count.evaluator';
import { CorrectSetsScoreEvaluator } from './correct-sets-score.evaluator';
import { OddsMultiplierEvaluator } from './odds-multiplier.evaluator';
import { StreakBonusEvaluator } from './streak-bonus.evaluator';

export class EvaluatorRegistry {
  private readonly evaluators = new Map<string, ScoringEvaluator>();

  constructor() {
    this.register('correct_winner', new CorrectWinnerEvaluator());
    this.register('exact_score', new ExactScoreEvaluator());
    this.register('correct_goal_difference', new CorrectGoalDifferenceEvaluator());
    this.register('correct_method', new CorrectMethodEvaluator());
    this.register('correct_round', new CorrectRoundEvaluator());
    this.register('correct_set_count', new CorrectSetCountEvaluator());
    this.register('correct_sets_score', new CorrectSetsScoreEvaluator());
    this.register('odds_multiplier', new OddsMultiplierEvaluator());
    this.register('streak_bonus', new StreakBonusEvaluator());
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

import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

/**
 * Streak bonus evaluator.
 * This evaluator needs external streak data injected into the context.
 * The scoring service sets `ctx.prediction._streakCount` before calling.
 */
export class StreakBonusEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const streakCount = (ctx.prediction as any)._streakCount ?? 0;

    if (streakCount < 3) {
      return { earned: false, points: 0 };
    }

    const bonus = configuredPoints * (streakCount - 2);

    return {
      earned: true,
      points: bonus,
      detail: `Streak bonus: ${streakCount} correct in a row`,
    };
  }
}

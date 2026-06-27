import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class NearScoreEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number, config?: Record<string, unknown>): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'basketball') return { earned: false, points: 0 };

    const delta = (config?.delta as number) ?? 3;
    const earned =
      Math.abs(prediction.homeScore - result.homeScore) <= delta &&
      Math.abs(prediction.awayScore - result.awayScore) <= delta;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}

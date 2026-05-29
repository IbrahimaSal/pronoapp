import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class MarginRangeEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number, config?: Record<string, unknown>): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'basketball') return { earned: false, points: 0 };

    const range = (config?.range as number) ?? 10;
    const predictedMargin = prediction.homeScore - prediction.awayScore;
    const actualMargin = result.homeScore - result.awayScore;
    const earned = Math.abs(predictedMargin - actualMargin) <= range;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}

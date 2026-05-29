import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class UnderXGoalsEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number, config?: Record<string, unknown>): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'football') return { earned: false, points: 0 };
    if (prediction.overUnder !== 'under') return { earned: false, points: 0 };

    const threshold = (config?.threshold as number) ?? 2;
    const earned = result.homeScore + result.awayScore <= threshold;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}

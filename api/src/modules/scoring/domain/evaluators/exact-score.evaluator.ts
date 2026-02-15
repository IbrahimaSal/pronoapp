import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class ExactScoreEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;

    if (!['football', 'basketball', 'rugby'].includes(sportSlug)) {
      return { earned: false, points: 0 };
    }

    const earned =
      prediction.homeScore === result.homeScore &&
      prediction.awayScore === result.awayScore;

    return {
      earned,
      points: earned ? configuredPoints : 0,
      detail: earned ? `Exact score: ${result.homeScore}-${result.awayScore}` : undefined,
    };
  }
}

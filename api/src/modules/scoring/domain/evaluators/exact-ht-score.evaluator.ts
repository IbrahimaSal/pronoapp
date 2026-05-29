import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class ExactHtScoreEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'football') return { earned: false, points: 0 };
    if (prediction.htHomeScore == null || prediction.htAwayScore == null) return { earned: false, points: 0 };
    if (result.htHomeScore == null || result.htAwayScore == null) return { earned: false, points: 0 };

    const earned = prediction.htHomeScore === result.htHomeScore && prediction.htAwayScore === result.htAwayScore;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}

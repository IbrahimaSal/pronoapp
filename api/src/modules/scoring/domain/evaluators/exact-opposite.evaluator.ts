import { ScoringEvaluator, ScoringContext, EvaluatorResult } from './evaluator.interface';

export class ExactOppositeEvaluator implements ScoringEvaluator {
  evaluate(ctx: ScoringContext, configuredPoints: number): EvaluatorResult {
    const { prediction, result, sportSlug } = ctx;
    if (sportSlug !== 'football') return { earned: false, points: 0 };

    const isNonDraw = prediction.homeScore !== prediction.awayScore;
    const isSwapped = prediction.homeScore === result.awayScore && prediction.awayScore === result.homeScore;
    const earned = isNonDraw && isSwapped;
    return { earned, points: earned ? configuredPoints : 0 };
  }
}
